# Kleiner Testserver nur fuer die Entwicklung auf diesem PC (keine Installation noetig).
param([int]$Port = 8123)
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$types = @{ '.html'='text/html; charset=utf-8'; '.js'='text/javascript; charset=utf-8'; '.css'='text/css; charset=utf-8';
  '.json'='application/json; charset=utf-8'; '.webmanifest'='application/manifest+json; charset=utf-8'; '.png'='image/png'; '.svg'='image/svg+xml';
  '.webp'='image/webp'; '.mp4'='video/mp4' }
$listener = New-Object Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()
Write-Host "Laeuft auf http://localhost:$Port/"
while ($listener.IsListening) {
  $ctx = $listener.GetContext()
  $res = $ctx.Response
  try {
    $rel = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath).TrimStart('/')
    if ($rel -eq '' -or $rel.EndsWith('/')) { $rel += 'index.html' }
    $file = [IO.Path]::GetFullPath((Join-Path $root $rel))
    $res.Headers.Add('Cache-Control', 'no-store')
    if ($file.StartsWith($root + '\') -and [IO.File]::Exists($file)) {
      $bytes = [IO.File]::ReadAllBytes($file)
      $type = $types[[IO.Path]::GetExtension($file).ToLower()]
      if (-not $type) { $type = 'application/octet-stream' }
      $res.ContentType = $type
      # Videos werden in Teilstuecken angefragt.
      $res.Headers.Add('Accept-Ranges', 'bytes')
      if ($ctx.Request.Headers['Range'] -match '^bytes=(\d+)-(\d*)$' -and [long]$Matches[1] -lt $bytes.Length) {
        $from = [long]$Matches[1]; $last = $bytes.Length - 1
        $to = if ($Matches[2]) { [Math]::Min([long]$Matches[2], $last) } else { $last }
        $res.StatusCode = 206
        $res.Headers.Add('Content-Range', "bytes $from-$to/$($bytes.Length)")
        $part = New-Object byte[] ($to - $from + 1)
        [Array]::Copy($bytes, $from, $part, 0, $part.Length)
        $bytes = $part
      }
    } else {
      $res.StatusCode = 404
      $bytes = [Text.Encoding]::UTF8.GetBytes('Nicht gefunden')
    }
    $res.ContentLength64 = $bytes.Length
    if ($ctx.Request.HttpMethod -ne 'HEAD') { $res.OutputStream.Write($bytes, 0, $bytes.Length) }
  } catch { Write-Host "Fehler: $_" } finally { try { $res.Close() } catch {} }
}
