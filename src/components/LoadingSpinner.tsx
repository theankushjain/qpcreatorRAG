import React, { useEffect, useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';

interface LoadingSpinnerProps {
  questionCount?: number;
  config?: any; // Pass the full config to analyze question types
}

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ questionCount, config }) => {
  const [progressDuration, setProgressDuration] = useState(45); // Default 45 seconds
  const [currentMessage, setCurrentMessage] = useState(0);

  // Encouraging messages to rotate during loading
  const encouragingMessages = [
    "✨ Creating personalized questions just for you...",
    "🎯 Each question is carefully crafted to match your requirements",
    "🚀 Our AI is working hard to deliver the best questions",
    "💡 Generating questions that will challenge and engage students",
    "🎓 Building a comprehensive question paper for your class",
    "⭐ Ensuring each question meets high educational standards",
    "🔍 Analyzing your requirements to create perfect questions",
    "📚 Drawing from vast educational knowledge to craft questions"
  ];

  // Calculate dynamic progress duration based on question count and types
  useEffect(() => {
    if (questionCount && config?.sections) {
      let totalComplexity = 0;
      
      // Analyze each section for complexity
      config.sections.forEach((section: any) => {
        const sectionName = section.name.toLowerCase();
        const questionCount = section.questionCount;
        
        if (sectionName.includes('competency')) {
          // Competency questions are most complex (5 sub-questions each) - takes longer
          totalComplexity += questionCount * 8; // Increased from 5
        } else if (sectionName.includes('long')) {
          // Long answer questions are complex - detailed generation
          totalComplexity += questionCount * 3; // Increased from 2
        } else if (sectionName.includes('mcq')) {
          // MCQ questions are simpler but still need options
          totalComplexity += questionCount * 1.5; // Increased from 1
        } else {
          // Short answer questions are medium complexity
          totalComplexity += questionCount * 2; // Increased from 1.5
        }
      });
      
      // More realistic timing based on actual generation:
      // Base time: 45 seconds for setup and processing
      // Additional time: 6 seconds per complexity unit (increased from 4)
      // Minimum: 45 seconds, Maximum: 600 seconds (10 minutes)
      const calculatedDuration = Math.max(45, Math.min(600, 45 + (totalComplexity * 6)));
      setProgressDuration(calculatedDuration);
} else if (questionCount) {
      // Fallback to simple calculation if no config
      // More conservative estimate for unknown question types
      const calculatedDuration = Math.max(45, Math.min(480, 45 + (questionCount * 8)));
      setProgressDuration(calculatedDuration);
}
  }, [questionCount, config]);

  // Rotate encouraging messages every 3 seconds
  useEffect(() => {
    const messageInterval = setInterval(() => {
      setCurrentMessage((prev) => (prev + 1) % encouragingMessages.length);
    }, 3000);

    return () => clearInterval(messageInterval);
  }, [encouragingMessages.length]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="text-center max-w-md w-full mx-auto">
        
        {/* Main Content Card */}
        <div className="bg-white/90 backdrop-blur-sm rounded-xl p-6 shadow-lg border border-white/20 mb-4">
          <div className="text-center space-y-4">
            
            {/* Simple Spinner */}
            <div className="flex justify-center">
              <Loader2 className="w-12 h-12 text-blue-600 animate-spin" />
            </div>
            
            {/* Main Title */}
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-gray-800">
                Generating Your Question Paper
              </h2>
              
              {questionCount ? (
                <div className="text-lg font-semibold text-blue-700">
                  {questionCount} question{questionCount > 1 ? 's' : ''} • {Math.round(progressDuration / 60 * 10) / 10} min
                </div>
              ) : (
                <div className="text-lg font-semibold text-blue-700">
                  Please wait...
                </div>
              )}
            </div>
            
            {/* Encouraging Message */}
            <div className="min-h-[2rem] flex items-center justify-center">
              <span className="text-green-600 font-medium text-base transition-all duration-500 ease-in-out">
                {encouragingMessages[currentMessage]}
              </span>
            </div>
          </div>
        </div>
        
        {/* Progress Bar Section */}
        <div className="bg-white/90 backdrop-blur-sm rounded-xl p-4 shadow-lg border border-white/20">
          <div className="space-y-3">
            
            {/* Processing Indicator */}
            <div className="flex items-center justify-center space-x-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></div>
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" style={{ animationDelay: '0.4s' }}></div>
            </div>
            
            {/* Progress Bar */}
            <div className="relative">
              <div className="h-3 w-full bg-gray-200 rounded-full overflow-hidden shadow-inner">
                <div 
                  className="h-full w-0 bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-600 rounded-full progress-bar-dynamic shadow-lg"
                  style={{ 
                    animation: `progress ${progressDuration}s linear forwards`,
                    animationDuration: `${progressDuration}s`
                  }}
                ></div>
              </div>
              {/* Progress Bar Glow Effect */}
              <div className="absolute inset-0 h-3 w-full bg-gradient-to-r from-blue-400/20 to-purple-400/20 rounded-full blur-sm"></div>
            </div>
            
            {/* Simple Status */}
            <div className="text-center text-sm text-gray-600">
              Please wait while we create your questions...
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoadingSpinner;

