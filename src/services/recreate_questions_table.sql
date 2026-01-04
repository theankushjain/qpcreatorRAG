-- Drop existing table if it exists
DROP TABLE IF EXISTS questions;

-- Create new table with more flexible schema
CREATE TABLE questions (
  id SERIAL PRIMARY KEY,
  question TEXT NOT NULL,
  options TEXT[] DEFAULT '{}',
  answer TEXT NOT NULL,
  marks INTEGER DEFAULT 1,
  type VARCHAR(50) DEFAULT 'MCQ',
  class VARCHAR(100),
  subject VARCHAR(50),
  topics TEXT[] DEFAULT '{}',
  section TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  CONSTRAINT unique_question_per_class_subject UNIQUE (question, class, subject)
);

-- Create indexes for better query performance
CREATE INDEX idx_questions_class_subject ON questions(class, subject);
CREATE INDEX idx_questions_topics ON questions USING GIN(topics);