# PrepPulse AI — One-Command Launcher (PowerShell)
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$nodeDir = "$env:LOCALAPPDATA\Programs\nodejs"

Write-Host "Starting PrepPulse AI Mock Interview Platform..." -ForegroundColor Cyan

# Launch FastAPI Backend
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\backend'; .\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000"

# Launch React Frontend (Vite)
Start-Process powershell -ArgumentList "-NoExit", "-Command", "`$env:PATH = '$nodeDir;' + `$env:PATH; cd '$root\frontend'; npm.cmd run dev"

Start-Sleep -Seconds 3
Start-Process "http://localhost:5173"
Write-Host "Frontend: http://localhost:5173" -ForegroundColor Green
Write-Host "FastAPI Docs: http://127.0.0.1:8000/docs" -ForegroundColor Green
Write-Host "Demo Login: demo@preppulse.ai / DemoPass123!" -ForegroundColor Yellow
