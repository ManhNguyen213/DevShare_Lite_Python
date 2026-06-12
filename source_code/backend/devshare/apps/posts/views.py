"""
Posts App — Views
==================
ViewSets for:
  - PostViewSet: Full CRUD with search, filtering, pagination
                 + custom actions: vote, bookmark
  - CommentViewSet: CRUD for comments and nested replies
  - TagViewSet: Read-only list of all tags
  - BookmarkListView: List bookmarked posts for the authenticated user
"""

from rest_framework import viewsets, permissions, status, filters, generics
from rest_framework.response import Response
from rest_framework.decorators import action
from django_filters.rest_framework import DjangoFilterBackend
from django.db.models import Q
from django.shortcuts import get_object_or_404

from .models import Post, Comment, Tag, Vote, Bookmark
from .serializers import (
    PostListSerializer,
    PostDetailSerializer,
    CommentSerializer,
    TagSerializer,
    BookmarkedPostSerializer,
)
from .permissions import IsOwnerOrReadOnly
from .filters import PostFilter


class PostViewSet(viewsets.ModelViewSet):
    """
    Full CRUD ViewSet for Post model.

    Endpoints:
      GET    /api/posts/                  — list (paginated, filterable, searchable)
      POST   /api/posts/                  — create (auth required)
      GET    /api/posts/<slug>/           — detail
      PUT    /api/posts/<slug>/           — full update (owner only)
      PATCH  /api/posts/<slug>/           — partial update (owner only)
      DELETE /api/posts/<slug>/           — delete (owner only)
      POST   /api/posts/<slug>/vote/      — upvote or downvote
      DELETE /api/posts/<slug>/vote/      — remove vote
      POST   /api/posts/<slug>/bookmark/  — add bookmark
      DELETE /api/posts/<slug>/bookmark/  — remove bookmark
    """
    # Use slug as the URL lookup instead of pk
    lookup_field = 'slug'
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsOwnerOrReadOnly]

    # Enable filtering, searching, and ordering
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_class = PostFilter
    search_fields = ['title', 'content']         # ?search= parameter
    ordering_fields = ['created_at', 'updated_at', 'vote_score']
    ordering = ['-created_at']

    def get_queryset(self):
        """
        Return posts queryset.
        - Authenticated users see all their own posts (any status) + others' published posts.
        - Anonymous users only see published posts.
        """
        user = self.request.user
        if user.is_authenticated:
            # Own posts (any status) OR other users' published posts
            return Post.objects.filter(
                Q(author=user) | Q(status='published')
            ).select_related('author').prefetch_related('tags', 'votes').distinct()
        # Anonymous: only published posts
        return Post.objects.filter(
            status='published'
        ).select_related('author').prefetch_related('tags', 'votes')

    def get_serializer_class(self):
        """Use lightweight list serializer for list view, full serializer for detail."""
        if self.action == 'list':
            return PostListSerializer
        return PostDetailSerializer

    def perform_create(self, serializer):
        """Automatically set the author to the current user on creation."""
        serializer.save(author=self.request.user)

    def retrieve(self, request, *args, **kwargs):
        """
        Override retrieve to enforce visibility:
        Draft posts are only visible to their author.
        """
        instance = self.get_object()
        if instance.status == 'draft' and instance.author != request.user:
            return Response(
                {'error': 'This post is not published yet.'},
                status=status.HTTP_404_NOT_FOUND
            )
        serializer = self.get_serializer(instance)
        return Response(serializer.data)

    # ---- Vote Actions -------------------------------------------------------

    @action(
        detail=True,
        methods=['post', 'delete'],
        permission_classes=[permissions.IsAuthenticated],
        url_path='vote',
    )
    def vote(self, request, slug=None):
        """
        POST  /api/posts/<slug>/vote/ — body: {"value": 1} or {"value": -1}
              Creates or updates the user's vote on this post.
        DELETE /api/posts/<slug>/vote/ — Removes the user's existing vote.
        """
        post = self.get_object()

        if request.method == 'DELETE':
            # Remove vote if it exists
            deleted_count, _ = Vote.objects.filter(user=request.user, post=post).delete()
            if deleted_count == 0:
                return Response(
                    {'error': 'You have not voted on this post.'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            return Response(
                {'vote_score': post.vote_score, 'user_vote': None},
                status=status.HTTP_200_OK
            )

        # POST — create or update vote
        value = request.data.get('value')
        if value not in (1, -1):
            return Response(
                {'error': 'Value must be 1 (upvote) or -1 (downvote).'},
                status=status.HTTP_400_BAD_REQUEST
            )

        vote, created = Vote.objects.update_or_create(
            user=request.user,
            post=post,
            defaults={'value': value},
        )

        # Refresh to get updated score
        post.refresh_from_db()
        return Response(
            {'vote_score': post.vote_score, 'user_vote': vote.value},
            status=status.HTTP_200_OK
        )

    # ---- Bookmark Actions ---------------------------------------------------

    @action(
        detail=True,
        methods=['post', 'delete'],
        permission_classes=[permissions.IsAuthenticated],
        url_path='bookmark',
    )
    def bookmark(self, request, slug=None):
        """
        POST   /api/posts/<slug>/bookmark/ — Add post to bookmarks.
        DELETE /api/posts/<slug>/bookmark/ — Remove post from bookmarks.
        """
        post = self.get_object()

        if request.method == 'DELETE':
            deleted_count, _ = Bookmark.objects.filter(user=request.user, post=post).delete()
            if deleted_count == 0:
                return Response(
                    {'error': 'This post is not in your bookmarks.'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            return Response({'is_bookmarked': False}, status=status.HTTP_200_OK)

        # POST — add bookmark (ignore if already exists)
        Bookmark.objects.get_or_create(user=request.user, post=post)
        return Response({'is_bookmarked': True}, status=status.HTTP_200_OK)


class CommentViewSet(viewsets.ModelViewSet):
    """
    CRUD ViewSet for comments on a specific post.

    Endpoints (nested under /api/posts/<slug>/):
      GET    /api/posts/<slug>/comments/      — list comments for post
      POST   /api/posts/<slug>/comments/      — create comment (auth required)
      PUT    /api/comments/<id>/              — update comment (owner only)
      PATCH  /api/comments/<id>/             — partial update (owner only)
      DELETE /api/comments/<id>/             — delete comment (owner only)
    """
    serializer_class = CommentSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsOwnerOrReadOnly]

    def _get_post(self):
        """Helper to retrieve the post by slug from URL kwargs."""
        return get_object_or_404(Post, slug=self.kwargs.get('post_slug'))

    def get_queryset(self):
        """
        Return only top-level comments for the specified post.
        Replies are nested inside via CommentSerializer.
        """
        post = self._get_post()
        return Comment.objects.filter(
            post=post,
            parent__isnull=True   # Only top-level comments; replies are nested
        ).select_related('author').prefetch_related('replies__author')

    def get_serializer_context(self):
        """Pass the post instance to the serializer for validation."""
        context = super().get_serializer_context()
        context['post'] = self._get_post()
        return context

    def perform_create(self, serializer):
        """Set author and post automatically from context."""
        serializer.save(
            author=self.request.user,
            post=self._get_post(),
        )


class StandaloneCommentViewSet(viewsets.ModelViewSet):
    """
    Standalone comment ViewSet for /api/comments/<id>/ endpoints.
    Used for update and delete operations without post slug in URL.
    """
    serializer_class = CommentSerializer
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsOwnerOrReadOnly]
    http_method_names = ['get', 'put', 'patch', 'delete', 'head', 'options']

    def get_queryset(self):
        return Comment.objects.select_related('author').prefetch_related('replies__author')


class TagViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Read-only ViewSet for tags.
    GET /api/tags/      — list all tags
    GET /api/tags/<id>/ — tag detail
    """
    queryset = Tag.objects.all()
    serializer_class = TagSerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = None  # Return all tags without pagination


class BookmarkListView(generics.ListAPIView):
    """
    GET /api/bookmarks/ — List all bookmarked posts for the current user.
    Returns a paginated list of Bookmark objects with nested post data.
    """
    serializer_class = BookmarkedPostSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Bookmark.objects.filter(
            user=self.request.user
        ).select_related('post__author').prefetch_related('post__tags', 'post__votes')
