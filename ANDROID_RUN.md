# Running NITUME MIMI on Android (Windows)

## Fixed: `gradlew.bat` not recognized

The Gradle wrapper (`gradlew.bat`, `gradlew`, `gradle-wrapper.jar`) has been added under `android/`.

## Prerequisites

- Node.js 20+
- JDK 17+ (`java -version`)
- Android SDK at `%LOCALAPPDATA%\Android\Sdk` (Android Studio)
- `adb` on PATH (platform-tools)

## 1. Create `android/local.properties` (if missing)

The file `android/local.properties` should contain your SDK path:

```properties
sdk.dir=C\:\\Users\\Mabugo\\AppData\\Local\\Android\\Sdk
```

Adjust if your SDK is installed elsewhere (Android Studio → Settings → Android SDK).

## 2. Start an emulator OR connect a phone

### Option A — Emulator (manual start, recommended)

```powershell
# List emulators
emulator -list-avds

# Start yours (e.g. Pixel_9)
emulator @Pixel_9
```

Wait until the home screen appears, then:

```powershell
adb devices
```

You should see `emulator-5554   device`.

### Option B — Physical device

1. Enable **Developer options** and **USB debugging**
2. Connect USB → accept debugging prompt
3. Run `adb devices`

## 3. Metro bundler (port 8081)

If port 8081 is busy, either stop the other process or use another port:

```powershell
cd "C:\NITUME MIMI\NitumeMimi"
npx react-native start --port 8082
```

## 4. Build and install

In a **second** terminal:

```powershell
cd "C:\NITUME MIMI\NitumeMimi"
npx react-native run-android --port 8082
```

Or build only:

```powershell
cd "C:\NITUME MIMI\NitumeMimi\android"
.\gradlew.bat app:installDebug -PreactNativeDevServerPort=8082
```

## Troubleshooting

| Error | Fix |
|--------|-----|
| `gradlew.bat` not recognized | Run commands from project root; ensure `android/gradlew.bat` exists |
| Emulator timeout (`took too long… Pixel_9`) | RN CLI waits only **30s**. Use `RUN-NitumeMimi-Android.cmd` or start emulator first: `emulator @Pixel_9`, wait for home screen, then `run-android` |
| SDK location not found | Create `android/local.properties` with `sdk.dir=...` |
| Port 8081 in use | `RUN-Reset-Metro.cmd` or `npx react-native start --port 8082` and `run-android --port 8082` |
| Red screen: **Failed to get SHA-1** for `metro-runtime/.../require.js` | Run `RUN-Reset-Metro.cmd`, then `npx react-native start --reset-cache`. Reload app (R twice). If it persists, move the project to a path **without spaces** (e.g. `C:\NitumeMimi`) |
| App **closes suddenly** on emulator | Was Google Maps crash (`API key not found`). Android now uses OSM via WebView — rebuild: `npx react-native run-android` |
| `npm ERESOLVE` react version | Use `react@19.1.1` or newer (see `package.json`) |
| No devices | `adb devices` must list one device as `device` |

## Maps

The app uses **OpenStreetMap** (free). No Google Maps API key required.
