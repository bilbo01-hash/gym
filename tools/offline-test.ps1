# Prueft Offline-Start und Update-Ablauf in einem eigenen Chrome mit leerem Profil (etwa 20 Sekunden).
# Aufruf: powershell -ExecutionPolicy Bypass -File tools/offline-test.ps1
$ErrorActionPreference='Stop'
$root=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot ".."))
$S=Join-Path $env:TEMP ("gym-offline-test-" + [Guid]::NewGuid().ToString("N"))
$site="$S/site"; New-Item -ItemType Directory -Force $site | Out-Null
foreach($n in "css","fonts","js","icons","media","tools","index.html","sw.js","version.js","manifest.webmanifest"){ Copy-Item -Recurse (Join-Path $root $n) $site }
[IO.File]::WriteAllText("$site/version.js", "self.APP_VERSION = '1.0.0';")
$port=8126; $base="http://localhost:$port"
$srvArgs="-NoProfile -ExecutionPolicy Bypass -File `"$site/tools/server.ps1`" -Port $port"
function StartSrv { $p=Start-Process powershell -ArgumentList $srvArgs -WindowStyle Hidden -PassThru; foreach($i in 1..40){ try{ Invoke-WebRequest "$base/version.js" -UseBasicParsing -TimeoutSec 1 | Out-Null; break }catch{ Start-Sleep -Milliseconds 150 } }; $p }
$srv=StartSrv
$chrome=Start-Process 'C:\Program Files\Google\Chrome\Application\chrome.exe' -PassThru -ArgumentList "--headless=new --disable-gpu --no-first-run --user-data-dir=`"$S/prof-off`" --remote-debugging-port=9333 --window-size=390,844 about:blank"
try {
  $t=$null; foreach($i in 1..40){ try{ $t=(Invoke-RestMethod 'http://127.0.0.1:9333/json') | ? { $_.type -eq 'page' } | select -First 1; if($t){break} }catch{}; Start-Sleep -Milliseconds 150 }
  $ws=New-Object Net.WebSockets.ClientWebSocket
  $ct=[Threading.CancellationToken]::None
  $ws.ConnectAsync([Uri]$t.webSocketDebuggerUrl,$ct).Wait()
  $script:id=0
  function Send($m,$p){ $script:id++; $j=@{id=$script:id;method=$m;params=$p}|ConvertTo-Json -Depth 6 -Compress; $b=[Text.Encoding]::UTF8.GetBytes($j)
    $ws.SendAsync([ArraySegment[byte]]$b,'Text',$true,$ct).Wait()
    while($true){ $ms=New-Object IO.MemoryStream; do{ $buf=New-Object byte[] 65536; $task=$ws.ReceiveAsync([ArraySegment[byte]]$buf,$ct); if(-not $task.Wait(12000)){throw 'keine Antwort'}; $ms.Write($buf,0,$task.Result.Count) }while(-not $task.Result.EndOfMessage)
      $r=[Text.Encoding]::UTF8.GetString($ms.ToArray())|ConvertFrom-Json; if($r.id -eq $script:id){return $r} } }
  function Js($label,$js){ $r=Send 'Runtime.evaluate' @{expression="(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));const tap=async t=>{const o=document.querySelector('dialog[open]')||document;const b=[...o.querySelectorAll('button,a')].find(b=>b.textContent.trim().startsWith(t));if(!b)throw Error('fehlt: '+t);b.click();await w(500)};$js})()";awaitPromise=$true;returnByValue=$true}
    $v=if($r.result.exceptionDetails){'FEHLER '+$r.result.exceptionDetails.exception.description}else{$r.result.result.value|ConvertTo-Json -Compress}; "$label => $v" }
  function Go($u){ Send 'Page.navigate' @{url='about:blank'}|Out-Null; Send 'Page.navigate' @{url=$u}|Out-Null; Start-Sleep -Milliseconds 1800 }
  Send 'Page.enable' @{}|Out-Null
  $state="const r=await navigator.serviceWorker.getRegistration();const d=await import('./js/db.js');return [self.APP_VERSION,location.hash,r?.active?.state,r?.waiting?.state??null,await caches.keys(),(await d.getAll('sets')).length,document.querySelector('h1,h2')?.textContent]"
  $video="await w(1200);const v=document.querySelector('.stage video');const a=v.currentTime;await w(400);return [v.paused,v.currentTime!==a,v.videoWidth,v.error?.message??null,(await (await caches.open('gym-medien')).keys()).length]"
  Go "$base/?sw=1"
  # Erst weiter, wenn alle Dateien und Animationen gespeichert sind, sonst waere der Offline-Test zu frueh dran.
  foreach($i in 1..120){ if((Js "" "return !!(await navigator.serviceWorker.getRegistration())?.active") -match "true"){break}; Start-Sleep -Milliseconds 500 }
  Js '1 installiert' $state
  Js '2 Training, 1 Satz' "await tap('Training starten');const i=document.querySelector('.step-value input');i.value='50';i.dispatchEvent(new Event('input'));await tap('Satz 1 speichern');return document.querySelector('.set-bars').innerText.slice(0,30)"
  Stop-Process -Id $srv.Id; Start-Sleep -Milliseconds 400
  try{ Invoke-WebRequest "$base/" -UseBasicParsing -TimeoutSec 1|Out-Null; 'SERVER LAEUFT NOCH' }catch{ '-- Server aus' }
  Go "$base/?sw=1"
  Js '3 offline neu gestartet' $state
  Js '3b Video offline' $video
  Js '3c Teilstueck offline' "const r=await fetch('media/machine-chest-press-blau.mp4',{headers:{Range:'bytes=100-199'}});return [r.status,r.headers.get('Content-Range'),(await r.arrayBuffer()).byteLength]"
  Js '4 offline Satz gespeichert' "await tap('Überspringen');await tap('Satz 2 speichern');await w(300);const d=await import('./js/db.js');return (await d.getAll('sets')).length"
  $v="$site/version.js"; [IO.File]::WriteAllText($v, "self.APP_VERSION = '1.0.1';")
  # Ohne die Mediendateien auf dem Server gelingt das Update nur, wenn schon Geladenes nicht neu geholt wird.
  Remove-Item -Recurse -Force "$site/media"
  $srv=StartSrv; '-- Server an, Version 1.0.1, Medien vom Server entfernt'
  Go "$base/?sw=1"
  Js '5 Update waehrend Training' "await w(1500);$state"
  Js '6 Training beendet' "await tap('1 von');await tap('Training beenden');await tap('Training beenden');location.hash='#/training';await w(700);return [...document.querySelectorAll('.card')].find(c=>c.innerText.includes('Neue Version'))?.innerText"
  Js '7 Aktualisieren getippt' "setTimeout(()=>tap('Jetzt aktualisieren'),50);return 1"
  Start-Sleep -Milliseconds 2500
  Js '8 danach' $state
  Js '9 Medien noch da' "return (await (await caches.open('gym-medien')).keys()).length"
} finally { Stop-Process -Id $chrome.Id -Force -ErrorAction SilentlyContinue; Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue; Start-Sleep -Milliseconds 800; Remove-Item -Recurse -Force $S -ErrorAction SilentlyContinue }
