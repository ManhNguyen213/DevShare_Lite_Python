"""
Users App — Views
==================
Handles:
  - User registration (POST /api/auth/register/)
  - JWT login/logout (via simplejwt views)
  - Profile retrieval and update
"""

from rest_framework import status, generics, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError
from django.shortcuts import get_object_or_404

from .models import CustomUser
from .serializers import (
    UserRegisterSerializer,
    UserProfileSerializer,
    UserUpdateSerializer,
)
from devshare.apps.posts.serializers import PostListSerializer


class RegisterView(APIView):
    """
    POST /api/auth/register/
    Create a new user account. No authentication required.
    Returns the newly created user's profile data.
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = UserRegisterSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            # Auto-generate JWT tokens after registration
            refresh = RefreshToken.for_user(user)
            return Response(
                {
                    'message': 'Registration successful.',
                    'user': UserProfileSerializer(user).data,
                    'tokens': {
                        'refresh': str(refresh),
                        'access': str(refresh.access_token),
                    }
                },
                status=status.HTTP_201_CREATED
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class LogoutView(APIView):
    """
    POST /api/auth/logout/
    Blacklist the refresh token to invalidate the session.
    Requires: { "refresh": "<refresh_token>" } in request body.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        refresh_token = request.data.get('refresh')
        if not refresh_token:
            return Response(
                {'error': 'Refresh token is required.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        try:
            token = RefreshToken(refresh_token)
            token.blacklist()  # Add to blacklist, invalidating future use
            return Response({'message': 'Logout successful.'}, status=status.HTTP_200_OK)
        except TokenError:
            return Response(
                {'error': 'Invalid or expired token.'},
                status=status.HTTP_400_BAD_REQUEST
            )


class UserProfileView(generics.RetrieveAPIView):
    """
    GET /api/users/<username>/
    Public endpoint to view any user's profile.
    """
    permission_classes = [permissions.AllowAny]
    serializer_class = UserProfileSerializer
    lookup_field = 'username'
    queryset = CustomUser.objects.all()


class UserPostsView(generics.ListAPIView):
    """
    GET /api/users/<username>/posts/
    List posts by a specific user.
    - Authenticated users can see their own drafts.
    - Everyone else only sees published posts.
    """
    serializer_class = PostListSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        username = self.kwargs.get('username')
        profile_user = get_object_or_404(CustomUser, username=username)

        # If the requesting user is viewing their own profile, show all posts
        if self.request.user.is_authenticated and self.request.user == profile_user:
            return profile_user.posts.all().order_by('-created_at')

        # Otherwise only show published posts
        return profile_user.posts.filter(status='published').order_by('-created_at')


class MeView(generics.RetrieveUpdateAPIView):
    """
    GET/PUT/PATCH /api/users/me/
    Retrieve or update the currently authenticated user's profile.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get_serializer_class(self):
        if self.request.method in ('PUT', 'PATCH'):
            return UserUpdateSerializer
        return UserProfileSerializer

    def get_object(self):
        """Return the current authenticated user."""
        return self.request.user
