# NITUME MIMI

> **Ready for Demo** · v1.0.0 · Tanzania — safari na usafirishaji (pikipiki, bajaji, gari)

Huduma kamili ya ride-hailing: **React Native** (mteja, dereva, msimamizi) + **Django REST API**. Lugha ya UI: **Kiswahili**. Ramani: **OpenStreetMap** (hakuna API key).

| | |
|---|---|
| **Hali** | Ready for Demo · KYC Complete |
| **Toleo** | `1.0.0` (Demo v1.0) |
| **Rangi** | Bluu `#1E3A8A` · Kijani `#10B981` |
| **Mtiririko** | [`DEMO_FLOW.md`](DEMO_FLOW.md) · [`docs/mitiririko-kamili-kyc.png`](docs/mitiririko-kamili-kyc.png) |

---

## Muundo wa Mradi

```
NitumeMimi/
├── App.tsx                    # Splash + banner + navigation
├── src/config/appRole.ts      # ← customer | driver | admin
├── src/screens/               # customer · driver · admin (+ KYC)
├── src/components/            # DriverVerifiedGuard, DocumentUploadField
├── src/api/driverOnboarding.ts
├── backend/models/kyc.py      # DriverApplication, KYCDocument, Blacklist
├── DEMO_FLOW.md               # Mtiririko wa demo (E2E)
├── docs/LAUNCH.md             # Ikoni, splash native, Play Store
└── scripts/start-demo.ps1     # Anzisha backend kwa haraka
```

---

## Mahitaji

| Zana | Toleo |
|------|--------|
| Node.js | 20+ |
| JDK | 17+ |
| Android Studio | SDK 35 |
| Python | 3.11+ |
| Emulators ×2 | Inapendekezwa (mteja + dereva pamoja) |

---

## Anzisha Haraka (One Command)

### Windows (PowerShell)

```powershell
cd NitumeMimi
npm install
npm run demo              # migrate + seed + Django (dirisha jipya)
# Chaguo: Metro pia
npm run demo -- -Metro
```

Kisha kwenye dirisha lingine:

```powershell
npm start
# Badilisha APP_ROLE katika src/config/appRole.ts
npx react-native run-android
```

### Linux / macOS

```bash
cd NitumeMimi
npm install
chmod +x scripts/start-demo.sh
./scripts/start-demo.sh --metro   # backend + metro (foreground)
```

---

## Setup Kamili

### 1. Backend (lazima kwa demo halisi ya mteja + dereva)

```powershell
cd NitumeMimi\backend
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_demo
python manage.py runserver 0.0.0.0:8000
```

- API: `http://localhost:8000/api/v1/`
- **Android emulator:** `http://10.0.2.2:8000` (tayari katika `src/api/config.ts`)

### 2. Metro + Android

```powershell
cd NitumeMimi
npm install
npm start
npx react-native run-android
```

### 3. Majukumu (build tofauti kwa kila emulator)

Hariri [`src/config/appRole.ts`](src/config/appRole.ts):

| `APP_ROLE` | Matumizi |
|------------|----------|
| `customer` | Mteja — ombi, safari, malipo, ukadiriaji |
| `driver` | Dereva — **KYC onboarding** → kubali safari, mapato |
| `admin` | Msimamizi — dashibodi, **KYC review**, ripoti |

Kila skrini ina banner juu: **Ready for Demo · Demo v1.0 · v1.0.0 · [jukumu]**.

---

## Mfumo wa KYC wa Dereva (Usalama)

Dereva **hawezi** kufikia interface kamili bila idhini ya msimamizi (`is_verified = true`).

```
DriverGate → Registration (hatua 3) → Status (pending) → Admin Idhinisha → DriverTabs
```

| Hatua | Skrini | Maelezo |
|-------|--------|---------|
| 1 | `DriverRegistrationScreen` | Jina, simu+OTP, barua pepe, gari, nyaraka 7, liveness |
| 2 | `DriverApplicationStatusScreen` | "Masaa 24–48", polling kila 30s |
| 3 | `PendingDriversScreen` (admin) | Idhinisha / Kataa / Maelezo Zaidi |
| 4 | `DriverVerifiedGuard` | Inazuia `DriverTabs` bila uthibitishaji |

**Mchoro:** [`docs/mitiririko-kamili-kyc.png`](docs/mitiririko-kamili-kyc.png)

**API KYC:**

| Endpoint | Maelezo |
|----------|---------|
| `POST /drivers/register/send-otp/` | Tuma OTP |
| `POST /drivers/register/verify-otp/` | Thibitisha simu |
| `POST /drivers/register/` | Wasilisha maombi + nyaraka 7 |
| `GET /drivers/application/status/?phone=` | Angalia hali |
| `GET /admin/pending-drivers/` | Orodha ya admin |
| `PATCH /admin/drivers/{id}/approve/` | Idhinisha → `is_verified=true` + SMS |

**Demo OTP:** `123456` (usajili na login)

---

## Akaunti za Majaribio

| Jukumu | Simu | OTP |
|--------|------|-----|
| Mteja | `255700000000` | `123456` |
| Dereva (bajaji) | `255712000001` | `123456` |
| Msimamizi | `255700000099` | `123456` |

Maelezo ya hatua kwa hatua: **[`DEMO_FLOW.md`](DEMO_FLOW.md)**

---

## Demo — Mteja + Dereva (emulators 2)

**Emulator A — Mteja**

1. `APP_ROLE = 'customer'`
2. `npx react-native run-android`
3. Tuma Ombi → Thibitisha → Fuatilia → Malipo → Ukadiriaji

**Emulator B — Dereva (mjaribio wa KYC)**

1. `APP_ROLE = 'driver'`
2. Jisajili (simu mpya, OTP `123456`, pakia nyaraka 7)
3. Subiri kwenye skrini ya hali

**Emulator C — Admin**

1. `APP_ROLE = 'admin'` → **KYC — Madereva Wanasubiri** → Idhinisha
2. Dereva: Alert "Ingia kama Dereva" → Niko Mtandaoni → Kubali safari

**Emulator B — Dereva (Kapela tayari verified)**

1. `APP_ROLE = 'driver'` · simu `255712000001`
2. Niko Mtandaoni → Kubali → Nimefika → Anza → Maliza

**Admin (hiari):** `APP_ROLE = 'admin'` — dashibodi na usimamizi.

---

## Mode ya Majaribio (bila backend)

Usizindue `runserver` — programu inaonyesha **Mode ya Majaribio**. Safari na ramani zinafanya kazi kwa data ya ndani (hakuna kubali kwa dereva halisi).

---

## API Muhimu

| Endpoint | Maelezo |
|----------|---------|
| `POST /auth/login/` | JWT + role |
| `POST /trips/request/` | Ombi la mteja |
| `POST /trips/{id}/accept/` | Dereva anakubali |
| `POST /payments/mpesa/stkpush/` | STK (simulated) |
| `GET /admin/dashboard/` | Takwimu za msimamizi |
| `POST /drivers/register/` | KYC — usajili wa dereva |
| `GET /admin/pending-drivers/` | KYC — maombi yanayosubiri |

Angalia [`backend/README.md`](backend/README.md).

---

## Scripts

| Amri | Maelezo |
|------|---------|
| `npm run demo` | Backend: migrate + seed + runserver (Windows) |
| `npm start` | Metro bundler |
| `npm run android` | Build + install |
| `npm run android:emulator` | Subiri emulator + adb reverse + run |
| `npm run typecheck` | `tsc --noEmit` |

---

## Splash na Android Build

| Aina | Mahali |
|------|--------|
| **In-app splash** | `AppBootstrap.tsx` (~1.4s, `#1E3A8A`) |
| **Native Android** | `android/app/src/main/res/` — `styles.xml`, splash drawable |
| **app.json** | `package`, `permissions`, `splash.backgroundColor` |

Maelezo kamili: [`docs/LAUNCH.md`](docs/LAUNCH.md)

Mchoro wa malipo: [`docs/customer-payment-flow.png`](docs/customer-payment-flow.png)

Mchoro wa KYC: [`docs/mitiririko-kamili-kyc.png`](docs/mitiririko-kamili-kyc.png)

---

## Hali ya Mradi (v1.0.0)

| Moduli | Hali |
|--------|------|
| Mteja (Home, safari, malipo, ukadiriaji) | ✅ Kamili |
| Dereva (KYC, safari, mapato) | ✅ Kamili |
| Msimamizi (dashibodi, KYC review) | ✅ Kamili |
| Backend Django + JWT | ✅ Kamili |
| Demo mode (bila backend) | ✅ Inapatikana |

**Hatua za uzalishaji:** SMS halisi, face match API, M-Pesa Daraja, HTTPS, ondoa banner ya demo, AsyncStorage kwa session ya KYC.

---

## Uzinduzi (Play Store)

Kabla ya uzalishaji: ondoa banner **Ready for Demo**,unganisha M-Pesa Daraja halisi, na weka API URL za production. Soma [`docs/LAUNCH.md`](docs/LAUNCH.md).

---

## Leseni

Hakimiliki © 2026 NITUME MIMI
