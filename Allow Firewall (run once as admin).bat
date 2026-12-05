@echo off
:: Lets phones reach Party Game Master through the Windows firewall (ports 80 and 3000).
net session >nul 2>&1 || (echo Please right-click this file and choose "Run as administrator". & pause & exit /b 1)
netsh advfirewall firewall delete rule name="Party Game Master" >nul 2>&1
netsh advfirewall firewall add rule name="Party Game Master" dir=in action=allow protocol=TCP localport=80,3000 profile=any
echo Done. Phones on your Wi-Fi/hotspot can now connect.
pause
