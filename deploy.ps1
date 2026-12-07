$ErrorActionPreference = "Stop"

Write-Host "==> 1/4 git fetch" -ForegroundColor Cyan
git fetch
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "==> 2/4 git pull origin main" -ForegroundColor Cyan
git pull origin main
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "==> 3/4 npm run build" -ForegroundColor Cyan
npm run build
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "==> 4/4 firebase deploy" -ForegroundColor Cyan
firebase deploy --only hosting --account invitacioneslovi@gmail.com
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "`nDeploy completado!" -ForegroundColor Green
