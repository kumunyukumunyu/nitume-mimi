# Generated manually for Phase 2 backend foundation

import uuid
from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    initial = True

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name='CustomerProfile',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('phone', models.CharField(max_length=15, unique=True)),
                ('preferred_language', models.CharField(default='sw', max_length=5)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('user', models.OneToOneField(on_delete=django.db.models.deletion.CASCADE, related_name='customer_profile', to=settings.AUTH_USER_MODEL)),
            ],
            options={
                'verbose_name': 'Wasifu wa Mteja',
                'verbose_name_plural': 'Wasifu wa Wateja',
            },
        ),
        migrations.CreateModel(
            name='DriverProfile',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('phone', models.CharField(max_length=15, unique=True)),
                ('vehicle_type', models.CharField(choices=[('pikipiki', 'Piki piki'), ('bajaji', 'Bajaji'), ('gari', 'Gari')], max_length=20)),
                ('plate_number', models.CharField(max_length=20)),
                ('license_number', models.CharField(max_length=40)),
                ('rating', models.DecimalField(decimal_places=2, default=4.8, max_digits=3)),
                ('total_trips', models.PositiveIntegerField(default=0)),
                ('is_available', models.BooleanField(default=True)),
                ('is_verified', models.BooleanField(default=True)),
                ('latitude', models.DecimalField(decimal_places=6, default=-6.7924, max_digits=9)),
                ('longitude', models.DecimalField(decimal_places=6, default=39.2083, max_digits=9)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('user', models.OneToOneField(on_delete=django.db.models.deletion.CASCADE, related_name='driver_profile', to=settings.AUTH_USER_MODEL)),
            ],
            options={
                'verbose_name': 'Wasifu wa Dereva',
                'verbose_name_plural': 'Wasifu wa Madereva',
            },
        ),
        migrations.CreateModel(
            name='Trip',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('service_type', models.CharField(choices=[('personal_ride', 'Usafiri Binafsi'), ('group_ride', 'Usafiri wa Kikundi'), ('family_ride', 'Usafiri wa Familia'), ('delivery', 'Kusafirisha Mzigo')], max_length=32)),
                ('vehicle_type', models.CharField(choices=[('pikipiki', 'Piki piki'), ('bajaji', 'Bajaji'), ('gari', 'Gari')], max_length=20)),
                ('pickup_address', models.TextField()),
                ('dropoff_address', models.TextField()),
                ('pickup_latitude', models.DecimalField(blank=True, decimal_places=6, max_digits=9, null=True)),
                ('pickup_longitude', models.DecimalField(blank=True, decimal_places=6, max_digits=9, null=True)),
                ('dropoff_latitude', models.DecimalField(blank=True, decimal_places=6, max_digits=9, null=True)),
                ('dropoff_longitude', models.DecimalField(blank=True, decimal_places=6, max_digits=9, null=True)),
                ('distance_km', models.DecimalField(decimal_places=2, default=6.5, max_digits=6)),
                ('estimated_fare', models.PositiveIntegerField()),
                ('final_fare', models.PositiveIntegerField(blank=True, null=True)),
                ('status', models.CharField(choices=[('pending', 'Inasubiri'), ('searching', 'Inatafuta dereva'), ('driver_found', 'Dereva amepatikana'), ('accepted', 'Imekubaliwa'), ('in_progress', 'Inaendelea'), ('completed', 'Imekamilika'), ('cancelled', 'Imefutwa')], default='searching', max_length=20)),
                ('driver_eta_minutes', models.PositiveSmallIntegerField(default=4)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('accepted_at', models.DateTimeField(blank=True, null=True)),
                ('customer', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='trips_as_customer', to=settings.AUTH_USER_MODEL)),
                ('driver', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='trips_as_driver', to=settings.AUTH_USER_MODEL)),
            ],
            options={
                'verbose_name': 'Safari',
                'verbose_name_plural': 'Safari',
                'ordering': ['-created_at'],
            },
        ),
        migrations.CreateModel(
            name='Payment',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('method', models.CharField(choices=[('mpesa', 'M-Pesa'), ('cash', 'Fedha taslimu')], max_length=10)),
                ('amount', models.PositiveIntegerField()),
                ('phone', models.CharField(blank=True, max_length=15)),
                ('reference', models.CharField(blank=True, max_length=64)),
                ('status', models.CharField(choices=[('pending', 'Inasubiri'), ('completed', 'Imekamilika'), ('failed', 'Imeshindwa')], default='pending', max_length=20)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('trip', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='payments', to='nitume_models.trip')),
            ],
            options={
                'ordering': ['-created_at'],
            },
        ),
    ]
