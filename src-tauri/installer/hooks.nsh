; Extra steps for the Windows installer, run by Tauri's own script.

!macro NSIS_HOOK_PREINSTALL
  ; Up to 1.1.6 the program was files.exe. Close it if it is waiting in the
  ; notification area; otherwise it keeps running and the new version cannot
  ; start. By full path: other apps have a files.exe too. Through WMI, because
  ; this installer is 32-bit and Get-Process cannot see a 64-bit app's path.
  ${If} ${FileExists} "$INSTDIR\files.exe"
    System::Call 'kernel32::SetEnvironmentVariable(t "HUNCH_OLD", t "$INSTDIR\files.exe")'
    nsExec::Exec `powershell -NoProfile -NonInteractive -Command "Get-CimInstance Win32_Process | Where-Object { $$_.ExecutablePath -eq $$env:HUNCH_OLD } | ForEach-Object { Stop-Process -Id $$_.ProcessId -Force }"`
    Pop $0
    Sleep 500
  ${EndIf}
!macroend
