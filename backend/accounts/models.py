import uuid
from django.contrib.auth.models import AbstractUser
from django.db import models
from django.conf import settings
from pytz import all_timezones

class User(AbstractUser):
    class Role(models.TextChoices):
        MANAGER = "MANAGER", "Manager"
        DEVELOPER = "DEVELOPER", "Developer"
        AUDITOR = "AUDITOR", "Auditor"

    role = models.CharField(max_length=20, choices=Role.choices)
    email_verified = models.BooleanField(default=False)

    EMAIL_FIELD = "email"
    USERNAME_FIELD = "username"
    timezone = models.CharField(
        max_length=50,
        default="Asia/Kolkata",  # default timezone
        choices=[(tz, tz) for tz in all_timezones],
        help_text="IANA timezone, e.g., 'Asia/Kolkata'"
    )

class UserSession(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    refresh_jti = models.CharField(max_length=255, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)

class EmailVerificationToken(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE
    )
    token = models.UUIDField(default=uuid.uuid4, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.email} verification"
    
class UserSession(models.Model):
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="sessions"
    )
    refresh_token_jti = models.CharField(max_length=255, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]
