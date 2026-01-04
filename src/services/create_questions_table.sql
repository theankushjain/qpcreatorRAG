CREATE TABLE IF NOT EXISTS questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question TEXT NOT NULL,
  options TEXT[],
  answer TEXT NOT NULL,
  marks INTEGER NOT NULL,
  type VARCHAR(50) NOT NULL,
  class VARCHAR(100) NOT NULL,
  subject VARCHAR(100) NOT NULL,
  topics VARCHAR(100)[],
  section VARCHAR(100) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_questions_class_subject ON questions(class, subject);
CREATE INDEX IF NOT EXISTS idx_questions_topics ON questions USING GIN(topics);