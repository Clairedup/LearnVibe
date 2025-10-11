param(
  [string]$output = "backup-$(Get-Date -Format yyyyMMddHHmmss).sql"
)

if (-not $env:DATABASE_URL) { Write-Error "DATABASE_URL not set"; exit 1 }

$parts = $env:DATABASE_URL -replace 'postgres://',''
# This is a simple helper; in production use managed provider snapshots
Write-Host "Dumping database to $output"
pg_dump $env:DATABASE_URL -f $output
Write-Host "Done"

# Encrypt backup with OpenSSL (AES-256-CBC). Requires BACKUP_ENCRYPTION_KEY (base64) env var.
if (-not $env:BACKUP_ENCRYPTION_KEY) { Write-Warning "BACKUP_ENCRYPTION_KEY not set - skipping encryption"; exit 0 }

$encOut = "$output.enc"
Write-Host "Encrypting backup to $encOut"
# Decode base64 key to binary file
$keyFile = "$env:TEMP\backup_key.bin"
[System.IO.File]::WriteAllBytes($keyFile, [Convert]::FromBase64String($env:BACKUP_ENCRYPTION_KEY))

try{
  # Use OpenSSL if available
  & openssl enc -aes-256-cbc -salt -in $output -out $encOut -pass file:$keyFile
  if ($LASTEXITCODE -ne 0) { Write-Warning "OpenSSL encryption failed"; exit 1 }
  Write-Host "Encrypted backup created: $encOut"

  # Verify by attempting to decrypt to temp file
  $testOut = "$output.test"
  & openssl enc -d -aes-256-cbc -in $encOut -out $testOut -pass file:$keyFile
  if ($LASTEXITCODE -ne 0) { Write-Warning "Encrypted backup failed verification"; exit 1 }
  Remove-Item $testOut -ErrorAction SilentlyContinue
  Write-Host "Backup encryption verified"
}finally{
  Remove-Item $keyFile -ErrorAction SilentlyContinue
}
