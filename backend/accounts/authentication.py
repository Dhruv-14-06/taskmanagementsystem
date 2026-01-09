from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import InvalidToken
from accounts.models import UserSession


class SessionJWTAuthentication(JWTAuthentication):

    def get_validated_token(self, raw_token):
        token = super().get_validated_token(raw_token)

        user_id = token.get("user_id")
        refresh_jti = token.get("refresh_jti")
        print("REFRESH JTI:", refresh_jti)

        if not refresh_jti:
            raise InvalidToken("Invalid access token (session missing)")

        if not UserSession.objects.filter(
            user_id=user_id,
            refresh_token_jti=refresh_jti
        ).exists():
            raise InvalidToken("Session expired or revoked")

        return token
