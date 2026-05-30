"""
API views — uthibitishaji, safari, madereva, malipo.
"""
from django.contrib.auth.models import User
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken

from models import DriverProfile, EmergencyAlert, Payment, Trip, estimate_fare
from decimal import Decimal

from django.db.models import Sum

from .serializers import (
    DriverNearbySerializer,
    DriverProfileSerializer,
    LoginSerializer,
    MpesaStkPushSerializer,
    PaymentConfirmSerializer,
    PaymentCreateSerializer,
    RegisterSerializer,
    TripCreateSerializer,
    TripDetailSerializer,
    TripEstimateSerializer,
    TripListSerializer,
    TripRequestForDriverSerializer,
)
from .admin_views import DEMO_ADMIN_PHONE, seed_admin_user
from .services.mpesa_simulation import (
    confirm_cash_payment,
    confirm_payment,
    initiate_stk_push,
    receipt_payload,
    stk_push_response_payload,
)
from .services.simulation import (
    schedule_trip_live_tracking,
    seed_demo_drivers,
)

# OTP ya majaribio — frontend/demo
DEMO_OTP = '123456'


def _tokens_for_user(user: User) -> dict:
    refresh = RefreshToken.for_user(user)
    return {
        'access': str(refresh.access_token),
        'refresh': str(refresh),
        'token': str(refresh.access_token),  # urafiki na frontend ya zamani
    }


def _get_user_by_phone(phone: str) -> User | None:
    user = User.objects.filter(username=phone).first()
    if user:
        return user
    profile = DriverProfile.objects.filter(phone=phone).select_related('user').first()
    return profile.user if profile else None


def _get_or_create_customer(phone: str, full_name: str = 'Mteja') -> User:
    from models import CustomerProfile

    user, created = User.objects.get_or_create(
        username=phone,
        defaults={
            'first_name': full_name.split()[0] if full_name else 'Mteja',
            'last_name': ' '.join(full_name.split()[1:]) if full_name else '',
        },
    )
    if created:
        user.set_password('demo1234')
        user.save()
    CustomerProfile.objects.get_or_create(
        phone=phone,
        defaults={'user': user},
    )
    return user


@api_view(['POST'])
@permission_classes([AllowAny])
def login_view(request):
    """
    POST /api/v1/auth/login/
    Simu + OTP (123456) au nywila — rudisha JWT.
    """
    serializer = LoginSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    phone = serializer.validated_data['phone'].strip()
    otp = (serializer.validated_data.get('otp') or '').strip()
    password = serializer.validated_data.get('password') or ''

    seed_admin_user()
    user = _get_user_by_phone(phone)

    # OTP ya majaribio
    if otp:
        if otp != DEMO_OTP:
            return Response(
                {'detail': 'OTP si sahihi. Tumia 123456 kwa majaribio.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if phone == DEMO_ADMIN_PHONE:
            user = User.objects.get(username=DEMO_ADMIN_PHONE)
        else:
            user = user or _get_or_create_customer(phone)
    elif password and user and user.check_password(password):
        pass
    elif not user:
        # Demo: ruhusu kuingia bila usajili wa awali
        user = _get_or_create_customer(phone)
    elif password and not user.check_password(password):
        return Response(
            {'detail': 'Nambari ya simu au nywila si sahihi.'},
            status=status.HTTP_401_UNAUTHORIZED,
        )
    else:
        user = _get_or_create_customer(phone)

    if user.is_staff or user.is_superuser:
        role = 'admin'
    elif hasattr(user, 'driver_profile'):
        role = 'driver'
    else:
        role = 'customer'

    payload = _tokens_for_user(user)
    payload.update({
        'role': role,
        'phone': phone,
        'full_name': user.get_full_name(),
        'user_id': user.id,
    })
    return Response(payload)


@api_view(['POST'])
@permission_classes([AllowAny])
def register_view(request):
    """POST /api/v1/auth/register/"""
    serializer = RegisterSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data
    phone = data['phone'].strip()

    if User.objects.filter(username=phone).exists():
        return Response(
            {'detail': 'Nambari hii tayari imesajiliwa.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    user = User.objects.create_user(
        username=phone,
        password=data.get('password') or 'demo1234',
        first_name=data['full_name'].split()[0],
        last_name=' '.join(data['full_name'].split()[1:]),
        email=data.get('email') or '',
    )

    if data.get('role') == 'driver':
        user.delete()
        return Response(
            {
                'detail': (
                    'Usajili wa dereva unafanywa kupitia KYC. '
                    'Tumia programu ya dereva — Jisajili kama Dereva.'
                ),
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    from models import CustomerProfile
    CustomerProfile.objects.create(user=user, phone=phone)

    seed_demo_drivers()
    payload = _tokens_for_user(user)
    payload.update({'id': user.id, 'message': 'Usajili umefanikiwa', 'role': 'customer'})
    return Response(payload, status=status.HTTP_201_CREATED)


@api_view(['POST'])
@permission_classes([AllowAny])
def trip_estimate(request):
    """POST /api/v1/trips/estimate/"""
    serializer = TripEstimateSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    d = serializer.validated_data
    fare, km = estimate_fare(d['service_type'], d['vehicle_type'])
    return Response({'estimated_fare': fare, 'distance_km': float(km)})


def _create_trip_from_payload(data: dict) -> Trip:
    """Unda safari na uanze uigaji wa kukubali dereva."""
    seed_demo_drivers()
    fare, km = estimate_fare(
        data['service_type'],
        data['vehicle_type'],
    )
    estimated = data.get('estimated_fare') or fare

    trip = Trip.objects.create(
        service_type=data['service_type'],
        vehicle_type=data['vehicle_type'],
        pickup_address=data['pickup_address'],
        dropoff_address=data['dropoff_address'],
        estimated_fare=estimated,
        distance_km=km,
        status='searching',
    )
    # Phase 3: dereva anakubali kupitia programu — hakuna auto-assign
    return trip


@api_view(['POST'])
@permission_classes([AllowAny])
def trip_request_create(request):
    """
    POST /api/v1/trips/request/
    Unda ombi la safari (endpoint kuu wa Phase 2).
    """
    serializer = TripCreateSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    trip = _create_trip_from_payload(serializer.validated_data)
    return Response(
        {
            'id': str(trip.id),
            'status': trip.status,
            'estimated_fare': trip.estimated_fare,
            'distance_km': float(trip.distance_km),
            'message': 'Ombi limepokelewa. Tunatafuta dereva...',
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(['GET', 'POST'])
@permission_classes([AllowAny])
def trip_list_create(request):
    """
    GET /api/v1/trips/ — orodha
    POST /api/v1/trips/ — unda (urafiki na React Native)
    """
    if request.method == 'POST':
        serializer = TripCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        trip = _create_trip_from_payload(serializer.validated_data)
        return Response(
            {
                'id': str(trip.id),
                'status': trip.status,
                'estimated_fare': trip.estimated_fare,
                'distance_km': float(trip.distance_km),
            },
            status=status.HTTP_201_CREATED,
        )

    trips = Trip.objects.all()[:50]
    return Response(TripListSerializer(trips, many=True).data)


@api_view(['GET'])
@permission_classes([AllowAny])
def trip_detail(request, trip_id):
    """GET /api/v1/trips/{id}/"""
    try:
        trip = Trip.objects.select_related('driver', 'customer').get(pk=trip_id)
    except (Trip.DoesNotExist, ValueError):
        return Response(
            {'detail': 'Safari haijapatikana.'},
            status=status.HTTP_404_NOT_FOUND,
        )
    return Response(TripDetailSerializer(trip).data)


@api_view(['POST'])
@permission_classes([AllowAny])
def trip_confirm(request, trip_id):
    """POST /api/v1/trips/{id}/confirm/ — thibitisha safari baada ya kupata dereva."""
    try:
        trip = Trip.objects.select_related('driver', 'customer').get(pk=trip_id)
    except (Trip.DoesNotExist, ValueError):
        return Response(
            {'detail': 'Safari haijapatikana.'},
            status=status.HTTP_404_NOT_FOUND,
        )
    if trip.status not in ('driver_found', 'accepted', 'searching'):
        pass  # ruhusu kuthibitisha hata kama hali ni tofauti (demo)
    trip.status = 'in_progress'
    trip.save(update_fields=['status', 'updated_at'])
    schedule_trip_live_tracking(trip.id)
    return Response(TripDetailSerializer(trip).data)


@api_view(['POST'])
@permission_classes([AllowAny])
def trip_cancel(request, trip_id):
    """POST /api/v1/trips/{id}/cancel/ — ghairi ombi."""
    try:
        trip = Trip.objects.get(pk=trip_id)
    except (Trip.DoesNotExist, ValueError):
        return Response(
            {'detail': 'Safari haijapatikana.'},
            status=status.HTTP_404_NOT_FOUND,
        )
    trip.status = 'cancelled'
    trip.save(update_fields=['status', 'updated_at'])
    return Response({'id': str(trip.id), 'status': trip.status})


@api_view(['GET'])
@permission_classes([AllowAny])
def drivers_nearby(request):
    """
    GET /api/v1/drivers/nearby/
    ?vehicle_type=bajaji&lat=-6.79&lng=39.21
    """
    seed_demo_drivers()
    vehicle_type = request.query_params.get('vehicle_type')
    qs = DriverProfile.objects.filter(is_available=True)
    if vehicle_type:
        qs = qs.filter(vehicle_type=vehicle_type)

    # Umbali wa mfano (km)
    distance_map = {d.id: round(0.8 + (d.id % 5) * 0.4, 1) for d in qs}
    serializer = DriverNearbySerializer(
        qs[:10],
        many=True,
        context={'distance_map': distance_map},
    )
    return Response(
        {
            'count': len(serializer.data),
            'drivers': serializer.data,
        }
    )


@api_view(['GET'])
@permission_classes([AllowAny])
def driver_list(request):
    """GET /api/v1/drivers/ — orodha ya madereva"""
    seed_demo_drivers()
    qs = DriverProfile.objects.filter(is_available=True)[:20]
    return Response(DriverNearbySerializer(qs, many=True).data)


@api_view(['POST'])
@permission_classes([AllowAny])
def payment_create(request):
    """POST /api/v1/payments/ — urafiki wa zamani (cash = completed)."""
    serializer = PaymentCreateSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    d = serializer.validated_data
    try:
        trip = Trip.objects.get(pk=d['trip_id'])
    except Trip.DoesNotExist:
        return Response({'detail': 'Safari haijapatikana.'}, status=404)

    if d['method'] == 'cash':
        payment = confirm_cash_payment(trip, d['amount'])
        return Response(receipt_payload(payment))

    payment = initiate_stk_push(trip, d.get('phone', ''), d['amount'])
    return Response(stk_push_response_payload(payment), status=status.HTTP_201_CREATED)


@api_view(['POST'])
@permission_classes([AllowAny])
def mpesa_stk_push(request):
    """
    POST /api/v1/payments/mpesa/stkpush/
    Uigaji wa Daraja STK Push — ombi linaenda kwa simu ya mteja.
    """
    serializer = MpesaStkPushSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    d = serializer.validated_data
    try:
        trip = Trip.objects.get(pk=d['trip_id'])
    except Trip.DoesNotExist:
        return Response({'detail': 'Safari haijapatikana.'}, status=404)

    if trip.is_paid:
        return Response(
            {'detail': 'Safari hii tayari imelipwa.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    payment = initiate_stk_push(trip, d['phone'], d['amount'])
    payload = stk_push_response_payload(payment)
    return Response(payload, status=status.HTTP_201_CREATED)


@api_view(['POST'])
@permission_classes([AllowAny])
def payment_confirm(request):
    """
    POST /api/v1/payments/confirm/
    Thibitisha malipo ya STK (baada ya PIN) au kamilisha pending.
    """
    serializer = PaymentConfirmSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    d = serializer.validated_data

    payment = None
    if d.get('payment_id'):
        payment = Payment.objects.filter(pk=d['payment_id']).select_related('trip').first()
    elif d.get('checkout_request_id'):
        payment = Payment.objects.filter(
            checkout_request_id=d['checkout_request_id'],
        ).select_related('trip').first()

    if not payment:
        return Response({'detail': 'Malipo hayajapatikana.'}, status=404)

    if payment.status == 'completed':
        return Response(receipt_payload(payment))

    payment = confirm_payment(payment, simulate_success=d.get('simulate_success', True))
    if payment.status == 'failed':
        return Response(
            {'detail': 'Malipo yameshindikana.', 'payment_id': payment.id},
            status=status.HTTP_400_BAD_REQUEST,
        )
    return Response(receipt_payload(payment))


@api_view(['POST'])
@permission_classes([AllowAny])
def payment_cash(request):
    """POST /api/v1/payments/cash/ — malipo ya fedha taslimu."""
    serializer = PaymentCreateSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    d = serializer.validated_data
    if d['method'] != 'cash':
        return Response({'detail': 'Tumia method=cash.'}, status=400)
    try:
        trip = Trip.objects.get(pk=d['trip_id'])
    except Trip.DoesNotExist:
        return Response({'detail': 'Safari haijapatikana.'}, status=404)
    payment = confirm_cash_payment(trip, d['amount'])
    return Response(receipt_payload(payment))


@api_view(['POST'])
@permission_classes([AllowAny])
def emergency_alert(request):
    """POST /api/v1/emergency/ — rekodi tiketi ya dharura."""
    trip_id = (request.data.get('trip_id') or '').strip()
    trip = None
    if trip_id:
        try:
            trip = Trip.objects.get(pk=trip_id)
        except (Trip.DoesNotExist, ValueError):
            trip = None

    alert = EmergencyAlert.objects.create(
        trip=trip,
        trip_id_text=trip_id,
        message=request.data.get('message') or 'Kitufe cha dharura kimebonyezwa',
        priority='critical',
        status='open',
        latitude=request.data.get('latitude'),
        longitude=request.data.get('longitude'),
    )
    return Response(
        {
            'status': 'sent',
            'ticket_id': alert.id,
            'message': 'Taarifa ya dharura imerekodiwa. Msaada unakuja.',
        }
    )


def _get_driver_profile_from_request(request) -> DriverProfile | None:
    phone = (
        request.data.get('driver_phone')
        or request.query_params.get('driver_phone')
        or ''
    ).strip()
    if not phone:
        return None
    seed_demo_drivers()
    return DriverProfile.objects.filter(phone=phone).select_related('user').first()


@api_view(['GET'])
@permission_classes([AllowAny])
def driver_requests(request):
    """
    GET /api/v1/drivers/requests/
    Maombi yanayosubiri dereva (status=searching).
    """
    seed_demo_drivers()
    vehicle_type = request.query_params.get('vehicle_type')
    qs = Trip.objects.filter(status='searching').order_by('-created_at')[:30]
    if vehicle_type:
        qs = qs.filter(vehicle_type=vehicle_type)
    profile = _get_driver_profile_from_request(request)
    if profile:
        qs = qs.filter(vehicle_type=profile.vehicle_type)
    return Response(
        {
            'count': qs.count(),
            'requests': TripRequestForDriverSerializer(qs, many=True).data,
        }
    )


@api_view(['GET', 'PATCH'])
@permission_classes([AllowAny])
def driver_me(request):
    """
    GET/PATCH /api/v1/drivers/me/?driver_phone=255712000001
    Wasifu na hali mtandaoni.
    """
    profile = _get_driver_profile_from_request(request)
    if not profile:
        return Response(
            {'detail': 'Tuma driver_phone kwa majaribio.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if request.method == 'PATCH':
        if 'is_available' in request.data:
            if bool(request.data['is_available']) and not profile.is_verified:
                return Response(
                    {
                        'detail': (
                            'Huwezi kuwa mtandaoni bila idhini ya KYC. '
                            'Subiri uthibitisho wa msimamizi.'
                        ),
                    },
                    status=status.HTTP_403_FORBIDDEN,
                )
            profile.is_available = bool(request.data['is_available'])
        if request.data.get('latitude') is not None:
            profile.latitude = Decimal(str(request.data['latitude']))
        if request.data.get('longitude') is not None:
            profile.longitude = Decimal(str(request.data['longitude']))
        profile.save()
        return Response(DriverProfileSerializer(profile).data)

    return Response(DriverProfileSerializer(profile).data)


@api_view(['GET'])
@permission_classes([AllowAny])
def driver_earnings(request):
    """
    GET /api/v1/drivers/earnings/?driver_phone=255712000001
    Mapato ya leo, jumla, na safari za hivi karibuni.
    """
    profile = _get_driver_profile_from_request(request)
    if not profile:
        return Response(
            {'detail': 'Tuma driver_phone.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    today = timezone.now().date()
    completed = Trip.objects.filter(
        driver=profile.user,
        status='completed',
        updated_at__date=today,
    )
    gross = completed.aggregate(total=Sum('final_fare'))['total'] or 0
    if not gross:
        gross = completed.aggregate(total=Sum('estimated_fare'))['total'] or 0
    gross = int(gross)
    commission_rate = 0.15
    commission = int(gross * commission_rate)
    net = gross - commission

    recent = Trip.objects.filter(driver=profile.user).exclude(
        status='cancelled',
    ).order_by('-updated_at')[:10]

    recent_data = [
        {
            'id': str(t.id),
            'pickup_address': t.pickup_address,
            'dropoff_address': t.dropoff_address,
            'estimated_fare': t.estimated_fare,
            'final_fare': t.final_fare,
            'status': t.status,
            'updated_at': t.updated_at.isoformat() if t.updated_at else None,
        }
        for t in recent
    ]

    return Response(
        {
            'today_gross': gross,
            'today_net': net,
            'today_commission': commission,
            'today_trips': completed.count(),
            'total_trips': profile.total_trips,
            'rating': float(profile.rating),
            'recent_trips': recent_data,
        }
    )


@api_view(['POST'])
@permission_classes([AllowAny])
def trip_driver_accept(request, trip_id):
    """POST /api/v1/trips/{id}/accept/ — dereva anakubali ombi."""
    profile = _get_driver_profile_from_request(request)
    if not profile:
        return Response(
            {'detail': 'driver_phone inahitajika.'},
            status=status.HTTP_400_BAD_REQUEST,
        )
    if not profile.is_available:
        return Response(
            {'detail': 'Washa "Niko Mtandaoni" kwanza.'},
            status=status.HTTP_400_BAD_REQUEST,
        )
    if not profile.is_verified:
        return Response(
            {'detail': 'Dereva hajathibitishwa na msimamizi (KYC).'},
            status=status.HTTP_403_FORBIDDEN,
        )

    try:
        trip = Trip.objects.get(pk=trip_id, status='searching')
    except (Trip.DoesNotExist, ValueError):
        return Response(
            {'detail': 'Ombi halipatikani au limechukuliwa tayari.'},
            status=status.HTTP_404_NOT_FOUND,
        )

    if trip.vehicle_type != profile.vehicle_type:
        return Response(
            {'detail': f'Ombi linahitaji {trip.vehicle_type}, si {profile.vehicle_type}.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    import random

    trip.driver = profile.user
    trip.status = 'driver_found'
    trip.driver_eta_minutes = random.randint(3, 8)
    trip.driver_latitude = profile.latitude
    trip.driver_longitude = profile.longitude
    trip.accepted_at = timezone.now()
    trip.save(
        update_fields=[
            'driver',
            'status',
            'driver_eta_minutes',
            'driver_latitude',
            'driver_longitude',
            'accepted_at',
            'updated_at',
        ]
    )
    profile.is_available = False
    profile.save(update_fields=['is_available'])

    return Response(TripDetailSerializer(trip).data)


@api_view(['POST'])
@permission_classes([AllowAny])
def trip_driver_reject(request, trip_id):
    """POST /api/v1/trips/{id}/reject/ — dereva anakataa (ombi hubaki searching)."""
    profile = _get_driver_profile_from_request(request)
    if not profile:
        return Response(
            {'detail': 'driver_phone inahitajika.'},
            status=status.HTTP_400_BAD_REQUEST,
        )
    try:
        Trip.objects.get(pk=trip_id, status='searching')
    except (Trip.DoesNotExist, ValueError):
        return Response(
            {'detail': 'Ombi halipatikani.'},
            status=status.HTTP_404_NOT_FOUND,
        )
    return Response({'status': 'rejected', 'trip_id': str(trip_id)})


@api_view(['POST'])
@permission_classes([AllowAny])
def trip_driver_status(request, trip_id):
    """
    POST /api/v1/trips/{id}/driver-status/
    { "action": "arrived" | "start" | "complete", "driver_phone": "..." }
    """
    profile = _get_driver_profile_from_request(request)
    if not profile:
        return Response(
            {'detail': 'driver_phone inahitajika.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    action = (request.data.get('action') or '').strip().lower()
    try:
        trip = Trip.objects.get(pk=trip_id, driver=profile.user)
    except (Trip.DoesNotExist, ValueError):
        return Response(
            {'detail': 'Safari haijapatikana kwa dereva huyu.'},
            status=status.HTTP_404_NOT_FOUND,
        )

    if action == 'arrived':
        trip.status = 'accepted'
        trip.save(update_fields=['status', 'updated_at'])
    elif action == 'start':
        trip.status = 'in_progress'
        trip.save(update_fields=['status', 'updated_at'])
        schedule_trip_live_tracking(trip.id)
    elif action == 'complete':
        trip.status = 'completed'
        if not trip.final_fare:
            trip.final_fare = trip.estimated_fare
        trip.save(update_fields=['status', 'final_fare', 'updated_at'])
        profile.is_available = True
        profile.save(update_fields=['is_available'])
    else:
        return Response(
            {'detail': 'action lazima iwe arrived, start, au complete.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    return Response(TripDetailSerializer(trip).data)


@api_view(['POST'])
@permission_classes([AllowAny])
def trip_driver_location(request, trip_id):
    """POST /api/v1/trips/{id}/location/ — sasisha mahali pa dereva wakati wa safari."""
    profile = _get_driver_profile_from_request(request)
    if not profile:
        return Response(
            {'detail': 'driver_phone inahitajika.'},
            status=status.HTTP_400_BAD_REQUEST,
        )
    lat = request.data.get('latitude')
    lng = request.data.get('longitude')
    if lat is None or lng is None:
        return Response(
            {'detail': 'latitude na longitude zinahitajika.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        trip = Trip.objects.get(pk=trip_id, driver=profile.user)
    except (Trip.DoesNotExist, ValueError):
        return Response({'detail': 'Safari haijapatikana.'}, status=404)

    trip.driver_latitude = Decimal(str(lat))
    trip.driver_longitude = Decimal(str(lng))
    trip.save(update_fields=['driver_latitude', 'driver_longitude', 'updated_at'])
    profile.latitude = trip.driver_latitude
    profile.longitude = trip.driver_longitude
    profile.save(update_fields=['latitude', 'longitude'])

    return Response({'status': 'ok'})
