@echo off
echo Starting SoleX store...
start "" http://localhost:3000
start "" http://localhost:3000/admin
node server.js
pause
