import React, { useState, useEffect, lazy, Suspense } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { collection, getDocs, query, orderBy, where, Timestamp, doc, deleteDoc, limit, startAfter, QueryDocumentSnapshot, getCountFromServer } from 'firebase/firestore';
import { db } from '../config/firebase';
import {
  LogOut,
  User,
  Users,
  FileText,
  TrendingUp,
  Calendar,
  Plus,
  Edit,
  Trash2,
  BarChart3,
  Database,
  Crown,
  Clock,
  Eye,
  Settings,
  RefreshCw,
  MessageSquare
} from 'lucide-react';
import AdminManagement from './AdminManagement';
import ManagementDashboard from './ManagementDashboard';
import AdminInsights from './AdminInsights';
import AdminRoleManager from './AdminRoleManager';
import AdminFeedbacks from './AdminFeedbacks';
import FormWizard from './FormWizard';
import PreviewScreen from './PreviewScreen';
import Navbar from './Navbar';
import ApiKeyStatusChecker from './ApiKeyStatusChecker';
import BlogManagement from './BlogManagement';
import { PaperConfig, GeneratedPaper } from '../types';

// Lazy load PaperViewer to avoid SSR issues
const PaperViewer = lazy(() => import('./PaperViewer'));

interface AdminStats {
  totalUsers: number;
  totalPapers: number;
  papersThisMonth: number;
  activeUsers: number;
  papersThisWeek: number;
  newUsersThisMonth: number;
  averagePapersPerUser: number;
}

interface UserData {
  uid: string;
  email: string;
  displayName: string;
  role: string;
  createdAt: Timestamp;
  lastLoginAt: Timestamp;
}

interface PaperData {
  id: string;
  title: string;
  userId: string;
  institution: string;
  subject: string;
  className: string;
  createdAt: Timestamp;
  completedAt?: Timestamp;
  totalQuestions: number;
  totalMarks: number;
  downloadType?: 'PDF' | 'DOCX' | 'SAVE';
  topics?: string;
  isDraft?: boolean;
  // Full paper content
  config?: any;
  questions?: any[];
  answerKey?: any[];
}

const AdminDashboard: React.FC = () => {
  // Delete paper handler
  const handleDeletePaper = async (paperId: string) => {
    if (!window.confirm('Are you sure you want to delete this paper? This action cannot be undone.')) return;
    try {
      await deleteDoc(doc(db, 'generatedPapers', paperId));
      setPapers(prev => prev.filter(p => p.id !== paperId));
    } catch (error) {
      alert('Failed to delete paper. Please try again.');

    }
  };
  const { currentUser, userProfile, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'papers' | 'management' | 'insights' | 'roles' | 'feedbacks' | 'blogs'>('overview');
  const [currentScreen, setCurrentScreen] = useState<'dashboard' | 'form' | 'preview' | 'viewer'>('dashboard');
  const [selectedPaper, setSelectedPaper] = useState<PaperData | null>(null);
  const [paperConfig, setPaperConfig] = useState<PaperConfig | null>(null);
  const [users, setUsers] = useState<UserData[]>([]);
  const [papers, setPapers] = useState<PaperData[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [formStep, setFormStep] = useState(1);
  const [stats, setStats] = useState<AdminStats>({
    totalUsers: 0,
    totalPapers: 0,
    papersThisMonth: 0,
    activeUsers: 0,
    papersThisWeek: 0,
    newUsersThisMonth: 0,
    averagePapersPerUser: 0
  });

  // Pagination state for papers
  const [lastVisiblePaper, setLastVisiblePaper] = useState<QueryDocumentSnapshot | null>(null);
  const [hasMorePapers, setHasMorePapers] = useState(true);
  const [loadingMorePapers, setLoadingMorePapers] = useState(false);
  const PAPERS_PER_PAGE = 20;

  // Pagination state for users
  const [lastVisibleUser, setLastVisibleUser] = useState<QueryDocumentSnapshot | null>(null);
  const [hasMoreUsers, setHasMoreUsers] = useState(true);
  const [loadingMoreUsers, setLoadingMoreUsers] = useState(false);
  const USERS_PER_PAGE = 20;

  // Helper functions for managing last viewed paper
  const saveLastViewedPaper = (paper: PaperData) => {
    try {
      localStorage.setItem('lastViewedPaper', JSON.stringify(paper));
    } catch (error) {

    }
  };

  const getLastViewedPaper = (): PaperData | null => {
    try {
      const saved = localStorage.getItem('lastViewedPaper');
      return saved ? JSON.parse(saved) : null;
    } catch (error) {

      return null;
    }
  };

  // Helper functions for managing current paper being generated
  const saveCurrentPaper = (config: PaperConfig, generatedPaper?: any) => {
    try {
      const currentPaperData = {
        config,
        generatedPaper,
        timestamp: new Date().toISOString(),
        isGenerating: !generatedPaper || generatedPaper.questions?.some((q: any) => q.isGenerating)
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
    fetchAdminData();
  }, []);

  const fetchAdminData = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      // 1. Fetch Stats efficiently
      const usersRef = collection(db, 'users');
      const papersRef = collection(db, 'generatedPapers');

      const [totalUsersSnapshot, totalPapersSnapshot] = await Promise.all([
        getCountFromServer(usersRef),
        getCountFromServer(papersRef)
      ]);

      const totalUsersCount = totalUsersSnapshot.data().count;
      const totalPapersCount = totalPapersSnapshot.data().count;

      const now = new Date();
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

      const [monthSnapshot, weekSnapshot, newUsersMonthSnapshot, activeUsersSnapshot] = await Promise.all([
        getCountFromServer(query(papersRef, where('createdAt', '>=', Timestamp.fromDate(thirtyDaysAgo)))),
        getCountFromServer(query(papersRef, where('createdAt', '>=', Timestamp.fromDate(sevenDaysAgo)))),
        getCountFromServer(query(usersRef, where('createdAt', '>=', Timestamp.fromDate(thirtyDaysAgo)))),
        getCountFromServer(query(usersRef, where('lastLoginAt', '>=', Timestamp.fromDate(thirtyDaysAgo))))
      ]);

      setStats({
        totalUsers: totalUsersCount,
        totalPapers: totalPapersCount,
        papersThisMonth: monthSnapshot.data().count,
        activeUsers: activeUsersSnapshot.data().count,
        papersThisWeek: weekSnapshot.data().count,
        newUsersThisMonth: newUsersMonthSnapshot.data().count,
        averagePapersPerUser: totalUsersCount > 0 ?
          Math.round((totalPapersCount / totalUsersCount) * 10) / 10 : 0
      });

      // 2. Initial fetch of users and papers
      await Promise.all([
        fetchUsers(false),
        fetchPapers(false)
      ]);

    } catch (error) {
      console.error("Error fetching admin data:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const fetchUsers = async (isLoadMore = false) => {
    try {
      if (isLoadMore) {
        setLoadingMoreUsers(true);
      }

      const usersRef = collection(db, 'users');
      let q;

      if (isLoadMore && lastVisibleUser) {
        q = query(
          usersRef,
          orderBy('lastLoginAt', 'desc'),
          startAfter(lastVisibleUser),
          limit(USERS_PER_PAGE)
        );
      } else {
        q = query(
          usersRef,
          orderBy('lastLoginAt', 'desc'),
          limit(USERS_PER_PAGE)
        );
      }

      const querySnapshot = await getDocs(q);
      const newUsersData = querySnapshot.docs.map(doc => ({
        uid: doc.id,
        ...doc.data()
      })) as UserData[];

      if (isLoadMore) {
        setUsers(prev => [...prev, ...newUsersData]);
      } else {
        setUsers(newUsersData);
      }

      const lastDoc = querySnapshot.docs[querySnapshot.docs.length - 1];
      setLastVisibleUser(lastDoc || null);
      setHasMoreUsers(querySnapshot.docs.length === USERS_PER_PAGE);

    } catch (error) {
      console.error("Error fetching users:", error);
    } finally {
      setLoadingMoreUsers(false);
    }
  };

  const fetchPapers = async (isLoadMore = false) => {
    try {
      if (isLoadMore) {
        setLoadingMorePapers(true);
      }

      const papersRef = collection(db, 'generatedPapers');
      let q;

      if (isLoadMore && lastVisiblePaper) {
        q = query(
          papersRef,
          orderBy('createdAt', 'desc'),
          startAfter(lastVisiblePaper),
          limit(PAPERS_PER_PAGE)
        );
      } else {
        q = query(
          papersRef,
          orderBy('createdAt', 'desc'),
          limit(PAPERS_PER_PAGE)
        );
      }

      const querySnapshot = await getDocs(q);
      const newPapersData = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as PaperData[];

      if (isLoadMore) {
        setPapers(prev => [...prev, ...newPapersData]);
      } else {
        setPapers(newPapersData);
      }

      const lastDoc = querySnapshot.docs[querySnapshot.docs.length - 1];
      setLastVisiblePaper(lastDoc || null);
      setHasMorePapers(querySnapshot.docs.length === PAPERS_PER_PAGE);

    } catch (error) {
      console.error("Error fetching papers:", error);
    } finally {
      setLoadingMorePapers(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {

    }
  };

  const handleCreatePaper = () => {
    setCurrentScreen('form');
    // Don't set current page to 'current-paper' yet - let the form completion handle that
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
    fetchAdminData(); // Refresh data
  };

  const handleBackToForm = () => {
    setCurrentScreen('form');
  };

  const handleBackToPapers = () => {
    setCurrentScreen('dashboard');
    setActiveTab('papers');
    setCurrentPage('papers');
  };

  const handleViewPaper = (paper: PaperData) => {
    // Always open in preview screen for editing capabilities (both drafts and completed papers)
    if (paper.config) {

      setPaperConfig(paper.config);
      setSelectedPaper(paper);
      setCurrentScreen('preview');
      setCurrentPage('current-paper');
      // Save the paper as current paper for continued editing
      saveCurrentPaper(paper.config, paper);
    } else {

      alert('Error: This paper is missing configuration data. Please create a new paper.');
    }
  };

  const handleNavigation = (page: string) => {
    setCurrentPage(page);
    if (page === 'dashboard') {
      setCurrentScreen('dashboard');
      setActiveTab('overview');
      fetchAdminData(true); // Refresh data when navigating to dashboard
    } else if (page === 'analytics') {
      setCurrentScreen('dashboard');
      setActiveTab('overview');
      fetchAdminData(true); // Refresh data when navigating to analytics
    } else if (page === 'management') {
      setCurrentScreen('dashboard');
      setActiveTab('management');
    } else if (page === 'users') {
      setCurrentScreen('dashboard');
      setActiveTab('users');
      fetchAdminData(true); // Refresh data when navigating to users
    } else if (page === 'papers') {
      setCurrentScreen('dashboard');
      setActiveTab('papers');
      fetchAdminData(true); // Refresh data when navigating to papers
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
          fetchAdminData(true); // Refresh data when showing papers tab
        }
      }
    }
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return 'N/A';

    let date: Date;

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

    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="animate-pulse space-y-4 p-8">
          {/* Header Skeleton */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center space-x-4 mb-6">
              <div className="w-16 h-16 bg-gradient-to-br from-gray-200 to-gray-300 rounded-full shimmer"></div>
              <div className="flex-1 space-y-3">
                <div className="h-8 w-64 bg-gradient-to-r from-gray-200 to-gray-300 rounded shimmer"></div>
                <div className="h-4 w-48 bg-gradient-to-r from-gray-200 to-gray-300 rounded shimmer"></div>
              </div>
            </div>
          </div>

          {/* Stats Cards Skeleton */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-xl shadow-sm p-6">
                <div className="h-6 w-32 bg-gradient-to-r from-gray-200 to-gray-300 rounded shimmer mb-4"></div>
                <div className="h-10 w-24 bg-gradient-to-r from-gray-300 to-gray-400 rounded shimmer"></div>
              </div>
            ))}
          </div>

          {/* Content Area Skeleton */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="space-y-4">
              <div className="h-6 w-40 bg-gradient-to-r from-gray-200 to-gray-300 rounded shimmer"></div>
              <div className="h-4 w-full bg-gradient-to-r from-gray-200 to-gray-300 rounded shimmer"></div>
              <div className="h-4 w-5/6 bg-gradient-to-r from-gray-200 to-gray-300 rounded shimmer"></div>
              <div className="h-4 w-4/6 bg-gradient-to-r from-gray-200 to-gray-300 rounded shimmer"></div>
            </div>
          </div>

          <style>{`
            @keyframes shimmer {
              0% { background-position: -1000px 0; }
              100% { background-position: 1000px 0; }
            }
            .shimmer {
              animation: shimmer 2s infinite linear;
              background: linear-gradient(to right, #f0f0f0 0%, #f8f8f8 20%, #f0f0f0 40%, #f0f0f0 100%);
              background-size: 1000px 100%;
            }
          `}</style>
        </div>
      </div>
    );
  }

  // Render different screens based on currentScreen state
  if (currentScreen === 'form') {
    // Pass setFormStep to FormWizard so it can update the stepper
    return (
      <FormWizard onComplete={handleFormComplete} onBack={handleBackToDashboard} onNavigate={handleNavigation} setStep={setFormStep} />
    );
  }

  if (currentScreen === 'preview' && paperConfig) {
    return (
      <PreviewScreen
        config={paperConfig}
        onBack={selectedPaper ? handleBackToPapers : handleBackToForm}
        onStartOver={handleBackToDashboard}
        onNavigate={handleNavigation}
        onPaperSaved={() => {

          fetchAdminData(true);
        }} // Pass refresh function to PreviewScreen
        existingPaper={selectedPaper && selectedPaper.config && selectedPaper.questions && selectedPaper.answerKey ? selectedPaper as GeneratedPaper : undefined} // Pass the existing paper data if available
        openedFrom={selectedPaper ? 'papers' : 'form'} // Track where paper was opened from
      />
    );
  }

  if (currentScreen === 'viewer' && selectedPaper) {
    return (
      <Suspense fallback={
        <div className="min-h-screen bg-gray-50 p-8">
          <div className="animate-pulse space-y-6">
            {/* Header Skeleton */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <div className="h-8 w-64 bg-gradient-to-r from-gray-200 to-gray-300 rounded shimmer mb-4"></div>
              <div className="h-4 w-48 bg-gradient-to-r from-gray-200 to-gray-300 rounded shimmer"></div>
            </div>

            {/* Content Skeleton */}
            <div className="bg-white rounded-xl shadow-sm p-8 space-y-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="space-y-3">
                  <div className="h-6 w-full bg-gradient-to-r from-gray-200 to-gray-300 rounded shimmer"></div>
                  <div className="h-4 w-5/6 bg-gradient-to-r from-gray-200 to-gray-300 rounded shimmer"></div>
                  <div className="h-4 w-4/6 bg-gradient-to-r from-gray-200 to-gray-300 rounded shimmer"></div>
                </div>
              ))}
            </div>

            <style>{`
              @keyframes shimmer {
                0% { background-position: -1000px 0; }
                100% { background-position: 1000px 0; }
              }
              .shimmer {
                animation: shimmer 2s infinite linear;
                background: linear-gradient(to right, #f0f0f0 0%, #f8f8f8 20%, #f0f0f0 40%, #f0f0f0 100%);
                background-size: 1000px 100%;
              }
            `}</style>
          </div>
        </div>
      }>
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
        <div className="mb-8 overflow-x-auto">
          <nav className="flex space-x-8 min-w-max whitespace-nowrap">
            <button
              onClick={() => setActiveTab('overview')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${activeTab === 'overview'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
            >
              <BarChart3 className="w-4 h-4 inline mr-2" />
              Overview
            </button>
            <button
              onClick={() => setActiveTab('users')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${activeTab === 'users'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
            >
              <Users className="w-4 h-4 inline mr-2" />
              Users
            </button>
            <button
              onClick={() => {
                setActiveTab('papers');
                fetchAdminData(true); // Refresh data when switching to papers tab
              }}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${activeTab === 'papers'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
            >
              <FileText className="w-4 h-4 inline mr-2" />
              Papers
            </button>
            <button
              onClick={() => {
                setActiveTab('insights');
                fetchAdminData(true); // Refresh data when switching to insights tab
              }}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${activeTab === 'insights'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
            >
              <BarChart3 className="w-4 h-4 inline mr-2" />
              Insights
            </button>
            <button
              onClick={() => setActiveTab('roles')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${activeTab === 'roles'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
            >
              <Users className="w-4 h-4 inline mr-2" />
              User Roles
            </button>
            <button
              onClick={() => setActiveTab('feedbacks')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${activeTab === 'feedbacks'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
            >
              <MessageSquare className="w-4 h-4 inline mr-2" />
              Feedbacks
            </button>
            <button
              onClick={() => setActiveTab('management')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${activeTab === 'management'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
            >
              <Settings className="w-4 h-4 inline mr-2" />
              Management
            </button>
            <button
              onClick={() => setActiveTab('blogs')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${activeTab === 'blogs'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
            >
              <FileText className="w-4 h-4 inline mr-2" />
              Blog Management
            </button>
          </nav>
        </div>

        {/* Content */}
        {activeTab === 'overview' && (
          <div>
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                System Overview
              </h2>
              <p className="text-gray-600">
                Monitor system performance and user activity
              </p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <div className="bg-white rounded-lg shadow-sm border p-6">
                <div className="flex items-center">
                  <Users className="w-8 h-8 text-blue-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500">Total Users</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.totalUsers}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm border p-6">
                <div className="flex items-center">
                  <FileText className="w-8 h-8 text-green-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500">Total Papers</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.totalPapers}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm border p-6">
                <div className="flex items-center">
                  <TrendingUp className="w-8 h-8 text-purple-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500">Papers (Last 30 Days)</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.papersThisMonth}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm border p-6">
                <div className="flex items-center">
                  <Calendar className="w-8 h-8 text-orange-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500">Active Users</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.activeUsers}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* API Key Status */}
            <div className="mb-8">
              <ApiKeyStatusChecker />
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-lg shadow-sm border p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
              {/* Desktop Layout */}
              <div className="hidden sm:flex space-x-4">
                <button
                  onClick={handleCreatePaper}
                  className="flex items-center space-x-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-3 rounded-lg hover:from-blue-700 hover:to-blue-800 shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 font-semibold"
                >
                  <Plus className="w-5 h-5" />
                  <span>Create New Paper</span>
                </button>
                <button
                  onClick={() => setActiveTab('users')}
                  className="flex items-center space-x-2 bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  <Users className="w-4 h-4" />
                  <span>Manage Users</span>
                </button>
                <button
                  onClick={() => setActiveTab('papers')}
                  className="flex items-center space-x-2 bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  <FileText className="w-4 h-4" />
                  <span>View All Papers</span>
                </button>
              </div>

              {/* Mobile Layout */}
              <div className="sm:hidden space-y-3">
                <button
                  onClick={handleCreatePaper}
                  className="w-full flex items-center justify-center space-x-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-4 rounded-lg hover:from-blue-700 hover:to-blue-800 shadow-lg hover:shadow-xl transform active:scale-95 transition-all duration-200 font-semibold text-lg"
                >
                  <Plus className="w-5 h-5" />
                  <span>Create New Paper</span>
                </button>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setActiveTab('users')}
                    className="flex items-center justify-center space-x-2 bg-gray-100 text-gray-700 px-4 py-3 rounded-lg hover:bg-gray-200 transition-colors"
                  >
                    <Users className="w-4 h-4" />
                    <span className="text-sm">Manage Users</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('papers')}
                    className="flex items-center justify-center space-x-2 bg-gray-100 text-gray-700 px-4 py-3 rounded-lg hover:bg-gray-200 transition-colors"
                  >
                    <FileText className="w-4 h-4" />
                    <span className="text-sm">View All Papers</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'users' && (
          <div>
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                User Management
              </h2>
              <p className="text-gray-600">
                Manage user accounts and permissions
              </p>
            </div>

            {/* Desktop Table View */}
            <div className="hidden lg:block bg-white rounded-lg shadow-sm border overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        User
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Email
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Role
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Joined
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Last Login
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {users.map((user) => (
                      <tr key={user.uid}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center">
                              <User className="w-5 h-5 text-white" />
                            </div>
                            <div className="ml-4">
                              <div className="text-sm font-medium text-gray-900">
                                {user.displayName}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {user.email}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${user.role === 'admin'
                            ? 'bg-purple-100 text-purple-800'
                            : 'bg-green-100 text-green-800'
                            }`}>
                            {user.role}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {formatDate(user.createdAt)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {formatDate(user.lastLoginAt)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <button className="text-blue-600 hover:text-blue-900 mr-3">
                            <Edit className="w-4 h-4" />
                          </button>
                          <button className="text-red-600 hover:text-red-900">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile Card View */}
            <div className="lg:hidden space-y-4">
              {users.map((user) => (
                <div key={user.uid} className="bg-white rounded-lg shadow-sm border p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center">
                        <User className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {user.displayName}
                        </div>
                        <div className="text-xs text-gray-500">
                          {user.email}
                        </div>
                      </div>
                    </div>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${user.role === 'admin'
                      ? 'bg-purple-100 text-purple-800'
                      : 'bg-green-100 text-green-800'
                      }`}>
                      {user.role}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs text-gray-500 mb-3">
                    <div>
                      <span className="font-medium">Joined:</span>
                      <div>{formatDate(user.createdAt)}</div>
                    </div>
                    <div>
                      <span className="font-medium">Last Login:</span>
                      <div>{formatDate(user.lastLoginAt)}</div>
                    </div>
                  </div>

                  <div className="flex space-x-2">
                    <button className="flex items-center space-x-1 text-blue-600 hover:text-blue-900 text-xs">
                      <Edit className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                    <button className="flex items-center space-x-1 text-red-600 hover:text-red-900 text-xs">
                      <Trash2 className="w-3 h-3" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Load More Button for Users */}
            {users.length > 0 && hasMoreUsers && (
              <div className="mt-8 flex justify-center pb-8">
                <button
                  onClick={() => fetchUsers(true)}
                  disabled={loadingMoreUsers}
                  className="flex items-center px-6 py-3 text-sm font-semibold text-blue-600 bg-blue-50 border border-blue-100 rounded-lg hover:bg-blue-100 hover:border-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm group"
                >
                  {loadingMoreUsers ? (
                    <>
                      <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                      Loading more users...
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4 mr-2 group-hover:rotate-90 transition-transform duration-300" />
                      Load More Users
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'papers' && (
          <div>
            <div className="mb-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">
                    All Papers
                  </h2>
                  <p className="text-gray-600">
                    View and manage all question papers generated by users - both completed downloads and saved drafts
                  </p>
                </div>
                <div className="flex items-center space-x-3">
                  <button
                    onClick={() => {

                      fetchAdminData(true);
                    }}
                    disabled={refreshing}
                    className="flex items-center px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
                    {refreshing ? 'Refreshing...' : 'Refresh'}
                  </button>
                  <button
                    onClick={handleCreatePaper}
                    className="flex items-center space-x-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-3 rounded-lg hover:from-blue-700 hover:to-blue-800 shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 font-semibold"
                  >
                    <Plus className="w-5 h-5" />
                    <span>Create New Paper</span>
                  </button>
                </div>
              </div>
            </div>

            {papers.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-lg shadow-sm border">
                <FileText className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p className="text-lg font-medium text-gray-900 mb-2">No papers found</p>
                <p className="text-gray-600">No question papers have been generated yet.</p>
              </div>
            ) : (
              <>
                {/* Desktop Table View */}
                <div className="hidden lg:block bg-white rounded-lg shadow-sm border overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Paper Title
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            User
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Institution
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Subject
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Questions
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Download Type
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Completed
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {papers.map((paper) => (
                          <tr key={paper.id} className={paper.isDraft ? 'bg-yellow-50' : ''}>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center space-x-2">
                                <div className="text-sm font-medium text-gray-900">
                                  {paper.title}
                                </div>
                                {paper.isDraft && (
                                  <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs font-medium">
                                    Draft
                                  </span>
                                )}
                              </div>
                              <div className="text-sm text-gray-500">
                                {paper.className}
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {users.find(u => u.uid === paper.userId)?.displayName || 'Unknown User'}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {paper.institution}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {paper.subject}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {paper.totalQuestions} ({paper.totalMarks} marks)
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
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
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {formatDate(paper.completedAt)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium flex flex-col lg:flex-row gap-2 lg:gap-0 lg:space-x-3 items-start lg:items-center">
                              <button
                                type="button"
                                onClick={() => handleViewPaper(paper)}
                                className="flex items-center text-blue-600 hover:text-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-500 rounded transition-colors px-2 py-1"
                                aria-label="Edit paper"
                              >
                                <Eye className="w-4 h-4 mr-1" />
                                <span className="hidden sm:inline">Edit</span>
                              </button>
                              <button
                                type="button"
                                className="flex items-center text-red-600 hover:text-red-900 focus:outline-none focus:ring-2 focus:ring-red-500 rounded transition-colors px-2 py-1"
                                onClick={() => handleDeletePaper(paper.id)}
                                aria-label="Delete paper"
                              >
                                <span className="sr-only sm:not-sr-only">Delete</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Mobile Card View */}
                <div className="lg:hidden space-y-4">
                  {papers.map((paper) => (
                    <div key={paper.id} className={`rounded-lg shadow-sm border p-4 ${paper.isDraft ? 'bg-yellow-50 border-yellow-200' : 'bg-white'
                      }`}>
                      <div className="mb-3">
                        <div className="flex items-center justify-between mb-1">
                          <h3 className="text-sm font-medium text-gray-900">
                            {paper.title}
                          </h3>
                          {paper.isDraft && (
                            <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs font-medium">
                              Draft
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-gray-500">
                          {paper.className} • {paper.subject}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-xs text-gray-500 mb-3">
                        <div>
                          <span className="font-medium">User:</span>
                          <div className="truncate">
                            {users.find(u => u.uid === paper.userId)?.displayName || 'Unknown User'}
                          </div>
                        </div>
                        <div>
                          <span className="font-medium">Institution:</span>
                          <div className="truncate">{paper.institution}</div>
                        </div>
                        <div>
                          <span className="font-medium">Questions:</span>
                          <div>{paper.totalQuestions} ({paper.totalMarks} marks)</div>
                        </div>
                        <div>
                          <span className="font-medium">Completed:</span>
                          <div>{formatDate(paper.completedAt)}</div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between">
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

                        <div className="flex space-x-2">
                          <button
                            onClick={() => handleViewPaper(paper)}
                            className="flex items-center space-x-1 text-blue-600 hover:text-blue-900 text-xs"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Edit</span>
                          </button>
                          <button
                            className="flex items-center space-x-1 text-red-600 hover:text-red-900 text-xs"
                            onClick={() => handleDeletePaper(paper.id)}
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Load More Button */}
                {papers.length > 0 && hasMorePapers && (
                  <div className="mt-8 flex justify-center pb-8">
                    <button
                      onClick={() => fetchPapers(true)}
                      disabled={loadingMorePapers}
                      className="flex items-center px-6 py-3 text-sm font-semibold text-blue-600 bg-blue-50 border border-blue-100 rounded-lg hover:bg-blue-100 hover:border-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm group"
                    >
                      {loadingMorePapers ? (
                        <>
                          <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                          Loading more...
                        </>
                      ) : (
                        <>
                          <Plus className="w-4 h-4 mr-2 group-hover:rotate-90 transition-transform duration-300" />
                          Load More Papers
                        </>
                      )}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {activeTab === 'insights' && (
          <div>
            <AdminInsights users={users} papers={papers} />
          </div>
        )}

        {activeTab === 'roles' && (
          <div>
            <AdminRoleManager />
          </div>
        )}

        {activeTab === 'feedbacks' && (
          <div>
            <AdminFeedbacks />
          </div>
        )}

        {activeTab === 'management' && (
          <div className="bg-white rounded-lg shadow-sm border p-4 sm:p-6 mb-8 mt-2 w-full max-w-full overflow-x-auto">
            {/* Responsive container for management tab to fix mobile misalignment */}
            <ManagementDashboard />
          </div>
        )}

        {activeTab === 'blogs' && (
          <div>
            <BlogManagement />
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
    </div>
  );
};

export default AdminDashboard;

