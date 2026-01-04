import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Save, X, FileText } from 'lucide-react';

interface Blog {
  id: string;
  title: string;
  content: string;
  excerpt: string;
  slug: string;
  createdAt: any;
  updatedAt: any;
  published: boolean;
}

const BlogManagement: React.FC = () => {
  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingBlog, setEditingBlog] = useState<Blog | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    excerpt: '',
    slug: ''
  });

  useEffect(() => {
    fetchBlogs();
  }, []);

  const fetchBlogs = async (isLoadMore = false) => {
    try {
      if (isLoadMore) {
        setLoadingMore(true);
      } else {
        setLoading(true);
        setHasMore(true);
      }

      let url = '/api/blogs?limit=10';
      if (isLoadMore && blogs.length > 0) {
        const lastBlog = blogs[blogs.length - 1];
        const lastCreatedAt = lastBlog.createdAt;
        // Convert to ISO string for the API
        const dateStr = lastCreatedAt?.toDate ? lastCreatedAt.toDate().toISOString() : new Date(lastCreatedAt).toISOString();
        url += `&lastCreatedAt=${encodeURIComponent(dateStr)}`;
      }

      // Try proxy first, then fallback to direct backend URL
      let response;
      try {
        response = await fetch(url);
      } catch (proxyError) {
        const directUrl = `http://localhost:8080${url}`;
        response = await fetch(directUrl);
      }

      let data;
      try {
        data = await response.json();
      } catch (parseError) {
        console.error('Failed to parse blogs response:', parseError);
        // If backend is not running, and it's not a load more request, use mock data
        if (!isLoadMore && (response.status === 404 || parseError.message.includes('Unexpected token'))) {
          setBlogs([
            {
              id: 'mock-1',
              title: 'Welcome to QP Creator Blog',
              content: 'This is a sample blog post to demonstrate the blog management system. The backend server needs to be running for full functionality.',
              excerpt: 'Sample blog post for testing the blog management interface.',
              slug: 'welcome-to-qp-creator-blog',
              createdAt: new Date(),
              updatedAt: new Date(),
              published: true
            },
            {
              id: 'mock-2',
              title: 'How to Create Better Question Papers',
              content: 'Learn the best practices for creating effective question papers using AI-powered tools.',
              excerpt: 'Tips and tricks for creating better question papers.',
              slug: 'how-to-create-better-question-papers',
              createdAt: new Date(Date.now() - 86400000), // Yesterday
              updatedAt: new Date(Date.now() - 86400000),
              published: true
            }
          ]);
          setError('Backend server not running - showing mock data for testing. Please start the backend server with: npm run dev:backend');
          setHasMore(false);
          return;
        }
        setError('Failed to load blogs: Invalid server response');
        return;
      }

      if (response.ok && data.success) {
        if (isLoadMore) {
          setBlogs(prev => [...prev, ...data.blogs]);
        } else {
          setBlogs(data.blogs);
        }
        setHasMore(data.hasMore);
        setError(null); // Clear any previous errors
      } else {
        setError('Failed to load blogs: ' + (data.error || 'Unknown error'));
      }
    } catch (error) {
      console.error('Failed to fetch blogs:', error);
      if (!isLoadMore) {
        // If network error on initial load, use mock data
        setBlogs([
          {
            id: 'mock-1',
            title: 'Welcome to QP Creator Blog',
            content: 'This is a sample blog post to demonstrate the blog management system. The backend server needs to be running for full functionality.',
            excerpt: 'Sample blog post for testing the blog management interface.',
            slug: 'welcome-to-qp-creator-blog',
            createdAt: new Date(),
            updatedAt: new Date(),
            published: true
          }
        ]);
        setError('Backend server not running - showing mock data for testing. Please start the backend server with: npm run dev:backend');
        setHasMore(false);
      }
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const handleCreate = () => {
    setIsCreating(true);
    setEditingBlog(null);
    setFormData({
      title: '',
      content: '',
      excerpt: '',
      slug: ''
    });
  };

  const handleEdit = (blog: Blog) => {
    setEditingBlog(blog);
    setIsCreating(false);
    setFormData({
      title: blog.title,
      content: blog.content,
      excerpt: blog.excerpt,
      slug: blog.slug
    });
  };

  const handleCancel = () => {
    setIsCreating(false);
    setEditingBlog(null);
    setFormData({
      title: '',
      content: '',
      excerpt: '',
      slug: ''
    });
  };

  const handleSave = async () => {
    // Check if using mock data (backend not running)
    if (blogs.some(blog => blog.id.startsWith('mock-'))) {
      alert('Backend server not running. Please start the backend server with: npm run dev:backend');
      return;
    }

    try {
      // Try proxy first, then fallback to direct backend URL
      const url = isCreating ? '/api/blogs' : `/api/blogs/${editingBlog?.id}`;
      const method = isCreating ? 'POST' : 'PUT';

      let response;
      try {
        response = await fetch(url, {
          method,
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(formData),
        });
      } catch (proxyError) {
        const directUrl = isCreating ? 'http://localhost:8080/api/blogs' : `http://localhost:8080/api/blogs/${editingBlog?.id}`;
        response = await fetch(directUrl, {
          method,
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(formData),
        });
      }

      let data;
      try {
        data = await response.json();
      } catch (parseError) {
        // If response is not valid JSON, create a generic error object
        data = {
          success: false,
          error: `Server error (${response.status}): ${response.statusText || 'Unknown error'}`
        };
      }

      if (response.ok && data.success) {
        await fetchBlogs();
        handleCancel();
      } else {
        alert('Failed to save blog: ' + (data.error || 'Unknown error'));
      }
    } catch (error) {
      console.error('Failed to save blog:', error);
      alert('Failed to save blog: Network error or server unavailable');
    }
  };

  const handleDelete = async (blogId: string) => {
    // Check if using mock data (backend not running)
    if (blogId.startsWith('mock-')) {
      alert('Backend server not running. Please start the backend server with: npm run dev:backend');
      return;
    }

    if (!confirm('Are you sure you want to delete this blog post?')) {
      return;
    }

    try {
      let response;
      try {
        response = await fetch(`/api/blogs/${blogId}`, {
          method: 'DELETE',
        });
      } catch (proxyError) {
        response = await fetch(`http://localhost:8080/api/blogs/${blogId}`, {
          method: 'DELETE',
        });
      }

      let data;
      try {
        data = await response.json();
      } catch (parseError) {
        // If response is not valid JSON, create a generic error object
        data = {
          success: false,
          error: `Server error (${response.status}): ${response.statusText || 'Unknown error'}`
        };
      }

      if (response.ok && data.success) {
        await fetchBlogs();
      } else {
        alert('Failed to delete blog: ' + (data.error || 'Unknown error'));
      }
    } catch (error) {
      console.error('Failed to delete blog:', error);
      alert('Failed to delete blog: Network error or server unavailable');
    }
  };

  const generateSlug = (title: string) => {
    return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  };

  const handleTitleChange = (title: string) => {
    setFormData(prev => ({
      ...prev,
      title,
      slug: generateSlug(title)
    }));
  };

  const formatDate = (date: any) => {
    if (!date) return '';
    const d = date.toDate ? date.toDate() : new Date(date);
    return d.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-2 text-gray-600">Loading blogs...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="text-red-600 mb-4">{error}</div>
          <button
            onClick={() => {
              setError(null);
              fetchBlogs();
            }}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Blog Management</h2>
          <p className="text-gray-600">Create and manage blog posts for SEO</p>
        </div>
        <button
          onClick={handleCreate}
          className="inline-flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Blog Post
        </button>
      </div>

      {/* Create/Edit Form */}
      {(isCreating || editingBlog) && (
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <h3 className="text-lg font-semibold mb-4">
            {isCreating ? 'Create New Blog Post' : 'Edit Blog Post'}
          </h3>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Title *
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => handleTitleChange(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Enter blog title"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Slug
              </label>
              <input
                type="text"
                value={formData.slug}
                onChange={(e) => setFormData(prev => ({ ...prev, slug: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="URL slug (auto-generated)"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Excerpt
              </label>
              <textarea
                value={formData.excerpt}
                onChange={(e) => setFormData(prev => ({ ...prev, excerpt: e.target.value }))}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Brief description for SEO"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Content *
              </label>
              <textarea
                value={formData.content}
                onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
                rows={10}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Write your blog content here..."
              />
            </div>
          </div>

          <div className="flex gap-3 mt-6">
            <button
              onClick={handleSave}
              disabled={!formData.title || !formData.content}
              className="inline-flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
            >
              <Save className="w-4 h-4" />
              Save
            </button>
            <button
              onClick={handleCancel}
              className="inline-flex items-center gap-2 bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors"
            >
              <X className="w-4 h-4" />
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Blog List */}
      <div className="bg-white rounded-lg shadow-sm border">
        <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
          <h3 className="text-lg font-semibold">Blog Posts</h3>
          {hasMore && blogs.length > 0 && (
            <button
              onClick={() => fetchBlogs(true)}
              disabled={loadingMore}
              className="text-sm font-medium text-blue-600 hover:text-blue-800 flex items-center gap-1 disabled:opacity-50"
            >
              {loadingMore ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Loading...
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  Load More
                </>
              )}
            </button>
          )}
        </div>

        <div className="divide-y divide-gray-200">
          {blogs.length === 0 ? (
            <div className="px-6 py-8 text-center text-gray-500">
              <FileText className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <p>No blog posts yet. Create your first blog post!</p>
            </div>
          ) : (
            blogs.map((blog) => (
              <div key={blog.id} className="px-6 py-4 hover:bg-gray-50">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h4 className="font-semibold text-gray-900 mb-1">{blog.title}</h4>
                    <p className="text-sm text-gray-600 mb-2">{blog.excerpt}</p>
                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      <span>Slug: {blog.slug}</span>
                      <span>Created: {formatDate(blog.createdAt)}</span>
                      <span className={`px-2 py-1 rounded-full text-xs ${blog.published ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                        }`}>
                        {blog.published ? 'Published' : 'Draft'}
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-2 ml-4">
                    <button
                      onClick={() => handleEdit(blog)}
                      className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      title="Edit"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(blog.id)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default BlogManagement;
