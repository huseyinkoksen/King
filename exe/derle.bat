@echo off
rem King.exe ve King-Sunucu.exe dosyalarini uretir. Windows ile gelen derleyiciyi kullanir.
cd /d "%~dp0"
set CSC=%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\csc.exe
"%CSC%" /nologo /codepage:65001 /win32icon:king.ico /out:..\King-Sunucu.exe Sunucu.cs || exit /b 1
"%CSC%" /nologo /codepage:65001 /win32icon:king.ico /target:winexe /r:System.Windows.Forms.dll /out:..\King.exe Oyun.cs || exit /b 1
echo Hazir: King.exe ve King-Sunucu.exe
