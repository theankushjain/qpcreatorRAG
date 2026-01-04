import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Home } from 'lucide-react';
import SEO from './SEO';

const CookiePolicyPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <SEO
        title="Cookie Policy"
        description="Learn about how we use cookies on QP Creator to provide a better experience for our users."
      />
      <div className="container mx-auto px-4 py-8">
        {/* Navigation */}
        <div className="max-w-4xl mx-auto mb-8">
          <div className="flex items-center justify-between">
            <Link to="/" className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 font-semibold transition-colors">
              <ArrowLeft className="w-4 h-4" />
              Back to Home
            </Link>
            <Link to="/" className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white px-4 py-2 rounded-lg font-semibold transition-all shadow-md hover:shadow-lg">
              <Home className="w-4 h-4" />
              Try QP Creator
            </Link>
          </div>
        </div>

        {/* Document Content */}
        <div className="max-w-4xl mx-auto">
          <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
            <div className="p-8 md:p-12">
              <h1 className="text-3xl md:text-4xl font-black text-gray-900 mb-8">Cookie Policy</h1>

              <div className="text-gray-700 leading-relaxed space-y-6">
                <div><strong>Last Updated:</strong> December 2024</div>

                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">1. What Are Cookies?</h2>
                  <p>Cookies are small files of information that save on your computer, tablet, or mobile phone when you visit a website. They are widely used to make websites work, or work more efficiently, as well as to provide information to the owners of the site.</p>
                </div>

                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">2. How We Use Cookies</h2>
                  <p className="mb-3">QP Creator uses cookies for various purposes:</p>
                  <ul className="list-disc list-inside space-y-2 ml-4">
                    <li><strong>Essential Cookies:</strong> Required for basic site functionality and security</li>
                    <li><strong>Performance Cookies:</strong> Help us understand how users interact with the site</li>
                    <li><strong>Functional Cookies:</strong> Remember your preferences and settings</li>
                    <li><strong>Marketing Cookies:</strong> Used to track your activity across websites for advertising purposes</li>
                  </ul>
                </div>

                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">3. Types of Cookies</h2>
                  <div className="space-y-3">
                    <div><strong>Session Cookies:</strong> These cookies are temporary and expire when you close your browser.</div>
                    <div><strong>Persistent Cookies:</strong> These cookies remain on your device for a specified period.</div>
                    <div><strong>Third-Party Cookies:</strong> These are set by third-party services we use, such as analytics and advertising partners.</div>
                  </div>
                </div>

                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">4. Your Cookie Choices</h2>
                  <p>Most web browsers allow you to control cookies through their settings. You can delete all cookies that are already on your computer or set most browsers to prevent them from being placed. However, some features of QP Creator may not function properly if cookies are disabled.</p>
                </div>

                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">5. Contact Us</h2>
                  <p>If you have questions about our use of cookies, please contact us at support@qpcreator.com.</p>
                </div>
              </div>

              {/* CTA Section */}
              <div className="mt-12 bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-12 px-6 rounded-lg text-center">
                <h2 className="text-2xl sm:text-3xl font-bold mb-4">Ready to Create Question Papers?</h2>
                <p className="text-lg text-blue-100 mb-6">Experience the power of AI-powered question paper generation today - completely free!</p>
                <Link to="/" className="inline-block px-8 py-3 bg-white text-blue-600 font-bold rounded-lg hover:bg-blue-50 transition-colors hover:scale-105 transform duration-200">Try QP Creator Now</Link>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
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

export default CookiePolicyPage;

