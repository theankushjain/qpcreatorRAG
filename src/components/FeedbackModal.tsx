import React, { useState } from 'react';
import { X, Star, Send, CheckCircle } from 'lucide-react';
import { Feedback } from '../types';

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (feedback: Omit<Feedback, 'id' | 'timestamp'>) => Promise<void>;
  actionType: 'PDF' | 'DOCX' | 'SAVE';
  paperTitle?: string;
  paperId?: string;
}

const FeedbackModal: React.FC<FeedbackModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  actionType,
  paperTitle,
  paperId
}) => {
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async () => {
    if (rating === 0) {
      alert('Please select a rating before submitting.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        userId: '', // Will be filled by parent
        userName: '', // Will be filled by parent
        userEmail: '', // Will be filled by parent
        paperId,
        paperTitle,
        rating,
        comment: comment.trim(),
        action: actionType,
        resolved: false
      });
      
      setSubmitted(true);
      
      // Auto-close after 2 seconds on successful submission
      setTimeout(() => {
        handleClose();
      }, 2000);
    } catch (error) {

      alert('Failed to submit feedback. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setRating(0);
    setHoveredRating(0);
    setComment('');
    setSubmitted(false);
    onClose();
  };

  const handleSkip = () => {
    handleClose();
  };

  const getActionText = () => {
    switch (actionType) {
      case 'PDF':
        return 'PDF Downloaded Successfully!';
      case 'DOCX':
        return 'DOCX Downloaded Successfully!';
      case 'SAVE':
        return 'Paper Saved Successfully!';
      default:
        return 'Success!';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md transform transition-all animate-fadeIn">
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-600 to-purple-600 p-6 rounded-t-2xl relative">
          <button
            onClick={handleSkip}
            className="absolute top-4 right-4 text-white hover:bg-white/20 rounded-full p-1 transition-colors"
            disabled={isSubmitting}
          >
            <X size={20} />
          </button>
          
          {!submitted ? (
            <>
              <div className="flex items-center justify-center mb-2">
                <CheckCircle className="text-white" size={40} />
              </div>
              <h2 className="text-2xl font-bold text-white text-center">
                {getActionText()}
              </h2>
              <p className="text-indigo-100 text-center mt-2">
                How was your experience?
              </p>
            </>
          ) : (
            <>
              <div className="flex items-center justify-center mb-2">
                <CheckCircle className="text-white" size={40} />
              </div>
              <h2 className="text-2xl font-bold text-white text-center">
                Thank You!
              </h2>
              <p className="text-indigo-100 text-center mt-2">
                Your feedback helps us improve
              </p>
            </>
          )}
        </div>

        {/* Body */}
        <div className="p-6">
          {!submitted ? (
            <>
              {/* Paper Title */}
              {paperTitle && (
                <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-600">Paper:</p>
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {paperTitle}
                  </p>
                </div>
              )}

              {/* Star Rating */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-3 text-center">
                  Rate your experience
                </label>
                <div className="flex justify-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      onMouseEnter={() => setHoveredRating(star)}
                      onMouseLeave={() => setHoveredRating(0)}
                      className="transition-transform hover:scale-110 focus:outline-none"
                      disabled={isSubmitting}
                    >
                      <Star
                        size={40}
                        className={`${
                          star <= (hoveredRating || rating)
                            ? 'fill-yellow-400 text-yellow-400'
                            : 'text-gray-300'
                        } transition-colors`}
                      />
                    </button>
                  ))}
                </div>
                {rating > 0 && (
                  <p className="text-center mt-2 text-sm text-gray-600">
                    {rating === 5 && '⭐ Excellent!'}
                    {rating === 4 && '😊 Great!'}
                    {rating === 3 && '👍 Good!'}
                    {rating === 2 && '😐 Could be better'}
                    {rating === 1 && '😞 Needs improvement'}
                  </p>
                )}
              </div>

              {/* Comment Field */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Share your thoughts (optional)
                </label>
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Tell us what you liked or what could be improved..."
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none text-sm"
                  rows={4}
                  maxLength={500}
                  disabled={isSubmitting}
                />
                <p className="text-xs text-gray-500 mt-1 text-right">
                  {comment.length}/500 characters
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3">
                <button
                  onClick={handleSkip}
                  className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                  disabled={isSubmitting}
                >
                  Skip
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={rating === 0 || isSubmitting}
                  className={`flex-1 px-4 py-3 rounded-lg font-medium transition-all flex items-center justify-center gap-2 ${
                    rating === 0 || isSubmitting
                      ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                      : 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white hover:from-indigo-700 hover:to-purple-700 shadow-lg hover:shadow-xl'
                  }`}
                >
                  {isSubmitting ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <>
                      <Send size={18} />
                      <span>Submit Feedback</span>
                    </>
                  )}
                </button>
              </div>
            </>
          ) : (
            <div className="text-center py-8">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-4">
                <CheckCircle className="text-green-600" size={32} />
              </div>
              <p className="text-gray-700 text-lg">
                Your feedback has been recorded!
              </p>
              <p className="text-gray-500 text-sm mt-2">
                We appreciate you taking the time to help us improve.
              </p>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: scale(0.95);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
        .animate-fadeIn {
          animation: fadeIn 0.2s ease-out;
        }
      `}</style>
    </div>
  );
};

export default FeedbackModal;

