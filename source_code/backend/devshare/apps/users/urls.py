"""
Users App — Auth URL Configuration
=====================================
Mounts under /api/auth/ (defined in root urls.py)
"""

from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .views import RegisterView, LogoutView
from .serializers import CustomTokenObtainPairSerializer
from rest_framework_simplejwt.views import TokenObtainPairView


class CustomTokenObtainPairView(TokenObtainPairView):
    """Login view using our custom serializer that includes user data."""
    serializer_class = CustomTokenObtainPairSerializer


urlpatterns = [
    # POST /api/auth/register/ — Create new account
    path('register/', RegisterView.as_view(), name='auth-register'),

    # POST /api/auth/login/ — Get JWT tokens
    path('login/', CustomTokenObtainPairView.as_view(), name='auth-login'),

    # POST /api/auth/token/refresh/ — Refresh access token using refresh token
    path('token/refresh/', TokenRefreshView.as_view(), name='auth-token-refresh'),

    # POST /api/auth/logout/ — Blacklist refresh token
    path('logout/', LogoutView.as_view(), name='auth-logout'),
]
