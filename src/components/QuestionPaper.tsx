import React, { useState, useRef, useEffect } from 'react';
import { GeneratedPaper, GeneratedQuestion } from '../types';
import html2pdf from 'html2pdf.js';
import { TrendingDown, RefreshCw, TrendingUp, Loader2, CheckCircle, ArrowDown } from 'lucide-react';
import { safeRenderText } from '../utils/latexRenderer';
import { getTranslations, translateSectionName, translateInstruction, translateExamTitle, translateSubjectName, translateInstitutionName } from '../utils/languageTranslations';
import BlurQuestionContent from './BlurQuestionContent';

// Helper function to generate unique keys
const generateUniqueKey = (prefix: string, identifier: string, index?: number) => {
  return `${prefix}-${identifier}-${index !== undefined ? index : Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

// Helper to process question text - keeps code formatting for CS subjects
const formatPythonCode = (text: string): string => {
  if (!text) return text;

  // Keep HTML formatting as-is (AI adds it for Computer Science)
  // Only remove stray class attributes that aren't part of proper HTML tags
  let cleaned = text
    .replace(/\s+class="inline-code"\s+(?!>)/g, ' ') // Remove orphaned class attributes
    .replace(/\s+class='inline-code'\s+(?!>)/g, ' ');

  return cleaned;
};

// Function to calculate the current academic year
const getAcademicYear = (): string => {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1; // getMonth() returns 0-11, so add 1

  // Academic year runs from April 1st to March 31st
  // If current month is April (4) or later, we're in the academic year that started this year
  // If current month is before April, we're in the academic year that started last year
  if (currentMonth >= 4) {
    // We're in the academic year that started this year
    return `${currentYear}-${(currentYear + 1).toString().slice(-2)}`;
  } else {
    // We're in the academic year that started last year
    return `${currentYear - 1}-${currentYear.toString().slice(-2)}`;
  }
};

interface QuestionPaperProps {
  paper: GeneratedPaper;
  showAnswerKey: boolean;
  onQuestionUpdate?: (questionId: string, newQuestion: GeneratedQuestion) => void;
  onQuestionDifficultyChange?: (questionId: string, difficulty: number, additionalDetails?: string, questionType?: string) => Promise<void>;
  stuckQuestions?: Set<string>;
  onRegenerateQuestion?: (questionId: string, difficulty: number, additionalDetails?: string, questionType?: string) => Promise<void>;
  parsingCompleted?: boolean; // New prop to track when frontend parsing is complete
  elapsedTime?: number;
  isGenerationInProgress?: boolean;
  finalGenerationTime?: string | null;
}

const QuestionPaper: React.FC<QuestionPaperProps> = ({
  paper,
  showAnswerKey,
  onQuestionUpdate,
  onQuestionDifficultyChange,
  stuckQuestions = new Set(),
  onRegenerateQuestion,
  parsingCompleted = false, // Default to false for safety
  elapsedTime = 0,
  isGenerationInProgress = false,
  finalGenerationTime = null
}) => {
  const { config, questions } = paper;

  // Get language-specific translations
  const t = getTranslations(config.subject || '');

  // Debug logging for optional questions (commented out to reduce console noise)
  // console.log('🔍 DEBUG: QuestionPaper received questions:', questions.length);
  // questions.forEach((question, index) => {
  //   console.log(`🔍 DEBUG: Question ${index + 1}: section=${question.section}, isOptional=${question.isOptional}, question=${question.question.substring(0, 50)}...`);
  // });
  const [updatingQuestions, setUpdatingQuestions] = useState<Set<string>>(new Set());
  const [errorQuestions, setErrorQuestions] = useState<Set<string>>(new Set());
  const [expandedRegenerate, setExpandedRegenerate] = useState<Set<string>>(new Set());
  const [regenerationRequested, setRegenerationRequested] = useState<Set<string>>(new Set());
  const [showNotification, setShowNotification] = useState(true);
  const [isGenerating, setIsGenerating] = useState(true);
  const [textareaValues, setTextareaValues] = useState<{ [key: string]: string }>({});

  // Reset regeneration state when questions are updated
  useEffect(() => {
    // Clear regeneration state and collapse sections for questions that are no longer being updated
    setRegenerationRequested(prev => {
      const newSet = new Set(prev);
      questions.forEach(question => {
        // Clear regeneration state for questions that are no longer being updated
        if (!updatingQuestions.has(question.id) && !question.isGenerating && !question.isPlaceholder) {
          newSet.delete(question.id);
        }
      });
      return newSet;
    });

    // Auto-collapse regeneration sections for questions that are no longer being updated
    setExpandedRegenerate(prev => {
      const newSet = new Set(prev);
      questions.forEach(question => {
        // Collapse regeneration section for questions that are no longer being updated
        if (!updatingQuestions.has(question.id) && !question.isGenerating && !question.isPlaceholder) {
          newSet.delete(question.id);
        }
      });
      return newSet;
    });
  }, [questions, updatingQuestions]);

  // Check if paper is still being generated
  useEffect(() => {
    const hasGeneratingQuestions = questions.some(q =>
      q.isGenerating ||
      !q.question ||
      q.question.includes('Generating') ||
      q.question.includes('Please regenerate')
    );
    setIsGenerating(hasGeneratingQuestions);
  }, [questions]);

  // Handle scroll to hide notification
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 200) {
        setShowNotification(false);
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleDifficultyChange = async (questionId: string, difficulty: number, additionalDetails?: string, questionType?: string) => {
    if (!onQuestionDifficultyChange) return;
    // Ensure difficulty is integer between 1 and 10
    const safeDifficulty = Math.max(1, Math.min(10, Math.round(difficulty)));
    setUpdatingQuestions(prev => new Set(prev).add(questionId));
    // Set isGenerating on the question object to trigger shimmer skeleton
    const qIndex = questions.findIndex(q => q.id === questionId);
    if (qIndex !== -1) {
      questions[qIndex] = { ...questions[qIndex], isGenerating: true };
    }
    setErrorQuestions(prev => {
      const newSet = new Set(prev);
      newSet.delete(questionId); // Clear any previous error
      return newSet;
    });
    try {
      await onQuestionDifficultyChange(questionId, safeDifficulty, additionalDetails, questionType);
    } catch (error) {

      setErrorQuestions(prev => new Set(prev).add(questionId));
    } finally {
      setUpdatingQuestions(prev => {
        const newSet = new Set(prev);
        newSet.delete(questionId);
        return newSet;
      });
    }
  };

  // --- Batched regeneration implementation ---
  const pendingBatchRef = useRef<{ [section: string]: { items: { questionId: string; difficulty: number; additionalDetails?: string; additionalPrompt?: string; setDifficulty?: (d: number) => void; questionType?: 'mcq' | 'short' | 'long' | 'competency' | 'assertion-reason' | 'comprehension' }[]; timer?: any } }>({});

  const enqueueBatchRegeneration = (questionId: string, difficulty: number, additionalDetails?: string, additionalPrompt?: string, setDifficulty?: (d: number) => void) => {
    // Ensure difficulty is integer between 1 and 10
    const safeDifficulty = Math.max(1, Math.min(10, Math.round(difficulty)));

    const q = questions.find(q => q.id === questionId);
    const sectionName = q?.section || 'General';

    // CRITICAL: Only set updating state here when actually starting regeneration
    // This ensures shimmer only shows when regeneration API call is made

    console.trace('Stack trace for updatingQuestions.add()'); // Show where this was called from
    setUpdatingQuestions(prev => new Set(prev).add(questionId));
    setErrorQuestions(prev => { const s = new Set(prev); s.delete(questionId); return s; });

    // Find the correct question type from the section
    let questionType = q?.type;
    if (!questionType && config && config.sections) {
      const sectionObj = config.sections.find(sec => sec.name === sectionName);
      if (sectionObj && sectionObj.type) {
        questionType = sectionObj.type;
      }
    }

    // If only one question, flush immediately (no batching)
    if (pendingBatchRef.current[sectionName]?.items?.length === 0 || !pendingBatchRef.current[sectionName]) {
      // Single-question regeneration: flush immediately
      const item = { questionId, difficulty: safeDifficulty, additionalDetails, additionalPrompt, setDifficulty, questionType };
      pendingBatchRef.current[sectionName] = { items: [item] } as any;
      void flushBatch(sectionName);
    } else {
      // Batched regeneration: add to batch and wait
      pendingBatchRef.current[sectionName].items.push({ questionId, difficulty: safeDifficulty, additionalDetails, additionalPrompt, setDifficulty, questionType });

      clearTimeout(pendingBatchRef.current[sectionName].timer);
      pendingBatchRef.current[sectionName].timer = setTimeout(() => {

        void flushBatch(sectionName);
      }, 300);
    }
  };

  const flushBatch = async (sectionName: string) => {

    const batch = pendingBatchRef.current[sectionName];
    if (!batch || batch.items.length === 0) {

      return;
    }

    const items = batch.items.splice(0, batch.items.length);

    const apiBaseUrl = import.meta.env.DEV ? 'http://localhost:8080' : '';

    try {

      const requestBody = {
        config: { ...config, questions },
        updates: items.map(it => ({
          questionId: it.questionId,
          difficulty: it.difficulty,
          additionalDetails: it.additionalDetails?.trim() || undefined,
          additionalPrompt: it.additionalPrompt?.trim() || undefined, // Include additional prompt
          questionType: it.questionType // Ensure correct type is sent
        }))
      };
      const response = await fetch(`${apiBaseUrl}/api/update-questions-batch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        const errorData = await response.json();

        throw new Error(errorData.error || 'Failed to update questions');
      }

      const data = await response.json();

      const results: any[] = data.results || [];

      results.forEach(result => {
        const item = items.find(i => i.questionId === result.questionId);
        if (!item) return;
        if (result.success && result.question && onQuestionUpdate) {
          onQuestionUpdate(result.questionId, result.question);
          if (item.setDifficulty) item.setDifficulty(item.difficulty);
        } else {
          setErrorQuestions(prev => new Set(prev).add(result.questionId));
        }
        setUpdatingQuestions(prev => { const s = new Set(prev); s.delete(result.questionId); return s; });
      });
    } catch (err) {

      items.forEach(it => {
        setErrorQuestions(prev => new Set(prev).add(it.questionId));
        setUpdatingQuestions(prev => { const s = new Set(prev); s.delete(it.questionId); return s; });
      });
    }
  };

  // Function to handle individual question regeneration with additional prompt support
  const handleQuestionRegeneration = (questionId: string, difficulty: number, additionalPrompt?: string, setDifficulty?: (difficulty: number) => void) => {

    // Use the batch mechanism - pass additionalPrompt as additionalDetails since that's what the user typed
    enqueueBatchRegeneration(questionId, difficulty, additionalPrompt, undefined, setDifficulty);
  };

  // Helper function to render answers consistently
  const renderAnswer = (answer: any, question?: any) => {
    // Handle null/undefined/empty cases
    if (!answer || answer === null || answer === undefined) {
      return 'Answer not available';
    }

    // MCQ Enhancement: For MCQ questions, show option letter + full text
    if (question && question.type === 'mcq' && question.options && Array.isArray(question.options)) {
      if (typeof answer === 'string') {
        // Try to find the option by letter (A, B, C, D) or by matching text
        let optionIndex = -1;
        const answerUpper = answer.trim().toUpperCase();

        // Check if answer is just a letter (A, B, C, D)
        if (answerUpper.length === 1 && answerUpper >= 'A' && answerUpper <= 'Z') {
          optionIndex = answerUpper.charCodeAt(0) - 'A'.charCodeAt(0);
        } else {
          // Try to find by matching text
          optionIndex = question.options.findIndex((opt: string) =>
            opt.trim().toLowerCase() === answer.trim().toLowerCase()
          );
        }

        // If we found a valid option, render it with letter + text
        if (optionIndex >= 0 && optionIndex < question.options.length) {
          const optionLetter = String.fromCharCode(65 + optionIndex); // Convert to A, B, C, D
          const optionText = question.options[optionIndex];
          const renderedText = safeRenderText(optionText);

          return (
            <span>
              <strong>{optionLetter}.</strong>{' '}
              {renderedText.includes('<sup>') || renderedText.includes('<sub>') || renderedText.includes('math-') ? (
                <span dangerouslySetInnerHTML={{ __html: renderedText }} />
              ) : (
                renderedText
              )}
            </span>
          );
        }
      }
    }

    if (typeof answer === 'string') {
      // Use LaTeX renderer for mathematical expressions
      const renderedAnswer = safeRenderText(answer);

      // Check if the answer contains HTML tags (like <sup>, <sub>, or math expressions)
      if (renderedAnswer.includes('<sup>') || renderedAnswer.includes('<sub>') || renderedAnswer.includes('math-')) {
        return <span dangerouslySetInnerHTML={{ __html: renderedAnswer }} />;
      }
      return renderedAnswer.trim() || 'Answer not available';
    }

    // Handle arrays (for competency questions with multiple answers)
    if (Array.isArray(answer)) {
      return (
        <div className="space-y-2">
          {answer.map((ans, index) => (
            <div key={index} className="text-sm">
              <span className="font-medium">{index + 1}.</span>
              {(() => {
                const renderedAns = safeRenderText(ans);
                if (renderedAns.includes('<sup>') || renderedAns.includes('<sub>') || renderedAns.includes('math-')) {
                  return <span dangerouslySetInnerHTML={{ __html: renderedAns }} />;
                }
                return renderedAns;
              })()}
            </div>
          ))}
        </div>
      );
    }

    if (typeof answer === 'object' && answer !== null) {
      // If it has a final_answer property, use that
      if (answer.final_answer) {
        return (
          <div className="space-y-1">
            <div className="font-medium">{answer.final_answer}</div>
            {answer.explanation && (
              <div className="text-sm text-gray-600">
                {answer.explanation}
              </div>
            )}
          </div>
        );
      }

      // If it's an object with other properties, render them
      return (
        <div className="space-y-1">
          {Object.entries(answer).map(([key, value]) => (
            <div key={key} className="text-sm">
              <span className="font-medium">{key.replace(/_/g, ' ')}:</span> {typeof value === 'object' ? JSON.stringify(value) : String(value)}
            </div>
          ))}
        </div>
      );
    }

    // Fallback for any other type
    return String(answer) || 'Answer not available';
  };

  // Helper function to group questions by section
  const groupQuestionsBySection = () => {
    const grouped: { [key: string]: { questions: any[], sectionInfo: any } } = {};
    let currentQuestionIndex = 0;

    config.sections.forEach(section => {
      const totalQuestionsInSection = section.questionCount + (section.optionalQuestions || 0);
      const sectionQuestions = questions.slice(currentQuestionIndex, currentQuestionIndex + totalQuestionsInSection);

      grouped[section.name] = {
        questions: sectionQuestions,
        sectionInfo: section
      };
      currentQuestionIndex += totalQuestionsInSection;
    });

    return grouped;
  };

  const renderQuestion = (question: any, index: number) => {
    const questionNumber = index + 1;
    const isUpdating = updatingQuestions.has(question.id);
    const isPlaceholder = question.isPlaceholder;
    const hasError = errorQuestions.has(question.id);
    const isGenerating = question.isGenerating || updatingQuestions.has(question.id);

    // DEBUG: Log if shimmer is showing when it shouldn't
    if (isGenerating) {
    }

    // Check if question has valid content
    const hasValidContent = question.question &&
      question.question.trim().length > 0 &&
      !question.question.includes('Generating') &&
      !question.question.includes('Regenerating') &&
      !question.question.includes('Question content will be generated') &&
      !question.question.includes('not available') &&
      !question.question.includes('could not be generated') &&
      !question.question.includes('please regenerate') &&
      !question.question.includes('Question not available') &&
      !question.question.includes('failed to generate');

    // Debug log for comprehension questions
    if (question.type === 'comprehension') {
      // Debug logging removed for production
    }

    // Show fallback ONLY when parsing is completed AND not currently regenerating AND (stuck OR invalid content)
    // This prevents premature fallback display during streaming/parsing phase and during active regeneration
    const shouldShowFallback = parsingCompleted && !isGenerating && !isUpdating && (stuckQuestions.has(question.id) || (!isGenerating && !hasValidContent));

    // CRITICAL DEBUG: Check if BlurQuestionContent will render
    if (question.type === 'comprehension') {
    }

    // Ensure difficulty is integer between 1 and 10
    const [currentDifficulty, setCurrentDifficulty] = useState(Math.max(1, Math.min(10, Math.round(question.difficulty || 5))));
    const [lastQuestionId, setLastQuestionId] = useState(question.id);

    const shouldShowRegeneration = onQuestionDifficultyChange && !isPlaceholder && !isGenerating && !question.question?.includes('Generating') && !question.question?.includes('Regenerating');

    // Update difficulty when question changes, but preserve user-selected difficulty during regeneration
    useEffect(() => {
      // Only update difficulty if this is a completely new question, not a regeneration
      if (question.id !== lastQuestionId) {
        setCurrentDifficulty(Math.max(1, Math.min(10, Math.round(question.difficulty || 5))));
        setLastQuestionId(question.id);
      }
    }, [question.id, lastQuestionId]);

    return (
      <tr key={question.id} className={`border-b border-gray-300 transition-all duration-300 ${isUpdating ? 'bg-blue-50' : isGenerating ? 'bg-blue-50' : isPlaceholder ? 'bg-yellow-50' : hasError ? 'bg-red-50' : ''}`}>
        <td className="border-r border-gray-300 p-2 sm:p-3 text-center font-medium w-12 sm:w-16 text-xs sm:text-sm">
          <span>{questionNumber}</span>
        </td>
        <td className="border-r border-gray-300 p-2 sm:p-3">
          <div className="space-y-2 sm:space-y-3">
            <div className={`transition-all duration-300 ${isUpdating ? 'opacity-50 question-updating' : 'opacity-100'}`}>
              {shouldShowFallback ? (
                // Show fallback UI for any question without valid content
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-2">
                        <svg className="w-5 h-5 text-amber-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                        <span className="text-sm font-semibold text-amber-900">Generation Incomplete</span>
                      </div>
                      <p className="text-sm text-amber-700 mb-3 leading-relaxed">
                        {isGenerating ? 'This question is being generated. Please wait...' : 'This question couldn\'t be generated within the time limit. Click below to try again.'}
                      </p>
                      {!isGenerating && (
                        <div className="flex space-x-2">
                          <button
                            onClick={() => onRegenerateQuestion?.(
                              question.id,
                              question.difficulty || 5, // Use question's difficulty or default to 5
                              question.additionalDetails || '', // Use question's additional details if any
                              question.type
                            )}
                            className="px-4 py-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white text-sm rounded-lg hover:from-blue-600 hover:to-blue-700 transition-all flex items-center shadow-sm hover:shadow-md transform hover:scale-105 active:scale-95"
                          >
                            <RefreshCw className="w-4 h-4 mr-2" />
                            Try Again
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  {/* Direct render for comprehension questions */}
                  {question.type === 'comprehension' && question.passage ? (
                    <div className="space-y-3">
                      {/* Passage Section */}
                      <div className="mb-4 p-4 bg-green-50 border-l-4 border-green-600 rounded-r-lg">
                        <div className="text-green-800 font-bold text-base mb-3 flex items-center">
                          <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M9 4.804A7.968 7.968 0 005.5 4c-1.255 0-2.443.29-3.5.804v10A7.969 7.969 0 015.5 14c1.669 0 3.218.51 4.5 1.385A7.962 7.962 0 0114.5 14c1.255 0 2.443.29 3.5.804v-10A7.968 7.968 0 0014.5 4c-1.255 0-2.443.29-3.5.804V12a1 1 0 11-2 0V4.804z" />
                          </svg>
                          Passage:
                        </div>
                        <div className="text-gray-800 text-sm leading-relaxed break-words" dangerouslySetInnerHTML={{ __html: question.passage }} />
                      </div>

                      {/* Sub-Questions Section */}
                      <div className="ml-2 sm:ml-4 space-y-3">
                        {question.subQuestionType === 'mcq' && question.options ? (
                          // MCQ sub-questions with options
                          question.options.map((mcq: any, idx: number) => (
                            <div key={idx} className="space-y-2">
                              <div className="flex items-start">
                                <span className="font-semibold text-gray-700 mr-2">{String.fromCharCode(97 + idx)})</span>
                                <div className="flex-1">
                                  <div className="text-gray-800 text-sm font-medium" dangerouslySetInnerHTML={{ __html: mcq.q || mcq }} />

                                  {/* MCQ Options */}
                                  {mcq.opts && Array.isArray(mcq.opts) && (
                                    <div className="mt-2 ml-4 space-y-1">
                                      {mcq.opts.map((opt: string, optIdx: number) => (
                                        <div key={optIdx} className="flex items-start">
                                          <span className="text-gray-600 mr-2 text-sm">{String.fromCharCode(65 + optIdx)}.</span>
                                          <span className="text-gray-700 text-sm" dangerouslySetInnerHTML={{ __html: opt }} />
                                        </div>
                                      ))}
                                    </div>
                                  )}

                                  {/* Show answer in answer key mode */}
                                  {showAnswerKey && Array.isArray(question.answer) && question.answer[idx] && (
                                    <div className="mt-2 p-3 bg-green-50 border-l-4 border-green-500 rounded">
                                      <div className="text-green-800 font-medium text-sm">
                                        Answer: <span className="font-bold">{question.answer[idx]}</span>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))
                        ) : (
                          // Short answer sub-questions
                          question.subQuestions?.map((subQ: string, idx: number) => (
                            <div key={idx} className="flex items-start">
                              <span className="font-semibold text-gray-700 mr-2 mt-0.5">{String.fromCharCode(97 + idx)})</span>
                              <div className="flex-1">
                                <div className="text-gray-800 text-sm" dangerouslySetInnerHTML={{ __html: subQ }} />

                                {/* Show answer in answer key mode */}
                                {showAnswerKey && question.subAnswers && question.subAnswers[idx] && (
                                  <div className="mt-2 p-3 bg-green-50 border-l-4 border-green-500 rounded">
                                    <div className="text-green-800 font-medium text-sm mb-1">Answer:</div>
                                    <div className="text-green-700 text-sm break-words" dangerouslySetInnerHTML={{ __html: question.subAnswers[idx] }} />
                                  </div>
                                )}
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  ) : (
                    <BlurQuestionContent
                      question={question}
                      isGenerating={isGenerating}
                      isPlaceholder={isPlaceholder}
                      hasError={hasError}
                      showAnswerKey={showAnswerKey}
                      onQuestionRegeneration={(questionId, difficulty, additionalDetails, setDifficulty) => handleQuestionRegeneration(questionId, difficulty, additionalDetails, setDifficulty)}
                      onQuestionDifficultyChange={onQuestionDifficultyChange}
                    />
                  )}
                </>
              )}
            </div>

            {/* Compact Regenerate Section - Only show for completed questions */}
            {shouldShowRegeneration && (
              <div className="pt-2 border-t border-gray-200">
                {isUpdating ? (
                  <div className="flex items-center justify-center space-x-2 text-blue-600 py-1">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    <span className="text-xs">Regenerating...</span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {/* Compact Header with Toggle */}
                    <div className="flex items-center justify-between">
                      <button
                        onClick={() => {
                          setExpandedRegenerate(prev => {
                            const newSet = new Set(prev);
                            if (newSet.has(question.id)) {
                              newSet.delete(question.id);
                            } else {
                              newSet.add(question.id);
                              // Automatically enable regeneration when section is expanded
                              setRegenerationRequested(prevReq => new Set(prevReq).add(question.id));
                            }
                            return newSet;
                          });
                        }}
                        className="flex items-center space-x-1 text-xs font-medium text-gray-600 hover:text-gray-900 transition-colors"
                      >
                        <span>Regenerate Question</span>
                        {/* Show indicator if additional details exist */}
                        {false && (
                          <div className="w-2 h-2 bg-blue-500 rounded-full" title="Additional details saved"></div>
                        )}
                        <svg
                          className={`w-3 h-3 transition-transform ${expandedRegenerate.has(question.id) ? 'rotate-180' : ''}`}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>

                      {/* Current Difficulty Level - Display Only */}
                      <div className="flex items-center space-x-2">
                        <span className="text-xs text-gray-500">
                          Difficulty Level {currentDifficulty}
                        </span>
                      </div>
                    </div>

                    {/* Collapsible Advanced Options */}
                    {expandedRegenerate.has(question.id) && (
                      <div className="space-y-1.5 bg-gray-50 p-2 rounded border">

                        {/* Difficulty Controls */}
                        <div className="flex items-center space-x-3">
                          <span className="text-xs font-medium text-gray-700">Difficulty Level</span>
                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() => {

                                if (currentDifficulty > 1) {
                                  setCurrentDifficulty(currentDifficulty - 1);
                                }

                              }}
                              disabled={currentDifficulty <= 1}
                              className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${currentDifficulty > 1
                                  ? 'bg-red-100 text-red-600 hover:bg-red-200'
                                  : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                }`}
                            >
                              -
                            </button>
                            <div className="min-w-[1.5rem] text-center">
                              <span className="text-xs font-semibold text-gray-800">{currentDifficulty}</span>
                            </div>
                            <button
                              onClick={() => {

                                if (currentDifficulty < 10) {
                                  setCurrentDifficulty(currentDifficulty + 1);
                                }

                              }}
                              disabled={currentDifficulty >= 10}
                              className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${currentDifficulty < 10
                                  ? 'bg-green-100 text-green-600 hover:bg-green-200'
                                  : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                }`}
                            >
                              +
                            </button>
                          </div>
                        </div>

                        {/* Additional Prompt Input */}
                        <div className="space-y-1">
                          <label className="text-xs font-medium text-gray-700">Additional Instructions (Optional)</label>
                          <textarea
                            placeholder="Add specific instructions for this question (e.g., 'Make it more practical', 'Focus on applications')"
                            className="w-full px-2 py-1 text-xs border border-gray-300 rounded resize-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                            rows={2}
                            onMouseDown={(e) => e.stopPropagation()}
                            onFocus={(e) => e.stopPropagation()}
                            onKeyDown={(e) => e.stopPropagation()}
                            onKeyUp={(e) => e.stopPropagation()}
                            onInput={(e) => e.stopPropagation()}
                            onChange={(e) => {
                              e.stopPropagation();
                              const value = e.target.value;
                              // Update local state immediately
                              setTextareaValues(prev => ({
                                ...prev,
                                [question.id]: value
                              }));

                            }}
                            value={textareaValues[question.id] || question.additionalPrompt || ''}
                          />
                        </div>

                        {/* Advanced Regenerate Button */}
                        <button
                          onClick={() => {
                            const currentValue = textareaValues[question.id] || question.additionalPrompt || '';

                            setRegenerationRequested(prev => new Set(prev).add(question.id));
                            handleQuestionRegeneration(question.id, Math.max(1, Math.min(10, Math.round(currentDifficulty))), currentValue, setCurrentDifficulty);
                          }}
                          className="w-full px-2 py-1 text-xs rounded font-medium transition-colors bg-blue-100 text-blue-700 hover:bg-blue-200"
                        >
                          Click to Regenerate
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </td>
        <td className="p-2 sm:p-3 text-center font-medium w-12 sm:w-16 text-xs sm:text-sm">
          {question.marks}
        </td>
      </tr>
    );
  };

  const renderSectionHeader = (sectionName: string, sectionInfo: any, questionStartIndex: number, sectionIndex: number) => {
    const hasOptionalQuestions = (sectionInfo.optionalQuestions || 0) > 0;
    const totalQuestions = sectionInfo.questionCount + (sectionInfo.optionalQuestions || 0);
    const isAssertionReason = sectionName.toLowerCase().includes('assertion reason');

    return (
      <tr key={generateUniqueKey('section', sectionName, sectionIndex)} className="border-b-2 border-gray-300">
        <td colSpan={3} className="p-3 sm:p-4">
          <div className="text-center">
            <h4 className="text-lg sm:text-xl font-bold text-gray-900 mb-1">
              {translateSectionName(sectionName, config.subject || '').toUpperCase()}
            </h4>
            {isAssertionReason && (
              <div className="mb-3 p-3 bg-purple-50 border border-purple-200 rounded-lg text-left">
                <div className="text-purple-800 font-medium text-sm mb-2">{t.generalInstructions}:</div>
                <div className="text-purple-700 text-xs space-y-1">
                  <p>{t.assertionReasonInstruction}</p>
                  <p>{t.selectAppropriateOption}</p>
                  <div className="ml-2 space-y-1">
                    <p><strong>A.</strong> {t.assertionReasonOptionA}</p>
                    <p><strong>B.</strong> {t.assertionReasonOptionB}</p>
                    <p><strong>C.</strong> {t.assertionReasonOptionC}</p>
                    <p><strong>D.</strong> {t.assertionReasonOptionD}</p>
                  </div>
                </div>
              </div>
            )}
            {hasOptionalQuestions ? (
              <p className="text-sm sm:text-base text-gray-700">
                {t.attemptAny} {sectionInfo.questionCount} {t.outOf} {totalQuestions} {t.questions.toLowerCase()}
                {' '}({sectionInfo.questionCount} {t.questions.toLowerCase()} × {sectionInfo.marksPerQuestion} {t.marks.toLowerCase()}{sectionInfo.marksPerQuestion > 1 ? '' : ''})
              </p>
            ) : (
              <p className="text-sm sm:text-base text-gray-700">
                {t.questions} {questionStartIndex + 1} to {questionStartIndex + sectionInfo.questionCount}
                {' '}({sectionInfo.questionCount} {t.questions.toLowerCase()} × {sectionInfo.marksPerQuestion} {t.marks.toLowerCase()}{sectionInfo.marksPerQuestion > 1 ? '' : ''})
              </p>
            )}
          </div>
        </td>
      </tr>
    );
  };

  return (
    <div className="max-w-4xl mx-auto bg-white overflow-x-hidden" id="question-paper">
      {/* Header */}
      <div className="text-center border-b-2 border-gray-900 pb-4 sm:pb-6 mb-4 sm:mb-6">
        {config.institutionName && config.institutionName.trim() && (
          <h1 className="text-lg sm:text-2xl font-bold text-gray-900 mb-2">
            {translateInstitutionName(config.institutionName, config.subject || '').toUpperCase()}
          </h1>
        )}
        <h2 className="text-base sm:text-xl font-semibold text-gray-800 mb-2">
          {translateSubjectName(config.subject || 'SUBJECT', config.subject || '').toUpperCase()}
        </h2>
        <h3 className="text-base sm:text-lg font-semibold text-gray-800 mb-2">
          {t.class}: {config.className?.toUpperCase() || 'CLASS'} ({getAcademicYear()})
        </h3>
        <h4 className="text-sm sm:text-lg font-medium text-gray-700 mb-3 sm:mb-4">
          {translateExamTitle(config.paperTitle || 'QUESTION PAPER', config.subject || '').toUpperCase()}
        </h4>

        <div className="flex justify-between items-center text-xs sm:text-sm">
          <div className="text-left">
            <p className="font-semibold">{t.time}: {config.totalTime || 0} {(config.totalTime || 0) > 1 ? t.hours : t.hour}</p>
          </div>
          <div className="text-right">
            <p className="font-semibold">{t.maximumMarks} – {config.totalMarks || 0}</p>
          </div>
        </div>
      </div>

      {/* Generation Notification */}
      {showNotification && (
        <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50 max-w-md mx-auto">
          <div className={`bg-white border-2 rounded-lg shadow-lg p-4 transition-all duration-500 ${isGenerating
              ? 'border-blue-500 bg-blue-50'
              : 'border-green-500 bg-green-50'
            }`}>
            <div className="flex items-center space-x-3">
              {isGenerating ? (
                <>
                  <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                  <div className="flex-1">
                    <h3 className="font-semibold text-blue-800">Generating Question Paper</h3>
                    <p className="text-sm text-blue-700">Please wait while we create your questions...</p>
                    {isGenerationInProgress && (
                      <div className="mt-2 flex items-center gap-1.5 text-blue-600">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span className="font-mono text-xs font-medium">
                          {Math.floor(elapsedTime / 60000)}:{Math.floor((elapsedTime % 60000) / 1000).toString().padStart(2, '0')}
                        </span>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <CheckCircle className="w-5 h-5 text-green-600" />
                  <div className="flex-1">
                    <h3 className="font-semibold text-green-800">Question Paper Ready!</h3>
                    <p className="text-sm text-green-700">Scroll down to view your generated paper</p>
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
                </>
              )}
            </div>
            <div className="mt-3 flex items-center justify-between">
              <div className="flex items-center space-x-2 text-xs text-gray-600">
                <ArrowDown className="w-4 h-4" />
                <span>Scroll down to see the paper</span>
              </div>
              <button
                onClick={() => setShowNotification(false)}
                className="text-gray-500 hover:text-gray-700 transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Instructions */}
      {config.instructions && config.instructions.length > 0 && (
        <div className="mb-8 sm:mb-12">
          <h4 className="font-bold text-gray-900 mb-3 sm:mb-4 underline text-sm sm:text-base">{t.generalInstructions}:</h4>
          <ul className="list-disc list-inside space-y-2 text-gray-800 text-xs sm:text-sm">
            {config.instructions.map((instruction, index) => (
              <li key={index} className="break-words">{translateInstruction(instruction, config.subject || '')}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Questions Table */}
      {questions && questions.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full border-2 border-gray-900 min-w-full">
            <thead>
              <tr className="bg-gray-100">
                <th className="border-r border-gray-300 p-2 sm:p-3 font-bold text-gray-900 w-12 sm:w-16 text-xs sm:text-sm">{t.questionNumber}</th>
                <th className="border-r border-gray-300 p-2 sm:p-3 font-bold text-gray-900 text-xs sm:text-sm">{t.questions.toUpperCase()}</th>
                <th className="p-2 sm:p-3 font-bold text-gray-900 w-12 sm:w-16 text-xs sm:text-sm">{t.marks.toUpperCase()}</th>
              </tr>
            </thead>
            <tbody>
              {(() => {
                const groupedSections = groupQuestionsBySection();
                const tableRows: JSX.Element[] = [];
                let globalQuestionIndex = 0;

                config.sections.forEach((section, sectionIndex) => {
                  const sectionData = groupedSections[section.name];
                  if (sectionData) {
                    // Add section header with unique key
                    tableRows.push(renderSectionHeader(section.name, sectionData.sectionInfo, globalQuestionIndex, sectionIndex));

                    // Add questions for this section
                    sectionData.questions.forEach((question, localIndex) => {
                      tableRows.push(renderQuestion(question, globalQuestionIndex));
                      globalQuestionIndex++;
                    });
                  }
                });

                return tableRows;
              })()}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="text-center py-8">
          <div className="text-red-600 mb-2">
            <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Questions Generation Failed</h3>
          <p className="text-gray-600 mb-4">
            Unable to generate questions. This could be due to:
          </p>
          <ul className="text-sm text-gray-600 text-left max-w-md mx-auto space-y-1">
            <li>• API key limit reached</li>
            <li>• Invalid API key</li>
            <li>• Network connectivity issues</li>
            <li>• OpenRouter service temporarily unavailable</li>
          </ul>
          <p className="text-gray-500 text-sm mt-4">
            Please check your API key or try again later.
          </p>
        </div>
      )}

      {/* Page number and Footer */}
      <div className="mt-6 text-center">
        <div className="text-gray-600 mb-4">
          <p>1</p>
        </div>

        {/* Beautiful Footer */}
        <div className="border-t border-gray-300 pt-4">
          <div className="flex items-center justify-center space-x-2 text-sm text-gray-500">
            <span>Developed by</span>
            <a
              href="https://theankushjain.blogspot.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:text-blue-800 font-semibold transition-colors duration-200 hover:underline"
            >
              Ankush Jain
            </a>
          </div>
          <div className="text-xs text-gray-400 mt-1">
            Question Paper Generator
          </div>
        </div>
      </div>

      {/* Answer Key (if shown) - Board Format */}
      {showAnswerKey && questions && questions.length > 0 && (
        <div className="mt-12 pt-8 border-t-2 border-gray-900">
          <h3 className="text-2xl font-bold text-gray-900 mb-2 text-center uppercase">Marking Scheme</h3>
          <h4 className="text-lg text-gray-700 mb-8 text-center">{t.answerKey} as per {config.board || 'Board'} Guidelines</h4>

          {/* Group questions by section */}
          {(() => {
            const sections = new Map<string, typeof questions>();

            questions.forEach((question) => {
              const sectionName = question.section || 'General';
              if (!sections.has(sectionName)) {
                sections.set(sectionName, []);
              }
              sections.get(sectionName)!.push(question);
            });

            return Array.from(sections.entries()).map(([sectionName, sectionQuestions]) => (
              <div key={sectionName} className="mb-8">
                {sections.size > 1 && (
                  <div className="bg-gray-100 border-l-4 border-gray-800 px-4 py-2 mb-4">
                    <h5 className="text-base font-bold text-gray-900 uppercase">{sectionName}</h5>
                  </div>
                )}

                <div className="space-y-4">
                  {sectionQuestions.map((question) => {
                    const questionNumber = questions.indexOf(question) + 1;
                    const isMCQ = question.type === 'mcq';
                    const isAssertionReason = question.type === 'assertion-reason';
                    const isCompetency = Array.isArray(question.answer) && question.answer.length > 1;
                    const isComprehension = question.type === 'comprehension';

                    return (
                      <div key={`answer-${question.id}`} className="border-b border-gray-200 pb-4 last:border-b-0">
                        <div className="flex items-start space-x-3">
                          <div className="flex-shrink-0 min-w-[4rem]">
                            <span className="font-bold text-gray-900 text-base">Q.{questionNumber}</span>
                            {question.marks && (
                              <span className="ml-2 text-sm text-gray-600">[{question.marks} {question.marks === 1 ? 'mark' : 'marks'}]</span>
                            )}
                            {question.isOptional && (
                              <span className="block text-xs text-blue-700 font-semibold mt-1">(Optional)</span>
                            )}
                          </div>

                          <div className="flex-1">
                            {isComprehension ? (
                              // Comprehension questions - sub-question format with answers
                              <div className="space-y-3">
                                {question.subAnswers && Array.isArray(question.subAnswers) && question.subAnswers.length > 0 ? (
                                  question.subAnswers.map((ans, idx) => (
                                    <div key={idx} className="ml-2 p-2 bg-green-50 border-l-3 border-green-600 rounded">
                                      <span className="font-semibold text-gray-800">({idx + 1}) </span>
                                      <span className="text-gray-800">{renderAnswer(ans, question)}</span>
                                    </div>
                                  ))
                                ) : Array.isArray(question.answer) ? (
                                  question.answer.map((ans, idx) => (
                                    <div key={idx} className="ml-2 p-2 bg-green-50 border-l-3 border-green-600 rounded">
                                      <span className="font-semibold text-gray-800">({idx + 1}) </span>
                                      <span className="text-gray-800">{renderAnswer(ans, question)}</span>
                                    </div>
                                  ))
                                ) : (
                                  <div className="text-gray-600 italic">Answers not available</div>
                                )}
                              </div>
                            ) : isCompetency ? (
                              // Competency questions - sub-question format
                              <div className="space-y-2">
                                {(question.answer as string[]).map((ans, idx) => (
                                  <div key={idx} className="ml-2">
                                    <span className="font-semibold text-gray-800">({idx + 1}) </span>
                                    <span className="text-gray-800">{renderAnswer(ans, question)}</span>
                                  </div>
                                ))}
                              </div>
                            ) : isMCQ || isAssertionReason ? (
                              // MCQ and Assertion-Reason - show full option
                              <div className="bg-blue-50 border-l-3 border-blue-600 px-3 py-2">
                                <span className="font-semibold text-gray-900">
                                  {question.answer ? renderAnswer(question.answer, question) : 'Answer not available'}
                                </span>
                              </div>
                            ) : (
                              // Short/Long answers - value points format
                              <div className="space-y-2">
                                <div className="text-gray-800 leading-relaxed">
                                  {question.answer ? renderAnswer(question.answer, question) : 'Answer not available'}
                                </div>
                                {question.marks && question.marks > 2 && (
                                  <div className="text-sm text-gray-600 italic mt-2">
                                    Note: Award marks for any valid relevant points as per CBSE marking scheme.
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ));
          })()}

          <div className="mt-8 pt-4 border-t-2 border-gray-300 bg-gray-50 px-4 py-3 rounded">
            <p className="text-sm text-gray-700 font-semibold mb-2">Important Notes for Evaluators:</p>
            <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
              <li>Accept any other valid approach or answer as per CBSE guidelines</li>
              <li>For numerical answers, allow minor variations due to rounding off</li>
              <li>Give credit for partial attempts in long answer questions</li>
            </ul>
          </div>

          {/* Footer for Answer Key page */}
          <div className="mt-8 pt-6 border-t border-gray-300">
            <div className="flex items-center justify-center space-x-2 text-sm text-gray-500">
              <span>Developed by</span>
              <a
                href="https://theankushjain.blogspot.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:text-blue-800 font-semibold transition-colors duration-200 hover:underline"
              >
                Ankush Jain
              </a>
            </div>
            <div className="text-xs text-gray-400 mt-1 text-center">
              Question Paper Generator
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default QuestionPaper;

