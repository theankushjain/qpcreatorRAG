import React, { useState } from 'react';
import { collection, addDoc, setDoc, doc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { useAuth } from '../contexts/AuthContext';
import { Database, Plus, CheckCircle } from 'lucide-react';

const DatabaseInitializer: React.FC = () => {
  const { currentUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [completed, setCompleted] = useState<string[]>([]);

  const initializeDatabase = async () => {
    if (!currentUser) {
      alert('Please sign in first');
      return;
    }

    setLoading(true);
    setCompleted([]);

    try {
      // Create test subjects
      const subjects = ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'English'];
      for (const subject of subjects) {
        await addDoc(collection(db, 'subjects'), {
          name: subject,
          createdAt: new Date()
        });
        setCompleted(prev => [...prev, `Subject: ${subject}`]);
      }

      // Create test institutions
      const institutions = ['CBSE', 'ICSE', 'State Board', 'IB', 'Cambridge'];
      for (const institution of institutions) {
        await addDoc(collection(db, 'institutions'), {
          name: institution,
          createdAt: new Date()
        });
        setCompleted(prev => [...prev, `Institution: ${institution}`]);
      }

      // Create test classes
      const classes = ['Class 9', 'Class 10', 'Class 11', 'Class 12'];
      for (const className of classes) {
        await addDoc(collection(db, 'classes'), {
          name: className,
          createdAt: new Date()
        });
        setCompleted(prev => [...prev, `Class: ${className}`]);
      }

      // Create a sample generated paper
      await addDoc(collection(db, 'generatedPapers'), {
        title: 'Sample Mathematics Paper',
        userId: currentUser.uid,
        institution: 'CBSE',
        subject: 'Mathematics',
        className: 'Class 10',
        totalQuestions: 10,
        totalMarks: 20,
        sections: [
          {
            name: 'Multiple Choice Questions',
            questionCount: 5,
            marksPerQuestion: 1,
            totalMarks: 5
          },
          {
            name: 'Short Answer Questions',
            questionCount: 5,
            marksPerQuestion: 3,
            totalMarks: 15
          }
        ],
        createdAt: new Date()
      });
      setCompleted(prev => [...prev, 'Sample Paper Created']);

      alert('Database initialized successfully!');
    } catch (error) {

      alert('Error initializing database. Check console for details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border p-6">
      <div className="flex items-center mb-4">
        <Database className="w-6 h-6 text-blue-600 mr-2" />
        <h3 className="text-lg font-semibold text-gray-900">Database Initializer</h3>
      </div>
      
      <p className="text-gray-600 mb-4">
        This will create sample data for testing the application. Only run this once.
      </p>

      <button
        onClick={initializeDatabase}
        disabled={loading}
        className="bg-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
      >
        {loading ? (
          <>
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
            Initializing...
          </>
        ) : (
          <>
            <Plus className="w-4 h-4 mr-2" />
            Initialize Database
          </>
        )}
      </button>

      {completed.length > 0 && (
        <div className="mt-4">
          <h4 className="text-sm font-medium text-gray-700 mb-2">Completed:</h4>
          <div className="space-y-1">
            {completed.map((item, index) => (
              <div key={index} className="flex items-center text-sm text-green-600">
                <CheckCircle className="w-4 h-4 mr-2" />
                {item}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default DatabaseInitializer;

