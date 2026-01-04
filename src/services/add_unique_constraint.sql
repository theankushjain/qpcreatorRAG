-- Migration to add UNIQUE constraint for duplicate prevention
ALTER TABLE questions 
ADD CONSTRAINT unique_question_per_class_subject 
UNIQUE (question, class, subject);