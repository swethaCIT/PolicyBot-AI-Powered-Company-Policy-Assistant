param(
    [string]$SourceDir = (Join-Path $PSScriptRoot "policy-docs"),
    [string]$ApiBaseUrl = "http://localhost:8080"
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path $SourceDir)) {
    Write-Host "Folder not found: $SourceDir" -ForegroundColor Red
    exit 1
}

$pdfFiles = Get-ChildItem -Path $SourceDir -Filter "*.pdf" -File
if ($pdfFiles.Count -eq 0) {
    Write-Host "No PDF files found in: $SourceDir" -ForegroundColor Yellow
    Write-Host "Copy your 4 PDF files into that folder, then run .\upload-documents.ps1 again."
    exit 0
}

# Verify backend is reachable
try {
    $health = Invoke-RestMethod -Uri "$ApiBaseUrl/api/health" -Method Get
    Write-Host "Backend status: $($health.status)" -ForegroundColor Green
} catch {
    Write-Host "Cannot reach backend at $ApiBaseUrl. Start it first with .\mvnw.cmd spring-boot:run" -ForegroundColor Red
    exit 1
}

Write-Host "Found $($pdfFiles.Count) PDF file(s) in $SourceDir`n"

foreach ($file in $pdfFiles) {
    Write-Host "Uploading: $($file.Name)..." -NoNewline
    $response = & curl.exe -s -w "`n%{http_code}" -F "file=@$($file.FullName);type=application/pdf" "$ApiBaseUrl/api/documents/upload"
    $lines = $response -split "`r?`n"
    $statusCode = $lines[-1]
    $body = ($lines[0..($lines.Length - 2)] -join "`n")

    if ($statusCode -eq "201") {
        Write-Host " OK (201)" -ForegroundColor Green
        Write-Host "  $body"
    } else {
        Write-Host " FAILED ($statusCode)" -ForegroundColor Red
        Write-Host "  $body"
    }
}

Write-Host "`nAll documents currently stored in MySQL:" -ForegroundColor Cyan
$allDocs = Invoke-RestMethod -Uri "$ApiBaseUrl/api/documents" -Method Get
$allDocs | Format-Table id, filename, status, uploadedAt -AutoSize
