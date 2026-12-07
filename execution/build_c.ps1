# Build and optionally run the Native C99 DSA Backend Server
param(
    [switch]$Run,
    [int]$Port = 3000
)

$ErrorActionPreference = "Stop"
$Root = Resolve-Path (Join-Path $PSScriptRoot "..")
Push-Location $Root

try {
    Write-Host "Compiling Native C99 Backend Server..." -ForegroundColor Cyan
    gcc -O2 -Wall -Wextra -std=c99 backend/server.c backend/dsa_stack.c backend/dsa_queue_ll.c -o backend/dsa_server.exe -lws2_32 -lm
    Write-Host "Build succeeded: backend\dsa_server.exe" -ForegroundColor Green

    if ($Run) {
        & ".\backend\dsa_server.exe" $Port
    }
} finally {
    Pop-Location
}
