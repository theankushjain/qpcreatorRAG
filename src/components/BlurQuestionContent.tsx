import React, { useState, useEffect } from 'react';
import { renderLatexToHtml, renderFormattedAnswer } from '../utils/latexRenderer';

// Helper to clean option text (remove letter prefix if present)
const cleanOptionText = (option: string): string => {
  if (!option) return '';
  // Remove patterns like "A)", "A.", "A )", "A .", "B)", etc. at the start
  return option.replace(/^[A-D]\s*[\)\.]\s*/i, '').trim();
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

// Helper to format answer text with proper line breaks, paragraphs, and structure
const formatAnswerText = (text: string): JSX.Element => {
  if (!text) return <></>;

  // Detect if the answer has structured content (numbered points, bullets, etc.)
  const hasNumberedPoints = /^\d+\.|^\d+\)/m.test(text);
  const hasBulletPoints = /^[•\-\*]/m.test(text);
  const hasDoubleLineBreaks = /\n\n/.test(text);

  // Split by double line breaks for paragraphs
  if (hasDoubleLineBreaks) {
    const paragraphs = text.split(/\n\n+/).filter(p => p.trim());
    return (
      <div className="space-y-3">
        {paragraphs.map((paragraph, idx) => {
          // Check if this paragraph is a numbered/bulleted list
          const lines = paragraph.split('\n').filter(l => l.trim());
          if (lines.length > 1 && (lines[0].match(/^\d+[\.\)]/) || lines[0].match(/^[•\-\*]/))) {
            return (
              <div key={idx} className="space-y-1">
                {lines.map((line, lineIdx) => (
                  <div key={lineIdx} className="pl-2" dangerouslySetInnerHTML={{ __html: renderLatexToHtml(line.trim()) }} />
                ))}
              </div>
            );
          }
          // Regular paragraph
          return (
            <p key={idx} className="leading-relaxed" dangerouslySetInnerHTML={{ __html: renderLatexToHtml(paragraph.trim()) }} />
          );
        })}
      </div>
    );
  }

  // Handle numbered points
  if (hasNumberedPoints) {
    const points = text.split(/(?=\d+[\.\)])/g).filter(p => p.trim());
    if (points.length > 1) {
      return (
        <div className="space-y-2">
          {points.map((point, idx) => (
            <div key={idx} className="flex">
              <div className="flex-1" dangerouslySetInnerHTML={{ __html: renderLatexToHtml(point.trim()) }} />
            </div>
          ))}
        </div>
      );
    }
  }

  // Handle bullet points
  if (hasBulletPoints) {
    const points = text.split(/\n/).filter(p => p.trim());
    return (
      <div className="space-y-1">
        {points.map((point, idx) => (
          <div key={idx} className="pl-2" dangerouslySetInnerHTML={{ __html: renderLatexToHtml(point.trim()) }} />
        ))}
      </div>
    );
  }

  // Handle single line breaks
  const lines = text.split('\n').filter(l => l.trim());
  if (lines.length > 1) {
    return (
      <div className="space-y-2">
        {lines.map((line, idx) => (
          <p key={idx} className="leading-relaxed" dangerouslySetInnerHTML={{ __html: renderLatexToHtml(line.trim()) }} />
        ))}
      </div>
    );
  }

  // Single line answer
  return <span className="leading-relaxed" dangerouslySetInnerHTML={{ __html: renderLatexToHtml(text.trim()) }} />;
};

// Helper to render the answer based on question type
function renderAnswer(answer: any, type?: string, question?: any) {
  if (!answer) return null;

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
        // Try to find by matching text (clean both option and answer before comparing)
        const cleanedAnswer = cleanOptionText(answer);
        optionIndex = question.options.findIndex((opt: string) =>
          cleanOptionText(opt).trim().toLowerCase() === cleanedAnswer.trim().toLowerCase()
        );
      }

      // If we found a valid option, render it with letter + cleaned text
      if (optionIndex >= 0 && optionIndex < question.options.length) {
        const optionLetter = String.fromCharCode(65 + optionIndex); // Convert to A, B, C, D
        const optionText = cleanOptionText(question.options[optionIndex]); // Clean the option text

        return (
          <span>
            <strong>{optionLetter}.</strong> <span dangerouslySetInnerHTML={{ __html: renderLatexToHtml(optionText) }} />
          </span>
        );
      }
    }
  }

  // Handle string answers with proper formatting
  if (typeof answer === 'string') {
    return <div dangerouslySetInnerHTML={{ __html: renderFormattedAnswer(answer) }} />;
  }

  // Handle array answers (for competency questions with multiple parts)
  if (Array.isArray(answer)) {
    return (
      <div className="space-y-3">
        {answer.map((ans, index) => (
          <div key={index} className="border-l-2 border-gray-300 pl-3">
            <div className="font-semibold text-gray-800 mb-1">Answer {index + 1}:</div>
            <div className="text-gray-700">
              {typeof ans === 'string' ? (
                <div dangerouslySetInnerHTML={{ __html: renderFormattedAnswer(ans) }} />
              ) : ans}
            </div>
          </div>
        ))}
      </div>
    );
  }

  // Handle object answers (competency/assertion-reason questions)
  if (typeof answer === 'object' && answer !== null) {
    // Check for the standard format: { final_answer, steps, explanation }
    if (answer.final_answer) {
      return (
        <div className="space-y-3">
          <div className="bg-green-50 p-3 rounded-lg border border-green-200">
            <div className="font-semibold text-green-900 mb-1">Final Answer:</div>
            <div className="text-green-800">
              {typeof answer.final_answer === 'string' ? (
                <div dangerouslySetInnerHTML={{ __html: renderFormattedAnswer(answer.final_answer) }} />
              ) : answer.final_answer}
            </div>
          </div>
          {answer.steps && Array.isArray(answer.steps) && answer.steps.length > 0 && (
            <div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
              <div className="font-semibold text-blue-900 mb-2">Solution Steps:</div>
              <ol className="list-decimal list-inside space-y-2">
                {answer.steps.map((step: string, index: number) => (
                  <li key={index} className="text-blue-800 leading-relaxed">
                    {typeof step === 'string' ? (
                      <div dangerouslySetInnerHTML={{ __html: renderFormattedAnswer(step) }} />
                    ) : step}
                  </li>
                ))}
              </ol>
            </div>
          )}
          {answer.explanation && (
            <div className="bg-purple-50 p-3 rounded-lg border border-purple-200">
              <div className="font-semibold text-purple-900 mb-1">Explanation:</div>
              <div className="text-purple-800">
                {typeof answer.explanation === 'string' ? (
                  <div dangerouslySetInnerHTML={{ __html: renderFormattedAnswer(answer.explanation) }} />
                ) : answer.explanation}
              </div>
            </div>
          )}
        </div>
      );
    }

    // Fallback: render all object properties with better formatting
    return (
      <div className="space-y-2">
        {Object.entries(answer).map(([key, value]) => (
          <div key={key} className="border-l-2 border-gray-300 pl-3">
            <div className="font-semibold text-gray-800 capitalize mb-1">
              {key.replace(/_/g, ' ')}:
            </div>
            <div className="text-gray-700">
              {typeof value === 'string'
                ? formatAnswerText(value)
                : typeof value === 'object'
                  ? JSON.stringify(value, null, 2)
                  : String(value)}
            </div>
          </div>
        ))}
      </div>
    );
  }

  // Final fallback
  return <span>{JSON.stringify(answer)}</span>;
}
import { GeneratedQuestion } from '../types';
import { RefreshCw } from 'lucide-react';

interface BlurQuestionContentProps {
  question: GeneratedQuestion;
  isGenerating: boolean;
  isPlaceholder: boolean;
  hasError: boolean;
  showAnswerKey: boolean;
  onQuestionRegeneration?: (questionId: string, difficulty: number, additionalDetails?: string, setDifficulty?: (difficulty: number) => void) => void;
  onQuestionDifficultyChange?: (questionId: string, difficulty: number) => Promise<void>;
}
const BlurQuestionContent: React.FC<BlurQuestionContentProps> = ({
  question,
  isGenerating,
  isPlaceholder,
  hasError,
  showAnswerKey,
  onQuestionRegeneration,
  onQuestionDifficultyChange
}) => {
  const [animationPhase, setAnimationPhase] = useState<'hidden' | 'blurring' | 'revealing' | 'complete'>('hidden');
  const [localRevealProgress, setLocalRevealProgress] = useState(0);
  // For failed question/placeholder regeneration
  const [regenFailedRegenerating, setRegenFailedRegenerating] = useState(false);
  const [regenFailedProgress, setRegenFailedProgress] = useState(0);
  const [regenFailedStatus, setRegenFailedStatus] = useState('Connecting to server...');
  // For error regeneration
  const [errorRegenerating, setErrorRegenerating] = useState(false);
  const [errorRegenProgress, setErrorRegenProgress] = useState(0);
  const [errorRegenStatus, setErrorRegenStatus] = useState('Connecting to server...');

  useEffect(() => {
    // Check if question content is fully parsed and ready
    const isContentFullyParsed = () => {
      if (!question.question || question.question.trim().length === 0) return false;
      if (question.question.includes('Generating') ||
        question.question.includes('Regenerating') ||
        question.question.includes('not available') ||
        question.question.includes('could not be generated') ||
        question.question.includes('Question content will be generated')) {
        return false;
      }

      // For MCQ questions, ensure options are parsed
      if (question.type === 'mcq' && (!question.options || !Array.isArray(question.options) || question.options.length === 0)) {
        return false;
      }

      // For competency questions, ensure sub-questions are parsed
      if (question.type === 'competency' && (!question.options || !Array.isArray(question.options) || question.options.length === 0)) {
        return false;
      }

      return true;
    };

    const hasValidQuestion = isContentFullyParsed();

    if (hasValidQuestion && !hasError) {
      setAnimationPhase('complete');
      setLocalRevealProgress(100);
      return;
    }

    // Start or continue blur animation for generating/parsing states
    if ((isGenerating || isPlaceholder || !hasValidQuestion) && !hasError) {
      setAnimationPhase('blurring');

      // Simulate progressive reveal with slower progress for parsing
      const interval = setInterval(() => {
        setLocalRevealProgress(prev => {
          // Slower progress increment during parsing
          const increment = hasValidQuestion ? (Math.random() * 15 + 5) : (Math.random() * 8 + 2);
          const newProgress = prev + increment;

          if (newProgress >= 100 && hasValidQuestion) {
            setAnimationPhase('revealing');
            clearInterval(interval);
            return 100;
          }

          // Cap progress at 85% until content is fully parsed
          return Math.min(newProgress, hasValidQuestion ? 100 : 85);
        });
      }, 300 + Math.random() * 400); // Slightly slower intervals

      // Safety timeout increased to account for parsing time
      const safetyTimeout = setTimeout(() => {

        setAnimationPhase('complete');
        setLocalRevealProgress(100);
      }, 90000); // 90 seconds

      return () => {
        clearInterval(interval);
        clearTimeout(safetyTimeout);
      };
    } else if (!isGenerating && !isPlaceholder && !hasError) {
      setAnimationPhase('complete');
      setLocalRevealProgress(100);
    }
  }, [isGenerating, isPlaceholder, hasError, question.id, question.question]);

  // Regeneration effect for failed/placeholder
  useEffect(() => {
    let interval: any;
    if (regenFailedRegenerating || isGenerating) {
      // Don't use local status simulation if we have real SSE status
      if (question.generationStatus) {
        setRegenFailedStatus(question.generationStatus);
        setRegenFailedProgress(question.generationProgress || 0);
        return; // Don't start the interval if we have real status
      }

      // Fallback to simulated progress if no SSE status available
      setRegenFailedProgress(0);
      setRegenFailedStatus('Connecting to server...');
      interval = setInterval(() => {
        setRegenFailedProgress(prev => {
          const next = prev + Math.random() * 15 + 5; // Slower progress
          if (next < 30) setRegenFailedStatus('Connecting to server...');
          else if (next < 50) setRegenFailedStatus('Generating question...');
          else if (next < 70) setRegenFailedStatus('Parsing content...');
          else if (next < 85) setRegenFailedStatus('Almost done...');
          else if (next < 95) setRegenFailedStatus('Finalizing...');
          else setRegenFailedStatus('Processing options...');
          return Math.min(next, 98); // Cap at 98% until fully complete
        });
      }, 400);
    }
    return () => interval && clearInterval(interval);
  }, [regenFailedRegenerating, isGenerating, question.generationStatus, question.generationProgress]);

  // Sync SSE status updates in real-time
  useEffect(() => {
    if (question.generationStatus) {
      setRegenFailedStatus(question.generationStatus);
      setRegenFailedProgress(question.generationProgress || 0);
    }
  }, [question.generationStatus, question.generationProgress]);

  // Regeneration effect for error
  useEffect(() => {
    let interval: any;
    if (errorRegenerating) {
      setErrorRegenProgress(0);
      setErrorRegenStatus('Connecting to server...');
      interval = setInterval(() => {
        setErrorRegenProgress(prev => {
          const next = prev + Math.random() * 20 + 10;
          if (next < 40) setErrorRegenStatus('Connecting to server...');
          else if (next < 70) setErrorRegenStatus('Generating question...');
          else if (next < 100) setErrorRegenStatus('Almost done...');
          else setErrorRegenStatus('Finalizing...');
          return next >= 100 ? 100 : next;
        });
      }, 500);
    }
    return () => interval && clearInterval(interval);
  }, [errorRegenerating]);

  const currentProgress = localRevealProgress;
  const blurAmount = Math.max(0, 60 - (currentProgress / 100) * 60); // Blur from 60px to 0px (extremely blurry)
  const opacity = Math.max(0.1, 0.1 + (currentProgress / 100) * 0.9); // Opacity from 0.1 to 1 (very transparent)

  // Generate realistic question content that looks like actual questions
  const generateRealisticContent = () => {
    const realisticQuestions = {
      mcq: [
        "What is the primary function of mitochondria in eukaryotic cells?",
        "Which of the following best describes the process of photosynthesis?",
        "What is the relationship between force, mass, and acceleration according to Newton's second law?",
        "Which organelle is responsible for protein synthesis in cells?",
        "What is the chemical formula for water and why is it considered a polar molecule?"
      ],
      competency: [
        "A student is conducting an experiment to determine the effect of temperature on enzyme activity. The student uses catalase enzyme and hydrogen peroxide as substrate, measuring the rate of oxygen production at different temperatures (10°C, 25°C, 37°C, 50°C, and 70°C). The results show that enzyme activity increases from 10°C to 37°C, peaks at 37°C, and then decreases at higher temperatures.",
        "A company is planning to launch a new product and needs to analyze market demand. They conduct a survey of 1000 potential customers and find that 60% are interested in the product. The company wants to determine if this is significantly different from their target of 50% market acceptance.",
        "A farmer notices that his crop yield has decreased over the past three years. He suspects it might be due to soil nutrient depletion, changes in weather patterns, or pest infestation. He decides to conduct a systematic investigation to identify the primary cause."
      ],
      'assertion-reason': [
        "Assertion (A): Photosynthesis occurs only in the presence of light. Reason (R): Light is required for the photolysis of water molecules.",
        "Assertion (A): DNA replication is a semi-conservative process. Reason (R): Each new DNA molecule contains one original strand and one newly synthesized strand.",
        "Assertion (A): Enzymes are biological catalysts. Reason (R): Enzymes increase the rate of chemical reactions without being consumed."
      ],
      short: [
        "Explain the process of cellular respiration and its importance in energy production.",
        "Describe the structure and function of DNA in living organisms.",
        "What are the main differences between mitosis and meiosis?",
        "Explain the concept of natural selection and its role in evolution.",
        "Describe the water cycle and its importance in maintaining Earth's climate."
      ],
      long: [
        "Discuss the impact of climate change on biodiversity and suggest three strategies for conservation.",
        "Analyze the causes and effects of the Industrial Revolution on society and the environment.",
        "Evaluate the role of technology in modern education and its potential benefits and drawbacks.",
        "Examine the relationship between economic development and environmental sustainability.",
        "Discuss the importance of renewable energy sources in addressing global energy challenges."
      ]
    };

    const realisticOptions = {
      mcq: [
        ["Energy production through cellular respiration", "Protein synthesis and ribosome assembly", "DNA replication and genetic material storage", "Waste removal and cellular detoxification"],
        ["The process by which plants convert light energy into chemical energy", "The breakdown of glucose to release energy", "The synthesis of proteins from amino acids", "The transport of water and nutrients in plants"],
        ["F = ma, where force equals mass times acceleration", "F = mv, where force equals mass times velocity", "F = m/a, where force equals mass divided by acceleration", "F = ma², where force equals mass times acceleration squared"],
        ["Mitochondria", "Ribosomes", "Nucleus", "Golgi apparatus"],
        ["H₂O, because oxygen is more electronegative than hydrogen", "H₂O, because it has a linear molecular structure", "H₂O, because it forms hydrogen bonds", "H₂O, because it is a nonpolar molecule"]
      ],
      competency: [
        ["Explain why enzyme activity increases with temperature up to 37°C", "Describe what happens to the enzyme at temperatures above 37°C", "Predict the enzyme activity at 0°C and justify your prediction", "Suggest two factors that could affect the accuracy of this experiment", "Calculate the percentage change in enzyme activity from 25°C to 37°C"],
        ["State the null and alternative hypotheses for this test", "Calculate the test statistic and p-value", "Interpret the results in the context of the business decision", "Discuss the assumptions underlying this statistical test", "Recommend whether the company should proceed with the product launch"],
        ["Design an experiment to test the soil nutrient hypothesis", "Identify the variables that need to be controlled in this investigation", "Suggest methods for measuring crop yield and soil nutrients", "Explain how to ensure the reliability of the experimental results", "Propose a timeline for conducting this investigation"]
      ],
      'assertion-reason': [
        ["A", "B", "C", "D"],
        ["A", "B", "C", "D"],
        ["A", "B", "C", "D"]
      ]
    };

    const questionType = question.type || 'short';
    const questions = realisticQuestions[questionType as keyof typeof realisticQuestions] || realisticQuestions.short;
    const options = realisticOptions[questionType as keyof typeof realisticOptions];

    return {
      question: questions[Math.floor(Math.random() * questions.length)],
      options: options ? options[Math.floor(Math.random() * options.length)] : undefined
    };
  };

  const realisticContent = generateRealisticContent();

  // Show blur for generating questions and placeholders - always show blur if question is still generating
  const shouldShowUnreadable = isGenerating || isPlaceholder || question.question?.includes('Generating') || question.question?.includes('Regenerating') || question.question?.includes('Question content will be generated');

  // Check if question failed to generate (has "not available" text)
  const isFailedQuestion = question.question?.includes('not available') || question.question?.includes('could not be generated') || question.question?.includes('please regenerate');

  // Check if MCQ question is missing valid options (rendering failure)
  const isMCQWithMissingOptions = question.type === 'mcq' &&
    (!question.options || !Array.isArray(question.options) || question.options.length === 0);

  // IMPORTANT: Do NOT assign placeholder options - let the user know rendering failed
  // This ensures we inform the user instead of showing fake options

  // Don't return early for isGenerating - let it fall through to blur reveal logic

  // Unified skeleton blur reveal for all generating/regenerating states
  const renderSkeletonByType = (type: string) => {
    return (
      <div className="py-4">
        <style>{`
          .shimmer {
            position: relative;
            overflow: hidden;
            background: linear-gradient(90deg, #e0e7ef 25%, #f3f4f6 50%, #e0e7ef 75%);
            background-size: 200% 100%;
            animation: shimmerMove 1.5s linear infinite;
          }
          @keyframes shimmerMove {
            0% { background-position: -200% 0; }
            100% { background-position: 200% 0; }
          }
        `}</style>
        {(() => {
          if (type === 'mcq') {
            return (
              <div className="space-y-3">
                <div className="h-5 w-full rounded shimmer mb-2"></div>
                <div className="h-4 w-3/4 rounded shimmer mb-4"></div>
                <div className="space-y-2 ml-2 sm:ml-4">
                  {[0, 1, 2, 3].map(optIndex => (
                    <div key={optIndex} className="h-4 w-5/6 rounded shimmer"></div>
                  ))}
                </div>
              </div>
            );
          }
          if (type === 'competency') {
            return (
              <div className="space-y-3">
                <div className="h-5 w-full rounded shimmer mb-2"></div>
                <div className="h-4 w-3/4 rounded shimmer mb-2"></div>
                <div className="bg-blue-100 rounded p-2 mb-2">
                  <div className="h-4 w-2/3 rounded shimmer mb-1"></div>
                  <div className="h-4 w-1/2 rounded shimmer"></div>
                </div>
                <div className="space-y-2 ml-2 sm:ml-4">
                  {Array.from({ length: 5 }, (_, subIndex) => (
                    <div key={subIndex} className="h-4 w-full rounded shimmer"></div>
                  ))}
                </div>
              </div>
            );
          }
          if (type === 'comprehension') {
            return (
              <div className="space-y-3">
                <div className="bg-green-100 rounded p-3 mb-3">
                  <div className="h-4 w-24 rounded shimmer mb-2"></div>
                  <div className="space-y-2">
                    {Array.from({ length: 4 }, (_, i) => (
                      <div key={i} className="h-4 w-full rounded shimmer"></div>
                    ))}
                    <div className="h-4 w-3/4 rounded shimmer"></div>
                  </div>
                </div>
                <div className="space-y-3 ml-2 sm:ml-4">
                  {Array.from({ length: 5 }, (_, subIndex) => (
                    <div key={subIndex} className="h-4 w-5/6 rounded shimmer"></div>
                  ))}
                </div>
              </div>
            );
          }
          if (type === 'assertion-reason') {
            return (
              <div className="space-y-3">
                <div className="h-5 w-full rounded shimmer mb-2"></div>
                <div className="bg-purple-100 rounded p-2 mb-2">
                  <div className="h-4 w-3/4 rounded shimmer mb-2"></div>
                  <div className="h-4 w-2/3 rounded shimmer"></div>
                </div>
              </div>
            );
          }
          if (type === 'short') {
            return (
              <div className="space-y-3">
                <div className="h-5 w-full rounded shimmer mb-2"></div>
                <div className="h-4 w-2/3 rounded shimmer mb-2"></div>
              </div>
            );
          }
          if (type === 'long') {
            return (
              <div className="space-y-3">
                <div className="h-5 w-full rounded shimmer mb-2"></div>
                <div className="h-4 w-3/4 rounded shimmer mb-2"></div>
                <div className="h-4 w-2/3 rounded shimmer mb-2"></div>
                <div className="h-4 w-1/2 rounded shimmer mb-2"></div>
                <div className="h-4 w-1/3 rounded shimmer"></div>
              </div>
            );
          }
          return (
            <div className="space-y-3">
              <div className="h-5 w-full rounded shimmer mb-2"></div>
              <div className="h-4 w-3/4 rounded shimmer"></div>
            </div>
          );
        })()}
        {/* Progress bar and status */}
        <div className="flex flex-col items-center justify-center mt-4">
          <div className="w-40 h-2 bg-blue-100 rounded-full overflow-hidden mb-2">
            <div className="h-full bg-blue-500 rounded-full transition-all duration-300" style={{ width: `${regenFailedProgress}%` }}></div>
          </div>
          <span className="text-xs text-blue-600 font-medium">{regenFailedStatus}</span>
          <svg className="animate-spin h-5 w-5 text-blue-400 mt-2" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
          </svg>
        </div>
      </div>
    );
  };

  // Unified skeleton for all generating/regenerating/placeholder/failed states, including single-question regeneration with difficulty/instructions
  if ((isGenerating || isPlaceholder || regenFailedRegenerating || isFailedQuestion || errorRegenerating || question.additionalPrompt) && !hasError) {
    // Use the skeleton matching the question type
    return renderSkeletonByType(question.type);
  }

  // Error handling
  if (hasError) {
    const handleRegenerate = () => {
      setErrorRegenerating(true);
      if (onQuestionRegeneration) {
        // Use question's difficulty if available, otherwise default to 5
        const questionDifficulty = question.difficulty || 5;
        const safeDifficulty = Math.max(1, Math.min(10, Math.round(questionDifficulty)));
        // Use question's additional details if available
        onQuestionRegeneration(
          question.id,
          safeDifficulty,
          question.additionalDetails,
          undefined // setDifficulty callback not needed here
        );
      }
    };
    if (errorRegenerating) {
      return renderSkeletonByType(question.type);
    }
    return (
      <div className="text-center py-4">
        <div className="bg-red-100 border border-red-300 rounded-lg p-4">
          <div className="flex items-center justify-center mb-2">
            <RefreshCw className="w-5 h-5 text-red-600 mr-2" />
            <span className="text-red-800 font-medium text-sm sm:text-base">Error Occurred</span>
          </div>
          <p className="text-red-700 text-xs sm:text-sm mb-3">There was an error generating this question. Please try again.</p>
          {onQuestionRegeneration && (
            <button
              onClick={handleRegenerate}
              className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors text-sm font-medium"
            >Try Again</button>
          )}
        </div>
      </div>
    );
  }

  // Show normal question content when complete
  return (
    <div className="space-y-2 sm:space-y-3">
      {/* Show error state for MCQ with missing/invalid options */}
      {isMCQWithMissingOptions && !isGenerating && !isPlaceholder ? (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-start space-x-3">
            <div className="flex-shrink-0">
              <svg className="w-5 h-5 text-red-600" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-semibold text-red-900 mb-1">Options Failed to Render</h3>
              <p className="text-sm text-red-700 mb-3">
                The options for this MCQ question couldn't be properly rendered. This is likely due to a parsing error or unexpected format from the AI.
              </p>
              <div className="flex space-x-2">
                <button
                  onClick={() => {
                    if (onQuestionRegeneration) {
                      onQuestionRegeneration(question.id, question.difficulty || 5, question.additionalDetails || '');
                    }
                  }}
                  className="px-3 py-1.5 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 transition-colors flex items-center space-x-1"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  <span>Regenerate Question</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : question.type === 'comprehension' && question.passage ? (
        <>
          {/* Passage Section */}
          <div className="mb-4 p-4 bg-green-50 border-l-4 border-green-600 rounded-r-lg">
            <div className="text-green-800 font-bold text-base mb-3 flex items-center">
              <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9 4.804A7.968 7.968 0 005.5 4c-1.255 0-2.443.29-3.5.804v10A7.969 7.969 0 015.5 14c1.669 0 3.218.51 4.5 1.385A7.962 7.962 0 0114.5 14c1.255 0 2.443.29 3.5.804v-10A7.968 7.968 0 0014.5 4c-1.255 0-2.443.29-3.5.804V12a1 1 0 11-2 0V4.804z" />
              </svg>
              Passage:
            </div>
            <div className="text-gray-800 text-sm leading-relaxed break-words" dangerouslySetInnerHTML={{ __html: formatPythonCode(renderLatexToHtml(question.passage || '')) }} />
          </div>

          {/* Sub-Questions Section */}
          <div className="ml-2 sm:ml-4 space-y-3 mt-4">
            <div className="text-gray-900 font-semibold text-base mb-3 flex items-center">
              <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-3a1 1 0 00-.867.5 1 1 0 11-1.731-1A3 3 0 0113 8a3.001 3.001 0 01-2 2.83V11a1 1 0 11-2 0v-1a1 1 0 011-1 1 1 0 100-2zm0 8a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
              </svg>
              Questions based on the passage:
            </div>
            {question.subQuestionType === 'mcq' ? (
              // MCQ Sub-questions
              question.options && Array.isArray(question.options) && question.options.length > 0 ? question.options.map((mcq: any, optIndex: number) => (
                <div key={optIndex} className="mb-4 p-3 bg-white border border-gray-200 rounded-lg">
                  <div className="font-semibold text-gray-800 text-sm mb-2" dangerouslySetInnerHTML={{ __html: `${optIndex + 1}. ${formatPythonCode(renderLatexToHtml(mcq.q || mcq))}` }} />
                  {mcq.opts && Array.isArray(mcq.opts) && (
                    <div className="ml-4 space-y-1">
                      {mcq.opts.map((opt: string, idx: number) => (
                        <div key={idx} className="text-gray-700 text-xs sm:text-sm break-words">
                          <span className="font-medium">{String.fromCharCode(65 + idx)}.</span> {formatPythonCode(renderLatexToHtml(opt))}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )) : <div className="text-red-600 text-sm">No MCQ sub-questions available</div>
            ) : (
              // Short Answer Sub-questions
              question.subQuestions && Array.isArray(question.subQuestions) && question.subQuestions.length > 0 ? question.subQuestions.map((subQ: string, optIndex: number) => (
                <div key={optIndex} className="text-gray-800 text-sm break-words p-2 hover:bg-gray-50 rounded" dangerouslySetInnerHTML={{ __html: `${optIndex + 1}. ${formatPythonCode(renderLatexToHtml(subQ))}` }} />
              )) : <div className="text-red-600 text-sm">No sub-questions available</div>
            )}
          </div>
        </>
      ) : question.type === 'comprehension' ? (
        // Fallback rendering if passage is missing but type is comprehension
        <div className="bg-yellow-50 border-l-4 border-yellow-500 p-4">
          <div className="text-yellow-800 font-semibold mb-2">Incomplete Comprehension Question</div>
          <div className="text-yellow-700 text-sm mb-3">This question needs to be regenerated to include a proper passage and sub-questions.</div>
          <div className="text-gray-800 text-sm break-words" dangerouslySetInnerHTML={{ __html: formatPythonCode(renderLatexToHtml(question.question)) }} />
        </div>
      ) : question.type === 'competency' ? (
        <>
          <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="text-blue-800 font-medium text-sm mb-2">Scenario:</div>
            <div className="text-blue-700 text-sm break-words" dangerouslySetInnerHTML={{ __html: formatPythonCode(renderLatexToHtml(question.question)) }} />
          </div>
          <div className="ml-2 sm:ml-4 space-y-1 mt-2">
            <div className="text-gray-800 font-medium text-sm mb-2">Questions:</div>
            {question.options && question.options.length > 0 && question.options.map((option: string, optIndex: number) => (
              <div key={optIndex} className="text-gray-700 text-xs sm:text-sm break-words" dangerouslySetInnerHTML={{ __html: `${optIndex + 1}. ${formatPythonCode(renderLatexToHtml(option))}` }} />
            ))}
          </div>
        </>
      ) : question.type === 'assertion-reason' ? (
        <div className="text-gray-900 text-sm sm:text-base break-words whitespace-pre-line" dangerouslySetInnerHTML={{
          __html: formatPythonCode(question.question)
            .replace(/Assertion\s*\(A\):\s*/g, '<strong>Assertion (A):</strong><br>')
            .replace(/Reason\s*\(R\):\s*/g, '<br><br><strong>Reason (R):</strong><br>')
            .replace(/\n/g, '<br>')
        }} />
      ) : (
        <>
          <div className="text-gray-900 text-sm sm:text-base break-words mb-3" dangerouslySetInnerHTML={{ __html: formatPythonCode(renderLatexToHtml(question.question)) }} />
          {question.type === 'mcq' && question.options && Array.isArray(question.options) && (
            <div className="ml-2 sm:ml-4 space-y-2">
              {question.options.map((option: string, optIndex: number) => (
                <div key={optIndex} className="text-gray-700 text-sm sm:text-base break-words pl-4 relative">
                  <span className="absolute left-0">{String.fromCharCode(65 + optIndex)}.</span>
                  <span dangerouslySetInnerHTML={{ __html: formatPythonCode(renderLatexToHtml(cleanOptionText(option))) }} />
                </div>
              ))}
            </div>
          )}
          {question.type !== 'mcq' && question.options && question.options.length > 0 && (
            <div className="ml-2 sm:ml-4 space-y-1 mt-2">
              {question.options.map((option: string, optIndex: number) => (
                <div key={optIndex} className="text-gray-700 text-xs sm:text-sm break-words" dangerouslySetInnerHTML={{ __html: `${optIndex + 1}. ${renderLatexToHtml(option)}` }} />
              ))}
            </div>
          )}
        </>
      )}
      {showAnswerKey && (
        <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg">
          <div className="text-green-800 font-medium text-sm mb-2">Answer:</div>
          <div className="text-green-700 text-sm break-words">{renderAnswer(question.answer, question.type, question)}</div>
        </div>
      )}
    </div>
  );
};

export default BlurQuestionContent;

