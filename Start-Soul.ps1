$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
function New-SoulSecret {
    $random = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try {
        $bytes = New-Object byte[] 32
        $random.GetBytes($bytes)
        return [BitConverter]::ToString($bytes).Replace('-', '').ToLowerInvariant()
    } finally { $random.Dispose() }
}
if (-not (Test-Path -LiteralPath '.env')) {
    $lines = Get-Content -LiteralPath '.env.production.example' | ForEach-Object {
        if ($_ -match '^(POSTGRES_PASSWORD|SESSION_SECRET|JWT_SECRET)=change-me$') {
            $Matches[1] + '=' + (New-SoulSecret)
        } else { $_ }
    }
    $lines | Set-Content -LiteralPath '.env' -Encoding ascii
}
foreach ($key in @('POSTGRES_PASSWORD','SESSION_SECRET','JWT_SECRET')) {
    if (-not (Select-String -Quiet -Path '.env' -Pattern "^$key=(?!change-me$).+")) {
        throw "Set $key in .env. Existing settings have been preserved."
    }
}
docker compose up -d --build --wait --wait-timeout 240
if ($LASTEXITCODE -ne 0) { throw 'Check Docker Desktop and docker compose logs --tail 80' }
Write-Host 'Soul is ready at http://localhost:6001'
