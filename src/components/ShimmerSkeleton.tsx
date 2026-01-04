import React from 'react';

interface ShimmerSkeletonProps {
  sections: Array<{
    name: string;
    questionCount: number;
    optionalQuestions?: number;
    marksPerQuestion: number;
  }>;
}

const ShimmerSkeleton: React.FC<ShimmerSkeletonProps> = ({ sections }) => {
  return (
    <div className="space-y-8 animate-pulse">
      {/* Header Skeleton */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-gradient-to-br from-gray-200 to-gray-300 rounded-full shimmer"></div>
            <div className="space-y-2">
              <div className="h-6 w-48 bg-gradient-to-r from-gray-200 to-gray-300 rounded shimmer"></div>
              <div className="h-4 w-32 bg-gradient-to-r from-gray-200 to-gray-300 rounded shimmer"></div>
            </div>
          </div>
          <div className="flex space-x-2">
            <div className="w-24 h-10 bg-gradient-to-r from-gray-200 to-gray-300 rounded-lg shimmer"></div>
            <div className="w-24 h-10 bg-gradient-to-r from-gray-200 to-gray-300 rounded-lg shimmer"></div>
          </div>
        </div>
      </div>

      {/* Sections Skeleton */}
      {sections.map((section, sectionIndex) => {
        const totalQuestions = section.questionCount + (section.optionalQuestions || 0);
        
        return (
          <div key={sectionIndex} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            {/* Section Header */}
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-200 to-blue-300 rounded-full shimmer"></div>
              <div className="h-6 w-40 bg-gradient-to-r from-gray-200 to-gray-300 rounded shimmer"></div>
            </div>

            {/* Question Cards */}
            <div className="grid gap-4">
              {Array.from({ length: totalQuestions }, (_, questionIndex) => (
                <div 
                  key={questionIndex}
                  className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg p-6 border border-gray-200"
                >
                  {/* Question Number and Type Badge */}
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-gradient-to-r from-gray-300 to-gray-400 rounded-full shimmer"></div>
                      <div className="h-5 w-32 bg-gradient-to-r from-gray-300 to-gray-400 rounded shimmer"></div>
                    </div>
                    <div className="h-6 w-20 bg-gradient-to-r from-gray-300 to-gray-400 rounded-full shimmer"></div>
                  </div>

                  {/* Question Text - 2 lines */}
                  <div className="space-y-3 mb-4">
                    <div className="h-4 w-full bg-gradient-to-r from-gray-200 to-gray-300 rounded shimmer"></div>
                    <div className="h-4 w-5/6 bg-gradient-to-r from-gray-200 to-gray-300 rounded shimmer"></div>
                  </div>

                  {/* Options - 4 lines for all types */}
                  <div className="space-y-2 mb-4">
                    {[1, 2, 3, 4].map((opt) => (
                      <div key={opt} className="flex items-center space-x-3">
                        <div className="w-5 h-5 bg-gradient-to-r from-gray-300 to-gray-400 rounded-full shimmer"></div>
                        <div className="h-4 flex-1 bg-gradient-to-r from-gray-200 to-gray-300 rounded shimmer"></div>
                      </div>
                    ))}
                  </div>

                  {/* Marks and Actions */}
                  <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-200">
                    <div className="h-5 w-24 bg-gradient-to-r from-gray-300 to-gray-400 rounded shimmer"></div>
                    <div className="flex space-x-2">
                      <div className="w-8 h-8 bg-gradient-to-r from-gray-300 to-gray-400 rounded shimmer"></div>
                      <div className="w-8 h-8 bg-gradient-to-r from-gray-300 to-gray-400 rounded shimmer"></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}

      {/* CSS for shimmer animation */}
      <style>{`
        @keyframes shimmer {
          0% {
            background-position: -1000px 0;
          }
          100% {
            background-position: 1000px 0;
          }
        }

        .shimmer {
          animation: shimmer 2s infinite linear;
          background: linear-gradient(
            to right,
            #f0f0f0 0%,
            #f8f8f8 20%,
            #f0f0f0 40%,
            #f0f0f0 100%
          );
          background-size: 1000px 100%;
        }
      `}</style>
    </div>
  );
};

export default ShimmerSkeleton;

