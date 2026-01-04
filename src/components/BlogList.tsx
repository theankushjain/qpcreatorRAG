import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, User, ArrowRight } from 'lucide-react';
import AdSidebar from './AdSidebar';
import SEO from './SEO';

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

const BlogList: React.FC = () => {
  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
        const dateStr = lastCreatedAt?.toDate ? lastCreatedAt.toDate().toISOString() :
          (lastCreatedAt._seconds ? new Date(lastCreatedAt._seconds * 1000).toISOString() :
            new Date(lastCreatedAt).toISOString());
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
      } catch (parseError: any) {
        console.error('Failed to parse blogs response:', parseError);
        // If backend is not running, show empty state with message
        if (response.status === 404 || (parseError.message && parseError.message.includes('Unexpected token'))) {
          setError('Backend server not running. Please start the backend server to see blog posts.');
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
      } else {
        setError('Failed to load blogs: ' + (data.error || 'Unknown error'));
      }
    } catch (err) {
      console.error('Failed to fetch blogs:', err);
      setError('Failed to load blogs: Network error. Backend server may not be running.');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const formatDate = (date: any) => {
    if (!date) return '';

    let d: Date;

    // Handle Firestore Timestamp with toDate method
    if (date.toDate && typeof date.toDate === 'function') {
      d = date.toDate();
    }
    // Handle serialized Firestore Timestamp with _seconds property
    else if (date._seconds) {
      d = new Date(date._seconds * 1000);
    }
    // Handle ISO string or timestamp
    else if (typeof date === 'string' || typeof date === 'number') {
      d = new Date(date);
    }
    // Fallback
    else {
      d = new Date(date);
    }

    // Check if date is valid
    if (isNaN(d.getTime())) {
      return '';
    }

    return d.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading blogs...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-600 mb-4">{error}</div>
          <button
            onClick={() => fetchBlogs()}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <SEO
        title="Educational Resources & AI Teaching Tips Blog"
        description="Explore insights, tips, and resources for teachers on using AI-powered question paper generation to save time and improve assessment quality."
      />
      <div className="container mx-auto px-4 py-16">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-black mb-4">
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-purple-600">
              QP Creator Blog
            </span>
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Insights, tips, and resources for teachers using AI-powered question paper generation
          </p>
        </div>

        {/* Back to App Link */}
        <div className="text-center mb-8">
          <Link
            to="/"
            className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white px-6 py-3 rounded-xl font-bold transition-all shadow-lg hover:shadow-xl transform hover:scale-105"
          >
            Try QP Creator
            <ArrowRight className="w-5 h-5" />
          </Link>
        </div>

        {/* Blog Posts */}
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content - Blog Posts */}
          <div className="lg:col-span-2">
            {blogs.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-gray-600 text-lg">No blog posts available yet.</p>
              </div>
            ) : (
              <div className="space-y-8">
                {blogs.map((blog) => (
                  <article
                    key={blog.id}
                    className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden hover:shadow-xl transition-shadow"
                  >
                    <div className="p-8">
                      <div className="flex items-center gap-4 text-sm text-gray-500 mb-4">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          {formatDate(blog.createdAt)}
                        </div>
                        <div className="flex items-center gap-1">
                          <User className="w-4 h-4" />
                          QP Creator Team
                        </div>
                      </div>

                      <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4 hover:text-blue-600 transition-colors">
                        <Link to={`/blog/${blog.slug}`}>
                          {blog.title}
                        </Link>
                      </h2>

                      <p className="text-gray-700 text-lg leading-relaxed mb-6">
                        {blog.excerpt}
                      </p>

                      <Link
                        to={`/blog/${blog.slug}`}
                        className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 font-semibold transition-colors group"
                      >
                        Read More
                        <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                      </Link>
                    </div>
                  </article>
                ))}

                {/* Load More Button */}
                {hasMore && blogs.length > 0 && (
                  <div className="flex justify-center pt-8">
                    <button
                      onClick={() => fetchBlogs(true)}
                      disabled={loadingMore}
                      className="inline-flex items-center gap-2 bg-white border-2 border-blue-600 text-blue-600 px-8 py-3 rounded-xl font-bold hover:bg-blue-50 transition-all shadow-md hover:shadow-lg disabled:opacity-50"
                    >
                      {loadingMore ? (
                        <>
                          <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                          Loading...
                        </>
                      ) : (
                        <>
                          Load More Articles
                          <ArrowRight className="w-5 h-5" />
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Sidebar - Advertisement */}
          <aside className="lg:col-span-1\">
            <AdSidebar sticky={true} />
          </aside>
        </div>

        {/* Footer */}
        <div className="max-w-4xl mx-auto mt-16 pt-8 border-t border-gray-200">
          <div className="flex flex-col items-center space-y-4">
            <div className="flex flex-wrap justify-center gap-6 text-sm text-gray-600">
              <Link to="/privacy-policy" className="hover:text-blue-600 transition-colors hover:underline">
                Privacy Policy
              </Link>
              <Link to="/terms-of-service" className="hover:text-blue-600 transition-colors hover:underline">
                Terms of Service
              </Link>
              <Link to="/cookie-policy" className="hover:text-blue-600 transition-colors hover:underline">
                Cookie Policy
              </Link>
              <Link to="/disclaimer" className="hover:text-blue-600 transition-colors hover:underline">
                Disclaimer
              </Link>
              <Link to="/refund-policy" className="hover:text-blue-600 transition-colors hover:underline">
                Refund Policy
              </Link>
            </div>
            <div className="flex items-center gap-2 text-gray-600 text-sm">
              <span>© 2025 QP Creator. Developed with ❤️ by</span>
              <a
                href="https://theankushjain.blogspot.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:text-blue-700 font-bold transition-colors hover:underline"
              >
                Ankush Jain
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BlogList;
