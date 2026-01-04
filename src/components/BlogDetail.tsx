import React, { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Calendar, User, ArrowLeft, ArrowRight, Home } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import DOMPurify from 'dompurify';
import AdLeaderboard from './AdLeaderboard';
import AdInline from './AdInline';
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

const BlogDetail: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [blog, setBlog] = useState<Blog | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (slug) {
      fetchBlog();
    }
  }, [slug]);

  const fetchBlog = async () => {
    try {
      setLoading(true);
      // First get all blogs, then find by slug
      // Try proxy first, then fallback to direct backend URL
      let response;
      try {
        response = await fetch('/api/blogs');
      } catch (proxyError) {
        response = await fetch('http://localhost:8080/api/blogs');
      }

      let data;
      try {
        data = await response.json();
      } catch (parseError: any) {
        console.error('Failed to parse blogs response:', parseError);
        if (response.status === 404 || (parseError.message && parseError.message.includes('Unexpected token'))) {
          setError('Backend server not running. Please start the backend server to view blog posts.');
          return;
        }
        setError('Failed to load blog: Invalid server response');
        return;
      }

      if (response.ok && data.success) {
        const foundBlog = data.blogs.find((b: Blog) => b.slug === slug);
        if (foundBlog) {
          setBlog(foundBlog);
        } else {
          setError('Blog not found');
        }
      } else {
        setError('Failed to load blog: ' + (data.error || 'Unknown error'));
      }
    } catch (err) {
      console.error('Failed to fetch blog:', err);
      setError('Failed to load blog: Network error. Backend server may not be running.');
    } finally {
      setLoading(false);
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

  // SEO Meta Tags are now handled by the <SEO /> component in the render block

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading blog post...</p>
        </div>
      </div>
    );
  }

  if (error || !blog) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-600 mb-4">{error || 'Blog not found'}</div>
          <Link
            to="/blog"
            className="inline-flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Blog
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <SEO
        title={blog.title}
        description={blog.excerpt}
      />
      <div className="container mx-auto px-4 py-8">
        {/* Navigation */}
        <div className="max-w-4xl mx-auto mb-8">
          <div className="flex items-center justify-between">
            <Link
              to="/blog"
              className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 font-semibold transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Blog
            </Link>
            <Link
              to="/"
              className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white px-4 py-2 rounded-lg font-semibold transition-all shadow-md hover:shadow-lg"
            >
              <Home className="w-4 h-4" />
              Try QP Creator
            </Link>
          </div>
        </div>

        {/* Blog Content */}
        <article className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
              <div className="p-8 md:p-12">
                {/* Meta Information */}
                <div className="flex items-center gap-4 text-sm text-gray-500 mb-6">
                  <div className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    {formatDate(blog.createdAt)}
                  </div>
                  <div className="flex items-center gap-1">
                    <User className="w-4 h-4" />
                    QP Creator Team
                  </div>
                </div>

                {/* Title */}
                <h1 className="text-3xl md:text-4xl lg:text-5xl font-black text-gray-900 mb-8 leading-tight">
                  {blog.title}
                </h1>

                {/* Advertisement - After Title */}
                <AdLeaderboard className="my-6" />

                {/* Excerpt */}
                <div className="text-xl text-gray-700 font-medium mb-8 italic border-l-4 border-blue-500 pl-6">
                  {blog.excerpt}
                </div>

                {/* Content */}
                <div className="prose prose-lg max-w-none markdown-content">
                  <ReactMarkdown
                    components={{
                      h1: ({ node, ...props }) => (
                        <h1 className="text-4xl font-bold text-gray-900 mt-12 mb-6 first:mt-0" {...props} />
                      ),
                      h2: ({ node, ...props }) => (
                        <h2 className="text-3xl font-bold text-gray-900 mt-10 mb-4" {...props} />
                      ),
                      h3: ({ node, ...props }) => (
                        <h3 className="text-2xl font-bold text-gray-900 mt-8 mb-3" {...props} />
                      ),
                      h4: ({ node, ...props }) => (
                        <h4 className="text-xl font-bold text-gray-900 mt-6 mb-2" {...props} />
                      ),
                      p: ({ node, ...props }) => (
                        <p className="text-gray-700 leading-relaxed mb-6 text-lg" {...props} />
                      ),
                      ul: ({ node, ...props }) => (
                        <ul className="list-disc list-inside text-gray-700 mb-6 text-lg space-y-2" {...props} />
                      ),
                      ol: ({ node, ...props }) => (
                        <ol className="list-decimal list-inside text-gray-700 mb-6 text-lg space-y-2" {...props} />
                      ),
                      li: ({ node, ...props }) => (
                        <li className="text-gray-700 mb-2" {...props} />
                      ),
                      strong: ({ node, ...props }) => (
                        <strong className="font-bold text-gray-900" {...props} />
                      ),
                      em: ({ node, ...props }) => (
                        <em className="italic text-gray-800" {...props} />
                      ),
                      code: ({ node, inline, ...props }: any) =>
                        inline ? (
                          <code className="bg-gray-100 text-red-600 px-2 py-1 rounded font-mono text-sm" {...props} />
                        ) : (
                          <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto mb-6">
                            <code className="font-mono text-sm" {...props} />
                          </pre>
                        ),
                      blockquote: ({ node, ...props }) => (
                        <blockquote className="border-l-4 border-blue-500 pl-6 py-2 my-6 text-gray-700 italic bg-gray-50 rounded-r-lg p-4" {...props} />
                      ),
                      table: ({ node, ...props }) => (
                        <div className="overflow-x-auto mb-6">
                          <table className="w-full border-collapse border border-gray-300" {...props} />
                        </div>
                      ),
                      th: ({ node, ...props }) => (
                        <th className="border border-gray-300 bg-gray-100 px-4 py-2 text-left font-bold text-gray-900" {...props} />
                      ),
                      td: ({ node, ...props }) => (
                        <td className="border border-gray-300 px-4 py-2 text-gray-700" {...props} />
                      ),
                      a: ({ node, ...props }) => (
                        <a className="text-blue-600 hover:text-blue-800 hover:underline transition-colors" target="_blank" rel="noopener noreferrer" {...props} />
                      ),
                    }}
                  >
                    {blog.content}
                  </ReactMarkdown>
                </div>

                {/* Call to Action */}
                <div className="mt-12 pt-8 border-t border-gray-200">
                  <div className="text-center">
                    <h3 className="text-2xl font-bold text-gray-900 mb-4">
                      Ready to Create Amazing Question Papers?
                    </h3>
                    <p className="text-gray-600 mb-6">
                      Join thousands of teachers using AI-powered question paper generation.
                    </p>
                    <Link
                      to="/"
                      className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white px-8 py-4 rounded-xl font-bold transition-all shadow-lg hover:shadow-xl transform hover:scale-105"
                    >
                      Start Creating Now
                      <ArrowRight className="w-5 h-5" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar - Advertisement */}
          <aside className="lg:col-span-1">
            <AdSidebar sticky={true} />
          </aside>
        </article>

        {/* Advertisement - Before Footer */}
        <div className="max-w-6xl mx-auto my-8">
          <AdLeaderboard className="my-6" />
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

export default BlogDetail;
