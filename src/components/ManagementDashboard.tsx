import React, { useState, useEffect } from 'react';
import { collection, getDocs, addDoc, deleteDoc, doc, updateDoc, query, where, writeBatch } from 'firebase/firestore';
import { db } from '../config/firebase';
import { Plus, Edit, Trash2, Save, X, Upload, Download, FileSpreadsheet } from 'lucide-react';
import * as XLSX from 'xlsx';
import AdminManagement from './AdminManagement';
import SubjectTopicManager from './SubjectTopicManager';
import CompleteHierarchyManager from './CompleteHierarchyManager';

interface ManagementItem {
  id: string;
  name: string;
  createdAt: Date;
}

interface BoardItem {
  id: string;
  name: string;
  createdAt: Date;
}

interface SubjectItem {
  id: string;
  name: string;
  className: string;
  boardName: string;
  createdAt: Date;
}

interface TopicItem {
  id: string;
  name: string;
  subjectName: string;
  className: string;
  boardName: string;
  createdAt: Date;
}

interface PaperTitleItem {
  id: string;
  title: string;
  createdAt: Date;
}

const ManagementDashboard: React.FC = () => {
  const [activeSection, setActiveSection] = useState<'institutions' | 'boards' | 'classes' | 'subjects' | 'topics' | 'subject-topic-relationship' | 'complete-hierarchy' | 'paper-titles'>('institutions');
  const [isDownloading, setIsDownloading] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  // Helper function to add items to Firestore
  const addItem = async (collectionName: string, data: any) => {
    try {
      await addDoc(collection(db, collectionName), {
        ...data,
        createdAt: new Date()
      });
    } catch (error) {

      throw error;
    }
  };

  // Function to refresh all data after Excel upload
  const fetchAllData = () => {
    // Force re-render of all AdminManagement components by updating the refresh key
    // This will trigger useEffect in each AdminManagement component to fetch fresh data
    setRefreshKey(prev => prev + 1);
  };

  const downloadTemplate = () => {
    if (isDownloading) return; // Prevent multiple downloads
    
    try {
      setIsDownloading(true);

      
      // Single sheet template with S.No., Board, Class, Subject, Chapters columns
      const templateData = [
        ['S.No.', 'Board', 'Class', 'Subject', 'Chapters'],
        [1, 'CBSE', '10', 'Mathematics', 'Algebra'],
        [2, 'CBSE', '10', 'Mathematics', 'Geometry'],
        [3, 'CBSE', '10', 'Mathematics', 'Trigonometry'],
        [4, 'CBSE', '10', 'Science', 'Light'],
        [5, 'CBSE', '10', 'Science', 'Sound'],
        [6, 'CBSE', '10', 'Science', 'Electricity'],
        [7, 'CBSE', '10', 'English', 'Grammar'],
        [8, 'CBSE', '10', 'English', 'Literature'],
        [9, 'CBSE', '12', 'Mathematics', 'Calculus'],
        [10, 'CBSE', '12', 'Mathematics', 'Statistics'],
        [11, 'CBSE', '12', 'Physics', 'Mechanics'],
        [12, 'CBSE', '12', 'Physics', 'Thermodynamics'],
        [13, 'CBSE', '12', 'Chemistry', 'Organic Chemistry'],
        [14, 'CBSE', '12', 'Chemistry', 'Inorganic Chemistry'],
        [15, 'CBSE', '12', 'Biology', 'Cell Biology'],
        [16, 'CBSE', '12', 'Biology', 'Genetics'],
        [17, 'ICSE', '10', 'Mathematics', 'Algebra'],
        [18, 'ICSE', '10', 'Mathematics', 'Geometry'],
        [19, 'ICSE', '10', 'Science', 'Light'],
        [20, 'ICSE', '10', 'Science', 'Sound']
      ];

      const ws = XLSX.utils.aoa_to_sheet(templateData);

      
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Board_Class_Subject_Chapters');

      
      const fileName = 'boards_classes_subjects_chapters_template.xlsx';

      
      // Try the standard XLSX.writeFile method first
      try {
        XLSX.writeFile(wb, fileName);

      } catch (writeFileError) {

        
        // Alternative method: create blob and download
        const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
        const blob = new Blob([wbout], { type: 'application/octet-stream' });
        
        // Create download link
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        

      }
      
    } catch (error) {

      alert(`Error downloading template: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsDownloading(false);
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      
      // Get the first sheet (should be 'Board_Class_Subject_Chapters')
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      
      if (!worksheet) {
        throw new Error('No worksheet found');
      }

      // Convert sheet to JSON array
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];
      
      if (jsonData.length < 2) {
        throw new Error('File must have at least a header row and one data row');
      }

      // Validate header
      const header = jsonData[0];
      if (!header.includes('Board') || !header.includes('Class') || !header.includes('Subject') || !header.includes('Chapters')) {
        throw new Error('File must contain Board, Class, Subject, and Chapters columns');
      }

      // Get column indices
      const boardIndex = header.indexOf('Board');
      const classIndex = header.indexOf('Class');
      const subjectIndex = header.indexOf('Subject');
      const chaptersIndex = header.indexOf('Chapters');

      // Process data rows
      const boardsSet = new Set<string>();
      const classesMap = new Map<string, Set<string>>(); // boardName -> Set<className>
      const subjectsMap = new Map<string, Set<string>>(); // boardName_className -> Set<subjectName>
      const chaptersMap = new Map<string, Set<string>>(); // boardName_className_subjectName -> Set<chapterName>

      for (let i = 1; i < jsonData.length; i++) {
        const row = jsonData[i];
        const boardName = row[boardIndex]?.toString().trim();
        const className = row[classIndex]?.toString().trim();
        const subjectName = row[subjectIndex]?.toString().trim();
        const chapterName = row[chaptersIndex]?.toString().trim();

        if (!boardName || !className || !subjectName || !chapterName) {
          continue; // Skip incomplete rows
        }

        // Collect unique boards
        boardsSet.add(boardName);

        // Collect classes for each board
        if (!classesMap.has(boardName)) {
          classesMap.set(boardName, new Set());
        }
        classesMap.get(boardName)!.add(className);

        // Collect subjects for each board-class combination
        const boardClassKey = `${boardName}_${className}`;
        if (!subjectsMap.has(boardClassKey)) {
          subjectsMap.set(boardClassKey, new Set());
        }
        subjectsMap.get(boardClassKey)!.add(subjectName);

        // Collect chapters for each board-class-subject combination
        const boardClassSubjectKey = `${boardName}_${className}_${subjectName}`;
        if (!chaptersMap.has(boardClassSubjectKey)) {
          chaptersMap.set(boardClassSubjectKey, new Set());
        }
        chaptersMap.get(boardClassSubjectKey)!.add(chapterName);
      }

      // Get existing data to avoid duplicates

      
      // Fetch existing boards
      const existingBoardsSnapshot = await getDocs(collection(db, 'boards'));
      const existingBoards = new Set(existingBoardsSnapshot.docs.map(doc => doc.data().name));
      
      // Fetch existing classes
      const existingClassesSnapshot = await getDocs(collection(db, 'classes'));
      const existingClasses = new Set(existingClassesSnapshot.docs.map(doc => `${doc.data().boardName}_${doc.data().name}`));
      
      // Fetch existing subjects
      const existingSubjectsSnapshot = await getDocs(collection(db, 'subjects'));
      const existingSubjects = new Set(existingSubjectsSnapshot.docs.map(doc => `${doc.data().boardName}_${doc.data().className}_${doc.data().name}`));
      
      // Fetch existing topics/chapters
      const existingTopicsSnapshot = await getDocs(collection(db, 'topics'));
      const existingTopics = new Set(existingTopicsSnapshot.docs.map(doc => `${doc.data().boardName}_${doc.data().className}_${doc.data().subjectName}_${doc.data().name}`));

      let addedCounts = { boards: 0, classes: 0, subjects: 0, topics: 0 };
      let skippedCounts = { boards: 0, classes: 0, subjects: 0, topics: 0 };

      // Prepare batch operations for better performance
      const batch = writeBatch(db);
      let batchCount = 0;
      const BATCH_LIMIT = 500; // Firestore batch limit

      // Add boards to Firestore (only if they don't exist)
      for (const boardName of boardsSet) {
        if (!existingBoards.has(boardName)) {
          const boardRef = doc(collection(db, 'boards'));
          batch.set(boardRef, { 
            name: boardName, 
            createdAt: new Date(),
            order: 0
          });
          addedCounts.boards++;
          batchCount++;

          
          if (batchCount >= BATCH_LIMIT) {
            await batch.commit();
            batchCount = 0;
          }
        } else {
          skippedCounts.boards++;

        }
      }

      // Add classes to Firestore (only if they don't exist)
      for (const [boardName, classes] of classesMap) {
        for (const className of classes) {
          const classKey = `${boardName}_${className}`;
          if (!existingClasses.has(classKey)) {
            const classRef = doc(collection(db, 'classes'));
            batch.set(classRef, { 
              name: className, 
              boardName,
              createdAt: new Date(),
              order: 0
            });
            addedCounts.classes++;
            batchCount++;

            
            if (batchCount >= BATCH_LIMIT) {
              await batch.commit();
              batchCount = 0;
            }
          } else {
            skippedCounts.classes++;

          }
        }
      }

      // Add subjects to Firestore (only if they don't exist)
      for (const [boardClassKey, subjects] of subjectsMap) {
        const [boardName, className] = boardClassKey.split('_');
        for (const subjectName of subjects) {
          const subjectKey = `${boardName}_${className}_${subjectName}`;
          if (!existingSubjects.has(subjectKey)) {
            const subjectRef = doc(collection(db, 'subjects'));
            batch.set(subjectRef, { 
              name: subjectName, 
              className, 
              boardName,
              createdAt: new Date(),
              order: 0
            });
            addedCounts.subjects++;
            batchCount++;

            
            if (batchCount >= BATCH_LIMIT) {
              await batch.commit();
              batchCount = 0;
            }
          } else {
            skippedCounts.subjects++;

          }
        }
      }

      // Add chapters/topics to Firestore (only if they don't exist)
      for (const [boardClassSubjectKey, chapters] of chaptersMap) {
        const [boardName, className, subjectName] = boardClassSubjectKey.split('_');
        for (const chapterName of chapters) {
          const topicKey = `${boardName}_${className}_${subjectName}_${chapterName}`;
          if (!existingTopics.has(topicKey)) {
            const topicRef = doc(collection(db, 'topics'));
            batch.set(topicRef, { 
              name: chapterName, 
              subjectName, 
              className, 
              boardName,
              createdAt: new Date(),
              order: 0
            });
            addedCounts.topics++;
            batchCount++;

            
            if (batchCount >= BATCH_LIMIT) {
              await batch.commit();
              batchCount = 0;
            }
          } else {
            skippedCounts.topics++;

          }
        }
      }

      // Commit any remaining batch operations
      if (batchCount > 0) {
        await batch.commit();

      }

      // Show detailed results
      const totalAdded = addedCounts.boards + addedCounts.classes + addedCounts.subjects + addedCounts.topics;
      const totalSkipped = skippedCounts.boards + skippedCounts.classes + skippedCounts.subjects + skippedCounts.topics;
      
      let resultMessage = `Excel import completed!\n\n`;
      resultMessage += `✅ Added: ${totalAdded} new items\n`;
      resultMessage += `⏭️ Skipped: ${totalSkipped} existing items\n\n`;
      resultMessage += `Details:\n`;
      resultMessage += `• Boards: ${addedCounts.boards} added, ${skippedCounts.boards} skipped\n`;
      resultMessage += `• Classes: ${addedCounts.classes} added, ${skippedCounts.classes} skipped\n`;
      resultMessage += `• Subjects: ${addedCounts.subjects} added, ${skippedCounts.subjects} skipped\n`;
      resultMessage += `• Topics: ${addedCounts.topics} added, ${skippedCounts.topics} skipped`;
      
      alert(resultMessage);
      fetchAllData();
    } catch (error) {

      alert(`Error processing file: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Data Management</h2>
        <p className="text-gray-600">
          Manage institutions, boards, classes, subjects, chapters, and paper titles. Use Excel upload for bulk import of boards, classes, subjects, and chapters with proper 4-level hierarchical relationships.
        </p>
      </div>

      {/* Excel Upload Section */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-8">
        <h3 className="text-lg font-semibold text-blue-900 mb-4 flex items-center">
          <FileSpreadsheet className="w-5 h-5 mr-2" />
          Bulk Data Import
        </h3>
        <div className="flex items-center space-x-4">
          <button
            onClick={downloadTemplate}
            disabled={isDownloading}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-medium transition-colors ${
              isDownloading 
                ? 'bg-gray-400 text-gray-200 cursor-not-allowed' 
                : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            <Download className="w-4 h-4" />
            <span>{isDownloading ? 'Downloading...' : 'Download Template'}</span>
          </button>
          <div className="flex items-center space-x-2">
            <input
              type="file"
              accept=".xlsx,.xls"
              onChange={handleFileUpload}
              className="hidden"
              id="file-upload"
            />
            <label
              htmlFor="file-upload"
              className="flex items-center space-x-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Upload Excel File</span>
            </label>
          </div>
        </div>
        <p className="text-sm text-blue-700 mt-2">
          Download the template with S.No., Board, Class, Subject, Chapters columns. Fill it with your data and upload to bulk import boards, classes, subjects, and chapters with proper hierarchical relationships. Paper titles are managed separately below.
        </p>
      </div>

      {/* Section Navigation */}
      <div className="mb-6">
        {/* Desktop Navigation */}
        <nav className="hidden md:flex space-x-4">
          <button
            onClick={() => setActiveSection('institutions')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              activeSection === 'institutions'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Institutions
          </button>
          <button
            onClick={() => setActiveSection('boards')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              activeSection === 'boards'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Boards
          </button>
          <button
            onClick={() => setActiveSection('classes')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              activeSection === 'classes'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Classes
          </button>
          <button
            onClick={() => setActiveSection('subjects')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              activeSection === 'subjects'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Subjects
          </button>
          <button
            onClick={() => setActiveSection('topics')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              activeSection === 'topics'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Topics
          </button>
          <button
            onClick={() => {

              setActiveSection('subject-topic-relationship');
            }}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              activeSection === 'subject-topic-relationship'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Subject-Topic Relationship
          </button>
          <button
            onClick={() => {

              setActiveSection('complete-hierarchy');
            }}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              activeSection === 'complete-hierarchy'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Complete Hierarchy
          </button>
          <button
            onClick={() => setActiveSection('paper-titles')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              activeSection === 'paper-titles'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Paper Titles
          </button>
        </nav>

        {/* Mobile Navigation - Horizontal Scroll */}
        <div className="md:hidden">
          <div className="overflow-x-auto pb-2">
            <nav className="flex space-x-2 min-w-max">
              <button
                onClick={() => setActiveSection('institutions')}
                className={`px-3 py-2 rounded-lg font-medium text-sm whitespace-nowrap transition-colors ${
                  activeSection === 'institutions'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Institutions
              </button>
              <button
                onClick={() => setActiveSection('boards')}
                className={`px-3 py-2 rounded-lg font-medium text-sm whitespace-nowrap transition-colors ${
                  activeSection === 'boards'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Boards
              </button>
              <button
                onClick={() => setActiveSection('classes')}
                className={`px-3 py-2 rounded-lg font-medium text-sm whitespace-nowrap transition-colors ${
                  activeSection === 'classes'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Classes
              </button>
              <button
                onClick={() => setActiveSection('subjects')}
                className={`px-3 py-2 rounded-lg font-medium text-sm whitespace-nowrap transition-colors ${
                  activeSection === 'subjects'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Subjects
              </button>
              <button
                onClick={() => setActiveSection('topics')}
                className={`px-3 py-2 rounded-lg font-medium text-sm whitespace-nowrap transition-colors ${
                  activeSection === 'topics'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Topics
              </button>
              <button
                onClick={() => {
setActiveSection('subject-topic-relationship');
                }}
                className={`px-3 py-2 rounded-lg font-medium text-sm whitespace-nowrap transition-colors ${
                  activeSection === 'subject-topic-relationship'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Subject-Topic
              </button>
              <button
                onClick={() => {
setActiveSection('complete-hierarchy');
                }}
                className={`px-3 py-2 rounded-lg font-medium text-sm whitespace-nowrap transition-colors ${
                  activeSection === 'complete-hierarchy'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Complete Hierarchy
              </button>
              <button
                onClick={() => setActiveSection('paper-titles')}
                className={`px-3 py-2 rounded-lg font-medium text-sm whitespace-nowrap transition-colors ${
                  activeSection === 'paper-titles'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Paper Titles
              </button>
            </nav>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {activeSection === 'institutions' && (
          <AdminManagement 
            key={`institutions-${refreshKey}`}
            collectionName="institutions" 
            title="Institutions" 
            placeholder="Enter institution name" 
          />
        )}
        {activeSection === 'boards' && (
          <AdminManagement 
            key={`boards-${refreshKey}`}
            collectionName="boards" 
            title="Boards" 
            placeholder="Enter board name" 
          />
        )}
        {activeSection === 'classes' && (
          <AdminManagement 
            key={`classes-${refreshKey}`}
            collectionName="classes" 
            title="Classes" 
            placeholder="Enter class name" 
          />
        )}
        {activeSection === 'subjects' && (
          <AdminManagement 
            key={`subjects-${refreshKey}`}
            collectionName="subjects" 
            title="Subjects" 
            placeholder="Enter subject name" 
          />
        )}
        {activeSection === 'topics' && (
          <AdminManagement 
            key={`topics-${refreshKey}`}
            collectionName="topics" 
            title="Topics" 
            placeholder="Enter topic name" 
          />
        )}
        {activeSection === 'subject-topic-relationship' && (
          <div className="col-span-2">
            <SubjectTopicManager />
          </div>
        )}
        {activeSection === 'complete-hierarchy' && (
          <div className="col-span-2">
            <CompleteHierarchyManager />
          </div>
        )}
        {activeSection === 'paper-titles' && (
          <AdminManagement 
            key={`paper-titles-${refreshKey}`}
            collectionName="paperTitles" 
            title="Paper Titles" 
            placeholder="Enter paper title" 
          />
        )}
      </div>
    </div>
  );
};

export default ManagementDashboard;

