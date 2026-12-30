# Builds standalone single-file MossAndMortar.exe with custom icon & embedded game assets
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$csc = "C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if (-not (Test-Path $csc)) { throw "csc.exe not found at $csc" }

# 1. Generate custom cozy pixel-art sprout/conservatory icon (moss.ico) using System.Drawing
Add-Type -AssemblyName System.Drawing
$bmp = New-Object System.Drawing.Bitmap 64, 64
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.Clear([System.Drawing.Color]::Transparent)

# Warm timber medallion background + brass rim
$bgBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 38, 56, 43))
$rimPen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(255, 224, 180, 88), 4)
$g.FillEllipse($bgBrush, 3, 3, 58, 58)
$g.DrawEllipse($rimPen, 4, 4, 56, 56)

# Golden sun halo behind sprout
$sunBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(180, 255, 214, 102))
$g.FillEllipse($sunBrush, 20, 12, 24, 24)

# Sprouting moss leaves & brass stem
$stemPen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(255, 118, 214, 132), 4)
$g.DrawLine($stemPen, 32, 48, 32, 24)
$leafBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 107, 199, 116))
$g.FillEllipse($leafBrush, 14, 20, 19, 12)
$g.FillEllipse($leafBrush, 31, 18, 19, 12)
$potBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 148, 92, 58))
$g.FillRectangle($potBrush, 22, 44, 20, 9)
$g.Dispose()

$icoPath = Join-Path $root "launcher\moss.ico"
$ms = New-Object System.IO.MemoryStream
$bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
$pngBytes = $ms.ToArray()
$ms.Dispose()
$bmp.Dispose()

# Write PNG-based ICO container (supported on Vista+ / Windows 10 / 11)
$fs = [System.IO.File]::Create($icoPath)
$bw = New-Object System.IO.BinaryWriter($fs)
$bw.Write([UInt16]0)   # reserved
$bw.Write([UInt16]1)   # type icon
$bw.Write([UInt16]1)   # count
$bw.Write([byte]64)    # width
$bw.Write([byte]64)    # height
$bw.Write([byte]0)     # colors
$bw.Write([byte]0)     # reserved
$bw.Write([UInt16]1)   # planes
$bw.Write([UInt16]32)  # bpp
$bw.Write([UInt32]$pngBytes.Length)
$bw.Write([UInt32]22)  # offset
$bw.Write($pngBytes)
$bw.Close()
$fs.Close()

# 2. Collect all game files as embedded resources prefixed "MM/"
$resArgs = @()
$include = @("index.html", "styles.css")
foreach ($rel in $include) {
  $full = Join-Path $root $rel
  if (Test-Path $full) { $resArgs += "/resource:`"$full`",MM/$rel" }
}
foreach ($sub in @("data", "src")) {
  $dir = Join-Path $root $sub
  if (Test-Path $dir) {
    Get-ChildItem -Path $dir -File -Filter "*.js" | ForEach-Object {
      $rel = "$sub/$($_.Name)"
      $resArgs += "/resource:`"$($_.FullName)`",MM/$rel"
    }
  }
}

$outExe = Join-Path $root "MossAndMortar.exe"
$srcCs = Join-Path $root "launcher\Program.cs"
$cmdArgs = @(
  "/target:winexe",
  "/optimize+",
  "/out:`"$outExe`"",
  "/win32icon:`"$icoPath`"",
  "/r:System.Windows.Forms.dll",
  "/r:System.Drawing.dll"
) + $resArgs + @("`"$srcCs`"")

Write-Host "Compiling MossAndMortar.exe with $($resArgs.Count) embedded game files..."
$proc = Start-Process -FilePath $csc -ArgumentList $cmdArgs -NoNewWindow -Wait -PassThru
if ($proc.ExitCode -ne 0) { throw "Compilation failed with exit code $($proc.ExitCode)" }

$info = Get-Item $outExe
Write-Host "SUCCESS: $($info.FullName) ($([Math]::Round($info.Length / 1KB, 1)) KB)"
