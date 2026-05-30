# Phase 5 — Emergency alerts for admin support

from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('nitume_models', '0003_payment_mpesa_trip_paid'),
    ]

    operations = [
        migrations.CreateModel(
            name='EmergencyAlert',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('trip_id_text', models.CharField(blank=True, max_length=64)),
                ('reporter_phone', models.CharField(blank=True, max_length=15)),
                ('message', models.TextField(blank=True, default='Taarifa ya dharura kutoka programu')),
                ('priority', models.CharField(choices=[('normal', 'Kawaida'), ('high', 'Juu'), ('critical', 'Dharura')], default='critical', max_length=12)),
                ('status', models.CharField(choices=[('open', 'Wazi'), ('in_progress', 'Inashughulikiwa'), ('resolved', 'Imetatuliwa')], default='open', max_length=20)),
                ('latitude', models.DecimalField(blank=True, decimal_places=6, max_digits=9, null=True)),
                ('longitude', models.DecimalField(blank=True, decimal_places=6, max_digits=9, null=True)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('resolved_at', models.DateTimeField(blank=True, null=True)),
                ('trip', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='emergency_alerts', to='nitume_models.trip')),
            ],
            options={
                'verbose_name': 'Taarifa ya Dharura',
                'verbose_name_plural': 'Taarifa za Dharura',
                'ordering': ['-created_at'],
            },
        ),
    ]
