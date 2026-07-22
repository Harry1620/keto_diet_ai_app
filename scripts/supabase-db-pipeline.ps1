param(
  [ValidateSet("Validate", "DryRun", "Push")]
  [string]$Mode = "Validate",

  [string]$ProjectRef = "",

  [switch]$SkipLink,

  [switch]$IngestKnowledge,

  [string]$OrganizationId = "",

  [string]$BackendEnvPath = "backend/.env",

  [string]$FrontendEnvPath = "frontend/.env.local"
)

$ErrorActionPreference = "Stop"

function Write-Step {
  param([string]$Message)
  Write-Host ""
  Write-Host "==> $Message" -ForegroundColor Cyan
}

function Fail {
  param([string]$Message)
  Write-Error $Message
  exit 1
}

function Get-RepoRoot {
  $root = git rev-parse --show-toplevel 2>$null
  if (-not $root) {
    Fail "Run this script from inside the git repository."
  }
  return $root.Trim()
}

function Read-EnvFile {
  param([string]$Path)

  $values = @{}
  if (-not (Test-Path $Path)) {
    return $values
  }

  foreach ($line in Get-Content $Path) {
    $trimmed = $line.Trim()
    if (-not $trimmed -or $trimmed.StartsWith("#")) {
      continue
    }
    $parts = $trimmed.Split("=", 2)
    if ($parts.Count -eq 2) {
      $values[$parts[0].Trim()] = $parts[1].Trim()
    }
  }

  return $values
}

function Assert-Command {
  param([string]$Name)
  if (-not (Get-Command $Name -ErrorAction SilentlyContinue)) {
    Fail "Missing required command: $Name"
  }
}

function Assert-EnvValue {
  param(
    [hashtable]$Values,
    [string]$Key,
    [string]$Path
  )

  if (-not $Values.ContainsKey($Key) -or -not $Values[$Key]) {
    Fail "Missing $Key in $Path"
  }

  $value = $Values[$Key]
  if ($value -match "your-|YOUR_|YOUR-|example|placeholder") {
    Fail "$Key in $Path still looks like a placeholder."
  }
}

function Assert-Migrations {
  $migrationDir = "supabase/migrations"
  if (-not (Test-Path $migrationDir)) {
    Fail "Missing $migrationDir"
  }

  $migrations = Get-ChildItem $migrationDir -Filter "*.sql" | Sort-Object Name
  if ($migrations.Count -eq 0) {
    Fail "No Supabase migrations found."
  }

  $invalid = $migrations | Where-Object { $_.Name -notmatch "^\d{12}_.+\.sql$" }
  if ($invalid.Count -gt 0) {
    Fail "Migration files must use timestamp_name.sql format: $($invalid.Name -join ', ')"
  }

  Write-Host "Found $($migrations.Count) migrations:"
  foreach ($migration in $migrations) {
    Write-Host "  - $($migration.Name)"
  }
}

$repoRoot = Get-RepoRoot
Set-Location $repoRoot

Write-Step "Validating repository database setup"
Assert-Command "git"
Assert-Migrations

$backendEnv = Read-EnvFile $BackendEnvPath
$frontendEnv = Read-EnvFile $FrontendEnvPath

if (-not (Test-Path $BackendEnvPath)) {
  Fail "Missing $BackendEnvPath. Copy backend/.env.example to backend/.env first."
}
if (-not (Test-Path $FrontendEnvPath)) {
  Fail "Missing $FrontendEnvPath. Copy frontend/.env.example to frontend/.env.local first."
}

Assert-EnvValue $backendEnv "SUPABASE_URL" $BackendEnvPath
Assert-EnvValue $backendEnv "SUPABASE_PUBLISHABLE_KEY" $BackendEnvPath
Assert-EnvValue $backendEnv "SUPABASE_SECRET_KEY" $BackendEnvPath
Assert-EnvValue $frontendEnv "VITE_SUPABASE_URL" $FrontendEnvPath
Assert-EnvValue $frontendEnv "VITE_SUPABASE_PUBLISHABLE_KEY" $FrontendEnvPath

if ($Mode -eq "Validate") {
  Write-Step "Validation complete"
  Write-Host "No remote database changes were made."
  exit 0
}

Assert-Command "supabase"

if (-not $SkipLink) {
  if (-not $ProjectRef) {
    Fail "ProjectRef is required for $Mode unless -SkipLink is set."
  }
  Write-Step "Linking Supabase project"
  supabase link --project-ref $ProjectRef
}

Write-Step "Running migration dry-run"
supabase db push --dry-run

if ($Mode -eq "DryRun") {
  Write-Step "Dry-run complete"
  Write-Host "No remote database changes were made."
  exit 0
}

Write-Step "Applying migrations"
supabase db push

if ($IngestKnowledge) {
  Assert-Command "npm"
  Write-Step "Ingesting default knowledge library"
  Push-Location "backend"
  try {
    if ($OrganizationId) {
      npm run ingest:knowledge:persist -- --organization-id $OrganizationId
    } else {
      npm run ingest:knowledge:persist
    }
  } finally {
    Pop-Location
  }
}

Write-Step "Database pipeline complete"
Write-Host "Migrations are applied. Verify auth URLs and run the MVP smoke checklist."
