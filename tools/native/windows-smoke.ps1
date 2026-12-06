# Windows job of .github/workflows/native-apps.yml: installs PENUM for Windows as a user would and photographs it.
# Pictures: windows-home (PENUM with no program named), windows-pm, windows-bim, windows-file (sample.penbim double-clicked).
# windows-check.txt lists what the installer put on the machine (files, shortcuts, file types) and what the app logged.
param([string]$Setup, [string]$Out)
$ErrorActionPreference = 'Continue'
New-Item -ItemType Directory -Force -Path $Out | Out-Null
$check = Join-Path $Out 'windows-check.txt'
function Note($x) { $x | Out-String -Width 220 | Tee-Object -FilePath $check -Append }
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
function Shot($name) {
  $b = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
  $bmp = New-Object System.Drawing.Bitmap $b.Width, $b.Height
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.CopyFromScreen($b.Location, [System.Drawing.Point]::Empty, $b.Size)
  $bmp.Save((Join-Path $Out "$name.png"), [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose()
  Note "shot $name ($($b.Width)x$($b.Height))"
}
try { Set-DisplayResolution -Width 1600 -Height 900 -Force -ErrorAction Stop } catch { Note "screen size stays: $($_.Exception.Message)" }

$p = Start-Process -FilePath (Resolve-Path $Setup) -ArgumentList '/S' -Wait -PassThru
Note "installer exit code $($p.ExitCode)"
$dir = Join-Path $env:LOCALAPPDATA 'PENUM'
Note (Get-ChildItem -Recurse $dir | Select-Object FullName, Length)
Note (Get-ChildItem "$env:APPDATA\Microsoft\Windows\Start Menu\Programs" -Recurse -Filter 'PENUM*' | Select-Object FullName)
Note (Get-ChildItem ([Environment]::GetFolderPath('Desktop')) -Filter 'PENUM*' -ErrorAction SilentlyContinue | Select-Object FullName)
foreach ($k in 'HKCU\Software\Classes\.penpm', 'HKCU\Software\Classes\.penbim', 'HKCU\Software\Classes\PENUM.BIM.File\DefaultIcon', 'HKCU\Software\Classes\PENUM.BIM.File\shell\open\command') {
  Note "$k = $(reg query $k /ve 2>&1)"
}
$sh = New-Object -ComObject WScript.Shell
foreach ($l in Get-ChildItem "$env:APPDATA\Microsoft\Windows\Start Menu\Programs" -Recurse -Filter 'PENUM*.lnk') {
  $s = $sh.CreateShortcut($l.FullName); Note "$($l.Name): $($s.TargetPath) $($s.Arguments) icon=$($s.IconLocation)"
}

$exe = Join-Path $dir 'PENUM.exe'
Start-Process $exe
Start-Sleep 20; Shot 'windows-home'
Start-Process $exe -ArgumentList '--app', 'pm'
Start-Sleep 45; Shot 'windows-pm'
Start-Process $exe -ArgumentList '--app', 'bim'
Start-Sleep 45; Shot 'windows-bim'
$f = Join-Path $env:TEMP 'sample.penbim'
Copy-Item tools/native/test/sample.penbim $f
Start-Process $f
Start-Sleep 30; Shot 'windows-file'

Note (Get-Process PENUM -ErrorAction SilentlyContinue | Select-Object Id, MainWindowTitle)
Note (Get-Content "$env:LOCALAPPDATA\io.github.fongdabo.penum\logs\*.log" -ErrorAction SilentlyContinue | Select-Object -Last 150)
