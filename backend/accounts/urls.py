from django.contrib import admin
from django.urls import path
from .views import UserListView,LoginView, RefreshTokenView, RegisterView, VerifyEmailView,MeView

urlpatterns = [
    path("registeration/",RegisterView.as_view(),name="register"),
    path("login/", LoginView.as_view(), name="login"),
    path("token/refresh/", RefreshTokenView.as_view()),
    path("verify-email/<uuid:token>/", VerifyEmailView.as_view()),
    path("me/", MeView.as_view(), name="me"),
    path("users/", UserListView.as_view(), name="user-list"),
]