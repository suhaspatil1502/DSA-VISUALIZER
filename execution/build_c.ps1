# Build and optionally run the Native C99 DSA Backend Server
param(
    [switch]$Run,
    [int]$Port = 3000
)

$ErrorActionPreference = "Stop"
$Root = Resolve-Path (Join-Path $PSScriptRoot "..")
Push-Location $Root

try {
    Write-Host "Compiling Native C99 Backend Server (All 10 Modules)..." -ForegroundColor Cyan
    gcc -O2 -Wall -Wextra -std=c99 backend/server.c backend/dsa_stack.c backend/dsa_queue_ll.c backend/dsa_sparse_csll.c backend/dsa_trees_graph.c -o backend/dsa_server.exe -lws2_32 -lm
    Write-Host "Build succeeded: backend\dsa_server.exe" -ForegroundColor Green

    if ($Run) {
        & ".\backend\dsa_server.exe" $Port
    }
} finally {
    Pop-Location
}
