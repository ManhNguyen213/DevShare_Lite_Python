"""
Posts App — Filters
====================
Custom filter for Post model enabling:
  - Search by title and content
  - Filter by tag slug
  - Filter by status (draft/published)
  - Filter by author username
"""

import django_filters
from .models import Post


class PostFilter(django_filters.FilterSet):
    """
    FilterSet for the Post model.
    Used by PostViewSet to support query parameters:
      ?search=keyword     — search title and content
      ?tag=python         — filter by tag slug
      ?status=published   — filter by status
      ?author=username    — filter by author
    """
    # Full-text search across title and content
    search = django_filters.CharFilter(method='filter_search', label='Search')
    # Filter by tag slug
    tag = django_filters.CharFilter(field_name='tags__slug', label='Tag')
    # Filter by author username
    author = django_filters.CharFilter(field_name='author__username', label='Author')

    class Meta:
        model = Post
        fields = ['status', 'tag', 'author', 'search']

    def filter_search(self, queryset, name, value):
        """
        Custom search filter that checks both title and content fields
        using case-insensitive containment.
        """
        return queryset.filter(
            # Django ORM: title__icontains OR content__icontains
            models.Q(title__icontains=value) | models.Q(content__icontains=value)
        ) if value else queryset


# Fix: import models.Q properly
from django.db import models
