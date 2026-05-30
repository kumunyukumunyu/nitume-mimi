"""
Serializers za DRF — JSON inayolingana na React Native frontend.
"""
from django.contrib.auth.models import User
from rest_framework import serializers

from models import CustomerProfile, DriverProfile, Payment, Trip


class LoginSerializer(serializers.Serializer):
    """Ingia kwa simu + OTP (majaribio) au nywila."""

    phone = serializers.CharField(max_length=15)
    otp = serializers.CharField(max_length=6, required=False, allow_blank=True)
    password = serializers.CharField(max_length=128, required=False, allow_blank=True)


class RegisterSerializer(serializers.Serializer):
    phone = serializers.CharField(max_length=15)
    password = serializers.CharField(max_length=128, required=False, allow_blank=True)
    full_name = serializers.CharField(max_length=120)
    email = serializers.EmailField(required=False, allow_blank=True)
    role = serializers.ChoiceField(choices=['customer', 'driver'], default='customer')


class TripEstimateSerializer(serializers.Serializer):
    service_type = serializers.CharField()
    vehicle_type = serializers.CharField()
    pickup_address = serializers.CharField()
    dropoff_address = serializers.CharField()


class TripCreateSerializer(serializers.Serializer):
    service_type = serializers.CharField()
    vehicle_type = serializers.CharField()
    pickup_address = serializers.CharField()
    dropoff_address = serializers.CharField()
    estimated_fare = serializers.IntegerField(required=False)


class DriverNearbySerializer(serializers.ModelSerializer):
    name = serializers.SerializerMethodField()
    vehicle = serializers.CharField(source='vehicle_type')
    plate_number = serializers.CharField()
    distance_km = serializers.SerializerMethodField()
    eta_minutes = serializers.SerializerMethodField()

    class Meta:
        model = DriverProfile
        fields = [
            'id',
            'name',
            'vehicle',
            'plate_number',
            'rating',
            'is_available',
            'distance_km',
            'eta_minutes',
        ]

    def get_name(self, obj):
        return obj.user.get_full_name() or obj.phone

    def get_distance_km(self, obj):
        return round(self.context.get('distance_map', {}).get(obj.id, 1.2), 1)

    def get_eta_minutes(self, obj):
        dist = self.get_distance_km(obj)
        return max(2, int(dist * 3))


class TripDetailSerializer(serializers.ModelSerializer):
    id = serializers.UUIDField(read_only=True)
    driver = serializers.SerializerMethodField()
    customer_name = serializers.SerializerMethodField()
    customer_phone_masked = serializers.SerializerMethodField()

    class Meta:
        model = Trip
        fields = [
            'id',
            'status',
            'service_type',
            'vehicle_type',
            'pickup_address',
            'dropoff_address',
            'distance_km',
            'estimated_fare',
            'final_fare',
            'driver_eta_minutes',
            'driver',
            'customer_name',
            'customer_phone_masked',
            'created_at',
            'updated_at',
            'accepted_at',
            'driver_latitude',
            'driver_longitude',
            'route_progress',
            'pickup_latitude',
            'pickup_longitude',
            'dropoff_latitude',
            'dropoff_longitude',
            'is_paid',
        ]

    def get_customer_name(self, obj):
        if obj.customer:
            return obj.customer.get_full_name() or 'Mteja'
        return 'Mteja'

    def get_customer_phone_masked(self, obj):
        profile = getattr(obj.customer, 'customer_profile', None) if obj.customer else None
        phone = profile.phone if profile else ''
        if not phone or len(phone) < 6:
            return '07** *** ***'
        return f"{phone[:4]}***{phone[-3:]}"

    def get_driver(self, obj):
        if not obj.driver:
            return None
        profile = getattr(obj.driver, 'driver_profile', None)
        return {
            'id': str(obj.driver.id),
            'name': obj.driver.get_full_name() or 'Dereva',
            'phone': profile.phone if profile else '',
            'vehicle_type': profile.vehicle_type if profile else obj.vehicle_type,
            'plate_number': profile.plate_number if profile else '',
            'rating': float(profile.rating) if profile else 4.8,
            'eta_minutes': obj.driver_eta_minutes,
        }


class TripListSerializer(serializers.ModelSerializer):
    id = serializers.UUIDField(read_only=True)

    class Meta:
        model = Trip
        fields = [
            'id',
            'status',
            'service_type',
            'vehicle_type',
            'estimated_fare',
            'distance_km',
            'created_at',
        ]


class TripRequestForDriverSerializer(serializers.ModelSerializer):
    """Ombi la safari kwa dereva — orodha na skrini ya maelezo."""

    id = serializers.UUIDField(read_only=True)
    customer_name = serializers.SerializerMethodField()
    customer_phone_masked = serializers.SerializerMethodField()

    class Meta:
        model = Trip
        fields = [
            'id',
            'status',
            'service_type',
            'vehicle_type',
            'pickup_address',
            'dropoff_address',
            'distance_km',
            'estimated_fare',
            'created_at',
            'customer_name',
            'customer_phone_masked',
            'pickup_latitude',
            'pickup_longitude',
            'dropoff_latitude',
            'dropoff_longitude',
        ]

    def get_customer_name(self, obj):
        if obj.customer:
            return obj.customer.get_full_name() or 'Mteja'
        return 'Mteja'

    def get_customer_phone_masked(self, obj):
        profile = getattr(obj.customer, 'customer_profile', None) if obj.customer else None
        phone = profile.phone if profile else ''
        if not phone or len(phone) < 6:
            return '07** *** ***'
        return f"{phone[:4]}***{phone[-3:]}"


class DriverProfileSerializer(serializers.ModelSerializer):
    name = serializers.SerializerMethodField()

    class Meta:
        model = DriverProfile
        fields = [
            'id',
            'phone',
            'name',
            'vehicle_type',
            'plate_number',
            'rating',
            'total_trips',
            'is_available',
            'is_verified',
            'latitude',
            'longitude',
        ]

    def get_name(self, obj):
        return obj.user.get_full_name() or obj.phone


class PaymentCreateSerializer(serializers.Serializer):
    trip_id = serializers.UUIDField()
    method = serializers.ChoiceField(choices=['mpesa', 'cash'])
    amount = serializers.IntegerField()
    phone = serializers.CharField(max_length=15, required=False, allow_blank=True)


class MpesaStkPushSerializer(serializers.Serializer):
    trip_id = serializers.UUIDField()
    phone = serializers.CharField(max_length=15)
    amount = serializers.IntegerField(min_value=1)


class PaymentConfirmSerializer(serializers.Serializer):
    payment_id = serializers.IntegerField(required=False)
    checkout_request_id = serializers.CharField(max_length=64, required=False, allow_blank=True)
    simulate_success = serializers.BooleanField(default=True)

    def validate(self, attrs):
        if not attrs.get('payment_id') and not attrs.get('checkout_request_id'):
            raise serializers.ValidationError(
                'payment_id au checkout_request_id inahitajika.'
            )
        return attrs
