import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Download, RefreshCw, Eye, X, Users, MessageCircle, Save, Star, ThumbsUp, MessageSquare } from 'lucide-react';
import { PaperConfig, GeneratedQuestion, GeneratedPaper, Feedback } from '../types';
import NotificationPopup from './NotificationPopup';
import FeedbackModal from './FeedbackModal';
import { generateUnicodePDF as generatePDF, generateCompressedPDF } from '../services/unicodePDFGenerator';
import { generateDOCX } from '../services/docGenerator';
import QuestionPaper from './QuestionPaper';
import Navbar from './Navbar';
import ShimmerSkeleton from './ShimmerSkeleton';
import AnimatedQuestionCard from './AnimatedQuestionCard';
import BlurRevealCard from './BlurRevealCard';
import { analytics } from '../utils/analytics';
import { useAuth } from '../contexts/AuthContext';
import { collection, addDoc, serverTimestamp, doc, updateDoc, setDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import DownloadVerificationModal from './DownloadVerificationModal';

interface PreviewScreenProps {
  config: PaperConfig;
  onBack: () => void;
  onStartOver: () => void;
  onNavigate?: (page: string) => void;
  onPaperSaved?: () => void;
  existingPaper?: GeneratedPaper; // Add support for existing paper
  openedFrom?: 'form' | 'papers' | 'current-paper'; // Track where the paper was opened from
}

const PreviewScreen: React.FC<PreviewScreenProps> = ({ config, onBack, onStartOver, onNavigate, onPaperSaved, existingPaper, openedFrom = 'form' }) => {
  const { currentUser } = useAuth();
  const [isGenerating, setIsGenerating] = useState(true);
  const [generatedPaper, setGeneratedPaper] = useState<GeneratedPaper | null>(null);
  const [currentSavedPaperId, setCurrentSavedPaperId] = useState<string | null>(existingPaper?.id || null);
  const [showAnswerKey, setShowAnswerKey] = useState(false);
  const [showCommunityPrompt, setShowCommunityPrompt] = useState(false);
  const [pendingDownload, setPendingDownload] = useState<{ type: 'PDF' | 'DOCX'; action: () => void } | null>(null);
  const [isDownloadingPDF, setIsDownloadingPDF] = useState(false);
  const [isDownloadingDOCX, setIsDownloadingDOCX] = useState(false);
  const [isSavingPaper, setIsSavingPaper] = useState(false);
  const [useCompressedPDF, setUseCompressedPDF] = useState(true); // Default to compressed PDF

  const [showDownloadModal, setShowDownloadModal] = useState(false);
  const [pendingDownloadType, setPendingDownloadType] = useState<'PDF' | 'DOCX'>('DOCX');

  const handleDownloadPDFClick = () => {
    setPendingDownloadType('PDF');
    setShowDownloadModal(true);
  };

  const handleDownloadDOCXClick = () => {
    setPendingDownloadType('DOCX');
    setShowDownloadModal(true);
  };

  const executeDownload = () => {
    if (pendingDownloadType === 'PDF') {
      handleDownloadPDF();
    } else {
      handleDownloadDOCX();
    }
  };

  // Notification state
  const [notification, setNotification] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    type: 'success' | 'error';
  }>({
    isOpen: false,
    title: '',
    message: '',
    type: 'success'
  });

  // Feedback modal state
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedbackAction, setFeedbackAction] = useState<'PDF' | 'DOCX' | 'SAVE'>('SAVE');

  // Inline feedback state (for preview screen feedback section)
  const [inlineFeedbackRating, setInlineFeedbackRating] = useState(0);
  const [inlineFeedbackHover, setInlineFeedbackHover] = useState(0);
  const [inlineFeedbackComment, setInlineFeedbackComment] = useState('');
  const [inlineFeedbackSubmitting, setInlineFeedbackSubmitting] = useState(false);
  const [inlineFeedbackSubmitted, setInlineFeedbackSubmitted] = useState(false);

  // Enhanced generation experience state
  const [generationProgress, setGenerationProgress] = useState(0);
  const [sectionProgress, setSectionProgress] = useState<Record<string, { completed: number; total: number; status: 'pending' | 'generating' | 'completed' }>>({});
  const [generationStatus, setGenerationStatus] = useState('Preparing question generation...');
  const [completedSections, setCompletedSections] = useState<string[]>([]);
  const [currentGeneratingSection, setCurrentGeneratingSection] = useState<string>('');

  // Deduplication state
  const [generatedQuestionHashes, setGeneratedQuestionHashes] = useState<Set<string>>(new Set());

  // Stuck question detection
  const [stuckQuestions, setStuckQuestions] = useState<Set<string>>(new Set());
  const [questionTimeouts, setQuestionTimeouts] = useState<Map<string, NodeJS.Timeout>>(new Map());

  // Generation guard to prevent multiple simultaneous generations
  const [isGenerationInProgress, setIsGenerationInProgress] = useState(false);
  const generationInProgressRef = React.useRef(false);

  // Timeout and completion tracking
  const [showTimeoutMessage, setShowTimeoutMessage] = useState(false);
  const [generationCompleted, setGenerationCompleted] = useState(false);
  const [incompleteQuestions, setIncompleteQuestions] = useState<GeneratedQuestion[]>([]);
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  // Resolve canonical question type for a section name
  const resolveTypeForSection = (sectionName?: string, fallback?: string): 'mcq' | 'short' | 'long' | 'competency' | 'assertion-reason' => {
    const name = (sectionName || '').toLowerCase();
    if (name.includes('mcq') || name.includes('multiple choice')) return 'mcq';
    if (name.includes('competency')) return 'competency';
    if (name.includes('assertion') && name.includes('reason')) return 'assertion-reason';
    if (name.includes('long')) return 'long';
    if (name.includes('short')) return 'short';
    // Fallback to existing type if valid
    switch (fallback) {
      case 'mcq':
      case 'short':
      case 'long':
      case 'competency':
      case 'assertion-reason':
        return fallback as any;
      default:
        return 'short';
    }
  };
  const [regeneratingQuestions, setRegeneratingQuestions] = useState<Set<string>>(new Set());

  // New popup states
  const [showTimeoutPopup, setShowTimeoutPopup] = useState(false);
  const [showCompletionPopup, setShowCompletionPopup] = useState(false);
  const [generationStats, setGenerationStats] = useState<{
    total: number;
    successful: number;
    failed: number;
  } | null>(null);

  // Frontend parsing completion state - only true after post-sweep completes
  const [parsingCompleted, setParsingCompleted] = useState(false);

  // Stopwatch state for generation time tracking
  const [generationStartTime, setGenerationStartTime] = useState<number | null>(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [finalGenerationTime, setFinalGenerationTime] = useState<string | null>(null);

  // Helper function to create a simple hash for question deduplication
  const createQuestionHash = (question: GeneratedQuestion): string => {
    // Create a simple hash based on question content, section, and type
    const content = question.question?.toLowerCase().trim() || '';
    const section = question.section || '';
    const type = question.type || '';
    const marks = question.marks || 0;

    // For comprehension questions, include passage in hash to ensure uniqueness
    if (type === 'comprehension' && question.passage) {
      const passageHash = question.passage.substring(0, 200).toLowerCase().trim();
      return `${section}-${type}-${marks}-${content.substring(0, 100)}-${passageHash}`;
    }

    // Simple hash function - just concatenate key properties
    return `${section}-${type}-${marks}-${content.substring(0, 100)}`;
  };

  // Helper function to check if question is a duplicate
  const isDuplicateQuestion = (question: GeneratedQuestion): boolean => {
    const hash = createQuestionHash(question);
    return generatedQuestionHashes.has(hash);
  };

  // Helper function to add question hash to the set
  const addQuestionHash = (question: GeneratedQuestion): void => {
    const hash = createQuestionHash(question);
    setGeneratedQuestionHashes(prev => new Set([...prev, hash]));
  };

  // Helper function to start timeout for a question - Universal 2 minute (120 second) timeout
  const startQuestionTimeout = (questionId: string, timeoutMs: number = 120000): void => {
    // Clear existing timeout if any
    const existingTimeout = questionTimeouts.get(questionId);
    if (existingTimeout) {
      clearTimeout(existingTimeout);
    }

    // Set new timeout - default 120 seconds (2 minutes)
    const timeout = setTimeout(() => {

      setStuckQuestions(prev => new Set([...prev, questionId]));

      // Mark question as failed/timed out to show "Try Again" button
      // IMPORTANT: Preserve all metadata (section, type, marks, topics, etc.) so regeneration can work even for blank questions
      setGeneratedPaper(prev => {
        if (!prev) return prev;

        const updatedQuestions = prev.questions.map(q => {
          if (q.id === questionId) {
            const timedOutQuestion = {
              ...q, // ✅ Preserve ALL existing metadata (section, type, marks, topics, etc.)
              isGenerating: false,
              isPlaceholder: true, // Set to true to trigger fallback UI
              question: 'Question not available - please regenerate', // Clear message for fallback
              answer: '', // Clear answer
              options: q.type === 'mcq' ? [] : undefined, // Clear options for MCQ
              generationStatus: undefined, // Clear generation status
              generationProgress: undefined // Clear progress
            };
            return timedOutQuestion;
          }
          return q;
        });

        return {
          ...prev,
          questions: updatedQuestions,
          answerKey: updatedQuestions
        };
      });

      // Clear the timeout from the map
      setQuestionTimeouts(prev => {
        const newMap = new Map(prev);
        newMap.delete(questionId);
        return newMap;
      });

      // Mark parsing as completed for this timeout to ensure fallback shows
      setParsingCompleted(true);
    }, timeoutMs);

    // Store the timeout
    setQuestionTimeouts(prev => new Map(prev.set(questionId, timeout)));
  };

  // Helper function to clear timeout for a question
  const clearQuestionTimeout = (questionId: string): void => {
    const timeout = questionTimeouts.get(questionId);
    if (timeout) {
      clearTimeout(timeout);
      setQuestionTimeouts(prev => {
        const newMap = new Map(prev);
        newMap.delete(questionId);
        return newMap;
      });
    }

    // Remove from stuck questions if it was there
    setStuckQuestions(prev => {
      const newSet = new Set(prev);
      newSet.delete(questionId);
      return newSet;
    });
  };

  // Helper function to check if a question is stuck
  const isQuestionStuck = (questionId: string): boolean => {
    return stuckQuestions.has(questionId);
  };

  // Function to detect incomplete questions and show completion modal
  const checkForIncompleteQuestions = (questions: GeneratedQuestion[]) => {
    const incomplete = questions.filter(q =>
      q.isGenerating ||
      q.isPlaceholder ||
      !q.question ||
      q.question.includes('Generating') ||
      q.question.includes('not available') ||
      q.question.includes('could not be generated') ||
      q.question.includes('please regenerate')
    );

    if (incomplete.length > 0) {
      setIncompleteQuestions(incomplete);
      setShowCompletionModal(true);
    }

    return incomplete;
  };

  // Function to regenerate a specific question (for error cases) with real-time updates
  const regenerateQuestion = async (questionId: string) => {
    setRegeneratingQuestions(prev => new Set([...prev, questionId]));

    try {
      const question = generatedPaper?.questions.find(q => q.id === questionId);
      if (!question) {

        return;
      }
      // Set question to generating state to show shimmer skeleton
      // Store status in the question's metadata so BlurQuestionContent can display it
      const updateQuestionStatus = (statusMessage: string, progress?: number) => {
        setGeneratedPaper(prev => {
          if (!prev) return prev;

          const updatedQuestions = prev.questions.map(q =>
            q.id === questionId ? {
              ...q,
              isGenerating: true,
              isPlaceholder: true, // Keep as true to ensure shimmer shows
              question: `Generating question... ${statusMessage}`, // Store status in question text
              options: q.type === 'mcq' ? [] : undefined, // Clear options for MCQ to trigger shimmer
              answer: '', // Clear answer to indicate loading state
              generationStatus: statusMessage, // Store separate status field
              generationProgress: progress || 0 // Store progress
            } : q
          );

          return {
            ...prev,
            questions: updatedQuestions,
            answerKey: updatedQuestions
          };
        });
      };

      updateQuestionStatus('Initializing regeneration...', 0);

      // Start a new 180-second (3-minute) timeout for this regeneration attempt
      startQuestionTimeout(questionId, 180000); // 3 minutes

      // Resolve topics from question or fallback to config topics
      // This ensures we have topics even if the question failed to generate initially
      const questionTopics = (question.topics && question.topics.length > 0)
        ? question.topics
        : config.topics;
      // Call backend to regenerate this specific question with SSE
      const apiBaseUrl = import.meta.env.DEV ? 'http://localhost:8080' : '';
      const response = await fetch(`${apiBaseUrl}/api/regenerate-question`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          questionId,
          section: question.section,
          // Force type to match the section definition
          type: resolveTypeForSection(question.section, question.type),
          marks: question.marks,
          topics: questionTopics, // Use resolved topics (question topics or config topics)
          config: {
            ...config,
            questions: generatedPaper?.questions || [] // Include current questions for context
          }
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      // Handle SSE stream
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let finalQuestion = null;

      if (!reader) {
        throw new Error('No reader available for response');
      }

      while (true) {
        const { done, value } = await reader.read();

        if (done) {

          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const eventData = JSON.parse(line.slice(6));


              // Update status message based on backend updates
              if (eventData.status && eventData.message) {
                updateQuestionStatus(eventData.message, eventData.progress || 0);
              }

              // Handle completion
              if (eventData.status === 'complete') {
                if (eventData.data?.success && eventData.data?.question) {
                  finalQuestion = eventData.data.question;

                } else if (eventData.data?.timedOut) {

                  throw new Error('Generation timed out after 3 minutes');
                } else if (!eventData.data?.success) {

                  throw new Error(eventData.data?.error || 'Failed to regenerate question');
                }
              }
            } catch (e) {

            }
          }
        }
      }

      if (!finalQuestion) {
        throw new Error('No question data received from backend');
      }

      // Parse answer if it's a JSON string (for competency/assertion-reason questions)
      let parsedAnswer = finalQuestion.answer;
      if (typeof finalQuestion.answer === 'string' &&
        (finalQuestion.answer.trim().startsWith('{') || finalQuestion.answer.trim().startsWith('['))) {
        try {
          parsedAnswer = JSON.parse(finalQuestion.answer);
        } catch (e) {

        }
      }

      // Parse options if they're a JSON string (for MCQ questions)
      let parsedOptions = finalQuestion?.options;
      if (typeof finalQuestion?.options === 'string') {
        try {
          parsedOptions = JSON.parse(finalQuestion.options);
        } catch (e) {

        }
      }

      // Update the specific question
      setGeneratedPaper(prev => {
        if (!prev) return prev;

        const updatedQuestions = prev.questions.map(q => {
          if (q.id !== questionId) return q;
          const enforcedType = resolveTypeForSection(q.section, finalQuestion?.type);
          return {
            ...finalQuestion,
            id: questionId,
            answer: parsedAnswer,
            options: parsedOptions,
            type: enforcedType,
            isGenerating: true, // Keep true temporarily for animation
            isPlaceholder: true, // Keep true temporarily for animation
            generationStatus: 'Question generated successfully!',
            generationProgress: 100
          } as GeneratedQuestion;
        });

        return {
          ...prev,
          questions: updatedQuestions,
          answerKey: updatedQuestions
        };
      });

      // Turn off animation after render cycle and clear generation states
      setTimeout(() => {
        setGeneratedPaper(prev => {
          if (!prev) return prev;
          const updated = prev.questions.map(q => q.id === questionId ? ({
            ...q,
            isGenerating: false,
            isPlaceholder: false,
            generationStatus: undefined,
            generationProgress: undefined
          }) : q);
          return { ...prev, questions: updated, answerKey: updated };
        });

        // Clear timeout for successfully regenerated question
        clearQuestionTimeout(questionId);

        // Remove from stuck questions set
        setStuckQuestions(prev => {
          const newSet = new Set(prev);
          newSet.delete(questionId);
          return newSet;
        });

        // Remove from regenerating set
        setRegeneratingQuestions(prev => {
          const newSet = new Set(prev);
          newSet.delete(questionId);
          return newSet;
        });
      }, 150);
    } catch (error) {


      // Clear timeout since regeneration failed
      clearQuestionTimeout(questionId);

      // Set question to failed state with error message and show Try Again
      setGeneratedPaper(prev => {
        if (!prev) return prev;
        const updatedQuestions = prev.questions.map(q =>
          q.id === questionId
            ? {
              ...q,
              isGenerating: false,
              isPlaceholder: true, // Keep as placeholder to show Try Again
              question: 'Question generation failed - please try again',
              answer: '',
              options: q.type === 'mcq' ? [] : undefined,
              generationStatus: undefined,
              generationProgress: undefined
            }
            : q
        );
        return {
          ...prev,
          questions: updatedQuestions,
          answerKey: updatedQuestions
        };
      });

      // Mark as stuck so Try Again button appears
      setStuckQuestions(prev => new Set([...prev, questionId]));
    } finally {
      setRegeneratingQuestions(prev => {
        const newSet = new Set(prev);
        newSet.delete(questionId);
        return newSet;
      });
    }
  };

  // Save last viewed finished/working paper so it can be revisited from anywhere
  const saveLastViewedPaper = (paper: GeneratedPaper) => {
    try {
      localStorage.setItem('lastViewedPaper', JSON.stringify(paper));
    } catch (err) {

    }
  };


  // Helper function to save current paper progress
  const saveCurrentPaperProgress = (generatedPaper?: GeneratedPaper) => {
    try {
      const currentPaperData = {
        config,
        generatedPaper,
        timestamp: new Date().toISOString(),
        isGenerating: !generatedPaper || generatedPaper.questions.some(q => q.isGenerating)
      };
      localStorage.setItem('currentPaper', JSON.stringify(currentPaperData));
    } catch (error) {

    }
  };

  // Helper function to clear current paper
  const clearCurrentPaper = () => {
    try {
      localStorage.removeItem('currentPaper');
    } catch (error) {

    }
  };

  useEffect(() => {
    generatePaper();
  }, []);

  // Stopwatch ticker - updates every second while generation is in progress
  useEffect(() => {
    if (!generationStartTime || !isGenerationInProgress) return;

    const interval = setInterval(() => {
      const elapsed = Date.now() - generationStartTime;
      setElapsedTime(elapsed);
    }, 100); // Update every 100ms for smooth display

    return () => clearInterval(interval);
  }, [generationStartTime, isGenerationInProgress]);

  // Timeout popup after 1 minute
  useEffect(() => {
    if (isGenerationInProgress && !generationCompleted) {
      const timeoutId = setTimeout(() => {
        setShowTimeoutPopup(true);
      }, 60000); // 1 minute

      return () => clearTimeout(timeoutId);
    }
  }, [isGenerationInProgress, generationCompleted]);

  // Scroll detection to hide timeout popup
  useEffect(() => {
    const handleScroll = () => {
      if (showTimeoutPopup) {
        setShowTimeoutPopup(false);
      }
    };

    if (showTimeoutPopup) {
      window.addEventListener('scroll', handleScroll);
      return () => window.removeEventListener('scroll', handleScroll);
    }
  }, [showTimeoutPopup]);

  // Auto-dismiss completion popup after 5 seconds
  useEffect(() => {
    if (showCompletionPopup) {
      const timer = setTimeout(() => {
        setShowCompletionPopup(false);
      }, 5000);

      return () => clearTimeout(timer);
    }
  }, [showCompletionPopup]);

  // Post-backend completion sweep: 10s after backend completes, force any remaining
  // incomplete questions into a clear failed/regen state so UI shows the button
  useEffect(() => {
    if (!generationCompleted) return;

    const sweepTimer = setTimeout(() => {
      let computedStats: { total: number; successful: number; failed: number } | null = null;
      setGeneratedPaper(prev => {
        if (!prev || !prev.questions) return prev;

        let forcedCount = 0;
        const updated = prev.questions.map(q => {
          const hasValidContent = q.question &&
            !q.question.includes('Generating') &&
            !q.question.includes('Regenerating') &&
            !q.question.includes('Question content will be generated') &&
            !q.question.includes('not available') &&
            !q.question.includes('could not be generated') &&
            !q.question.includes('please regenerate') &&
            q.question.trim().length > 0 &&
            !q.isPlaceholder &&
            !q.isGenerating;

          if (hasValidContent) return q;

          forcedCount += 1;
          return {
            ...q,
            isGenerating: false,
            isPlaceholder: true,
            question: 'Question not available - please regenerate'
          } as GeneratedQuestion;
        });

        if (forcedCount > 0) {
        }

        // Compute stats for completion dialog based on updated list
        const total = updated.length;
        const failed = updated.filter(q => q.isPlaceholder || !q.question || q.question.includes('Question not available') || q.question.includes('could not be generated') || q.question.includes('please regenerate')).length;
        const successful = total - failed;
        computedStats = { total, successful, failed };

        // Mark failed questions as stuck
        const failedQuestionIds = updated
          .filter(q => q.isPlaceholder || !q.question || q.question.includes('Question not available') || q.question.includes('could not be generated') || q.question.includes('please regenerate'))
          .map(q => q.id);

        if (failedQuestionIds.length > 0) {

          setStuckQuestions(prev => new Set([...prev, ...failedQuestionIds]));
        }

        // Mark parsing as complete after post-sweep

        setParsingCompleted(true);

        return {
          ...prev,
          questions: updated,
          answerKey: updated
        };
      });

      // After state update, show the completion dialog with counts
      setTimeout(() => {
        if (computedStats) {
          // Calculate generation time if not already set
          if (!finalGenerationTime && generationStartTime) {
            const totalTime = Date.now() - generationStartTime;
            const minutes = Math.floor(totalTime / 60000);
            const seconds = Math.floor((totalTime % 60000) / 1000);
            const formattedTime = minutes > 0
              ? `${minutes}m ${seconds}s`
              : `${seconds}s`;
            setFinalGenerationTime(formattedTime);
          }

          setGenerationStats(computedStats);
          setShowCompletionModal(true);
          setShowTimeoutPopup(false);
          setShowTimeoutMessage(false);
        }
      }, 0);
    }, 10000); // 10 seconds after backend completion

    return () => clearTimeout(sweepTimer);
  }, [generationCompleted]);

  // Recalculate incomplete questions when the completion modal opens or questions change
  useEffect(() => {
    if (showCompletionModal && generatedPaper) {
      const inc = checkForIncompleteQuestions(generatedPaper.questions);
      setIncompleteQuestions(inc);
      // Also refresh aggregate stats
      const total = generatedPaper.questions.length;
      const successful = total - inc.length;
      const failed = inc.length;
      setGenerationStats({ total, successful, failed });
    }
  }, [showCompletionModal, generatedPaper?.questions]);

  // Cleanup timeouts on unmount
  useEffect(() => {
    return () => {
      questionTimeouts.forEach(timeout => clearTimeout(timeout));
    };
  }, [questionTimeouts]);

  // REMOVED: Global timeout that was clearing all stuck questions prematurely
  // Individual question timeouts (3 minutes each) handle this properly now
  // The SSE streaming with real-time updates ensures proper state management

  // REMOVED: Periodic check that was clearing stuck questions prematurely
  // This was interfering with SSE streaming and proper timeout handling
  // Individual question timeouts (startQuestionTimeout) handle cleanup properly
  // SSE regeneration with generationStatus/generationProgress provides real-time updates

  const savePaperToFirestore = async (downloadType: 'PDF' | 'DOCX' | 'SAVE') => {
    if (!generatedPaper || !currentUser) {

      return;
    }

    try {
      // Helper function to remove undefined values
      const removeUndefined = (obj: any): any => {
        if (obj === null || obj === undefined) return null;
        if (Array.isArray(obj)) {
          return obj.map(removeUndefined).filter(item => item !== undefined);
        }
        if (typeof obj === 'object') {
          const cleaned: any = {};
          for (const [key, value] of Object.entries(obj)) {
            if (value !== undefined) {
              cleaned[key] = removeUndefined(value);
            }
          }
          return cleaned;
        }
        return obj;
      };

      const paperData = {
        title: config.paperTitle || `${config.subject} Question Paper`,
        userId: currentUser.uid,
        institution: config.institutionName || '',
        subject: config.subject || '',
        className: config.className || '',
        topics: config.topics || '',
        totalQuestions: generatedPaper.questions?.length || 0,
        totalMarks: config.sections.reduce((sum, section) => sum + (section.questionCount * section.marksPerQuestion), 0),
        sections: config.sections || [],
        // Save complete paper content for re-display
        config: removeUndefined(config),
        questions: removeUndefined(generatedPaper.questions || []),
        answerKey: removeUndefined(generatedPaper.answerKey || []),
        downloadType: downloadType,
        isDraft: false // Don't mark saved papers as drafts - they should be accessible
      };

      // Validate required fields
      if (!paperData.userId) {
        throw new Error('User ID is required');
      }
      if (!paperData.title) {
        throw new Error('Paper title is required');
      }
      if (!paperData.subject) {
        throw new Error('Subject is required');
      }

      // Remove any undefined values from the final object
      const cleanedPaperData = removeUndefined(paperData);

      if (currentSavedPaperId) {
        // Update existing document instead of creating a new one
        const paperDocRef = doc(db, 'generatedPapers', currentSavedPaperId);
        await updateDoc(paperDocRef, {
          ...cleanedPaperData,
          completedAt: serverTimestamp()
        });
      } else {
        // Create new document
        cleanedPaperData.createdAt = serverTimestamp();
        cleanedPaperData.completedAt = serverTimestamp();

        const docRef = await addDoc(collection(db, 'generatedPapers'), cleanedPaperData);
        const newId = docRef.id;
        setCurrentSavedPaperId(newId);

        // Ensure local state has the ID for future updates
        setGeneratedPaper(prev => prev ? { ...prev, id: newId } : null);
      }

      // Update user's active status to ensure they show up in 'Active Users' even without a fresh login
      try {
        const userRef = doc(db, 'users', currentUser.uid);
        await setDoc(userRef, {
          lastLoginAt: serverTimestamp()
        }, { merge: true });
      } catch (userErr) {
        console.error("Non-critical error updating user active status:", userErr);
      }

      if (downloadType === 'SAVE') {
        // Keep the paper accessible in My Papers section

      } else {
        // For PDF/DOCX downloads, also save to My Papers section

        clearCurrentPaper(); // Clear current paper after successful download
      }
    } catch (error) {

    }
  };

  // Feedback submission handler
  const handleFeedbackSubmit = async (feedbackData: Omit<Feedback, 'id' | 'timestamp'>) => {
    if (!currentUser) {

      return;
    }

    try {
      const feedback = {
        ...feedbackData,
        userId: currentUser.uid,
        userName: currentUser.displayName || 'Anonymous',
        userEmail: currentUser.email || '',
        subject: generatedPaper?.config.subject || feedbackData.subject,
        className: generatedPaper?.config.className || feedbackData.className,
        timestamp: serverTimestamp()
      };

      await addDoc(collection(db, 'feedbacks'), feedback);


      // Track feedback submission
      analytics.trackEvent('feedback_submitted', {
        rating: feedbackData.rating,
        action: feedbackData.action,
        hasComment: feedbackData.comment.length > 0
      });
    } catch (error) {

      throw error;
    }
  };

  // Inline feedback submission handler
  const handleInlineFeedbackSubmit = async () => {
    if (inlineFeedbackRating === 0) {
      setNotification({
        isOpen: true,
        title: 'Rating Required',
        message: 'Please select a star rating before submitting.',
        type: 'error'
      });
      return;
    }

    if (!currentUser) {
      setNotification({
        isOpen: true,
        title: 'Login Required',
        message: 'Please log in to submit feedback.',
        type: 'error'
      });
      return;
    }

    setInlineFeedbackSubmitting(true);
    try {
      await handleFeedbackSubmit({
        userId: currentUser.uid,
        userName: currentUser.displayName || 'Anonymous',
        userEmail: currentUser.email || '',
        paperId: generatedPaper?.config.paperTitle,
        paperTitle: generatedPaper?.config.paperTitle,
        rating: inlineFeedbackRating,
        comment: inlineFeedbackComment.trim(),
        action: 'SAVE', // Preview feedback
        resolved: false
      });

      setInlineFeedbackSubmitted(true);

      // Reset after 3 seconds
      setTimeout(() => {
        setInlineFeedbackSubmitted(false);
        setInlineFeedbackRating(0);
        setInlineFeedbackComment('');
      }, 3000);
    } catch (error) {
      setNotification({
        isOpen: true,
        title: 'Submission Failed',
        message: 'Failed to submit feedback. Please try again.',
        type: 'error'
      });
    } finally {
      setInlineFeedbackSubmitting(false);
    }
  };

  // Counter for ensuring unique IDs
  const idCounterRef = useRef(0);

  // Helper function to generate unique IDs
  const generateUniqueId = (prefix: string, sectionName: string, questionNumber: number) => {
    // Increment counter for each ID generation
    idCounterRef.current += 1;
    const timestamp = Date.now();
    const counter = idCounterRef.current;
    const random = Math.random().toString(36).substr(2, 9);
    // Sanitize section name to avoid issues with special characters
    const sanitizedSectionName = sectionName.replace(/[^a-zA-Z0-9]/g, '-');
    return `${prefix}-${sanitizedSectionName}-${questionNumber}-${timestamp}-${counter}-${random}`;
  };

  // Helper function to migrate old IDs to new format
  const migrateOldId = (oldId: string) => {
    if (oldId && oldId.includes('fallback-')) {
      // Check if it's already in the new format (has 4 parts: prefix-section-number-timestamp-random)
      const parts = oldId.split('-');
      if (parts.length === 4) {
        // Already in new format, return as is
        return oldId;
      } else if (parts.length === 3) {
        // Old format: fallback-Section-Number-Timestamp
        // New format: fallback-Section-Number-Timestamp-RandomString
        return `${oldId}-${Math.random().toString(36).substr(2, 9)}`;
      }
    }
    return oldId;
  };

  // Create fallback placeholder questions
  const createFallbackQuestions = (config: PaperConfig): GeneratedQuestion[] => {
    const questions: GeneratedQuestion[] = [];
    let questionId = 1;

    config.sections.forEach(section => {
      // Create placeholders for both main and optional questions
      const totalQuestionsInSection = section.questionCount + (section.optionalQuestions || 0);
      for (let i = 0; i < totalQuestionsInSection; i++) {
        const isMCQ = section.name.toLowerCase().includes('mcq') || section.name.toLowerCase().includes('multiple choice');
        const isCompetency = section.name.toLowerCase().includes('competency');
        const isLong = section.name.toLowerCase().includes('long');
        const isAssertionReason = section.name.toLowerCase().includes('assertion reason');

        let questionType = 'short';
        let options = undefined;
        let answer: string | string[] = 'Answer will be generated when question is created.';
        let questionText = '';

        if (isMCQ) {
          questionType = 'mcq';
          options = ['Option A', 'Option B', 'Option C', 'Option D'];
        } else if (isCompetency) {
          questionType = 'competency';
          options = ['Sub-question 1', 'Sub-question 2', 'Sub-question 3', 'Sub-question 4', 'Sub-question 5'];
          answer = ['Answer 1', 'Answer 2', 'Answer 3', 'Answer 4', 'Answer 5'];
          questionText = '';
        } else if (isLong) {
          questionType = 'long';
        } else if (isAssertionReason) {
          questionType = 'assertion-reason';
          answer = 'A';
          questionText = '';
        }

        questions.push({
          id: generateUniqueId('fallback', section.name, i + 1),
          question: questionText,
          options: options,
          answer: answer,
          marks: section.marksPerQuestion,
          section: section.name,
          type: questionType as 'mcq' | 'short' | 'long' | 'competency',
          topics: Array.isArray(config.topics) ? config.topics :
            typeof config.topics === 'string' ? config.topics.split(',').map(t => t.trim()) : ['General Topics'],
          isPlaceholder: true,
          isGenerating: true, // Enable blur animation for fallback questions
          difficulty: 5,
          isOptional: i >= section.questionCount // Mark questions beyond main count as optional
        });
        questionId++;
      }
    });

    return questions;
  };

  const generatePaper = async () => {
    // Guard against multiple simultaneous generations
    if (generationInProgressRef.current) {

      return;
    }

    generationInProgressRef.current = true;
    setIsGenerationInProgress(true);
    setParsingCompleted(false); // Reset parsing state for new generation

    // Start the stopwatch
    const startTime = Date.now();
    setGenerationStartTime(startTime);
    setElapsedTime(0);
    setFinalGenerationTime(null);



    // CRITICAL: If opened from form (Review Screen "Generate Paper" button), ALWAYS generate fresh
    // This ensures clicking "Generate Paper" never shows cached/old papers
    if (openedFrom === 'form') {
      // Skip the existingPaper check below and proceed to fresh generation
    }
    // If we have an existing paper (saved draft) AND NOT opened from form, use it instead of generating new placeholders
    else if (existingPaper && existingPaper.questions) {
      // Ensure questions have proper regeneration state
      const questionsWithRegenerationState = existingPaper.questions.map(q => ({
        ...q,
        isGenerating: false, // Stop any blur animation for existing questions
        isPlaceholder: false, // Mark as not placeholder since they're real questions
        // Ensure the question text doesn't contain generating text
        question: q.question?.replace(/Generating question|Generating\.\.\.|not available|could not be generated/g, '') || q.question,
        // Ensure difficulty is set
        difficulty: Math.max(1, Math.min(10, Math.round(q.difficulty || 5)))
      }));

      const paperWithQuestions: GeneratedPaper = {
        ...existingPaper,
        questions: questionsWithRegenerationState,
        answerKey: questionsWithRegenerationState
      };

      // Initialize hash set with existing questions to prevent duplicates
      const existingHashes = new Set<string>();
      questionsWithRegenerationState.forEach(q => {
        if (q.question && !q.question.includes('Generating') && !q.question.includes('not available')) {
          existingHashes.add(createQuestionHash(q));
        }
      });
      setGeneratedQuestionHashes(existingHashes);

      setGeneratedPaper(paperWithQuestions);
      setIsGenerating(false);
      saveCurrentPaperProgress(paperWithQuestions);

      // Release guard for existing papers
      generationInProgressRef.current = false;
      setIsGenerationInProgress(false);


      return; // Don't start new generation for existing papers
    }

    // Reset hash set for new paper generation
    setGeneratedQuestionHashes(new Set());

    // First, create placeholder questions immediately
    const placeholderQuestions = createFallbackQuestions(config);

    // Migrate old IDs in placeholder questions
    const migratedPlaceholders = placeholderQuestions.map(q => ({
      ...q,
      id: migrateOldId(q.id)
    }));

    const initialPaper: GeneratedPaper = {
      config: {
        ...config,
        examType: config.examType || 'Exam'
      },
      questions: migratedPlaceholders,
      answerKey: migratedPlaceholders
    };

    setGeneratedPaper(initialPaper);
    setIsGenerating(false); // Show the paper immediately
    saveCurrentPaperProgress(initialPaper); // Save initial paper with placeholders

    // Start 2-minute timeout for each placeholder question
    // This ensures all questions show "Try Again" fallback after 120 seconds if not generated

    migratedPlaceholders.forEach(question => {
      startQuestionTimeout(question.id, 120000); // 120 seconds = 2 minutes
    });

    // Now start parallel generation in the background
    startParallelGeneration(config, placeholderQuestions);
  };

  const startParallelGeneration = async (config: PaperConfig, placeholderQuestions: GeneratedQuestion[]) => {
    try {


      // Detect mobile device
      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
      // Call backend API for parallel generation
      const apiBaseUrl = import.meta.env.DEV ? 'http://localhost:8080' : '';

      const response = await fetch(`${apiBaseUrl}/api/generate-questions-parallel`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          config,
          existingQuestions: (generatedPaper?.questions ?? placeholderQuestions)
        })
      });


      if (!response.ok) {
        // Clear blur after timeout (same for both mobile and desktop)

        setTimeout(() => {
          setGeneratedPaper(prev => {
            if (!prev) return prev;

            const updatedQuestions = prev.questions.map(q => ({
              ...q,
              isGenerating: false,
              isPlaceholder: false,
              question: q.question?.replace(/Generating question|Generating\.\.\.|not available|could not be generated/g, '') || q.question
            }));

            return {
              ...prev,
              questions: updatedQuestions,
              answerKey: updatedQuestions
            };
          });
        }, 60000); // 60 seconds (1 minute) for both mobile and desktop

        // Don't return - keep the placeholder questions visible
        return;
      }

      // Handle streaming response
      const reader = response.body?.getReader();
      if (!reader) {


        // Fallback - clear blur after timeout (same for both mobile and desktop)

        setTimeout(() => {
          setGeneratedPaper(prev => {
            if (!prev) return prev;

            const updatedQuestions = prev.questions.map(q => ({
              ...q,
              isGenerating: false,
              isPlaceholder: false,
              question: q.question?.replace(/Generating question|Generating\.\.\.|not available|could not be generated/g, '') || q.question
            }));

            return {
              ...prev,
              questions: updatedQuestions,
              answerKey: updatedQuestions
            };
          });
        }, 60000); // 60 seconds (1 minute) for both mobile and desktop
        return;
      }
      const decoder = new TextDecoder();
      let buffer = '';
      let lastDataTime = Date.now();
      let mobileTimeoutId: NodeJS.Timeout | null = null;

      // Mobile-specific timeout for streaming - only trigger if NO data received
      const setMobileTimeout = () => {
        if (isMobile && mobileTimeoutId) {
          clearTimeout(mobileTimeoutId);
        }

        if (isMobile) {
          mobileTimeoutId = setTimeout(() => {
            const timeSinceLastData = Date.now() - lastDataTime;


            // Only clear blur if truly stuck (no data for 2 minutes)
            if (timeSinceLastData >= 120000) {
              setGeneratedPaper(prev => {
                if (!prev) return prev;

                const updatedQuestions = prev.questions.map(q => ({
                  ...q,
                  isGenerating: false,
                  isPlaceholder: false,
                  question: q.question?.replace(/Generating question|Generating\.\.\.|not available|could not be generated/g, '') || q.question
                }));

                return {
                  ...prev,
                  questions: updatedQuestions,
                  answerKey: updatedQuestions
                };
              });
            } else {

              setMobileTimeout(); // Reset the timeout
            }
          }, 120000); // 2 minutes - only triggers if no data received
        }
      };

      // Start initial timeout
      setMobileTimeout();

      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          if (mobileTimeoutId) clearTimeout(mobileTimeoutId);
          break;
        }

        // Update last data time and reset timeout for mobile
        if (isMobile) {
          lastDataTime = Date.now();
          setMobileTimeout(); // Reset timeout whenever data is received
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || ''; // Keep incomplete line in buffer

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));

              if (data.success && data.questions) {
                // Update generation status
                if (data.isStreaming) {
                  setGenerationStatus('Generating questions with AI...');
                } else {
                  setGenerationStatus('Finalizing question paper...');
                }

                // Update section progress
                const sectionCounts: Record<string, { completed: number; total: number }> = {};
                data.questions.forEach((q: GeneratedQuestion) => {
                  if (!sectionCounts[q.section]) {
                    sectionCounts[q.section] = { completed: 0, total: 0 };
                  }
                  sectionCounts[q.section].total++;

                  // Question is completed if it's not generating, not a placeholder, and doesn't contain generating text or failure text
                  const isCompleted = !q.isGenerating && !q.isPlaceholder && !q.question?.includes('Generating') && !q.question?.includes('Regenerating') &&
                    !q.question?.includes('not available') && !q.question?.includes('please regenerate');
                  if (isCompleted) {
                    sectionCounts[q.section].completed++;
                  }
                });

                // Update section progress state
                setSectionProgress(prev => {
                  const updated = { ...prev };
                  Object.keys(sectionCounts).forEach(sectionName => {
                    const counts = sectionCounts[sectionName];
                    updated[sectionName] = {
                      ...prev[sectionName],
                      completed: counts.completed,
                      total: counts.total,
                      status: counts.completed === counts.total ? 'completed' : 'generating'
                    };
                  });
                  return updated;
                });

                // Update completed sections
                const newCompletedSections = Object.keys(sectionCounts).filter(sectionName => {
                  const counts = sectionCounts[sectionName];
                  return counts.completed === counts.total && counts.total > 0;
                });
                setCompletedSections(newCompletedSections);

                // Update current generating section
                const generatingSections = Object.keys(sectionCounts).filter(sectionName => {
                  const counts = sectionCounts[sectionName];
                  return counts.completed < counts.total;
                });
                if (generatingSections.length > 0) {
                  setCurrentGeneratingSection(generatingSections[0]);
                }

                // Calculate overall progress
                const totalQuestions = data.questions.length;
                const completedQuestions = data.questions.filter((q: GeneratedQuestion) =>
                  !q.isGenerating && !q.isPlaceholder && !q.question?.includes('Generating') && !q.question?.includes('Regenerating') &&
                  !q.question?.includes('not available') && !q.question?.includes('please regenerate')
                ).length;
                const overallProgress = totalQuestions > 0 ? (completedQuestions / totalQuestions) * 100 : 0;
                setGenerationProgress(overallProgress);


                // Merge with existing questions using a simpler, more robust strategy
                setGeneratedPaper(prev => {
                  const existing = prev?.questions ?? placeholderQuestions;
                  const incomingQuestions = data.questions || [];

                  // Group incoming questions by section
                  const incomingBySection = new Map<string, GeneratedQuestion[]>();
                  incomingQuestions.forEach((q: GeneratedQuestion) => {
                    if (!incomingBySection.has(q.section)) {
                      incomingBySection.set(q.section, []);
                    }
                    incomingBySection.get(q.section)!.push(q);
                  });

                  // Build merged questions array by processing each section
                  const mergedQuestions: GeneratedQuestion[] = [];
                  let globalQuestionNumber = 1;

                  config.sections.forEach(section => {
                    const totalQuestionsInSection = section.questionCount + (section.optionalQuestions || 0);
                    const sectionIncoming = incomingBySection.get(section.name) || [];
                    let incomingIndex = 0;

                    for (let i = 0; i < totalQuestionsInSection; i++) {
                      const incoming = sectionIncoming[incomingIndex];

                      // Check if we have a valid incoming question for this position
                      const hasValidQuestion = incoming &&
                        incoming.question &&
                        incoming.question.trim().length > 0 &&
                        !incoming.question?.includes('Generating') &&
                        !incoming.question?.includes('Regenerating') &&
                        !incoming.question?.includes('Generating section') &&
                        !incoming.question?.includes('Question content will be generated') &&
                        !incoming.question?.includes('not available') &&
                        !incoming.question?.includes('could not be generated') &&
                        !incoming.question?.includes('please regenerate') &&
                        !incoming.isGenerating &&
                        !incoming.isPlaceholder;
                      if (hasValidQuestion) {

                        // Check for duplicates
                        const isDuplicate = isDuplicateQuestion(incoming);

                        if (isDuplicate) {
                          // Create a placeholder for this position
                          const placeholderId = generateUniqueId('fallback', section.name, i + 1);
                          mergedQuestions.push({
                            id: placeholderId,
                            question: '',
                            answer: 'Answer will be generated when question is created.',
                            marks: section.marksPerQuestion,
                            section: section.name,
                            type: 'short',
                            topics: Array.isArray(config.topics) ? config.topics :
                              typeof config.topics === 'string' ? config.topics.split(',').map(t => t.trim()) : ['General Topics'],
                            isPlaceholder: true,
                            isGenerating: true,
                            difficulty: 5 // Always integer between 1 and 10
                          });

                          // Start 120-second timeout for this placeholder (duplicate detected)
                          startQuestionTimeout(placeholderId, 120000); // 120 seconds = 2 minutes
                        } else {
                          // Use the incoming question - ensure it's marked as completed
                          // Parse answer if it's a JSON string (for competency/assertion-reason questions)
                          let parsedAnswer = incoming.answer;
                          if (typeof incoming.answer === 'string' &&
                            (incoming.answer.trim().startsWith('{') || incoming.answer.trim().startsWith('['))) {
                            try {
                              parsedAnswer = JSON.parse(incoming.answer);
                            } catch (e) {

                              // Keep original string if parsing fails
                            }
                          }

                          // Parse options if they're a JSON string (for MCQ questions)
                          let parsedOptions = incoming.options;
                          if (typeof incoming.options === 'string') {
                            try {
                              parsedOptions = JSON.parse(incoming.options);
                            } catch (e) {

                              // Keep original string if parsing fails
                            }
                          }

                          const mergedQuestion = {
                            ...incoming,
                            id: migrateOldId(incoming.id) || generateUniqueId('generated', section.name, i + 1),
                            answer: parsedAnswer, // Use parsed answer
                            options: parsedOptions, // Use parsed options
                            isGenerating: true, // Keep shimmer active briefly while content renders
                            isPlaceholder: false,
                            // Ensure question text is clean
                            question: incoming.question?.replace(/Generating question|Generating\.\.\.|not available|could not be generated/g, '') || incoming.question
                          } as GeneratedQuestion;

                          // Debug log for comprehension questions
                          if (mergedQuestion.type === 'comprehension') {
                            console.log('📦 PREVIEW: Merging comprehension question:', {
                              id: mergedQuestion.id,
                              type: mergedQuestion.type,
                              hasPassage: !!mergedQuestion.passage,
                              passageLength: mergedQuestion.passage?.length,
                              hasSubQuestions: !!mergedQuestion.subQuestions,
                              subQuestionCount: mergedQuestion.subQuestions?.length,
                              hasSubAnswers: !!mergedQuestion.subAnswers,
                              subAnswerCount: mergedQuestion.subAnswers?.length,
                              incomingHadPassage: !!incoming.passage,
                              allKeys: Object.keys(mergedQuestion)
                            });
                          }

                          // Clear timeout for this question since it's successfully generated
                          clearQuestionTimeout(mergedQuestion.id);

                          mergedQuestions.push(mergedQuestion);
                          addQuestionHash(mergedQuestion);
                          incomingIndex++; // Move to next incoming question

                          // Clear any existing timeout for this question
                          clearQuestionTimeout(mergedQuestion.id);

                          // For comprehension questions, clear shimmer immediately since all data is present
                          if (mergedQuestion.type === 'comprehension') {
                            console.log('🚀 COMPREHENSION: Clearing shimmer immediately');
                            console.log('📝 PASSAGE PREVIEW:', mergedQuestion.passage?.substring(0, 100) + '...');
                            console.log('❓ SUB-QUESTIONS:', mergedQuestion.subQuestions?.length, 'questions');
                            // Update immediately without delay
                            setGeneratedPaper(prev => {
                              if (!prev) return prev;
                              const updated = {
                                ...prev,
                                questions: prev.questions.map(q =>
                                  q.id === mergedQuestion.id
                                    ? { ...q, isGenerating: false }
                                    : q
                                ),
                                answerKey: prev.questions.map(q =>
                                  q.id === mergedQuestion.id
                                    ? { ...q, isGenerating: false }
                                    : q
                                )
                              };
                              console.log('✅ COMPREHENSION STATE UPDATED:', {
                                questionId: mergedQuestion.id,
                                updatedQuestion: updated.questions.find(q => q.id === mergedQuestion.id),
                                isGenerating: updated.questions.find(q => q.id === mergedQuestion.id)?.isGenerating
                              });

                              // Check if all questions are now complete
                              const allComplete = updated.questions.every(q =>
                                !q.isGenerating &&
                                !q.isPlaceholder &&
                                q.question &&
                                !q.question.includes('Generating') &&
                                !q.question.includes('Regenerating')
                              );

                              if (allComplete) {
                                console.log('🎉 ALL QUESTIONS COMPLETE (including comprehension) - Completing generation');
                                // Mark parsing as complete
                                setParsingCompleted(true);
                                // Stop generation
                                generationInProgressRef.current = false;
                                setIsGenerationInProgress(false);
                                setGenerationCompleted(true);

                                // Calculate final time
                                if (generationStartTime) {
                                  const totalTime = Date.now() - generationStartTime;
                                  const minutes = Math.floor(totalTime / 60000);
                                  const seconds = Math.floor((totalTime % 60000) / 1000);
                                  const formattedTime = minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
                                  setFinalGenerationTime(formattedTime);
                                }
                              }

                              return updated;
                            });
                          } else {
                            // Schedule shimmer removal after 500ms for other question types
                            setTimeout(() => {
                              console.log('⏰ CLEARING SHIMMER for question:', mergedQuestion.id);
                              setGeneratedPaper(prev => {
                                if (!prev) return prev;
                                const updated = {
                                  ...prev,
                                  questions: prev.questions.map(q =>
                                    q.id === mergedQuestion.id
                                      ? { ...q, isGenerating: false }
                                      : q
                                  ),
                                  answerKey: prev.questions.map(q =>
                                    q.id === mergedQuestion.id
                                      ? { ...q, isGenerating: false }
                                      : q
                                  )
                                };
                                console.log('✅ SHIMMER CLEARED, updated question:', updated.questions.find(q => q.id === mergedQuestion.id));
                                return updated;
                              });
                            }, 500); // 500ms delay for smooth shimmer-to-content transition
                          }
                        }
                      } else {
                        // Create placeholder for this position
                        const placeholderId = generateUniqueId('fallback', section.name, i + 1);
                        mergedQuestions.push({
                          id: placeholderId,
                          question: '',
                          answer: 'Answer will be generated when question is created.',
                          marks: section.marksPerQuestion,
                          section: section.name,
                          type: 'short',
                          topics: Array.isArray(config.topics) ? config.topics :
                            typeof config.topics === 'string' ? config.topics.split(',').map(t => t.trim()) : ['General Topics'],
                          isPlaceholder: true,
                          isGenerating: true,
                          difficulty: 5
                        });

                        // Start 120-second timeout for this placeholder
                        startQuestionTimeout(placeholderId, 120000); // 120 seconds = 2 minutes
                      }

                      globalQuestionNumber++;
                    }
                  });

                  // Migrate old IDs to new format
                  const migratedQuestions = mergedQuestions.map(q => ({
                    ...q,
                    id: migrateOldId(q.id)
                  }));

                  const mergedPaper: GeneratedPaper = {
                    config: {
                      ...config,
                      examType: config.examType || 'Exam'
                    },
                    questions: migratedQuestions,
                    answerKey: migratedQuestions
                  };
                  // Persist progress so users can resume seamlessly
                  saveCurrentPaperProgress(mergedPaper);
                  saveLastViewedPaper(mergedPaper);
                  return mergedPaper;
                });
              }
            } catch (parseError) {


            }
          }
        }
      }

      // Calculate and store final generation time FIRST
      if (generationStartTime) {
        const totalTime = Date.now() - generationStartTime;
        const minutes = Math.floor(totalTime / 60000);
        const seconds = Math.floor((totalTime % 60000) / 1000);
        const formattedTime = minutes > 0
          ? `${minutes}m ${seconds}s`
          : `${seconds}s`;
        setFinalGenerationTime(formattedTime);

      }

      // Release generation guard when streaming completes
      generationInProgressRef.current = false;
      setIsGenerationInProgress(false);
      setGenerationCompleted(true);



      // Check for incomplete questions and show completion popup
      setTimeout(() => {
        if (generatedPaper) {
          const incomplete = checkForIncompleteQuestions(generatedPaper.questions);
          const total = generatedPaper.questions.length;
          const successful = total - incomplete.length;
          const failed = incomplete.length;

          // Mark incomplete questions as stuck
          if (incomplete.length > 0) {
            const incompleteIds = incomplete.map(q => q.id);

            setStuckQuestions(prev => new Set([...prev, ...incompleteIds]));
          }

          // Set generation stats
          setGenerationStats({
            total,
            successful,
            failed
          });

          // Show completion popup
          setShowCompletionPopup(true);

          // Hide timeout popup if it was showing
          setShowTimeoutPopup(false);
          setShowTimeoutMessage(false);
        }
      }, 1000); // Small delay to ensure state is updated

    } catch (err) {


      // Calculate and store final generation time even on error
      if (generationStartTime) {
        const totalTime = Date.now() - generationStartTime;
        const minutes = Math.floor(totalTime / 60000);
        const seconds = Math.floor((totalTime % 60000) / 1000);
        const formattedTime = minutes > 0
          ? `${minutes}m ${seconds}s`
          : `${seconds}s`;
        setFinalGenerationTime(formattedTime);
      }

      // Release generation guard on error
      generationInProgressRef.current = false;
      setIsGenerationInProgress(false);


      // Detect mobile device for error handling
      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

      // Keep the placeholder questions if generation fails

      // Set a timeout to stop the blur animation - same for mobile and desktop
      const timeoutDuration = 60000; // 60 seconds (1 minute) for both mobile and desktop



      setTimeout(() => {
        setGeneratedPaper(prev => {
          if (!prev) return prev;

          const updatedQuestions = prev.questions.map(q => ({
            ...q,
            isGenerating: false, // Stop the blur animation
            isPlaceholder: false,
            question: q.question?.replace(/Generating question|Generating\.\.\.|not available|could not be generated/g, '') || q.question
          }));

          return {
            ...prev,
            questions: updatedQuestions,
            answerKey: updatedQuestions
          };
        });
      }, timeoutDuration);
    }
  };


  const handleDownloadPDF = () => {
    if (!generatedPaper) return;

    const downloadAction = async () => {
      try {
        setIsDownloadingPDF(true);

        // Track PDF generation start
        analytics.trackEvent('pdf_generation_started', {
          questionCount: generatedPaper.questions.length,
          hasAnswerKey: showAnswerKey
        });

        // Save to Firestore before download
        try {
          await savePaperToFirestore('PDF');
        } catch (error) {
          console.error('Error saving to Firestore:', error);
          // Continue with PDF generation even if saving fails
        }

        // Generate and download PDF
        if (useCompressedPDF) {
          await generateCompressedPDF(generatedPaper);
        } else {
          await generatePDF(generatedPaper);
        }

        // Track successful PDF generation
        analytics.trackEvent('pdf_generated_successfully', {
          questionCount: generatedPaper.questions.length,
          hasAnswerKey: showAnswerKey
        });

        // Show feedback modal instead of simple notification
        setFeedbackAction('PDF');
        setShowFeedbackModal(true);

        // Notify parent component to refresh papers list
        if (onPaperSaved) {
          onPaperSaved();
        }

        // Re-enable button after a delay
        setTimeout(() => {
          setIsDownloadingPDF(false);
        }, 2000);

      } catch (err) {


        // Track PDF generation error
        analytics.trackError('pdf_generation_failed', err instanceof Error ? err.message : 'Unknown error');

        // Re-enable button immediately on error
        setIsDownloadingPDF(false);
      }
    };

    setPendingDownload({ type: 'PDF', action: downloadAction });
    setShowCommunityPrompt(true);
  };

  const handleDownloadDOCX = () => {
    if (!generatedPaper) return;

    const downloadAction = async () => {
      try {
        setIsDownloadingDOCX(true);

        // Track DOCX generation start
        analytics.trackEvent('docx_generation_started', {
          questionCount: generatedPaper.questions.length,
          hasAnswerKey: showAnswerKey
        });

        // Save to Firestore before download
        try {
          await savePaperToFirestore('DOCX');
        } catch (error) {
          console.error('Error saving to Firestore:', error);
          // Continue with DOCX generation even if saving fails
        }

        // Generate and download DOCX
        await generateDOCX(generatedPaper);

        // Track successful DOCX generation
        analytics.trackEvent('docx_generated_successfully', {
          questionCount: generatedPaper.questions.length,
          hasAnswerKey: showAnswerKey
        });

        // Show feedback modal instead of simple notification
        setFeedbackAction('DOCX');
        setShowFeedbackModal(true);

        // Notify parent component to refresh papers list
        if (onPaperSaved) {
          onPaperSaved();
        }

        // Re-enable button after a delay
        setTimeout(() => {
          setIsDownloadingDOCX(false);
        }, 2000);

      } catch (err) {


        // Track DOCX generation error
        analytics.trackError('docx_generation_failed', err instanceof Error ? err.message : 'Unknown error');

        // Re-enable button immediately on error
        setIsDownloadingDOCX(false);
      }
    };

    setPendingDownload({ type: 'DOCX', action: downloadAction });
    setShowCommunityPrompt(true);
  };

  const handleJoinCommunity = () => {
    // Track community join
    analytics.trackEvent('community_join_clicked', {
      downloadType: pendingDownload?.type
    });

    // Open WhatsApp community
    window.open('https://chat.whatsapp.com/FmkAqZltkYtDNjIiyOGMYL?mode=hqrc', '_blank');

    // Execute the pending download
    if (pendingDownload) {
      pendingDownload.action();
    }

    // Close the prompt and reset pending download
    setShowCommunityPrompt(false);
    setPendingDownload(null);
    // Note: Download states will be reset by the download action after delay
  };

  const handleJustDownload = () => {
    try {
      // Track just download action
      analytics.trackEvent('just_download_clicked', {
        downloadType: pendingDownload?.type
      });

      // Execute the pending download
      if (pendingDownload) {
        pendingDownload.action();
      } else {
        console.error('No pending download found');
        analytics.trackError('no_pending_download', 'Just Download clicked but no pending download found');
      }

      // Close the prompt and reset pending download
      setShowCommunityPrompt(false);
      setPendingDownload(null);
      // Note: Download states will be reset by the download action after delay
    } catch (error) {
      console.error('Error in handleJustDownload:', error);
      analytics.trackError('just_download_error', error instanceof Error ? error.message : 'Unknown error');
    }
  };

  const handleSavePaper = async () => {
    if (!generatedPaper) {
      return;
    }

    try {
      setIsSavingPaper(true);

      // Track save event
      analytics.trackEvent('paper_saved', {
        questionCount: generatedPaper.questions.length,
        hasAnswerKey: showAnswerKey
      });

      // Save to Firestore
      await savePaperToFirestore('SAVE');

      // Show feedback modal instead of simple notification
      setFeedbackAction('SAVE');
      setShowFeedbackModal(true);

      // Notify parent component to refresh papers list
      if (onPaperSaved) {
        onPaperSaved();
      }

    } catch (err) {

      setNotification({
        isOpen: true,
        title: 'Save Failed',
        message: 'Failed to save paper. Please try again.',
        type: 'error'
      });
    } finally {
      setIsSavingPaper(false);
    }
  };

  const handleQuestionDifficultyChange = async (
    questionId: string,
    difficulty: number,
    additionalDetails?: string,
    questionType?: string
  ) => {
    // Clamp and round difficulty to integer between 1 and 10
    const safeDifficulty = Math.max(1, Math.min(10, Math.round(difficulty)));
    try {
      // Find the question to regenerate
      const question = generatedPaper?.questions.find(q => q.id === questionId);
      if (!question) return;

      // Set question to generating state to show shimmer skeleton
      setGeneratedPaper(prev => {
        if (!prev) return prev;

        const updatedQuestions = prev.questions.map(q =>
          q.id === questionId ? {
            ...q,
            isGenerating: true,
            isPlaceholder: true, // Set to true to show shimmer skeleton during regeneration
            question: 'Generating question...', // This triggers shimmer animation
            options: q.type === 'mcq' ? [] : undefined, // Clear options for MCQ to trigger shimmer
            answer: '' // Clear answer to indicate loading state
          } : q
        );

        return {
          ...prev,
          questions: updatedQuestions,
          answerKey: updatedQuestions
        };
      });

      // Start a new 120-second timeout for this regeneration attempt
      startQuestionTimeout(questionId, 120000);

      // Call the correct API endpoint for difficulty-based regeneration
      const apiBaseUrl = import.meta.env.DEV ? 'http://localhost:8080' : '';
      const response = await fetch(`${apiBaseUrl}/api/update-question-difficulty`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          config: {
            ...config,
            questions: generatedPaper?.questions || [] // Include current questions for context
          },
          questionId,
          difficulty,
          // Ensure backend regenerates with the proper question type for the section
          questionType: resolveTypeForSection(question?.section, question?.type),
          additionalDetails
        })
      });

      if (!response.ok) {
        const errorData = await response.json();


        // Check if this is an API keys exhausted error
        if (errorData.error === 'API_KEYS_EXHAUSTED') {
          const error = new Error('API_KEYS_EXHAUSTED');
          (error as any).apiKeysExhausted = true;
          (error as any).userMessage = errorData.userMessage;
          throw error;
        }

        throw new Error(errorData.error || 'Failed to regenerate question');
      }

      const data = await response.json();


      // Parse answer if it's a JSON string (for competency/assertion-reason questions)
      let parsedAnswer = data.question?.answer;
      if (typeof data.question?.answer === 'string' &&
        (data.question.answer.trim().startsWith('{') || data.question.answer.trim().startsWith('['))) {
        try {
          parsedAnswer = JSON.parse(data.question.answer);
        } catch (e) {

          // Keep original string if parsing fails
        }
      }

      // Parse options if they're a JSON string (for MCQ questions)
      let parsedOptions = data.question?.options;
      if (typeof data.question?.options === 'string') {
        try {
          parsedOptions = JSON.parse(data.question.options);
        } catch (e) {

          // Keep original string if parsing fails
        }
      }

      // Update the question in the state (keep generating until parse/render completes)
      setGeneratedPaper(prev => {
        if (!prev) return prev;
        const updatedQuestions = prev.questions.map(q => {
          if (q.id !== questionId) return q;
          const enforcedType = resolveTypeForSection(q.section, data.question?.type);
          return {
            ...q,
            ...data.question,
            id: questionId,
            answer: parsedAnswer, // Use parsed answer
            options: parsedOptions, // Use parsed options
            type: enforcedType,
            isGenerating: true,
            isPlaceholder: true,
            difficulty
          } as GeneratedQuestion;
        });
        return {
          ...prev,
          questions: updatedQuestions,
          answerKey: updatedQuestions
        };
      });

      // Disable animation after a short parsing-safe delay
      setTimeout(() => {
        setGeneratedPaper(prev => {
          if (!prev) return prev;
          const updated = prev.questions.map(q =>
            q.id === questionId
              ? { ...q, isGenerating: false, isPlaceholder: false }
              : q
          );
          return { ...prev, questions: updated, answerKey: updated };
        });

        // Clear timeout for successfully regenerated question
        clearQuestionTimeout(questionId);

        // Remove from stuck questions set
        setStuckQuestions(prev => {
          const newSet = new Set(prev);
          newSet.delete(questionId);
          return newSet;
        });
      }, 150);
    } catch (error) {


      // Check if this is an API keys exhausted error
      const isApiKeysExhausted = (error as any)?.apiKeysExhausted === true;
      const userMessage = (error as any)?.userMessage || '⚠️ All API keys are currently rate-limited. Please try again after 24 hours.';

      // Show error notification to user
      if (isApiKeysExhausted) {
        setNotification({
          isOpen: true,
          title: 'API Keys Exhausted',
          message: userMessage,
          type: 'error'
        });

        // Auto-close after 10 seconds
        setTimeout(() => {
          setNotification(prev => ({ ...prev, isOpen: false }));
        }, 10000);
      }

      // Reset the question state on error and show regeneration option
      setGeneratedPaper(prev => {
        if (!prev) return prev;
        const updatedQuestions = prev.questions.map(q =>
          q.id === questionId
            ? {
              ...q,
              isGenerating: false,
              isPlaceholder: true, // Set to true to show Try Again button
              // Add error indicator to show regeneration option
              question: isApiKeysExhausted ? userMessage : (q.question?.includes('not available') ? q.question :
                'Question generation failed - please try again')
            }
            : q
        );
        return {
          ...prev,
          questions: updatedQuestions,
          answerKey: updatedQuestions
        };
      });
    }
  };

  const handleQuestionUpdate = (questionId: string, newQuestion: GeneratedQuestion) => {
    setGeneratedPaper(prev => {
      if (!prev) return prev;

      const updatedQuestions = prev.questions.map(q =>
        q.id === questionId ? newQuestion : q
      );

      const updatedPaper = {
        ...prev,
        questions: updatedQuestions,
        answerKey: updatedQuestions
      };

      // Save the updated paper progress
      saveCurrentPaperProgress(updatedPaper);

      return updatedPaper;
    });
  };


  // Always show the question paper - no error screens
  if (!generatedPaper) {
    return (
      <div className="min-h-screen p-4">
        <div className="max-w-4xl mx-auto">
          <div className="mb-8">
            <button
              onClick={onBack}
              className="flex items-center text-gray-600 hover:text-gray-900 mb-4 transition-colors"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              {openedFrom === 'papers' ? 'Back to Papers' : openedFrom === 'current-paper' ? 'Back to Dashboard' : 'Back to Form'}
            </button>
          </div>
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <h2 className="text-xl font-semibold text-gray-800 mb-2">Preparing Question Paper</h2>
            <p className="text-gray-600">Please wait while we set up your question paper...</p>
          </div>
        </div>
      </div>
    );
  }


  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar currentPage="current-paper" onNavigate={onNavigate} />

      <div className="max-w-6xl mx-auto p-4">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={onBack}
            className="flex items-center text-gray-600 hover:text-gray-900 mb-4 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            {openedFrom === 'papers' ? 'Back to Papers' : openedFrom === 'current-paper' ? 'Back to Dashboard' : 'Back to Form'}
          </button>

          {/* Paper Title and Details */}
          <div className="mb-6">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3">
              {config.paperTitle || `${config.subject} Question Paper`}
            </h1>
            <div className="flex flex-wrap gap-6 text-sm text-gray-600">
              <span><strong>Institution:</strong> {config.institutionName}</span>
              <span><strong>Class:</strong> {config.className}</span>
              <span><strong>Subject:</strong> {config.subject}</span>
              <span><strong>Time:</strong> {config.totalTime}</span>
            </div>
          </div>

          {/* Controls Section */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-6 mb-8">
            {/* Answer Key Toggle - Full width on mobile */}
            <div className="mb-6">
              <button
                onClick={() => setShowAnswerKey(!showAnswerKey)}
                className={`w-full sm:w-auto flex items-center justify-center px-6 py-3 rounded-lg font-medium transition-all duration-200 ${showAnswerKey
                  ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-md'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200 hover:shadow-sm'
                  }`}
              >
                <Eye className="w-5 h-5 mr-3" />
                <span className="font-semibold">{showAnswerKey ? 'Hide' : 'Show'} Answer Key</span>
              </button>
            </div>

            {/* PDF Quality Settings - Full width on mobile */}
            <div className="mb-6">
              <div className="flex items-center justify-center bg-gray-50 rounded-lg px-4 py-3">
                <div className="flex items-center space-x-3">
                  <div className="flex-shrink-0">
                    <span className="text-sm font-medium text-gray-700">PDF Quality:</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className={`text-xs px-2 py-1 rounded ${useCompressedPDF ? 'bg-blue-100 text-blue-700' : 'bg-gray-200 text-gray-600'}`}>
                      {useCompressedPDF ? 'Compressed' : 'High Quality'}
                    </span>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={useCompressedPDF}
                        onChange={(e) => setUseCompressedPDF(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons - Stacked on mobile, grid on larger screens */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <button
                onClick={() => {
                  // Regenerate the entire paper with the same config
                  setIsGenerating(true);
                  setGenerationProgress(0);
                  setGenerationStatus('Preparing to regenerate question paper...');
                  setCompletedSections([]);
                  setCurrentGeneratingSection('');
                  setGeneratedQuestionHashes(new Set());
                  setStuckQuestions(new Set());

                  // Clear all question timeouts
                  questionTimeouts.forEach(timeout => clearTimeout(timeout));
                  setQuestionTimeouts(new Map());

                  // Create fresh placeholder questions
                  const freshPlaceholders = createFallbackQuestions(config);
                  setGeneratedPaper({
                    config,
                    questions: freshPlaceholders,
                    answerKey: freshPlaceholders
                  });

                  // Start generation
                  startParallelGeneration(config, freshPlaceholders);
                }}
                disabled={isGenerating}
                className="flex items-center justify-center px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 font-medium shadow-sm hover:shadow-md"
              >
                <RefreshCw className="w-5 h-5 mr-2" />
                <span className="font-semibold text-sm sm:text-base">{isGenerating ? 'Generating...' : 'Regenerate Paper'}</span>
              </button>

              <button
                onClick={handleSavePaper}
                disabled={isSavingPaper}
                className="flex items-center justify-center px-4 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 font-medium shadow-sm hover:shadow-md"
              >
                <Save className="w-5 h-5 mr-2" />
                <span className="font-semibold text-sm sm:text-base">{isSavingPaper ? 'Saving...' : 'Save Paper'}</span>
              </button>

              <button
                onClick={handleDownloadPDFClick}
                disabled={isDownloadingPDF}
                className="flex items-center justify-center px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 font-medium shadow-sm hover:shadow-md"
              >
                <Download className="w-5 h-5 mr-2" />
                <span className="font-semibold text-sm sm:text-base">{isDownloadingPDF ? 'Generating...' : 'Download PDF'}</span>
              </button>

              <button
                onClick={handleDownloadDOCXClick}
                disabled={isDownloadingDOCX}
                className="flex items-center justify-center px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 font-medium shadow-sm hover:shadow-md"
              >
                <Download className="w-5 h-5 mr-2" />
                <span className="font-semibold text-sm sm:text-base">{isDownloadingDOCX ? 'Generating...' : 'Download DOCX'}</span>
              </button>
            </div>
          </div>

          {/* Timeout Message */}
          {showTimeoutMessage && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <svg className="w-5 h-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-yellow-800">
                    Generation Taking Longer Than Expected
                  </h3>
                  <div className="mt-2 text-sm text-yellow-700">
                    <p>We're still working on generating your questions. This may take a bit longer than usual, but all questions will be generated soon. Please be patient.</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Timeout Popup */}
          {showTimeoutPopup && (
            <div className="fixed top-4 right-4 z-50 max-w-sm">
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 shadow-lg">
                <div className="flex items-start">
                  <div className="flex-shrink-0">
                    <svg className="w-5 h-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3 flex-1">
                    <h3 className="text-sm font-medium text-yellow-800">
                      Generation Taking Longer
                    </h3>
                    <div className="mt-1 text-sm text-yellow-700">
                      <p>We're still working on your questions. Scroll to dismiss this message.</p>
                      {generationStartTime && (
                        <div className="mt-2 flex items-center gap-1.5 text-yellow-600">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          <span className="font-mono text-xs font-medium">
                            {Math.floor(elapsedTime / 60000).toString().padStart(2, '0')}:
                            {Math.floor((elapsedTime % 60000) / 1000).toString().padStart(2, '0')}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="ml-4 flex-shrink-0">
                    <button
                      onClick={() => setShowTimeoutPopup(false)}
                      className="text-yellow-400 hover:text-yellow-600"
                    >
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Completion Popup */}
          {showCompletionPopup && generationStats && (
            <div className="fixed top-4 right-4 z-50 max-w-sm">
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 shadow-lg">
                <div className="flex items-start">
                  <div className="flex-shrink-0">
                    <svg className="w-5 h-5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3 flex-1">
                    <h3 className="text-sm font-medium text-green-800">
                      Generation Complete!
                    </h3>
                    <div className="mt-1 text-sm text-green-700">
                      <p>
                        {generationStats.successful} of {generationStats.total} questions generated successfully.
                        {generationStats.failed > 0 && (
                          <span className="block mt-1">
                            {generationStats.failed} questions can be regenerated individually.
                          </span>
                        )}
                      </p>
                      {finalGenerationTime && (
                        <div className="mt-2 flex items-center gap-1.5 text-green-600">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          <span className="text-xs font-medium">
                            Completed in {finalGenerationTime}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="ml-4 flex-shrink-0">
                    <button
                      onClick={() => setShowCompletionPopup(false)}
                      className="text-green-400 hover:text-green-600"
                    >
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Question Paper */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <QuestionPaper
              paper={generatedPaper}
              showAnswerKey={showAnswerKey}
              onQuestionUpdate={handleQuestionUpdate}
              onQuestionDifficultyChange={handleQuestionDifficultyChange}
              stuckQuestions={stuckQuestions}
              onRegenerateQuestion={handleQuestionDifficultyChange}
              parsingCompleted={parsingCompleted}
              elapsedTime={elapsedTime}
              isGenerationInProgress={isGenerationInProgress}
              finalGenerationTime={finalGenerationTime}
            />
          </div>

          {/* Inline Feedback Section */}
          {!isGenerating && generatedPaper && (
            <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-xl shadow-sm border border-indigo-100 overflow-hidden mt-6">
              <div className="p-6">
                {!inlineFeedbackSubmitted ? (
                  <>
                    <div className="flex items-center gap-3 mb-4">
                      <div className="p-2 bg-indigo-600 rounded-lg">
                        <MessageSquare className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">How's the Question Paper?</h3>
                        <p className="text-sm text-gray-600">Your feedback helps us improve</p>
                      </div>
                    </div>

                    {/* Star Rating */}
                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Rate your experience with this paper
                      </label>
                      <div className="flex items-center gap-2">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setInlineFeedbackRating(star)}
                            onMouseEnter={() => setInlineFeedbackHover(star)}
                            onMouseLeave={() => setInlineFeedbackHover(0)}
                            className="transition-transform hover:scale-110 focus:outline-none"
                            disabled={inlineFeedbackSubmitting}
                          >
                            <Star
                              size={32}
                              className={`${star <= (inlineFeedbackHover || inlineFeedbackRating)
                                ? 'fill-yellow-400 text-yellow-400'
                                : 'text-gray-300'
                                } transition-colors`}
                            />
                          </button>
                        ))}
                        {inlineFeedbackRating > 0 && (
                          <span className="ml-3 text-sm font-medium text-gray-700">
                            {inlineFeedbackRating === 5 && '⭐ Excellent!'}
                            {inlineFeedbackRating === 4 && '😊 Great!'}
                            {inlineFeedbackRating === 3 && '👍 Good'}
                            {inlineFeedbackRating === 2 && '😐 Could be better'}
                            {inlineFeedbackRating === 1 && '😞 Needs improvement'}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Comment Field */}
                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Additional comments (optional)
                      </label>
                      <textarea
                        value={inlineFeedbackComment}
                        onChange={(e) => setInlineFeedbackComment(e.target.value)}
                        placeholder="What did you like? What could be improved?"
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none text-sm"
                        rows={3}
                        maxLength={500}
                        disabled={inlineFeedbackSubmitting}
                      />
                      <p className="text-xs text-gray-500 mt-1 text-right">
                        {inlineFeedbackComment.length}/500 characters
                      </p>
                    </div>

                    {/* Submit Button */}
                    <div className="flex justify-end">
                      <button
                        onClick={handleInlineFeedbackSubmit}
                        disabled={inlineFeedbackRating === 0 || inlineFeedbackSubmitting}
                        className={`px-6 py-3 rounded-lg font-medium transition-all flex items-center gap-2 ${inlineFeedbackRating === 0 || inlineFeedbackSubmitting
                          ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                          : 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white hover:from-indigo-700 hover:to-purple-700 shadow-lg hover:shadow-xl'
                          }`}
                      >
                        {inlineFeedbackSubmitting ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                            <span>Submitting...</span>
                          </>
                        ) : (
                          <>
                            <ThumbsUp size={18} />
                            <span>Submit Feedback</span>
                          </>
                        )}
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-6">
                    <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-3">
                      <ThumbsUp className="text-green-600" size={32} />
                    </div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">Thank You!</h3>
                    <p className="text-gray-600">
                      Your feedback has been recorded and will help us improve.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

        </div>
      </div>

      {/* Notification Popup */}
      <NotificationPopup
        isOpen={notification.isOpen}
        onClose={() => setNotification(prev => ({ ...prev, isOpen: false }))}
        title={notification.title}
        message={notification.message}
        type={notification.type}
      />

      {/* Feedback Modal */}
      <FeedbackModal
        isOpen={showFeedbackModal}
        onClose={() => setShowFeedbackModal(false)}
        onSubmit={handleFeedbackSubmit}
        actionType={feedbackAction}
        paperTitle={generatedPaper?.config.paperTitle}
        paperId={generatedPaper?.config.paperTitle}
      />

      {/* Community Prompt Modal */}
      {showCommunityPrompt && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <div className="text-center space-y-4">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto">
                <Users className="w-8 h-8 text-blue-600" />
              </div>

              <div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">Join Our Community!</h3>
                <p className="text-gray-600 text-sm">
                  Get updates, share feedback, and connect with other educators using our platform.
                </p>
              </div>

              <div className="flex flex-col gap-3">
                <button
                  onClick={handleJoinCommunity}
                  className="flex items-center justify-center px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                >
                  <MessageCircle className="w-4 h-4 mr-2" />
                  Join Community & Download
                </button>

                <button
                  onClick={handleJustDownload}
                  className="flex items-center justify-center px-4 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Just Download
                </button>
              </div>

              <button
                onClick={() => setShowCommunityPrompt(false)}
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Completion Modal */}
      {showCompletionModal && (() => {

        return (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl max-w-2xl w-full p-6">
              <div className="text-center space-y-4">
                {incompleteQuestions.length === 0 ? (
                  <>
                    <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                      {/* checkmark icon */}
                      <svg className="w-8 h-8 text-green-600" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-gray-900 mb-2">All Done!</h3>
                      <p className="text-gray-600 text-sm mb-2">
                        All questions were generated successfully{finalGenerationTime ? ` within ${finalGenerationTime.replace('m', ' minutes and').replace('s', ' seconds')}` : ''}.
                      </p>
                    </div>
                    <div className="flex gap-3">
                      <button
                        onClick={() => setShowCompletionModal(false)}
                        className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                      >
                        Continue
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto">
                      <RefreshCw className="w-8 h-8 text-orange-600" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-gray-900 mb-2">Generation Complete</h3>
                      <p className="text-gray-600 text-sm mb-4">
                        The backend processing has completed{finalGenerationTime ? ` in ${finalGenerationTime.replace('m', ' minutes and').replace('s', ' seconds')}` : ''}, but {incompleteQuestions.length} question{incompleteQuestions.length !== 1 ? 's' : ''} could not be generated.
                      </p>
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-800 mb-4">
                        <div className="flex items-start">
                          <svg className="w-4 h-4 mr-2 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                          </svg>
                          <div>
                            <p className="font-medium">Why did this happen?</p>
                            <p className="text-blue-700 mt-1">
                              The AI model has token limits that prevent generating all questions at once.
                              You can regenerate the missing questions individually.
                            </p>
                          </div>
                        </div>
                      </div>
                      <p className="text-gray-600 text-sm">
                        You can regenerate these questions individually using the buttons below.
                      </p>
                    </div>

                    <div className="max-h-60 overflow-y-auto space-y-2">
                      {incompleteQuestions.map((question, index) => (
                        <div key={question.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <div className="flex-1 text-left">
                            <p className="text-sm font-medium text-gray-900">
                              Question {index + 1} - {question.section}
                            </p>
                            <p className="text-xs text-gray-600">
                              {question.question || 'Question content not available'}
                            </p>
                          </div>
                          <button
                            onClick={() => regenerateQuestion(question.id)}
                            disabled={regeneratingQuestions.has(question.id)}
                            className="ml-3 px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {regeneratingQuestions.has(question.id) ? 'Regenerating...' : 'Regenerate'}
                          </button>
                        </div>
                      ))}
                    </div>

                    <div className="flex gap-3">
                      <button
                        onClick={() => setShowCompletionModal(false)}
                        className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                      >
                        Close
                      </button>
                      <button
                        onClick={() => {
                          // Regenerate all incomplete questions
                          incompleteQuestions.forEach(q => regenerateQuestion(q.id));
                          setShowCompletionModal(false);
                        }}
                        className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                      >
                        Regenerate All
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        );
      })()}
      <DownloadVerificationModal
        isOpen={showDownloadModal}
        onClose={() => setShowDownloadModal(false)}
        onConfirm={executeDownload}
        fileType={pendingDownloadType}
      />
    </div>
  );
};

export default PreviewScreen;



