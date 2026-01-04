import React, { useState, lazy, Suspense, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import AuthForm from './components/AuthForm';
import SEO from './components/SEO';
import WelcomeScreen from './components/WelcomeScreen';
import BlogList from './components/BlogList';
import BlogDetail from './components/BlogDetail';
import AboutUsPage from './components/AboutUsPage';
import ContactUsPage from './components/ContactUsPage';
import PrivacyPolicyPage from './components/PrivacyPolicyPage';
import TermsOfServicePage from './components/TermsOfServicePage';
import CookiePolicyPage from './components/CookiePolicyPage';
import DisclaimerPage from './components/DisclaimerPage';
import RefundPolicyPage from './components/RefundPolicyPage';
import { PaperConfig } from './types';
import LandingPage from './components/LandingPage';
import { landingPageData } from './data/landingPages';

// Lazy load heavy components to reduce initial bundle size
const UserDashboard = lazy(() => import('./components/UserDashboard'));
const AdminDashboard = lazy(() => import('./components/AdminDashboard'));
const FormWizard = lazy(() => import('./components/FormWizard'));
const PreviewScreen = lazy(() => import('./components/PreviewScreen'));
const MaintenancePage = lazy(() => import('./components/MaintenancePage'));
const ProgrammaticLandingPage = lazy(() => import('./components/ProgrammaticLandingPage'));

// Loading fallback component
const LoadingFallback: React.FC = () => (
  <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
    <div className="text-center">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
      <p className="text-gray-600">Loading...</p>
    </div>
  </div>
);

// Scroll to top component - triggers on every route change
const ScrollToTop: React.FC = () => {
  const location = useLocation();

  useEffect(() => {
    // Scroll to top when route changes
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return null;
};

const AppContent: React.FC = () => {
  const { currentUser, userProfile, loading } = useAuth();
  const [currentScreen, setCurrentScreen] = useState<'welcome' | 'form' | 'preview'>('welcome');
  const [paperConfig, setPaperConfig] = useState<PaperConfig | null>(null);

  // Public Landing Pages (SEO optimized)
  const location = useLocation();
  const isLandingPage = [
    '/question-paper-ai',
    '/question-paper-online',
    '/question-paper-ai-pdf',
    '/question-paper-free'
  ].includes(location.pathname);


  // Handle SEO Landing Pages
  if (isLandingPage && !currentUser) {
    const data = landingPageData[location.pathname as keyof typeof landingPageData];
    if (data) {
      return <LandingPage data={data} />;
    }
  }

  // Show authentication form immediately if user is not logged in
  if (!currentUser) {
    return (
      <>
        <SEO />
        <AuthForm />
      </>
    );
  }

  // Show loading spinner only AFTER we know user is logged in
  // (while we fetch their profile/role)
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  // Show admin dashboard if user is admin
  if (userProfile?.role === 'admin') {
    return (
      <Suspense fallback={<LoadingFallback />}>
        <AdminDashboard />
      </Suspense>
    );
  }

  // Show user dashboard if user is logged in (default to user role if profile not loaded yet)
  if (currentUser) {
    return (
      <Suspense fallback={<LoadingFallback />}>
        <UserDashboard />
      </Suspense>
    );
  }

  // Fallback to original app flow (this shouldn't normally be reached)
  const handleStart = () => {
    setCurrentScreen('form');
  };

  const handleFormComplete = (config: PaperConfig) => {
    setPaperConfig(config);
    setCurrentScreen('preview');
  };

  const handleBack = () => {
    if (currentScreen === 'preview') {
      setCurrentScreen('form');
    } else if (currentScreen === 'form') {
      setCurrentScreen('welcome');
    }
  };

  const handleStartOver = () => {
    setPaperConfig(null);
    setCurrentScreen('welcome');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {currentScreen === 'welcome' && (
        <div>
          <WelcomeScreen onStart={handleStart} />
        </div>
      )}
      {currentScreen === 'form' && (
        <Suspense fallback={<LoadingFallback />}>
          <FormWizard onComplete={handleFormComplete} onBack={handleBack} />
        </Suspense>
      )}
      {currentScreen === 'preview' && paperConfig && (
        <Suspense fallback={<LoadingFallback />}>
          <PreviewScreen
            config={paperConfig}
            onBack={handleBack}
            onStartOver={handleStartOver}
          />
        </Suspense>
      )}
    </div>
  );
};

function App() {
  return (
    <Router>
      <AuthProvider>
        <ScrollToTop />
        <Routes>
          {/* Public blog routes */}
          <Route path="/blog" element={<BlogList />} />
          <Route path="/blog/:slug" element={<BlogDetail />} />

          {/* About and Contact routes */}
          <Route path="/about" element={<AboutUsPage />} />
          <Route path="/contact" element={<ContactUsPage />} />

          {/* Additional Landing Page routes mapping to WelcomeScreen with specific SEO */}
          <Route
            path="/features"
            element={
              <>
                <SEO title="Key Features" description="Explore the powerful features of our AI question paper generator: multiple formats, automatic keys, and custom difficulty levels." />
                <WelcomeScreen onStart={() => window.location.href = '/'} />
              </>
            }
          />
          <Route
            path="/pricing"
            element={
              <>
                <SEO title="Pricing Plans" description="Check out our flexible pricing options. Start for free and upgrade as you grow your assessment generation needs." />
                <WelcomeScreen onStart={() => window.location.href = '/'} />
              </>
            }
          />
          <Route
            path="/how-it-works"
            element={
              <>
                <SEO title="How It Works" description="Learn how to generate professional question papers in 3 simple steps using our advanced AI technology." />
                <WelcomeScreen onStart={() => window.location.href = '/'} />
              </>
            }
          />

          {/* Legal document routes */}
          <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
          <Route path="/terms-of-service" element={<TermsOfServicePage />} />
          <Route path="/cookie-policy" element={<CookiePolicyPage />} />
          <Route path="/disclaimer" element={<DisclaimerPage />} />
          <Route path="/refund-policy" element={<RefundPolicyPage />} />

          {/* Programmatic SEO Landing Pages - Matches /class-10/mathematics-question-paper-generator */}
          <Route
            path="/:className/:subjectName"
            element={
              <Suspense fallback={<LoadingFallback />}>
                <ProgrammaticLandingPage />
              </Suspense>
            }
          />

          {/* Main app routes */}
          <Route path="/*" element={<AppContent />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;

