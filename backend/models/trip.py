"""
Muundo wa safari — ombi, hali, nauli, umbali.
"""
import uuid
from django.conf import settings
from django.db import models

# Viwango vya Tanzania (sawa na frontend calculateFare)
VEHICLE_RATES = {
    'pikipiki': {'base': 1500, 'per_km': 400},
    'bajaji': {'base': 2000, 'per_km': 500},
    'gari': {'base': 3500, 'per_km': 700},
}

SERVICE_MULTIPLIER = {
    'personal_ride': 1.0,
    'group_ride': 0.94,
    'family_ride': 1.12,
    'delivery': 1.06,
}

DEMO_DISTANCE_KM = 6.5


def estimate_fare(
    service_type: str,
    vehicle_type: str,
    distance_km: float | None = None,
) -> tuple[int, float]:
    """
    Kokotoa nauli ya safari.
    Rudisha (kiasi TZS, umbali km).
    """
    km = distance_km if distance_km is not None else DEMO_DISTANCE_KM
    km = max(1.0, round(km, 1))
    rates = VEHICLE_RATES.get(vehicle_type, VEHICLE_RATES['bajaji'])
    mult = SERVICE_MULTIPLIER.get(service_type, 1.0)
    amount = int((rates['base'] + rates['per_km'] * km) * mult)
    return amount, km


class Trip(models.Model):
    """Safari — kutoka ombi hadi kukamilika."""

    STATUS_CHOICES = [
        ('pending', 'Inasubiri'),
        ('searching', 'Inatafuta dereva'),
        ('driver_found', 'Dereva amepatikana'),
        ('accepted', 'Imekubaliwa'),
        ('in_progress', 'Inaendelea'),
        ('completed', 'Imekamilika'),
        ('cancelled', 'Imefutwa'),
    ]

    SERVICE_CHOICES = [
        ('personal_ride', 'Usafiri Binafsi'),
        ('group_ride', 'Usafiri wa Kikundi'),
        ('family_ride', 'Usafiri wa Familia'),
        ('delivery', 'Kusafirisha Mzigo'),
    ]

    VEHICLE_CHOICES = [
        ('pikipiki', 'Piki piki'),
        ('bajaji', 'Bajaji'),
        ('gari', 'Gari'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    customer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='trips_as_customer',
    )
    driver = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='trips_as_driver',
    )
    service_type = models.CharField(max_length=32, choices=SERVICE_CHOICES)
    vehicle_type = models.CharField(max_length=20, choices=VEHICLE_CHOICES)
    pickup_address = models.TextField()
    dropoff_address = models.TextField()
    pickup_latitude = models.DecimalField(
        max_digits=9, decimal_places=6, null=True, blank=True
    )
    pickup_longitude = models.DecimalField(
        max_digits=9, decimal_places=6, null=True, blank=True
    )
    dropoff_latitude = models.DecimalField(
        max_digits=9, decimal_places=6, null=True, blank=True
    )
    dropoff_longitude = models.DecimalField(
        max_digits=9, decimal_places=6, null=True, blank=True
    )
    distance_km = models.DecimalField(max_digits=6, decimal_places=2, default=DEMO_DISTANCE_KM)
    estimated_fare = models.PositiveIntegerField()
    final_fare = models.PositiveIntegerField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='searching')
    driver_eta_minutes = models.PositiveSmallIntegerField(default=4)
    # Mahali pa dereva kwa ufuatiliaji wa moja kwa moja (demo simulation)
    driver_latitude = models.DecimalField(
        max_digits=9, decimal_places=6, null=True, blank=True
    )
    driver_longitude = models.DecimalField(
        max_digits=9, decimal_places=6, null=True, blank=True
    )
    route_progress = models.FloatField(default=0.0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    accepted_at = models.DateTimeField(null=True, blank=True)
    is_paid = models.BooleanField(default=False)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Safari'
        verbose_name_plural = 'Safari'

    def __str__(self):
        return f'Safari {self.id} — {self.status}'
