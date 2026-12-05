$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
Get-CimInstance Win32_Process -Filter "Name='node.exe'" | ForEach-Object {
  $cmd = $_.CommandLine
  if (-not $cmd) { return }
  if ($cmd -match "telegram-poll" -or ($cmd -match "next" -and $cmd -like "*$root*")) {
    try { Stop-Process -Id $_.ProcessId -Force -ErrorAction Stop } catch {}
  }
}
