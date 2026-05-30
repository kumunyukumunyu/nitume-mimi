"""
Malipo — M-Pesa (Daraja STK Push simulation) na fedha taslimu.
"""
from django.db import models


class Payment(models.Model):
    METHOD_CHOICES = [
        ('mpesa', 'M-Pesa'),
        ('cash', 'Fedha taslimu'),
    ]
    STATUS_CHOICES = [
        ('pending', 'Inasubiri'),
        ('completed', 'Imekamilika'),
        ('failed', 'Imeshindwa'),
    ]

    trip = models.ForeignKey(
        'nitume_models.Trip',
        on_delete=models.CASCADE,
        related_name='payments',
    )
    method = models.CharField(max_length=10, choices=METHOD_CHOICES)
    amount = models.PositiveIntegerField()
    phone = models.CharField(max_length=15, blank=True)
    reference = models.CharField(max_length=64, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    # M-Pesa Daraja (simulated)
    checkout_request_id = models.CharField(max_length=64, blank=True, db_index=True)
    merchant_request_id = models.CharField(max_length=64, blank=True)
    mpesa_receipt = models.CharField(max_length=32, blank=True)
    transaction_id = models.CharField(max_length=64, blank=True, unique=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'Malipo {self.reference or self.id} — {self.status}'
