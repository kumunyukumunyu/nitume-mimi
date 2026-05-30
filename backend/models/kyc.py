"""
KYC & Driver Onboarding — maombi, nyaraka, orodha nyeusi.
"""
from django.conf import settings
from django.db import models


class BlacklistEntry(models.Model):
    """Orodha nyeusi — simu/barua pepe zilizozuiwa."""

    phone = models.CharField(max_length=15, blank=True, db_index=True)
    email = models.EmailField(blank=True, db_index=True)
    reason = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'Orodha Nyeusi'
        verbose_name_plural = 'Orodha Nyeusi'

    def __str__(self):
        return f'{self.phone or self.email} — {self.reason[:40]}'


class DriverApplication(models.Model):
    """Maombi ya usajili wa dereva — lazima yaidhinishwe na msimamizi."""

    STATUS_PENDING = 'pending'
    STATUS_APPROVED = 'approved'
    STATUS_REJECTED = 'rejected'
    STATUS_MORE_INFO = 'more_info'

    STATUS_CHOICES = [
        (STATUS_PENDING, 'Inakaguliwa'),
        (STATUS_APPROVED, 'Imeidhinishwa'),
        (STATUS_REJECTED, 'Imekataliwa'),
        (STATUS_MORE_INFO, 'Maelezo Zaidi'),
    ]

    VEHICLE_CHOICES = [
        ('pikipiki', 'Piki piki'),
        ('bajaji', 'Bajaji'),
        ('gari', 'Gari'),
    ]

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='driver_application',
    )
    full_name = models.CharField(max_length=120)
    phone = models.CharField(max_length=15, db_index=True)
    email = models.EmailField()
    vehicle_type = models.CharField(max_length=20, choices=VEHICLE_CHOICES)
    plate_number = models.CharField(max_length=20)
    license_number = models.CharField(max_length=40)
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default=STATUS_PENDING,
        db_index=True,
    )
    liveness_passed = models.BooleanField(default=False)
    face_match_score = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        null=True,
        blank=True,
    )
    admin_notes = models.TextField(blank=True)
    rejection_reason = models.TextField(blank=True)
    sms_sent = models.BooleanField(default=False)
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='reviewed_driver_applications',
    )
    reviewed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'Maombi ya Dereva'
        verbose_name_plural = 'Maombi ya Madereva'
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.full_name} ({self.phone}) — {self.status}'


class KYCDocument(models.Model):
    """Nyaraka za KYC zilizopakiwa na dereva."""

    DOC_SELFIE = 'selfie'
    DOC_NIDA_FRONT = 'nida_front'
    DOC_NIDA_BACK = 'nida_back'
    DOC_DRIVING_LICENSE = 'driving_license'
    DOC_VEHICLE_PHOTO = 'vehicle_photo'
    DOC_VEHICLE_INSURANCE = 'vehicle_insurance'
    DOC_LATRA_PERMIT = 'latra_permit'

    DOC_TYPES = [
        (DOC_SELFIE, 'Selfie'),
        (DOC_NIDA_FRONT, 'NIDA — mbele'),
        (DOC_NIDA_BACK, 'NIDA — nyuma'),
        (DOC_DRIVING_LICENSE, 'Leseni ya Kuendesha'),
        (DOC_VEHICLE_PHOTO, 'Picha ya Gari'),
        (DOC_VEHICLE_INSURANCE, 'Bima ya Gari'),
        (DOC_LATRA_PERMIT, 'LATRA Permit'),
    ]

    application = models.ForeignKey(
        DriverApplication,
        on_delete=models.CASCADE,
        related_name='documents',
    )
    document_type = models.CharField(max_length=30, choices=DOC_TYPES)
    file = models.FileField(upload_to='kyc/%Y/%m/')
    uploaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'Nyaraka ya KYC'
        verbose_name_plural = 'Nyaraka za KYC'
        unique_together = [('application', 'document_type')]

    def __str__(self):
        return f'{self.application_id} — {self.document_type}'
