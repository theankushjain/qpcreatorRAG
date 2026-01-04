import React, { useState, useEffect } from 'react';
import { collection, getDocs, query, orderBy, doc, deleteDoc, Timestamp, limit, startAfter, QueryDocumentSnapshot, getCountFromServer } from 'firebase/firestore';
import { db } from '../config/firebase';
import {
  Star,
  Trash2,
  MessageSquare,
  Calendar,
  User,
  FileText,
  Filter,
  Download,
  Save,
  RefreshCw,
  ExternalLink,
  BookOpen
} from 'lucide-react';

interface FeedbackData {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  paperId?: string;
  paperTitle?: string;
  subject?: string;
  className?: string;
  rating: number;
  comment: string;
  action: 'PDF' | 'DOCX' | 'SAVE';
  timestamp: Timestamp;
}

const AdminFeedbacks: React.FC = () => {
  const [feedbacks, setFeedbacks] = useState<FeedbackData[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [ratingFilter, setRatingFilter] = useState<number | null>(null);
  const [actionFilter, setActionFilter] = useState<string | null>(null);
  const [commentFilter, setCommentFilter] = useState<'all' | 'with-text'>('all');
  const [lastVisible, setLastVisible] = useState<QueryDocumentSnapshot | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const FEEDBACKS_PER_PAGE = 20;

  const fetchFeedbacks = async (isLoadMore = false) => {
    try {
      if (isLoadMore) {
        setLoadingMore(true);
      } else {
        setLoading(true);
        setHasMore(true);
        setLastVisible(null);
      }

      const feedbacksRef = collection(db, 'feedbacks');

      // Fetch total count if not loading more
      if (!isLoadMore) {
        const countSnapshot = await getCountFromServer(feedbacksRef);
        setTotalCount(countSnapshot.data().count);
      }

      let feedbacksQuery = query(
        feedbacksRef,
        orderBy('timestamp', 'desc'),
        limit(FEEDBACKS_PER_PAGE)
      );

      if (isLoadMore && lastVisible) {
        feedbacksQuery = query(
          feedbacksRef,
          orderBy('timestamp', 'desc'),
          startAfter(lastVisible),
          limit(FEEDBACKS_PER_PAGE)
        );
      }

      const snapshot = await getDocs(feedbacksQuery);

      if (snapshot.empty) {
        setHasMore(false);
        if (!isLoadMore) setFeedbacks([]);
        return;
      }

      const feedbacksData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as FeedbackData[];

      setLastVisible(snapshot.docs[snapshot.docs.length - 1]);
      setHasMore(snapshot.docs.length === FEEDBACKS_PER_PAGE);

      if (isLoadMore) {
        setFeedbacks(prev => [...prev, ...feedbacksData]);
      } else {
        setFeedbacks(feedbacksData);
      }
    } catch (error) {
      console.error('Error fetching feedbacks:', error);
      alert('Failed to load feedbacks');
    } finally {
      setLoading(false);
      setLoadingMore(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchFeedbacks();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchFeedbacks();
  };

  const handleDelete = async (feedbackId: string) => {
    if (!window.confirm('Are you sure you want to delete this feedback?')) return;

    try {
      await deleteDoc(doc(db, 'feedbacks', feedbackId));
      setFeedbacks(prev => prev.filter(fb => fb.id !== feedbackId));
    } catch (error) {
      console.error('Error deleting feedback:', error);
      alert('Failed to delete feedback');
    }
  };

  const handleViewPaper = (paperId: string) => {
    // Open the paper in a new tab or navigate to it
    // Assuming papers tab in admin dashboard can show specific paper
    window.open(`#paper-${paperId}`, '_blank');
  };

  const getFilteredFeedbacks = () => {
    return feedbacks.filter(fb => {

      // Rating filter
      if (ratingFilter !== null && fb.rating !== ratingFilter) return false;

      // Action filter
      if (actionFilter && fb.action !== actionFilter) return false;

      // Comment filter
      if (commentFilter === 'with-text' && (!fb.comment || fb.comment.trim() === '')) return false;

      return true;
    });
  };

  const filteredFeedbacks = getFilteredFeedbacks();

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'PDF':
        return <Download size={16} className="text-red-500" />;
      case 'DOCX':
        return <Download size={16} className="text-blue-500" />;
      case 'SAVE':
        return <Save size={16} className="text-green-500" />;
      default:
        return <FileText size={16} />;
    }
  };

  const getActionBadgeColor = (action: string) => {
    switch (action) {
      case 'PDF':
        return 'bg-red-100 text-red-700';
      case 'DOCX':
        return 'bg-blue-100 text-blue-700';
      case 'SAVE':
        return 'bg-green-100 text-green-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const stats = {
    total: totalCount,
    averageRating: feedbacks.length > 0
      ? (feedbacks.reduce((sum, fb) => sum + fb.rating, 0) / feedbacks.length).toFixed(1)
      : '0.0'
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <RefreshCw className="animate-spin mx-auto mb-4 text-indigo-600" size={32} />
          <p className="text-gray-600">Loading feedbacks...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900">User Feedbacks</h2>
          <p className="text-sm text-gray-600 mt-1">Manage and review user feedback</p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 w-full sm:w-auto"
        >
          <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center gap-3 text-left">
            <div className="p-2 bg-indigo-100 rounded-lg flex-shrink-0">
              <MessageSquare className="text-indigo-600" size={20} />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm text-gray-600 truncate">Total Feedbacks</p>
              <p className="text-xl sm:text-2xl font-bold text-gray-900">{stats.total}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center gap-3 text-left">
            <div className="p-2 bg-purple-100 rounded-lg flex-shrink-0">
              <Star className="text-purple-600" size={20} />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm text-gray-600 truncate">Avg Rating</p>
              <p className="text-xl sm:text-2xl font-bold text-gray-900">{stats.averageRating}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <div className="flex items-center gap-2 mb-3">
          <Filter size={16} className="text-gray-600" />
          <h3 className="font-semibold text-gray-900">Filters</h3>
        </div>

        <div className="flex flex-wrap gap-4">

          {/* Rating Filter */}
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setRatingFilter(null)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${ratingFilter === null
                ? 'bg-indigo-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
            >
              All Ratings
            </button>
            {[5, 4, 3, 2, 1].map(rating => (
              <button
                key={rating}
                onClick={() => setRatingFilter(rating)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1 ${ratingFilter === rating
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
              >
                {rating} <Star size={12} fill="currentColor" />
              </button>
            ))}
          </div>

          {/* Action Filter */}
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setActionFilter(null)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${actionFilter === null
                ? 'bg-indigo-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
            >
              All Actions
            </button>
            {['PDF', 'DOCX', 'SAVE'].map(action => (
              <button
                key={action}
                onClick={() => setActionFilter(action)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${actionFilter === action
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
              >
                {action}
              </button>
            ))}
          </div>

          {/* Comment Filter */}
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setCommentFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${commentFilter === 'all'
                ? 'bg-indigo-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
            >
              All Feedback
            </button>
            <button
              onClick={() => setCommentFilter('with-text')}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1 ${commentFilter === 'with-text'
                ? 'bg-indigo-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
            >
              <MessageSquare size={14} />
              With Comments
            </button>
          </div>
        </div>
      </div>

      {/* Feedbacks List */}
      {filteredFeedbacks.length === 0 ? (
        <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
          <MessageSquare className="mx-auto mb-4 text-gray-400" size={48} />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No feedbacks found</h3>
          <p className="text-gray-600">
            {ratingFilter !== null || actionFilter !== null || commentFilter !== 'all'
              ? 'Try adjusting your filters'
              : 'No user feedbacks have been submitted yet'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredFeedbacks.map(feedback => (
            <div
              key={feedback.id}
              className="bg-white rounded-lg border border-gray-200 p-4 sm:p-6 hover:shadow-md transition-shadow overflow-hidden"
            >
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-2 flex-wrap">
                    {/* User Info */}
                    <div className="flex items-center gap-2 min-w-0 max-w-full">
                      <User size={16} className="text-gray-400 flex-shrink-0" />
                      <span className="font-semibold text-gray-900 truncate">{feedback.userName}</span>
                      <span className="text-gray-400 hidden sm:inline">•</span>
                      <span className="text-sm text-gray-600 truncate block sm:inline">{feedback.userEmail}</span>
                    </div>
                  </div>

                  {/* Paper Info */}
                  {feedback.paperTitle && (
                    <div className="flex items-center gap-2 text-sm text-gray-600 mb-2">
                      <FileText size={14} className="flex-shrink-0" />
                      <span className="truncate">{feedback.paperTitle}</span>
                    </div>
                  )}

                  {/* Subject and Class Info */}
                  <div className="flex items-center gap-x-4 gap-y-2 mb-2 flex-wrap">
                    {feedback.subject && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <BookOpen size={14} className="flex-shrink-0" />
                        <span className="font-medium truncate">{feedback.subject}</span>
                        {feedback.className && (
                          <>
                            <span className="text-gray-400">•</span>
                            <span>Class {feedback.className}</span>
                          </>
                        )}
                      </div>
                    )}

                    {/* View Paper Link */}
                    {feedback.paperId && (
                      <button
                        onClick={() => handleViewPaper(feedback.paperId!)}
                        className="flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-800 hover:underline transition-colors"
                      >
                        <ExternalLink size={14} className="flex-shrink-0" />
                        View Paper
                      </button>
                    )}
                  </div>

                  {/* Date */}
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <Calendar size={14} className="flex-shrink-0" />
                    <span>
                      {feedback.timestamp?.toDate().toLocaleString('en-US', {
                        dateStyle: 'medium',
                        timeStyle: 'short'
                      })}
                    </span>
                  </div>
                </div>

                {/* Delete Button - Positioned top right on mobile too but better aligned */}
                <div className="flex justify-end sm:block">
                  <button
                    onClick={() => handleDelete(feedback.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors border border-red-100 sm:border-0"
                    title="Delete feedback"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>

              {/* Rating and Action */}
              <div className="flex items-center gap-4 mb-3">
                {/* Rating */}
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map(star => (
                    <Star
                      key={star}
                      size={18}
                      className={star <= feedback.rating ? 'text-yellow-400' : 'text-gray-300'}
                      fill={star <= feedback.rating ? 'currentColor' : 'none'}
                    />
                  ))}
                  <span className="ml-2 text-sm font-semibold text-gray-700">
                    {feedback.rating}/5
                  </span>
                </div>

                {/* Action Badge */}
                <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${getActionBadgeColor(feedback.action)}`}>
                  {getActionIcon(feedback.action)}
                  {feedback.action}
                </div>
              </div>

              {/* Comment */}
              {feedback.comment && (
                <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                  <div className="flex items-start gap-2">
                    <MessageSquare size={16} className="text-gray-400 mt-0.5" />
                    <p className="text-gray-700 text-sm flex-1">{feedback.comment}</p>
                  </div>
                </div>
              )}
            </div>
          ))}

          {/* Load More Button */}
          {hasMore && feedbacks.length > 0 && (
            <div className="flex justify-center pt-4 pb-8">
              <button
                onClick={() => fetchFeedbacks(true)}
                disabled={loadingMore}
                className="flex items-center gap-2 px-6 py-2.5 bg-white border border-indigo-200 text-indigo-600 font-semibold rounded-lg hover:bg-indigo-50 hover:border-indigo-300 transition-all disabled:opacity-50 shadow-sm"
              >
                {loadingMore ? (
                  <>
                    <RefreshCw size={18} className="animate-spin" />
                    Loading...
                  </>
                ) : (
                  <>
                    <RefreshCw size={18} />
                    Load More Feedbacks
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )
      }
    </div >
  );
};

export default AdminFeedbacks;

