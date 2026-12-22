@echo off
rem Copies Brightbug to the shared folder and puts an icon on this profile's desktop.
rem No administrator rights needed. Run it once in each Windows profile.
rem "Install.cmd /quiet" does the same without opening Brightbug or pausing.
rem The shared folder is still called "AI Course", the app's first name, so that
rem progress and the icons of other profiles keep working.
setlocal
set "SRC=%~dp0"
set "DEST=%PUBLIC%\AI Course"
if not exist "%SRC%course.html" goto missing
if not exist "%SRC%brightbug.ico" goto missing

if /i "%SRC%"=="%DEST%\" goto shortcut
if not exist "%DEST%" mkdir "%DEST%"
for %%F in (course.html brightbug.ico Install.cmd "How to install.txt") do (
  copy /y "%SRC%%%~F" "%DEST%\" >nul || goto failed
)

:shortcut
rem Makes the Brightbug icon, then takes away the old "AI Course" icon if it opened this same app.
powershell -NoProfile -Command "$ErrorActionPreference='Stop'; $d=Join-Path $env:PUBLIC 'AI Course'; $page=Join-Path $d 'course.html'; $edge=@(${env:ProgramFiles(x86)},$env:ProgramFiles) | ForEach-Object { Join-Path $_ 'Microsoft\Edge\Application\msedge.exe' } | Where-Object { Test-Path $_ } | Select-Object -First 1; $desk=[Environment]::GetFolderPath('Desktop'); $w=New-Object -ComObject WScript.Shell; $s=$w.CreateShortcut((Join-Path $desk 'Brightbug.lnk')); if($edge){ $s.TargetPath=$edge; $s.Arguments='--app='+([Uri]$page).AbsoluteUri } else { $s.TargetPath=$page }; $s.IconLocation=(Join-Path $d 'brightbug.ico'); $s.WorkingDirectory=$d; $s.Description='Brightbug: learn AI'; $s.Save(); $old=Join-Path $desk 'AI Course.lnk'; if(Test-Path $old){ $o=$w.CreateShortcut($old); if(($o.Arguments -like ('*'+([Uri]$page).AbsoluteUri+'*')) -or ($o.TargetPath -eq $page)){ Remove-Item $old } }"
if errorlevel 1 goto failed

echo.
echo  Installed. Look for the Brightbug icon on your desktop.
echo  For another Windows profile, sign in to it, open
echo  %DEST%
echo  and double-click Install there too.
echo.
if /i "%~1"=="/quiet" exit /b 0
powershell -NoProfile -Command "Invoke-Item (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Brightbug.lnk')"
pause
exit /b 0

:missing
echo  Some Brightbug files are missing. Keep Install in the same folder as the other files.
if /i not "%~1"=="/quiet" pause
exit /b 1

:failed
echo  Something went wrong and Brightbug was not fully installed.
echo  You can still open course.html in this folder by double-clicking it.
if /i not "%~1"=="/quiet" pause
exit /b 1
