export interface Section {
  id: string;
  name: string;
  questionCount: number;
  optionalQuestions?: number;
  marksPerQuestion: number;
  totalMarks: number;
  topics?: string | string[];
  isOpen?: boolean;
  type?: 'mcq' | 'short' | 'long' | 'competency' | 'assertion-reason' | 'comprehension';
  customPrompt?: string; // Optional custom instructions for this specific section
  // Comprehension-specific configuration
  subQuestionCount?: number; // Number of sub-questions per comprehension passage
  subQuestionType?: 'mcq' | 'short'; // Type of sub-questions (MCQ or Short Answer)
}

export interface PaperConfig {
  institutionName?: string;
  board: string;
  subject: string;
  className: string;
  topics?: string | string[];
  paperTitle: string;
  totalTime: number;
  sections: Section[];
  totalMarks: number;
  totalQuestions: number;
  instructions: string[];
  tags?: string[];
  additionalDetails?: string; // Optional additional details for question paper generation

  examType?: string;
}

export type Answer = string | string[] | {
  final_answer: string;
  steps?: string[];
  explanation?: string;
};

export interface GeneratedQuestion {
  id: string;
  question: string;
  options?: string[];
  answer: Answer;
  marks: number;
  section: string;
  type: 'mcq' | 'short' | 'long' | 'competency' | 'assertion-reason' | 'comprehension';
  topics: string[];
  isPlaceholder?: boolean; // Flag to identify placeholder questions that need regeneration
  isGenerating?: boolean; // Flag to identify questions currently being generated
  difficulty?: number; // Difficulty level from 1-10
  additionalDetails?: string; // Optional additional details for individual question regeneration
  additionalPrompt?: string; // Optional additional prompt for question regeneration with maximum priority
  isOptional?: boolean; // Flag to identify optional questions
  generationStatus?: string; // Real-time status message during SSE regeneration
  generationProgress?: number; // Progress percentage (0-100) during SSE regeneration
  // Comprehension-specific fields
  passage?: string; // The unseen passage for comprehension questions
  subQuestions?: string[]; // Array of sub-questions for comprehension
  subAnswers?: string[]; // Array of answers for each sub-question
  subQuestionType?: 'mcq' | 'short'; // Type of sub-questions
}

export interface GeneratedPaper {
  id?: string;
  config: PaperConfig;
  questions: GeneratedQuestion[];
  answerKey: GeneratedQuestion[];
}

export interface APIError {
  status: number;
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export type ErrorCode =
  | 'DATABASE_ERROR'
  | 'VALIDATION_ERROR'
  | 'NETWORK_ERROR'
  | 'AUTH_ERROR'
  | 'NOT_FOUND'
  | 'INTERNAL_ERROR';

export interface Feedback {
  id?: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  paperId?: string;
  paperTitle?: string;
  subject?: string; // Subject of the paper
  className?: string; // Class/grade of the paper
  rating: number; // 1-5 stars
  comment: string;
  action: 'PDF' | 'DOCX' | 'SAVE'; // What action triggered the feedback
  timestamp: Date;
  resolved?: boolean; // For admin to mark as reviewed
}

