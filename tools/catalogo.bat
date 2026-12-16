@echo off
title Me lo como - armar catalogo (puerto 5180)
cd /d "%~dp0\.."
set CATALOGO=1
call npm run dev -- --port 5180 --strictPort
pause
