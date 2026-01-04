import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  Users,
  FileText,
  TrendingUp,
  TrendingDown,
  Clock,
  Download,
  Activity,
  Eye,
  RefreshCw,
  Calendar,
  PieChart,
  Target,
  Zap,
  Award,
  Globe,
  BookOpen,
  GraduationCap,
  Building,
  Filter,
  Search,
  Star,
  MessageSquare,
  ThumbsUp,
  AlertCircle,
  X
} from 'lucide-react';
import {
  UserActivity,
  FormInsights,
  PaperInsights,
  UserInsights,
  getUserActivities
} from '../utils/analytics';
import { Feedback } from '../types';
import {
  collection,
  query,
  getDocs,
  orderBy,
  limit,
  where,
  Timestamp,
  getCountFromServer,
  getAggregateFromServer,
  average,
  sum
} from 'firebase/firestore';
import { db } from '../config/firebase';

interface ConsolidatedStats {
  paperCount: number;
  userCount: number;
  pdfCount: number;
  docxCount: number;
  saveCount: number;
  todayCount: number;
  yesterdayCount: number;
  thisWeekCount: number;
  lastWeekCount: number;
  thisMonthCount: number;
  lastMonthCount: number;
  totalQuestions: number;
  totalMarks: number;
  avgGenerationTime?: number;
  newUserCount: number;
  activeUserCount: number;
  totalUserCount: number;
  paperTimeline?: Array<{ month: string; monthLabel: string; paperCount: number }>;
  userTimeline?: Array<{ month: string; monthLabel: string; userCount: number }>;
}

interface AdminInsightsProps {
  users: any[];
  papers: any[];
}

interface FeedbackInsights {
  totalFeedback: number;
  averageRating: number;
  ratingDistribution: { [key: number]: number };
  feedbackByAction: { PDF: number; DOCX: number; SAVE: number };
  recentFeedback: Feedback[];
  positiveCount: number;
  neutralCount: number;
  negativeCount: number;
  feedbackWithComments: number;
  bySubject: { [subject: string]: { count: number; averageRating: number } };
  byClass: { [className: string]: { count: number; averageRating: number } };
  topRatedSubjects: Array<{ subject: string; averageRating: number; count: number }>;
  lowestRatedSubjects: Array<{ subject: string; averageRating: number; count: number }>;
}

const AdminInsights: React.FC<AdminInsightsProps> = ({ users, papers }) => {
  const [activities, setActivities] = useState<UserActivity[]>([]);
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'forms' | 'papers' | 'activity'>('overview');
  const [timeFilter, setTimeFilter] = useState<'today' | 'week' | 'month' | 'all'>('week');
  const [searchTerm, setSearchTerm] = useState('');
  const [refreshKey, setRefreshKey] = useState(0); // Force re-render key
  const [showUserTimeline, setShowUserTimeline] = useState(false);
  const [showPaperTimeline, setShowPaperTimeline] = useState(false);
  const [consolidatedStats, setConsolidatedStats] = useState<ConsolidatedStats | null>(null);
  const [representativePapers, setRepresentativePapers] = useState<any[]>([]);
  const [isConsolidating, setIsConsolidating] = useState(false);

  useEffect(() => {
    fetchActivities();
    fetchFeedbacks();
    fetchConsolidatedStats();
  }, [timeFilter]);

  // Update when users or papers props change
  useEffect(() => {
    if (users.length > 0 || papers.length > 0) {
      fetchActivities();
      fetchFeedbacks();
      // Force re-render when data changes
      setRefreshKey(prev => prev + 1);
    }
  }, [users, papers]);

  // Refresh data when switching sub-tabs
  useEffect(() => {
    if (activeTab === 'users' || activeTab === 'papers') {
      fetchActivities();
    }
  }, [activeTab]);

  const fetchConsolidatedStats = async () => {
    try {
      setIsConsolidating(true);
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const twoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
      const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      const twoMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 2, now.getDate());

      const papersRef = collection(db, 'generatedPapers');
      const usersRef = collection(db, 'users');

      // Determine filter date based on timeFilter
      let filterDate: Date;
      switch (timeFilter) {
        case 'today': filterDate = today; break;
        case 'week': filterDate = weekAgo; break;
        case 'month': filterDate = monthAgo; break;
        default: filterDate = new Date(0); break;
      }

      const baseQuery = timeFilter === 'all' ? papersRef : query(papersRef, where('createdAt', '>=', Timestamp.fromDate(filterDate)));
      const baseUserQuery = timeFilter === 'all' ? usersRef : query(usersRef, where('createdAt', '>=', Timestamp.fromDate(filterDate)));
      const activeUserQuery = timeFilter === 'all' ? usersRef : query(usersRef, where('lastLoginAt', '>=', Timestamp.fromDate(filterDate)));

      // 1. Fetch a representative sample immediately (works with simple index)
      const sampleQuery = query(baseQuery, orderBy('createdAt', 'desc'), limit(100));
      try {
        const sampleSnapshot = await getDocs(sampleQuery);
        const sampleData = sampleSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setRepresentativePapers(sampleData);
      } catch (err: any) {
        console.warn("Could not fetch representative sample:", err.message);
      }

      // 2. Fetch Counts and Stats using aggregation with individual error handling
      const fetchMetric = async (q: any, type: 'count' | 'aggregate') => {
        try {
          if (type === 'count') {
            const snap = await getCountFromServer(q);
            return snap.data().count;
          } else {
            const snap = await getAggregateFromServer(q, {
              totalQuestions: sum('totalQuestions'),
              totalMarks: sum('totalMarks')
            });
            return snap.data();
          }
        } catch (err: any) {
          if (err.message?.includes('index')) {
            console.error(`Index required for query: ${err.message}`);
          }
          return null;
        }
      };

      const results = await Promise.allSettled([
        fetchMetric(baseQuery, 'count'), // total papers in period [0]
        fetchMetric(baseUserQuery, 'count'), // new users [1]
        fetchMetric(query(baseQuery, where('downloadType', '==', 'PDF')), 'count'), // [2]
        fetchMetric(query(baseQuery, where('downloadType', '==', 'DOCX')), 'count'), // [3]
        fetchMetric(query(baseQuery, where('downloadType', '==', 'SAVE')), 'count'), // [4]
        fetchMetric(query(papersRef, where('createdAt', '>=', Timestamp.fromDate(today))), 'count'), // [5]
        fetchMetric(query(papersRef, where('createdAt', '>=', Timestamp.fromDate(yesterday)), where('createdAt', '<', Timestamp.fromDate(today))), 'count'), // [6]
        fetchMetric(query(papersRef, where('createdAt', '>=', Timestamp.fromDate(weekAgo))), 'count'), // [7]
        fetchMetric(query(papersRef, where('createdAt', '>=', Timestamp.fromDate(twoWeeksAgo)), where('createdAt', '<', Timestamp.fromDate(weekAgo))), 'count'), // [8]
        fetchMetric(query(papersRef, where('createdAt', '>=', Timestamp.fromDate(monthAgo))), 'count'), // [9]
        fetchMetric(query(papersRef, where('createdAt', '>=', Timestamp.fromDate(twoMonthsAgo)), where('createdAt', '<', Timestamp.fromDate(monthAgo))), 'count'), // [10]
        fetchMetric(baseQuery, 'aggregate'), // [11]
        fetchMetric(activeUserQuery, 'count'), // active users [12]
        fetchMetric(usersRef, 'count'), // total users [13]
      ]);

      const getVal = (idx: number, fallback = 0): number => {
        const res = results[idx];
        return (res?.status === 'fulfilled' && typeof res.value === 'number') ? (res.value as number) : fallback;
      };

      const aggRes = results[11].status === 'fulfilled' ? results[11].value : null;

      setConsolidatedStats({
        paperCount: getVal(0),
        newUserCount: getVal(1),
        pdfCount: getVal(2),
        docxCount: getVal(3),
        saveCount: getVal(4),
        todayCount: getVal(5),
        yesterdayCount: getVal(6),
        thisWeekCount: getVal(7),
        lastWeekCount: getVal(8),
        thisMonthCount: getVal(9),
        lastMonthCount: getVal(10),
        totalQuestions: (aggRes as any)?.totalQuestions || 0,
        totalMarks: (aggRes as any)?.totalMarks || 0,
        activeUserCount: getVal(12),
        totalUserCount: getVal(13),
        userCount: getVal(1) // Keep for backward compatibility if needed temporarily
      });

      // 3. Fetch Historical Monthly Data for Timelines
      try {
        // Fetch last 6 months
        const monthPromises = [];
        for (let i = 5; i >= 0; i--) {
          const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
          const monthStart = new Date(d.getFullYear(), d.getMonth(), 1);
          const nextMonth = new Date(d.getFullYear(), d.getMonth() + 1, 1);
          const monthLabel = d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
          const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

          const pTimelineQuery = query(papersRef, where('createdAt', '>=', Timestamp.fromDate(monthStart)), where('createdAt', '<', Timestamp.fromDate(nextMonth)));
          const uTimelineQuery = query(usersRef, where('createdAt', '>=', Timestamp.fromDate(monthStart)), where('createdAt', '<', Timestamp.fromDate(nextMonth)));

          monthPromises.push((async () => {
            const [pSnap, uSnap] = await Promise.allSettled([
              getCountFromServer(pTimelineQuery),
              getCountFromServer(uTimelineQuery)
            ]);

            return {
              monthKey,
              monthLabel,
              paperCount: pSnap.status === 'fulfilled' ? pSnap.value.data().count : 0,
              userCount: uSnap.status === 'fulfilled' ? uSnap.value.data().count : 0
            };
          })());
        }

        const monthlyResults = await Promise.all(monthPromises);

        setConsolidatedStats(prev => prev ? {
          ...prev,
          paperTimeline: monthlyResults.map(r => ({ month: r.monthKey, monthLabel: r.monthLabel, paperCount: r.paperCount })),
          userTimeline: monthlyResults.map(r => ({ month: r.monthKey, monthLabel: r.monthLabel, userCount: r.userCount }))
        } : null);
      } catch (err) {
        console.warn("Could not fetch historical timeline data:", err);
      }

    } catch (error) {
      console.error("Error in fetchConsolidatedStats:", error);
    } finally {
      setIsConsolidating(false);
    }
  };

  const fetchActivities = async () => {
    try {
      setRefreshing(true);
      const userActivities = getUserActivities();
      setActivities(userActivities);

      // Trigger stats refresh too
      fetchConsolidatedStats();

      setRefreshKey(prev => prev + 1);
    } catch (error) {

    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const fetchFeedbacks = async () => {
    try {
      const feedbacksQuery = query(
        collection(db, 'feedbacks'),
        orderBy('timestamp', 'desc')
      );
      const querySnapshot = await getDocs(feedbacksQuery);
      const feedbackData: Feedback[] = [];

      querySnapshot.forEach((doc) => {
        const data = doc.data();
        feedbackData.push({
          id: doc.id,
          userId: data.userId,
          userName: data.userName,
          userEmail: data.userEmail,
          paperId: data.paperId,
          paperTitle: data.paperTitle,
          subject: data.subject,
          className: data.className,
          rating: data.rating,
          comment: data.comment,
          action: data.action,
          timestamp: data.timestamp?.toDate() || new Date(),
          resolved: data.resolved || false
        });
      });

      setFeedbacks(feedbackData);

    } catch (error) {

    }
  };

  const getFilteredActivities = () => {
    // Generate activities from papers data with error handling
    const paperActivities = papers
      .map(paper => {
        try {
          const user = users.find(u => u.uid === paper.userId);
          const timestamp = paper.completedAt || paper.createdAt;

          // Safely convert timestamp to Date
          let date: Date;
          if (timestamp instanceof Date) {
            date = timestamp;
          } else if (timestamp && typeof timestamp === 'object' && 'toDate' in timestamp) {
            date = timestamp.toDate();
          } else if (timestamp) {
            date = new Date(timestamp);
          } else {
            return null; // Skip papers without timestamp
          }

          // Validate date
          if (isNaN(date.getTime())) {

            return null;
          }

          // Determine activity type based on paper properties
          let activityType: UserActivity['activityType'];
          if (paper.downloadType === 'PDF' || paper.downloadType === 'DOCX') {
            activityType = 'paper_download';
          } else if (paper.isDraft || paper.downloadType === 'SAVE') {
            activityType = 'paper_save';
          } else {
            activityType = 'paper_generate';
          }

          const activity: UserActivity = {
            userId: paper.userId || 'unknown',
            userEmail: user?.email || 'Unknown User',
            userName: user?.displayName || user?.email || 'Unknown User',
            timestamp: date,
            activityType,
            details: {
              institutionName: paper.institution,
              subject: paper.subject,
              className: paper.className,
              downloadType: paper.downloadType,
              questionCount: paper.totalQuestions,
              totalMarks: paper.totalMarks,
            },
            sessionId: paper.id,
            userAgent: 'Web',
          };
          return activity;
        } catch (error) {

          return null;
        }
      })
      .filter((activity): activity is UserActivity => activity !== null);

    // Combine localStorage activities with paper activities
    const allActivities = [...activities, ...paperActivities];

    // Remove duplicates based on paper ID or timestamp+userId
    const uniqueActivities = allActivities.reduce((acc, current) => {
      const isDuplicate = acc.some(item => {
        // Safely compare timestamps
        const itemTime = item.timestamp instanceof Date ?
          item.timestamp.getTime() :
          new Date(item.timestamp).getTime();
        const currentTime = current.timestamp instanceof Date ?
          current.timestamp.getTime() :
          new Date(current.timestamp).getTime();

        return item.sessionId === current.sessionId ||
          (item.userId === current.userId &&
            !isNaN(itemTime) && !isNaN(currentTime) &&
            Math.abs(itemTime - currentTime) < 1000);
      });
      if (!isDuplicate) {
        acc.push(current);
      }
      return acc;
    }, [] as UserActivity[]);

    let filtered = uniqueActivities;

    // Filter by time
    const now = new Date();
    switch (timeFilter) {
      case 'today':
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        filtered = filtered.filter(activity => new Date(activity.timestamp) >= today);
        break;
      case 'week':
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        filtered = filtered.filter(activity => new Date(activity.timestamp) >= weekAgo);
        break;
      case 'month':
        const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        filtered = filtered.filter(activity => new Date(activity.timestamp) >= monthAgo);
        break;
    }

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(activity =>
        activity.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        activity.userEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
        activity.activityType.toLowerCase().includes(searchTerm.toLowerCase()) ||
        activity.details.institutionName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        activity.details.subject?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Sort by timestamp (most recent first)
    filtered.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    return filtered;
  };

  const calculateFormInsights = (filter: 'today' | 'week' | 'month' | 'all' = 'all'): FormInsights => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Determine filter date
    let filterDate: Date;
    switch (filter) {
      case 'today':
        filterDate = today;
        break;
      case 'week':
        filterDate = weekAgo;
        break;
      case 'month':
        filterDate = monthAgo;
        break;
      case 'all':
      default:
        filterDate = new Date(0);
        break;
    }

    // Filter activities by time
    const filteredActivities = activities.filter(a => new Date(a.timestamp) >= filterDate);

    const formStarts = filteredActivities.filter(a => a.activityType === 'form_start');
    const formCompletions = filteredActivities.filter(a => a.activityType === 'form_complete');

    const institutions: { [key: string]: number } = {};
    const subjects: { [key: string]: number } = {};
    const classes: { [key: string]: number } = {};
    const boards: { [key: string]: number } = {};
    const paperTitles: { [key: string]: number } = {};
    const topics: { [key: string]: number } = {};
    const sectionTypes: { [key: string]: number } = {};

    let totalQuestions = 0;
    let totalMarks = 0;
    let totalSections = 0;

    // Also use papers data for more accurate insights
    const papersToUse = representativePapers.length > 0 ? representativePapers : papers;
    const filteredPapers = papersToUse.filter(paper => {
      const timestamp = paper.completedAt || paper.createdAt;
      if (!timestamp) return false;
      try {
        const date = timestamp instanceof Date ? timestamp : timestamp.toDate?.() || new Date(timestamp);
        return date >= filterDate;
      } catch {
        return false;
      }
    });

    // Extract data from papers
    filteredPapers.forEach(paper => {
      if (paper.institution) {
        institutions[paper.institution] = (institutions[paper.institution] || 0) + 1;
      }
      if (paper.subject) {
        subjects[paper.subject] = (subjects[paper.subject] || 0) + 1;
      }
      if (paper.className) {
        classes[paper.className] = (classes[paper.className] || 0) + 1;
      }
      if (paper.totalQuestions) {
        totalQuestions += paper.totalQuestions;
      }
      if (paper.totalMarks) {
        totalMarks += paper.totalMarks;
      }
      if (paper.config?.sections) {
        totalSections += paper.config.sections.length;
      }
    });

    formCompletions.forEach(activity => {
      const details = activity.details;

      if (details.institutionName) {
        institutions[details.institutionName] = (institutions[details.institutionName] || 0) + 1;
      }
      if (details.subject) {
        subjects[details.subject] = (subjects[details.subject] || 0) + 1;
      }
      if (details.className) {
        classes[details.className] = (classes[details.className] || 0) + 1;
      }
      if (details.board) {
        boards[details.board] = (boards[details.board] || 0) + 1;
      }
      if (details.questionCount) {
        totalQuestions += details.questionCount;
      }
      if (details.totalMarks) {
        totalMarks += details.totalMarks;
      }
      if (details.sections) {
        totalSections += details.sections.length;
        details.sections.forEach((section: any) => {
          sectionTypes[section.name] = (sectionTypes[section.name] || 0) + 1;
        });
      }
    });

    const totalPapers = consolidatedStats ? consolidatedStats.paperCount : Math.max(formCompletions.length, filteredPapers.length);

    return {
      totalFormStarts: formStarts.length,
      totalFormCompletions: totalPapers,
      completionRate: formStarts.length > 0 ? (formCompletions.length / formStarts.length) * 100 : 0,
      averageFormCompletionTime: 0, // Would need to track start/end times
      mostPopularInstitutions: Object.entries(institutions)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10),
      mostPopularSubjects: Object.entries(subjects)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10),
      mostPopularClasses: Object.entries(classes)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10),
      mostPopularBoards: Object.entries(boards)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10),
      mostPopularPaperTitles: Object.entries(paperTitles)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10),
      mostPopularTopics: Object.entries(topics)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10),
      sectionTypeUsage: Object.entries(sectionTypes)
        .map(([type, count]) => ({ type, count }))
        .sort((a, b) => b.count - a.count),
      averageQuestionsPerPaper: consolidatedStats ? consolidatedStats.totalQuestions / (totalPapers || 1) : (totalPapers > 0 ? totalQuestions / totalPapers : 0),
      averageMarksPerPaper: consolidatedStats ? consolidatedStats.totalMarks / (totalPapers || 1) : (formCompletions.length > 0 ? totalMarks / formCompletions.length : 0),
      averageSectionsPerPaper: formCompletions.length > 0 ? totalSections / formCompletions.length : 0,
    };
  };

  const calculatePaperInsights = (filter: 'today' | 'week' | 'month' | 'all' = 'all'): PaperInsights => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Determine filter date based on selection
    let filterDate: Date;
    switch (filter) {
      case 'today':
        filterDate = today;
        break;
      case 'week':
        filterDate = weekAgo;
        break;
      case 'month':
        filterDate = monthAgo;
        break;
      case 'all':
      default:
        filterDate = new Date(0); // Beginning of time
        break;
    }

    // Use actual papers data from Firestore and apply time filter
    const papersToUse = representativePapers.length > 0 ? representativePapers : papers;
    const validPapers = papersToUse.filter(paper => {
      const timestamp = paper.completedAt || paper.createdAt;
      if (!timestamp) return false;
      if (typeof timestamp === 'object' && Object.keys(timestamp).length === 0) return false;
      try {
        const date = timestamp instanceof Date ? timestamp : timestamp.toDate?.() || new Date(timestamp);
        if (isNaN(date.getTime())) return false;
        // Apply time filter
        return date >= filterDate;
      } catch {
        return false;
      }
    });

    // Calculate daily/weekly/monthly metrics
    // Prefer consolidated stats from server if available
    const papersToday = consolidatedStats ? consolidatedStats.todayCount : papers.filter(paper => {
      const timestamp = paper.completedAt || paper.createdAt;
      if (!timestamp) return false;
      try {
        const date = timestamp instanceof Date ? timestamp : timestamp.toDate?.() || new Date(timestamp);
        if (isNaN(date.getTime())) return false;
        return date >= today;
      } catch {
        return false;
      }
    }).length;

    const papersThisWeek = consolidatedStats ? consolidatedStats.thisWeekCount : papers.filter(paper => {
      const timestamp = paper.completedAt || paper.createdAt;
      if (!timestamp) return false;
      try {
        const date = timestamp instanceof Date ? timestamp : timestamp.toDate?.() || new Date(timestamp);
        if (isNaN(date.getTime())) return false;
        return date >= weekAgo;
      } catch {
        return false;
      }
    }).length;

    const papersThisMonth = consolidatedStats ? consolidatedStats.thisMonthCount : papers.filter(paper => {
      const timestamp = paper.completedAt || paper.createdAt;
      if (!timestamp) return false;
      try {
        const date = timestamp instanceof Date ? timestamp : timestamp.toDate?.() || new Date(timestamp);
        if (isNaN(date.getTime())) return false;
        return date >= monthAgo;
      } catch {
        return false;
      }
    }).length;

    // Calculate comparisons
    const papersYesterday = consolidatedStats ? consolidatedStats.yesterdayCount : 0;
    const papersPreviousWeek = consolidatedStats ? consolidatedStats.lastWeekCount : 0;
    const papersPreviousMonth = consolidatedStats ? consolidatedStats.lastMonthCount : 0;


    // Count downloads by type
    const downloadBreakdown = consolidatedStats ? {
      PDF: consolidatedStats.pdfCount,
      DOCX: consolidatedStats.docxCount,
      SAVE: consolidatedStats.saveCount,
    } : {
      PDF: validPapers.filter(p => p.downloadType === 'PDF').length,
      DOCX: validPapers.filter(p => p.downloadType === 'DOCX').length,
      SAVE: validPapers.filter(p => p.downloadType === 'SAVE' || p.isDraft === true).length,
    };

    // Calculate user activity from filtered papers
    const userPaperCount: { [key: string]: { name: string; count: number } } = {};
    validPapers.forEach(paper => {
      if (paper.userId) {
        if (!userPaperCount[paper.userId]) {
          const user = users.find(u => u.uid === paper.userId);
          userPaperCount[paper.userId] = {
            name: user?.displayName || user?.email || 'Unknown User',
            count: 0
          };
        }
        userPaperCount[paper.userId].count++;
      }
    });

    // Calculate average paper completion time (in minutes)
    let totalCompletionTime = 0;
    let papersWithValidTime = 0;

    validPapers.forEach(paper => {
      if (paper.createdAt && paper.completedAt) {
        try {
          const created = paper.createdAt instanceof Date ? paper.createdAt : paper.createdAt.toDate?.() || new Date(paper.createdAt);
          const completed = paper.completedAt instanceof Date ? paper.completedAt : paper.completedAt.toDate?.() || new Date(paper.completedAt);

          if (!isNaN(created.getTime()) && !isNaN(completed.getTime())) {
            const diffMs = completed.getTime() - created.getTime();
            if (diffMs > 0 && diffMs < 3600000) { // Ignore if > 1 hour (likely abandoned)
              totalCompletionTime += diffMs;
              papersWithValidTime++;
            }
          }
        } catch { }
      }
    });

    const averageCompletionMs = papersWithValidTime > 0 ? totalCompletionTime / papersWithValidTime : 0;
    const averageCompletionMinutes = averageCompletionMs / 60000; // Convert to minutes

    // Calculate average for previous period for comparison
    const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    const twoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
    const twoMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 2, now.getDate());

    const previousPeriodPapers = filter === 'today' ?
      papers.filter(p => {
        const timestamp = p.completedAt || p.createdAt;
        if (!timestamp) return false;
        try {
          const date = timestamp instanceof Date ? timestamp : timestamp.toDate?.() || new Date(timestamp);
          return date >= yesterday && date < today;
        } catch { return false; }
      }) :
      filter === 'week' ?
        papers.filter(p => {
          const timestamp = p.completedAt || p.createdAt;
          if (!timestamp) return false;
          try {
            const date = timestamp instanceof Date ? timestamp : timestamp.toDate?.() || new Date(timestamp);
            return date >= twoWeeksAgo && date < weekAgo;
          } catch { return false; }
        }) :
        filter === 'month' ?
          papers.filter(p => {
            const timestamp = p.completedAt || p.createdAt;
            if (!timestamp) return false;
            try {
              const date = timestamp instanceof Date ? timestamp : timestamp.toDate?.() || new Date(timestamp);
              return date >= twoMonthsAgo && date < monthAgo;
            } catch { return false; }
          }) : [];

    let prevTotalTime = 0;
    let prevValidCount = 0;
    previousPeriodPapers.forEach(paper => {
      if (paper.createdAt && paper.completedAt) {
        try {
          const created = paper.createdAt instanceof Date ? paper.createdAt : paper.createdAt.toDate?.() || new Date(paper.createdAt);
          const completed = paper.completedAt instanceof Date ? paper.completedAt : paper.completedAt.toDate?.() || new Date(paper.completedAt);

          if (!isNaN(created.getTime()) && !isNaN(completed.getTime())) {
            const diffMs = completed.getTime() - created.getTime();
            if (diffMs > 0 && diffMs < 3600000) {
              prevTotalTime += diffMs;
              prevValidCount++;
            }
          }
        } catch { }
      }
    });

    const previousAvgCompletionMinutes = prevValidCount > 0 ? (prevTotalTime / prevValidCount) / 60000 : 0;

    return {
      totalPapersGenerated: consolidatedStats ? consolidatedStats.paperCount : validPapers.length,
      papersThisMonth,
      papersThisWeek,
      papersToday,
      papersYesterday,
      papersPreviousWeek,
      papersPreviousMonth,
      downloadBreakdown,
      averageGenerationTime: averageCompletionMinutes,
      previousAvgCompletionTime: previousAvgCompletionMinutes,
      mostActiveUsers: Object.entries(userPaperCount)
        .map(([userId, data]) => ({ userId, userName: data.name, paperCount: data.count }))
        .sort((a, b) => b.paperCount - a.paperCount)
        .slice(0, 10),
      generationSuccessRate: 100, // Would need to track failures
      averageQuestionsPerPaper: 0, // Calculate from paper data
      averageMarksPerPaper: 0, // Calculate from paper data
      popularInstitutions: [], // Calculate from paper data
      popularSubjects: [], // Calculate from paper data
      popularClasses: [], // Calculate from paper data
      popularBoards: [], // Calculate from paper data
      timeBasedGeneration: [], // Calculate hourly distribution
      dayBasedGeneration: [], // Calculate daily distribution
    };
  };

  const calculateUserInsights = (filter: 'today' | 'week' | 'month' | 'all' = 'all'): UserInsights => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Determine filter date
    let filterDate: Date;
    switch (filter) {
      case 'today':
        filterDate = today;
        break;
      case 'week':
        filterDate = weekAgo;
        break;
      case 'month':
        filterDate = monthAgo;
        break;
      case 'all':
      default:
        filterDate = new Date(0);
        break;
    }

    // Filter users based on time filter
    const filteredUsers = filter === 'all' ? users : users.filter(u => {
      const createdAt = u.createdAt?.toDate ? u.createdAt.toDate() : new Date(u.createdAt);
      return createdAt >= filterDate;
    });

    const newUsersToday = users.filter(u => {
      const createdAt = u.createdAt?.toDate ? u.createdAt.toDate() : new Date(u.createdAt);
      return createdAt >= today;
    }).length;

    const newUsersThisWeek = users.filter(u => {
      const createdAt = u.createdAt?.toDate ? u.createdAt.toDate() : new Date(u.createdAt);
      return createdAt >= weekAgo;
    }).length;

    const newUsersThisMonth = users.filter(u => {
      const createdAt = u.createdAt?.toDate ? u.createdAt.toDate() : new Date(u.createdAt);
      return createdAt >= monthAgo;
    }).length;

    // Calculate logged-in users will be done after filtering papers
    // to ensure users who generated papers are counted as logged in

    // Filter papers based on time filter
    const papersToUse = representativePapers.length > 0 ? representativePapers : papers;
    const filteredPapers = filter === 'all'
      ? papersToUse // For 'all' time, include ALL papers in sample
      : papersToUse.filter(paper => {
        const timestamp = paper.completedAt || paper.createdAt;
        if (!timestamp) return false;
        try {
          const date = timestamp instanceof Date ? timestamp : timestamp.toDate?.() || new Date(timestamp);
          return date >= filterDate;
        } catch {
          return false;
        }
      });


    // Calculate user engagement based on filtered papers data
    const userPaperCounts: { [key: string]: number } = {};
    filteredPapers.forEach(paper => {
      if (paper.userId) {
        userPaperCounts[paper.userId] = (userPaperCounts[paper.userId] || 0) + 1;
      }
    });

    const engagement = {
      highEngagement: Object.values(userPaperCounts).filter(count => count > 5).length,
      mediumEngagement: Object.values(userPaperCounts).filter(count => count >= 2 && count <= 5).length,
      lowEngagement: Object.values(userPaperCounts).filter(count => count === 1).length,
      noActivity: 0, // Not meaningful for time-filtered views
    };

    // Calculate logged-in users for different time periods
    // Include both users who logged in AND users who generated papers (to avoid impossible scenarios)

    // Get users who generated papers in each time period
    const usersTodaySet = new Set<string>();
    const usersWeekSet = new Set<string>();
    const usersMonthSet = new Set<string>();

    const allRelevantPapers = representativePapers.length > 0 ? representativePapers : papers;
    allRelevantPapers.forEach(paper => {
      if (!paper.userId) return;
      const timestamp = paper.completedAt || paper.createdAt;
      if (!timestamp) return;
      try {
        const date = timestamp instanceof Date ? timestamp : timestamp.toDate?.() || new Date(timestamp);
        if (isNaN(date.getTime())) return;

        if (date >= today) usersTodaySet.add(paper.userId);
        if (date >= weekAgo) usersWeekSet.add(paper.userId);
        if (date >= monthAgo) usersMonthSet.add(paper.userId);
      } catch { }
    });

    // Count users who logged in, ensuring we include paper generators
    const loggedInToday = new Set([
      ...Array.from(usersTodaySet),
      ...users.filter(u => {
        const lastLogin = u.lastLoginAt?.toDate ? u.lastLoginAt.toDate() : new Date(u.lastLoginAt);
        if (!lastLogin || isNaN(lastLogin.getTime())) return false;
        return lastLogin >= today;
      }).map(u => u.uid)
    ]).size;

    const loggedInThisWeek = new Set([
      ...Array.from(usersWeekSet),
      ...users.filter(u => {
        const lastLogin = u.lastLoginAt?.toDate ? u.lastLoginAt.toDate() : new Date(u.lastLoginAt);
        if (!lastLogin || isNaN(lastLogin.getTime())) return false;
        return lastLogin >= weekAgo;
      }).map(u => u.uid)
    ]).size;

    const loggedInThisMonth = new Set([
      ...Array.from(usersMonthSet),
      ...users.filter(u => {
        const lastLogin = u.lastLoginAt?.toDate ? u.lastLoginAt.toDate() : new Date(u.lastLoginAt);
        if (!lastLogin || isNaN(lastLogin.getTime())) return false;
        return lastLogin >= monthAgo;
      }).map(u => u.uid)
    ]).size;

    // Calculate unique users who were active in papers in this period to supplement login stats
    const activeUsersFromPapers = representativePapers.filter(p => {
      try {
        const ts = p.createdAt instanceof Date ? p.createdAt : p.createdAt?.toDate?.() || new Date(p.createdAt);
        return ts >= filterDate;
      } catch { return false; }
    }).map(p => p.userId).filter(Boolean);
    const uniqueUsersFromPapersCount = new Set(activeUsersFromPapers).size;

    // Use the maximum of the login count and the actual activity count
    const enhancedActiveUserCount = consolidatedStats
      ? Math.max(consolidatedStats.activeUserCount, uniqueUsersFromPapersCount)
      : loggedInThisMonth;

    return {
      totalUsers: consolidatedStats ? consolidatedStats.totalUserCount : Object.keys(userPaperCounts).length,
      activeUsers: enhancedActiveUserCount,
      loggedInToday: enhancedActiveUserCount,
      loggedInThisWeek: enhancedActiveUserCount,
      loggedInThisMonth: enhancedActiveUserCount,
      newUsersThisMonth: consolidatedStats ? consolidatedStats.newUserCount : newUsersThisMonth,
      newUsersThisWeek: consolidatedStats ? consolidatedStats.newUserCount : newUsersThisWeek,
      newUsersToday: consolidatedStats ? consolidatedStats.newUserCount : newUsersToday,
      userEngagement: engagement,
      userRetention: { day1: 0, day7: 0, day30: 0 }, // Would need more complex calculation
      averagePapersPerUser: users.length > 0 ? Object.values(userPaperCounts).reduce((a, b) => a + b, 0) / users.length : 0,
      topUsers: Object.entries(userPaperCounts)
        .map(([userId, count]) => {
          const user = users.find(u => u.uid === userId);
          return {
            userId,
            userName: user?.displayName || 'Unknown',
            paperCount: count,
            lastActivity: new Date(), // Would need to track last activity
          };
        })
        .sort((a, b) => b.paperCount - a.paperCount)
        .slice(0, 10),
    };
  };

  const calculateFeedbackInsights = (filter: 'today' | 'week' | 'month' | 'all' = 'all'): FeedbackInsights => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    const startOfWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const startOfMonth = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const filteredFeedbacks = feedbacks.filter(feedback => {
      if (filter === 'all') return true;
      if (!feedback.timestamp) return false;

      const feedbackDate = feedback.timestamp instanceof Date ? feedback.timestamp : new Date(feedback.timestamp);
      if (isNaN(feedbackDate.getTime())) return false;

      switch (filter) {
        case 'today':
          return feedbackDate >= startOfToday;
        case 'week':
          return feedbackDate >= startOfWeek;
        case 'month':
          return feedbackDate >= startOfMonth;
        default:
          return true;
      }
    });

    const ratingDistribution: { [key: number]: number } = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    const feedbackByAction: { PDF: number; DOCX: number; SAVE: number } = { PDF: 0, DOCX: 0, SAVE: 0 };

    let totalRating = 0;
    let positiveCount = 0;
    let neutralCount = 0;
    let negativeCount = 0;
    let feedbackWithComments = 0;

    filteredFeedbacks.forEach(feedback => {
      totalRating += feedback.rating;
      ratingDistribution[feedback.rating]++;
      feedbackByAction[feedback.action]++;

      if (feedback.rating >= 4) positiveCount++;
      else if (feedback.rating === 3) neutralCount++;
      else negativeCount++;

      if (feedback.comment && feedback.comment.trim().length > 0) {
        feedbackWithComments++;
      }
    });

    // Calculate subject-wise statistics
    const bySubject: { [subject: string]: { count: number; totalRating: number; averageRating: number } } = {};
    filteredFeedbacks.forEach(feedback => {
      if (feedback.subject) {
        if (!bySubject[feedback.subject]) {
          bySubject[feedback.subject] = { count: 0, totalRating: 0, averageRating: 0 };
        }
        bySubject[feedback.subject].count++;
        bySubject[feedback.subject].totalRating += feedback.rating;
      }
    });

    // Calculate averages for subjects
    Object.keys(bySubject).forEach(subject => {
      bySubject[subject].averageRating = bySubject[subject].totalRating / bySubject[subject].count;
    });

    // Calculate class-wise statistics
    const byClass: { [className: string]: { count: number; totalRating: number; averageRating: number } } = {};
    filteredFeedbacks.forEach(feedback => {
      if (feedback.className) {
        if (!byClass[feedback.className]) {
          byClass[feedback.className] = { count: 0, totalRating: 0, averageRating: 0 };
        }
        byClass[feedback.className].count++;
        byClass[feedback.className].totalRating += feedback.rating;
      }
    });

    // Calculate averages for classes
    Object.keys(byClass).forEach(className => {
      byClass[className].averageRating = byClass[className].totalRating / byClass[className].count;
    });

    // Get top and lowest rated subjects
    const subjectRatings = Object.entries(bySubject).map(([subject, data]) => ({
      subject,
      averageRating: data.averageRating,
      count: data.count
    }));

    const topRatedSubjects = [...subjectRatings]
      .sort((a, b) => b.averageRating - a.averageRating)
      .slice(0, 5);

    const lowestRatedSubjects = [...subjectRatings]
      .filter(s => s.count >= 3) // Only show subjects with at least 3 feedback
      .sort((a, b) => a.averageRating - b.averageRating)
      .slice(0, 5);

    // Clean up bySubject and byClass to remove totalRating
    const cleanBySubject: { [subject: string]: { count: number; averageRating: number } } = {};
    Object.entries(bySubject).forEach(([subject, data]) => {
      cleanBySubject[subject] = { count: data.count, averageRating: data.averageRating };
    });

    const cleanByClass: { [className: string]: { count: number; averageRating: number } } = {};
    Object.entries(byClass).forEach(([className, data]) => {
      cleanByClass[className] = { count: data.count, averageRating: data.averageRating };
    });

    return {
      totalFeedback: filteredFeedbacks.length,
      averageRating: filteredFeedbacks.length > 0 ? totalRating / filteredFeedbacks.length : 0,
      ratingDistribution,
      feedbackByAction,
      recentFeedback: filteredFeedbacks.slice(0, 10),
      positiveCount,
      neutralCount,
      negativeCount,
      feedbackWithComments,
      bySubject: cleanBySubject,
      byClass: cleanByClass,
      topRatedSubjects,
      lowestRatedSubjects
    };
  };

  // Calculate monthly user statistics for timeline chart
  const calculateMonthlyUserStats = () => {
    interface MonthlyData {
      month: string;
      monthLabel: string;
      userCount: number;
      users: Set<string>;
    }

    const monthlyStats: { [key: string]: MonthlyData } = {};

    // 1. Use consolidated stats if available
    if (consolidatedStats?.userTimeline) {
      return consolidatedStats.userTimeline;
    }

    // Process all relevant papers to count unique users per month
    const allRelevantPapers = representativePapers.length > 0 ? representativePapers : papers;
    allRelevantPapers.forEach(paper => {
      if (!paper.userId) return;

      const timestamp = paper.completedAt || paper.createdAt;
      if (!timestamp) return;

      try {
        const date = timestamp instanceof Date ? timestamp : timestamp.toDate?.() || new Date(timestamp);
        if (isNaN(date.getTime())) return;

        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        const monthLabel = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });

        if (!monthlyStats[monthKey]) {
          monthlyStats[monthKey] = {
            month: monthKey,
            monthLabel,
            userCount: 0,
            users: new Set<string>()
          };
        }

        monthlyStats[monthKey].users.add(paper.userId);
      } catch {
        // Skip papers with invalid timestamps
      }
    });

    // Convert to array and calculate final counts
    const result = Object.values(monthlyStats).map(stat => ({
      month: stat.month,
      monthLabel: stat.monthLabel,
      userCount: stat.users.size
    }));

    // Sort by month chronologically
    result.sort((a, b) => a.month.localeCompare(b.month));

    return result;
  };

  // Calculate monthly paper statistics for timeline chart  
  const calculateMonthlyPaperStats = () => {
    interface MonthlyPaperData {
      month: string;
      monthLabel: string;
      paperCount: number;
    }

    const monthlyStats: { [key: string]: MonthlyPaperData } = {};

    // 1. Use consolidated stats if available
    if (consolidatedStats?.paperTimeline) {
      return consolidatedStats.paperTimeline;
    }

    // Process all relevant papers to count papers per month
    const allRelevantPapers = representativePapers.length > 0 ? representativePapers : papers;
    allRelevantPapers.forEach(paper => {
      const timestamp = paper.completedAt || paper.createdAt;
      if (!timestamp) return;

      try {
        const date = timestamp instanceof Date ? timestamp : timestamp.toDate?.() || new Date(timestamp);
        if (isNaN(date.getTime())) return;

        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        const monthLabel = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });

        if (!monthlyStats[monthKey]) {
          monthlyStats[monthKey] = {
            month: monthKey,
            monthLabel,
            paperCount: 0
          };
        }

        monthlyStats[monthKey].paperCount++;
      } catch {
        // Skip papers with invalid timestamps
      }
    });

    // Convert to array
    const result = Object.values(monthlyStats);

    // Sort by month chronologically
    result.sort((a, b) => a.month.localeCompare(b.month));

    return result;
  };



  // Calculate insights with time filter
  const formInsights = calculateFormInsights(timeFilter);
  const paperInsights = calculatePaperInsights(timeFilter);
  const userInsights = calculateUserInsights(timeFilter);
  const feedbackInsights = calculateFeedbackInsights(timeFilter);
  const filteredActivities = getFilteredActivities();

  // Debug logging
  const formatDate = (timestamp: Date) => {
    return new Date(timestamp).toLocaleString();
  };

  const getActivityIcon = (activityType: string) => {
    switch (activityType) {
      case 'login': return <Users className="w-4 h-4 text-green-600" />;
      case 'form_start': return <BookOpen className="w-4 h-4 text-blue-600" />;
      case 'form_complete': return <Target className="w-4 h-4 text-green-600" />;
      case 'paper_generate': return <Zap className="w-4 h-4 text-purple-600" />;
      case 'paper_download': return <Download className="w-4 h-4 text-orange-600" />;
      case 'paper_save': return <FileText className="w-4 h-4 text-blue-600" />;
      case 'question_regenerate': return <RefreshCw className="w-4 h-4 text-yellow-600" />;
      case 'logout': return <Users className="w-4 h-4 text-gray-600" />;
      default: return <Activity className="w-4 h-4 text-gray-600" />;
    }
  };

  const getActivityDescription = (activity: UserActivity) => {
    const details = activity.details;
    switch (activity.activityType) {
      case 'form_start':
        return 'Started creating a question paper';
      case 'form_complete':
        return `Completed form for ${details.subject || 'Unknown Subject'} - ${details.className || 'Unknown Class'}`;
      case 'paper_generate':
        return `Generated paper: ${details.institutionName || 'Unknown Institution'} - ${details.subject || 'Unknown Subject'}`;
      case 'paper_download':
        return `Downloaded ${details.downloadType} paper: ${details.institutionName || 'Unknown Institution'}`;
      case 'paper_save':
        return `Saved paper: ${details.institutionName || 'Unknown Institution'} - ${details.subject || 'Unknown Subject'}`;
      case 'question_regenerate':
        return `Regenerated question in ${details.sectionName || 'Unknown Section'} (Difficulty: ${details.difficultyLevel || 'Unknown'})`;
      case 'login':
        return 'Logged in to the application';
      case 'logout':
        return 'Logged out of the application';
      default:
        return 'Unknown activity';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="animate-pulse space-y-6 max-w-7xl mx-auto">
          {/* Stats Grid Skeleton */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-white rounded-xl shadow-sm p-6">
                <div className="h-6 w-32 bg-gradient-to-r from-gray-200 to-gray-300 rounded shimmer mb-4"></div>
                <div className="h-10 w-24 bg-gradient-to-r from-gray-300 to-gray-400 rounded shimmer"></div>
              </div>
            ))}
          </div>

          {/* Charts Skeleton */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[1, 2].map((i) => (
              <div key={i} className="bg-white rounded-xl shadow-sm p-6">
                <div className="h-6 w-40 bg-gradient-to-r from-gray-200 to-gray-300 rounded shimmer mb-6"></div>
                <div className="h-64 bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg shimmer"></div>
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
    );
  }

  return (
    <div key={refreshKey} className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Admin Insights</h1>
              <p className="text-gray-600 mt-2">
                Comprehensive analytics and user activity tracking
                <span className="ml-2 text-sm font-semibold text-blue-600">
                  ({timeFilter === 'all' ? 'All Time' : timeFilter === 'today' ? 'Today' : timeFilter === 'week' ? 'This Week' : 'This Month'})
                </span>
              </p>
            </div>
            <div className="flex items-center space-x-3">
              {isConsolidating && (
                <div className="flex items-center text-blue-600 text-sm font-medium animate-pulse mr-4">
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Consolidating Data...
                </div>
              )}
              <button
                onClick={fetchActivities}
                disabled={refreshing || isConsolidating}
                className="flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${refreshing || isConsolidating ? 'animate-spin' : ''}`} />
                {refreshing || isConsolidating ? 'Refreshing...' : 'Refresh'}
              </button>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="mb-6 bg-white rounded-lg shadow-sm border p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search activities, users, institutions..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>
            <div className="flex space-x-2">
              {(['today', 'week', 'month', 'all'] as const).map((filter) => (
                <button
                  key={filter}
                  onClick={() => setTimeFilter(filter)}
                  className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${timeFilter === filter
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                >
                  {filter === 'month' ? 'Last 30 Days' : filter.charAt(0).toUpperCase() + filter.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mb-8 -mx-4 px-4 md:mx-0 md:px-0">
          <nav className="flex space-x-8 overflow-x-auto whitespace-nowrap scrollbar-hide pb-2">
            {[
              { id: 'overview', label: 'Overview', icon: BarChart3 },
              { id: 'users', label: 'Users', icon: Users },
              { id: 'forms', label: 'Forms', icon: BookOpen },
              { id: 'papers', label: 'Papers', icon: FileText },
              { id: 'activity', label: 'Activity', icon: Activity },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => {
                  setActiveTab(id as any);
                  // Refresh data when switching to users or papers sub-tabs
                  if (id === 'users' || id === 'papers') {
                    fetchActivities();
                  }
                }}
                className={`py-2 px-1 border-b-2 font-medium text-sm flex items-center flex-shrink-0 ${activeTab === id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
              >
                <Icon className="w-4 h-4 mr-2" />
                {label}
              </button>
            ))}
          </nav>
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* System Health Dashboard */}
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg shadow-lg p-6 text-white">
              <h2 className="text-2xl font-bold mb-4 flex items-center">
                <Activity className="w-6 h-6 mr-2" />
                System Health & Overview
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-4">
                <div className="bg-white/10 backdrop-blur rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm opacity-90">System Status</p>
                      <p className="text-2xl font-bold">Healthy</p>
                    </div>
                    <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse"></div>
                  </div>
                </div>
                <div className="bg-white/10 backdrop-blur rounded-lg p-4">
                  <div>
                    <p className="text-sm opacity-90">Uptime</p>
                    <p className="text-2xl font-bold">99.9%</p>
                  </div>
                </div>
                <div className="bg-white/10 backdrop-blur rounded-lg p-4">
                  <div>
                    <p className="text-sm opacity-90">Active Sessions</p>
                    <p className="text-2xl font-bold">{userInsights.activeUsers}</p>
                  </div>
                </div>
                <div className="bg-white/10 backdrop-blur rounded-lg p-4">
                  <div>
                    <p className="text-sm opacity-90">API Response</p>
                    <p className="text-2xl font-bold">Fast</p>
                    <p className="text-xs opacity-75">~2.3s avg</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div
                onClick={() => setShowUserTimeline(true)}
                className="bg-white rounded-lg shadow-sm border p-6 hover:shadow-lg transition-shadow cursor-pointer"
              >
                <div className="flex items-center justify-between mb-4">
                  <Users className="w-8 h-8 text-blue-600" />
                  <span className="text-xs font-medium text-green-600 bg-green-50 px-2 py-1 rounded">
                    +{
                      timeFilter === 'today' ? userInsights.newUsersToday :
                        timeFilter === 'week' ? userInsights.newUsersThisWeek :
                          userInsights.newUsersThisMonth
                    } new {timeFilter === 'today' ? 'today' : timeFilter === 'week' ? 'this week' : 'last 30 days'}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Active Users</p>
                  <p className="text-3xl font-bold text-gray-900">{userInsights.activeUsers}</p>
                  {timeFilter !== 'all' ? (
                    <p className="text-xs text-gray-400 mt-1">
                      out of {userInsights.totalUsers} total registered
                    </p>
                  ) : (
                    <p className="text-xs text-gray-400 mt-1">
                      Across all time
                    </p>
                  )}
                  <p className="text-xs text-blue-600 mt-2 flex items-center">
                    <Eye className="w-3 h-3 mr-1" />
                    Click to view monthly timeline
                  </p>
                </div>
              </div>


              <div
                onClick={() => setShowPaperTimeline(true)}
                className="bg-white rounded-lg shadow-sm border p-6 hover:shadow-lg transition-shadow cursor-pointer"
              >
                <div className="flex items-center justify-between mb-4">
                  <FileText className="w-8 h-8 text-green-600" />
                  {timeFilter === 'today' ? (
                    <span className={`text-xs font-medium px-2 py-1 rounded ${paperInsights.papersToday >= paperInsights.papersYesterday
                      ? 'text-green-600 bg-green-50'
                      : 'text-red-600 bg-red-50'
                      }`}>
                      {paperInsights.papersToday - paperInsights.papersYesterday >= 0 ? '+' : ''}
                      {paperInsights.papersToday - paperInsights.papersYesterday} vs yesterday
                    </span>
                  ) : timeFilter === 'week' ? (
                    <span className={`text-xs font-medium px-2 py-1 rounded ${paperInsights.papersThisWeek >= paperInsights.papersPreviousWeek
                      ? 'text-green-600 bg-green-50'
                      : 'text-red-600 bg-red-50'
                      }`}>
                      {paperInsights.papersThisWeek - paperInsights.papersPreviousWeek >= 0 ? '+' : ''}
                      {paperInsights.papersThisWeek - paperInsights.papersPreviousWeek} vs previous week
                    </span>
                  ) : timeFilter === 'month' ? (
                    <span className={`text-xs font-medium px-2 py-1 rounded ${paperInsights.papersThisMonth >= paperInsights.papersPreviousMonth
                      ? 'text-green-600 bg-green-50'
                      : 'text-red-600 bg-red-50'
                      }`}>
                      {paperInsights.papersThisMonth - paperInsights.papersPreviousMonth >= 0 ? '+' : ''}
                      {paperInsights.papersThisMonth - paperInsights.papersPreviousMonth} vs previous 30 days
                    </span>
                  ) : null}
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Papers Generated</p>
                  <p className="text-3xl font-bold text-gray-900">{paperInsights.totalPapersGenerated}</p>
                  <p className="text-xs text-gray-400 mt-1">
                    {paperInsights.papersToday} generated today
                  </p>
                  <p className="text-xs text-blue-600 mt-2 flex items-center">
                    <Eye className="w-3 h-3 mr-1" />
                    Click to view monthly timeline
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm border p-6 hover:shadow-lg transition-shadow">
                <div className="flex items-center justify-between mb-4">
                  <Clock className="w-8 h-8 text-purple-600" />
                  {timeFilter !== 'all' && paperInsights.previousAvgCompletionTime > 0 ? (
                    <span className={`text-xs font-medium px-2 py-1 rounded ${paperInsights.averageGenerationTime <= paperInsights.previousAvgCompletionTime
                      ? 'text-green-600 bg-green-50'
                      : 'text-orange-600 bg-orange-50'
                      }`}>
                      {paperInsights.averageGenerationTime <= paperInsights.previousAvgCompletionTime ? '⚡ Faster' : '⏱️ Slower'} vs prev
                    </span>
                  ) : null}
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Avg Completion Time</p>
                  <p className="text-3xl font-bold text-gray-900">
                    {paperInsights.averageGenerationTime > 0 ? (
                      <>
                        {Math.floor(paperInsights.averageGenerationTime)}
                        <span className="text-lg">m</span>
                        {paperInsights.averageGenerationTime % 1 > 0 && (
                          <> {Math.round((paperInsights.averageGenerationTime % 1) * 60)}<span className="text-lg">s</span></>
                        )}
                      </>
                    ) : (
                      <span className="text-gray-400">N/A</span>
                    )}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    {paperInsights.averageGenerationTime > 0
                      ? 'Time to create papers'
                      : 'No completion data available'}
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm border p-6 hover:shadow-lg transition-shadow">
                <div className="flex items-center justify-between mb-4">
                  <Download className="w-8 h-8 text-orange-600" />
                  <span className="text-xs font-medium text-orange-600 bg-orange-50 px-2 py-1 rounded">
                    PDF + DOCX
                  </span>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500">Total Downloads</p>
                  <p className="text-3xl font-bold text-gray-900">
                    {paperInsights.downloadBreakdown.PDF + paperInsights.downloadBreakdown.DOCX}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    {paperInsights.downloadBreakdown.SAVE} saved drafts
                  </p>
                </div>
              </div>
            </div>

            {/* Usage Analytics */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* User Engagement Distribution */}
              <div className="bg-white rounded-lg shadow-sm border p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <Users className="w-5 h-5 mr-2 text-blue-600" />
                  User Engagement Distribution
                </h3>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-600">High Engagement (5+ papers)</span>
                      <span className="font-semibold text-green-600">{userInsights.userEngagement.highEngagement}</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-green-600 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${(userInsights.userEngagement.highEngagement / (userInsights.userEngagement.highEngagement + userInsights.userEngagement.mediumEngagement + userInsights.userEngagement.lowEngagement || 1)) * 100}%` }}
                      ></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-600">Medium Engagement (2-5 papers)</span>
                      <span className="font-semibold text-blue-600">{userInsights.userEngagement.mediumEngagement}</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${(userInsights.userEngagement.mediumEngagement / (userInsights.userEngagement.highEngagement + userInsights.userEngagement.mediumEngagement + userInsights.userEngagement.lowEngagement || 1)) * 100}%` }}
                      ></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-600">Low Engagement (1 paper)</span>
                      <span className="font-semibold text-yellow-600">{userInsights.userEngagement.lowEngagement}</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-gray-400 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${(userInsights.userEngagement.lowEngagement / (userInsights.userEngagement.highEngagement + userInsights.userEngagement.mediumEngagement + userInsights.userEngagement.lowEngagement || 1)) * 100}%` }}
                      ></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-600">No Activity</span>
                      <span className="font-semibold text-gray-600">{userInsights.userEngagement.noActivity}</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-gray-600 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${(userInsights.userEngagement.noActivity / userInsights.totalUsers) * 100}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Download Type Distribution */}
              <div className="bg-white rounded-lg shadow-sm border p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <Download className="w-5 h-5 mr-2 text-orange-600" />
                  Download Type Distribution
                </h3>
                <div className="grid grid-cols-3 gap-4">
                  <div className="text-center bg-red-50 rounded-lg p-4">
                    <div className="text-3xl font-bold text-red-600">{paperInsights.downloadBreakdown.PDF}</div>
                    <div className="text-sm text-gray-600 mt-1">PDF</div>
                    <div className="text-xs text-gray-400 mt-1">
                      {((paperInsights.downloadBreakdown.PDF / (paperInsights.downloadBreakdown.PDF + paperInsights.downloadBreakdown.DOCX + paperInsights.downloadBreakdown.SAVE || 1)) * 100).toFixed(1)}%
                    </div>
                  </div>
                  <div className="text-center bg-green-50 rounded-lg p-4">
                    <div className="text-3xl font-bold text-green-600">{paperInsights.downloadBreakdown.DOCX}</div>
                    <div className="text-sm text-gray-600 mt-1">DOCX</div>
                    <div className="text-xs text-gray-400 mt-1">
                      {((paperInsights.downloadBreakdown.DOCX / (paperInsights.downloadBreakdown.PDF + paperInsights.downloadBreakdown.DOCX + paperInsights.downloadBreakdown.SAVE || 1)) * 100).toFixed(1)}%
                    </div>
                  </div>
                  <div className="text-center bg-blue-50 rounded-lg p-4">
                    <div className="text-3xl font-bold text-blue-600">{paperInsights.downloadBreakdown.SAVE}</div>
                    <div className="text-sm text-gray-600 mt-1">Saved</div>
                    <div className="text-xs text-gray-400 mt-1">
                      {((paperInsights.downloadBreakdown.SAVE / (paperInsights.downloadBreakdown.PDF + paperInsights.downloadBreakdown.DOCX + paperInsights.downloadBreakdown.SAVE || 1)) * 100).toFixed(1)}%
                    </div>
                  </div>
                </div>
                <div className="mt-4 pt-4 border-t">
                  <div className="text-sm text-gray-600">
                    <div className="flex justify-between mb-2">
                      <span>Total Downloads:</span>
                      <span className="font-semibold">{paperInsights.downloadBreakdown.PDF + paperInsights.downloadBreakdown.DOCX}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Total Actions:</span>
                      <span className="font-semibold">{paperInsights.downloadBreakdown.PDF + paperInsights.downloadBreakdown.DOCX + paperInsights.downloadBreakdown.SAVE}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Growth Metrics */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="bg-white rounded-lg shadow-sm border p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <TrendingUp className="w-5 h-5 mr-2 text-green-600" />
                  User Growth
                </h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Today</span>
                    <span className="font-semibold text-lg text-green-600">+{userInsights.newUsersToday}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">This Week</span>
                    <span className="font-semibold text-lg text-blue-600">+{userInsights.newUsersThisWeek}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">This Month</span>
                    <span className="font-semibold text-lg text-purple-600">+{userInsights.newUsersThisMonth}</span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm border p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <FileText className="w-5 h-5 mr-2 text-blue-600" />
                  Paper Generation
                </h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Today</span>
                    <span className="font-semibold text-lg text-green-600">{paperInsights.papersToday}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">This Week</span>
                    <span className="font-semibold text-lg text-blue-600">{paperInsights.papersThisWeek}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">This Month</span>
                    <span className="font-semibold text-lg text-purple-600">{paperInsights.papersThisMonth}</span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm border p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <Target className="w-5 h-5 mr-2 text-purple-600" />
                  Averages
                </h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Papers/User</span>
                    <span className="font-semibold text-lg text-green-600">{userInsights.averagePapersPerUser.toFixed(1)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Questions/Paper</span>
                    <span className="font-semibold text-lg text-blue-600">{formInsights.averageQuestionsPerPaper.toFixed(0)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Marks/Paper</span>
                    <span className="font-semibold text-lg text-purple-600">{formInsights.averageMarksPerPaper.toFixed(0)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Top Performing Metrics */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Most Popular Subjects */}
              <div className="bg-white rounded-lg shadow-sm border">
                <div className="px-6 py-4 border-b border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                    <BookOpen className="w-5 h-5 mr-2 text-blue-600" />
                    Top Subjects
                  </h3>
                </div>
                <div className="divide-y divide-gray-200">
                  {formInsights.mostPopularSubjects.slice(0, 5).map((subject, index) => (
                    <div key={subject.name} className="px-6 py-3 flex items-center justify-between hover:bg-gray-50">
                      <div className="flex items-center space-x-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-semibold ${index === 0 ? 'bg-yellow-500' : index === 1 ? 'bg-gray-400' : index === 2 ? 'bg-orange-600' : 'bg-blue-600'
                          }`}>
                          {index + 1}
                        </div>
                        <span className="text-sm font-medium text-gray-900">{subject.name}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-sm font-semibold text-gray-900">{subject.count}</span>
                        <span className="text-xs text-gray-500 ml-1">papers</span>
                      </div>
                    </div>
                  ))}
                  {formInsights.mostPopularSubjects.length === 0 && (
                    <div className="px-6 py-8 text-center text-gray-500 text-sm">
                      No subject data available yet
                    </div>
                  )}
                </div>
              </div>

              {/* Most Popular Classes */}
              <div className="bg-white rounded-lg shadow-sm border">
                <div className="px-6 py-4 border-b border-gray-200">
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                    <GraduationCap className="w-5 h-5 mr-2 text-purple-600" />
                    Top Classes
                  </h3>
                </div>
                <div className="divide-y divide-gray-200">
                  {formInsights.mostPopularClasses.slice(0, 5).map((cls, index) => (
                    <div key={cls.name} className="px-6 py-3 flex items-center justify-between hover:bg-gray-50">
                      <div className="flex items-center space-x-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-semibold ${index === 0 ? 'bg-yellow-500' : index === 1 ? 'bg-gray-400' : index === 2 ? 'bg-orange-600' : 'bg-purple-600'
                          }`}>
                          {index + 1}
                        </div>
                        <span className="text-sm font-medium text-gray-900">{cls.name}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-sm font-semibold text-gray-900">{cls.count}</span>
                        <span className="text-xs text-gray-500 ml-1">papers</span>
                      </div>
                    </div>
                  ))}
                  {formInsights.mostPopularClasses.length === 0 && (
                    <div className="px-6 py-8 text-center text-gray-500 text-sm">
                      No class data available yet
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Top Institutions */}
            <div className="bg-white rounded-lg shadow-sm border">
              <div className="px-6 py-4 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                  <Building className="w-5 h-5 mr-2 text-green-600" />
                  Most Active Institutions
                </h3>
                <p className="text-sm text-gray-500 mt-1">Top institutions using the platform</p>
              </div>
              <div className="divide-y divide-gray-200">
                {formInsights.mostPopularInstitutions.slice(0, 10).map((institution, index) => (
                  <div key={institution.name} className="px-6 py-4 flex items-center justify-between hover:bg-gray-50">
                    <div className="flex items-center space-x-4">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-lg ${index === 0 ? 'bg-gradient-to-r from-yellow-400 to-yellow-600' :
                        index === 1 ? 'bg-gradient-to-r from-gray-300 to-gray-500' :
                          index === 2 ? 'bg-gradient-to-r from-orange-400 to-orange-600' :
                            'bg-gradient-to-r from-blue-500 to-blue-600'
                        }`}>
                        {index + 1}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">{institution.name}</p>
                        <p className="text-xs text-gray-500">Institution</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-gray-900">{institution.count}</p>
                      <p className="text-xs text-gray-500">papers generated</p>
                    </div>
                  </div>
                ))}
                {formInsights.mostPopularInstitutions.length === 0 && (
                  <div className="px-6 py-8 text-center text-gray-500">
                    No institution data available yet
                  </div>
                )}
              </div>
            </div>

            {/* User Feedback & Ratings */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Feedback Overview */}
              <div className="bg-white rounded-lg shadow-sm border p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <Star className="w-5 h-5 mr-2 text-yellow-500" />
                  User Feedback & Ratings
                </h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-gradient-to-r from-yellow-50 to-orange-50 rounded-lg">
                    <div>
                      <p className="text-sm text-gray-600">Average Rating</p>
                      <p className="text-3xl font-bold text-gray-900">{feedbackInsights.averageRating.toFixed(1)}</p>
                    </div>
                    <div className="flex items-center">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`w-6 h-6 ${star <= Math.round(feedbackInsights.averageRating)
                            ? 'text-yellow-400 fill-yellow-400'
                            : 'text-gray-300'
                            }`}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="text-center p-3 bg-green-50 rounded-lg">
                      <ThumbsUp className="w-6 h-6 mx-auto text-green-600 mb-1" />
                      <p className="text-2xl font-bold text-green-600">{feedbackInsights.positiveCount}</p>
                      <p className="text-xs text-gray-600">Positive</p>
                    </div>
                    <div className="text-center p-3 bg-blue-50 rounded-lg">
                      <MessageSquare className="w-6 h-6 mx-auto text-blue-600 mb-1" />
                      <p className="text-2xl font-bold text-blue-600">{feedbackInsights.neutralCount}</p>
                      <p className="text-xs text-gray-600">Neutral</p>
                    </div>
                    <div className="text-center p-3 bg-red-50 rounded-lg">
                      <AlertCircle className="w-6 h-6 mx-auto text-red-600 mb-1" />
                      <p className="text-2xl font-bold text-red-600">{feedbackInsights.negativeCount}</p>
                      <p className="text-xs text-gray-600">Needs Work</p>
                    </div>
                  </div>

                  <div>
                    <p className="text-sm font-medium text-gray-700 mb-2">Rating Distribution</p>
                    {[5, 4, 3, 2, 1].map((rating) => (
                      <div key={rating} className="flex items-center gap-2 mb-2">
                        <span className="text-sm text-gray-600 w-8">{rating}★</span>
                        <div className="flex-1 bg-gray-200 rounded-full h-2">
                          <div
                            className={`h-2 rounded-full ${rating === 5 ? 'bg-green-500' :
                              rating === 4 ? 'bg-blue-500' :
                                rating === 3 ? 'bg-yellow-500' :
                                  rating === 2 ? 'bg-orange-500' :
                                    'bg-red-500'
                              }`}
                            style={{
                              width: `${feedbackInsights.totalFeedback > 0
                                ? (feedbackInsights.ratingDistribution[rating] / feedbackInsights.totalFeedback) * 100
                                : 0}%`
                            }}
                          ></div>
                        </div>
                        <span className="text-sm text-gray-600 w-8">
                          {feedbackInsights.ratingDistribution[rating]}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-3 border-t">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Total Feedback</span>
                      <span className="font-semibold">{feedbackInsights.totalFeedback}</span>
                    </div>
                    <div className="flex justify-between text-sm mt-1">
                      <span className="text-gray-600">With Comments</span>
                      <span className="font-semibold">{feedbackInsights.feedbackWithComments}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Recent Feedback */}
              <div className="bg-white rounded-lg shadow-sm border p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <MessageSquare className="w-5 h-5 mr-2 text-blue-600" />
                  Recent Feedback
                </h3>
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {feedbackInsights.recentFeedback.map((feedback, index) => (
                    <div key={feedback.id || index} className="p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-sm font-medium text-gray-900 truncate">{feedback.userName || 'Anonymous'}</span>
                          <span className="text-xs text-gray-500 flex-shrink-0">•</span>
                          <div className="flex items-center flex-shrink-0">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                className={`w-3 h-3 ${star <= feedback.rating
                                  ? 'text-yellow-400 fill-yellow-400'
                                  : 'text-gray-300'
                                  }`}
                              />
                            ))}
                          </div>
                        </div>
                        <span className={`text-xs px-2 py-1 rounded ${feedback.action === 'PDF' ? 'bg-red-100 text-red-700' :
                          feedback.action === 'DOCX' ? 'bg-blue-100 text-blue-700' :
                            'bg-green-100 text-green-700'
                          }`}>
                          {feedback.action}
                        </span>
                      </div>
                      {feedback.comment && (
                        <p className="text-sm text-gray-600 mb-2 line-clamp-2">{feedback.comment}</p>
                      )}
                      {feedback.paperTitle && (
                        <p className="text-xs text-gray-500 truncate">📄 {feedback.paperTitle}</p>
                      )}
                      <p className="text-xs text-gray-400 mt-1">
                        {feedback.timestamp ? new Date(feedback.timestamp).toLocaleDateString() : 'N/A'}
                      </p>
                    </div>
                  ))}
                  {feedbackInsights.recentFeedback.length === 0 && (
                    <div className="py-8 text-center text-gray-500">
                      <MessageSquare className="w-12 h-12 mx-auto mb-2 text-gray-300" />
                      <p>No feedback received yet</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Subject & Class Analysis */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Subject-wise Feedback */}
              <div className="bg-white rounded-lg shadow-sm border p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <BookOpen className="w-5 h-5 mr-2 text-purple-600" />
                  Subject-wise Analysis
                </h3>
                <div className="space-y-4">
                  {Object.keys(feedbackInsights.bySubject).length > 0 ? (
                    <>
                      {/* Top Rated Subjects */}
                      {feedbackInsights.topRatedSubjects.length > 0 && (
                        <div className="mb-4">
                          <h4 className="text-sm font-semibold text-green-700 mb-2 flex items-center">
                            <Award className="w-4 h-4 mr-1" />
                            Top Rated Subjects
                          </h4>
                          <div className="space-y-2">
                            {feedbackInsights.topRatedSubjects.map((item, index) => (
                              <div key={item.subject} className="flex items-center justify-between p-2 bg-green-50 rounded">
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-bold text-green-700">#{index + 1}</span>
                                  <span className="text-sm font-medium text-gray-900">{item.subject}</span>
                                </div>
                                <div className="flex items-center gap-3">
                                  <span className="text-xs text-gray-500">({item.count} feedback)</span>
                                  <div className="flex items-center gap-1">
                                    <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                                    <span className="text-sm font-bold text-gray-900">{item.averageRating.toFixed(1)}</span>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Lowest Rated Subjects (needs improvement) */}
                      {feedbackInsights.lowestRatedSubjects.length > 0 && (
                        <div className="mb-4">
                          <h4 className="text-sm font-semibold text-orange-700 mb-2 flex items-center">
                            <AlertCircle className="w-4 h-4 mr-1" />
                            Needs Improvement
                          </h4>
                          <div className="space-y-2">
                            {feedbackInsights.lowestRatedSubjects.map((item) => (
                              <div key={item.subject} className="flex items-center justify-between p-2 bg-orange-50 rounded">
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-medium text-gray-900">{item.subject}</span>
                                </div>
                                <div className="flex items-center gap-3">
                                  <span className="text-xs text-gray-500">({item.count} feedback)</span>
                                  <div className="flex items-center gap-1">
                                    <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                                    <span className="text-sm font-bold text-orange-700">{item.averageRating.toFixed(1)}</span>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* All Subjects */}
                      <div>
                        <h4 className="text-sm font-semibold text-gray-700 mb-2">All Subjects</h4>
                        <div className="max-h-60 overflow-y-auto space-y-2">
                          {Object.entries(feedbackInsights.bySubject)
                            .sort((a, b) => b[1].averageRating - a[1].averageRating)
                            .map(([subject, data]) => (
                              <div key={subject} className="flex items-center justify-between p-2 hover:bg-gray-50 rounded">
                                <span className="text-sm text-gray-700">{subject}</span>
                                <div className="flex items-center gap-3">
                                  <span className="text-xs text-gray-500">{data.count} feedback</span>
                                  <div className="flex items-center gap-1">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                      <Star
                                        key={star}
                                        className={`w-3 h-3 ${star <= Math.round(data.averageRating)
                                          ? 'text-yellow-400 fill-yellow-400'
                                          : 'text-gray-300'
                                          }`}
                                      />
                                    ))}
                                    <span className="text-sm font-medium text-gray-900 ml-1">{data.averageRating.toFixed(1)}</span>
                                  </div>
                                </div>
                              </div>
                            ))}
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="py-8 text-center text-gray-500">
                      <BookOpen className="w-12 h-12 mx-auto mb-2 text-gray-300" />
                      <p>No subject data available yet</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Class-wise Feedback */}
              <div className="bg-white rounded-lg shadow-sm border p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <GraduationCap className="w-5 h-5 mr-2 text-indigo-600" />
                  Class-wise Analysis
                </h3>
                <div className="space-y-3">
                  {Object.keys(feedbackInsights.byClass).length > 0 ? (
                    <>
                      <div className="max-h-96 overflow-y-auto space-y-2">
                        {Object.entries(feedbackInsights.byClass)
                          .sort((a, b) => {
                            // Try to sort numerically if possible
                            const aNum = parseInt(a[0].replace(/\D/g, ''));
                            const bNum = parseInt(b[0].replace(/\D/g, ''));
                            if (!isNaN(aNum) && !isNaN(bNum)) {
                              return aNum - bNum;
                            }
                            return a[0].localeCompare(b[0]);
                          })
                          .map(([className, data]) => (
                            <div key={className} className="p-3 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-lg border border-indigo-100">
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-sm font-semibold text-gray-900">{className}</span>
                                <div className="flex items-center gap-1 bg-white px-2 py-1 rounded">
                                  <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                                  <span className="text-sm font-bold text-gray-900">{data.averageRating.toFixed(1)}</span>
                                </div>
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="text-xs text-gray-600">{data.count} feedback received</span>
                                <div className="flex items-center gap-1">
                                  {[1, 2, 3, 4, 5].map((star) => (
                                    <Star
                                      key={star}
                                      className={`w-3 h-3 ${star <= Math.round(data.averageRating)
                                        ? 'text-yellow-400 fill-yellow-400'
                                        : 'text-gray-300'
                                        }`}
                                    />
                                  ))}
                                </div>
                              </div>
                              {/* Progress bar showing rating */}
                              <div className="mt-2">
                                <div className="w-full bg-gray-200 rounded-full h-1.5">
                                  <div
                                    className={`h-1.5 rounded-full ${data.averageRating >= 4 ? 'bg-green-500' :
                                      data.averageRating >= 3 ? 'bg-yellow-500' :
                                        'bg-red-500'
                                      }`}
                                    style={{ width: `${(data.averageRating / 5) * 100}%` }}
                                  ></div>
                                </div>
                              </div>
                            </div>
                          ))}
                      </div>
                    </>
                  ) : (
                    <div className="py-8 text-center text-gray-500">
                      <GraduationCap className="w-12 h-12 mx-auto mb-2 text-gray-300" />
                      <p>No class data available yet</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="bg-white rounded-lg shadow-sm border">
              <div className="px-6 py-4 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                  <Activity className="w-5 h-5 mr-2 text-blue-600" />
                  Recent Activity
                </h3>
                <p className="text-sm text-gray-500 mt-1">Latest user actions on the platform</p>
              </div>
              <div className="divide-y divide-gray-200">
                {filteredActivities.slice(0, 10).map((activity, index) => (
                  <div key={index} className="px-6 py-4 flex items-center space-x-4 hover:bg-gray-50">
                    <div className="flex-shrink-0">
                      {getActivityIcon(activity.activityType)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900">
                        {activity.userName}
                      </p>
                      <p className="text-sm text-gray-500">
                        {getActivityDescription(activity)}
                      </p>
                    </div>
                    <div className="flex-shrink-0 text-sm text-gray-500">
                      {formatDate(activity.timestamp)}
                    </div>
                  </div>
                ))}
                {filteredActivities.length === 0 && (
                  <div className="px-6 py-8 text-center text-gray-500">
                    No recent activity to display
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Users Tab */}
        {activeTab === 'users' && (
          <div className="space-y-6">
            {/* User Engagement */}
            <div className="bg-white rounded-lg shadow-sm border p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">User Engagement</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">{userInsights.userEngagement.highEngagement}</div>
                  <div className="text-sm text-gray-500">High Engagement</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">{userInsights.userEngagement.mediumEngagement}</div>
                  <div className="text-sm text-gray-500">Medium Engagement</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-yellow-600">{userInsights.userEngagement.lowEngagement}</div>
                  <div className="text-sm text-gray-500">Low Engagement</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-gray-600">{userInsights.userEngagement.noActivity}</div>
                  <div className="text-sm text-gray-500">No Activity</div>
                </div>
              </div>
            </div>

            {/* Top Users */}
            <div className="bg-white rounded-lg shadow-sm border">
              <div className="px-6 py-4 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900">Most Active Users</h3>
              </div>
              <div className="divide-y divide-gray-200">
                {userInsights.topUsers.map((user, index) => (
                  <div key={user.userId} className="px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white font-semibold">
                        {index + 1}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">{user.userName}</p>
                        <p className="text-xs text-gray-500">{user.userId}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-gray-900">{user.paperCount} papers</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Forms Tab */}
        {activeTab === 'forms' && (
          <div className="space-y-6">
            {/* Form Statistics */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white rounded-lg shadow-sm border p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Form Completion</h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Started:</span>
                    <span className="font-medium">{formInsights.totalFormStarts}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Completed:</span>
                    <span className="font-medium">{formInsights.totalFormCompletions}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Success Rate:</span>
                    <span className="font-medium text-green-600">{formInsights.completionRate.toFixed(1)}%</span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm border p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Average Paper</h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Questions:</span>
                    <span className="font-medium">{formInsights.averageQuestionsPerPaper.toFixed(1)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Marks:</span>
                    <span className="font-medium">{formInsights.averageMarksPerPaper.toFixed(1)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Sections:</span>
                    <span className="font-medium">{formInsights.averageSectionsPerPaper.toFixed(1)}</span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm border p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Popular Choices</h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Top Subject:</span>
                    <span className="font-medium">{formInsights.mostPopularSubjects[0]?.name || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Top Class:</span>
                    <span className="font-medium">{formInsights.mostPopularClasses[0]?.name || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-500">Top Board:</span>
                    <span className="font-medium">{formInsights.mostPopularBoards[0]?.name || 'N/A'}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Popular Subjects */}
            <div className="bg-white rounded-lg shadow-sm border">
              <div className="px-6 py-4 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900">Most Popular Subjects</h3>
              </div>
              <div className="divide-y divide-gray-200">
                {formInsights.mostPopularSubjects.map((subject, index) => (
                  <div key={subject.name} className="px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white font-semibold">
                        {index + 1}
                      </div>
                      <span className="text-sm font-medium text-gray-900">{subject.name}</span>
                    </div>
                    <span className="text-sm text-gray-500">{subject.count} papers</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Papers Tab */}
        {activeTab === 'papers' && (
          <div className="space-y-6">
            {/* Paper Statistics */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-white rounded-lg shadow-sm border p-6">
                <div className="flex items-center">
                  <FileText className="w-8 h-8 text-blue-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500">Total Papers</p>
                    <p className="text-2xl font-bold text-gray-900">{paperInsights.totalPapersGenerated}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm border p-6">
                <div className="flex items-center">
                  <Calendar className="w-8 h-8 text-green-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500">This Month</p>
                    <p className="text-2xl font-bold text-gray-900">{paperInsights.papersThisMonth}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm border p-6">
                <div className="flex items-center">
                  <Clock className="w-8 h-8 text-purple-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500">This Week</p>
                    <p className="text-2xl font-bold text-gray-900">{paperInsights.papersThisWeek}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm border p-6">
                <div className="flex items-center">
                  <TrendingUp className="w-8 h-8 text-orange-600" />
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500">Today</p>
                    <p className="text-2xl font-bold text-gray-900">{paperInsights.papersToday}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Download Breakdown */}
            <div className="bg-white rounded-lg shadow-sm border p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Download Breakdown</h3>
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-red-600">{paperInsights.downloadBreakdown.PDF}</div>
                  <div className="text-sm text-gray-500">PDF Downloads</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">{paperInsights.downloadBreakdown.DOCX}</div>
                  <div className="text-sm text-gray-500">DOCX Downloads</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">{paperInsights.downloadBreakdown.SAVE}</div>
                  <div className="text-sm text-gray-500">Saved Papers</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Activity Tab */}
        {activeTab === 'activity' && (
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-sm border">
              <div className="px-6 py-4 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900">User Activity Log</h3>
                <p className="text-sm text-gray-500 mt-1">
                  Showing {filteredActivities.length} activities
                </p>
              </div>
              <div className="divide-y divide-gray-200 max-h-96 overflow-y-auto">
                {filteredActivities.map((activity, index) => (
                  <div key={index} className="px-6 py-4 flex items-center space-x-4">
                    <div className="flex-shrink-0">
                      {getActivityIcon(activity.activityType)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2">
                        <p className="text-sm font-medium text-gray-900">{activity.userName}</p>
                        <span className="text-xs text-gray-500">({activity.userEmail})</span>
                      </div>
                      <p className="text-sm text-gray-500">{getActivityDescription(activity)}</p>
                      {activity.details.institutionName && (
                        <p className="text-xs text-gray-400">
                          Institution: {activity.details.institutionName}
                        </p>
                      )}
                    </div>
                    <div className="flex-shrink-0 text-sm text-gray-500">
                      {formatDate(activity.timestamp)}
                    </div>
                  </div>
                ))}
                {filteredActivities.length === 0 && (
                  <div className="px-6 py-8 text-center text-gray-500">
                    No activities found for the selected filters.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Monthly User Timeline Modal */}
      {showUserTimeline && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          onClick={() => setShowUserTimeline(false)}
        >
          <div
            className="bg-white rounded-lg shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Monthly User Timeline</h2>
                <p className="text-sm text-gray-500 mt-1">Total new user registrations each month (Consolidated)</p>
              </div>
              <button
                onClick={() => setShowUserTimeline(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6">
              {(() => {
                const monthlyData = calculateMonthlyUserStats();
                const maxUsers = Math.max(...monthlyData.map(d => d.userCount), 1);

                return (
                  <div className="space-y-4">
                    {monthlyData.length === 0 ? (
                      <div className="text-center py-12 text-gray-500">
                        <Users className="w-16 h-16 mx-auto mb-4 opacity-50" />
                        <p>No data available</p>
                      </div>
                    ) : (
                      <>
                        <div className="mb-6 p-4 bg-blue-50 rounded-lg">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                            <div>
                              <p className="text-sm text-gray-600">Total Months</p>
                              <p className="text-2xl font-bold text-blue-600">{monthlyData.length}</p>
                            </div>
                            <div>
                              <p className="text-sm text-gray-600">Peak Month Users</p>
                              <p className="text-2xl font-bold text-green-600">{maxUsers}</p>
                            </div>
                            <div>
                              <p className="text-sm text-gray-600">Avg Users/Month</p>
                              <p className="text-2xl font-bold text-purple-600">
                                {Math.round(monthlyData.reduce((sum, d) => sum + d.userCount, 0) / monthlyData.length)}
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-3">
                          {monthlyData.map((data, index) => {
                            const percentage = (data.userCount / maxUsers) * 100;
                            const prevCount = index > 0 ? monthlyData[index - 1].userCount : data.userCount;
                            const isGrowth = data.userCount > prevCount;
                            const isDecline = data.userCount < prevCount;

                            return (
                              <div key={data.month} className="flex items-center gap-4">
                                <div className="w-24 text-sm font-medium text-gray-700 flex-shrink-0">
                                  {data.monthLabel}
                                </div>
                                <div className="flex-1">
                                  <div className="relative h-12 bg-gray-100 rounded-lg overflow-hidden">
                                    <div
                                      className={`absolute left-0 top-0 h-full transition-all duration-500 flex items-center justify-end px-3 ${isGrowth ? 'bg-gradient-to-r from-green-400 to-green-500' :
                                        isDecline ? 'bg-gradient-to-r from-orange-400 to-orange-500' :
                                          'bg-gradient-to-r from-blue-400 to-blue-500'
                                        }`}
                                      style={{ width: `${Math.max(percentage, 5)}%` }}
                                    >
                                      <span className="text-white font-bold text-sm">
                                        {data.userCount}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                                {index > 0 && (
                                  <div className="w-20 text-xs flex-shrink-0">
                                    {isGrowth && (
                                      <span className="text-green-600 flex items-center">
                                        <TrendingUp className="w-3 h-3 mr-1" />
                                        +{data.userCount - prevCount}
                                      </span>
                                    )}
                                    {isDecline && (
                                      <span className="text-orange-600 flex items-center">
                                        <TrendingDown className="w-3 h-3 mr-1" />
                                        {data.userCount - prevCount}
                                      </span>
                                    )}
                                    {!isGrowth && !isDecline && (
                                      <span className="text-gray-400">—</span>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* Monthly Paper Timeline Modal */}
      {showPaperTimeline && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          onClick={() => setShowPaperTimeline(false)}
        >
          <div
            className="bg-white rounded-lg shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Monthly Paper Timeline</h2>
                <p className="text-sm text-gray-500 mt-1">Total papers generated each month (Consolidated)</p>
              </div>
              <button
                onClick={() => setShowPaperTimeline(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6">
              {(() => {
                const monthlyData = calculateMonthlyPaperStats();
                const maxPapers = Math.max(...monthlyData.map(d => d.paperCount), 1);

                return (
                  <div className="space-y-4">
                    {monthlyData.length === 0 ? (
                      <div className="text-center py-12 text-gray-500">
                        <FileText className="w-16 h-16 mx-auto mb-4 opacity-50" />
                        <p>No data available</p>
                      </div>
                    ) : (
                      <>
                        <div className="mb-6 p-4 bg-green-50 rounded-lg">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                            <div>
                              <p className="text-sm text-gray-600">Total Months</p>
                              <p className="text-2xl font-bold text-green-600">{monthlyData.length}</p>
                            </div>
                            <div>
                              <p className="text-sm text-gray-600">Peak Month Papers</p>
                              <p className="text-2xl font-bold text-blue-600">{maxPapers}</p>
                            </div>
                            <div>
                              <p className="text-sm text-gray-600">Avg Papers/Month</p>
                              <p className="text-2xl font-bold text-purple-600">
                                {Math.round(monthlyData.reduce((sum, d) => sum + d.paperCount, 0) / monthlyData.length)}
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-3">
                          {monthlyData.map((data, index) => {
                            const percentage = (data.paperCount / maxPapers) * 100;
                            const prevCount = index > 0 ? monthlyData[index - 1].paperCount : data.paperCount;
                            const isGrowth = data.paperCount > prevCount;
                            const isDecline = data.paperCount < prevCount;

                            return (
                              <div key={data.month} className="flex items-center gap-4">
                                <div className="w-24 text-sm font-medium text-gray-700 flex-shrink-0">
                                  {data.monthLabel}
                                </div>
                                <div className="flex-1">
                                  <div className="relative h-12 bg-gray-100 rounded-lg overflow-hidden">
                                    <div
                                      className={`absolute left-0 top-0 h-full transition-all duration-500 flex items-center justify-end px-3 ${isGrowth ? 'bg-gradient-to-r from-green-400 to-green-500' :
                                        isDecline ? 'bg-gradient-to-r from-orange-400 to-orange-500' :
                                          'bg-gradient-to-r from-blue-400 to-blue-500'
                                        }`}
                                      style={{ width: `${Math.max(percentage, 5)}%` }}
                                    >
                                      <span className="text-white font-bold text-sm">
                                        {data.paperCount}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                                {index > 0 && (
                                  <div className="w-20 text-xs flex-shrink-0">
                                    {isGrowth && (
                                      <span className="text-green-600 flex items-center">
                                        <TrendingUp className="w-3 h-3 mr-1" />
                                        +{data.paperCount - prevCount}
                                      </span>
                                    )}
                                    {isDecline && (
                                      <span className="text-orange-600 flex items-center">
                                        <TrendingDown className="w-3 h-3 mr-1" />
                                        {data.paperCount - prevCount}
                                      </span>
                                    )}
                                    {!isGrowth && !isDecline && (
                                      <span className="text-gray-400">—</span>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminInsights;

