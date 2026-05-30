# NITUME MIMI — Mtiririko wa Demo (End-to-End)

**Toleo:** 1.0.0 · **Hali:** Ready for Demo  
**Mahitaji:** Backend `:8000`, emulators 2 (mteja + dereva), au mode ya majaribio bila seva.

---

## Akaunti za Majaribio

| Jukumu | Simu | OTP |
|--------|------|-----|
| Mteja | `255700000000` | `123456` |
| Dereva (bajaji) | `255712000001` | `123456` |
| Msimamizi | `255700000099` | `123456` |

Weka jukumu katika [`src/config/appRole.ts`](src/config/appRole.ts) kabla ya kila build.

---

## 1. Mteja (Customer)

```
Ingia → Nyumbani → Chagua mahali → Tuma Ombi
  → Subiri dereva (poll: driver_found)
  → Thibitisha Safari → Fuatilia (ramani + dereva)
  → Malipo (M-Pesa STK au fedha taslimu)
  → Ukadiriaji → Rudi Nyumbani
```

| Hatua | Skrini | Kinachotokea |
|-------|--------|--------------|
| 1 | Login | OTP `123456`, JWT |
| 2 | Home | Ramani OSM, bei ya makadirio |
| 3 | Home | **Tuma Ombi** — safari `pending` |
| 4 | Home / sheet | Dereva amepatikana → **Thibitisha Safari** |
| 5 | TripTracking | Nafasi ya dereva inasasishwa (~2s) |
| 6 | Payment | STK simulated au **Malipo kwa Fedha** |
| 7 | Rating | Nyota + maoni → `navigation.reset` Home |

**Mchoro:** [`docs/customer-e2e-flow.png`](docs/customer-e2e-flow.png) · [`docs/customer-payment-flow.png`](docs/customer-payment-flow.png)

---

## 2. Dereva (Driver)

### A. Dereva mpya — KYC Onboarding (lazima kabla ya safari)

```
DriverGate → Registration (hatua 3) → Status (pending)
  → Admin Idhinisha → Ingia kama Dereva → DriverTabs
```

| Hatua | Skrini | Kinachotokea |
|-------|--------|--------------|
| 1 | DriverRegistration | Jina, OTP, email, gari, nyaraka 7, liveness |
| 2 | DriverApplicationStatus | "Masaa 24–48", polling 30s |
| 3 | PendingDrivers (admin) | Idhinisha → SMS + `is_verified=true` |
| 4 | DriverApplicationStatus | Alert "Ingia kama Dereva" |
| 5 | DriverTabs | Interface kamili (Home, Mapato, Wasifu) |

**Mchoro:** [`docs/mitiririko-kamili-kyc.png`](docs/mitiririko-kamili-kyc.png)

**Muhimu:** `DriverVerifiedGuard` inazuia tabs bila uthibitishaji.

### B. Dereva aliyethibitishwa (Kapela — safari)

```
Ingia → Niko Mtandaoni ON → Ombi jipya
  → Kubali → Nimefika → Anza Safari → Maliza Safari
  → Mapato (baada ya malipo ya mteja)
```

| Hatua | Skrini | Kinachotokea |
|-------|--------|--------------|
| 1 | Login | Simu `255712000001` (verified) au usajili mpya |
| 2 | DriverHome | **Niko Mtandaoni** — `driver-status` online |
| 3 | TripRequest | Poll ombi → **Kubali Ombi** |
| 4 | ActiveTrip | **Nimefika** → **Anza Safari** → **Maliza Safari** |
| 5 | Earnings | Mapato ya safari zilizolipwa |

**Muhimu:** Emulator ya dereva lazima iwe na `APP_ROLE = 'driver'` na backend iwe hai.

---

## 3. Msimamizi (Admin)

```
Ingia → Dashibodi → Madereva / Safari / Msaada / Ripoti
```

| Kipengele | Kitendo |
|-----------|---------|
| Dashibodi | Takwimu: safari, madereva, mapato |
| Madereva | Thibitisha / simamia hati |
| **KYC** | **PendingDriversScreen** — Idhinisha / Kataa / Maelezo Zaidi |
| Safari | Orodha na hali za safari |
| Msaada | Tiketi za msaada |
| Ripoti | Muhtasari wa kipindi |

Simu: `255700000099` · OTP: `123456`

---

## Demo ya Dakika 10 (Kamili: Mteja + KYC + Safari)

1. Anzisha backend: `npm run demo`.
2. **Admin** — `APP_ROLE = 'admin'` → thibitisha KYC ya dereva mpya.
3. **Dereva** — `APP_ROLE = 'driver'` → jisajili (simu mpya) au tumia `255712000001`.
4. **Mteja** — `APP_ROLE = 'customer'` → Tuma Ombi.
5. **Dereva** — Kubali → Nimefika → Anza → Maliza.
6. **Mteja** — Malipo → Ukadiriaji.

## Demo ya Dakika 5 (Warsha / Wewekezaji — dereva tayari verified)

1. Anzisha backend: `npm run demo` (au `scripts/start-demo.ps1`).
2. Emulator A — `APP_ROLE = 'customer'` → `npx react-native run-android`.
3. Emulator B — `APP_ROLE = 'driver'` → build kwenye kifaa cha pili.
4. Mteja: Tuma Ombi kutoka Kinondoni → Posta.
5. Dereva: Kubali → Nimefika → Anza → Maliza.
6. Mteja: Malipo M-Pesa (subiri STK simulated) → Ukadiriaji.
7. (Hiari) Admin: onyesha dashibodi na safari mpya.

---

## Bila Backend (Mode ya Majaribio)

- Usizindue `runserver` — banner inaonyesha **Mode ya Majaribio**.
- Safari na ramani zinafanya kazi kwa data ya ndani (hakuna kubali kwa dereva halisi).

---

## Marejeo

- Setup kamili: [`README.md`](README.md)
- Uzinduzi Play Store: [`docs/LAUNCH.md`](docs/LAUNCH.md)
- API: [`backend/README.md`](backend/README.md)
