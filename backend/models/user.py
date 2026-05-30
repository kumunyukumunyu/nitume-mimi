"""
Muundo wa mtumiaji — wasifu wa mteja na dereva.
"""
from django.conf import settings
from django.db import models


class CustomerProfile(models.Model):
    """Wasifu wa mteja — huhusishwa na User wa Django."""

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='customer_profile',
    )
    phone = models.CharField(max_length=15, unique=True)
    preferred_language = models.CharField(max_length=5, default='sw')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'Wasifu wa Mteja'
        verbose_name_plural = 'Wasifu wa Wateja'

    def __str__(self):
        return f'Mteja: {self.phone}'


class DriverProfile(models.Model):
    """Wasifu wa dereva — chombo, leseni, ukadiriaji, upatikanaji."""

    VEHICLE_CHOICES = [
        ('pikipiki', 'Piki piki'),
        ('bajaji', 'Bajaji'),
        ('gari', 'Gari'),
    ]

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='driver_profile',
    )
    phone = models.CharField(max_length=15, unique=True)
    vehicle_type = models.CharField(max_length=20, choices=VEHICLE_CHOICES)
    plate_number = models.CharField(max_length=20)
    license_number = models.CharField(max_length=40)
    rating = models.DecimalField(max_digits=3, decimal_places=2, default=4.8)
    total_trips = models.PositiveIntegerField(default=0)
    is_available = models.BooleanField(default=True)
    is_verified = models.BooleanField(default=False)
    # Mahali pa karibu (demo — Dar es Salaam)
    latitude = models.DecimalField(max_digits=9, decimal_places=6, default=-6.7924)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, default=39.2083)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'Wasifu wa Dereva'
        verbose_name_plural = 'Wasifu wa Madereva'

    def __str__(self):
        name = self.user.get_full_name() or self.phone
        return f'Dereva: {name} ({self.vehicle_type})'
