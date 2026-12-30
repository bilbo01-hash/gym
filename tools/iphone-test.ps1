# Stellt die iPhone-Abstaende nach (Statusleiste, Home-Strich, zu kurze Flaeche beim Start) und prueft alle Ansichten (etwa eine Minute).
# Aufruf: powershell -ExecutionPolicy Bypass -File tools/iphone-test.ps1 [-Bilder Ordner]
# Nicht pruefbar: ob iOS die Flaeche wirklich vergroessert und wie weit sein Verlauf oben reicht.
param([string]$Bilder='')
$ErrorActionPreference='Stop'
$root=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot ".."))
$S=Join-Path $env:TEMP ("gym-iphone-test-" + [Guid]::NewGuid().ToString("N"))
$site="$S/site"; New-Item -ItemType Directory -Force $site | Out-Null
foreach($n in "css","fonts","js","icons","media","tools","index.html","sw.js","version.js","manifest.webmanifest"){ Copy-Item -Recurse (Join-Path $root $n) $site }
$port=8127; $base="http://localhost:$port"
$srvArgs="-NoProfile -ExecutionPolicy Bypass -File `"$site/tools/server.ps1`" -Port $port"
function StartSrv { $p=Start-Process powershell -ArgumentList $srvArgs -WindowStyle Hidden -PassThru; foreach($i in 1..40){ try{ Invoke-WebRequest "$base/version.js" -UseBasicParsing -TimeoutSec 1 | Out-Null; break }catch{ Start-Sleep -Milliseconds 150 } }; $p }
$srv=StartSrv
$chrome=Start-Process 'C:\Program Files\Google\Chrome\Application\chrome.exe' -PassThru -ArgumentList "--headless=new --disable-gpu --no-first-run --user-data-dir=`"$S/prof-off`" --remote-debugging-port=9335 --window-size=390,844 about:blank"
try {
  $t=$null; foreach($i in 1..40){ try{ $t=(Invoke-RestMethod 'http://127.0.0.1:9335/json') | ? { $_.type -eq 'page' } | select -First 1; if($t){break} }catch{}; Start-Sleep -Milliseconds 150 }
  $ws=New-Object Net.WebSockets.ClientWebSocket
  $ct=[Threading.CancellationToken]::None
  $ws.ConnectAsync([Uri]$t.webSocketDebuggerUrl,$ct).Wait()
  $script:id=0
  function Send($m,$p){ $script:id++; $j=@{id=$script:id;method=$m;params=$p}|ConvertTo-Json -Depth 6 -Compress; $b=[Text.Encoding]::UTF8.GetBytes($j)
    $ws.SendAsync([ArraySegment[byte]]$b,'Text',$true,$ct).Wait()
    while($true){ $ms=New-Object IO.MemoryStream; do{ $buf=New-Object byte[] 65536; $task=$ws.ReceiveAsync([ArraySegment[byte]]$buf,$ct); if(-not $task.Wait(12000)){throw 'keine Antwort'}; $ms.Write($buf,0,$task.Result.Count) }while(-not $task.Result.EndOfMessage)
      $r=[Text.Encoding]::UTF8.GetString($ms.ToArray())|ConvertFrom-Json; if($r.id -eq $script:id){return $r} } }
  function Js($label,$js){ $r=Send 'Runtime.evaluate' @{expression="(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));const tap=async t=>{const o=document.querySelector('dialog[open]')||document;const b=[...o.querySelectorAll('button,a')].find(b=>b.textContent.trim().startsWith(t)||b.getAttribute('aria-label')?.startsWith(t));if(!b)throw Error('fehlt: '+t);b.click();await w(500)};$js})()";awaitPromise=$true;returnByValue=$true}
    $v=if($r.result.exceptionDetails){'FEHLER '+$r.result.exceptionDetails.exception.description}else{$r.result.result.value|ConvertTo-Json -Compress}; "$label => $v" }
  function Go($u){ Send 'Page.navigate' @{url='about:blank'}|Out-Null; Send 'Page.navigate' @{url=$u}|Out-Null; Start-Sleep -Milliseconds 1800 }
  Send 'Page.enable' @{}|Out-Null
  Send 'Page.addScriptToEvaluateOnNewDocument' @{source="if(!location.search.includes('browser'))Object.defineProperty(navigator,'standalone',{value:true})"}|Out-Null
  function Size($w,$h,$full,$top,$bottom){ Send 'Emulation.setDeviceMetricsOverride' @{width=$w;height=$h;deviceScaleFactor=1;mobile=$true;screenWidth=$w;screenHeight=$full}|Out-Null
    Send 'Emulation.setSafeAreaInsetsOverride' @{insets=@{top=$top;bottom=$bottom}}|Out-Null; Start-Sleep -Milliseconds 250 }
  function Shot($n){ if($Bilder){ $r=Send 'Page.captureScreenshot' @{format='png'}; [IO.File]::WriteAllBytes((Join-Path $Bilder "$n.png"),[Convert]::FromBase64String($r.result.data)) } }
  # Prueft die offene Ansicht: Leiste ganz unten, Inhalt darueber erreichbar, Texte ueber dem Home-Strich und unter der Statusleiste.
  $check=@'
const check=(name,top,bottom)=>{const e=[],box=x=>x.getBoundingClientRect(),near=(a,b)=>Math.abs(a-b)<1;const H=innerHeight,v=document.getElementById('view');
const d=document.querySelector('dialog[open]');const seen=[...document.querySelectorAll('#timer,#dock,#tabs')].filter(x=>x.offsetHeight);
if(d){const b=d.querySelector('.sheet-body');b.scrollTop=1e6;const l=b.lastElementChild;if(!near(box(d).bottom,H))e.push('Fenster endet bei '+box(d).bottom);if(box(l).bottom>H-bottom)e.push('Fensterinhalt zu tief');if(box(d.querySelector('.bar-top button')??d).top<top)e.push('Fenster zu hoch');}
else{const foot=seen.at(-1);if(!near(foot?box(foot).bottom:box(v).bottom,H))e.push('Leiste endet bei '+box(foot??v).bottom+' statt '+H);
for(const x of foot?.querySelectorAll('a span,button')??[])if(x.offsetHeight&&box(x).bottom>H-bottom)e.push('hinter Home-Strich: '+x.textContent);
v.scrollTop=0;const first=v.querySelector('h1,.top,p');if(first&&box(first).top<top)e.push('oben verdeckt');
v.scrollTop=1e6;const p=v.querySelector('.page')??v;const last=[...p.querySelectorAll('*')].filter(x=>x.offsetHeight&&!x.closest('details:not([open])')).reduce((m,x)=>Math.max(m,box(x).bottom),0);
if(seen.length&&last>box(seen[0]).top+1)e.push('Inhalt hinter Leiste: '+last);
if(!seen.length)for(const x of p.querySelectorAll('button,p'))if(x.offsetHeight&&!x.closest('details:not([open])')&&box(x).bottom>H-bottom)e.push('hinter Home-Strich: '+x.textContent);v.scrollTop=0;}
if(document.documentElement.scrollWidth>innerWidth)e.push('zu breit');if(scrollY)e.push('Seite verschoben');return name+': '+(e.join('; ')||'ok');};
const go=async(n)=>{location.hash='#/'+n;await w(450)};
'@
  $all=$check+@'
const out=[];for(const n of ['training','plaene','plaene/beispielplan','plaene/beispielplan/bp-ok-a','plaene/beispielplan/bp-ok-a/aendern','coach/beispielplan','erstellen','verlauf','fortschritt','fortschritt/brustpresse','uebungen','einstellungen']){await go(n);out.push(check(n,TOP,BOTTOM));}
await go('uebungen');await tap('Eigene Übung');out.push(check('Fenster klein',TOP,BOTTOM));document.querySelector('dialog').close();
document.querySelector('.list .row').click();await w(500);out.push(check('Fenster Technik',TOP,BOTTOM));document.querySelector('dialog')?.close();
await go('training');await tap(document.querySelector('#view').innerText.includes('Training fortsetzen')?'Training fortsetzen':'Training starten');out.push(check('Training',TOP,BOTTOM));
for(let n=0;n<4&&(!n||!document.querySelector('.clean-question'));n++){if([...document.querySelectorAll('button')].some(b=>b.textContent==='Überspringen'))await tap('Überspringen');if(!document.querySelector('.step-value input'))await tap('Weiteren Satz');const i=document.querySelectorAll('.step-value input');i[0].value='50';i[0].dispatchEvent(new Event('input'));i[1].value='8';i[1].dispatchEvent(new Event('input'));[...document.querySelectorAll('#dock button')].find(b=>/^Satz \d+ speichern$/.test(b.textContent)).click();await w(800);}if(!document.querySelector('.clean-question'))out.push('keine Frage nach dem letzten Satz');out.push(check('Training mit Pause und Frage',TOP,BOTTOM));
return [out.filter(x=>!x.endsWith(': ok')),out.length+' Ansichten',document.documentElement.offsetHeight,document.body.offsetHeight];
'@
  foreach($c in @(@('iPhone 852 zu kurz',393,793,852,59,34),@('iPhone 852 voll',393,852,852,59,34),@('iPhone ohne Home-Strich zu kurz',375,647,667,20,0),@('iPhone ohne Home-Strich voll',375,667,667,20,0))){
    Size $c[1] $c[2] $c[3] $c[4] $c[5]
    Go "$base/#/training"; Js $c[0] ($all.Replace('TOP',"$($c[4])").Replace('BOTTOM',"$($c[5])")); Shot "$($c[0]) Training"
    Js '  Startseite' "location.hash='#/training';await w(500);return getComputedStyle(document.querySelector('.page')).paddingTop"; Shot "$($c[0]) Start" }
  # Chrome meldet als groesste Hoehe die kurze Flaeche, das iPhone den ganzen Bildschirm. Hier wird dieser Wert eingesetzt.
  Size 393 793 852 59 34; Go "$base/#/plaene"
  Js 'Seite bildschirmhoch, Leiste bleibt' "const r=[...document.styleSheets[0].cssRules].find(x=>x.selectorText==='.installed');const alt=r.style.height;r.style.height=alt.replace('100lvh','852px');await w(200);const a=[document.documentElement.offsetHeight,document.getElementById('tabs').getBoundingClientRect().bottom];return [alt,...a]"
  Js 'Flaeche waechst nach dem Start' "return document.getElementById('tabs').getBoundingClientRect().bottom"; Size 393 852 852 59 34
  Js '  danach' "return [document.getElementById('tabs').getBoundingClientRect().bottom,innerHeight,document.documentElement.scrollHeight]"
  Size 393 660 852 0 0; Go "$base/?browser#/training"; Js 'Safari' ($all.Replace('TOP','0').Replace('BOTTOM','0'))
  Js '  Klasse' "return [document.documentElement.className,getComputedStyle(document.documentElement).overflowY]"
  # Tastatur: Browser verkleinern dafuer die Flaeche, das iPhone schiebt sie nur hoch. Danach muss alles wieder stehen.
  Size 393 852 852 59 34; Go "$base/#/uebungen"; Js 'Tastatur auf' "document.querySelector('input').focus();window.scrollTo(0,200);await w(100);return document.activeElement.type"; Size 393 480 852 59 0
  Js '  Feld sichtbar' "const r=document.activeElement.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight"; Size 393 852 852 59 34
  Js '  Tastatur zu' ($check+"document.activeElement.blur();await w(200);return check('uebungen',59,34)")
} finally { Stop-Process -Id $chrome.Id -Force -ErrorAction SilentlyContinue; Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue; Start-Sleep -Milliseconds 800; Remove-Item -Recurse -Force $S -ErrorAction SilentlyContinue }
