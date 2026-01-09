from django.utils.timezone import now
from datetime import timedelta
import json
from django.http import JsonResponse
from tasks.models import Task,APIAuditLog
from notifications.models import Notification
import random
from django.conf import settings
from django.core.cache import cache




class TaskPriorityEscalationMiddleware:
    """
    Runs on EVERY API request.
    Escalates task priority if deadline is within 24 hours.
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)

        self.process_task_escalation()

        return response

    def process_task_escalation(self):
        deadline_threshold = now() + timedelta(hours=24)

        tasks = Task.objects.filter(
            deadline__lte=deadline_threshold,
            status__in=["pending", "in_progress", "blocked"],
            priority_escalated=False,
        )

        for task in tasks:
            self.escalate_task(task)

    def escalate_task(self, task):
        priority_order = Task.Priority.order()

        try:
            current_index = priority_order.index(task.priority)
        except ValueError:
            return

        if current_index < len(priority_order) - 1:
            task.priority = priority_order[current_index + 1]

        task.priority_escalated = True
        task.save(update_fields=["priority", "priority_escalated"])

        Notification.objects.create(
            user=task.assigned_to,
            task=task,
            message=f"Priority escalated for task '{task.title}' due to upcoming deadline.",
        )

import time
from django.core.cache import cache


class SuccessfulRequestThrottleMiddleware:
    """
    Only count successful (2xx/3xx) requests toward rate limits
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)

        if not request.user.is_authenticated:
            return response

        if response.status_code < 200 or response.status_code >= 400:
            return response  # ❌ do not count failures

        method = request.method.upper()
        scope = "read" if method in ["GET", "HEAD", "OPTIONS"] else "write"

        key = f"throttle:{request.user.id}:{scope}"
        history = cache.get(key, [])
        history.append(time.time())
        cache.set(key, history, timeout=3600)

        return response

SENSITIVE_KEYS = {"password", "token", "secret"}

class APIAuditLoggingMiddleware:
    """
    Logs API requests and responses based on rules.
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):

        # 🚫 Skip noisy endpoint
        if request.path.startswith("/api/tasks/analytics/"):
            return self.get_response(request)

        request_body = None

        # 📥 Capture request body for write methods
        if request.method in ("POST", "PUT", "PATCH"):
            try:
                body = json.loads(request.body.decode("utf-8"))
                request_body = self._mask_sensitive_fields(body)
            except Exception:
                request_body = None

        response = self.get_response(request)

        # 📤 Capture response body ONLY for errors
        response_body = None
        if response.status_code >= 400:
            try:
                response_body = json.loads(response.content.decode("utf-8"))
            except Exception:
                response_body = {"detail": "Non-JSON response"}

        # 📝 Save log
        APIAuditLog.objects.create(
            user=request.user if request.user.is_authenticated else None,
            endpoint=request.path,
            method=request.method,
            status_code=response.status_code,
            request_body=request_body,
            response_body=response_body,
            timestamp=now(),
        )

        return response

    def _mask_sensitive_fields(self, data):
        """
        Recursively mask sensitive keys
        """
        if isinstance(data, dict):
            return {
                key: ("******" if key.lower() in SENSITIVE_KEYS else self._mask_sensitive_fields(value))
                for key, value in data.items()
            }
        elif isinstance(data, list):
            return [self._mask_sensitive_fields(item) for item in data]
        return data
    




# class SmartCORSAndIPBlockMiddleware:
#     """
#     - CORS allowlist
#     - IP-based auth failure blocking
#     - CAPTCHA-based unlock
#     """

#     def __init__(self, get_response):
#         self.get_response = get_response

#     def __call__(self, request):
#         origin = request.headers.get("Origin")

#         # ✅ 1. ALWAYS allow OPTIONS (CORS preflight)
#         if request.method == "OPTIONS":
#             response = JsonResponse({}, status=200)
#             return self._add_cors_headers(response, origin)

#         # ❌ Skip noisy / safe endpoints
#         if request.path.startswith("/api/tasks/analytics/") or request.path.startswith("/api/schema/"):
#             response = self.get_response(request)
#             return self._add_cors_headers(response, origin)

#         ip = self._get_client_ip(request)

#         # 🔒 If IP is blocked → require CAPTCHA
#         block_data = cache.get(self._block_key(ip))
#         if block_data:
#             response = self._handle_blocked_ip(request, ip, block_data)
#             return self._add_cors_headers(response, origin)

#         response = self.get_response(request)

#         # ❌ Track failed authentication attempts (REAL requests only)
#         if response.status_code in (401, 403) and request.path.startswith("/api/"):
#             self._record_failed_attempt(ip)

#         return self._add_cors_headers(response, origin)

#     # ------------------------------------------------------------------
#     # 🌍 CORS
#     # ------------------------------------------------------------------

#     def _add_cors_headers(self, response, origin):
#         if origin and origin in settings.ALLOWED_ORIGINS:
#             response["Access-Control-Allow-Origin"] = origin
#             response["Access-Control-Allow-Credentials"] = "true"
#             response["Access-Control-Allow-Headers"] = (
#                 "Authorization, Content-Type, X-Captcha-Answer"
#             )
#             response["Access-Control-Allow-Methods"] = (
#                 "GET, POST, PUT, PATCH, DELETE, OPTIONS"
#             )
#         return response

#     # ------------------------------------------------------------------
#     # 🔐 AUTH FAILURE TRACKING
#     # ------------------------------------------------------------------

#     def _record_failed_attempt(self, ip):
#         key = self._fail_key(ip)
#         attempts = cache.get(key, [])

#         now_ts = now().timestamp()
#         attempts = [ts for ts in attempts if ts > now_ts - settings.FAILED_ATTEMPT_WINDOW]
#         attempts.append(now_ts)

#         cache.set(key, attempts, timeout=settings.FAILED_ATTEMPT_WINDOW)

#         if len(attempts) >= settings.MAX_FAILED_ATTEMPTS:
#             self._block_ip(ip)

#     def _block_ip(self, ip):
#         a = random.randint(1, 9)
#         b = random.randint(1, 9)

#         block_data = {
#             "answer": a + b,
#             "question": f"What is {a} + {b}?",
#         }

#         cache.set(
#             self._block_key(ip),
#             block_data,
#             timeout=settings.IP_BLOCK_DURATION,
#         )

#     # ------------------------------------------------------------------
#     # 🧮 CAPTCHA HANDLING
#     # ------------------------------------------------------------------

#     def _handle_blocked_ip(self, request, ip, block_data):
#         user_answer = request.headers.get("X-Captcha-Answer")

#         if user_answer:
#             try:
#                 if int(user_answer) == block_data["answer"]:
#                     cache.delete(self._block_key(ip))
#                     cache.delete(self._fail_key(ip))
#                     return self.get_response(request)
#             except ValueError:
#                 pass

#         return JsonResponse(
#             {
#                 "detail": "IP temporarily blocked due to repeated authentication failures.",
#                 "captcha_question": block_data["question"],
#                 "header_required": "X-Captcha-Answer",
#             },
#             status=403,
#         )

#     # ------------------------------------------------------------------
#     # 🔑 HELPERS
#     # ------------------------------------------------------------------

#     def _get_client_ip(self, request):
#         xff = request.META.get("HTTP_X_FORWARDED_FOR")
#         if xff:
#             return xff.split(",")[0]
#         return request.META.get("REMOTE_ADDR")

#     def _fail_key(self, ip):
#         return f"auth_fail:{ip}"

#     def _block_key(self, ip):
#         return f"ip_block:{ip}"


from django.conf import settings
from django.http import JsonResponse


class SmartCORSAndIPBlockMiddleware:
    """
    TEMPORARY MODE:
    - CORS allowlist ✅
    - IP blocking ❌ (disabled)
    - CAPTCHA ❌ (disabled)
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        origin = request.headers.get("Origin")

        # ✅ Always allow OPTIONS (CORS preflight)
        if request.method == "OPTIONS":
            response = JsonResponse({}, status=200)
            return self._add_cors_headers(response, origin)

        # ❌ Skip schema / analytics
        if request.path.startswith("/api/tasks/analytics/") or request.path.startswith("/api/schema/"):
            response = self.get_response(request)
            return self._add_cors_headers(response, origin)

        # 🔕 IP blocking temporarily disabled
        # ip = self._get_client_ip(request)
        # block_data = cache.get(self._block_key(ip))
        # if block_data:
        #     response = self._handle_blocked_ip(request, ip, block_data)
        #     return self._add_cors_headers(response, origin)

        response = self.get_response(request)

        # 🔕 Failed auth tracking temporarily disabled
        # if response.status_code in (401, 403) and request.path.startswith("/api/"):
        #     self._record_failed_attempt(ip)

        return self._add_cors_headers(response, origin)

    # ------------------------------------------------------------------
    # 🌍 CORS
    # ------------------------------------------------------------------

    def _add_cors_headers(self, response, origin):
        if origin and origin in settings.ALLOWED_ORIGINS:
            response["Access-Control-Allow-Origin"] = origin
            response["Access-Control-Allow-Credentials"] = "true"
            response["Access-Control-Allow-Headers"] = (
                "Authorization, Content-Type, X-Captcha-Answer"
            )
            response["Access-Control-Allow-Methods"] = (
                "GET, POST, PUT, PATCH, DELETE, OPTIONS"
            )
        return response
