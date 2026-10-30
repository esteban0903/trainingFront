@echo off
REM Builds the Android APK (debug) for the Garmin app. Run from the frontend folder:  build-apk.bat
REM Needs: Node 18+, JDK 17+, Android SDK (Android Studio installs it).
setlocal
cd /d "%~dp0"

if not exist node_modules\@capacitor\cli (
  echo [1/5] Installing Capacitor...
  call npm install @capacitor/core@^7 @capacitor/android@^7 || goto :fail
  call npm install -D @capacitor/cli@^7 @capacitor/assets@^3 || goto :fail
)

if not defined ANDROID_HOME if exist "%LOCALAPPDATA%\Android\Sdk" set "ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk"
if not defined ANDROID_HOME (echo Android SDK not found. Install Android Studio or set ANDROID_HOME. & goto :fail)
set "ANDROID_SDK_ROOT=%ANDROID_HOME%"
if not defined JAVA_HOME if exist "%ProgramFiles%\Android\Android Studio\jbr" set "JAVA_HOME=%ProgramFiles%\Android\Android Studio\jbr"

if not exist android (
  echo [2/5] Creating the Android project...
  call npx cap add android || goto :fail
)

echo [3/5] Generating app icons...
if not exist assets mkdir assets
copy /y public\icons\icon-512.png assets\icon-only.png >nul
copy /y public\icons\icon-foreground.png assets\icon-foreground.png >nul
copy /y public\icons\icon-background.png assets\icon-background.png >nul
call npx capacitor-assets generate --android --splashBackgroundColor "#090B10" >nul 2>&1

echo [4/5] Syncing...
REM keep the launcher name in step with capacitor.config.json (cap sync does not rename an existing project)
if exist android\app\src\main\res\values\strings.xml powershell -NoProfile -Command "(Get-Content android\app\src\main\res\values\strings.xml -Raw).Replace('>Training<','>Garmin<') | Set-Content android\app\src\main\res\values\strings.xml -Encoding UTF8"
call npx cap sync android || goto :fail

echo [5/5] Compiling the APK...
pushd android
call gradlew.bat assembleDebug || (popd & goto :fail)
popd

if not exist dist mkdir dist
copy /y android\app\build\outputs\apk\debug\app-debug.apk dist\training.apk >nul
echo.
echo DONE: %CD%\dist\training.apk
echo Copy it to your phone and open it (allow "install unknown apps" once).
exit /b 0

:fail
echo.
echo Build failed. Scroll up for the first error.
exit /b 1
