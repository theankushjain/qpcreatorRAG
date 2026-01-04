import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Eye, EyeOff, Mail, Lock, User, Chrome, Zap, Download, FileText, Clock, CheckCircle, Sparkles, X, Star, Quote } from 'lucide-react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../config/firebase';
import LegalDocumentModal from './LegalDocumentModal';
import LatestUpdates from './LatestUpdates';

interface AuthFormProps {
  onSuccess?: () => void;
}

interface TestimonialData {
  id: string;
  userName: string;
  rating: number;
  comment: string;
  subject?: string;
  className?: string;
}

// Handpicked best testimonials from real users
const FEATURED_TESTIMONIALS: TestimonialData[] = [
  {
    id: '1',
    userName: 'Anu Bala',
    rating: 5,
    comment: 'Excellent work you have done....it has been darm difficult to prepare questions papers along with practice papers. I am a mother of small baby and having four classes including two board classes...and Being a Economics teacher it creates a huge burden and stress also....with the help of your creative work qpcreator.com everything seems so easy .I personally thank you sir and your team for your great efforts,I always be grateful to you and one who make me join this group ...it\'s great 👍',
    subject: 'Economics',
    className: '12'
  },
  {
    id: '2',
    userName: 'Sree Pendyala',
    rating: 5,
    comment: `Hi dear Ankush Jain .... Greetings of the day. This is Venkatesh Working as a teacher in Mathematics from Aditya Birla Public School. I am using this QP creator web application. It was and very useful for me as a teacher and for my students for practicing. Kindly continue this work so that teachers like me can do better by saving time and work with the children of very remote area. They are very poor and can't buy the materials. This high-quality material will surely be helpful for the students.`,
    subject: 'Mathematics',
    className: '10'
  },
  {
    id: '3',
    userName: 'Kamal Krishna',
    rating: 5,
    comment: 'Great work! The questions generated through the tool are fully in accordance with the syllabus and are easy to generate and use. Kudos!',
    subject: 'History',
    className: '11'
  },
  {
    id: '4',
    userName: 'Santosh Kumar Pathak',
    rating: 5,
    comment: 'Very Simplified and accurate',
    subject: 'Biology',
    className: '12'
  },
  {
    id: '5',
    userName: 'Zenubia Siddiqui',
    rating: 5,
    comment: 'Generated the QP in few minutes',
    subject: 'Home Science',
    className: '12'
  },
  {
    id: '6',
    userName: 'Ashok Dawar',
    rating: 5,
    comment: 'Excellent work time saving also.',
    subject: 'History',
    className: '11'
  }
];

const AuthForm: React.FC<AuthFormProps> = ({ onSuccess }) => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [overallRating, setOverallRating] = useState(0);
  const [totalFeedbacks, setTotalFeedbacks] = useState(0);
  const [loadingStats, setLoadingStats] = useState(true);
  const [legalModal, setLegalModal] = useState<{
    isOpen: boolean;
    title: string;
    content: string;
  }>({
    isOpen: false,
    title: '',
    content: ''
  });

  const { signUp, signIn, signInWithGoogle } = useAuth();

  // Use handpicked featured testimonials
  const testimonials = FEATURED_TESTIMONIALS;

  // Fetch overall rating and total feedbacks from Firebase
  useEffect(() => {
    const fetchOverallStats = async () => {
      try {
        const feedbacksRef = collection(db, 'feedbacks');
        const snapshot = await getDocs(feedbacksRef);

        let totalRating = 0;
        let count = 0;

        snapshot.forEach((doc) => {
          const data = doc.data();
          if (data.rating && typeof data.rating === 'number') {
            totalRating += data.rating;
            count++;
          }
        });

        setTotalFeedbacks(count);
        setOverallRating(count > 0 ? totalRating / count : 0);
      } catch (error) {
        console.error('Error fetching feedback stats:', error);
        // Fallback values
        setOverallRating(5.0);
        setTotalFeedbacks(6);
      } finally {
        setLoadingStats(false);
      }
    };

    fetchOverallStats();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !password) {
      setError('Please fill in all fields');
      return;
    }

    if (isSignUp && !displayName) {
      setError('Please enter your name');
      return;
    }

    try {
      setError('');
      setLoading(true);

      if (isSignUp) {
        await signUp(email, password, displayName);
      } else {
        await signIn(email, password);
      }

      onSuccess?.();
    } catch (error: any) {
      setError(error.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      setError('');
      setLoading(true);
      await signInWithGoogle();
      onSuccess?.();
    } catch (error: any) {
      // Don't show error if user just closed the popup/cancelled
      if (error.code === 'auth/popup-closed-by-user' ||
        error.code === 'auth/cancelled-popup-request') {

        // Just reset loading state, don't show error
      } else if (error.code === 'auth/popup-blocked') {
        setError('Pop-up was blocked by your browser. Please allow pop-ups for this site.');
      } else if (error.code === 'auth/unauthorized-domain') {
        setError('This domain is not authorized for Google sign-in. Please contact support.');
      } else if (error.code === 'auth/operation-not-allowed') {
        setError('Google sign-in is not enabled. Please contact support.');
      } else {
        // Show a user-friendly generic error
        setError('Unable to sign in with Google. Please try again or use email/password.');

      }
    } finally {
      setLoading(false);
    }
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
      // Fallback: could show an error message
    }
  };

  const handleCloseLegalModal = () => {
    setLegalModal({
      isOpen: false,
      title: '',
      content: ''
    });
  };

  const features = [
    {
      icon: <Clock className="w-12 h-12 text-blue-600" />,
      title: "Lightning Fast Generation",
      description: "Generate complete question papers in under 2 minutes with AI-powered intelligence",
      highlight: "< 2 Minutes"
    },
    {
      icon: <Download className="w-12 h-12 text-green-600" />,
      title: "Multiple Download Formats",
      description: "Download in print-ready PDF or editable DOCX format for maximum flexibility",
      highlight: "PDF & DOCX"
    },
    {
      icon: <FileText className="w-12 h-12 text-purple-600" />,
      title: "Professional Formatting",
      description: "Get perfectly formatted papers with proper sections, marks allocation, and answer keys",
      highlight: "Print Ready"
    },
    {
      icon: <Sparkles className="w-12 h-12 text-yellow-600" />,
      title: "AI-Powered Quality",
      description: "Smart question generation with difficulty levels, topic coverage, and competency-based questions",
      highlight: "AI Powered"
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-blue-50 to-indigo-100 relative overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-20 right-20 w-96 h-96 bg-blue-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob"></div>
        <div className="absolute top-40 left-20 w-96 h-96 bg-purple-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000"></div>
        <div className="absolute bottom-20 left-1/2 w-96 h-96 bg-pink-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-4000"></div>
      </div>

      {/* Hero Section */}
      <div className="relative container mx-auto px-4 py-8 lg:py-16">
        {/* Header */}
        <div className="flex justify-between items-center mb-12 lg:mb-20 animate-fadeIn">
          <div className="flex items-center space-x-3">
            <div className="bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-600 p-3 rounded-2xl shadow-xl">
              <FileText className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-2xl lg:text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600">
              Question Paper Creator
            </h1>
          </div>
          <button
            onClick={() => setShowAuthModal(true)}
            className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white px-8 py-3 rounded-xl font-bold hover:shadow-xl transition-all shadow-lg transform hover:scale-105"
          >
            Get Started
          </button>
        </div>

        {/* Hero Content */}
        <div className="grid lg:grid-cols-2 gap-12 items-center mb-20 animate-slideUp">
          <div className="space-y-6">
            <div className="inline-block bg-gradient-to-r from-blue-100 to-indigo-100 text-blue-800 px-5 py-2.5 rounded-full text-sm font-bold mb-4 border-2 border-blue-300 shadow-sm">
              🚀 AI-Powered Question Papers
            </div>
            <h2 className="text-5xl lg:text-7xl font-black text-gray-900 leading-tight">
              Create Professional
              <span className="block bg-clip-text text-transparent bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 drop-shadow-sm">
                Question Papers
              </span>
              <span className="block text-gray-900">in Minutes</span>
            </h2>
            <p className="text-xl text-gray-800 leading-relaxed font-medium">
              Generate high-quality, curriculum-aligned question papers with AI assistance.
              <span className="text-blue-700 font-semibold"> Save hours of work</span> and focus on what matters most - teaching.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 pt-4">
              <button
                onClick={() => setShowAuthModal(true)}
                className="group bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white px-10 py-5 rounded-xl font-bold hover:shadow-xl transition-all shadow-lg transform hover:scale-105 flex items-center justify-center space-x-2"
              >
                <Zap className="w-5 h-5 group-hover:rotate-12 transition-transform" />
                <span>Start Creating Free</span>
              </button>
              <button
                onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}
                className="bg-white text-gray-900 px-10 py-5 rounded-xl font-bold hover:bg-gray-50 transition-all border-2 border-gray-300 hover:border-blue-400 shadow-md"
              >
                Learn More
              </button>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-3 gap-6 pt-8">
              <div className="text-center">
                <div className="text-4xl lg:text-5xl font-black bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-cyan-600 mb-1">2min</div>
                <div className="text-sm text-gray-700 mt-1 font-semibold">Generation Time</div>
              </div>
              <div className="text-center">
                <div className="text-4xl lg:text-5xl font-black bg-clip-text text-transparent bg-gradient-to-r from-emerald-600 to-green-600 mb-1">2</div>
                <div className="text-sm text-gray-700 mt-1 font-semibold">File Formats</div>
              </div>
              <div className="text-center">
                <div className="text-4xl lg:text-5xl font-black bg-clip-text text-transparent bg-gradient-to-r from-purple-600 to-pink-600 mb-1">100%</div>
                <div className="text-sm text-gray-700 mt-1 font-semibold">Print Ready</div>
              </div>
            </div>

            {/* Trusted By Section */}
            <div className="pt-8 border-t border-gray-300">
              <p className="text-sm text-gray-700 font-bold mb-3 uppercase tracking-wider">TRUSTED BY</p>
              <p className="text-xl font-bold text-gray-900 mb-4">
                <span className="text-blue-700">100s of teachers</span> all over India
              </p>
              <a
                href="https://chat.whatsapp.com/FmkAqZltkYtDNjIiyOGMYL?mode=hqrc"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center space-x-2 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white px-6 py-3 rounded-xl font-bold transition-all shadow-lg hover:shadow-xl transform hover:scale-105"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
                </svg>
                <span>Join WhatsApp Community</span>
              </a>
            </div>
          </div>

          {/* Hero Image/Illustration */}
          <div className="relative animate-slideUp animation-delay-200">
            <div className="relative bg-white/90 backdrop-blur-xl rounded-3xl p-8 shadow-2xl border-2 border-gray-200 transform hover:scale-105 transition-all duration-300">
              <div className="bg-gradient-to-br from-gray-50 to-blue-50 rounded-2xl p-8 shadow-lg border border-gray-200">
                <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-300">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-md">
                      <FileText className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-blue-800">Mathematics Test</div>
                      <div className="text-xs text-gray-700 font-semibold">Class 10 - CBSE</div>
                    </div>
                  </div>
                  <CheckCircle className="w-6 h-6 text-green-600" />
                </div>
                <div className="space-y-4 mb-6">
                  <div className="bg-white rounded-lg p-4 border-2 border-blue-200 shadow-sm">
                    <div className="flex items-start gap-3">
                      <div className="bg-gradient-to-br from-blue-100 to-blue-200 text-blue-800 px-2 py-1 rounded text-xs font-bold border-2 border-blue-300">Q1</div>
                      <div className="flex-1">
                        <div className="h-2 bg-gradient-to-r from-gray-300 to-gray-200 rounded-full w-full mb-2"></div>
                        <div className="h-2 bg-gradient-to-r from-gray-300 to-gray-200 rounded-full w-4/5"></div>
                      </div>
                      <div className="text-xs text-emerald-700 font-bold bg-emerald-100 px-2 py-1 rounded-full border border-emerald-300">5m</div>
                    </div>
                  </div>
                  <div className="bg-white rounded-lg p-4 border-2 border-purple-200 shadow-sm">
                    <div className="flex items-start gap-3">
                      <div className="bg-gradient-to-br from-purple-100 to-purple-200 text-purple-800 px-2 py-1 rounded text-xs font-bold border-2 border-purple-300">Q2</div>
                      <div className="flex-1">
                        <div className="h-2 bg-gradient-to-r from-gray-300 to-gray-200 rounded-full w-full mb-2"></div>
                        <div className="h-2 bg-gradient-to-r from-gray-300 to-gray-200 rounded-full w-3/5"></div>
                      </div>
                      <div className="text-xs text-emerald-700 font-bold bg-emerald-100 px-2 py-1 rounded-full border border-emerald-300">3m</div>
                    </div>
                  </div>
                  <div className="bg-white rounded-lg p-4 border-2 border-indigo-200 shadow-sm">
                    <div className="flex items-start gap-3">
                      <div className="bg-gradient-to-br from-indigo-100 to-indigo-200 text-indigo-800 px-2 py-1 rounded text-xs font-bold border-2 border-indigo-300">Q3</div>
                      <div className="flex-1">
                        <div className="h-2 bg-gradient-to-r from-gray-300 to-gray-200 rounded-full w-full mb-2"></div>
                        <div className="h-2 bg-gradient-to-r from-gray-300 to-gray-200 rounded-full w-5/6"></div>
                      </div>
                      <div className="text-xs text-emerald-700 font-bold bg-emerald-100 px-2 py-1 rounded-full border border-emerald-300">2m</div>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-4 border-t border-gray-300">
                  <div className="flex space-x-2">
                    <div className="bg-gradient-to-br from-red-100 to-red-200 text-red-800 px-3 py-1.5 rounded-lg text-xs font-bold border-2 border-red-300 flex items-center gap-1 shadow-sm">
                      <Download className="w-3 h-3" />
                      PDF
                    </div>
                    <div className="bg-gradient-to-br from-blue-100 to-blue-200 text-blue-800 px-3 py-1.5 rounded-lg text-xs font-bold border-2 border-blue-300 flex items-center gap-1 shadow-sm">
                      <Download className="w-3 h-3" />
                      DOCX
                    </div>
                  </div>
                  <div className="text-xs text-gray-700 font-semibold">
                    Total: <span className="text-blue-700 font-bold text-sm">50 marks</span>
                  </div>
                </div>
              </div>
              {/* Floating Elements */}
              <div className="absolute -top-4 -right-4 bg-gradient-to-r from-yellow-400 to-orange-400 text-white px-4 py-2 rounded-full text-sm font-bold shadow-lg animate-bounce">
                &lt; 2 min!
              </div>
            </div>
          </div>
        </div>

        {/* Core Promise Section */}
        <div className="mb-20 animate-slideUp animation-delay-400">
          <div className="relative bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 rounded-3xl p-8 lg:p-12 text-center text-white shadow-xl overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-white/10 via-transparent to-transparent"></div>
            <div className="relative max-w-4xl mx-auto">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-white/20 backdrop-blur-sm rounded-full mb-6 shadow-lg">
                <CheckCircle className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-2xl lg:text-3xl font-bold mb-4">
                The Core Promise
              </h3>
              <p className="text-xl lg:text-2xl text-white leading-relaxed mb-2">
                While a few minor tweaks may be needed, you'll save{' '}
                <span className="font-bold text-yellow-300 text-3xl drop-shadow-lg">90% of the effort</span>.
              </p>
              <p className="text-lg lg:text-xl text-white font-semibold">
                You get to start <span className="underline decoration-yellow-300 decoration-2 underline-offset-4">refining, not drafting</span>!
              </p>
            </div>
          </div>
        </div>

        {/* Features Section */}
        {/* Features Section */}
        <div id="features" className="py-16 animate-slideUp animation-delay-600">
          <div className="text-center mb-12">
            <h3 className="text-3xl lg:text-4xl font-black text-gray-900 mb-4">
              Why Choose Question Paper Creator?
            </h3>
            <p className="text-xl text-gray-800 max-w-2xl mx-auto font-medium">
              Powerful features designed to make question paper creation <span className="text-blue-700 font-bold">effortless and efficient</span>
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <div
                key={index}
                className="group relative bg-white/90 backdrop-blur-xl rounded-3xl p-6 shadow-lg border-2 border-gray-200 hover:border-blue-400 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-blue-50/80 to-transparent rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                <div className="relative">
                  <div className="mb-4 transform group-hover:scale-110 group-hover:rotate-6 transition-all duration-500">{feature.icon}</div>
                  <div className="inline-block bg-gradient-to-r from-blue-100 to-indigo-100 text-blue-800 px-3 py-1 rounded-full text-xs font-bold mb-3 border-2 border-blue-300">
                    {feature.highlight}
                  </div>
                  <h4 className="text-xl font-bold text-gray-900 mb-3 group-hover:text-blue-700 transition-colors">{feature.title}</h4>
                  <p className="text-gray-700 leading-relaxed font-medium">{feature.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Testimonials Section */}
        <div className="py-16 animate-slideUp animation-delay-700">
          <div className="text-center mb-12">
            <h3 className="text-3xl lg:text-4xl font-black text-gray-900 mb-4">
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-purple-600">
                Loved by Teachers
              </span>
            </h3>
            <p className="text-xl text-gray-800 mb-6 font-medium">
              See what educators are saying about our platform
            </p>

            {/* Overall Rating Display */}
            {!loadingStats && totalFeedbacks > 0 && (
              <div className="inline-flex flex-col items-center bg-white/80 backdrop-blur-sm px-8 py-6 rounded-2xl shadow-lg border-2 border-gray-200">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-5xl font-black bg-clip-text text-transparent bg-gradient-to-r from-yellow-500 to-orange-500">
                    {overallRating.toFixed(1)}
                  </span>
                  <div className="flex items-center">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-8 h-8 ${star <= Math.round(overallRating)
                          ? 'fill-yellow-400 text-yellow-400'
                          : 'text-gray-300'
                          }`}
                      />
                    ))}
                  </div>
                </div>
                <p className="text-sm font-bold text-gray-700">
                  Based on {totalFeedbacks} {totalFeedbacks === 1 ? 'feedback' : 'feedbacks'}
                </p>
              </div>
            )}
            {loadingStats && (
              <div className="inline-flex flex-col items-center bg-white/80 backdrop-blur-sm px-8 py-6 rounded-2xl shadow-lg border-2 border-gray-200 animate-pulse">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-16 h-12 bg-gray-200 rounded"></div>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <div key={star} className="w-8 h-8 bg-gray-200 rounded"></div>
                    ))}
                  </div>
                </div>
                <div className="h-4 w-32 bg-gray-200 rounded"></div>
              </div>
            )}
          </div>

          {/* Testimonials Grid */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            {testimonials.map((testimonial, index) => (
              <div
                key={testimonial.id}
                className="group relative bg-white/90 backdrop-blur-sm p-6 rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 border-2 border-gray-200 hover:border-blue-400 hover:-translate-y-1"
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
                <p className="text-gray-700 leading-relaxed mb-4 relative z-10 font-medium text-sm">
                  "{testimonial.comment}"
                </p>

                {/* User Info */}
                <div className="pt-4 border-t border-gray-200">
                  <p className="font-bold text-gray-900 mb-1">
                    {testimonial.userName || 'Anonymous Teacher'}
                  </p>
                  {(testimonial.subject || testimonial.className) && (
                    <div className="flex items-center gap-2 flex-wrap mt-2">
                      {testimonial.subject && (
                        <span className="inline-flex items-center gap-1 bg-blue-50 px-2 py-1 rounded-md border border-blue-200 text-xs font-medium">
                          <FileText className="w-3 h-3" />
                          {testimonial.subject}
                        </span>
                      )}
                      {testimonial.className && (
                        <span className="inline-flex items-center gap-1 bg-purple-50 px-2 py-1 rounded-md border border-purple-200 text-xs font-medium">
                          <CheckCircle className="w-3 h-3" />
                          Class {testimonial.className}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Latest Updates Section */}
        <LatestUpdates />

        {/* CTA Section */}
        <div className="mt-20 relative bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 rounded-3xl p-8 lg:p-12 text-center text-white shadow-xl overflow-hidden animate-slideUp animation-delay-800">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-white/10 via-transparent to-transparent"></div>
          <div className="relative">
            <h3 className="text-3xl lg:text-4xl font-bold mb-4">Ready to Transform Your Workflow?</h3>
            <p className="text-xl text-white mb-8 max-w-2xl mx-auto">
              Join educators worldwide who are saving time and creating better question papers with AI
            </p>
            <button
              onClick={() => setShowAuthModal(true)}
              className="group bg-white text-blue-600 px-8 py-4 rounded-xl font-bold text-lg hover:bg-blue-50 transition-all shadow-lg hover:shadow-xl transform hover:scale-105 inline-flex items-center space-x-2"
            >
              <Zap className="w-6 h-6 group-hover:rotate-12 transition-transform" />
              <span>Get Started Now - It's Free!</span>
            </button>
          </div>
        </div>
      </div>

      {/* Auth Modal */}
      {showAuthModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center rounded-t-2xl">
              <h2 className="text-2xl font-bold text-gray-900">
                {isSignUp ? 'Create Account' : 'Welcome Back'}
              </h2>
              <button
                onClick={() => {
                  setShowAuthModal(false);
                  setError('');
                }}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6">
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                {isSignUp && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                      <input
                        type="text"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                        placeholder="Enter your full name"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                      placeholder="Enter your email"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-10 pr-12 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                      placeholder="Enter your password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-3 rounded-lg font-medium hover:from-blue-700 hover:to-indigo-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
                >
                  {loading ? 'Please wait...' : (isSignUp ? 'Create Account' : 'Sign In')}
                </button>
              </form>

              <div className="mt-6">
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gray-300" />
                  </div>
                  <div className="relative flex justify-center text-sm">
                    <span className="px-2 bg-white text-gray-500">Or continue with</span>
                  </div>
                </div>

                <button
                  onClick={handleGoogleSignIn}
                  disabled={loading}
                  className="w-full mt-4 bg-white border-2 border-gray-300 text-gray-700 py-3 rounded-lg font-medium hover:bg-gray-50 hover:border-gray-400 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                >
                  <Chrome className="w-5 h-5 mr-2" />
                  {loading ? 'Please wait...' : 'Continue with Google'}
                </button>
              </div>

              <div className="mt-6 text-center">
                <button
                  onClick={() => {
                    setIsSignUp(!isSignUp);
                    setError('');
                  }}
                  className="text-blue-600 hover:text-blue-700 font-medium transition-colors"
                >
                  {isSignUp
                    ? 'Already have an account? Sign in'
                    : "Don't have an account? Sign up"
                  }
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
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
            <span>Developed with</span>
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

export default AuthForm;

