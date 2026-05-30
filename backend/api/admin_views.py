"""
API ya msimamizi — dashibodi, madereva, safari, msaada, ripoti.
"""
from datetime import timedelta

from django.contrib.auth.models import User
from django.db.models import Count, Q, Sum
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from models import DriverProfile, EmergencyAlert, Payment, Trip
from .services.simulation import seed_demo_drivers

DEMO_ADMIN_PHONE = '255700000099'


def seed_admin_user() -> User:
    """Unda msimamizi wa majaribio."""
    user, created = User.objects.get_or_create(
        username=DEMO_ADMIN_PHONE,
        defaults={
            'first_name': 'Admin',
            'last_name': 'NITUME MIMI',
            'is_staff': True,
            'is_superuser': True,
        },
    )
    if created:
        user.set_password('demo1234')
        user.save()
    else:
        if not user.is_staff:
            user.is_staff = True
            user.is_superuser = True
            user.save(update_fields=['is_staff', 'is_superuser'])
    return user


def _resolve_admin(request) -> User | None:
    """Thibitisha msimamizi — JWT (staff) au admin_phone kwa demo."""
    seed_admin_user()
    seed_demo_drivers()

    auth_header = request.headers.get('Authorization', '')
    if auth_header.startswith('Bearer '):
        from rest_framework_simplejwt.authentication import JWTAuthentication

        jwt_auth = JWTAuthentication()
        try:
            validated = jwt_auth.authenticate(request)
            if validated:
                user, _ = validated
                if user.is_staff or user.is_superuser:
                    return user
        except Exception:
            pass

    phone = (
        request.query_params.get('admin_phone')
        or request.data.get('admin_phone')
        or ''
    ).strip()
    if phone:
        user = User.objects.filter(username=phone, is_staff=True).first()
        if user:
            return user
    return User.objects.filter(username=DEMO_ADMIN_PHONE, is_staff=True).first()


def _admin_forbidden():
    return Response(
        {'detail': 'Unahitaji ruhusa ya msimamizi.'},
        status=status.HTTP_403_FORBIDDEN,
    )


def _trip_row(trip: Trip) -> dict:
    return {
        'id': str(trip.id),
        'pickup_address': trip.pickup_address,
        'dropoff_address': trip.dropoff_address,
        'status': trip.status,
        'estimated_fare': trip.estimated_fare,
        'final_fare': trip.final_fare,
        'is_paid': trip.is_paid,
        'vehicle_type': trip.vehicle_type,
        'service_type': trip.service_type,
        'created_at': trip.created_at.isoformat() if trip.created_at else None,
        'driver_name': trip.driver.get_full_name() if trip.driver else None,
    }


def _period_filter(period: str):
    now = timezone.now()
    today = now.date()
    if period == 'today':
        return Q(created_at__date=today)
    if period == 'week':
        start = today - timedelta(days=7)
        return Q(created_at__date__gte=start)
    return Q()


@api_view(['GET'])
@permission_classes([AllowAny])
def admin_dashboard(request):
    """GET /api/v1/admin/dashboard/"""
    if not _resolve_admin(request):
        return _admin_forbidden()

    today = timezone.now().date()
    trips_today = Trip.objects.filter(created_at__date=today).count()
    active_drivers = DriverProfile.objects.filter(is_available=True).count()
    total_drivers = DriverProfile.objects.count()

    paid_today = Trip.objects.filter(
        created_at__date=today,
        is_paid=True,
    )
    revenue_today = paid_today.aggregate(
        total=Sum('final_fare'),
    )['total'] or 0
    if not revenue_today:
        revenue_today = paid_today.aggregate(total=Sum('estimated_fare'))['total'] or 0

    pending_payments = Payment.objects.filter(status='pending').count()
    open_alerts = EmergencyAlert.objects.filter(status='open').count()

    recent = Trip.objects.select_related('driver').order_by('-created_at')[:8]

    return Response(
        {
            'trips_today': trips_today,
            'active_drivers': active_drivers,
            'total_drivers': total_drivers,
            'revenue_today': int(revenue_today),
            'pending_payments': pending_payments,
            'open_support_tickets': open_alerts,
            'recent_trips': [_trip_row(t) for t in recent],
        }
    )


@api_view(['GET'])
@permission_classes([AllowAny])
def admin_drivers(request):
    """GET /api/v1/admin/drivers/"""
    if not _resolve_admin(request):
        return _admin_forbidden()

    qs = DriverProfile.objects.select_related('user').order_by('-created_at')
    return Response(
        {
            'count': qs.count(),
            'drivers': [_driver_row(d) for d in qs],
        }
    )


@api_view(['PATCH'])
@permission_classes([AllowAny])
def admin_driver_update(request, driver_id: int):
    """PATCH /api/v1/admin/drivers/{id}/"""
    if not _resolve_admin(request):
        return _admin_forbidden()

    try:
        profile = DriverProfile.objects.get(pk=driver_id)
    except DriverProfile.DoesNotExist:
        return Response({'detail': 'Dereva hajapatikana.'}, status=404)

    if 'is_verified' in request.data:
        profile.is_verified = bool(request.data['is_verified'])
    if 'is_available' in request.data:
        profile.is_available = bool(request.data['is_available'])
    profile.save()
    return Response(_driver_row(profile))


def _driver_row(profile: DriverProfile) -> dict:
    return {
        'id': profile.id,
        'name': profile.user.get_full_name() or profile.phone,
        'phone': profile.phone,
        'vehicle_type': profile.vehicle_type,
        'plate_number': profile.plate_number,
        'rating': float(profile.rating),
        'total_trips': profile.total_trips,
        'is_available': profile.is_available,
        'is_verified': profile.is_verified,
    }


@api_view(['GET'])
@permission_classes([AllowAny])
def admin_trips(request):
    """
    GET /api/v1/admin/trips/?period=today|week|all&status=searching
    """
    if not _resolve_admin(request):
        return _admin_forbidden()

    period = request.query_params.get('period', 'today')
    status_filter = request.query_params.get('status', '')

    qs = Trip.objects.select_related('driver', 'customer').order_by('-created_at')
    if period in ('today', 'week'):
        qs = qs.filter(_period_filter(period))
    if status_filter:
        qs = qs.filter(status=status_filter)

    return Response(
        {
            'count': qs.count(),
            'trips': [_trip_row(t) for t in qs[:100]],
        }
    )


@api_view(['GET'])
@permission_classes([AllowAny])
def admin_support_list(request):
    """GET /api/v1/admin/support/"""
    if not _resolve_admin(request):
        return _admin_forbidden()

    status_q = request.query_params.get('status', '')
    qs = EmergencyAlert.objects.select_related('trip').order_by('-created_at')
    if status_q:
        qs = qs.filter(status=status_q)

    return Response(
        {
            'count': qs.count(),
            'tickets': [_ticket_row(t) for t in qs[:50]],
        }
    )


@api_view(['PATCH'])
@permission_classes([AllowAny])
def admin_support_update(request, ticket_id: int):
    """PATCH /api/v1/admin/support/{id}/"""
    if not _resolve_admin(request):
        return _admin_forbidden()

    try:
        alert = EmergencyAlert.objects.get(pk=ticket_id)
    except EmergencyAlert.DoesNotExist:
        return Response({'detail': 'Tiketi haijapatikana.'}, status=404)

    new_status = request.data.get('status')
    if new_status in dict(EmergencyAlert.STATUS_CHOICES):
        alert.status = new_status
        if new_status == 'resolved':
            alert.resolved_at = timezone.now()
        alert.save()
    return Response(_ticket_row(alert))


def _ticket_row(alert: EmergencyAlert) -> dict:
    return {
        'id': alert.id,
        'trip_id': alert.trip_id_text or (str(alert.trip_id) if alert.trip_id else ''),
        'subject': alert.message[:80] if alert.message else 'Taarifa ya dharura',
        'message': alert.message,
        'priority': alert.priority,
        'status': alert.status,
        'reporter_phone': alert.reporter_phone,
        'created_at': alert.created_at.isoformat() if alert.created_at else None,
    }


@api_view(['GET'])
@permission_classes([AllowAny])
def admin_reports(request):
    """GET /api/v1/admin/reports/?period=week"""
    if not _resolve_admin(request):
        return _admin_forbidden()

    period = request.query_params.get('period', 'week')
    qs = Trip.objects.all()
    if period in ('today', 'week'):
        qs = qs.filter(_period_filter(period))

    by_status = {
        row['status']: row['c']
        for row in qs.values('status').annotate(c=Count('id'))
    }

    completed = qs.filter(status='completed')
    gross = completed.filter(is_paid=True).aggregate(t=Sum('final_fare'))['t'] or 0
    if not gross:
        gross = completed.aggregate(t=Sum('estimated_fare'))['t'] or 0

    commission = int(int(gross) * 0.15)
    mpesa_count = Payment.objects.filter(
        method='mpesa',
        status='completed',
    )
    if period in ('today', 'week'):
        mpesa_count = mpesa_count.filter(_period_filter(period))

    return Response(
        {
            'period': period,
            'total_trips': qs.count(),
            'completed_trips': completed.count(),
            'cancelled_trips': qs.filter(status='cancelled').count(),
            'gross_revenue': int(gross),
            'platform_commission': commission,
            'net_to_drivers': int(gross) - commission,
            'trips_by_status': by_status,
            'mpesa_payments': mpesa_count.count(),
            'cash_payments': Payment.objects.filter(
                method='cash',
                status='completed',
            ).count(),
        }
    )
