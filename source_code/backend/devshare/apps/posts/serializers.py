"""
Posts App — Serializers
========================
Serializers for Tag, Post (list & detail), and Comment (with nested replies).
Includes strict validation and author-only write permissions enforcement.
"""

from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import Tag, Post, Comment, Vote, Bookmark

User = get_user_model()


# ---------------------------------------------------------------------------
# Author Serializer (nested in Post/Comment)
# ---------------------------------------------------------------------------

class AuthorSerializer(serializers.ModelSerializer):
    """Minimal user info embedded in posts and comments."""

    class Meta:
        model = User
        fields = ['id', 'username', 'avatar_url']


# ---------------------------------------------------------------------------
# Tag Serializer
# ---------------------------------------------------------------------------

class TagSerializer(serializers.ModelSerializer):
    """Serializer for Tag model. Slug is read-only (auto-generated)."""

    class Meta:
        model = Tag
        fields = ['id', 'name', 'slug']
        read_only_fields = ['slug']


# ---------------------------------------------------------------------------
# Comment Serializers (supports nested replies)
# ---------------------------------------------------------------------------

class CommentReplySerializer(serializers.ModelSerializer):
    """Serializer for reply comments (one level deep)."""
    author = AuthorSerializer(read_only=True)

    class Meta:
        model = Comment
        fields = ['id', 'author', 'content', 'created_at', 'updated_at']
        read_only_fields = ['id', 'author', 'created_at', 'updated_at']


class CommentSerializer(serializers.ModelSerializer):
    """
    Serializer for top-level comments.
    Includes nested replies in read mode.
    On write, accepts optional parent_id to create a reply.
    """
    author = AuthorSerializer(read_only=True)
    replies = CommentReplySerializer(many=True, read_only=True)
    # Allow client to specify a parent comment ID when creating a reply
    parent_id = serializers.PrimaryKeyRelatedField(
        queryset=Comment.objects.all(),
        source='parent',
        write_only=True,
        required=False,
        allow_null=True,
    )

    class Meta:
        model = Comment
        fields = [
            'id', 'author', 'parent_id', 'content',
            'replies', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'author', 'replies', 'created_at', 'updated_at']

    def validate_content(self, value):
        """Ensure comment is not empty or just whitespace."""
        if not value.strip():
            raise serializers.ValidationError('Comment content cannot be empty.')
        return value

    def validate(self, attrs):
        """
        Ensure that a reply's parent belongs to the same post.
        Prevents cross-post reply injection.
        """
        parent = attrs.get('parent')
        if parent:
            post = self.context.get('post')
            if post and parent.post_id != post.id:
                raise serializers.ValidationError(
                    {'parent_id': 'Parent comment must belong to the same post.'}
                )
        return attrs


# ---------------------------------------------------------------------------
# Post Serializers
# ---------------------------------------------------------------------------

class PostListSerializer(serializers.ModelSerializer):
    """
    Lightweight serializer for post list/feed views.
    Omits the full content to reduce response size.
    """
    author = AuthorSerializer(read_only=True)
    tags = TagSerializer(many=True, read_only=True)
    comment_count = serializers.SerializerMethodField()
    # Truncated preview of the Markdown content (first 200 chars)
    excerpt = serializers.SerializerMethodField()
    # Vote & Bookmark fields
    vote_score = serializers.SerializerMethodField()
    user_vote = serializers.SerializerMethodField()
    is_bookmarked = serializers.SerializerMethodField()

    class Meta:
        model = Post
        fields = [
            'id', 'slug', 'title', 'excerpt', 'author',
            'tags', 'status', 'comment_count',
            'vote_score', 'user_vote', 'is_bookmarked',
            'created_at', 'updated_at'
        ]

    def get_comment_count(self, obj):
        return obj.comments.filter(parent__isnull=True).count()

    def get_excerpt(self, obj):
        """Return first 200 characters of content as plain text preview."""
        return obj.content[:200] + ('...' if len(obj.content) > 200 else '')

    def get_vote_score(self, obj):
        """Return the total vote score of the post."""
        return obj.vote_score

    def get_user_vote(self, obj):
        """Return the current user's vote (+1, -1, or None)."""
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            try:
                vote = Vote.objects.get(user=request.user, post=obj)
                return vote.value
            except Vote.DoesNotExist:
                pass
        return None

    def get_is_bookmarked(self, obj):
        """Return True if the current user has bookmarked this post."""
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return Bookmark.objects.filter(user=request.user, post=obj).exists()
        return False


class PostDetailSerializer(serializers.ModelSerializer):
    """
    Full serializer for post detail view.
    Includes full content, all tags, and comment count.
    Tags can be set by name (auto-created if needed).
    """
    author = AuthorSerializer(read_only=True)
    tags = TagSerializer(many=True, read_only=True)
    # Writable tag names — client sends list of tag name strings
    tag_names = serializers.ListField(
        child=serializers.CharField(max_length=50),
        write_only=True,
        required=False,
        default=list,
    )
    comment_count = serializers.SerializerMethodField()
    # Vote & Bookmark fields
    vote_score = serializers.SerializerMethodField()
    user_vote = serializers.SerializerMethodField()
    is_bookmarked = serializers.SerializerMethodField()

    class Meta:
        model = Post
        fields = [
            'id', 'slug', 'title', 'content', 'author',
            'tags', 'tag_names', 'status', 'comment_count',
            'vote_score', 'user_vote', 'is_bookmarked',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'slug', 'author', 'created_at', 'updated_at']

    def get_comment_count(self, obj):
        return obj.comments.filter(parent__isnull=True).count()

    def get_vote_score(self, obj):
        """Return the total vote score of the post."""
        return obj.vote_score

    def get_user_vote(self, obj):
        """Return the current user's vote (+1, -1, or None)."""
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            try:
                vote = Vote.objects.get(user=request.user, post=obj)
                return vote.value
            except Vote.DoesNotExist:
                pass
        return None

    def get_is_bookmarked(self, obj):
        """Return True if the current user has bookmarked this post."""
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return Bookmark.objects.filter(user=request.user, post=obj).exists()
        return False

    def validate_title(self, value):
        """Ensure title is not empty and has reasonable length."""
        value = value.strip()
        if not value:
            raise serializers.ValidationError('Title cannot be empty.')
        if len(value) < 5:
            raise serializers.ValidationError('Title must be at least 5 characters.')
        return value

    def validate_content(self, value):
        """Ensure content is not empty."""
        if not value.strip():
            raise serializers.ValidationError('Post content cannot be empty.')
        return value

    def validate_status(self, value):
        """Ensure status is one of the valid choices."""
        if value not in ('draft', 'published'):
            raise serializers.ValidationError('Status must be "draft" or "published".')
        return value

    def _set_tags(self, post, tag_names):
        """
        Helper: Given a list of tag name strings, get-or-create each Tag
        and set the post's tags to that list.
        """
        tags = []
        for name in tag_names:
            name = name.strip().lower()
            if name:
                tag, _ = Tag.objects.get_or_create(name=name)
                tags.append(tag)
        post.tags.set(tags)

    def create(self, validated_data):
        """Create post, handle tag_names separately (M2M)."""
        tag_names = validated_data.pop('tag_names', [])
        # Author is injected by the view via perform_create()
        post = Post.objects.create(**validated_data)
        self._set_tags(post, tag_names)
        return post

    def update(self, instance, validated_data):
        """Update post fields and replace tags if tag_names provided."""
        tag_names = validated_data.pop('tag_names', None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        # Only update tags if tag_names was explicitly provided
        if tag_names is not None:
            self._set_tags(instance, tag_names)
        return instance


# ---------------------------------------------------------------------------
# Bookmark Serializer (for /api/bookmarks/ list endpoint)
# ---------------------------------------------------------------------------

class BookmarkedPostSerializer(serializers.ModelSerializer):
    """Serializer for bookmarked posts — wraps PostListSerializer."""
    post = PostListSerializer(read_only=True)

    class Meta:
        model = Bookmark
        fields = ['id', 'post', 'created_at']
