# Windows job of .github/workflows/native-apps.yml: installs PENUM for Windows as a user would and photographs it.
# Pictures: windows-home (PENUM with no program named), windows-pm, windows-mep (PENUM PM's page opening PENUM MEP),
# windows-bim, windows-file-pm (sample.penpm double-clicked), windows-file (sample.penbim double-clicked).
# windows-check.txt lists what the installer put on the machine (files, shortcuts, file types), what the pages answered
# (through WebView2's DevTools port and tools/native/cdp.mjs) and what the app logged.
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

# the pages can be asked what they see through a DevTools port, which the app opens only for this (main.rs devtools())
$env:PENUM_DEVTOOLS_PORT = '9222'
$answers = New-Object System.Collections.Generic.List[string]
function Page($app, $js) {
  $r = (node tools/native/cdp.mjs 9222 "https://fongdabo.github.io/penum/$app/" $js 2>&1 | Out-String).Trim()
  Note "$app> $r"; $answers.Add("$app> $r")
}

$exe = Join-Path $dir 'PENUM.exe'
Start-Process $exe
Start-Sleep 20; Shot 'windows-home'
Start-Process $exe -ArgumentList '--app', 'pm'
Start-Sleep 45; Shot 'windows-pm'
Page 'pm' 'JSON.stringify({shell: window.__penumShell, native: window.penumNative || null, launchQueue: typeof window.launchQueue, title: document.title})'

# a program button, as goApp() in MEP/BIM presses it: the app opens PENUM MEP in its own window
Page 'pm' "(() => { const u = new URL('../mep/', location.href).href; const w = window.open('', 'penum-mep'); if (w.location.href === 'about:blank') w.location.href = u; w.focus(); return 'asked' })()"
Start-Sleep 40; Shot 'windows-mep'
Page 'mep' 'JSON.stringify({shell: !!window.__penumShell, title: document.title, href: location.href})'

Start-Process $exe -ArgumentList '--app', 'bim'
Start-Sleep 45; Shot 'windows-bim'

# double-clicked files: a .penpm goes to the open PENUM PM (watched as it arrives), a .penbim to PENUM BIM
Page 'pm' 'window.__got = []; const f0 = window.pmFileIn; window.pmFileIn = function (t, n) { window.__got.push([n, String(t).length]); return f0.apply(this, arguments) }; "watching"'
$f = Join-Path $env:TEMP 'sample.penpm'
Copy-Item tools/native/test/sample.penpm $f
Start-Process $f
Start-Sleep 20; Shot 'windows-file-pm'
Page 'pm' 'JSON.stringify({got: window.__got, pend: (typeof PF !== "undefined" && PF.pend || []).map(x => [x.file, x.text.length]), projects: typeof DB !== "undefined" && DB.projects ? Object.values(DB.projects).map(p => p.name) : null})'
$f = Join-Path $env:TEMP 'sample.penbim'
Copy-Item tools/native/test/sample.penbim $f
Start-Process $f
Start-Sleep 30; Shot 'windows-file'
Page 'bim' 'JSON.stringify({launch: typeof BS !== "undefined" ? BS.launch || 0 : null, title: document.title, link: window.__penumShell && window.__penumShell.link})'

Note (Get-Process PENUM -ErrorAction SilentlyContinue | Select-Object Id, MainWindowTitle)
Note (Get-Content "$env:LOCALAPPDATA\io.github.fongdabo.penum\logs\*.log" -ErrorAction SilentlyContinue | Select-Object -Last 150)

# The verdict: the install itself has to work. What the pages answered is shown on the run (annotations) and in the
# pictures, for a person to judge; a page check that could not run does not stop a release.
$bad = @()
if ($p.ExitCode -ne 0) { $bad += "installer exit code $($p.ExitCode)" }
if (-not (Test-Path $exe)) { $bad += 'PENUM.exe is not installed' }
foreach ($n in 'PENUM PM', 'PENUM MEP', 'PENUM BIM') {
  if (-not (Test-Path "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\$n.lnk")) { $bad += "no Start menu icon $n" }
}
foreach ($a in $answers) { Write-Output "::notice title=Page answer::$($a -replace '[\r\n]+', ' ')" }
$log = (Get-Content "$env:LOCALAPPDATA\io.github.fongdabo.penum\logs\*.log" -ErrorAction SilentlyContinue | Select-Object -Last 25) -join ' | '
Write-Output "::notice title=App log::$log"
if ($bad.Count) { Write-Output "::error title=PENUM for Windows install::$($bad -join '; ')"; exit 1 }
exit 0
