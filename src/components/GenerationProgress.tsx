import React from 'react';

// Helper function to generate unique keys
const generateUniqueKey = (prefix: string, identifier: string, index?: number) => {
  return `${prefix}-${identifier}-${index !== undefined ? index : Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

interface SectionProgress {
  completed: number;
  total: number;
  status: 'pending' | 'generating' | 'completed';
}

interface GenerationProgressProps {
  sectionProgress: Record<string, SectionProgress>;
  generationStatus: string;
  completedSections: string[];
  currentGeneratingSection: string;
  totalProgress: number;
}

const GenerationProgress: React.FC<GenerationProgressProps> = ({
  sectionProgress,
  generationStatus,
  completedSections,
  currentGeneratingSection,
  totalProgress
}) => {
  const sections = Object.keys(sectionProgress);
  const totalSections = sections.length;
  const completedSectionsCount = completedSections.length;

  return (
    <div className="bg-gradient-to-br from-blue-50 to-indigo-100 rounded-xl p-6 mb-6 border border-blue-200">
      {/* Header */}
      <div className="text-center mb-6">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full mb-4 animate-pulse">
          <svg className="w-8 h-8 text-white animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        </div>
        <h3 className="text-xl font-semibold text-gray-800 mb-2">Generating Your Question Paper</h3>
        <p className="text-gray-600 animate-pulse">{generationStatus}</p>
      </div>

      {/* Overall Progress */}
      <div className="mb-6">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-medium text-gray-700">Overall Progress</span>
          <span className="text-sm font-bold text-blue-600">{Math.round(totalProgress)}%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
          <div 
            className="h-full bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full transition-all duration-500 ease-out"
            style={{ width: `${totalProgress}%` }}
          >
            <div className="h-full bg-white opacity-30 animate-pulse"></div>
          </div>
        </div>
      </div>

      {/* Section Progress */}
      <div className="space-y-4">
        <h4 className="text-sm font-semibold text-gray-700 mb-3">Section Progress</h4>
        {sections.map((sectionName, index) => {
          const progress = sectionProgress[sectionName];
          const isCompleted = completedSections.includes(sectionName);
          const isGenerating = currentGeneratingSection === sectionName;
          const progressPercentage = progress.total > 0 ? (progress.completed / progress.total) * 100 : 0;

          return (
            <div key={generateUniqueKey('progress', sectionName, index)} className="relative">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                    isCompleted 
                      ? 'bg-green-500 text-white' 
                      : isGenerating 
                        ? 'bg-blue-500 text-white animate-pulse' 
                        : 'bg-gray-300 text-gray-600'
                  }`}>
                    {isCompleted ? '✓' : index + 1}
                  </div>
                  <span className={`text-sm font-medium ${
                    isCompleted ? 'text-green-700' : isGenerating ? 'text-blue-700' : 'text-gray-600'
                  }`}>
                    {sectionName}
                  </span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-xs text-gray-500">
                    {progress.completed}/{progress.total} questions
                  </span>
                  {isGenerating && (
                    <div className="flex space-x-1">
                      <div className="w-1 h-1 bg-blue-500 rounded-full animate-bounce"></div>
                      <div className="w-1 h-1 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                      <div className="w-1 h-1 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                    </div>
                  )}
                </div>
              </div>
              
              <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                <div 
                  className={`h-full rounded-full transition-all duration-500 ease-out ${
                    isCompleted 
                      ? 'bg-gradient-to-r from-green-400 to-green-500' 
                      : isGenerating 
                        ? 'bg-gradient-to-r from-blue-400 to-blue-500' 
                        : 'bg-gray-300'
                  }`}
                  style={{ width: `${progressPercentage}%` }}
                >
                  {isGenerating && (
                    <div className="h-full bg-white opacity-40 animate-pulse"></div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Fun Facts */}
      <div className="mt-6 p-4 bg-white rounded-lg border border-blue-200">
        <div className="text-center">
          <p className="text-sm text-gray-600 mb-2">💡 Did you know?</p>
          <p className="text-xs text-gray-500">
            {completedSectionsCount === 0 && "Our AI is analyzing the syllabus and creating unique questions..."}
            {completedSectionsCount === 1 && "Each question is crafted to test different learning objectives..."}
            {completedSectionsCount === 2 && "Questions are being optimized for difficulty and clarity..."}
            {completedSectionsCount >= 3 && "Almost there! Finalizing your personalized question paper..."}
          </p>
        </div>
      </div>
    </div>
  );
};

export default GenerationProgress;

