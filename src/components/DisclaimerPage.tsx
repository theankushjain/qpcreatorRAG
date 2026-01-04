import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Home } from 'lucide-react';
import SEO from './SEO';

const DisclaimerPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <SEO
        title="Disclaimer"
        description="Read the disclaimer for QP Creator. Understand the limitations of our AI-generated content and your responsibilities as a user."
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
              <h1 className="text-3xl md:text-4xl font-black text-gray-900 mb-8">Disclaimer</h1>

              <div className="text-gray-700 leading-relaxed space-y-6">
                <div><strong>Last Updated:</strong> December 2024</div>

                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">1. General Disclaimer</h2>
                  <p>The information provided on QP Creator is for general informational purposes only. We make no warranties about the accuracy, reliability, completeness, or timeliness of the information. Your use of the website and reliance on any information contained on it is solely at your own risk.</p>
                </div>

                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">2. Content Disclaimer</h2>
                  <p>QP Creator provides tools to generate question papers based on user inputs. We do not guarantee the accuracy, quality, or appropriateness of the generated content. Users are responsible for reviewing and validating all generated materials before use.</p>
                </div>

                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">3. No Professional Advice</h2>
                  <p>Nothing on this website constitutes professional advice in any field. If you need professional assistance, please consult with a qualified professional in the relevant field.</p>
                </div>

                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">4. Limitation of Liability</h2>
                  <p>QP Creator shall not be liable for any indirect, incidental, special, consequential, or punitive damages, including loss of profits, data, or use, arising from your access to or use of the website.</p>
                </div>

                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">5. Third-Party Content</h2>
                  <p>QP Creator may contain links to third-party websites. We are not responsible for the content, accuracy, or practices of external sites. Your access to and use of third-party websites are at your own risk.</p>
                </div>

                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">6. User Responsibility</h2>
                  <p>You are responsible for your use of QP Creator and any content you generate. You agree not to use this service for any illegal or unauthorized purposes, and to comply with all applicable laws and regulations.</p>
                </div>

                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">7. Changes to Content</h2>
                  <p>QP Creator reserves the right to modify, suspend, or discontinue the service at any time without notice or liability.</p>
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

export default DisclaimerPage;

