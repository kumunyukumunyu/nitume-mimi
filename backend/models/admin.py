from django.contrib import admin
from .user import CustomerProfile, DriverProfile
from .trip import Trip
from .payment import Payment
from .emergency import EmergencyAlert
from .kyc import BlacklistEntry, DriverApplication, KYCDocument


@admin.register(CustomerProfile)
class CustomerProfileAdmin(admin.ModelAdmin):
    list_display = ('phone', 'user', 'created_at')
    search_fields = ('phone', 'user__username')


@admin.register(DriverProfile)
class DriverProfileAdmin(admin.ModelAdmin):
    list_display = (
        'phone',
        'user',
        'vehicle_type',
        'plate_number',
        'rating',
        'is_available',
    )
    list_filter = ('vehicle_type', 'is_available', 'is_verified')
    search_fields = ('phone', 'plate_number', 'user__username')


@admin.register(Trip)
class TripAdmin(admin.ModelAdmin):
    list_display = (
        'id',
        'status',
        'service_type',
        'vehicle_type',
        'estimated_fare',
        'created_at',
    )
    list_filter = ('status', 'service_type', 'vehicle_type')
    search_fields = ('pickup_address', 'dropoff_address')


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ('reference', 'trip', 'method', 'amount', 'status', 'created_at')
    list_filter = ('method', 'status')


@admin.register(EmergencyAlert)
class EmergencyAlertAdmin(admin.ModelAdmin):
    list_display = ('id', 'priority', 'status', 'trip_id_text', 'created_at')
    list_filter = ('priority', 'status')


@admin.register(DriverApplication)
class DriverApplicationAdmin(admin.ModelAdmin):
    list_display = (
        'full_name',
        'phone',
        'status',
        'face_match_score',
        'vehicle_type',
        'created_at',
    )
    list_filter = ('status', 'vehicle_type')
    search_fields = ('full_name', 'phone', 'email', 'plate_number')


@admin.register(KYCDocument)
class KYCDocumentAdmin(admin.ModelAdmin):
    list_display = ('application', 'document_type', 'uploaded_at')
    list_filter = ('document_type',)


@admin.register(BlacklistEntry)
class BlacklistEntryAdmin(admin.ModelAdmin):
    list_display = ('phone', 'email', 'reason', 'created_at')
    search_fields = ('phone', 'email')
