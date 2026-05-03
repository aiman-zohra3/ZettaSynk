@echo off
echo Starting ZettaSynk Backend (port 8000)...
start "Backend" cmd /k "cd backend && python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000"
timeout /t 5 >nul
echo Starting ZettaSynk Frontend (port 3000)...
start "Frontend" cmd /k "cd frontend && npm run dev"
echo.
echo ZettaSynk is starting...
echo Backend: http://localhost:8000
echo Frontend: http://localhost:3000
