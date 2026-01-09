from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from .serializers import LoginSerializer, RegisterSerializer
from rest_framework.generics import GenericAPIView
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework_simplejwt.tokens import RefreshToken
from django.core.mail import send_mail
from django.conf import settings
from .models import EmailVerificationToken,UserSession
from rest_framework_simplejwt.views import TokenRefreshView
from .serializers import UserListSerializer
from .permissions import IsManager
from rest_framework.generics import ListAPIView
from rest_framework.permissions import IsAuthenticated
from .models import User



class RegisterView(GenericAPIView):
    serializer_class = RegisterSerializer
    authentication_classes = []
    permission_classes = []

    def post(self, request):
        serializer = self.get_serializer(data=request.data)

        if serializer.is_valid():
            user = serializer.save()
            

            # Create verification token
            token_obj, _ = EmailVerificationToken.objects.get_or_create(user=user)

            verification_link = (
                f"http://127.0.0.1:8000/api/accounts/verify-email/{token_obj.token}/"
            )

            # send_mail(
            #     subject="Verify your email address",
            #     message=f"""
            # Hi {user.username},

            # Please verify your email by clicking the link below:

            # {verification_link}

            # If you did not register, ignore this email.
            # """,
            #     from_email=settings.DEFAULT_FROM_EMAIL,
            #     recipient_list=[user.email],
            # )
            return Response(
                {
                    "message": "User registered successfully",
                    "note": "Verification email sent",
                    "link":f"http://127.0.0.1:8000/api/accounts/verify-email/{token_obj.token}/"
                },
                status=status.HTTP_201_CREATED,
            )


        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class LoginView(GenericAPIView):
    serializer_class = LoginSerializer
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = serializer.validated_data["user"]

        # 🔒 Max 3 sessions
        sessions = UserSession.objects.filter(user=user).order_by("created_at")
        if sessions.count() >= 3:
            sessions.first().delete()

        refresh = RefreshToken.for_user(user)

        # 🔥 VERY IMPORTANT
        access_token = refresh.access_token
        access_token["refresh_jti"] = refresh["jti"]

        UserSession.objects.create(
            user=user,
            refresh_token_jti=refresh["jti"]
        )

        return Response(
            {
                "access": str(access_token),   # ✅ SAME token object
                "refresh": str(refresh),
                "role": user.role,
            },
            status=status.HTTP_200_OK,
        )
    
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from .models import EmailVerificationToken

class VerifyEmailView(APIView):
    authentication_classes = []
    permission_classes = []

    def get(self, request, token):
        try:
            record = EmailVerificationToken.objects.get(token=token)
        except EmailVerificationToken.DoesNotExist:
            return Response(
                {"detail": "Invalid or expired token"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = record.user
        user.email_verified = True
        user.save()
        record.delete()

        return Response(
            {"message": "Email verified successfully"},
            status=status.HTTP_200_OK,
        )

class RefreshTokenView(TokenRefreshView):
    """
    Uses SimpleJWT rotation automatically
    """
    def post(self, request, *args, **kwargs):
        response = super().post(request, *args, **kwargs)

        refresh = RefreshToken(request.data["refresh"])

        # 🔥 Add refresh_jti again
        access = refresh.access_token
        access["refresh_jti"] = refresh["jti"]

        response.data["access"] = str(access)
        return response

class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        serializer = UserMeSerializer(request.user)
        return Response(serializer.data)

class UserListView(ListAPIView):
    serializer_class = UserListSerializer
    permission_classes = [IsManager]

    def get_queryset(self):
        return User.objects.exclude(role="AUDITOR")