"""
python manage.py seed_demo
Weka madereva wa majaribio na mteja wa mfano.
"""
from django.contrib.auth.models import User
from django.core.management.base import BaseCommand

from api.admin_views import seed_admin_user
from api.services.simulation import seed_demo_drivers
from models import CustomerProfile


class Command(BaseCommand):
    help = 'Weka data ya majaribio (madereva + mteja)'

    def handle(self, *args, **options):
        seed_demo_drivers()
        seed_admin_user()
        phone = '255700000000'
        user, created = User.objects.get_or_create(
            username=phone,
            defaults={'first_name': 'Mteja', 'last_name': 'Demo'},
        )
        if created:
            user.set_password('demo1234')
            user.save()
        CustomerProfile.objects.get_or_create(phone=phone, defaults={'user': user})
        self.stdout.write(self.style.SUCCESS('Data ya demo imewekwa.'))
