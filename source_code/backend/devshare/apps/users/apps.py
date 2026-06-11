"""
Users App — AppConfig
"""

from django.apps import AppConfig


class UsersConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'devshare.apps.users'
    label = 'users'
    verbose_name = 'Users'
