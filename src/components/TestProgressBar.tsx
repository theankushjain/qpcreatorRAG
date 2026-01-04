// Test component to verify progress bar duration calculation
import React from 'react';

interface TestProgressBarProps {
  questionCount: number;
  config?: any;
}

const TestProgressBar: React.FC<TestProgressBarProps> = ({ questionCount, config }) => {
  let totalComplexity = 0;
  let calculatedDuration = 45; // Default
  
  if (questionCount && config?.sections) {
    // Analyze each section for complexity
    config.sections.forEach((section: any) => {
      const sectionName = section.name.toLowerCase();
      const sectionQuestionCount = section.questionCount;
      
      if (sectionName.includes('competency')) {
        // Competency questions are most complex (5 sub-questions each) - takes longer
        totalComplexity += sectionQuestionCount * 8; // Increased from 5
      } else if (sectionName.includes('long')) {
        // Long answer questions are complex - detailed generation
        totalComplexity += sectionQuestionCount * 3; // Increased from 2
      } else if (sectionName.includes('mcq')) {
        // MCQ questions are simpler but still need options
        totalComplexity += sectionQuestionCount * 1.5; // Increased from 1
      } else {
        // Short answer questions are medium complexity
        totalComplexity += sectionQuestionCount * 2; // Increased from 1.5
      }
    });
    
    // More realistic timing based on actual generation:
    // Base time: 45 seconds for setup and processing
    // Additional time: 6 seconds per complexity unit (increased from 2)
    // Minimum: 45 seconds, Maximum: 600 seconds (10 minutes)
    calculatedDuration = Math.max(45, Math.min(600, 45 + (totalComplexity * 6)));
  } else if (questionCount) {
    // Fallback to simple calculation if no config
    // More conservative estimate for unknown question types
    calculatedDuration = Math.max(45, Math.min(480, 45 + (questionCount * 8)));
  }

  return (
    <div className="p-4 bg-gray-100 rounded-lg">
      <h3 className="font-bold mb-2">Progress Bar Duration Test</h3>
      <div className="text-sm space-y-1">
        <div>Total Questions: {questionCount}</div>
        <div>Total Complexity: {totalComplexity}</div>
        <div>Calculated Duration: {calculatedDuration}s</div>
        <div>Duration in Minutes: {Math.round(calculatedDuration / 60 * 10) / 10}</div>
        <div className="mt-2 p-2 bg-blue-50 rounded">
          <div className="h-2 w-full bg-blue-200 rounded-full overflow-hidden">
            <div 
              className="h-full w-0 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full progress-bar-dynamic"
              style={{ 
                animation: `progress ${calculatedDuration}s linear forwards`,
                animationDuration: `${calculatedDuration}s`
              }}
            ></div>
          </div>
          <div className="text-xs text-blue-600 mt-1">
            Animation: progress {calculatedDuration}s linear forwards
          </div>
        </div>
      </div>
    </div>
  );
};

export default TestProgressBar;

