# NITUME MIMI — Maelekezo ya Uzinduzi (Phase 6)

## Ikoni ya Programu (App Icon)

1. Tayarisha picha **1024×1024 px** (PNG, mandharinyuma ya bluu `#1E3A8A`, herufi **N** kijani `#10B981` au nembo kamili).
2. Android:
   - Weka `mipmap-*` katika `android/app/src/main/res/` (studio: **Image Asset** → **Launcher Icons**).
   - Au tumia [Android Asset Studio](https://romannurik.github.io/AndroidAssetStudio/icons-launcher.html).
3. iOS: weka katika `ios/NitumeMimi/Images.xcassets/AppIcon.appiconset/`.
4. Weka ikoni katika `android/app/src/main/res/mipmap-*` (Image Asset Studio). `app.json` ina `splash.backgroundColor` = `#1E3A8A` — ongeza `foregroundImage` baadaye ikiwa unatumia EAS.

## Splash Screen (Skrini ya Kuanzia)

- **In-app:** `AppBootstrap.tsx` inaonyesha nembo kwa ~1.4s (hakuna native splash bado).
- **Native Android:** hariri `android/app/src/main/res/drawable/` na `styles.xml` (`windowSplashScreenBackground` = `#1E3A8A`).
- **Native iOS:** `LaunchScreen.storyboard` — rangi ya mandharinyuma `#1E3A8A`.

## Google Play Store (msingi)

| Kipengele | Thamani |
|-----------|---------|
| Jina | NITUME MIMI |
| Package | `com.nitumemimi` (badilisha katika `build.gradle` ikiwa inahitajika) |
| versionCode | 1 (`app.json` → android.versionCode) |
| versionName | 1.0.0 |
| Aina | Programu |
| Lugha | Kiswahili (msingi) |

**Kabla ya kuwasilisha:**

- Ondoa banner **Ready for Demo** (`APP_STATUS_LABEL` katika `src/constants/appInfo.ts`) kwa toleo la uzinduzi.
- Weka `APP_ROLE` / API URL za uzalishaji.
- Ongeza Sera ya Faragha na Masharti (URL).
- Picha za skrini: Mteja (Home, Safari, Malipo), Dereva (Dashibodi), Admin (Dashibodi).

## OTP / Malipo ya Majaribio

- OTP: `123456` (backend `DEMO_OTP`)
- M-Pesa: uigaji wa STK Push — si Daraja halisi bado
