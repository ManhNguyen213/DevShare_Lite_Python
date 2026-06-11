"""
DevShare Lite — Root URL Configuration
========================================
Mounts all app-level URL configurations under /api/ prefix.
"""

from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
    # Django admin panel
    path('admin/', admin.site.urls),

    # Authentication endpoints (register, login, logout, token refresh)
    path('api/auth/', include('devshare.apps.users.urls')),

    # User profile endpoints
    path('api/users/', include('devshare.apps.users.profile_urls')),

    # Posts, comments, tags endpoints
    path('api/', include('devshare.apps.posts.urls')),
]

# Serve media files during development
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
