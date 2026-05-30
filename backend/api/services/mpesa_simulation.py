"""
Uigaji wa M-Pesa Daraja STK Push — Phase 4 (majaribio, bila API halisi).
"""
import random
import string
import uuid
from django.utils import timezone

from models import Payment, Trip


def _normalize_phone(phone: str) -> str:
    digits = ''.join(c for c in phone if c.isdigit())
    if digits.startswith('255'):
        return digits
    if digits.startswith('0'):
        return '255' + digits[1:]
    if len(digits) == 9:
        return '255' + digits
    return digits or '255700000000'


def _generate_checkout_id() -> str:
    return f"ws_CO_{uuid.uuid4().hex[:20].upper()}"


def _generate_merchant_id() -> str:
    return f"{random.randint(10000, 99999)}-{uuid.uuid4().hex[:8].upper()}"


def _generate_receipt() -> str:
    letters = ''.join(random.choices(string.ascii_uppercase, k=1))
    nums = ''.join(random.choices(string.digits, k=9))
    return f"{letters}{nums}"


def initiate_stk_push(trip: Trip, phone: str, amount: int) -> Payment:
    """
    Anzisha ombi la STK Push (simulated).
    Malipo hubaki pending hadi kuthibitishwa.
    """
    normalized = _normalize_phone(phone)
    checkout_id = _generate_checkout_id()
    merchant_id = _generate_merchant_id()
    txn_id = f"SIM{uuid.uuid4().hex[:12].upper()}"

    payment = Payment.objects.create(
        trip=trip,
        method='mpesa',
        amount=amount,
        phone=normalized,
        status='pending',
        checkout_request_id=checkout_id,
        merchant_request_id=merchant_id,
        transaction_id=txn_id,
        reference=checkout_id,
    )
    return payment


def confirm_payment(payment: Payment, *, simulate_success: bool = True) -> Payment:
    """Thibitisha malipo — kamilisha safari na mapato ya dereva."""
    trip = payment.trip

    if not simulate_success:
        payment.status = 'failed'
        payment.save(update_fields=['status'])
        return payment

    payment.status = 'completed'
    payment.mpesa_receipt = payment.mpesa_receipt or _generate_receipt()
    payment.reference = payment.mpesa_receipt
    payment.completed_at = timezone.now()
    payment.save(
        update_fields=[
            'status',
            'mpesa_receipt',
            'reference',
            'completed_at',
        ]
    )

    trip.final_fare = payment.amount
    trip.is_paid = True
    if trip.status not in ('completed', 'cancelled'):
        trip.status = 'completed'
    trip.save(update_fields=['final_fare', 'is_paid', 'status', 'updated_at'])

    _credit_driver_trip(trip)
    return payment


def confirm_cash_payment(trip: Trip, amount: int) -> Payment:
    """Malipo ya fedha taslimu — mara moja completed."""
    ref = f"CASH-{timezone.now().strftime('%Y%m%d%H%M%S')}"
    payment = Payment.objects.create(
        trip=trip,
        method='cash',
        amount=amount,
        status='completed',
        reference=ref,
        mpesa_receipt='',
        completed_at=timezone.now(),
    )
    trip.final_fare = amount
    trip.is_paid = True
    if trip.status not in ('completed', 'cancelled'):
        trip.status = 'completed'
    trip.save(update_fields=['final_fare', 'is_paid', 'status', 'updated_at'])
    _credit_driver_trip(trip)
    return payment


def _credit_driver_trip(trip: Trip) -> None:
    """Ongeza safari kwa dereva (mapato)."""
    if not trip.driver:
        return
    profile = getattr(trip.driver, 'driver_profile', None)
    if profile:
        profile.total_trips = (profile.total_trips or 0) + 1
        profile.is_available = True
        profile.save(update_fields=['total_trips', 'is_available'])


def stk_push_response_payload(payment: Payment) -> dict:
    """Jibu linalolingana na muundo wa Daraja STK Push (simplified)."""
    return {
        'payment_id': payment.id,
        'trip_id': str(payment.trip_id),
        'checkout_request_id': payment.checkout_request_id,
        'merchant_request_id': payment.merchant_request_id,
        'transaction_id': payment.transaction_id,
        'amount': payment.amount,
        'phone': payment.phone,
        'status': payment.status,
        'customer_message': (
            f'OMBA LIPA TZS {payment.amount:,} — NITUME MIMI. '
            'Ingiza PIN kwenye simu yako.'
        ),
        'response_description': 'Success. Request accepted for processing',
        'simulated_delay_seconds': 4,
    }


def receipt_payload(payment: Payment) -> dict:
    return {
        'payment_id': payment.id,
        'trip_id': str(payment.trip_id),
        'method': payment.method,
        'amount': payment.amount,
        'status': payment.status,
        'reference': payment.reference,
        'mpesa_receipt': payment.mpesa_receipt,
        'phone': payment.phone,
        'completed_at': payment.completed_at.isoformat() if payment.completed_at else None,
        'trip_is_paid': payment.trip.is_paid,
    }
