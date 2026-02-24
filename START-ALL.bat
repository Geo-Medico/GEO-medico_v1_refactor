@echo off
echo ========================================
echo   Starting Healthcare Platform
echo ========================================
echo.

echo Stopping existing Node processes...
taskkill /F /IM node.exe 2>nul
timeout /t 2 >nul

echo.
echo Starting User Service on port 3001...
start "User Service" cmd /k "cd /d %~dp0services\user-service && npm start"
timeout /t 4 >nul

echo Starting API Gateway on port 8080...
start "API Gateway" cmd /k "cd /d %~dp0services\api-gateway && npm start"
timeout /t 3 >nul

echo Starting Frontend on port 3000...
start "Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo ========================================
echo   All services starting!
echo ========================================
echo.
echo Wait 15 seconds then open:
echo   http://localhost:3000
echo.
echo Service windows are open - check them for any errors.
echo.
pause
