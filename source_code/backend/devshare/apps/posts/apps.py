"""
Posts App — AppConfig
"""

from django.apps import AppConfig


class PostsConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'devshare.apps.posts'
    label = 'posts'
    verbose_name = 'Posts'
