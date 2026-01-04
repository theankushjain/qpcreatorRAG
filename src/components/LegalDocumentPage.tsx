import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Home } from 'lucide-react';

const LegalDocumentPage: React.FC = () => {
  const { document } = useParams<{ document: string }>();
  const [content, setContent] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const documentTitles: { [key: string]: string } = {
    'privacy-policy': 'Privacy Policy',
    'terms-of-service': 'Terms of Service',
    'cookie-policy': 'Cookie Policy',
    'disclaimer': 'Disclaimer',
    'refund-policy': 'Refund Policy'
  };

  useEffect(() => {
    if (document) {
      fetchDocument();
    }
  }, [document]);

  const fetchDocument = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/${document}.md`);
      if (!response.ok) {
        throw new Error('Document not found');
      }
      const text = await response.text();
      setContent(text);
    } catch (err) {
      setError('Failed to load document');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading document...</p>
        </div>
      </div>
    );
  }

  if (error || !content) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-600 mb-4">{error || 'Document not found'}</div>
          <Link
            to="/"
            className="inline-flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            <Home className="w-4 h-4" />
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  const title = documentTitles[document || ''] || 'Legal Document';

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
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

        {/* Document Content */}
        <div className="max-w-4xl mx-auto">
          <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
            <div className="p-8 md:p-12">
              <h1 className="text-3xl md:text-4xl font-black text-gray-900 mb-8">
                {title}
              </h1>

              <div className="prose prose-lg max-w-none">
                {content.split('\n').map((paragraph, index) => (
                  <p key={index} className="text-gray-700 leading-relaxed mb-6 text-lg">
                    {paragraph}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* CTA Section */}
        <div className="max-w-4xl mx-auto my-12 bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-12 px-6 rounded-lg text-center">
          <h2 className="text-2xl sm:text-3xl font-bold mb-4">Ready to Create Question Papers?</h2>
          <p className="text-lg text-blue-100 mb-6">Experience the power of AI-powered question paper generation today - completely free!</p>
          <Link
            to="/"
            className="inline-block px-8 py-3 bg-white text-blue-600 font-bold rounded-lg hover:bg-blue-50 transition-colors hover:scale-105 transform duration-200"
          >
            Try QP Creator Now
          </Link>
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

export default LegalDocumentPage;
