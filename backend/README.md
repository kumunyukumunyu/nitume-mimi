# NITUME MIMI — Backend (Django + DRF)

## Muundo wa folda

```
backend/
├── manage.py
├── requirements.txt
├── README.md
├── db.sqlite3              # baada ya migrate
├── nitume_mimi/            # mipangilio ya mradi
│   ├── settings.py
│   ├── urls.py
│   └── wsgi.py
├── models/                 # Django app: data models
│   ├── user.py             # CustomerProfile, DriverProfile
│   ├── trip.py             # Trip + estimate_fare()
│   ├── payment.py
│   ├── admin.py
│   └── management/commands/seed_demo.py
└── api/                    # Django app: REST API
    ├── urls.py
    ├── views.py
    ├── serializers.py
    └── services/simulation.py
```

## Sanidi & endesha

```bash
cd NitumeMimi/backend
python -m venv .venv
.venv\Scripts\activate          # Windows
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_demo
python manage.py runserver 0.0.0.0:8000
```

React Native (Android emulator): `http://10.0.2.2:8000/api/v1/`

## OTP ya majaribio

- Nambari yoyote ya simu + OTP **`123456`** → JWT

## API kuu

| Njia | Maelezo |
|------|---------|
| `POST /api/v1/auth/login/` | Simu + OTP / nywila |
| `POST /api/v1/auth/register/` | Usajili |
| `POST /api/v1/trips/request/` | Unda ombi la safari |
| `POST /api/v1/trips/` | Unda safari (RN) |
| `POST /api/v1/trips/estimate/` | Makadirio ya nauli |
| `GET /api/v1/trips/{id}/` | Maelezo ya safari |
| `GET /api/v1/drivers/nearby/` | Madereva walio karibu |
| `POST /api/v1/payments/` | Malipo |
| `POST /api/v1/drivers/register/` | KYC — usajili wa dereva |
| `GET /api/v1/admin/pending-drivers/` | KYC — ukaguzi wa admin |
| `PATCH /api/v1/admin/drivers/{id}/approve/` | Idhinisha dereva |

Baada ya `POST trips/request/`, dereva anakubali kiotomatiki baada ya ~3 sekunde (`driver_found`) — **dereva lazima awe verified**.
