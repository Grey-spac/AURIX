$ErrorActionPreference = "Stop"

if (-not $env:SUPABASE_DB_URL) {
  throw "Set SUPABASE_DB_URL in this PowerShell session using the database connection string from Supabase Dashboard > Connect. Do not commit or share it."
}

$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backupDir = Join-Path (Get-Location) "backups/supabase-$timestamp"
New-Item -ItemType Directory -Path $backupDir -Force | Out-Null

Write-Host "Creating Supabase logical backup in $backupDir"
Write-Host "Docker Desktop must be running and Supabase CLI available through npx."

npx supabase db dump --db-url $env:SUPABASE_DB_URL -f (Join-Path $backupDir "roles.sql") --role-only
if ($LASTEXITCODE -ne 0) { throw "Role export failed." }

npx supabase db dump --db-url $env:SUPABASE_DB_URL -f (Join-Path $backupDir "schema.sql")
if ($LASTEXITCODE -ne 0) { throw "Schema export failed." }

npx supabase db dump --db-url $env:SUPABASE_DB_URL -f (Join-Path $backupDir "data.sql") --use-copy --data-only
if ($LASTEXITCODE -ne 0) { throw "Data export failed." }

Write-Host "Backup export completed:"
Get-ChildItem $backupDir | Select-Object Name, Length, LastWriteTime
Write-Warning "Copy this folder to secure storage outside this repository. Storage bucket objects need a separate export."
