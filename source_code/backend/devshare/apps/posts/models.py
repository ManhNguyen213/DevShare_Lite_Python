"""
Posts App — Models
===================
Defines five models:
  - Tag: Content categories/labels
  - Post: Main article with Markdown content, slug, status, and tags
  - Comment: Threaded comments supporting replies via parent FK
  - Vote: Upvote (+1) or downvote (-1) on a post (one per user per post)
  - Bookmark: User saves a post for later reading (one per user per post)
"""

from django.db import models
from django.db.models import Sum
from django.utils.text import slugify
from django.conf import settings
import re


class Tag(models.Model):
    """
    Content tag used to categorize posts.
    Slug is auto-generated from the name.
    """
    name = models.CharField(max_length=50, unique=True)
    slug = models.SlugField(max_length=60, unique=True, blank=True)

    class Meta:
        db_table = 'posts_tag'
        ordering = ['name']

    def save(self, *args, **kwargs):
        """Auto-generate slug from name if not provided."""
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class Post(models.Model):
    """
    Main article model.
    - content: Markdown text rendered on the frontend
    - slug: URL-friendly identifier, auto-generated from title
    - status: 'draft' (private) or 'published' (public)
    - tags: Many-to-many relationship with Tag
    """

    STATUS_CHOICES = [
        ('draft', 'Draft'),
        ('published', 'Published'),
    ]

    # Author — cascades delete when user is removed
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='posts',
        db_index=True,
    )
    title = models.CharField(max_length=300)
    # Slug: unique URL identifier, auto-generated from title
    slug = models.SlugField(max_length=320, unique=True, blank=True, db_index=True)
    # Markdown content
    content = models.TextField()
    # Publication status
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default='draft', db_index=True)
    # Many-to-many tags (optional)
    tags = models.ManyToManyField(Tag, blank=True, related_name='posts')

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'posts_post'
        ordering = ['-created_at']

    def save(self, *args, **kwargs):
        """Auto-generate unique slug from title if not provided."""
        if not self.slug:
            base_slug = slugify(self.title)
            slug = base_slug
            counter = 1
            # Ensure slug uniqueness by appending a counter if necessary
            while Post.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                slug = f'{base_slug}-{counter}'
                counter += 1
            self.slug = slug
        super().save(*args, **kwargs)

    def __str__(self):
        return f'[{self.status.upper()}] {self.title}'

    @property
    def comment_count(self):
        """Return total number of top-level comments on this post."""
        return self.comments.filter(parent__isnull=True).count()

    @property
    def vote_score(self):
        """Return sum of all vote values (+1 upvotes, -1 downvotes)."""
        result = self.votes.aggregate(total=Sum('value'))['total']
        return result if result is not None else 0


class Comment(models.Model):
    """
    Threaded comment model.
    - parent=None: top-level comment
    - parent=<Comment>: reply to another comment (nested)
    Only one level of nesting is expected in the UI, but the model
    supports arbitrary depth.
    """
    post = models.ForeignKey(
        Post,
        on_delete=models.CASCADE,
        related_name='comments',
        db_index=True,
    )
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='comments',
    )
    # Self-referencing FK for nested comments (replies)
    parent = models.ForeignKey(
        'self',
        null=True,
        blank=True,
        on_delete=models.CASCADE,
        related_name='replies',
    )
    content = models.TextField(max_length=5000)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'posts_comment'
        ordering = ['created_at']

    def __str__(self):
        parent_info = f' (reply to #{self.parent_id})' if self.parent_id else ''
        return f'Comment by {self.author.username} on "{self.post.title}"{parent_info}'


class Vote(models.Model):
    """
    Upvote (+1) or Downvote (-1) on a Post.
    A user can only have one vote per post (enforced by unique_together).
    Changing vote = update the same record.
    """
    VOTE_CHOICES = [
        (1, 'Upvote'),
        (-1, 'Downvote'),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='votes',
    )
    post = models.ForeignKey(
        Post,
        on_delete=models.CASCADE,
        related_name='votes',
    )
    value = models.SmallIntegerField(choices=VOTE_CHOICES)  # +1 or -1
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'posts_vote'
        unique_together = ('user', 'post')  # One vote per user per post

    def __str__(self):
        label = 'Upvote' if self.value == 1 else 'Downvote'
        return f'{label} by {self.user.username} on "{self.post.title}"'


class Bookmark(models.Model):
    """
    User bookmarks a Post to read later.
    Stored as a simple join table (user + post, unique).
    """
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='bookmarks',
    )
    post = models.ForeignKey(
        Post,
        on_delete=models.CASCADE,
        related_name='bookmarked_by',
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'posts_bookmark'
        unique_together = ('user', 'post')  # One bookmark per user per post
        ordering = ['-created_at']

    def __str__(self):
        return f'Bookmark by {self.user.username} on "{self.post.title}"'
