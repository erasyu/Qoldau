$files = @(
  (Join-Path $PSScriptRoot "..\start.bat"),
  (Join-Path $PSScriptRoot "..\stop.bat"),
  (Join-Path $PSScriptRoot "stop-nodes.ps1"),
  (Join-Path $PSScriptRoot "..\web\scripts\run-web.cmd"),
  (Join-Path $PSScriptRoot "..\web\scripts\run-bot.cmd")
)
foreach ($f in $files) {
  $path = (Resolve-Path $f).Path
  $t = [IO.File]::ReadAllText($path) -replace "`r`n", "`n" -replace "`n", "`r`n"
  [IO.File]::WriteAllText($path, $t)
  Write-Output "crlf $path"
}
