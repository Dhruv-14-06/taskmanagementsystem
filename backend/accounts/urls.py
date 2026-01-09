from django.contrib import admin
from django.urls import path
from .views import LoginView, RefreshTokenView, RegisterView, VerifyEmailView

urlpatterns = [
    path("registeration/",RegisterView.as_view(),name="register"),
    path("login/", LoginView.as_view(), name="login"),
    path("token/refresh/", RefreshTokenView.as_view()),
    path("verify-email/<uuid:token>/", VerifyEmailView.as_view()),
]