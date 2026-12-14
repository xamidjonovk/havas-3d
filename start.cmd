@echo off
setlocal
where py >nul 2>&1
if not errorlevel 1 (
    py -3 "%~dp0tools\serve.py" %*
    exit /b
)
python "%~dp0tools\serve.py" %*
if errorlevel 1 pause
