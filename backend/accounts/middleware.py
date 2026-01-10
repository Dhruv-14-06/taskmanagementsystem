from rest_framework_simplejwt.tokens import AccessToken, RefreshToken
from django.utils.deprecation import MiddlewareMixin
from accounts.models import UserSession
from datetime import datetime, timezone


class SilentTokenRefreshMiddleware(MiddlewareMixin):

    def process_response(self, request, response):
        auth = request.headers.get("Authorization")

        if not auth or not auth.startswith("Bearer "):
            return response

        raw_token = auth.split(" ")[1]

        try:
            access = AccessToken(raw_token)

            exp = datetime.fromtimestamp(access["exp"], tz=timezone.utc)
            now = datetime.now(timezone.utc)
            remaining = (exp - now).total_seconds()

            # ⏳ last 2 minutes
            if remaining > 120:
                return response

            refresh_jti = access.get("refresh_jti")
            if not refresh_jti:
                return response

            session = UserSession.objects.filter(
                refresh_token_jti=refresh_jti
            ).first()

            if not session:
                return response

            # 🔁 Rotate refresh token
            refresh = RefreshToken.for_user(session.user)
            new_refresh_jti = refresh["jti"]

            refresh.access_token["refresh_jti"] = new_refresh_jti

            # 🔒 Update SAME session
            session.refresh_token_jti = new_refresh_jti
            session.save(update_fields=["refresh_token_jti"])

            # 📤 Send new access token to client
            response["X-New-Access-Token"] = str(refresh.access_token)
            response["X-New-Refresh-Token"] = str(refresh)

        except Exception:
            pass

        return response
