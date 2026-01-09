import time
from django.core.cache import cache
from rest_framework.throttling import BaseThrottle
from rest_framework.exceptions import Throttled
from .constants import RATE_LIMITS


class RoleBasedThrottle(BaseThrottle):
    scope = None  # "read" or "write"

    def allow_request(self, request, view):
        user = request.user

        if not user.is_authenticated:
            return True  # Skip throttling for unauthenticated users

        role = user.role

        config = RATE_LIMITS.get(role, {}).get(self.scope)

        # If no config or None, unlimited
        if config is None:
            return True

        limit, window = config

        # Auditor WRITE hard block
        if self.scope == "write" and limit == 0:
            self.wait_time = window
            return False

        cache_key = self.get_cache_key(user)
        history = cache.get(cache_key, [])

        now = time.time()
        # Remove old timestamps
        history = [ts for ts in history if ts > now - window]

        if len(history) >= limit:
            self.wait_time = int(window - (now - history[0]))
            return False

        # Add current request
        history.append(now)
        cache.set(cache_key, history, timeout=window)

        return True

    def get_cache_key(self, user):
        return f"throttle:{user.id}:{self.scope}"

    def throttle_failure(self):
        wait = getattr(self, "wait_time", None)
        if self.scope == "write" and wait:
            raise Throttled(detail="Write rate limit exceeded", wait=wait)
        raise Throttled()


class ReadThrottle(RoleBasedThrottle):
    scope = "read"


class WriteThrottle(RoleBasedThrottle):
    scope = "write"
