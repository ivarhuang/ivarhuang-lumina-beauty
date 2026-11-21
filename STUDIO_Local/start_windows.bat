@echo off
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel%==0 (
  start "" cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:8765"
  py -3 -m http.server 8765 --bind 127.0.0.1
) else (
  where python >nul 2>nul
  if %errorlevel%==0 (
    start "" cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:8765"
    python -m http.server 8765 --bind 127.0.0.1
  ) else (
    echo Python 3 is required. Install Python 3 then run this file again.
    pause
  )
)
