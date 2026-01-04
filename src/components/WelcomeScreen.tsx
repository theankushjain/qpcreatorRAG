import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Sparkles, Clock, Download, Zap, Users, CheckCircle, ArrowRight, Star, Quote } from 'lucide-react';
import ApiKeyStatusChecker from './ApiKeyStatusChecker';
import LegalDocumentModal from './LegalDocumentModal';
import AdLeaderboard from './AdLeaderboard';
import { analytics } from '../utils/analytics';
import { collection, getDocs, query, where, orderBy, limit } from 'firebase/firestore';
import { db } from '../config/firebase';

interface WelcomeScreenProps {
  onStart: () => void;
}

interface TestimonialData {
  id: string;
  userName: string;
  rating: number;
  comment: string;
  subject?: string;
  className?: string;
  timestamp: any;
}

const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onStart }) => {
  const [testimonials, setTestimonials] = useState<TestimonialData[]>([]);
  const [averageRating, setAverageRating] = useState<number>(0);
  const [totalReviews, setTotalReviews] = useState<number>(0);
  const [loadingTestimonials, setLoadingTestimonials] = useState(true);
  const [legalModal, setLegalModal] = useState<{
    isOpen: boolean;
    title: string;
    content: string;
  }>({
    isOpen: false,
    title: '',
    content: ''
  });

  useEffect(() => {
    const fetchTestimonials = async () => {
      try {
        // Fetch all feedbacks first
        const allFeedbacksQuery = query(
          collection(db, 'feedbacks'),
          orderBy('timestamp', 'desc')
        );

        const snapshot = await getDocs(allFeedbacksQuery);
        const allFeedbacks = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as TestimonialData[];

        // Keywords that indicate feature requests or complaints (to exclude)
        const negativeKeywords = [
          'should add', 'please add', 'need', 'missing', 'doesn\'t work',
          'not working', 'bug', 'issue', 'problem', 'error', 'fix',
          'improve', 'wish', 'hope', 'feature request', 'suggestion',
          'would be better if', 'could be', 'bad', 'poor', 'terrible',
          'disappointed', 'frustrating', 'annoying', 'slow', 'difficult'
        ];

        // Keywords that indicate positive sentiment (to prioritize)
        const positiveKeywords = [
          'great', 'excellent', 'amazing', 'wonderful', 'fantastic',
          'love', 'perfect', 'best', 'helpful', 'easy', 'simple',
          'satisfied', 'happy', 'impressed', 'recommend', 'brilliant',
          'awesome', 'outstanding', 'superb', 'incredible', 'valuable',
          'useful', 'efficient', 'quick', 'fast', 'good', 'nice',
          'thank', 'appreciate', 'grateful', 'saves time', 'time saver'
        ];

        // Filter for 5-star feedbacks with substantial positive comments
        const positiveFeedbacks = allFeedbacks
          .filter(fb => {
            // Must be exactly 5 stars
            if (fb.rating !== 5) return false;

            // Must have a comment
            if (!fb.comment || fb.comment.trim() === '') return false;

            const commentLower = fb.comment.toLowerCase();

            // Exclude if contains negative keywords
            const hasNegative = negativeKeywords.some(keyword =>
              commentLower.includes(keyword.toLowerCase())
            );
            if (hasNegative) return false;

            // Must have at least one positive keyword
            const hasPositive = positiveKeywords.some(keyword =>
              commentLower.includes(keyword.toLowerCase())
            );

            // Comment should be substantial (at least 50 characters)
            const isSubstantial = fb.comment.length >= 50;

            return hasPositive && isSubstantial;
          })
          // Sort by comment length (longer = more detailed = better testimonial)
          .sort((a, b) => b.comment.length - a.comment.length)
          .slice(0, 6);

        setTestimonials(positiveFeedbacks);

        // Calculate average rating from all feedbacks
        if (allFeedbacks.length > 0) {
          const sum = allFeedbacks.reduce((acc, fb) => acc + (fb.rating || 0), 0);
          setAverageRating(Math.round((sum / allFeedbacks.length) * 10) / 10);
          setTotalReviews(allFeedbacks.length);
        }
      } catch (error) {
        console.error('Error fetching testimonials:', error);
      } finally {
        setLoadingTestimonials(false);
      }
    };

    fetchTestimonials();
  }, []);

  const handleStart = () => {
    analytics.trackAppStart();
    onStart();
  };

  const handleOpenLegalDocument = async (documentName: string, title: string) => {
    try {
      const response = await fetch(`/${documentName}.md`);
      const content = await response.text();
      setLegalModal({
        isOpen: true,
        title,
        content
      });
    } catch (error) {
      console.error('Failed to load document:', error);
    }
  };

  const handleCloseLegalModal = () => {
    setLegalModal({
      isOpen: false,
      title: '',
      content: ''
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-blue-50 to-indigo-100 relative overflow-hidden" data-version="2024-light">
      {/* Decorative elements */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-20 right-20 w-72 h-72 bg-blue-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob"></div>
        <div className="absolute top-40 left-20 w-72 h-72 bg-purple-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000"></div>
        <div className="absolute bottom-20 left-1/2 w-72 h-72 bg-pink-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-4000"></div>
      </div>

      <div className="relative min-h-screen flex items-center justify-center p-4 py-16">
        <div className="max-w-7xl mx-auto w-full">
          {/* Hero Section */}
          <div className="text-center mb-16 animate-fadeIn">
            {/* Icon with shadow */}
            <div className="inline-flex items-center justify-center w-24 h-24 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-2xl shadow-xl mb-8 transform hover:scale-110 hover:rotate-3 transition-all duration-300">
              <FileText className="w-12 h-12 text-white" strokeWidth={2.5} />
            </div>

            {/* Main heading */}
            <h1 className="text-5xl md:text-7xl font-black mb-6 leading-tight">
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 animate-slideDown">
                Question Paper
              </span>
              <br />
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-purple-600 via-pink-600 to-blue-600 animate-slideDown animation-delay-200">
                Generator
              </span>
            </h1>

            {/* Subtitle */}
            <p className="text-xl md:text-2xl text-gray-700 mb-4 max-w-3xl mx-auto font-semibold animate-slideUp">
              Create professional, AI-powered question papers in minutes
            </p>

            <p className="text-base md:text-lg text-gray-600 mb-10 max-w-2xl mx-auto leading-relaxed animate-slideUp animation-delay-200">
              Perfect for teachers, educators, and academic institutions. Generate high-quality questions with answer keys instantly.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-8 animate-slideUp animation-delay-400">
              <button
                onClick={handleStart}
                className="group relative px-10 py-5 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl font-bold text-lg text-white shadow-lg hover:shadow-xl hover:shadow-blue-500/50 transform hover:scale-105 transition-all duration-300"
              >
                <span className="flex items-center gap-3">
                  <Sparkles className="w-5 h-5 group-hover:rotate-12 transition-transform duration-300" />
                  Create Question Paper Now
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform duration-300" />
                </span>
              </button>
            </div>

            {/* Advertisement - After CTA */}
            <AdLeaderboard className="my-8" />

            {/* Trust badges */}
            <div className="flex flex-wrap items-center justify-center gap-6 text-sm text-gray-600 animate-slideUp animation-delay-600">
              <span className="flex items-center gap-2 bg-white/60 backdrop-blur-sm px-4 py-2 rounded-full shadow-sm">
                <CheckCircle className="w-4 h-4 text-green-600" />
                100% Free Forever
              </span>
              <span className="flex items-center gap-2 bg-white/60 backdrop-blur-sm px-4 py-2 rounded-full shadow-sm">
                <CheckCircle className="w-4 h-4 text-green-600" />
                No Registration Required
              </span>
              <span className="flex items-center gap-2 bg-white/60 backdrop-blur-sm px-4 py-2 rounded-full shadow-sm">
                <CheckCircle className="w-4 h-4 text-green-600" />
                Professional Results
              </span>
            </div>
          </div>

          {/* Features Grid */}
          <div className="grid md:grid-cols-3 gap-8 mb-16 max-w-6xl mx-auto animate-slideUp animation-delay-800">
            {/* Feature 1 */}
            <div className="group bg-white/80 backdrop-blur-sm p-8 rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 border border-gray-100 hover:border-blue-200 hover:-translate-y-1">
              <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center mb-6 shadow-md group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                <Sparkles className="w-7 h-7 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-3 group-hover:text-blue-600 transition-colors">
                AI-Powered Generation
              </h3>
              <p className="text-gray-600 leading-relaxed">
                Leverage cutting-edge AI technology to create high-quality, contextually accurate questions tailored to your exact requirements.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="group bg-white/80 backdrop-blur-sm p-8 rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 border border-gray-100 hover:border-emerald-200 hover:-translate-y-1">
              <div className="w-14 h-14 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl flex items-center justify-center mb-6 shadow-md group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                <Clock className="w-7 h-7 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-3 group-hover:text-emerald-600 transition-colors">
                Lightning Fast
              </h3>
              <p className="text-gray-600 leading-relaxed">
                Generate complete question papers in minutes, not hours. Save valuable time and focus on what matters most - teaching.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="group bg-white/80 backdrop-blur-sm p-8 rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 border border-gray-100 hover:border-purple-200 hover:-translate-y-1">
              <div className="w-14 h-14 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center mb-6 shadow-md group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
                <Download className="w-7 h-7 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-3 group-hover:text-purple-600 transition-colors">
                Professional Export
              </h3>
              <p className="text-gray-600 leading-relaxed">
                Download beautifully formatted PDFs and DOCX files with separate answer keys, ready for printing or digital distribution.
              </p>
            </div>
          </div>

          {/* Stats Section */}
          <div className="max-w-5xl mx-auto mb-16 animate-slideUp animation-delay-1000">
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-10 shadow-xl border border-gray-100">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                <div className="text-center">
                  <div className="text-4xl md:text-5xl font-black bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-cyan-600 mb-2">
                    100%
                  </div>
                  <div className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Free Forever</div>
                </div>
                <div className="text-center">
                  <div className="text-4xl md:text-5xl font-black bg-clip-text text-transparent bg-gradient-to-r from-emerald-600 to-green-600 mb-2">
                    5+
                  </div>
                  <div className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Question Types</div>
                </div>
                <div className="text-center">
                  <div className="text-4xl md:text-5xl font-black bg-clip-text text-transparent bg-gradient-to-r from-purple-600 to-pink-600 mb-2">
                    8
                  </div>
                  <div className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Unlimited Papers</div>
                </div>
                <div className="text-center">
                  <div className="text-4xl md:text-5xl font-black bg-clip-text text-transparent bg-gradient-to-r from-orange-600 to-red-600 mb-2">
                    24/7
                  </div>
                  <div className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Always Available</div>
                </div>
              </div>
            </div>
          </div>

          {/* Community Section */}
          <div className="max-w-4xl mx-auto mb-12 animate-slideUp animation-delay-1200">
            <div className="bg-gradient-to-r from-green-50 to-emerald-50 backdrop-blur-sm rounded-2xl p-8 shadow-lg border border-green-100 hover:shadow-xl transition-all duration-300">
              <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center shadow-md">
                    <Users className="w-7 h-7 text-white" />
                  </div>
                  <div className="text-left">
                    <div className="text-xl font-bold text-gray-900 mb-1">Join Our Teachers Community</div>
                    <div className="text-sm text-gray-600">Connect with educators worldwide</div>
                  </div>
                </div>
                <a
                  href="https://chat.whatsapp.com/FmkAqZltkYtDNjIiyOGMYL?mode=hqrc"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => analytics.trackCommunityJoin()}
                  className="group inline-flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white font-bold rounded-xl transition-all duration-300 shadow-md hover:shadow-lg hover:scale-105"
                >
                  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893A11.821 11.821 0 0020.885 3.488" />
                  </svg>
                  <span>Join WhatsApp Group</span>
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </a>
              </div>
            </div>
          </div>

          {/* Testimonials Section */}
          <div className="max-w-7xl mx-auto mb-16 animate-slideUp animation-delay-1200">
            {/* Section Header with Overall Rating */}
            <div className="text-center mb-12">
              <h2 className="text-4xl md:text-5xl font-black mb-4">
                <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-purple-600">
                  Loved by Teachers
                </span>
              </h2>
              <p className="text-xl text-gray-600 mb-6">
                See what educators are saying about our platform
              </p>

              {/* Overall Rating Display */}
              {loadingTestimonials ? (
                <div className="inline-flex flex-col items-center bg-white/80 backdrop-blur-sm px-8 py-6 rounded-2xl shadow-lg border border-gray-100">
                  <div className="animate-pulse">
                    <div className="h-12 w-32 bg-gray-200 rounded mb-2"></div>
                    <div className="h-4 w-40 bg-gray-200 rounded"></div>
                  </div>
                </div>
              ) : totalReviews > 0 ? (
                <div className="inline-flex flex-col items-center bg-white/80 backdrop-blur-sm px-8 py-6 rounded-2xl shadow-lg border border-gray-100">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-5xl font-black bg-clip-text text-transparent bg-gradient-to-r from-yellow-500 to-orange-500">
                      {averageRating}
                    </span>
                    <div className="flex items-center">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`w-8 h-8 ${star <= Math.round(averageRating)
                            ? 'fill-yellow-400 text-yellow-400'
                            : 'text-gray-300'
                            }`}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="text-sm font-semibold text-gray-600">
                    Based on {totalReviews} {totalReviews === 1 ? 'review' : 'reviews'}
                  </p>
                </div>
              ) : null}
            </div>

            {/* Testimonials Grid */}
            {loadingTestimonials ? (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="bg-white/80 backdrop-blur-sm p-6 rounded-2xl shadow-lg border border-gray-100 animate-pulse">
                    <div className="flex items-center gap-1 mb-4">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <div key={star} className="w-5 h-5 bg-gray-200 rounded"></div>
                      ))}
                    </div>
                    <div className="space-y-2 mb-4">
                      <div className="h-4 bg-gray-200 rounded"></div>
                      <div className="h-4 bg-gray-200 rounded"></div>
                      <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                    </div>
                    <div className="pt-4 border-t border-gray-200">
                      <div className="h-4 bg-gray-200 rounded w-1/2 mb-2"></div>
                      <div className="h-3 bg-gray-200 rounded w-1/3"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : testimonials.length > 0 ? (
              <>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {testimonials.map((testimonial, index) => (
                    <div
                      key={testimonial.id}
                      className="group relative bg-white/80 backdrop-blur-sm p-6 rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 border border-gray-100 hover:border-blue-200 hover:-translate-y-1"
                      style={{ animationDelay: `${index * 100}ms` }}
                    >
                      {/* Quote Icon */}
                      <div className="absolute top-4 right-4 opacity-10 group-hover:opacity-20 transition-opacity">
                        <Quote className="w-12 h-12 text-blue-600" />
                      </div>

                      {/* Star Rating */}
                      <div className="flex items-center gap-1 mb-4">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`w-5 h-5 ${star <= testimonial.rating
                              ? 'fill-yellow-400 text-yellow-400'
                              : 'text-gray-300'
                              }`}
                          />
                        ))}
                      </div>

                      {/* Comment */}
                      <p className="text-gray-700 leading-relaxed mb-4 relative z-10 line-clamp-4">
                        "{testimonial.comment}"
                      </p>

                      {/* User Info */}
                      <div className="pt-4 border-t border-gray-200">
                        <p className="font-bold text-gray-900 mb-1">
                          {testimonial.userName || 'Anonymous Teacher'}
                        </p>
                        {(testimonial.subject || testimonial.className) && (
                          <p className="text-sm text-gray-600 flex items-center gap-2 flex-wrap">
                            {testimonial.subject && (
                              <span className="inline-flex items-center gap-1 bg-blue-50 px-2 py-1 rounded-md">
                                <FileText className="w-3 h-3" />
                                {testimonial.subject}
                              </span>
                            )}
                            {testimonial.className && (
                              <span className="inline-flex items-center gap-1 bg-purple-50 px-2 py-1 rounded-md">
                                <CheckCircle className="w-3 h-3" />
                                Class {testimonial.className}
                              </span>
                            )}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Call to Action after testimonials */}
                <div className="text-center mt-12">
                  <p className="text-lg text-gray-600 mb-6">
                    Join thousands of satisfied teachers creating quality question papers
                  </p>
                  <button
                    onClick={handleStart}
                    className="group inline-flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold rounded-xl transition-all duration-300 shadow-lg hover:shadow-xl hover:scale-105"
                  >
                    <Sparkles className="w-5 h-5 group-hover:rotate-12 transition-transform" />
                    Start Creating Now
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              </>
            ) : (
              <div className="text-center py-8">
                <p className="text-gray-500 mb-6">Be the first to share your experience!</p>
                <button
                  onClick={handleStart}
                  className="group inline-flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold rounded-xl transition-all duration-300 shadow-lg hover:shadow-xl hover:scale-105"
                >
                  <Sparkles className="w-5 h-5 group-hover:rotate-12 transition-transform" />
                  Try It Now
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="max-w-4xl mx-auto mt-16 pt-8 border-t border-gray-200 animate-slideUp animation-delay-1400">
            {/* Advertisement - Footer */}
            <AdLeaderboard className="mb-8" />

            <div className="flex flex-col items-center space-y-4">
              {/* Primary Navigation Links */}
              <div className="flex flex-wrap justify-center gap-6 text-sm font-medium text-gray-700 mb-2">
                <Link to="/blog" className="hover:text-blue-600 transition-colors hover:underline">
                  Blog
                </Link>
                <Link to="/about" className="hover:text-blue-600 transition-colors hover:underline">
                  About Us
                </Link>
                <Link to="/contact" className="hover:text-blue-600 transition-colors hover:underline">
                  Contact
                </Link>
                <Link to="/question-paper-ai" className="hover:text-blue-600 transition-colors hover:underline">
                  Question Paper AI
                </Link>
                <Link to="/question-paper-free" className="hover:text-blue-600 transition-colors hover:underline">
                  Free Generator
                </Link>
              </div>

              {/* Legal Links */}
              <div className="flex flex-wrap justify-center gap-6 text-xs text-gray-500">
                <button
                  onClick={() => handleOpenLegalDocument('privacy-policy', 'Privacy Policy')}
                  className="hover:text-blue-600 transition-colors hover:underline"
                >
                  Privacy Policy
                </button>
                <button
                  onClick={() => handleOpenLegalDocument('terms-of-service', 'Terms of Service')}
                  className="hover:text-blue-600 transition-colors hover:underline"
                >
                  Terms of Service
                </button>
                <button
                  onClick={() => handleOpenLegalDocument('cookie-policy', 'Cookie Policy')}
                  className="hover:text-blue-600 transition-colors hover:underline"
                >
                  Cookie Policy
                </button>
                <button
                  onClick={() => handleOpenLegalDocument('disclaimer', 'Disclaimer')}
                  className="hover:text-blue-600 transition-colors hover:underline"
                >
                  Disclaimer
                </button>
                <button
                  onClick={() => handleOpenLegalDocument('refund-policy', 'Refund Policy')}
                  className="hover:text-blue-600 transition-colors hover:underline"
                >
                  Refund Policy
                </button>
              </div>
              <div className="flex items-center gap-2 text-gray-600">
                <span>Developed with</span>
                <span className="text-red-500 text-xl animate-pulse">??</span>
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

      {/* Subtle API Status Checker */}
      <ApiKeyStatusChecker />

      {/* Legal Document Modal */}
      <LegalDocumentModal
        isOpen={legalModal.isOpen}
        onClose={handleCloseLegalModal}
        title={legalModal.title}
        content={legalModal.content}
      />
    </div>
  );
};

export default WelcomeScreen;

