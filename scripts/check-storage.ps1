param(
  [string]$path = "uploads",
  [int]$warnMB = 500
)

Write-Host "Checking storage usage for $path"
if (-not (Test-Path $path)) { Write-Host "Path not found: $path"; exit 1 }
$size = Get-ChildItem -Recurse $path | Measure-Object -Property Length -Sum
$mb = [math]::Round($size.Sum / 1MB, 2)
Write-Host "Total uploads size: $mb MB"
if ($mb -gt $warnMB) { Write-Warning "Storage exceeds warning threshold ($warnMB MB)"; exit 2 }
Write-Host "OK"
