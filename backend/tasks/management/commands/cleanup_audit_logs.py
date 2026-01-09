from django.core.management.base import BaseCommand
from django.utils.timezone import now
from datetime import timedelta
from tasks.models import APIAuditLog


class Command(BaseCommand):
    help = "Delete API audit logs older than 30 days"

    def handle(self, *args, **options):
        cutoff_date = now() - timedelta(days=30)
        deleted_count, _ = APIAuditLog.objects.filter(
            timestamp__lt=cutoff_date
        ).delete()

        self.stdout.write(
            self.style.SUCCESS(f"Deleted {deleted_count} old API audit logs.")
        )
