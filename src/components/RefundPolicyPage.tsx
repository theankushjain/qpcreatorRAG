import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Home } from 'lucide-react';
import SEO from './SEO';

const RefundPolicyPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <SEO
        title="Refund Policy"
        description="Learn about the refund policy for QP Creator. Understand the terms under which refunds are provided for our services."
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
              <h1 className="text-3xl md:text-4xl font-black text-gray-900 mb-8">Refund Policy</h1>

              <div className="text-gray-700 leading-relaxed space-y-6">
                <div><strong>Last Updated:</strong> December 2024</div>

                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">1. Free Service</h2>
                  <p>QP Creator is currently offered as a free service. No payment is required to use the basic features of our platform. This refund policy applies to any paid features or premium services that may be offered in the future.</p>
                </div>

                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">2. Premium Features</h2>
                  <p>If QP Creator introduces premium features or paid services, users may be eligible for a refund within a specific period from the date of purchase, provided that:</p>
                  <ul className="list-disc list-inside space-y-2 ml-4 mt-3">
                    <li>The refund request is made within 30 days of purchase</li>
                    <li>The service was not properly delivered due to our fault</li>
                    <li>The user demonstrates a technical issue preventing service use</li>
                  </ul>
                </div>

                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">3. Refund Request Process</h2>
                  <p>To request a refund, users must contact our support team at support@qpcreator.com with:</p>
                  <ul className="list-disc list-inside space-y-2 ml-4 mt-3">
                    <li>Your account email address</li>
                    <li>Transaction ID or receipt number</li>
                    <li>Detailed description of the issue</li>
                    <li>Any supporting documentation</li>
                  </ul>
                </div>

                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">4. Non-Refundable Items</h2>
                  <p>The following are generally non-refundable:</p>
                  <ul className="list-disc list-inside space-y-2 ml-4 mt-3">
                    <li>Requests made after the 30-day refund period</li>
                    <li>Refunds requested due to user error or misunderstanding</li>
                    <li>Refunds for services explicitly marked as non-refundable</li>
                    <li>Refunds related to third-party services or integrations</li>
                  </ul>
                </div>

                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">5. Processing Time</h2>
                  <p>Once a refund request is approved, we will process the refund within 7-10 business days. The refund will be credited to your original payment method.</p>
                </div>

                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">6. Contact Us</h2>
                  <p>For refund inquiries or to initiate a refund request, please contact us at support@qpcreator.com.</p>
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

export default RefundPolicyPage;

