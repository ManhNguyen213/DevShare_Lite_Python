"""
Users App — Models
===================
Defines CustomUser extending Django's AbstractUser with additional
profile fields: bio and avatar_url.
"""

from django.contrib.auth.models import AbstractUser
from django.db import models


class CustomUser(AbstractUser):
    """
    Extended user model with profile fields.
    Inherits: username, email, password, first_name, last_name, is_active, etc.
    """
    # Override email to be unique and required
    email = models.EmailField(unique=True)

    # Profile fields
    bio = models.TextField(
        blank=True,
        default='',
        help_text='Short biography displayed on profile page.'
    )
    avatar_url = models.URLField(
        blank=True,
        default='',
        help_text='URL to the user\'s avatar image.'
    )
    created_at = models.DateTimeField(auto_now_add=True)

    # Use email as the login identifier alongside username
    REQUIRED_FIELDS = ['email']

    class Meta:
        db_table = 'users_customuser'
        ordering = ['-date_joined']

    def __str__(self):
        return self.username

    @property
    def post_count(self):
        """Return number of published posts by this user."""
        return self.posts.filter(status='published').count()
