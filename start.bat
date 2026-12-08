@echo off
rem Starts Puka Puka Fight Helper on this computer and opens it in the browser. Close this window to stop it.
rem Options are passed on to serve.py, e.g. start.bat --port 9000
title Puka Puka Fight Helper
cd /d "%~dp0"
python serve.py %*
if errorlevel 1 pause
