from rest_framework.permissions import BasePermission
from accounts.models import User
from tasks.models import Task
from django.utils.timezone import now
from pytz import timezone as pytz_timezone


class CanCreateTask(BasePermission):
    def has_permission(self, request, view):
        if request.method != "POST":
            return True

        user = request.user

        if user.role == User.Role.AUDITOR:
            return False

        if user.role == User.Role.MANAGER:
            return True

        if user.role == User.Role.DEVELOPER:
            print(user.id," ", request.data.get("assigned_to"),user.id==int(request.data.get("assigned_to")))
            return user.id==int(request.data.get("assigned_to"))

        return False
class CanUpdateTask(BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.method in ["GET", "HEAD", "OPTIONS"]:
            return True

        user = request.user

        if user.role == User.Role.AUDITOR:
            return False

        if user.role == User.Role.MANAGER:
            return True

        if user.role == User.Role.DEVELOPER:
            return obj.assigned_to == user

        return False
    
class TemporalAccessPermission(BasePermission):
    """
    Developers can only update tasks between 9AM - 6PM local time,
    unless task is critical.
    Managers: no restrictions
    Auditors: read-only
    """

    def has_object_permission(self, request, view, obj: Task):
        user = request.user

        if user.role == User.Role.AUDITOR:
            # Auditors are read-only (already enforced)
            return request.method in ["GET", "HEAD", "OPTIONS"]

        if user.role == User.Role.MANAGER:
            return True  # No restrictions

        if user.role == User.Role.DEVELOPER:
            # Developers can always read
            if request.method in ["GET", "HEAD", "OPTIONS"]:
                return True

            # Developers can update critical tasks anytime
            if getattr(obj, "priority", None) == Task.Priority.CRITICAL:
                return True

            # Check current time in user's timezone
            user_tz = pytz_timezone(user.timezone)
            current_time = now().astimezone(user_tz).time()

            start_time = current_time.replace(hour=9, minute=0, second=0, microsecond=0)
            end_time = current_time.replace(hour=18, minute=0, second=0, microsecond=0)

            # Allow update only between 9AM - 6PM
            if start_time <= current_time <= end_time:
                return True

            return False

        # Default deny
        return False