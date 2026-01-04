import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, Send, CheckCircle } from 'lucide-react';
import SEO from './SEO';

const ContactUsPage: React.FC = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // You can integrate with EmailJS, Firebase Functions, or your backend API here
      // For now, we'll just simulate a successful submission
      await new Promise(resolve => setTimeout(resolve, 1000));
      setSubmitted(true);
      setFormData({
        name: '',
        email: '',
        subject: '',
        message: ''
      });

      // Reset success message after 5 seconds
      setTimeout(() => setSubmitted(false), 5000);
    } catch (error) {
      console.error('Error submitting form:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
      <SEO
        title="Contact Us"
        description="Get in touch with the QP Creator team. Have questions, feature requests, or need support? We'd love to hear from educators!"
      />
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-12 sm:py-16 lg:py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-4">Contact Us</h1>
          <p className="text-lg sm:text-xl text-blue-100">
            Have questions? We'd love to hear from you. Get in touch with our team.
          </p>
        </div>
      </div>

      {/* Contact Info & Form */}
      <div className="max-w-6xl mx-auto px-4 py-12 sm:py-16 lg:py-20">
        <div className="grid md:grid-cols-3 gap-8 mb-12">
          {/* Contact Info Cards */}
          {[
            {
              icon: <Mail className="w-8 h-8" />,
              title: "Email",
              content: "support@qpcreator.com",
              description: "We'll respond within 24 hours"
            },
            {
              icon: <MapPin className="w-8 h-8" />,
              title: "Location",
              content: "India",
              description: "Serving educators worldwide"
            },
            {
              icon: <Phone className="w-8 h-8" />,
              title: "Support",
              content: "Help Center",
              description: "Visit our FAQ and knowledge base"
            }
          ].map((contact, index) => (
            <div key={index} className="bg-white p-6 rounded-lg shadow-md border border-gray-200 text-center">
              <div className="flex justify-center mb-4 text-blue-600">
                {contact.icon}
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">{contact.title}</h3>
              <p className="text-gray-700 font-semibold mb-1">{contact.content}</p>
              <p className="text-sm text-gray-600">{contact.description}</p>
            </div>
          ))}
        </div>

        {/* Contact Form */}
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-lg shadow-lg p-8 border border-gray-200">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Send us a Message</h2>

            {submitted && (
              <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-start gap-3">
                <CheckCircle className="w-6 h-6 text-green-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-green-900">Message Sent Successfully!</p>
                  <p className="text-sm text-green-800">Thank you for contacting us. We'll get back to you soon.</p>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                  placeholder="Your name"
                />
              </div>

              {/* Email */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Email Address</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                  placeholder="your.email@example.com"
                />
              </div>

              {/* Subject */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Subject</label>
                <select
                  name="subject"
                  value={formData.subject}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                >
                  <option value="">Select a subject</option>
                  <option value="general">General Inquiry</option>
                  <option value="feature">Feature Request</option>
                  <option value="bug">Bug Report</option>
                  <option value="feedback">Feedback</option>
                  <option value="support">Support Request</option>
                  <option value="partnership">Partnership</option>
                  <option value="other">Other</option>
                </select>
              </div>

              {/* Message */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Message</label>
                <textarea
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  required
                  rows={6}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition resize-none"
                  placeholder="Tell us more about your inquiry..."
                />
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold py-3 rounded-lg hover:from-blue-700 hover:to-indigo-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                <Send className="w-5 h-5" />
                {loading ? 'Sending...' : 'Send Message'}
              </button>
            </form>

            <p className="text-xs text-gray-600 text-center mt-4">
              We respect your privacy. Your information will not be shared with third parties.
            </p>
          </div>
        </div>

        {/* FAQ Section */}
        <div className="mt-16">
          <h2 className="text-2xl font-bold text-gray-900 mb-8 text-center">Frequently Asked Questions</h2>
          <div className="grid md:grid-cols-2 gap-6">
            {[
              {
                question: "How long does it take to get a response?",
                answer: "We typically respond to inquiries within 24 hours during business days."
              },
              {
                question: "Is QP Creator really free?",
                answer: "Yes, QP Creator is completely free to use. No hidden charges or premium subscriptions required."
              },
              {
                question: "What formats can I download papers in?",
                answer: "You can download question papers in PDF and DOCX formats for maximum flexibility."
              },
              {
                question: "Do you offer technical support?",
                answer: "Yes, our support team is available to help with any technical issues or questions about using the platform."
              },
              {
                question: "Can I request new features?",
                answer: "Absolutely! We love hearing feature requests. Use the 'Feature Request' option when contacting us."
              },
              {
                question: "How often do you update the platform?",
                answer: "We continuously improve QP Creator with new features and enhancements based on user feedback."
              }
            ].map((faq, index) => (
              <div key={index} className="bg-white p-6 rounded-lg shadow-md border border-gray-200">
                <h3 className="font-bold text-gray-900 mb-3">{faq.question}</h3>
                <p className="text-gray-700 text-sm">{faq.answer}</p>
              </div>
            ))}
          </div>
        </div>
        {/* CTA Section */}
        <div className="mt-16 bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-12 px-6 rounded-lg text-center">
          <h2 className="text-2xl sm:text-3xl font-bold mb-4">Ready to Create Amazing Question Papers?</h2>
          <p className="text-lg text-blue-100 mb-6">Start generating professional question papers in minutes - completely free!</p>
          <a
            href="/"
            className="inline-block px-8 py-3 bg-white text-blue-600 font-bold rounded-lg hover:bg-blue-50 transition-colors hover:scale-105 transform duration-200"
          >
            Try QP Creator Now
          </a>
        </div>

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
        </div>      </div>
    </div>
  );
};

export default ContactUsPage;

