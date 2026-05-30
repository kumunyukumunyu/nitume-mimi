from django.apps import AppConfig


class ApiConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'api'

    def ready(self):
        # Weka madereva wa demo wakati API inapakia
        from django.conf import settings
        if getattr(settings, 'NITUME_SEED_DEMO_ON_STARTUP', False):
            try:
                from api.services.simulation import seed_demo_drivers
                seed_demo_drivers()
            except Exception:
                # DB haijawa tayari wakati wa migrate
                pass
