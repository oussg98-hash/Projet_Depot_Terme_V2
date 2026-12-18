
@echo off
setlocal
title Application IA - Prediction bancaire

cd /d "%~dp0"

set "PORT=8002"
set "URL=http://127.0.0.1:%PORT%/interface"

echo ========================================
echo   APPLICATION IA - DEPOT A TERME
echo ========================================
echo.
echo Demarrage de FastAPI...
echo.

start "Serveur IA" cmd /k "python -m uvicorn app:app --host 127.0.0.1 --port %PORT%"

echo Attente du serveur...

powershell -NoProfile -Command "$url='http://127.0.0.1:%PORT%/'; for($i=0; $i -lt 30; $i++){ try { $r=Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 2; if($r.StatusCode -eq 200){ exit 0 } } catch {} ; Start-Sleep -Seconds 1 }; exit 1"

if errorlevel 1 (
    echo.
    echo ERREUR : Le serveur ne repond pas.
    echo Verifiez la fenetre Serveur IA.
    pause
    exit /b 1
)

echo.
echo Ouverture de l'interface...
start "" "%URL%"

endlocal
exit
