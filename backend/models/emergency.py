"""
Taarifa za dharura / kitufe cha panic.
"""
from django.conf import settings
from django.db import models


class EmergencyAlert(models.Model):
    PRIORITY_CHOICES = [
        ('normal', 'Kawaida'),
        ('high', 'Juu'),
        ('critical', 'Dharura'),
    ]
    STATUS_CHOICES = [
        ('open', 'Wazi'),
        ('in_progress', 'Inashughulikiwa'),
        ('resolved', 'Imetatuliwa'),
    ]

    trip = models.ForeignKey(
        'nitume_models.Trip',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='emergency_alerts',
    )
    trip_id_text = models.CharField(max_length=64, blank=True)
    reporter_phone = models.CharField(max_length=15, blank=True)
    message = models.TextField(blank=True, default='Taarifa ya dharura kutoka programu')
    priority = models.CharField(max_length=12, choices=PRIORITY_CHOICES, default='critical')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='open')
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    resolved_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Taarifa ya Dharura'
        verbose_name_plural = 'Taarifa za Dharura'

    def __str__(self):
        return f'Dharura #{self.id} — {self.status}'
