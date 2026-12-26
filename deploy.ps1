$ErrorActionPreference = "Stop"
Set-Location "C:\Users\user\Documents\la-mine-dor"

Write-Host "1/3 - Vérification de la vidéo..." -ForegroundColor Cyan
$video = "dist\assets\video\hero-ring.mp4"
if (-not (Test-Path $video)) {
    Write-Host "ERREUR : $video introuvable." -ForegroundColor Red
    exit 1
}
New-Item -ItemType Directory -Path "assets\video" -Force | Out-Null
Copy-Item $video "assets\video\hero-ring.mp4" -Force

Write-Host "2/3 - Envoi sur GitHub (amerouf-pixel/cautious-octo-meme)..." -ForegroundColor Cyan
git add -A
$status = git status --porcelain
if ($status) {
    git commit -m "Mise a jour La Mine d'Or ($(Get-Date -Format 'yyyy-MM-dd HH:mm'))"
}
git remote remove origin 2>$null
git remote add origin "https://github.com/amerouf-pixel/cautious-octo-meme.git"
git branch -M main
git push -u origin main --force

Write-Host "3/3 - Déploiement Vercel (dist -> la-mine-dor.vercel.app)..." -ForegroundColor Cyan
Set-Location "C:\Users\user\Documents\la-mine-dor\dist"
$env:NODE_OPTIONS = "--dns-result-order=ipv4first"
vercel --prod --yes

Set-Location "C:\Users\user\Documents\la-mine-dor"
Write-Host "TERMINÉ : GitHub et Vercel sont à jour." -ForegroundColor Green
