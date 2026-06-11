"""
Posts App — Custom Permissions
================================
IsOwnerOrReadOnly: Allow read access to anyone,
but write access only to the resource owner.
"""

from rest_framework import permissions


class IsOwnerOrReadOnly(permissions.BasePermission):
    """
    Custom permission to allow:
      - READ (GET, HEAD, OPTIONS): anyone
      - WRITE (POST, PUT, PATCH, DELETE): only the object's author/owner
    """

    def has_object_permission(self, request, view, obj):
        # Safe methods (read-only) are always allowed
        if request.method in permissions.SAFE_METHODS:
            return True

        # Write permission only if the user is the author
        # Works for both Post (obj.author) and Comment (obj.author)
        return obj.author == request.user
