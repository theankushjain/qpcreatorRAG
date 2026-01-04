import React, { useState } from 'react';
import { ArrowLeft, Download, Eye, X, Users, MessageCircle } from 'lucide-react';
import { PaperConfig, GeneratedQuestion, GeneratedPaper } from '../types';
import { generateUnicodePDF as generatePDF } from '../services/unicodePDFGenerator';
import { generateDOCX } from '../services/docGenerator';
import LoadingSpinner from './LoadingSpinner';
import QuestionPaper from './QuestionPaper';
import Navbar from './Navbar';
import { analytics } from '../utils/analytics';

interface PaperViewerProps {
  paperData: {
    id: string;
    title: string;
    institution: string;
    subject: string;
    className: string;
    topics?: string;
    totalQuestions: number;
    totalMarks: number;
    config?: PaperConfig;
    questions?: GeneratedQuestion[];
    answerKey?: GeneratedQuestion[];
    downloadType?: 'PDF' | 'DOCX' | 'SAVE';
    completedAt?: any;
  };
  onBack: () => void;
  onNavigate?: (page: string) => void;
}

const PaperViewer: React.FC<PaperViewerProps> = ({ paperData, onBack, onNavigate }) => {
  const [showAnswerKey, setShowAnswerKey] = useState(false);
  const [showCommunityPrompt, setShowCommunityPrompt] = useState(false);
  const [isDownloadingPDF, setIsDownloadingPDF] = useState(false);
  const [isDownloadingDOCX, setIsDownloadingDOCX] = useState(false);

  // Reconstruct the GeneratedPaper object from saved data
  const generatedPaper: GeneratedPaper | null = paperData.config && paperData.questions && paperData.answerKey ? {
    config: paperData.config,
    questions: paperData.questions,
    answerKey: paperData.answerKey
  } : null;

  const handleDownloadPDF = async () => {
    if (!generatedPaper) return;
    
    setIsDownloadingPDF(true);
    try {
      await generatePDF(generatedPaper);
      analytics.trackPDFDownload(paperData.subject, paperData.className);
    } catch (error) {

      analytics.trackError('PDF Generation Failed', error);
    } finally {
      setIsDownloadingPDF(false);
    }
  };

  const handleDownloadDOCX = async () => {
    if (!generatedPaper) return;
    
    setIsDownloadingDOCX(true);
    try {
      await generateDOCX(generatedPaper);
      analytics.trackDOCXDownload(paperData.subject, paperData.className);
    } catch (error) {

      analytics.trackError('DOCX Generation Failed', error);
    } finally {
      setIsDownloadingDOCX(false);
    }
  };

  if (!generatedPaper) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-500 text-xl mb-4">⚠️ Paper Content Not Available</div>
          <p className="text-gray-600 mb-6">
            This paper was created before we started saving the full content. 
            Only metadata is available.
          </p>
          <button
            onClick={onBack}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar currentPage="current-paper" onNavigate={onNavigate} />
      
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center">
              <button
                onClick={onBack}
                className="flex items-center text-gray-600 hover:text-gray-900 transition-colors"
              >
                <ArrowLeft className="w-5 h-5 mr-2" />
                Back to Dashboard
              </button>
            </div>
            
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setShowAnswerKey(!showAnswerKey)}
                className={`flex items-center px-4 py-2 rounded-lg transition-colors ${
                  showAnswerKey 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                <Eye className="w-4 h-4 mr-2" />
                {showAnswerKey ? 'Hide' : 'Show'} Answer Key
              </button>
              
              <button
                onClick={handleDownloadPDF}
                disabled={isDownloadingPDF}
                className="flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                <Download className="w-4 h-4 mr-2" />
                {isDownloadingPDF ? 'Generating...' : 'Download PDF'}
              </button>
              
              <button
                onClick={handleDownloadDOCX}
                disabled={isDownloadingDOCX}
                className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                <Download className="w-4 h-4 mr-2" />
                {isDownloadingDOCX ? 'Generating...' : 'Download DOCX'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Paper Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-lg shadow-sm p-8">
          {/* Paper Header */}
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              {paperData.title}
            </h1>
            <div className="text-lg text-gray-600 space-y-1">
              <p><strong>Subject:</strong> {paperData.subject}</p>
              <p><strong>Class:</strong> {paperData.className}</p>
              {paperData.institution && (
                <p><strong>Institution:</strong> {paperData.institution}</p>
              )}
              {paperData.topics && (
                <p><strong>Topics:</strong> {paperData.topics}</p>
              )}
            </div>
            <div className="mt-4 flex justify-center space-x-6 text-sm text-gray-500">
              <span><strong>Total Questions:</strong> {paperData.totalQuestions}</span>
              <span><strong>Total Marks:</strong> {paperData.totalMarks}</span>
              {paperData.completedAt && (
                <span><strong>Completed:</strong> {
                  paperData.completedAt.seconds 
                    ? new Date(paperData.completedAt.seconds * 1000).toLocaleDateString()
                    : new Date(paperData.completedAt).toLocaleDateString()
                }</span>
              )}
            </div>
          </div>

          {/* Questions */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100">
            <QuestionPaper 
              paper={generatedPaper} 
              showAnswerKey={showAnswerKey}
            />
          </div>
        </div>
      </div>

      {/* Community Prompt Modal */}
      {showCommunityPrompt && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Join Our Community!</h3>
              <button
                onClick={() => setShowCommunityPrompt(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-gray-600 mb-4">
              Share your question papers and get feedback from other educators!
            </p>
            <div className="flex space-x-3">
              <button
                onClick={() => setShowCommunityPrompt(false)}
                className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Join Community
              </button>
              <button
                onClick={() => setShowCommunityPrompt(false)}
                className="flex-1 bg-gray-200 text-gray-800 py-2 px-4 rounded-lg hover:bg-gray-300 transition-colors"
              >
                Maybe Later
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PaperViewer;

