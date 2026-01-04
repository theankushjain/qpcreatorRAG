import React, { useState, useEffect, lazy, Suspense } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { collection, query, where, orderBy, getDocs, Timestamp, limit, startAfter, QueryDocumentSnapshot } from 'firebase/firestore';
import { db } from '../config/firebase';
import { User, Settings, FileText, Calendar, Clock, Plus, Eye, RefreshCw } from 'lucide-react';
import FormWizard from './FormWizard';
import PreviewScreen from './PreviewScreen';
import Navbar from './Navbar';
import AdLeaderboard from './AdLeaderboard';
import AdInline from './AdInline';
import { PaperConfig } from '../types';

// Lazy load PaperViewer to avoid SSR issues
const PaperViewer = lazy(() => import('./PaperViewer'));

interface GeneratedPaper {
  id: string;
  title: string;
  institution: string;
  subject: string;
  className: string;
  createdAt: Timestamp;
  completedAt?: Timestamp;
  totalQuestions: number;
  totalMarks: number;
  sections: any[];
  downloadType?: 'PDF' | 'DOCX' | 'SAVE';
  topics?: string;
  isDraft?: boolean;
  // Full paper content
  config: any; // Make config required to match types.ts
  questions: any[];
  answerKey: any[];
}

const UserDashboard: React.FC = () => {
  const { currentUser, userProfile, logout } = useAuth();
  const [papers, setPapers] = useState<GeneratedPaper[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'papers' | 'profile'>('papers');
  const [currentScreen, setCurrentScreen] = useState<'dashboard' | 'form' | 'preview' | 'viewer'>('dashboard');
  const [selectedPaper, setSelectedPaper] = useState<GeneratedPaper | null>(null);
  const [paperConfig, setPaperConfig] = useState<PaperConfig | null>(null);
  const [currentPage, setCurrentPage] = useState('dashboard');

  // Pagination state
  const [lastVisible, setLastVisible] = useState<QueryDocumentSnapshot | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const PAPERS_PER_PAGE = 10;

  // Helper functions for managing last viewed paper
  const saveLastViewedPaper = (paper: GeneratedPaper) => {
    try {
      localStorage.setItem('lastViewedPaper', JSON.stringify(paper));
    } catch (error) {

    }
  };

  const getLastViewedPaper = (): GeneratedPaper | null => {
    try {
      const saved = localStorage.getItem('lastViewedPaper');
      return saved ? JSON.parse(saved) : null;
    } catch (error) {

      return null;
    }
  };

  // Helper functions for managing current paper being generated
  const saveCurrentPaper = (config: PaperConfig, generatedPaper?: GeneratedPaper) => {
    try {
      const currentPaperData = {
        config,
        generatedPaper,
        timestamp: new Date().toISOString(),
        isGenerating: !generatedPaper || generatedPaper.questions?.some(q => q.isGenerating)
      };
      localStorage.setItem('currentPaper', JSON.stringify(currentPaperData));
    } catch (error) {

    }
  };

  const getCurrentPaper = () => {
    try {
      const saved = localStorage.getItem('currentPaper');
      return saved ? JSON.parse(saved) : null;
    } catch (error) {

      return null;
    }
  };

  const clearCurrentPaper = () => {
    try {
      localStorage.removeItem('currentPaper');
    } catch (error) {

    }
  };

  useEffect(() => {
    fetchUserPapers();
  }, [currentUser]);

  const fetchUserPapers = async (isRefresh = false, isLoadMore = false) => {
    if (!currentUser) {
      return;
    }

    try {
      if (isLoadMore) {
        setLoadingMore(true);
      } else if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const papersRef = collection(db, 'generatedPapers');
      let q;

      if (isLoadMore && lastVisible) {
        q = query(
          papersRef,
          where('userId', '==', currentUser.uid),
          orderBy('createdAt', 'desc'),
          startAfter(lastVisible),
          limit(PAPERS_PER_PAGE)
        );
      } else {
        q = query(
          papersRef,
          where('userId', '==', currentUser.uid),
          orderBy('createdAt', 'desc'),
          limit(PAPERS_PER_PAGE)
        );
      }

      const querySnapshot = await getDocs(q);

      const newPapersData = querySnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data
        };
      }) as GeneratedPaper[];

      if (isLoadMore) {
        setPapers(prev => [...prev, ...newPapersData]);
      } else {
        setPapers(newPapersData);
      }

      // Update pagination state
      const lastDoc = querySnapshot.docs[querySnapshot.docs.length - 1];
      setLastVisible(lastDoc || null);
      setHasMore(querySnapshot.docs.length === PAPERS_PER_PAGE);

    } catch (error) {
      console.error("Error fetching papers:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {

    }
  };

  const handleFormComplete = (config: PaperConfig) => {


    // CRITICAL: Clear ALL previous state before starting new generation
    // This ensures clicking "Generate Paper" always creates a fresh paper
    setSelectedPaper(null); // Clear any previously selected paper
    clearCurrentPaper(); // Clear localStorage to prevent loading old cached data

    // Now set the new config and save it (without any old generatedPaper data)
    setPaperConfig(config);
    saveCurrentPaper(config); // Save only the config, no old generated paper
    setCurrentScreen('preview');
  };

  const handleBackToDashboard = () => {
    setCurrentScreen('dashboard');
    setPaperConfig(null);
    setSelectedPaper(null);
    clearCurrentPaper(); // Clear current paper when going back to dashboard
    fetchUserPapers(); // Refresh papers list
  };

  const handleNavigation = (page: string) => {
    setCurrentPage(page);
    if (page === 'dashboard') {
      setCurrentScreen('dashboard');
      fetchUserPapers(); // Refresh papers when navigating to dashboard
    } else if (page === 'papers') {
      setCurrentScreen('dashboard');
      setActiveTab('papers');
      fetchUserPapers(); // Refresh papers when navigating to papers tab
    } else if (page === 'current-paper') {
      // Check if there's a current paper being generated
      const currentPaper = getCurrentPaper();
      if (currentPaper) {
        if (currentPaper.generatedPaper) {
          // Paper is generated, show it in preview screen for editing
          setSelectedPaper(currentPaper.generatedPaper);
          setPaperConfig(currentPaper.config);
          setCurrentScreen('preview');
        } else if (currentPaper.config) {
          // Paper is still being generated, show preview screen
          setPaperConfig(currentPaper.config);
          setCurrentScreen('preview');
        }
      } else {
        // Check for last viewed paper
        const lastPaper = getLastViewedPaper();
        if (lastPaper) {
          // Open last viewed paper in preview screen for editing
          setSelectedPaper(lastPaper);
          setPaperConfig(lastPaper.config);
          setCurrentScreen('preview');
        } else {
          // If no current or last paper, show papers tab
          setCurrentScreen('dashboard');
          setActiveTab('papers');
          fetchUserPapers(); // Refresh papers when showing papers tab
        }
      }
    }
  };

  // === No-Active-Keys gating state ===
  const [showKeyIssueModal, setShowKeyIssueModal] = useState(false);
  const [preflightUsageCount, setPreflightUsageCount] = useState<number>(0);
  const [userApiKey, setUserApiKey] = useState('');
  const [savingUserKey, setSavingUserKey] = useState(false);
  const [saveKeyError, setSaveKeyError] = useState<string | null>(null);
  const [saveKeySuccess, setSaveKeySuccess] = useState<string | null>(null);

  const preflightOrBlock = async () => {
    try {
      const apiBaseUrl = import.meta.env.DEV ? 'http://localhost:8080' : '';
      const resp = await fetch(`${apiBaseUrl}/api/preflight-generation`);
      const data = await resp.json();
      if (data && data.success && typeof data.activeKeys === 'number') {
        if (data.activeKeys === 0) {
          setPreflightUsageCount(data.last24hPapers || 0);
          setShowKeyIssueModal(true);
          return false;
        }
      }
    } catch (e) {
      // If preflight fails, allow access to avoid blocking due to transient issues
    }
    return true;
  };

  const handleCreateNewPaper = async () => {
    const canProceed = await preflightOrBlock();
    if (!canProceed) return;
    setSelectedPaper(null); // Clear any previously selected paper
    setPaperConfig(null); // Clear any previous config
    setCurrentScreen('form');
    // Don't set current page to 'current-paper' yet - let the form completion handle that
  };

  const handleAddUserKey = async () => {
    setSaveKeyError(null);
    setSaveKeySuccess(null);
    const key = userApiKey.trim();
    if (!key) {
      setSaveKeyError('Please paste your OpenRouter API key.');
      return;
    }
    if (!key.startsWith('sk-or-v1-') || key.length < 40) {
      setSaveKeyError('This does not look like a valid OpenRouter API key. It should start with sk-or-v1-.');
      return;
    }
    try {
      setSavingUserKey(true);
      const apiBaseUrl = import.meta.env.DEV ? 'http://localhost:8080' : '';
      const resp = await fetch(`${apiBaseUrl}/api/add-api-key`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          apiKey: key,
          userId: currentUser?.uid || 'anonymous',
          userEmail: currentUser?.email || 'unknown'
        })
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        throw new Error(data?.error || 'Failed to add API key');
      }
      setSaveKeySuccess(`API key added successfully (…${data.keyEnd}). You can now generate your paper.`);
      // After success, close modal and proceed to form
      setTimeout(() => {
        setShowKeyIssueModal(false);
        setSavingUserKey(false);
        setSaveKeyError(null);
        setSaveKeySuccess(null);
        setSelectedPaper(null);
        setPaperConfig(null);
        setCurrentScreen('form');
      }, 800);
    } catch (e: any) {
      setSaveKeyError(e?.message || 'Failed to add API key');
      setSavingUserKey(false);
    }
  };

  const handleBackToForm = () => {
    setCurrentScreen('form');
  };

  const handleBackToPapers = () => {
    setCurrentScreen('dashboard');
    setActiveTab('papers');
    setCurrentPage('papers');
  };

  const handleViewPaper = (paper: GeneratedPaper) => {
    // Always open in preview screen for editing capabilities (both drafts and completed papers)
    if (paper.config) {

      setPaperConfig(paper.config);
      setSelectedPaper(paper); // Set the selected paper so it can be passed to PreviewScreen
      setCurrentScreen('preview');
      setCurrentPage('current-paper');
      // Save the paper as current paper for continued editing
      saveCurrentPaper(paper.config, paper);
    } else {

      alert('Error: This paper is missing configuration data. Please create a new paper.');
    }
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) {

      return 'N/A';
    }
    let date: Date;

    try {
      // If it's a Firestore Timestamp, use toDate()
      if (timestamp.toDate && typeof timestamp.toDate === 'function') {
        date = timestamp.toDate();
      }
      // If it's already a Date object
      else if (timestamp instanceof Date) {

        date = timestamp;
      }
      // If it's a string or number, convert to Date
      else {

        date = new Date(timestamp);
      }

      // Validate the date
      if (isNaN(date.getTime())) {

        return 'Invalid Date';
      }


      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (error) {

      return 'Error';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  // Render different screens based on currentScreen state
  if (currentScreen === 'form') {
    return <FormWizard onComplete={handleFormComplete} onBack={handleBackToDashboard} onNavigate={handleNavigation} />;
  }

  if (currentScreen === 'preview' && paperConfig) {
    // Determine the correct back handler and opened from source
    const getBackHandler = () => {
      if (selectedPaper) {
        // If we have a selected paper, it came from papers list
        return handleBackToPapers;
      } else if (currentPage === 'current-paper') {
        // If we're on current-paper page, go back to dashboard
        return handleBackToDashboard;
      } else {
        // Otherwise, it came from form
        return handleBackToForm;
      }
    };

    const getOpenedFrom = () => {
      if (selectedPaper) {
        return 'papers';
      } else if (currentPage === 'current-paper') {
        return 'current-paper';
      } else {
        return 'form';
      }
    };

    return (
      <PreviewScreen
        config={paperConfig}
        onBack={getBackHandler()}
        onStartOver={handleBackToDashboard}
        onNavigate={handleNavigation}
        onPaperSaved={() => {

          fetchUserPapers(true);
        }} // Pass refresh function to PreviewScreen
        existingPaper={selectedPaper || undefined} // Pass the existing paper data if available
        openedFrom={getOpenedFrom()} // Track where paper was opened from
      />
    );
  }

  if (currentScreen === 'viewer' && selectedPaper) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading paper viewer...</p>
        </div>
      </div>}>
        <PaperViewer
          paperData={selectedPaper}
          onBack={handleBackToDashboard}
          onNavigate={handleNavigation}
        />
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar currentPage={currentPage} onNavigate={handleNavigation} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Navigation Tabs */}
        <div className="mb-8">
          <nav className="flex space-x-8">
            <button
              onClick={() => setActiveTab('papers')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${activeTab === 'papers'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
            >
              <FileText className="w-4 h-4 inline mr-2" />
              Generated Papers
            </button>
            <button
              onClick={() => setActiveTab('profile')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${activeTab === 'profile'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
            >
              <Settings className="w-4 h-4 inline mr-2" />
              Profile Settings
            </button>
          </nav>
        </div>

        {/* Content */}
        {activeTab === 'papers' && (
          <div>
            {/* Ad Placement: Top of Dashboard */}
            <AdLeaderboard className="mb-6" />

            <div className="mb-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">
                    Your Papers
                  </h2>
                  <p className="text-gray-600">
                    View all your question papers - both completed downloads and saved drafts
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={handleCreateNewPaper}
                    className="flex items-center justify-center px-6 py-3 text-base font-semibold text-white bg-gradient-to-r from-blue-600 to-blue-700 rounded-lg hover:from-blue-700 hover:to-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 w-full sm:w-auto"
                  >
                    <Plus className="w-5 h-5 mr-2" />
                    Create New Paper
                  </button>
                  <button
                    onClick={() => {

                      fetchUserPapers(true);
                    }}
                    disabled={refreshing}
                    className="flex items-center px-4 py-3 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                  >
                    <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
                    <span className="hidden sm:inline">{refreshing ? 'Refreshing...' : 'Refresh'}</span>
                    <span className="sm:hidden">↻</span>
                  </button>
                </div>
              </div>
            </div>

            {papers.length === 0 ? (
              <div className="text-center py-12">
                <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No completed papers yet
                </h3>
                <p className="text-gray-600 mb-6">
                  Create and download your first question paper to see it here!
                </p>
                <button
                  onClick={handleCreateNewPaper}
                  className="inline-flex items-center justify-center px-8 py-4 text-lg font-semibold text-white bg-gradient-to-r from-blue-600 to-blue-700 rounded-lg hover:from-blue-700 hover:to-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200"
                >
                  <Plus className="w-6 h-6 mr-2" />
                  Create New Paper
                </button>
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {papers.map((paper) => (
                  <div key={paper.id} className={`rounded-lg shadow-sm border p-6 hover:shadow-md transition-shadow ${paper.isDraft ? 'bg-yellow-50 border-yellow-200' : 'bg-white'
                    }`}>
                    <div className="flex items-start justify-between mb-4">
                      <h3 className="text-lg font-semibold text-gray-900 line-clamp-2">
                        {paper.title}
                      </h3>
                      {paper.isDraft && (
                        <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs font-medium">
                          Draft
                        </span>
                      )}
                    </div>

                    <div className="space-y-2 mb-4">
                      <div className="flex items-center text-sm text-gray-600">
                        <span className="font-medium mr-2">Institution:</span>
                        {paper.institution}
                      </div>
                      <div className="flex items-center text-sm text-gray-600">
                        <span className="font-medium mr-2">Subject:</span>
                        {paper.subject}
                      </div>
                      <div className="flex items-center text-sm text-gray-600">
                        <span className="font-medium mr-2">Class:</span>
                        {paper.className}
                      </div>
                      <div className="flex items-center text-sm text-gray-600">
                        <span className="font-medium mr-2">Topics:</span>
                        {paper.topics || 'Not specified'}
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
                      <div className="flex items-center">
                        <FileText className="w-4 h-4 mr-1" />
                        {paper.totalQuestions} questions
                      </div>
                      <div className="flex items-center">
                        <span className="font-medium">{paper.totalMarks} marks</span>
                      </div>
                      <div className="flex items-center">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${paper.downloadType === 'PDF'
                          ? 'bg-red-100 text-red-800'
                          : paper.downloadType === 'DOCX'
                            ? 'bg-green-100 text-green-800'
                            : paper.downloadType === 'SAVE'
                              ? 'bg-purple-100 text-purple-800'
                              : 'bg-gray-100 text-gray-800'
                          }`}>
                          {paper.downloadType === 'SAVE' ? 'Saved' : paper.downloadType || 'Unknown'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center text-sm text-gray-500">
                      <Calendar className="w-4 h-4 mr-1" />
                      {paper.isDraft ? 'Saved: ' : 'Completed: '}
                      {formatDate(paper.completedAt || paper.createdAt)}
                    </div>

                    <div className="mt-4 flex space-x-2">
                      <button
                        onClick={() => handleViewPaper(paper)}
                        className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors flex items-center justify-center ${paper.isDraft
                          ? 'bg-yellow-600 text-white hover:bg-yellow-700'
                          : 'bg-blue-600 text-white hover:bg-blue-700'
                          }`}
                      >
                        <Eye className="w-4 h-4 mr-1" />
                        {paper.isDraft ? 'Continue Editing' : 'Edit Paper'}
                      </button>
                      {!paper.isDraft && (
                        <button className="flex-1 bg-gray-100 text-gray-700 py-2 px-4 rounded-md text-sm font-medium hover:bg-gray-200 transition-colors">
                          Download
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Load More Button */}
            {papers.length > 0 && hasMore && (
              <div className="mt-12 flex justify-center pb-12">
                <button
                  onClick={() => fetchUserPapers(false, true)}
                  disabled={loadingMore}
                  className="flex items-center px-8 py-4 text-lg font-semibold text-blue-600 bg-blue-50 border-2 border-blue-100 rounded-xl hover:bg-blue-100 hover:border-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm hover:shadow-md group"
                >
                  {loadingMore ? (
                    <>
                      <RefreshCw className="w-5 h-5 mr-3 animate-spin" />
                      Loading more...
                    </>
                  ) : (
                    <>
                      <Plus className="w-5 h-5 mr-3 group-hover:rotate-90 transition-transform duration-300" />
                      Load More Papers
                    </>
                  )}
                </button>
              </div>
            )}
            {/* Ad Placement: After Papers Section */}
            {papers.length > 0 && (
              <AdInline className="mt-8" size="large" />
            )}
          </div>
        )}

        {activeTab === 'profile' && (
          <div>
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                Profile Settings
              </h2>
              <p className="text-gray-600">
                Manage your account information and preferences
              </p>
            </div>

            <div className="bg-white rounded-lg shadow-sm border p-6">
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Display Name
                  </label>
                  <input
                    type="text"
                    value={userProfile?.displayName || ''}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    readOnly
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={userProfile?.email || ''}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    readOnly
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Account Created
                  </label>
                  <input
                    type="text"
                    value={userProfile?.createdAt ? userProfile.createdAt.toLocaleDateString() : ''}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    readOnly
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Last Login
                  </label>
                  <input
                    type="text"
                    value={userProfile?.lastLoginAt ? userProfile.lastLoginAt.toLocaleDateString() : ''}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    readOnly
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="mt-12 pt-6 border-t border-gray-200">
        <div className="flex items-center justify-center space-x-2 text-sm text-gray-500">
          <span>Developed by</span>
          <a
            href="https://theankushjain.blogspot.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 hover:text-blue-700 font-medium transition-colors"
          >
            Ankush Jain
          </a>
        </div>
      </div>
      {/* No Active Keys Modal */}
      {showKeyIssueModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-xl bg-white rounded-2xl shadow-xl p-6">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center font-bold">!</div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-gray-900">High traffic detected — no active API keys</h3>
                <p className="mt-2 text-sm text-gray-600">
                  We can't open the form right now because all shared API keys are rate-limited or out of credit.
                </p>
                <p className="mt-2 text-sm text-gray-700">
                  You can try again after 24 hours or add your own API key following the steps given below.
                </p>
                <div className="mt-4 p-3 bg-gray-50 rounded-lg text-sm text-gray-700">
                  <p className="font-medium">Continue instantly by using your own OpenRouter API key:</p>
                  <ol className="list-decimal pl-5 mt-2 space-y-1">
                    <li>Go to <a className="text-blue-600 hover:underline" href="https://openrouter.ai" target="_blank" rel="noreferrer">openrouter.ai</a> and sign in.</li>
                    <li>Open <span className="font-medium">Dashboard → API Keys</span>.</li>
                    <li>Create a new key and copy it (starts with <code className="bg-gray-100 px-1 rounded">sk-or-v1-</code>).</li>
                    <li>Paste it below and click "Add API Key".</li>
                  </ol>
                  <div className="mt-3 flex items-center gap-2">
                    <input
                      type="text"
                      value={userApiKey}
                      onChange={(e) => setUserApiKey(e.target.value)}
                      placeholder="Paste your OpenRouter API key (sk-or-v1-...)"
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                    />
                    <button
                      onClick={handleAddUserKey}
                      disabled={savingUserKey}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 text-sm"
                    >
                      {savingUserKey ? 'Adding…' : 'Add API Key'}
                    </button>
                  </div>
                  {saveKeyError && <p className="mt-2 text-sm text-red-600">{saveKeyError}</p>}
                  {saveKeySuccess && <p className="mt-2 text-sm text-green-700">{saveKeySuccess}</p>}
                </div>
              </div>
            </div>
            <div className="mt-6 flex items-center justify-end gap-2">
              <button
                onClick={() => setShowKeyIssueModal(false)}
                className="px-4 py-2 text-gray-700 hover:text-gray-900 text-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserDashboard;

