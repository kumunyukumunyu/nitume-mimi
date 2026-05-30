"""
KYC & Driver onboarding API — usajili, ukaguzi wa msimamizi.
"""
import hashlib
import re
import time
from decimal import Decimal

from django.contrib.auth.models import User
from django.db.models import Q
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from models import BlacklistEntry, DriverApplication, DriverProfile, KYCDocument
from .admin_views import _resolve_admin, _admin_forbidden

REQUIRED_DOCUMENTS = [
    KYCDocument.DOC_SELFIE,
    KYCDocument.DOC_NIDA_FRONT,
    KYCDocument.DOC_NIDA_BACK,
    KYCDocument.DOC_DRIVING_LICENSE,
    KYCDocument.DOC_VEHICLE_PHOTO,
    KYCDocument.DOC_VEHICLE_INSURANCE,
    KYCDocument.DOC_LATRA_PERMIT,
]

EMAIL_RE = re.compile(r'^[^@\s]+@[^@\s]+\.[^@\s]+$')
MIN_FACE_MATCH = Decimal('0.65')
FRAUD_FACE_THRESHOLD = Decimal('0.45')
DEMO_OTP = '123456'
OTP_TTL_SECONDS = 600
_verified_phones: dict[str, float] = {}


def _normalize_phone(phone: str) -> str:
    digits = phone.strip().replace(' ', '').replace('-', '')
    if digits.startswith('0') and len(digits) == 10:
        return f'255{digits[1:]}'
    return digits


def _mark_phone_verified(phone: str) -> None:
    _verified_phones[phone] = time.time() + OTP_TTL_SECONDS


def _is_phone_verified(phone: str) -> bool:
    return _verified_phones.get(phone, 0) > time.time()


def _is_blacklisted(phone: str, email: str) -> bool:
    return BlacklistEntry.objects.filter(
        Q(phone=phone) | Q(email__iexact=email),
    ).exists()


def _add_blacklist(phone: str, email: str, reason: str) -> None:
    BlacklistEntry.objects.get_or_create(
        phone=phone,
        email=email.lower(),
        defaults={'reason': reason},
    )


def _simulate_face_match(selfie_file, nida_front_file) -> Decimal:
    """Simulate AI face match between selfie and NIDA photo."""
    try:
        selfie_file.seek(0)
        nida_front_file.seek(0)
        h1 = hashlib.sha256(selfie_file.read(4096)).hexdigest()
        selfie_file.seek(0)
        h2 = hashlib.sha256(nida_front_file.read(4096)).hexdigest()
        nida_front_file.seek(0)
        if h1 == h2:
            return Decimal('0.99')
        diff = abs(int(h1[:8], 16) - int(h2[:8], 16))
        score = Decimal('0.70') + Decimal(min(diff, 9999999)) / Decimal('100000000')
        return min(score, Decimal('0.97')).quantize(Decimal('0.01'))
    except Exception:
        return Decimal('0.75')


def _simulate_sms(phone: str, message: str) -> dict:
    """Simulate SMS notification (production: Africa's Talking / Twilio)."""
    return {
        'sms_sent': True,
        'to': phone,
        'message': message,
        'provider': 'simulated',
    }


def _document_url(request, doc: KYCDocument) -> str | None:
    if not doc.file:
        return None
    return request.build_absolute_uri(doc.file.url)


def _serialize_application(request, app: DriverApplication, detail: bool = False) -> dict:
    docs = app.documents.all()
    payload = {
        'id': app.id,
        'full_name': app.full_name,
        'phone': app.phone,
        'email': app.email,
        'vehicle_type': app.vehicle_type,
        'plate_number': app.plate_number,
        'license_number': app.license_number,
        'status': app.status,
        'liveness_passed': app.liveness_passed,
        'face_match_score': float(app.face_match_score) if app.face_match_score else None,
        'admin_notes': app.admin_notes,
        'rejection_reason': app.rejection_reason,
        'created_at': app.created_at.isoformat() if app.created_at else None,
        'reviewed_at': app.reviewed_at.isoformat() if app.reviewed_at else None,
        'document_count': docs.count(),
    }
    if detail:
        payload['documents'] = [
            {
                'type': d.document_type,
                'label': d.get_document_type_display(),
                'url': _document_url(request, d),
                'uploaded_at': d.uploaded_at.isoformat() if d.uploaded_at else None,
            }
            for d in docs
        ]
    return payload


def _activate_driver_from_application(app: DriverApplication, admin_user: User) -> DriverProfile:
    """Create User + DriverProfile after admin approval."""
    user = app.user
    if not user:
        user, _ = User.objects.get_or_create(
            username=app.phone,
            defaults={
                'first_name': app.full_name.split()[0] if app.full_name else '',
                'last_name': ' '.join(app.full_name.split()[1:]) if app.full_name else '',
                'email': app.email,
            },
        )
        if not user.email:
            user.email = app.email
            user.save(update_fields=['email'])
        app.user = user
        app.save(update_fields=['user'])

    profile, created = DriverProfile.objects.get_or_create(
        user=user,
        defaults={
            'phone': app.phone,
            'vehicle_type': app.vehicle_type,
            'plate_number': app.plate_number,
            'license_number': app.license_number,
            'is_verified': True,
            'is_available': False,
        },
    )
    if not created:
        profile.vehicle_type = app.vehicle_type
        profile.plate_number = app.plate_number
        profile.license_number = app.license_number
        profile.is_verified = True
        profile.is_available = False
        profile.save()

    app.status = DriverApplication.STATUS_APPROVED
    app.reviewed_by = admin_user
    app.reviewed_at = timezone.now()
    app.sms_sent = True
    app.save()

    _simulate_sms(
        app.phone,
        'Hongera! Maombi yako ya dereva NITUME MIMI yameidhinishwa. Unaweza kuingia sasa.',
    )
    return profile


@api_view(['POST'])
@permission_classes([AllowAny])
def driver_send_otp(request):
    """POST /api/v1/drivers/register/send-otp/ — tuma OTP kwa simu."""
    phone = _normalize_phone(request.data.get('phone') or '')
    if len(phone) < 9:
        return Response(
            {'detail': 'Nambari ya simu si sahihi.'},
            status=status.HTTP_400_BAD_REQUEST,
        )
    if _is_blacklisted(phone, ''):
        return Response(
            {'detail': 'Nambari hii imezuiwa. Wasiliana na msaada.'},
            status=status.HTTP_403_FORBIDDEN,
        )
    _simulate_sms(
        phone,
        f'NITUME MIMI: Nambari yako ya uthibitisho ni {DEMO_OTP}. Halali dakika 10.',
    )
    return Response(
        {
            'message': 'OTP imetumwa kwenye simu yako.',
            'phone': phone,
            'expires_in_seconds': OTP_TTL_SECONDS,
        }
    )


@api_view(['POST'])
@permission_classes([AllowAny])
def driver_verify_otp(request):
    """POST /api/v1/drivers/register/verify-otp/ — thibitisha OTP."""
    phone = _normalize_phone(request.data.get('phone') or '')
    otp = (request.data.get('otp') or '').strip()
    if len(phone) < 9:
        return Response({'detail': 'Nambari ya simu si sahihi.'}, status=400)
    if otp != DEMO_OTP:
        return Response(
            {'detail': 'OTP si sahihi. Angalia SMS yako na jaribu tena.'},
            status=status.HTTP_400_BAD_REQUEST,
        )
    _mark_phone_verified(phone)
    return Response(
        {
            'verified': True,
            'phone': phone,
            'message': 'Nambari ya simu imethibitishwa.',
        }
    )


@api_view(['POST'])
@permission_classes([AllowAny])
def driver_register(request):
    """
    POST /api/v1/drivers/register/ — multipart KYC submission.
    """
    data = request.data
    full_name = (data.get('full_name') or '').strip()
    phone = _normalize_phone(data.get('phone') or '')
    email = (data.get('email') or '').strip().lower()
    vehicle_type = (data.get('vehicle_type') or 'bajaji').strip()
    plate_number = (data.get('plate_number') or '').strip().upper()
    license_number = (data.get('license_number') or '').strip().upper()
    liveness_passed = str(data.get('liveness_passed', '')).lower() in ('true', '1', 'yes')
    otp = (data.get('otp') or '').strip()

    errors = {}
    if len(full_name) < 3:
        errors['full_name'] = 'Jina kamili linahitajika.'
    if len(phone) < 9:
        errors['phone'] = 'Nambari ya simu si sahihi.'
    if not email or not EMAIL_RE.match(email):
        errors['email'] = 'Barua pepe sahihi inahitajika.'
    if vehicle_type not in ('pikipiki', 'bajaji', 'gari'):
        errors['vehicle_type'] = 'Chagua aina ya gari.'
    if not plate_number:
        errors['plate_number'] = 'Nambari ya gari inahitajika.'
    if not license_number:
        errors['license_number'] = 'Nambari ya leseni inahitajika.'
    if not liveness_passed:
        errors['liveness'] = 'Liveness check lazima ikamilike.'
    if not _is_phone_verified(phone) and otp != DEMO_OTP:
        errors['otp'] = 'Thibitisha nambari ya simu kwa OTP kwanza.'

    missing_docs = [
        doc_type for doc_type in REQUIRED_DOCUMENTS if doc_type not in request.FILES
    ]
    if missing_docs:
        errors['documents'] = f'Nyaraka zinazokosekana: {", ".join(missing_docs)}'

    if _is_blacklisted(phone, email):
        return Response(
            {'detail': 'Maombi hayawezi kukubaliwa. Wasiliana na msaada.'},
            status=status.HTTP_403_FORBIDDEN,
        )

    pending = DriverApplication.objects.filter(
        phone=phone,
        status__in=[DriverApplication.STATUS_PENDING, DriverApplication.STATUS_MORE_INFO],
    ).exists()
    if pending:
        return Response(
            {'detail': 'Tayari una maombi yanayokaguliwa kwa nambari hii.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    verified = DriverProfile.objects.filter(phone=phone, is_verified=True).exists()
    if verified:
        return Response(
            {'detail': 'Dereva tayari amethibitishwa kwa nambari hii.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if errors:
        return Response({'errors': errors}, status=status.HTTP_400_BAD_REQUEST)

    selfie = request.FILES.get(KYCDocument.DOC_SELFIE)
    nida_front = request.FILES.get(KYCDocument.DOC_NIDA_FRONT)
    face_score = _simulate_face_match(selfie, nida_front)

    if face_score < FRAUD_FACE_THRESHOLD:
        _add_blacklist(
            phone,
            email,
            'Jaribio la udanganyifu — face match chini ya kiwango.',
        )
        return Response(
            {
                'detail': 'Uthibitishaji wa uso umeshindikana. Maombi yamezuiliwa.',
                'face_match_score': float(face_score),
            },
            status=status.HTTP_403_FORBIDDEN,
        )

    if face_score < MIN_FACE_MATCH:
        return Response(
            {
                'detail': (
                    'Selfie na picha ya NIDA hazilingani vya kutosha. '
                    'Piga picha tena kwa mwanga mzuri.'
                ),
                'face_match_score': float(face_score),
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    application = DriverApplication.objects.create(
        full_name=full_name,
        phone=phone,
        email=email,
        vehicle_type=vehicle_type,
        plate_number=plate_number,
        license_number=license_number,
        liveness_passed=liveness_passed,
        face_match_score=face_score,
        status=DriverApplication.STATUS_PENDING,
    )

    for doc_type in REQUIRED_DOCUMENTS:
        KYCDocument.objects.create(
            application=application,
            document_type=doc_type,
            file=request.FILES[doc_type],
        )

    return Response(
        {
            'id': application.id,
            'status': application.status,
            'face_match_score': float(face_score),
            'message': (
                'Maombi yako yanakaguliwa na timu yetu. '
                'Utapata SMS baada ya masaa 24-48.'
            ),
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(['GET'])
@permission_classes([AllowAny])
def driver_application_status(request):
    """GET /api/v1/drivers/application/status/?phone=2557..."""
    phone = _normalize_phone(request.query_params.get('phone') or '')
    if not phone:
        return Response(
            {'detail': 'Tuma phone.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    app = (
        DriverApplication.objects.filter(phone=phone)
        .order_by('-created_at')
        .first()
    )
    if not app:
        profile = DriverProfile.objects.filter(phone=phone).first()
        if profile and profile.is_verified:
            return Response(
                {
                    'status': 'approved',
                    'is_verified': True,
                    'message': 'Dereva amethibitishwa.',
                }
            )
        return Response({'status': 'none', 'message': 'Hakuna maombi.'})

    return Response(_serialize_application(request, app))


@api_view(['GET'])
@permission_classes([AllowAny])
def admin_pending_drivers(request):
    """GET /api/v1/admin/pending-drivers/"""
    admin = _resolve_admin(request)
    if not admin:
        return _admin_forbidden()

    apps = DriverApplication.objects.filter(
        status__in=[
            DriverApplication.STATUS_PENDING,
            DriverApplication.STATUS_MORE_INFO,
        ],
    ).order_by('-created_at')

    return Response(
        {
            'count': apps.count(),
            'applications': [
                _serialize_application(request, app, detail=True) for app in apps
            ],
        }
    )


@api_view(['PATCH'])
@permission_classes([AllowAny])
def admin_driver_approve(request, application_id):
    """PATCH /api/v1/admin/drivers/{id}/approve/ — id = DriverApplication.id"""
    admin = _resolve_admin(request)
    if not admin:
        return _admin_forbidden()

    try:
        app = DriverApplication.objects.get(pk=application_id)
    except DriverApplication.DoesNotExist:
        return Response({'detail': 'Maombi hayapatikani.'}, status=404)

    if app.status == DriverApplication.STATUS_APPROVED:
        return Response({'detail': 'Tayari yameidhinishwa.'}, status=400)

    profile = _activate_driver_from_application(app, admin)
    return Response(
        {
            'application': _serialize_application(request, app, detail=True),
            'driver_id': profile.id,
            'sms': _simulate_sms(
                app.phone,
                'NITUME MIMI: Maombi yako yameidhinishwa. Ingia kwenye programu ya dereva.',
            ),
            'message': 'Dereva amewezeshwa na SMS imetumwa (simulated).',
        }
    )


@api_view(['PATCH'])
@permission_classes([AllowAny])
def admin_driver_reject(request, application_id):
    """PATCH /api/v1/admin/drivers/{id}/reject/"""
    admin = _resolve_admin(request)
    if not admin:
        return _admin_forbidden()

    reason = (request.data.get('reason') or request.data.get('rejection_reason') or '').strip()
    if not reason:
        return Response(
            {'detail': 'Sababu ya kukataa inahitajika.'},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        app = DriverApplication.objects.get(pk=application_id)
    except DriverApplication.DoesNotExist:
        return Response({'detail': 'Maombi hayapatikani.'}, status=404)

    app.status = DriverApplication.STATUS_REJECTED
    app.rejection_reason = reason
    app.reviewed_by = admin
    app.reviewed_at = timezone.now()
    app.save()

    _simulate_sms(
        app.phone,
        f'NITUME MIMI: Maombi yako yamekataliwa. Sababu: {reason[:120]}',
    )

    return Response(
        {
            'application': _serialize_application(request, app, detail=True),
            'message': 'Maombi yamekataliwa.',
        }
    )


@api_view(['PATCH'])
@permission_classes([AllowAny])
def admin_driver_more_info(request, application_id):
    """PATCH /api/v1/admin/drivers/{id}/more-info/"""
    admin = _resolve_admin(request)
    if not admin:
        return _admin_forbidden()

    notes = (request.data.get('notes') or request.data.get('admin_notes') or '').strip()
    if not notes:
        return Response({'detail': 'Maelezo ya msimamizi yanahitajika.'}, status=400)

    try:
        app = DriverApplication.objects.get(pk=application_id)
    except DriverApplication.DoesNotExist:
        return Response({'detail': 'Maombi hayapatikani.'}, status=404)

    app.status = DriverApplication.STATUS_MORE_INFO
    app.admin_notes = notes
    app.reviewed_by = admin
    app.reviewed_at = timezone.now()
    app.save()

    _simulate_sms(
        app.phone,
        f'NITUME MIMI: Tafadhali wasilisha maelezo zaidi: {notes[:120]}',
    )

    return Response(
        {
            'application': _serialize_application(request, app, detail=True),
            'message': 'Ombi la maelezo zaidi limetumwa.',
        }
    )
