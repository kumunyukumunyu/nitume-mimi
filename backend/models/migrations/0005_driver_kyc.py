# Generated manually for Driver KYC onboarding
from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ('nitume_models', '0004_emergency_alert'),
    ]

    operations = [
        migrations.CreateModel(
            name='BlacklistEntry',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('phone', models.CharField(blank=True, db_index=True, max_length=15)),
                ('email', models.EmailField(blank=True, db_index=True, max_length=254)),
                ('reason', models.TextField()),
                ('created_at', models.DateTimeField(auto_now_add=True)),
            ],
            options={
                'verbose_name': 'Orodha Nyeusi',
                'verbose_name_plural': 'Orodha Nyeusi',
            },
        ),
        migrations.CreateModel(
            name='DriverApplication',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('full_name', models.CharField(max_length=120)),
                ('phone', models.CharField(db_index=True, max_length=15)),
                ('email', models.EmailField(max_length=254)),
                ('vehicle_type', models.CharField(choices=[('pikipiki', 'Piki piki'), ('bajaji', 'Bajaji'), ('gari', 'Gari')], max_length=20)),
                ('plate_number', models.CharField(max_length=20)),
                ('license_number', models.CharField(max_length=40)),
                ('status', models.CharField(choices=[('pending', 'Inakaguliwa'), ('approved', 'Imeidhinishwa'), ('rejected', 'Imekataliwa'), ('more_info', 'Maelezo Zaidi')], db_index=True, default='pending', max_length=20)),
                ('liveness_passed', models.BooleanField(default=False)),
                ('face_match_score', models.DecimalField(blank=True, decimal_places=2, max_digits=5, null=True)),
                ('admin_notes', models.TextField(blank=True)),
                ('rejection_reason', models.TextField(blank=True)),
                ('sms_sent', models.BooleanField(default=False)),
                ('reviewed_at', models.DateTimeField(blank=True, null=True)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('reviewed_by', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='reviewed_driver_applications', to=settings.AUTH_USER_MODEL)),
                ('user', models.OneToOneField(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='driver_application', to=settings.AUTH_USER_MODEL)),
            ],
            options={
                'verbose_name': 'Maombi ya Dereva',
                'verbose_name_plural': 'Maombi ya Madereva',
                'ordering': ['-created_at'],
            },
        ),
        migrations.CreateModel(
            name='KYCDocument',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('document_type', models.CharField(choices=[('selfie', 'Selfie'), ('nida_front', 'NIDA — mbele'), ('nida_back', 'NIDA — nyuma'), ('driving_license', 'Leseni ya Kuendesha'), ('vehicle_photo', 'Picha ya Gari'), ('vehicle_insurance', 'Bima ya Gari'), ('latra_permit', 'LATRA Permit')], max_length=30)),
                ('file', models.FileField(upload_to='kyc/%Y/%m/')),
                ('uploaded_at', models.DateTimeField(auto_now_add=True)),
                ('application', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='documents', to='nitume_models.driverapplication')),
            ],
            options={
                'verbose_name': 'Nyaraka ya KYC',
                'verbose_name_plural': 'Nyaraka za KYC',
                'unique_together': {('application', 'document_type')},
            },
        ),
        migrations.AlterField(
            model_name='driverprofile',
            name='is_verified',
            field=models.BooleanField(default=False),
        ),
    ]
