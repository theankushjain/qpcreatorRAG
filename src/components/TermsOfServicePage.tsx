import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Home } from 'lucide-react';
import SEO from './SEO';

const TermsOfServicePage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <SEO
        title="Terms of Service"
        description="Review the terms of service for using QP Creator. Understand your rights and responsibilities when using our AI question paper generator."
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
              <h1 className="text-3xl md:text-4xl font-black text-gray-900 mb-8">Terms of Service</h1>

              <div className="text-gray-700 leading-relaxed space-y-6">
                <div><strong>Last Updated:</strong> December 2024</div>

                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">1. Acceptance of Terms</h2>
                  <p>By accessing and using QP Creator, you accept and agree to be bound by the terms and provision of this agreement. If you do not agree to abide by the above, please do not use this service.</p>
                </div>

                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">2. Use License</h2>
                  <p className="mb-3">Permission is granted to temporarily download one copy of the materials (information or software) on QP Creator for personal, non-commercial transitory viewing only. This is the grant of a license, not a transfer of title, and under this license you may not:</p>
                  <ul className="list-disc list-inside space-y-2 ml-4">
                    <li>Modify or copy the materials</li>
                    <li>Use the materials for any commercial purpose or for any public display</li>
                    <li>Attempt to decompile or reverse engineer any software contained on the website</li>
                    <li>Remove any copyright or other proprietary notations from the materials</li>
                    <li>Transfer the materials to another person or "mirror" the materials on any other server</li>
                  </ul>
                </div>

                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">3. Disclaimer</h2>
                  <p>The materials on QP Creator are provided on an 'as is' basis. QP Creator makes no warranties, expressed or implied, and hereby disclaims and negates all other warranties including, without limitation, implied warranties or conditions of merchantability, fitness for a particular purpose, or non-infringement of intellectual property or other violation of rights.</p>
                </div>

                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">4. Limitations</h2>
                  <p>In no event shall QP Creator or its suppliers be liable for any damages (including, without limitation, damages for loss of data or profit, or due to business interruption) arising out of the use or inability to use the materials on QP Creator, even if QP Creator or an authorized representative has been notified orally or in writing of the possibility of such damage.</p>
                </div>

                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">5. Accuracy of Materials</h2>
                  <p>The materials appearing on QP Creator could include technical, typographical, or photographic errors. QP Creator does not warrant that any of the materials on its website are accurate, complete, or current. QP Creator may make changes to the materials contained on its website at any time without notice.</p>
                </div>

                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">6. Links</h2>
                  <p>QP Creator has not reviewed all of the sites linked to its website and is not responsible for the contents of any such linked site. The inclusion of any link does not imply endorsement by QP Creator of the site. Use of any such linked website is at the user's own risk.</p>
                </div>

                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">7. Modifications</h2>
                  <p>QP Creator may revise these terms of service for its website at any time without notice. By using this website, you are agreeing to be bound by the then current version of these terms of service.</p>
                </div>

                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">8. Governing Law</h2>
                  <p>These terms and conditions are governed by and construed in accordance with the laws of India, and you irrevocably submit to the exclusive jurisdiction of the courts in that location.</p>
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

export default TermsOfServicePage;

