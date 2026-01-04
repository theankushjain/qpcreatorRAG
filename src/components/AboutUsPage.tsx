import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, Users, Zap, Globe, Trophy, Target } from 'lucide-react';
import SEO from './SEO';

const AboutUsPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
      <SEO
        title="About Us"
        description="Learn about QP Creator, the leading AI-powered question paper generator designed to save teachers time and effort."
      />
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-12 sm:py-16 lg:py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-4">About QP Creator</h1>
          <p className="text-lg sm:text-xl text-blue-100">
            Transforming Education Through AI-Powered Question Paper Generation
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 py-12 sm:py-16 lg:py-20">
        {/* Mission Section */}
        <section className="mb-12 sm:mb-16">
          <div className="flex items-start gap-4 mb-6">
            <Target className="w-8 h-8 text-blue-600 flex-shrink-0 mt-1" />
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-4">Our Mission</h2>
              <p className="text-gray-700 leading-relaxed mb-4">
                QP Creator was founded with a simple yet powerful mission: to empower educators worldwide by providing them with intelligent, AI-driven tools to create quality question papers effortlessly. We believe that teachers deserve more time to focus on what they do best—inspiring and educating students—rather than spending hours on administrative tasks.
              </p>
              <p className="text-gray-700 leading-relaxed">
                Our platform combines cutting-edge artificial intelligence with educational expertise to generate custom, curriculum-aligned question papers in minutes, not hours.
              </p>
            </div>
          </div>
        </section>

        {/* Vision Section */}
        <section className="mb-12 sm:mb-16">
          <div className="flex items-start gap-4 mb-6">
            <Globe className="w-8 h-8 text-purple-600 flex-shrink-0 mt-1" />
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-4">Our Vision</h2>
              <p className="text-gray-700 leading-relaxed mb-4">
                We envision a world where technology enhances education, not replaces it. A world where teachers can leverage AI to automate repetitive tasks while maintaining the human touch in education.
              </p>
              <p className="text-gray-700 leading-relaxed">
                By 2030, we aim to be the most trusted question paper generation platform for educators across India and globally, supporting millions of teachers in creating better assessment materials.
              </p>
            </div>
          </div>
        </section>

        {/* Values Section */}
        <section className="mb-12 sm:mb-16">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-8">Our Core Values</h2>
          <div className="grid md:grid-cols-2 gap-6">
            {[
              {
                icon: <Heart className="w-6 h-6" />,
                title: "Student-Centric",
                description: "We create tools that ultimately benefit students by helping teachers create better assessments."
              },
              {
                icon: <Users className="w-6 h-6" />,
                title: "Teacher Empowerment",
                description: "Giving educators the time and tools they need to focus on what matters most."
              },
              {
                icon: <Zap className="w-6 h-6" />,
                title: "Innovation",
                description: "Constantly improving our AI models and features to serve educators better."
              },
              {
                icon: <Trophy className="w-6 h-6" />,
                title: "Quality First",
                description: "Maintaining the highest standards of generated question papers and user experience."
              }
            ].map((value, index) => (
              <div key={index} className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
                <div className="flex items-center gap-3 mb-3">
                  <div className="text-blue-600">{value.icon}</div>
                  <h3 className="text-lg font-bold text-gray-900">{value.title}</h3>
                </div>
                <p className="text-gray-700">{value.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Features/Achievements */}
        <section className="mb-12 sm:mb-16">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-8">Why Teachers Choose QP Creator</h2>
          <div className="grid md:grid-cols-2 gap-6">
            {[
              "Free to use - no hidden charges",
              "AI-powered generation - save hours every week",
              "Multiple format support - PDF and DOCX export",
              "Curriculum aligned - CBSE, ICSE, State boards",
              "Customizable - difficulty levels, question types",
              "Fast processing - papers in under 2 minutes",
              "Auto answer keys - saves preparation time",
              "Mobile friendly - access anywhere, anytime"
            ].map((feature, index) => (
              <div key={index} className="flex items-start gap-3">
                <div className="flex-shrink-0">
                  <div className="flex items-center justify-center h-6 w-6 rounded-md bg-blue-600 text-white">
                    ✓
                  </div>
                </div>
                <p className="text-gray-700">{feature}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Team Section */}
        <section className="mb-12 sm:mb-16">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-8">Our Team</h2>
          <div className="bg-white p-6 sm:p-8 rounded-lg shadow-md border border-gray-200">
            <p className="text-gray-700 leading-relaxed mb-4">
              QP Creator is built by a dedicated team of software engineers, AI/ML specialists, and educators who are passionate about transforming education. Our diverse team brings together technical expertise and deep understanding of educational needs.
            </p>
            <p className="text-gray-700 leading-relaxed">
              We work continuously to understand the challenges teachers face and translate that into better features and improvements for our platform. Your feedback drives our innovation.
            </p>
          </div>
        </section>

        {/* Contact CTA */}
        <section className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-12 px-6 rounded-lg text-center mb-12">
          <h2 className="text-2xl sm:text-3xl font-bold mb-4">Ready to Transform Your Teaching?</h2>
          <p className="text-lg text-blue-100 mb-6">Join thousands of educators using AI-powered question paper generation</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="/contact"
              className="inline-block px-8 py-3 bg-blue-500 text-white font-bold rounded-lg hover:bg-blue-400 transition-colors"
            >
              Contact Us
            </a>
            <a
              href="/"
              className="inline-block px-8 py-3 bg-white text-blue-600 font-bold rounded-lg hover:bg-blue-50 transition-colors"
            >
              Try QP Creator Now
            </a>
          </div>
        </section>

        {/* Complete Footer */}
        <div className="max-w-4xl mx-auto mt-16 pt-8 border-t border-gray-200">
          <div className="flex flex-col items-center space-y-4">
            <div className="flex flex-wrap justify-center gap-6 text-sm text-gray-600">
              <Link
                to="/privacy-policy"
                className="hover:text-blue-600 transition-colors hover:underline"
              >
                Privacy Policy
              </Link>
              <Link
                to="/about"
                className="hover:text-blue-600 transition-colors hover:underline"
              >
                About Us
              </Link>
              <Link
                to="/terms-of-service"
                className="hover:text-blue-600 transition-colors hover:underline"
              >
                Terms of Service
              </Link>
              <Link
                to="/contact"
                className="hover:text-blue-600 transition-colors hover:underline"
              >
                Contact Us
              </Link>
              <Link
                to="/cookie-policy"
                className="hover:text-blue-600 transition-colors hover:underline"
              >
                Cookie Policy
              </Link>
              <Link
                to="/disclaimer"
                className="hover:text-blue-600 transition-colors hover:underline"
              >
                Disclaimer
              </Link>
              <Link
                to="/refund-policy"
                className="hover:text-blue-600 transition-colors hover:underline"
              >
                Refund Policy
              </Link>
            </div>
            <div className="flex items-center gap-2 text-gray-600 text-sm">
              <span>© 2025 QP Creator. Developed with</span>
              <span className="text-red-500 text-xl animate-pulse">❤️</span>
              <span>by</span>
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

export default AboutUsPage;

