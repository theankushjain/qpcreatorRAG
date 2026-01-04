import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Home } from 'lucide-react';
import SEO from './SEO';

const PrivacyPolicyPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <SEO
        title="Privacy Policy"
        description="Read our privacy policy to understand how QP Creator handles your data and protects your privacy while using our AI question paper generator."
      />
      <div className="container mx-auto px-4 py-8">
        {/* Navigation */}
        <div className="max-w-4xl mx-auto mb-8">
          <div className="flex items-center justify-between">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 font-semibold transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Home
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
              <h1 className="text-3xl md:text-4xl font-black text-gray-900 mb-8">Privacy Policy</h1>

              <div className="text-gray-700 leading-relaxed space-y-6">
                <div>
                  <strong>Last Updated:</strong> December 2024
                </div>

                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">1. Introduction</h2>
                  <p>
                    QP Creator ("we," "us," "our," or "Company") is committed to protecting your privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you visit our website and use our services.
                  </p>
                </div>

                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">2. Information We Collect</h2>
                  <div className="space-y-3">
                    <div>
                      <strong>Personal Information:</strong> When you create an account, we collect your name, email address, and other information you voluntarily provide.
                    </div>
                    <div>
                      <strong>Usage Data:</strong> We automatically collect information about your interactions with our service, including IP address, browser type, pages visited, and time spent.
                    </div>
                    <div>
                      <strong>Cookies:</strong> We use cookies and similar technologies to enhance your experience and understand how you use our service.
                    </div>
                  </div>
                </div>

                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">3. How We Use Your Information</h2>
                  <p className="mb-3">We use the information we collect to:</p>
                  <ul className="list-disc list-inside space-y-2 ml-4">
                    <li>Provide, maintain, and improve our services</li>
                    <li>Send transactional and promotional emails</li>
                    <li>Respond to your inquiries and provide customer support</li>
                    <li>Analyze usage patterns to enhance user experience</li>
                    <li>Comply with legal obligations</li>
                  </ul>
                </div>

                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">4. Information Sharing</h2>
                  <p>
                    We do not sell, trade, or rent your personal information to third parties. We may share information with service providers who assist us in operating our website and conducting our business, subject to confidentiality agreements.
                  </p>
                </div>

                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">5. Data Security</h2>
                  <p>
                    We implement appropriate technical and organizational measures to protect your personal information against unauthorized access, alteration, disclosure, or destruction.
                  </p>
                </div>

                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">6. Your Rights</h2>
                  <p className="mb-3">Depending on your location, you may have the right to:</p>
                  <ul className="list-disc list-inside space-y-2 ml-4">
                    <li>Access your personal information</li>
                    <li>Correct inaccurate data</li>
                    <li>Request deletion of your data</li>
                    <li>Opt-out of marketing communications</li>
                  </ul>
                </div>

                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">7. Contact Us</h2>
                  <p>
                    If you have questions about this Privacy Policy or our privacy practices, please contact us at support@qpcreator.com.
                  </p>
                </div>
              </div>

              {/* CTA Section */}
              <div className="mt-12 bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-12 px-6 rounded-lg text-center">
                <h2 className="text-2xl sm:text-3xl font-bold mb-4">Ready to Create Question Papers?</h2>
                <p className="text-lg text-blue-100 mb-6">Experience the power of AI-powered question paper generation today - completely free!</p>
                <Link
                  to="/"
                  className="inline-block px-8 py-3 bg-white text-blue-600 font-bold rounded-lg hover:bg-blue-50 transition-colors hover:scale-105 transform duration-200"
                >
                  Try QP Creator Now
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Complete Footer */}
        <div className="max-w-4xl mx-auto mt-16 pt-8 border-t border-gray-200">
          <div className="flex flex-col items-center space-y-4">
            <div className="flex flex-wrap justify-center gap-6 text-sm text-gray-600">
              <Link to="/privacy-policy" className="hover:text-blue-600 transition-colors hover:underline">Privacy Policy</Link>
              <Link to="/about" className="hover:text-blue-600 transition-colors hover:underline">About Us</Link>
              <Link to="/terms-of-service" className="hover:text-blue-600 transition-colors hover:underline">Terms of Service</Link>
              <Link to="/contact" className="hover:text-blue-600 transition-colors hover:underline">Contact Us</Link>
              <Link to="/cookie-policy" className="hover:text-blue-600 transition-colors hover:underline">Cookie Policy</Link>
              <Link to="/disclaimer" className="hover:text-blue-600 transition-colors hover:underline">Disclaimer</Link>
              <Link to="/refund-policy" className="hover:text-blue-600 transition-colors hover:underline">Refund Policy</Link>
            </div>
            <div className="flex items-center gap-2 text-gray-600 text-sm">
              <span>© 2025 QP Creator. Developed with</span>
              <span className="text-red-500 text-xl animate-pulse">❤️</span>
              <span>by</span>
              <a href="https://theankushjain.blogspot.com/" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-700 font-bold transition-colors hover:underline">Ankush Jain</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicyPage;

