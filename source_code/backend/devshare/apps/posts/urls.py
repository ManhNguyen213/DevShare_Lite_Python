"""
Posts App — URL Configuration
================================
Mounts under /api/ (defined in root urls.py).
Uses DRF DefaultRouter for automatic URL generation.
"""

from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import PostViewSet, CommentViewSet, StandaloneCommentViewSet, TagViewSet

# DRF router auto-generates:
#   /api/posts/                       GET (list), POST (create)
#   /api/posts/<slug>/                GET, PUT, PATCH, DELETE
#   /api/tags/                        GET (list)
router = DefaultRouter()
router.register(r'posts', PostViewSet, basename='post')
router.register(r'tags', TagViewSet, basename='tag')
router.register(r'comments', StandaloneCommentViewSet, basename='comment')

urlpatterns = [
    # Nested comments: /api/posts/<post_slug>/comments/
    path(
        'posts/<slug:post_slug>/comments/',
        CommentViewSet.as_view({'get': 'list', 'post': 'create'}),
        name='post-comments'
    ),
    # Include router-generated routes
    path('', include(router.urls)),
]
