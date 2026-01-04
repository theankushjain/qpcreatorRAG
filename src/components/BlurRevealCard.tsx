import React, { useState, useEffect } from 'react';
import { GeneratedQuestion } from '../types';

interface BlurRevealCardProps {
  question: GeneratedQuestion;
  index: number;
  isGenerating: boolean;
  isCompleted: boolean;
  sectionName: string;
  revealProgress?: number; // 0-100, how much of the question is revealed
  onRegenerate?: (questionId: string) => void;
  isRegenerating?: boolean;
  isBackendProcessingComplete?: boolean; // New prop to track backend completion
}

const BlurRevealCard: React.FC<BlurRevealCardProps> = ({
  question,
  index,
  isGenerating,
  isCompleted,
  sectionName,
  revealProgress = 0,
  onRegenerate,
  isRegenerating = false,
  isBackendProcessingComplete = false
}) => {
  const [animationPhase, setAnimationPhase] = useState<'hidden' | 'blurring' | 'revealing' | 'complete'>('hidden');
  const [localRevealProgress, setLocalRevealProgress] = useState(0);
  const [localIsRegenerating, setLocalIsRegenerating] = useState(false);

  // Use actual question content only when animation is complete AND we have valid content
  const hasValidContent = question.question && 
    !question.question.includes('Generating') && 
    !question.question.includes('Regenerating') && 
    !question.question.includes('Question content will be generated') &&
    !question.question.includes('not available') &&
    !question.question.includes('could not be generated') &&
    question.question.trim().length > 0;
  
  // Show blur placeholders when question is still being generated
  // This should be consistent for all questions during generation
  const shouldShowBlurPlaceholders = !hasValidContent || 
  question.isPlaceholder || 
  question.question?.includes('Generating') || 
  question.question?.includes('Regenerating') ||
  question.question?.includes('not available') ||
  question.question?.includes('could not be generated') ||
  question.question?.includes('please regenerate') ||
  question.question?.includes('Question content will be generated') ||
  !question.question ||
  question.question.trim().length === 0 ||
  isRegenerating ||
  localIsRegenerating;

  // Show placeholder/blur effect until backend processing is complete OR question has valid content
  const shouldShowPlaceholder = !isBackendProcessingComplete || !hasValidContent || question.isPlaceholder;

  // Debug logging for questions that should show blur but don't
  if (question.type === 'mcq' && !shouldShowBlurPlaceholders && !hasValidContent) {
}
  
  // Show regenerate button only when backend is complete but question is still invalid AND not currently regenerating
  const shouldShowRegenerateButton = isBackendProcessingComplete && !hasValidContent && onRegenerate && !isRegenerating && !localIsRegenerating;

  // Handle regeneration click
  const handleRegenerateClick = () => {
    if (!onRegenerate) return;
    

    setLocalIsRegenerating(true);
    setAnimationPhase('blurring');
    setLocalRevealProgress(0);
    
    // Call the onRegenerate callback
    onRegenerate(question.id);
  };

  // Reset local regenerating state when question content becomes valid
  useEffect(() => {
    if (localIsRegenerating && hasValidContent) {

      setLocalIsRegenerating(false);
    }
  }, [localIsRegenerating, hasValidContent, question.id]);

  useEffect(() => {
    // Continue blurring until backend processing is complete OR question has valid content
    // OR when regenerating locally
    if ((!isBackendProcessingComplete && !hasValidContent) || localIsRegenerating) {
      setAnimationPhase('blurring');
      // Simulate progressive reveal
      const interval = setInterval(() => {
        setLocalRevealProgress(prev => {
          const newProgress = prev + Math.random() * 15 + 5; // Random increment between 5-20
          if (newProgress >= 100) {
            setAnimationPhase('revealing');
            clearInterval(interval);
            return 100;
          }
          return newProgress;
        });
      }, 200 + Math.random() * 300); // Random interval between 200-500ms

      return () => clearInterval(interval);
    } else if (isBackendProcessingComplete && hasValidContent) {
      // Backend complete and question is valid - show as complete
      setAnimationPhase('complete');
      setLocalRevealProgress(100);
    } else if (isBackendProcessingComplete && !hasValidContent) {
      // Backend is complete but question is invalid - show as incomplete with regenerate option
      setAnimationPhase('complete');
      setLocalRevealProgress(100);
    }
  }, [isBackendProcessingComplete, hasValidContent, localIsRegenerating]);

  const currentProgress = Math.max(localRevealProgress, revealProgress);
  
  // More sophisticated blur calculation that continues until content is valid
  const effectiveProgress = shouldShowPlaceholder ? Math.min(currentProgress, 95) : currentProgress;
  const blurAmount = Math.max(0, 20 - (effectiveProgress / 100) * 20); // Blur from 20px to 0px
  const opacity = Math.max(0.3, 0.3 + (effectiveProgress / 100) * 0.7); // Opacity from 0.3 to 1

  const isMCQ = question.type === 'mcq';
  const isCompetency = question.type === 'competency';

  // Generate placeholder content that looks realistic
  const generatePlaceholderContent = () => {
    const placeholders = {
      mcq: {
        question: "What is the primary function of the mitochondria in a cell?",
        options: [
          "Energy production through cellular respiration",
          "Protein synthesis and ribosome assembly", 
          "DNA replication and genetic material storage",
          "Waste removal and cellular detoxification"
        ]
      },
      competency: {
        question: "A student is conducting an experiment to determine the effect of temperature on enzyme activity. The student uses catalase enzyme and hydrogen peroxide as substrate, measuring the rate of oxygen production at different temperatures (10°C, 25°C, 37°C, 50°C, and 70°C). The results show that enzyme activity increases from 10°C to 37°C, peaks at 37°C, and then decreases at higher temperatures.",
        options: [
          "Explain why enzyme activity increases with temperature up to 37°C",
          "Describe what happens to the enzyme at temperatures above 37°C",
          "Predict the enzyme activity at 0°C and justify your prediction",
          "Suggest two factors that could affect the accuracy of this experiment",
          "Calculate the percentage change in enzyme activity from 25°C to 37°C"
        ]
      },
      short: {
        question: "Explain the process of photosynthesis and its importance in the ecosystem."
      },
      long: {
        question: "Discuss the impact of climate change on biodiversity and suggest three strategies for conservation."
      }
    };

    return placeholders[question.type as keyof typeof placeholders] || placeholders.short;
  };

  // Generate blur placeholder rectangles for different question types
  const generateBlurPlaceholders = () => {
    if (isMCQ) {
      return (
        <div className="space-y-2">
          {[1, 2, 3, 4].map((_, index) => (
            <div key={index} className="flex items-center space-x-3 p-3 bg-gray-100 rounded-lg animate-pulse">
              <div className="w-6 h-6 rounded-full bg-gray-300 flex items-center justify-center">
                <div className="w-3 h-3 bg-gray-400 rounded-full"></div>
              </div>
              <div className="flex-1 space-y-1">
                <div className="h-3 bg-gray-300 rounded w-3/4"></div>
                <div className="h-3 bg-gray-300 rounded w-1/2"></div>
              </div>
            </div>
          ))}
        </div>
      );
    }
    
    if (isCompetency) {
      return (
        <div className="space-y-3">
          <div className="p-4 bg-blue-100 rounded-lg border border-blue-200 animate-pulse">
            <div className="h-4 bg-blue-300 rounded w-1/4 mb-2"></div>
            <div className="space-y-2">
              <div className="h-3 bg-blue-300 rounded w-full"></div>
              <div className="h-3 bg-blue-300 rounded w-5/6"></div>
              <div className="h-3 bg-blue-300 rounded w-4/5"></div>
            </div>
          </div>
          <div className="space-y-2">
            {[1, 2, 3, 4, 5].map((_, index) => (
              <div key={index} className="flex items-start space-x-3 p-3 bg-gray-100 rounded-lg animate-pulse">
                <div className="w-6 h-6 rounded-full bg-blue-300 flex items-center justify-center">
                  <div className="w-3 h-3 bg-blue-400 rounded-full"></div>
                </div>
                <div className="flex-1 space-y-1">
                  <div className="h-3 bg-gray-300 rounded w-full"></div>
                  <div className="h-3 bg-gray-300 rounded w-3/4"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }
    
    // For short and long answer questions
    return (
      <div className="space-y-3 animate-pulse">
        <div className="h-4 bg-gray-300 rounded w-1/4"></div>
        <div className="space-y-2">
          <div className="h-3 bg-gray-300 rounded w-full"></div>
          <div className="h-3 bg-gray-300 rounded w-5/6"></div>
          <div className="h-3 bg-gray-300 rounded w-4/5"></div>
          <div className="h-3 bg-gray-300 rounded w-3/4"></div>
        </div>
      </div>
    );
  };

  const displayContent = shouldShowPlaceholder ? generatePlaceholderContent() : {
    question: question.question,
    options: Array.isArray(question.options) ? question.options : undefined
  };

  const placeholderContent = generatePlaceholderContent();

  return (
    <div className={`relative mb-4 p-6 rounded-xl border-2 transition-all duration-700 ${
      animationPhase === 'complete' 
        ? 'border-green-300 bg-gradient-to-br from-green-50 to-emerald-50 shadow-md' 
        : 'border-blue-300 bg-gradient-to-br from-blue-50 to-indigo-50 shadow-lg'
    }`}>
      {/* Generation Status Indicator */}
      {animationPhase === 'blurring' && (
        <div className="absolute -top-2 -right-2 w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center animate-pulse">
          <div className="w-3 h-3 bg-white rounded-full animate-ping"></div>
        </div>
      )}
      
      {animationPhase === 'complete' && (
        <div className="absolute -top-2 -right-2 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center animate-bounce">
          <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
      )}

      {/* Question Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-500 ${
            animationPhase === 'complete' 
              ? 'bg-green-500 text-white scale-110' 
              : 'bg-blue-500 text-white animate-pulse'
          }`}>
            {index + 1}
          </div>
          <div>
            <h4 className={`font-semibold transition-all duration-500 ${
              animationPhase === 'complete' ? 'text-gray-800' : 'text-gray-600'
            }`}>
              {shouldShowBlurPlaceholders ? (
                <div className="space-y-2">
                  <div className="h-4 bg-gray-300 rounded w-3/4 animate-pulse"></div>
                  <div className="h-4 bg-gray-300 rounded w-1/2 animate-pulse"></div>
                </div>
              ) : (
                shouldShowPlaceholder ? placeholderContent.question : displayContent.question
              )}
            </h4>
            <p className="text-sm text-gray-500">{sectionName}</p>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          <span className="text-sm font-medium text-gray-600">{question.marks} mark{question.marks > 1 ? 's' : ''}</span>
          {animationPhase === 'blurring' && (
            <div className="flex space-x-1">
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></div>
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
            </div>
          )}
        </div>
      </div>

      {/* Question Content with Blur Effect */}
      <div 
        className="space-y-4 transition-all duration-500"
        style={{
          filter: `blur(${blurAmount}px)`,
          opacity: opacity,
          transform: `scale(${0.95 + (effectiveProgress / 100) * 0.05})`, // Slight scale effect
        }}
      >
        {/* Show blur placeholders when question is still generating */}
        {shouldShowBlurPlaceholders ? (
          generateBlurPlaceholders()
        ) : (
          <>
            {/* MCQ Options */}
            {isMCQ && (
              <div className="space-y-2">
                {(() => {
                  const obj = shouldShowPlaceholder ? placeholderContent : displayContent;
                  return ('options' in obj && Array.isArray(obj.options)
                    ? obj.options.map((option: string, optionIndex: number) => (
                        <div key={optionIndex} className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                          <div className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center text-sm font-medium text-gray-600">
                            {String.fromCharCode(65 + optionIndex)}
                          </div>
                          <span className="text-gray-700">{option}</span>
                        </div>
                      ))
                    : null);
                })()}
              </div>
            )}

            {/* Competency Sub-questions */}
            {isCompetency && (
              <div className="space-y-3">
                <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <h5 className="font-medium text-blue-800 mb-2">Scenario:</h5>
                  <p className="text-blue-700 text-sm">{shouldShowPlaceholder ? placeholderContent.question : displayContent.question}</p>
                </div>
                <div className="space-y-2">
                  {(() => {
                    const obj = shouldShowPlaceholder ? placeholderContent : displayContent;
                    return ('options' in obj && Array.isArray(obj.options)
                      ? obj.options.map((subQuestion: string, subIndex: number) => (
                          <div key={subIndex} className="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg">
                            <div className="w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center text-sm font-bold">
                              {subIndex + 1}
                            </div>
                            <span className="text-gray-700">{subQuestion}</span>
                          </div>
                        ))
                      : null);
                  })()}
                </div>
              </div>
            )}

            {/* Short and Long Answer Questions */}
            {!isMCQ && !isCompetency && (
              <div className="space-y-3">
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-gray-700">
                    {shouldShowPlaceholder ? placeholderContent.question : displayContent.question}
                  </p>
                </div>
              </div>
            )}
          </>
        )}

        {/* Answer (only show when complete) */}
        {animationPhase === 'complete' && question.answer && (
          <div className="p-4 bg-green-50 rounded-lg border border-green-200 animate-fadeIn">
            <h5 className="font-medium text-green-800 mb-2">Answer:</h5>
            {Array.isArray(question.answer) ? (
              <div className="space-y-2">
                {question.answer.map((ans, ansIndex) => (
                  <div key={ansIndex} className="text-green-700 text-sm">
                    <span className="font-medium">({ansIndex + 1})</span> {typeof ans === 'string' ? ans : JSON.stringify(ans)}
                  </div>
                ))}
              </div>
            ) : typeof question.answer === 'string' ? (
              <p className="text-green-700 text-sm">{question.answer}</p>
            ) : typeof question.answer === 'object' && question.answer !== null ? (
              <div className="text-green-700 text-sm space-y-2">
                {/* Render object answer with details */}
                {'final_answer' in question.answer && question.answer.final_answer && (
                  <div><strong>Final Answer:</strong> {String(question.answer.final_answer)}</div>
                )}
                {'explanation' in question.answer && question.answer.explanation && (
                  <div><strong>Explanation:</strong> {String(question.answer.explanation)}</div>
                )}
                {'steps' in question.answer && Array.isArray(question.answer.steps) && question.answer.steps.length > 0 && (
                  <div>
                    <strong>Steps:</strong>
                    <ol className="list-decimal list-inside ml-2 mt-1 space-y-1">
                      {question.answer.steps.map((step: string, idx: number) => (
                        <li key={idx}>{String(step)}</li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-green-700 text-sm">{String(question.answer)}</p>
            )}
          </div>
        )}
      </div>

      {/* Progress Indicator */}
      {animationPhase === 'blurring' && (
        <div className="absolute bottom-4 right-4">
          <div className="flex items-center space-x-2 text-xs text-blue-600">
            <div className="w-16 h-1 bg-blue-200 rounded-full overflow-hidden">
              <div 
                className="h-full bg-blue-500 rounded-full transition-all duration-300"
                style={{ width: `${currentProgress}%` }}
              ></div>
            </div>
            <span>{Math.round(currentProgress)}%</span>
          </div>
        </div>
      )}

      {/* Regenerate Button for Incomplete Questions */}
      {shouldShowRegenerateButton && (
        <div className="absolute bottom-4 right-4 flex flex-col items-end space-y-2">
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-800 max-w-56 shadow-sm">
            <div className="flex items-center mb-1.5">
              <svg className="w-4 h-4 mr-1.5 text-amber-600" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              <span className="font-semibold text-amber-900">Generation Incomplete</span>
            </div>
            <p className="text-amber-700 leading-relaxed">This question couldn't be generated within the time limit. Click below to try again.</p>
          </div>
          <button
            onClick={handleRegenerateClick}
            disabled={isRegenerating || localIsRegenerating}
            className="px-4 py-2.5 bg-gradient-to-r from-blue-500 to-blue-600 text-white text-sm rounded-lg hover:from-blue-600 hover:to-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-medium shadow-md hover:shadow-lg transform hover:scale-105 active:scale-95"
          >
            {(isRegenerating || localIsRegenerating) ? (
              <div className="flex items-center">
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                Regenerating...
              </div>
            ) : (
              <div className="flex items-center">
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Try Again
              </div>
            )}
          </button>
        </div>
      )}

      {/* Reveal Animation Overlay */}
      {animationPhase === 'revealing' && (
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent animate-shimmer rounded-xl"></div>
      )}
    </div>
  );
};

export default BlurRevealCard;

