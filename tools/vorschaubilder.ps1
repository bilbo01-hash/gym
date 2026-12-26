# Erzeugt fehlende kleine Vorschaubilder (media/*-klein.webp) aus den grossen. Vorhandene bleiben unangetastet.
# Aufruf: powershell -ExecutionPolicy Bypass -File tools/vorschaubilder.ps1
$ErrorActionPreference = 'Stop'
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$port = 8128
$prof = Join-Path $env:TEMP ('gym-bilder-' + [Guid]::NewGuid().ToString('N'))
$srv = Start-Process powershell -WindowStyle Hidden -PassThru -ArgumentList "-NoProfile -ExecutionPolicy Bypass -File `"$root\tools\server.ps1`" -Port $port"
try {
  foreach ($i in 1..40) { try { Invoke-WebRequest "http://localhost:$port/version.js" -UseBasicParsing -TimeoutSec 1 | Out-Null; break } catch { Start-Sleep -Milliseconds 150 } }
  $dom = & 'C:\Program Files\Google\Chrome\Application\chrome.exe' --headless=new --disable-gpu --no-first-run "--user-data-dir=$prof" --virtual-time-budget=60000 --dump-dom "http://localhost:$port/tools/vorschaubilder.html" | Out-String
  if ($dom -notmatch 'id="fertig-\d+"') { throw 'Die Seite wurde nicht fertig.' }
  $new = 0
  foreach ($m in [regex]::Matches($dom, '(media/[\w-]+-klein\.webp) ([A-Za-z0-9+/=]+)')) {
    $file = Join-Path $root $m.Groups[1].Value
    if (-not (Test-Path $file)) { [IO.File]::WriteAllBytes($file, [Convert]::FromBase64String($m.Groups[2].Value)); $new++ }
  }
  "$new neue Vorschaubilder"
} finally {
  Stop-Process -Id $srv.Id -Force -ErrorAction SilentlyContinue
  Start-Sleep -Milliseconds 500
  Remove-Item -Recurse -Force $prof -ErrorAction SilentlyContinue
}
