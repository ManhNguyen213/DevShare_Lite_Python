"""
Users App — Profile URL Configuration
========================================
Mounts under /api/users/ (defined in root urls.py)
"""

from django.urls import path
from .views import UserProfileView, UserPostsView, MeView

urlpatterns = [
    # GET/PUT/PATCH /api/users/me/ — Current user profile
    path('me/', MeView.as_view(), name='user-me'),

    # GET /api/users/<username>/ — Public profile view
    path('<str:username>/', UserProfileView.as_view(), name='user-profile'),

    # GET /api/users/<username>/posts/ — Posts by specific user
    path('<str:username>/posts/', UserPostsView.as_view(), name='user-posts'),
]
