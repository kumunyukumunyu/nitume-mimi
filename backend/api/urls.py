"""
Njia za API v1 — zinalingana na React Native (apiConfig.ts).
"""
from django.urls import path
from . import admin_views, kyc_views, views

urlpatterns = [
    # Uthibitishaji
    path('auth/login/', views.login_view, name='auth-login'),
    path('auth/register/', views.register_view, name='auth-register'),
    # Usajili wa dereva & KYC
    path('drivers/register/', kyc_views.driver_register, name='driver-register'),
    path(
        'drivers/register/send-otp/',
        kyc_views.driver_send_otp,
        name='driver-register-send-otp',
    ),
    path(
        'drivers/register/verify-otp/',
        kyc_views.driver_verify_otp,
        name='driver-register-verify-otp',
    ),
    path(
        'drivers/application/status/',
        kyc_views.driver_application_status,
        name='driver-application-status',
    ),
    # Safari
    path('trips/request/', views.trip_request_create, name='trips-request'),
    path('trips/estimate/', views.trip_estimate, name='trips-estimate'),
    path('trips/', views.trip_list_create, name='trips-list-create'),
    path('trips/<str:trip_id>/accept/', views.trip_driver_accept, name='trip-driver-accept'),
    path('trips/<str:trip_id>/reject/', views.trip_driver_reject, name='trip-driver-reject'),
    path('trips/<str:trip_id>/driver-status/', views.trip_driver_status, name='trip-driver-status'),
    path('trips/<str:trip_id>/location/', views.trip_driver_location, name='trip-driver-location'),
    path('trips/<str:trip_id>/confirm/', views.trip_confirm, name='trip-confirm'),
    path('trips/<str:trip_id>/cancel/', views.trip_cancel, name='trip-cancel'),
    path('trips/<str:trip_id>/', views.trip_detail, name='trip-detail'),
    # Madereva
    path('drivers/requests/', views.driver_requests, name='driver-requests'),
    path('drivers/earnings/', views.driver_earnings, name='driver-earnings'),
    path('drivers/me/', views.driver_me, name='driver-me'),
    path('drivers/nearby/', views.drivers_nearby, name='drivers-nearby'),
    path('drivers/', views.driver_list, name='drivers-list'),
    # Malipo & dharura
    path('payments/mpesa/stkpush/', views.mpesa_stk_push, name='payments-mpesa-stkpush'),
    path('payments/confirm/', views.payment_confirm, name='payments-confirm'),
    path('payments/cash/', views.payment_cash, name='payments-cash'),
    path('payments/', views.payment_create, name='payments-create'),
    path('emergency/', views.emergency_alert, name='emergency-alert'),
    # Msimamizi
    path('admin/dashboard/', admin_views.admin_dashboard, name='admin-dashboard'),
    path('admin/drivers/', admin_views.admin_drivers, name='admin-drivers'),
    path(
        'admin/drivers/<int:driver_id>/',
        admin_views.admin_driver_update,
        name='admin-driver-update',
    ),
    path('admin/trips/', admin_views.admin_trips, name='admin-trips'),
    path('admin/support/', admin_views.admin_support_list, name='admin-support'),
    path(
        'admin/support/<int:ticket_id>/',
        admin_views.admin_support_update,
        name='admin-support-update',
    ),
    path('admin/reports/', admin_views.admin_reports, name='admin-reports'),
    path('admin/pending-drivers/', kyc_views.admin_pending_drivers, name='admin-pending-drivers'),
    path(
        'admin/drivers/<int:application_id>/approve/',
        kyc_views.admin_driver_approve,
        name='admin-driver-approve',
    ),
    path(
        'admin/drivers/<int:application_id>/reject/',
        kyc_views.admin_driver_reject,
        name='admin-driver-reject',
    ),
    path(
        'admin/drivers/<int:application_id>/more-info/',
        kyc_views.admin_driver_more_info,
        name='admin-driver-more-info',
    ),
]
