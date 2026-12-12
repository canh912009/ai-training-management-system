# ==============================================================================
# Script kiểm tra sơ bộ (Pre-check) cho skill code-review
# Mục đích: Bắt lỗi máy móc (file rác, pattern bảo mật, TypeScript, ESLint)
# nhanh, khách quan và giới hạn log ngắn gọn để không làm phình context AI.
# ==============================================================================

$ErrorActionPreference = "Continue"

Write-Host "=== [1/4] Kiem tra file rac editor (*~) ===" -ForegroundColor Cyan
$tildeFiles = Get-ChildItem -Recurse -File -Filter "*~" -ErrorAction SilentlyContinue |
    Where-Object { $_.FullName -notmatch "\\(node_modules|\.git|\.next)\\" }

if ($tildeFiles) {
    Write-Host "[WARN] Phat hien $($tildeFiles.Count) file rac backup (*~):" -ForegroundColor Yellow
    $tildeFiles | Select-Object -First 20 | ForEach-Object { Write-Host "  - $($_.FullName)" }
} else {
    Write-Host "[OK] Khong co file rac *~" -ForegroundColor Green
}

Write-Host "`n=== [2/4] Quet nhanh dau hieu bao mat co ban trong src/ ===" -ForegroundColor Cyan
$secHits = Select-String -Path "src\**\*.ts","src\**\*.tsx" -Pattern "fallback-secret|password:\s*true" -ErrorAction SilentlyContinue
if ($secHits) {
    Write-Host "[CRITICAL] Phat hien pattern bao mat can xem xet:" -ForegroundColor Red
    $secHits | Select-Object -First 20 | ForEach-Object {
        Write-Host "  - $($_.Path):$($_.LineNumber): $($_.Line.Trim())"
    }
} else {
    Write-Host "[OK] Khong thay pattern fallback-secret / password:true" -ForegroundColor Green
}

Write-Host "`n=== [3/4] Kiem tra TypeScript (local tsc --noEmit) ===" -ForegroundColor Cyan
# Luon dung binary local trong node_modules/.bin/tsc de tranh npx tai nham goi tsc@2.0.4 cu
$localTsc = Join-Path $PWD "node_modules\.bin\tsc.cmd"
if (-not (Test-Path $localTsc)) {
    Write-Host "[SKIP] Chua co node_modules\.bin\tsc.cmd (chay 'pnpm install' truoc de bat kiem tra TypeScript)" -ForegroundColor Yellow
} else {
    $tscOutput = & $localTsc --noEmit 2>&1
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[FAIL] Co loi TypeScript (hien thi toi da 30 dong dau):" -ForegroundColor Red
        $tscOutput | Select-Object -First 30 | ForEach-Object { Write-Host "  $_" }
    } else {
        Write-Host "[OK] TypeScript hop le (0 loi)" -ForegroundColor Green
    }
}

Write-Host "`n=== [4/4] Kiem tra ESLint (pnpm lint) ===" -ForegroundColor Cyan
$pnpmCmd = Get-Command pnpm -ErrorAction SilentlyContinue
if (-not (Test-Path (Join-Path $PWD "node_modules"))) {
    Write-Host "[SKIP] Chua cai node_modules (chay 'pnpm install' truoc de bat kiem tra ESLint)" -ForegroundColor Yellow
} elseif (-not $pnpmCmd) {
    Write-Host "[SKIP] Khong tim thay 'pnpm' trong PATH (co the bat bang 'corepack enable' hoac 'npm i -g pnpm')" -ForegroundColor Yellow
} else {
    $lintOutput = pnpm lint 2>&1
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[FAIL] Co loi/canh bao ESLint (hien thi toi da 30 dong dau):" -ForegroundColor Red
        $lintOutput | Select-Object -First 30 | ForEach-Object { Write-Host "  $_" }
    } else {
        Write-Host "[OK] ESLint pass" -ForegroundColor Green
    }
}
