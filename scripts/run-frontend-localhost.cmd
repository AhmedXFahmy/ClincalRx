@echo off
cd /d "%~dp0..\frontend"
"C:\Program Files\nodejs\npm.cmd" run web -- --port 8081 --host localhost > "%~dp0..\runtime-logs\frontend-localhost.out.log" 2> "%~dp0..\runtime-logs\frontend-localhost.err.log"
