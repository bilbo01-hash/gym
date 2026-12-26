# Erzeugt die App-Symbole (Kurzhantel auf dunklem Grund).
Add-Type -AssemblyName System.Drawing
$out = Join-Path $PSScriptRoot '..\icons'
function New-Icon([int]$size, [string]$name, [double]$scale) {
  $bmp = New-Object Drawing.Bitmap $size, $size
  $g = [Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = 'AntiAlias'
  $g.Clear([Drawing.ColorTranslator]::FromHtml('#16201a'))
  $brush = New-Object Drawing.SolidBrush ([Drawing.ColorTranslator]::FromHtml('#8ddb9c'))
  $g.TranslateTransform($size / 2, $size / 2)
  $g.RotateTransform(-30)
  $u = $size * $scale / 100
  # x, y, Breite, Hoehe relativ zur Mitte
  $rects = @(@(-22,-5,44,10), @(-34,-26,13,52), @(21,-26,13,52), @(-46,-17,10,34), @(36,-17,10,34))
  foreach ($r in $rects) {
    $x=$r[0]*$u; $y=$r[1]*$u; $w=$r[2]*$u; $h=$r[3]*$u; $d=[Math]::Min([Math]::Min($w,$h), 7*$u)
    $p = New-Object Drawing.Drawing2D.GraphicsPath
    $p.AddArc($x,$y,$d,$d,180,90); $p.AddArc($x+$w-$d,$y,$d,$d,270,90)
    $p.AddArc($x+$w-$d,$y+$h-$d,$d,$d,0,90); $p.AddArc($x,$y+$h-$d,$d,$d,90,90)
    $p.CloseFigure(); $g.FillPath($brush, $p)
  }
  $g.Dispose()
  $bmp.Save((Join-Path $out $name), [Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}
New-Icon 180 'icon-180.png' 0.80
New-Icon 192 'icon-192.png' 0.80
New-Icon 512 'icon-512.png' 0.80
New-Icon 512 'icon-maskable-512.png' 0.66
