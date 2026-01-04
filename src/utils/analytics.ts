// Google Analytics 4 (GA4) implementation
// Measurement ID: G-H2CLJV81L3

declare global {
  interface Window {
    gtag: (...args: any[]) => void;
    dataLayer: any[];
  }
}

// Enhanced analytics interfaces for admin insights
export interface UserActivity {
  userId: string;
  userEmail: string;
  userName: string;
  timestamp: Date;
  activityType: 'login' | 'form_start' | 'form_complete' | 'paper_generate' | 'paper_download' | 'paper_save' | 'question_regenerate' | 'logout';
  details: {
    formData?: any;
    paperConfig?: any;
    downloadType?: 'PDF' | 'DOCX' | 'SAVE';
    questionCount?: number;
    institutionName?: string;
    subject?: string;
    className?: string;
    board?: string;
    topics?: string;
    sections?: any[];
    totalMarks?: number;
    regenerationReason?: string;
    difficultyLevel?: number;
    sectionName?: string;
    questionIndex?: number;
  };
  sessionId: string;
  userAgent: string;
  ipAddress?: string;
}

export interface FormInsights {
  totalFormStarts: number;
  totalFormCompletions: number;
  completionRate: number;
  averageFormCompletionTime: number;
  mostPopularInstitutions: { name: string; count: number }[];
  mostPopularSubjects: { name: string; count: number }[];
  mostPopularClasses: { name: string; count: number }[];
  mostPopularBoards: { name: string; count: number }[];
  mostPopularPaperTitles: { name: string; count: number }[];
  mostPopularTopics: { name: string; count: number }[];
  sectionTypeUsage: { type: string; count: number }[];
  averageQuestionsPerPaper: number;
  averageMarksPerPaper: number;
  averageSectionsPerPaper: number;
}

export interface PaperInsights {
  totalPapersGenerated: number;
  papersThisMonth: number;
  papersThisWeek: number;
  papersToday: number;
  papersYesterday: number;
  papersPreviousWeek: number;
  papersPreviousMonth: number;
  downloadBreakdown: {
    PDF: number;
    DOCX: number;
    SAVE: number;
  };
  averageGenerationTime: number;
  previousAvgCompletionTime: number;
  mostActiveUsers: { userId: string; userName: string; paperCount: number }[];
  generationSuccessRate: number;
  averageQuestionsPerPaper: number;
  averageMarksPerPaper: number;
  popularInstitutions: { name: string; count: number }[];
  popularSubjects: { name: string; count: number }[];
  popularClasses: { name: string; count: number }[];
  popularBoards: { name: string; count: number }[];
  timeBasedGeneration: { hour: number; count: number }[];
  dayBasedGeneration: { day: string; count: number }[];
}

export interface UserInsights {
  totalUsers: number;
  activeUsers: number;
  loggedInToday: number;
  loggedInThisWeek: number;
  loggedInThisMonth: number;
  newUsersThisMonth: number;
  newUsersThisWeek: number;
  newUsersToday: number;
  userEngagement: {
    highEngagement: number; // Users with >5 papers
    mediumEngagement: number; // Users with 2-5 papers
    lowEngagement: number; // Users with 1 paper
    noActivity: number; // Users with 0 papers
  };
  userRetention: {
    day1: number;
    day7: number;
    day30: number;
  };
  averagePapersPerUser: number;
  topUsers: { userId: string; userName: string; paperCount: number; lastActivity: Date }[];
}

// Initialize Google Analytics
export const initAnalytics = () => {
  const measurementId = import.meta.env.VITE_GA4_MEASUREMENT_ID || 'G-H2CLJV81L3';

  // Load Google Analytics script
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
  document.head.appendChild(script);

  // Initialize gtag
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () {
    window.dataLayer.push(arguments);
  };

  window.gtag('js', new Date());
  window.gtag('config', measurementId, {
    page_title: 'QPCreator - Question Paper Generator',
    page_location: window.location.href,
  });
};

// Track custom events
export const trackEvent = (eventName: string, parameters?: Record<string, any>) => {
  if (typeof window.gtag === 'function') {
    window.gtag('event', eventName, {
      event_category: 'QPCreator',
      ...parameters,
    });
  }
};

// Track PDF download
export const trackPDFDownload = (questionCount?: number, institutionName?: string) => {
  trackEvent('pdf_download', {
    question_count: questionCount,
    institution_name: institutionName || 'Not specified',
    download_type: 'PDF',
  });
};

// Track DOCX download
export const trackDOCXDownload = (questionCount?: number, institutionName?: string) => {
  trackEvent('docx_download', {
    question_count: questionCount,
    institution_name: institutionName || 'Not specified',
    download_type: 'DOCX',
  });
};

// Track question regeneration (legacy function for backward compatibility)
export const trackQuestionRegeneration = (sectionName: string, questionIndex: number, difficulty: string) => {
  trackEvent('question_regeneration', {
    section_name: sectionName,
    question_index: questionIndex,
    difficulty_level: difficulty,
    regeneration_type: 'individual',
  });
};

// Track full paper regeneration
export const trackPaperRegeneration = (questionCount: number, reason: string) => {
  trackEvent('paper_regeneration', {
    question_count: questionCount,
    regeneration_reason: reason,
    regeneration_type: 'full',
  });
};

// Track form completion
export const trackFormCompletion = (config: any) => {
  const totalQuestions = config.sections?.reduce((sum: number, section: any) => sum + section.questionCount, 0) || 0;
  const subjects = config.subjects?.join(', ') || 'Not specified';

  trackEvent('form_completion', {
    total_questions: totalQuestions,
    subjects: subjects,
    institution_name: config.institutionName || 'Not specified',
    grade: config.grade || 'Not specified',
    exam_type: config.examType || 'Not specified',
  });
};

// Track app start
export const trackAppStart = () => {
  trackEvent('app_start', {
    page_title: 'QPCreator Welcome',
    user_agent: navigator.userAgent,
  });
};

// Track error events
export const trackError = (errorType: string, errorMessage?: string) => {
  trackEvent('error_occurred', {
    error_type: errorType,
    error_message: errorMessage || 'Unknown error',
  });
};

// Track community join
export const trackCommunityJoin = () => {
  trackEvent('community_join', {
    community_type: 'WhatsApp',
    action: 'join_teachers_group',
  });
};

// Track page views
export const trackPageView = (pageName: string) => {
  if (typeof window.gtag === 'function') {
    window.gtag('config', import.meta.env.VITE_GA4_MEASUREMENT_ID || 'G-H2CLJV81L3', {
      page_title: pageName,
      page_location: window.location.href,
    });
  }
};

// Enhanced tracking functions for admin insights
export const trackUserActivity = (activity: Omit<UserActivity, 'timestamp' | 'sessionId' | 'userAgent'>) => {
  const fullActivity: UserActivity = {
    ...activity,
    timestamp: new Date(),
    sessionId: getSessionId(),
    userAgent: navigator.userAgent,
  };

  // Store in localStorage for admin dashboard
  try {
    const activities = JSON.parse(localStorage.getItem('userActivities') || '[]');
    activities.push(fullActivity);
    // Keep only last 1000 activities to prevent storage bloat
    if (activities.length > 1000) {
      activities.splice(0, activities.length - 1000);
    }
    localStorage.setItem('userActivities', JSON.stringify(activities));
  } catch (error) {
  }

  // Also track with GA4
  trackEvent('user_activity', {
    activity_type: activity.activityType,
    user_id: activity.userId,
    ...activity.details,
  });
};

export const trackFormStart = (userId: string, userEmail: string, userName: string) => {
  trackUserActivity({
    userId,
    userEmail,
    userName,
    activityType: 'form_start',
    details: {},
  });
};

export const trackFormComplete = (userId: string, userEmail: string, userName: string, formData: any) => {
  trackUserActivity({
    userId,
    userEmail,
    userName,
    activityType: 'form_complete',
    details: {
      formData,
      paperConfig: formData,
      institutionName: formData.institutionName,
      subject: formData.subject,
      className: formData.className,
      board: formData.board,
      topics: formData.topics,
      sections: formData.sections,
      totalMarks: formData.totalMarks,
      questionCount: formData.totalQuestions,
    },
  });
};

export const trackPaperGeneration = (userId: string, userEmail: string, userName: string, paperConfig: any, generationTime: number) => {
  trackUserActivity({
    userId,
    userEmail,
    userName,
    activityType: 'paper_generate',
    details: {
      paperConfig,
      institutionName: paperConfig.institutionName,
      subject: paperConfig.subject,
      className: paperConfig.className,
      board: paperConfig.board,
      topics: paperConfig.topics,
      sections: paperConfig.sections,
      totalMarks: paperConfig.totalMarks,
      questionCount: paperConfig.totalQuestions,
    },
  });
};

export const trackPaperDownload = (userId: string, userEmail: string, userName: string, downloadType: 'PDF' | 'DOCX', paperConfig: any) => {
  trackUserActivity({
    userId,
    userEmail,
    userName,
    activityType: 'paper_download',
    details: {
      downloadType,
      paperConfig,
      institutionName: paperConfig.institutionName,
      subject: paperConfig.subject,
      className: paperConfig.className,
      board: paperConfig.board,
      topics: paperConfig.topics,
      sections: paperConfig.sections,
      totalMarks: paperConfig.totalMarks,
      questionCount: paperConfig.totalQuestions,
    },
  });
};

export const trackPaperSave = (userId: string, userEmail: string, userName: string, paperConfig: any) => {
  trackUserActivity({
    userId,
    userEmail,
    userName,
    activityType: 'paper_save',
    details: {
      downloadType: 'SAVE',
      paperConfig,
      institutionName: paperConfig.institutionName,
      subject: paperConfig.subject,
      className: paperConfig.className,
      board: paperConfig.board,
      topics: paperConfig.topics,
      sections: paperConfig.sections,
      totalMarks: paperConfig.totalMarks,
      questionCount: paperConfig.totalQuestions,
    },
  });
};

export const trackQuestionRegenerationEnhanced = (userId: string, userEmail: string, userName: string, sectionName: string, questionIndex: number, difficulty: number, reason?: string) => {
  trackUserActivity({
    userId,
    userEmail,
    userName,
    activityType: 'question_regenerate',
    details: {
      sectionName,
      questionIndex,
      difficultyLevel: difficulty,
      regenerationReason: reason,
    },
  });
};

export const trackUserLogin = (userId: string, userEmail: string, userName: string) => {
  trackUserActivity({
    userId,
    userEmail,
    userName,
    activityType: 'login',
    details: {},
  });
};

export const trackUserLogout = (userId: string, userEmail: string, userName: string) => {
  trackUserActivity({
    userId,
    userEmail,
    userName,
    activityType: 'logout',
    details: {},
  });
};

// Helper function to generate session ID
const getSessionId = (): string => {
  let sessionId = sessionStorage.getItem('analyticsSessionId');
  if (!sessionId) {
    sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    sessionStorage.setItem('analyticsSessionId', sessionId);
  }
  return sessionId;
};

// Function to get user activities for admin dashboard
export const getUserActivities = (): UserActivity[] => {
  try {
    return JSON.parse(localStorage.getItem('userActivities') || '[]');
  } catch (error) {
    return [];
  }
};

// Function to clear old activities (call this periodically)
export const clearOldActivities = (daysToKeep: number = 30) => {
  try {
    const activities = getUserActivities();
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

    const filteredActivities = activities.filter((activity: UserActivity) =>
      new Date(activity.timestamp) > cutoffDate
    );

    localStorage.setItem('userActivities', JSON.stringify(filteredActivities));
  } catch (error) {
  }
};

// Export analytics object for easy access
export const analytics = {
  init: initAnalytics,
  trackEvent,
  trackPDFDownload,
  trackDOCXDownload,
  trackQuestionRegeneration,
  trackPaperRegeneration,
  trackFormCompletion,
  trackAppStart,
  trackError,
  trackCommunityJoin,
  trackPageView,
  // Enhanced tracking functions
  trackUserActivity,
  trackFormStart,
  trackFormComplete,
  trackPaperGeneration,
  trackPaperDownload,
  trackPaperSave,
  trackQuestionRegenerationEnhanced,
  trackUserLogin,
  trackUserLogout,
  getUserActivities,
  clearOldActivities,
};

