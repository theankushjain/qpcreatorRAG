import React from 'react';
import { GeneratedQuestion } from '../types';
import { renderLatexToHtml } from '../utils/latexRenderer';

interface AnimatedQuestionCardProps {
  question: GeneratedQuestion;
  index: number;
  isGenerating: boolean;
  isCompleted: boolean;
  sectionName: string;
}

const AnimatedQuestionCard: React.FC<AnimatedQuestionCardProps> = ({
  question,
  index,
  isGenerating,
  isCompleted,
  sectionName
}) => {
  const isMCQ = question.type === 'mcq';
  const isCompetency = question.type === 'competency';

  // Helper function to render text with LaTeX
  const renderTextWithLatex = (text: string) => {
    if (!text) return '';
    const html = renderLatexToHtml(text);
    return <span dangerouslySetInnerHTML={{ __html: html }} />;
  };

  return (
    <div className={`relative mb-4 p-6 rounded-xl border-2 transition-all duration-500 ${
      isGenerating 
        ? 'border-blue-300 bg-gradient-to-br from-blue-50 to-indigo-50 shadow-lg animate-pulse' 
        : isCompleted 
          ? 'border-green-300 bg-gradient-to-br from-green-50 to-emerald-50 shadow-md' 
          : 'border-gray-200 bg-white shadow-sm'
    }`}>
      {/* Generation Status Indicator */}
      {isGenerating && (
        <div className="absolute -top-2 -right-2 w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center animate-bounce">
          <div className="w-3 h-3 bg-white rounded-full animate-ping"></div>
        </div>
      )}
      
      {isCompleted && (
        <div className="absolute -top-2 -right-2 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
          <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
      )}

      {/* Question Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
            isGenerating 
              ? 'bg-blue-500 text-white animate-pulse' 
              : isCompleted 
                ? 'bg-green-500 text-white' 
                : 'bg-gray-300 text-gray-600'
          }`}>
            {index + 1}
          </div>
          <div>
            <h4 className="font-semibold text-gray-800">
              {isGenerating ? 'Generating Question...' : renderTextWithLatex(question.question)}
            </h4>
            <p className="text-sm text-gray-500">{sectionName}</p>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          <span className="text-sm font-medium text-gray-600">{question.marks} mark{question.marks > 1 ? 's' : ''}</span>
          {isGenerating && (
            <div className="flex space-x-1">
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></div>
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
            </div>
          )}
        </div>
      </div>

      {/* Question Content */}
      {!isGenerating && (
        <div className="space-y-4">
          {/* MCQ Options */}
          {isMCQ && question.options && (
            <div className="space-y-2">
              {question.options.map((option, optionIndex) => (
                <div key={optionIndex} className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                  <div className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center text-sm font-medium text-gray-600">
                    {String.fromCharCode(65 + optionIndex)}
                  </div>
                  <span className="text-gray-700">{renderTextWithLatex(option)}</span>
                </div>
              ))}
            </div>
          )}

          {/* Competency Sub-questions */}
          {isCompetency && question.options && (
            <div className="space-y-3">
              <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                <h5 className="font-medium text-blue-800 mb-2">Scenario:</h5>
                <p className="text-blue-700 text-sm">{renderTextWithLatex(question.question)}</p>
              </div>
              <div className="space-y-2">
                {question.options.map((subQuestion, subIndex) => (
                  <div key={subIndex} className="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg">
                    <div className="w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center text-sm font-bold">
                      {subIndex + 1}
                    </div>
                    <span className="text-gray-700">{renderTextWithLatex(subQuestion)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Answer */}
          {question.answer && (
            <div className="p-4 bg-green-50 rounded-lg border border-green-200">
              <h5 className="font-medium text-green-800 mb-2">Answer:</h5>
              {Array.isArray(question.answer) ? (
                <div className="space-y-2">
                  {question.answer.map((ans, ansIndex) => (
                    <div key={ansIndex} className="text-green-700 text-sm">
                      <span className="font-medium">({ansIndex + 1})</span> {renderTextWithLatex(ans)}
                    </div>
                  ))}
                </div>
              ) : typeof question.answer === 'object' && question.answer !== null ? (
                <div className="space-y-3">
                  {question.answer.final_answer && (
                    <div className="text-green-700 text-sm">
                      <span className="font-semibold">Answer: </span>
                      {renderTextWithLatex(question.answer.final_answer)}
                    </div>
                  )}
                  {question.answer.steps && question.answer.steps.length > 0 && (
                    <div className="text-green-700 text-sm">
                      <span className="font-semibold">Steps:</span>
                      <ol className="list-decimal list-inside ml-2 mt-1 space-y-1">
                        {question.answer.steps.map((step, stepIndex) => (
                          <li key={stepIndex}>{renderTextWithLatex(step)}</li>
                        ))}
                      </ol>
                    </div>
                  )}
                  {question.answer.explanation && (
                    <div className="text-green-700 text-sm">
                      <span className="font-semibold">Explanation: </span>
                      {renderTextWithLatex(question.answer.explanation)}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-green-700 text-sm">{renderTextWithLatex(String(question.answer))}</p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Generating Animation */}
      {isGenerating && (
        <div className="space-y-4">
          <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
          <div className="h-4 bg-gray-200 rounded w-3/4 animate-pulse"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2 animate-pulse"></div>
          
          {isMCQ && (
            <div className="space-y-2">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="flex items-center space-x-3 p-3 bg-gray-100 rounded-lg">
                  <div className="w-6 h-6 rounded-full bg-gray-300 animate-pulse"></div>
                  <div className="h-4 bg-gray-200 rounded w-3/4 animate-pulse"></div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AnimatedQuestionCard;

