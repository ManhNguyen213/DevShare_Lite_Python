"""
Users App — Serializers
========================
Handles validation and serialization for:
  - User registration
  - User profile display/update
  - Custom JWT token payload (adds username to token)
"""

from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from .models import CustomUser


class UserRegisterSerializer(serializers.ModelSerializer):
    """
    Serializer for new user registration.
    Validates password strength and ensures passwords match.
    """
    password = serializers.CharField(
        write_only=True,
        required=True,
        min_length=8,
        style={'input_type': 'password'},
        help_text='Password must be at least 8 characters.'
    )
    password_confirm = serializers.CharField(
        write_only=True,
        required=True,
        style={'input_type': 'password'},
        help_text='Must match the password field.'
    )

    class Meta:
        model = CustomUser
        fields = ['id', 'username', 'email', 'password', 'password_confirm']
        extra_kwargs = {
            'username': {'required': True},
            'email': {'required': True},
        }

    def validate_email(self, value):
        """Ensure email is unique (case-insensitive)."""
        if CustomUser.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError('A user with this email already exists.')
        return value.lower()

    def validate_username(self, value):
        """Ensure username contains only valid characters."""
        if CustomUser.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError('This username is already taken.')
        return value

    def validate(self, attrs):
        """Cross-field validation: check passwords match and meet requirements."""
        if attrs['password'] != attrs['password_confirm']:
            raise serializers.ValidationError({'password_confirm': 'Passwords do not match.'})

        # Run Django's built-in password validators
        try:
            validate_password(attrs['password'])
        except ValidationError as e:
            raise serializers.ValidationError({'password': list(e.messages)})

        return attrs

    def create(self, validated_data):
        """Create user with hashed password, excluding confirm field."""
        validated_data.pop('password_confirm')
        # Use create_user() to properly hash the password
        user = CustomUser.objects.create_user(**validated_data)
        return user


class UserProfileSerializer(serializers.ModelSerializer):
    """
    Serializer for reading user profile information.
    Includes computed post_count field.
    """
    post_count = serializers.SerializerMethodField()

    class Meta:
        model = CustomUser
        fields = [
            'id', 'username', 'email', 'bio',
            'avatar_url', 'post_count', 'date_joined'
        ]
        read_only_fields = ['id', 'username', 'email', 'date_joined']

    def get_post_count(self, obj):
        """Return count of the user's published posts."""
        return obj.posts.filter(status='published').count()


class UserUpdateSerializer(serializers.ModelSerializer):
    """
    Serializer for updating profile (bio, avatar_url only).
    Username and email are read-only after registration.
    """

    class Meta:
        model = CustomUser
        fields = ['bio', 'avatar_url']


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    """
    Custom JWT serializer that adds extra user info to the token payload
    and returns user data alongside tokens in the login response.
    """

    @classmethod
    def get_token(cls, user):
        """Add custom claims to the JWT payload."""
        token = super().get_token(user)
        # Add username and email to token claims for easy frontend access
        token['username'] = user.username
        token['email'] = user.email
        return token

    def validate(self, attrs):
        """Extend default validation to include user profile in response."""
        data = super().validate(attrs)
        # Append user info to the login response body
        data['user'] = UserProfileSerializer(self.user).data
        return data
