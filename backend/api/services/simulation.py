"""
Uigaji wa demo — kukubali safari, uhamishaji wa hali, na mahali pa dereva.
"""
import logging
import random
import threading
import time
from decimal import Decimal

from django.contrib.auth.models import User
from django.utils import timezone

from models import DriverProfile, Trip

logger = logging.getLogger(__name__)

# Vituo vya mfano — Dar es Salaam
DSM_CENTER = (-6.7924, 39.2083)
DRIVER_START = (-6.8070, 39.1900)
PICKUP_DEFAULT = (-6.7959, 39.2033)
DROPOFF_DEFAULT = (-6.7804, 39.2203)

DEMO_DRIVERS = [
    {
        'phone': '255712000001',
        'name': 'Kapela Mwakasege',
        'vehicle_type': 'bajaji',
        'plate': 'T 732 CBU',
        'license': 'DL-DSM-8821',
        'rating': 4.8,
        'lat': -6.7850,
        'lng': 39.2100,
    },
    {
        'phone': '255712000002',
        'name': 'Amina Hassan',
        'vehicle_type': 'pikipiki',
        'plate': 'T 441 PKK',
        'license': 'DL-DSM-4412',
        'rating': 4.6,
        'lat': -6.7980,
        'lng': 39.2050,
    },
    {
        'phone': '255712000003',
        'name': 'Juma Mwinyi',
        'vehicle_type': 'gari',
        'plate': 'T 511 DRV',
        'license': 'DL-DSM-1190',
        'rating': 4.9,
        'lat': -6.7900,
        'lng': 39.2200,
    },
]

_active_live_threads: set[str] = set()


def _lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * max(0.0, min(1.0, t))


def _interpolate_coords(
    start: tuple[float, float],
    end: tuple[float, float],
    t: float,
) -> tuple[float, float]:
    return (_lerp(start[0], end[0], t), _lerp(start[1], end[1], t))


def _trip_route_points(trip: Trip) -> tuple[tuple[float, float], tuple[float, float], tuple[float, float]]:
    pickup = (
        float(trip.pickup_latitude) if trip.pickup_latitude is not None else PICKUP_DEFAULT[0],
        float(trip.pickup_longitude) if trip.pickup_longitude is not None else PICKUP_DEFAULT[1],
    )
    dropoff = (
        float(trip.dropoff_latitude) if trip.dropoff_latitude is not None else DROPOFF_DEFAULT[0],
        float(trip.dropoff_longitude) if trip.dropoff_longitude is not None else DROPOFF_DEFAULT[1],
    )
    if trip.driver and hasattr(trip.driver, 'driver_profile') and trip.driver.driver_profile:
        prof = trip.driver.driver_profile
        start = (float(prof.latitude), float(prof.longitude))
    else:
        start = DRIVER_START
    return start, pickup, dropoff


def seed_demo_drivers() -> None:
    """Unda madereva wa mfano ikiwa hayapo."""
    for d in DEMO_DRIVERS:
        user, created = User.objects.get_or_create(
            username=d['phone'],
            defaults={
                'first_name': d['name'].split()[0],
                'last_name': ' '.join(d['name'].split()[1:]) or 'Dereva',
            },
        )
        if created:
            user.set_password('demo1234')
            user.save()
        DriverProfile.objects.update_or_create(
            phone=d['phone'],
            defaults={
                'user': user,
                'vehicle_type': d['vehicle_type'],
                'plate_number': d['plate'],
                'license_number': d['license'],
                'rating': Decimal(str(d['rating'])),
                'is_available': True,
                'is_verified': True,
                'latitude': Decimal(str(d['lat'])),
                'longitude': Decimal(str(d['lng'])),
            },
        )


def _pick_driver_for_vehicle(vehicle_type: str) -> DriverProfile | None:
    qs = DriverProfile.objects.filter(is_available=True, vehicle_type=vehicle_type)
    if qs.exists():
        return qs.order_by('?').first()
    return DriverProfile.objects.filter(is_available=True).order_by('?').first()


def _set_trip_coords_defaults(trip: Trip) -> None:
    """Weka kuratibu za mfano ikiwa hazijajazwa."""
    updated = []
    if trip.pickup_latitude is None:
        trip.pickup_latitude = Decimal(str(PICKUP_DEFAULT[0]))
        updated.append('pickup_latitude')
    if trip.pickup_longitude is None:
        trip.pickup_longitude = Decimal(str(PICKUP_DEFAULT[1]))
        updated.append('pickup_longitude')
    if trip.dropoff_latitude is None:
        trip.dropoff_latitude = Decimal(str(DROPOFF_DEFAULT[0]))
        updated.append('dropoff_latitude')
    if trip.dropoff_longitude is None:
        trip.dropoff_longitude = Decimal(str(DROPOFF_DEFAULT[1]))
        updated.append('dropoff_longitude')
    if updated:
        trip.save(update_fields=updated)


def _simulate_accept(trip_id: str, delay_seconds: float = 3.0) -> None:
    """searching → driver_found"""
    time.sleep(delay_seconds)
    try:
        trip = Trip.objects.select_related('driver').get(pk=trip_id)
    except Trip.DoesNotExist:
        logger.warning('Trip %s haikupatikana kwa uigaji', trip_id)
        return

    if trip.status in ('cancelled', 'completed'):
        return

    _set_trip_coords_defaults(trip)
    driver_profile = _pick_driver_for_vehicle(trip.vehicle_type)
    if driver_profile:
        trip.driver = driver_profile.user
        trip.driver_eta_minutes = random.randint(3, 7)
        trip.driver_latitude = driver_profile.latitude
        trip.driver_longitude = driver_profile.longitude

    trip.status = 'driver_found'
    trip.route_progress = 0.05
    trip.accepted_at = timezone.now()
    trip.save(
        update_fields=[
            'driver',
            'status',
            'driver_eta_minutes',
            'accepted_at',
            'driver_latitude',
            'driver_longitude',
            'route_progress',
            'updated_at',
        ]
    )
    logger.info('Safari %s — dereva amepatikana', trip_id)


def _simulate_live_trip(trip_id: str) -> None:
    """
    driver_found / in_progress → in_progress → completed
    Sasisha mahali pa dereva kila sekunde 2.
    """
    trip_key = str(trip_id)
    if trip_key in _active_live_threads:
        return
    _active_live_threads.add(trip_key)

    try:
        steps = 24
        for step in range(steps + 1):
            time.sleep(2)
            try:
                trip = Trip.objects.select_related('driver').get(pk=trip_id)
            except Trip.DoesNotExist:
                break

            if trip.status in ('cancelled',):
                break

            progress = step / steps
            start, pickup, dropoff = _trip_route_points(trip)

            if progress <= 0.4:
                t = progress / 0.4
                lat, lng = _interpolate_coords(start, pickup, t)
                trip.status = 'driver_found' if progress < 0.35 else 'accepted'
            elif progress <= 0.55:
                lat, lng = pickup
                trip.status = 'accepted'
            else:
                t = (progress - 0.55) / 0.45
                lat, lng = _interpolate_coords(pickup, dropoff, t)
                trip.status = 'in_progress'

            if progress >= 1.0:
                lat, lng = dropoff
                trip.status = 'completed'
                trip.route_progress = 1.0
            else:
                trip.route_progress = round(progress, 3)

            trip.driver_latitude = Decimal(str(round(lat, 6)))
            trip.driver_longitude = Decimal(str(round(lng, 6)))
            trip.save(
                update_fields=[
                    'status',
                    'route_progress',
                    'driver_latitude',
                    'driver_longitude',
                    'updated_at',
                ]
            )

            if trip.status == 'completed':
                break
    finally:
        _active_live_threads.discard(trip_key)


def schedule_driver_acceptance(trip_id: str, delay_seconds: float = 3.0) -> None:
    thread = threading.Thread(
        target=_simulate_accept,
        args=(str(trip_id), delay_seconds),
        daemon=True,
        name=f'trip-accept-{trip_id}',
    )
    thread.start()


def schedule_trip_live_tracking(trip_id: str) -> None:
    """Anza ufuatiliaji wa mahali baada ya kuthibitisha safari."""
    thread = threading.Thread(
        target=_simulate_live_trip,
        args=(str(trip_id),),
        daemon=True,
        name=f'trip-live-{trip_id}',
    )
    thread.start()
