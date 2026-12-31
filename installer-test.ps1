$ErrorActionPreference = 'Stop'
$script:bad = 0
function Check($name, $ok, $detail) { if ($ok) { "PASS  $name  $detail" } else { "FAIL  $name  $detail"; $script:bad++ } }
function Entry { Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*' | Where-Object { $_.DisplayName -eq 'Hunch' } }
function Procs($dir) { @(Get-CimInstance Win32_Process | Where-Object { $_.ExecutablePath -like "$dir\*" }) }
function Links { $sh = New-Object -ComObject WScript.Shell; Get-ChildItem "$env:APPDATA\Microsoft\Windows\Start Menu\Programs", "$env:USERPROFILE\Desktop" -Recurse -Filter Hunch*.lnk -ErrorAction SilentlyContinue | ForEach-Object { [pscustomobject]@{ Link = $_.FullName; Target = $sh.CreateShortcut($_.FullName).TargetPath } } }
function Install($exe) { $p = Start-Process $exe '/S' -PassThru; if (-not $p.WaitForExit(180000)) { throw 'installer hung' }; $p.ExitCode }

$old = "$env:RUNNER_TEMP\old.exe"
Invoke-WebRequest 'https://github.com/Keystones-Lab/hunch/releases/download/v1.1.6/Hunch_1.1.6_x64-setup.exe' -OutFile $old -UseBasicParsing
Check 'old installer is the published one' ((Get-FileHash $old).Hash -eq '9E8375246F7EB0B0408AF38FB5C9DAA8C263F0763CAB916A8F906BCEEE3B8E84') ''
$new = (Get-ChildItem src-tauri\target\release\bundle\nsis\Hunch_1.1.7_x64-setup.exe).FullName

'== upgrade while 1.1.6 is running'
Check '1.1.6 installs' ((Install $old) -eq 0) ''
$dir = (Entry).InstallLocation.Trim('"'); "folder: $dir  version: $((Entry).DisplayVersion)"
Get-ChildItem $dir | ForEach-Object { "  $($_.Name)" }
$tries = 0; do { $tries++; Start-Process "$dir\files.exe"; Start-Sleep 15 } until ((Procs $dir).Count -gt 0 -or $tries -ge 5)
"1.1.6 stayed open on try $tries"
Check '1.1.6 is running before the upgrade' ((Procs $dir).Count -gt 0) ''
$data = "$env:LOCALAPPDATA\com.keystoneslab.hunch"
$db = Get-ChildItem $data -Recurse -Filter hunch.db -ErrorAction SilentlyContinue | Select-Object -First 1
Check '1.1.6 made its index' ($null -ne $db) "$($db.FullName)"
$made = $db.CreationTimeUtc
Check '1.1.7 installs over it' ((Install $new) -eq 0) ''
Get-ChildItem $dir | ForEach-Object { "  $($_.Name)" }
Check 'old program is closed' (-not (Procs $dir | Where-Object Name -eq 'files.exe')) ''
Check 'one entry in Installed apps, 1.1.7' (@(Entry).Count -eq 1 -and (Entry).DisplayVersion -eq '1.1.7') "$((Entry).DisplayVersion)"
Check 'hunch.exe is 1.1.7' ((Get-Item "$dir\hunch.exe").VersionInfo.ProductVersion -like '1.1.7*') ''
"leftover files.exe: $(Test-Path "$dir\files.exe")"
$l = @(Links); $l | ForEach-Object { "  $($_.Link) -> $($_.Target)" }
Check 'shortcuts open hunch.exe' (-not ($l | Where-Object { $_.Target -notlike '*\hunch.exe' })) "$($l.Count) shortcuts"
Procs $dir | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
Start-Process "$dir\hunch.exe"; Start-Sleep 25
Check '1.1.7 runs after the upgrade' (@(Procs $dir | Where-Object Name -eq 'hunch.exe').Count -gt 0) ''
Check 'index is kept' ((Test-Path $db.FullName) -and (Get-Item $db.FullName).CreationTimeUtc -eq $made) ''

'== uninstall'
Procs $dir | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }; Start-Sleep 2
Start-Process "$dir\uninstall.exe" '/S' -Wait; Start-Sleep 8
Check 'uninstalled' (-not (Entry) -and -not (Test-Path "$dir\hunch.exe")) ''
"left in folder: $((Get-ChildItem $dir -ErrorAction SilentlyContinue).Name -join ', ')"

'== fresh install, five first launches'
Remove-Item $data -Recurse -Force -ErrorAction SilentlyContinue
Check '1.1.7 installs fresh' ((Install $new) -eq 0) ''
1..5 | ForEach-Object {
  Remove-Item $data -Recurse -Force -ErrorAction SilentlyContinue
  $p = Start-Process "$dir\hunch.exe" -PassThru; Start-Sleep 10
  Check "first launch $_" (-not $p.HasExited) ''
  Procs $dir | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }; Start-Sleep 2
}
"$script:bad failed"; if ($script:bad) { exit 1 }
