/// <reference types="react" />
import React, { useState, ChangeEvent, useEffect, useRef, useMemo, useCallback } from 'react';
import { ArrowLeft, ArrowRight, Plus, Minus, BookOpen, Users, Clock, CheckCircle, GripVertical } from 'lucide-react';
import TopicsInput from './TopicsInput';
import DropdownField from './DropdownField';
import Navbar from './Navbar';
import { PaperConfig, Section } from '../types';
import { analytics } from '../utils/analytics';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../config/firebase';
import { useAuth } from '../contexts/AuthContext';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import {
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface FormWizardProps {
  onComplete: (config: PaperConfig) => void;
  onBack: () => void;
  onNavigate?: (page: string) => void;
  setStep?: (step: number) => void;
}

const FormWizard: React.FC<FormWizardProps> = ({ onComplete, onBack, onNavigate, setStep }) => {

  
  const { currentUser } = useAuth();
  const [currentStep, setCurrentStep] = useState(1);

  // Sync currentStep to parent stepper if setStep is provided
  useEffect(() => {
    if (setStep) setStep(currentStep);
  }, [currentStep, setStep]);
  const [institutionName, setInstitutionName] = useState('');
  const [board, setBoard] = useState('');
  const [subject, setSubject] = useState('');
  const [className, setClassName] = useState('');
  const [topics, setTopics] = useState('');
  const [paperTitle, setPaperTitle] = useState('');
  const [totalTime, setTotalTime] = useState('3 Hours');
  const [sections, setSections] = useState<Section[]>([
    { id: '1', name: 'Multiple Choice Questions (MCQs)', questionCount: 5, optionalQuestions: 0, marksPerQuestion: 1, totalMarks: 5, isOpen: false }
  ]);
  
  // Use ref to always get the latest sections state
  const latestSections = useRef(sections);
  
  // Ref to prevent rapid double-clicks/double-invocations on add section
  const isAddingSectionRef = useRef(false);
  
  // Local state for number inputs to prevent re-rendering during typing
  const [localInputValues, setLocalInputValues] = useState<{[key: string]: {questionCount: string, optionalQuestions: string, marksPerQuestion: string}}>({});
  const [duplicateSectionNames, setDuplicateSectionNames] = useState<Set<string>>(new Set());

  // Function to check for duplicate section names and update visual feedback
  const checkForDuplicates = (currentSections: Section[]) => {
    const duplicates = new Set<string>();
    const nameCounts: { [key: string]: number } = {};
    
    currentSections.forEach(section => {
      const normalizedName = section.name.toLowerCase();
      nameCounts[normalizedName] = (nameCounts[normalizedName] || 0) + 1;
    });
    
    Object.entries(nameCounts).forEach(([name, count]) => {
      if (count > 1) {
        duplicates.add(name);
      }
    });
    
    // Only update state if duplicates actually changed
    setDuplicateSectionNames(prev => {
      const prevArray = Array.from(prev).sort();
      const newArray = Array.from(duplicates).sort();
      
      // Compare arrays - only update if different
      if (prevArray.length !== newArray.length || 
          !prevArray.every((val, idx) => val === newArray[idx])) {

        return duplicates;
      }
      return prev; // No change, return previous to avoid re-render
    });
  };

  // Check if current value is not in the predefined options and show custom input
  useEffect(() => {
    setShowCustomInput(prev => {
      const newState = { ...prev };
      let hasChanges = false;
      
      sections.forEach(section => {
        const shouldShow = section.name && !commonOptions.sectionTypes.includes(section.name);
        if (shouldShow && !prev[section.id]) {
          newState[section.id] = true;
          hasChanges = true;
        }
      });
      
      return hasChanges ? newState : prev; // Only update if there are actual changes
    });
  }, [sections]);

  // Function to get available section types (excluding already used ones)
  const getAvailableSectionTypes = (currentSectionId: string) => {
    const usedNames = sections
      .filter(section => section.id !== currentSectionId)
      .map(section => section.name.toLowerCase());
    
    return commonOptions.sectionTypes.filter(type => 
      !usedNames.includes(type.toLowerCase())
    );
  };

  // Helper function to get local input value - completely independent of sections state
  const getLocalInputValue = (sectionId: string, field: 'questionCount' | 'optionalQuestions' | 'marksPerQuestion' | 'subQuestionCount' | 'subQuestionType'): string => {
    return localInputValues[sectionId]?.[field] ?? '';
  };

  // Helper function to get current value (local input or section state)
  const getCurrentValue = (sectionId: string, field: 'questionCount' | 'optionalQuestions' | 'marksPerQuestion'): number => {
    const localValue = getLocalInputValue(sectionId, field);
    if (localValue !== '') {
      const numValue = parseInt(localValue, 10);
      return isNaN(numValue) ? 0 : numValue;
    }
    const section = sections.find(s => s.id === sectionId);
    if (field === 'questionCount') return section?.questionCount || 0;
    if (field === 'optionalQuestions') return section?.optionalQuestions || 0;
    if (field === 'marksPerQuestion') return section?.marksPerQuestion || 0;
    return 0;
  };

  // Helper function to set local input value
  const setLocalInputValue = (sectionId: string, field: 'questionCount' | 'optionalQuestions' | 'marksPerQuestion' | 'subQuestionCount' | 'subQuestionType', value: string) => {

    setLocalInputValues(prev => {
      const newValues = {
        ...prev,
        [sectionId]: {
          ...prev[sectionId],
          [field]: value
        }
      };

      return newValues;
    });
  };

  // Helper function to commit local value to section state
  const commitLocalValue = (sectionId: string, field: 'questionCount' | 'optionalQuestions' | 'marksPerQuestion' | 'subQuestionCount' | 'subQuestionType') => {
    const localValue = localInputValues[sectionId]?.[field];

    if (localValue !== undefined) {
      // Handle subQuestionType as string, others as numbers
      if (field === 'subQuestionType') {
        updateSection(sectionId, field, localValue as 'mcq' | 'short');
      } else {
        const numValue = localValue === '' ? 0 : Number(localValue);

        if (!isNaN(numValue)) {

          updateSection(sectionId, field, numValue);
          
          // Add a small delay to check if the state was updated
          setTimeout(() => {

            const updatedSection = sections.find(s => s.id === sectionId);
            if (updatedSection) {

            } else {

            }
          }, 100);
        }
      }
      // Don't clear local value immediately - let it persist for UI display
      // The local value will be cleared when the component re-renders with the new section state
    } else {

    }
  };

  // Commit all local input values to sections state in a single batch update
  const commitAllLocalValues = () => {

    
    // Update all sections in a single setSections call to ensure synchronous update
    setSections(prevSections => {
      return prevSections.map(section => {
        const localValuesForSection = localInputValues[section.id];
        if (!localValuesForSection) {
          return section; // No local values for this section
        }

        const updates: Partial<Section> = {};
        
        // Commit questionCount if it exists
        if (localValuesForSection.questionCount !== undefined && localValuesForSection.questionCount !== '') {
          const numValue = Number(localValuesForSection.questionCount);
          if (!isNaN(numValue)) {
            updates.questionCount = numValue;
          }
        }
        
        // Commit optionalQuestions if it exists
        if (localValuesForSection.optionalQuestions !== undefined && localValuesForSection.optionalQuestions !== '') {
          const numValue = Number(localValuesForSection.optionalQuestions);
          if (!isNaN(numValue)) {
            updates.optionalQuestions = numValue;
          }
        }
        
        // Commit marksPerQuestion if it exists
        if (localValuesForSection.marksPerQuestion !== undefined && localValuesForSection.marksPerQuestion !== '') {
          const numValue = Number(localValuesForSection.marksPerQuestion);
          if (!isNaN(numValue)) {
            updates.marksPerQuestion = numValue;
          }
        }

        // If we have updates, apply them and recalculate totalMarks
        if (Object.keys(updates).length > 0) {
          const updatedSection = { ...section, ...updates };
          
          // Recalculate totalMarks if questionCount or marksPerQuestion were updated
          if (updates.questionCount !== undefined || updates.marksPerQuestion !== undefined) {
            const questionCount = updatedSection.questionCount;
            const marksPerQuestion = updatedSection.marksPerQuestion;
            if (typeof questionCount === 'number' && typeof marksPerQuestion === 'number' && 
                questionCount >= 0 && marksPerQuestion > 0) {
              updatedSection.totalMarks = questionCount * marksPerQuestion;
            }
          }
          

          return updatedSection;
        }
        
        return section; // No changes needed
      });
    });
  };

  // Initialize local values when sections change (but not during typing)
  useEffect(() => {
    const sectionIds = sections.map(s => s.id);
    const currentSectionIds = Object.keys(localInputValues);
    
    // Only update if section IDs have changed (sections added/removed)
    const hasChanged = sectionIds.length !== currentSectionIds.length || 
                      !sectionIds.every(id => currentSectionIds.includes(id));
    
    if (hasChanged) {
      sections.forEach(section => {
        if (!localInputValues[section.id]) {
          setLocalInputValues(prev => ({
            ...prev,
            [section.id]: {
              questionCount: section.questionCount.toString(),
              optionalQuestions: (section.optionalQuestions || 0).toString(),
              marksPerQuestion: section.marksPerQuestion.toString()
            }
          }));
        }
      });
    }
  }, [sections.map(s => s.id).join(',')]); // Only when section IDs change

  // Clear local input values when entering review step (step 3) to ensure review shows committed values
  // Re-initialize when going back to step 2
  useEffect(() => {
    if (currentStep === 3) {
setLocalInputValues({});
    } else if (currentStep === 2) {
      // Re-initialize local values from sections state when returning to step 2

      const newLocalValues: {[key: string]: {questionCount: string, optionalQuestions: string, marksPerQuestion: string}} = {};
      sections.forEach(section => {
        newLocalValues[section.id] = {
          questionCount: section.questionCount.toString(),
          optionalQuestions: (section.optionalQuestions || 0).toString(),
          marksPerQuestion: section.marksPerQuestion.toString()
        };
      });
      setLocalInputValues(newLocalValues);
    }
  }, [currentStep]);
  const [isDropdownSelecting, setIsDropdownSelecting] = useState(false);
  const [selectedSectionIndex, setSelectedSectionIndex] = useState<{ [key: string]: number }>({});
  const [focusOnSectionId, setFocusOnSectionId] = useState<string | null>(null);
  const [showCustomInput, setShowCustomInput] = useState<{ [key: string]: boolean }>({});
  
  // State for number dropdowns
  const [numberDropdownsOpen, setNumberDropdownsOpen] = useState<{ [key: string]: { [field: string]: boolean } }>({});
  const [selectedNumberIndex, setSelectedNumberIndex] = useState<{ [key: string]: { [field: string]: number } }>({});
  
  // Dynamic options from Firestore
  const [institutions, setInstitutions] = useState<string[]>([]);
  const [boards, setBoards] = useState<string[]>([]);
  const [subjects, setSubjects] = useState<string[]>([]);
  const [classes, setClasses] = useState<string[]>([]);
  const [paperTitles, setPaperTitles] = useState<string[]>([]);
  const [topicsList, setTopicsList] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Debug: Monitor paperTitles state changes
  useEffect(() => {
}, [paperTitles]);
  
  // Loading states for dependent dropdowns
  const [loadingClasses, setLoadingClasses] = useState(false);
  const [loadingSubjects, setLoadingSubjects] = useState(false);
  const [loadingTopics, setLoadingTopics] = useState(false);

  // Drag and drop sensors - very specific activation
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 10,
        delay: 200,
        tolerance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Fetch data from Firestore
  useEffect(() => {
    fetchFormData();
  }, []);

  // Refresh topics list when component mounts or when subject/class/board changes
  useEffect(() => {
    if (subject && className && board) {

      fetchTopicsForSubject(subject, className, board);
    }
  }, [subject, className, board]);

  // Refresh topics when component becomes visible (user navigates back to form)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden && subject && className && board) {

        fetchTopicsForSubject(subject, className, board);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [subject, className, board]);

  // Track form start when component mounts
  useEffect(() => {
    if (currentUser) {
      analytics.trackFormStart(
        currentUser.uid,
        currentUser.email || '',
        currentUser.displayName || 'Unknown User'
      );
    }
  }, [currentUser]);

  const fetchFormData = async () => {
    try {
// Test Firestore connection

      const testRef = collection(db, 'paperTitles');

      
      // Fetch institutions
      const institutionsRef = collection(db, 'institutions');
      const institutionsSnapshot = await getDocs(institutionsRef);
      const institutionsData = institutionsSnapshot.docs.map(doc => ({
        name: doc.data().name,
        order: doc.data().order || 0
      })).sort((a, b) => a.order - b.order).map(item => item.name);
      setInstitutions(institutionsData);

      // Fetch boards
      const boardsRef = collection(db, 'boards');
      const boardsSnapshot = await getDocs(boardsRef);
const boardsData = boardsSnapshot.docs.map(doc => ({
        name: doc.data().name,
        order: doc.data().order || 0
      })).sort((a, b) => a.order - b.order).map(item => item.name);
      

      setBoards(boardsData);

      // Fetch paper titles
      const paperTitlesRef = collection(db, 'paperTitles');
      const paperTitlesSnapshot = await getDocs(paperTitlesRef);
// Check if documents exist and what their structure is
      if (paperTitlesSnapshot.docs.length === 0) {

        setPaperTitles([]);
      } else {
        // Try different possible field names for the title
        const paperTitlesData = paperTitlesSnapshot.docs.map(doc => {
          const data = doc.data();

          
          // Based on AdminManagement component, paper titles use 'name' field
          const title = data.name || data.title || data.paperTitle || data.value || doc.id;
          const order = data.order || data.sortOrder || 0;
          
          return { title, order };
        }).sort((a, b) => a.order - b.order).map(item => item.title);
        

        setPaperTitles(paperTitlesData);
      }

    } catch (error) {
// Check if it's a permission error
      if ((error as any)?.code === 'permission-denied') {

        alert('Access denied. Please contact administrator or try logging in again.');
      }
      
      // Fallback to default options if Firestore fails
      setInstitutions(['Other']);
      setBoards(['CBSE', 'ICSE', 'State Board', 'IB', 'IGCSE', 'Other']);
      setPaperTitles(['Mid-Term Examination', 'Final Examination', 'Unit Test', 'Class Test', 'Practice Test', 'Mock Test', 'Pre-Board Examination', 'Term End Examination', 'Other']);
    } finally {
      setLoading(false);
    }
  };

  // Fetch classes when board is selected
  useEffect(() => {
    if (board) {
      fetchClassesForBoard(board);
    } else {
      setClasses([]);
      setSubject('');
      setTopics('');
    }
  }, [board]);

  // Helper function to get fallback classes for common boards
  const getFallbackClassesForBoard = (boardName: string): string[] => {
    const fallbackClasses: { [key: string]: string[] } = {
      'CBSE': ['Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12'],
      'ICSE': ['Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12'],
      'State Board': ['Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12'],
      'IB': ['Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12'],
      'IGCSE': ['Year 1', 'Year 2', 'Year 3', 'Year 4', 'Year 5', 'Year 6', 'Year 7', 'Year 8', 'Year 9', 'Year 10', 'Year 11', 'Year 12'],
      'Other': ['Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12']
    };
    
    return fallbackClasses[boardName] || fallbackClasses['Other'];
  };

  const fetchClassesForBoard = async (selectedBoard: string) => {
    try {

      setLoadingClasses(true);
      const classesRef = collection(db, 'classes');
      const q = query(classesRef, where('boardName', '==', selectedBoard));
      const classesSnapshot = await getDocs(q);
const classesData = classesSnapshot.docs.map(doc => ({
        name: doc.data().name,
        order: doc.data().order || 0
      })).sort((a, b) => a.order - b.order).map(item => item.name);
      

      setClasses(classesData);
    } catch (error) {
// Check if it's a permission error
      if ((error as any)?.code === 'permission-denied') {

        alert('Access denied to classes data. Please contact administrator.');
      }
      
      // Only use fallback classes if there's a network/database error
      // If no classes are found in database, show empty list (admin needs to add data)
      setClasses([]);
    } finally {
      setLoadingClasses(false);
    }
  };

  // Fetch subjects when class and board are selected
  useEffect(() => {
    if (className && board) {
      fetchSubjectsForClass(className, board);
    } else {
      setSubjects([]);
      setTopics('');
    }
  }, [className, board]);

  const fetchSubjectsForClass = async (selectedClass: string, selectedBoard: string) => {
    try {

      setLoadingSubjects(true);
      const subjectsRef = collection(db, 'subjects');
      const q = query(subjectsRef, where('className', '==', selectedClass), where('boardName', '==', selectedBoard));
      const subjectsSnapshot = await getDocs(q);
const subjectsData = subjectsSnapshot.docs.map(doc => ({
        name: doc.data().name,
        order: doc.data().order || 0
      })).sort((a, b) => a.order - b.order).map(item => item.name);
      

      setSubjects(subjectsData);
    } catch (error) {

      setSubjects([]);
    } finally {
      setLoadingSubjects(false);
    }
  };

  // Fetch topics when subject, class, and board are selected
  useEffect(() => {
    if (subject && className && board) {
      fetchTopicsForSubject(subject, className, board);
    } else {
      setTopicsList([]);
    }
  }, [subject, className, board]);

  // Monitor topics state changes
  useEffect(() => {

  }, [topics]);

  const fetchTopicsForSubject = async (selectedSubject: string, selectedClass: string, selectedBoard: string) => {
    try {

      setLoadingTopics(true);
      const topicsRef = collection(db, 'topics');
      const q = query(topicsRef, where('subjectName', '==', selectedSubject), where('className', '==', selectedClass), where('boardName', '==', selectedBoard));
      const topicsSnapshot = await getDocs(q);
const topicsData = topicsSnapshot.docs.map(doc => ({
        name: doc.data().name,
        order: doc.data().order || 0
      })).sort((a, b) => a.order - b.order).map(item => item.name);
      

      setTopicsList(topicsData);
    } catch (error) {

      setTopicsList([]);
    } finally {
      setLoadingTopics(false);
    }
  };

  // Monitor sections state changes
  useEffect(() => {
    latestSections.current = sections;
    
    // Check for duplicate section names
    checkForDuplicates(sections);
  }, [sections]);

  // Auto-focus on first section when page loads
  useEffect(() => {
    if (currentStep === 2 && sections.length > 0) {
      setFocusOnSectionId(sections[0].id);
    }
  }, [currentStep]);

  // Auto-focus on newly created section
  useEffect(() => {
    if (focusOnSectionId) {
      const timer = setTimeout(() => {
        const input = document.querySelector(`input[data-section-id="${focusOnSectionId}"]`) as HTMLInputElement;
        if (input) {
          input.focus();
          setFocusOnSectionId(null);
        }
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [focusOnSectionId]);

  // Click outside handler for dropdowns
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest('.dropdown-container')) {
        setSections(prev => prev.map(s => ({ ...s, isOpen: false })));
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Removed debug useEffect to prevent unnecessary re-renders

  // Common options for dropdowns
  const commonOptions = {
    institutions: [
      // Famous Indian School Chains
      'Navodaya Vidyalaya Samiti',
      'Kendriya Vidyalaya Sangathan',
      'Delhi Public School Society',
      'DAV Public Schools',
      'Bharatiya Vidya Bhavan',
      'Chinmaya Vidyalaya',
      'Ryan International Schools',
      'Amity International Schools',
      'GD Goenka Public School',
      'The Heritage School',
      'Modern School',
      'Springdales School',
      'St. Xavier\'s School',
      'St. Joseph\'s School',
      'St. Mary\'s School',
      'Sacred Heart School',
      'Convent School',
      'Army Public School',
      'Air Force School',
      'Navy Children School',
      'International School',
      'Other'
    ],
    paperTitles: [
      'Mid-Term Examination',
      'Final Examination',
      'Unit Test',
      'Class Test',
      'Practice Test',
      'Mock Test',
      'Pre-Board Examination',
      'Term End Examination',
      'Other'
    ],
    subjects: [
      // Most frequently used subjects at the top
      'Mathematics',
      'Science',
      'English',
      'Physics',
      'Chemistry',
      'Biology',
      'Hindi',
      'Social Studies',
      'History',
      'Geography',
      'Civics',
      'Economics',
      'Computer Science',
      'Information Technology',
      'Physical Education',
      'Art',
      'Music',
      'Other'
    ],
         classes: [
       // Most frequently used classes at the top
       '10',
       '12',
       '9',
       '11',
       '8',
       '7',
       '6',
       '5',
       '4',
       '3',
       '2',
       '1',
       'BSc 1st Year',
       'BSc 2nd Year',
       'BSc 3rd Year',
       'BCom 1st Year',
       'BCom 2nd Year',
       'BCom 3rd Year',
       'Other'
     ],
    sectionTypes: [
      // Most frequently used section types at the top
      'Multiple Choice Questions (MCQs)',
      'Assertion Reason Questions',
      'Very Short Answer Questions',
      'Short Answer Questions',
      'Long Answer Questions',
      'Competency Based Questions',
      'Comprehension Based Questions',
      
    ],
     timeOptions: [
       '30 Minutes',
       '45 Minutes',
       '1 Hour',
       '1.5 Hours',
       '2 Hours',
       '2.5 Hours',
       '3 Hours',
       '3.5 Hours',
       '4 Hours',
       '4.5 Hours',
       '5 Hours',
       '5.5 Hours',
       '6 Hours',
       '6.5 Hours',
       '7 Hours',
       '7.5 Hours',
       '8 Hours',
       '8.5 Hours',
       '9 Hours',
       '9.5 Hours',
       '10 Hours',
       '10.5 Hours',
       '11 Hours',
       '11.5 Hours',
       '12 Hours',
       'Other'
     ]
  };

  // Click outside handler for dropdowns
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest('.dropdown-container')) {
        setSections(prev => prev.map(s => ({ ...s, isOpen: false })));
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const totalSteps = 3;

  const addSection = () => {

    
    // Prevent rapid double-clicks or React StrictMode double invocations
    if (isAddingSectionRef.current) {

      return;
    }
    
    isAddingSectionRef.current = true;

    
    setSections(prevSections => {
// Get available section types for the new section
      const availableTypes = getAvailableSectionTypes('new-section');

      
      let sectionName;
      let shouldOpenCustomInput = false;
      
      if (availableTypes.length > 0) {
        // Use the first available type
        sectionName = availableTypes[0];

      } else {
        // If all types are used, prompt for custom name
        sectionName = '';
        shouldOpenCustomInput = true;

      }
      
      const defaults = sectionName === '' 
        ? { questionCount: 5, optionalQuestions: 0, marksPerQuestion: 1 }
        : getDefaultValuesForSectionType(sectionName);
      
      const newSection: Section = {
        id: Date.now().toString(),
        name: sectionName,
        questionCount: defaults.questionCount,
        optionalQuestions: defaults.optionalQuestions,
        marksPerQuestion: defaults.marksPerQuestion,
        totalMarks: defaults.questionCount * defaults.marksPerQuestion,
        isOpen: false
      };
// Open custom input if needed
      if (shouldOpenCustomInput) {
        setTimeout(() => {

          setShowCustomInput(prev => ({ ...prev, [newSection.id]: true }));
        }, 100);
      }
      
      // Trigger auto-focus on the new section
      setFocusOnSectionId(newSection.id);
      
      const updatedSections = [...prevSections, newSection];

      
      // Release the lock after state update completes
      setTimeout(() => {
        isAddingSectionRef.current = false;

      }, 100);
      
      return updatedSections;
    });
  };

  const removeSection = (id: string) => {

    
    setSections(prevSections => {

      if (prevSections.length > 1) {
        const filtered = prevSections.filter(s => s.id !== id);

        return filtered;
      }

      return prevSections;
    });
  };

  const updateSection = (id: string, field: keyof Section, value: string | number) => {

    setSections(prevSections => {

      const updated = prevSections.map(section => {
        if (section.id === id) {

          const updatedSection = { ...section, [field]: value };

          
                 // Update totalMarks when questionCount or marksPerQuestion changes (optional questions don't count towards total marks)
                 if (field === 'questionCount' || field === 'marksPerQuestion') {
                   const questionCount = field === 'questionCount' ? value : updatedSection.questionCount;
                   const marksPerQuestion = field === 'marksPerQuestion' ? value : updatedSection.marksPerQuestion;

                   if (typeof questionCount === 'number' && typeof marksPerQuestion === 'number' && 
                       questionCount >= 0 && marksPerQuestion > 0) {
                     updatedSection.totalMarks = questionCount * marksPerQuestion;

                   }
                 }

          return updatedSection;
        }
        return section;
      });

      const targetSection = updated.find(s => s.id === id);

      return updated;
    });
  };

  // Helper function to update multiple section fields at once to avoid race conditions
  const updateSectionMultiple = useCallback((id: string, updates: Partial<Section>) => {

    
    setSections(prevSections => {
      const updated = prevSections.map(section => {
        if (section.id === id) {
          const updatedSection = { ...section, ...updates };
          
                 // Recalculate totalMarks if questionCount or marksPerQuestion were updated (optional questions don't count towards total marks)
                 if (updates.questionCount !== undefined || updates.marksPerQuestion !== undefined) {
                   const questionCount = updatedSection.questionCount;
                   const marksPerQuestion = updatedSection.marksPerQuestion;
                   if (typeof questionCount === 'number' && typeof marksPerQuestion === 'number' && 
                       questionCount >= 0 && marksPerQuestion > 0) {
                     updatedSection.totalMarks = questionCount * marksPerQuestion;
                   }
                 }
          

          return updatedSection;
        }
        return section;
      });
      return updated;
    });
  }, []); // Empty dependency array - function never changes

  // Helper function to get default values based on section type
  const getDefaultValuesForSectionType = (sectionName: string) => {
    const name = sectionName.toLowerCase();
    
    // Short answer questions
    if (name.includes('short answer') || name.includes('very short answer')) {
      return { questionCount: 5, optionalQuestions: 0, marksPerQuestion: 3 };
    }
    
    // Long answer questions
    if (name.includes('long answer')) {
      return { questionCount: 3, optionalQuestions: 0, marksPerQuestion: 5 };
    }
    
    // Competency based questions
    if (name.includes('competency')) {
      return { questionCount: 1, optionalQuestions: 0, marksPerQuestion: 10 };
    }
    
    // Assertion Reason questions
    if (name.includes('assertion reason')) {
      return { questionCount: 2, optionalQuestions: 0, marksPerQuestion: 1 };
    }
    
    // Comprehension based questions
    // Default to 1 comprehension question, 5 marks, and 5 sub-questions
    if (name.includes('comprehension')) {
      return { questionCount: 1, optionalQuestions: 0, marksPerQuestion: 5, subQuestionCount: 5, subQuestionType: 'mcq' };
    }
    
    // MCQ (default)
    if (name.includes('multiple choice') || name.includes('mcq')) {
      return { questionCount: 5, optionalQuestions: 0, marksPerQuestion: 1 };
    }
    
    // Default values
    return { questionCount: 5, optionalQuestions: 0, marksPerQuestion: 1 };
  };

  const handleSectionNameChange = (sectionId: string, newName: string) => {

    
    // Handle custom section name (empty string)
    if (newName === '') {

      // Don't set isDropdownSelecting to true for custom sections
      // This allows the user to type immediately
      
      // Set default values for custom section
      const defaults = { questionCount: 5, optionalQuestions: 0, marksPerQuestion: 1 };
      
      setSections(prev => {

        const updated = prev.map(s => 
          s.id === sectionId 
            ? { 
                ...s, 
                name: '', // Empty name for custom input
                questionCount: defaults.questionCount,
                optionalQuestions: defaults.optionalQuestions,
                marksPerQuestion: defaults.marksPerQuestion,
                totalMarks: defaults.questionCount * defaults.marksPerQuestion,
                isOpen: false
              }
            : s
        );
        

        return updated;
      });
      
      setIsDropdownSelecting(false);
      return;
    }
    
    // Check for duplicate section names
    const isDuplicate = sections.some(section => 
      section.id !== sectionId && section.name.toLowerCase() === newName.toLowerCase()
    );
    
    if (isDuplicate) {

      // Show error message or prevent the change
      alert(`A section with the name "${newName}" already exists. Please choose a different name.`);
      return;
    }
    
    setIsDropdownSelecting(true);
    
    const defaults = getDefaultValuesForSectionType(newName);

    
    // Update all section properties at once to ensure consistency
    setSections(prev => {

      const updated = prev.map(s => 
        s.id === sectionId 
          ? { 
              ...s, 
              name: newName,
              questionCount: defaults.questionCount,
              optionalQuestions: defaults.optionalQuestions,
              marksPerQuestion: defaults.marksPerQuestion,
              // Apply comprehension-specific defaults when present
              subQuestionCount: (defaults as any).subQuestionCount ?? s.subQuestionCount,
              subQuestionType: (defaults as any).subQuestionType ?? s.subQuestionType,
              totalMarks: defaults.questionCount * defaults.marksPerQuestion,
              isOpen: false
            }
          : { ...s, isOpen: false }
      );

      return updated;
    });

    // Also update local input values so the visible inputs reflect defaults immediately
    setLocalInputValues(prev => {
      const existing = prev[sectionId] || { questionCount: '', optionalQuestions: '', marksPerQuestion: '', subQuestionCount: '', subQuestionType: '' };
      return {
        ...prev,
        [sectionId]: {
          ...existing,
          questionCount: (defaults.questionCount ?? existing.questionCount).toString(),
          optionalQuestions: (defaults.optionalQuestions ?? existing.optionalQuestions).toString(),
          marksPerQuestion: (defaults.marksPerQuestion ?? existing.marksPerQuestion).toString(),
          subQuestionCount: ((defaults as any).subQuestionCount ?? existing.subQuestionCount)?.toString() ?? '',
          subQuestionType: ((defaults as any).subQuestionType ?? existing.subQuestionType) ?? ''
        }
      };
    });
    
    // Reset the flag after a short delay
    setTimeout(() => {
      setIsDropdownSelecting(false);
    }, 100);
  };

  const handleSectionNameKeyDown = (e: React.KeyboardEvent, sectionId: string) => {
    const section = sections.find(s => s.id === sectionId);
    if (!section) return;

    if (!section.isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setSections(prev => prev.map(s => ({
          ...s,
          isOpen: s.id === sectionId ? !s.isOpen : false
        })));
        setSelectedSectionIndex(prev => ({ ...prev, [sectionId]: -1 }));
      }
      return;
    }

    const availableOptions = commonOptions.sectionTypes;
    const currentIndex = selectedSectionIndex[sectionId] || -1;
    
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedSectionIndex(prev => ({
          ...prev,
          [sectionId]: currentIndex < availableOptions.length - 1 ? currentIndex + 1 : 0
        }));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedSectionIndex(prev => ({
          ...prev,
          [sectionId]: currentIndex > 0 ? currentIndex - 1 : availableOptions.length - 1
        }));
        break;
      case 'Enter':
        e.preventDefault();
        if (currentIndex >= 0 && currentIndex < availableOptions.length) {
          handleSectionNameChange(sectionId, availableOptions[currentIndex]);
          setSelectedSectionIndex(prev => ({ ...prev, [sectionId]: -1 }));
        }
        break;
      case 'Escape':
        e.preventDefault();
        setSections(prev => prev.map(s => ({
          ...s,
          isOpen: s.id === sectionId ? false : s.isOpen
        })));
        setSelectedSectionIndex(prev => ({ ...prev, [sectionId]: -1 }));
        break;
    }
  };

  // Handle drag end for section reordering
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    
    if (active.id !== over?.id && over) {
      const oldIndex = sections.findIndex(section => section.id === active.id);
      const newIndex = sections.findIndex(section => section.id === over.id);
      
      setSections(prevSections => arrayMove(prevSections, oldIndex, newIndex));
    }
  };

  // Helper functions for number dropdowns
  const toggleNumberDropdown = (sectionId: string, field: 'questionCount' | 'optionalQuestions' | 'marksPerQuestion') => {
    setNumberDropdownsOpen(prev => ({
      ...prev,
      [sectionId]: {
        ...prev[sectionId],
        [field]: !prev[sectionId]?.[field]
      }
    }));
  };

  const handleNumberSelection = (sectionId: string, field: 'questionCount' | 'optionalQuestions' | 'marksPerQuestion' | 'subQuestionCount' | 'subQuestionType', value: string) => {

    // Immediately update the local value
    setLocalInputValue(sectionId, field, value);

    // For certain fields (subQuestionCount/subQuestionType) commit immediately using the passed value
    if (field === 'subQuestionCount') {
      const num = Number(value);
      if (!isNaN(num)) {
        updateSection(sectionId, 'subQuestionCount', num);
      }
    } else if (field === 'subQuestionType') {
      // value is expected to be 'mcq' or 'short'
      updateSection(sectionId, 'subQuestionType', value as 'mcq' | 'short');
    } else {
      // Immediately commit to section state for numeric fields
      updateSection(sectionId, field, value === '' ? 0 : Number(value));
    }
    
    // Close the dropdown
    setNumberDropdownsOpen(prev => ({
      ...prev,
      [sectionId]: {
        ...prev[sectionId],
        [field]: false
      }
    }));
  };

  // Close all number dropdowns when clicking outside
  const closeAllNumberDropdowns = () => {
    setNumberDropdownsOpen({});
  };

  const handleNumberInputKeyDown = (e: React.KeyboardEvent, sectionId: string, field: 'questionCount' | 'marksPerQuestion' | 'optionalQuestions') => {
    // Get current value from local state only
    const localValue = localInputValues[sectionId]?.[field];
    const currentValue = localValue !== undefined ? 
      (localValue === '' ? 0 : Number(localValue)) : 0;
    
    const maxValue = field === 'questionCount' ? 30 : 
                    field === 'marksPerQuestion' ? 15 : 
                    30;
    const minValue = field === 'optionalQuestions' ? 0 : 1;

    switch (e.key) {
      case 'ArrowUp':
        e.preventDefault();
        const newValueUp = Math.min(currentValue + 1, maxValue);
        setLocalInputValue(sectionId, field, newValueUp.toString());
        break;
      case 'ArrowDown':
        e.preventDefault();
        const newValueDown = Math.max(currentValue - 1, minValue);
        setLocalInputValue(sectionId, field, newValueDown.toString());
        break;
      case 'PageUp':
        e.preventDefault();
        const pageUpValue = Math.min(currentValue + 5, maxValue);
        setLocalInputValue(sectionId, field, pageUpValue.toString());
        break;
      case 'PageDown':
        e.preventDefault();
        const pageDownValue = Math.max(currentValue - 5, minValue);
        setLocalInputValue(sectionId, field, pageDownValue.toString());
        break;
      case 'Home':
        e.preventDefault();
        setLocalInputValue(sectionId, field, minValue.toString());
        break;
      case 'End':
        e.preventDefault();
        setLocalInputValue(sectionId, field, maxValue.toString());
        break;
    }
  };

  const getTotalMarks = (currentSections: Section[]) => currentSections.reduce((sum, section) => sum + section.questionCount * section.marksPerQuestion, 0);
  const getTotalQuestions = (currentSections: Section[]) => currentSections.reduce((sum, section) => sum + section.questionCount + (section.optionalQuestions || 0), 0);
  
  // Get current total questions including local input values for real-time display
  // Using useMemo to ensure re-render when localInputValues or sections change
  const getCurrentTotalQuestions = useMemo(() => {
    return sections.reduce((sum, section) => {
      const questionCount = getCurrentValue(section.id, 'questionCount');
      const optionalQuestions = getCurrentValue(section.id, 'optionalQuestions');
      return sum + questionCount + optionalQuestions;
    }, 0);
  }, [sections, localInputValues]);
  
  // Get current total marks including local input values for real-time display
  // Using useMemo to ensure re-render when localInputValues or sections change
  const getCurrentTotalMarks = useMemo(() => {
    return sections.reduce((sum, section) => {
      const questionCount = getCurrentValue(section.id, 'questionCount');
      const marksPerQuestion = getCurrentValue(section.id, 'marksPerQuestion');
      return sum + questionCount * marksPerQuestion;
    }, 0);
  }, [sections, localInputValues]);
  
  const getOptionalQuestionsText = () => {
    const sectionsWithOptional = sections.filter(section => (section.optionalQuestions || 0) > 0);
    
    // Only show "All questions are compulsory" if NO sections have optional questions
    if (sectionsWithOptional.length === 0) {
      return "All questions are compulsory.";
    }
    
    // Create separate bullet points for each section with optional questions
    const sectionInstructions = sectionsWithOptional.map((section) => {
      const totalInSection = section.questionCount + (section.optionalQuestions || 0);
      return `• Section "${section.name}" contains ${totalInSection} questions out of which ${section.optionalQuestions} are optional.`;
    });
    
    return sectionInstructions.join('\n');
  };

  const generateInstructions = (currentSections: Section[]): string[] => {
    const totalQuestions = currentSections.reduce((sum, section) => sum + section.questionCount + (section.optionalQuestions || 0), 0);
    const instructions = [
      `This question paper contains ${totalQuestions} questions.`
    ];
    
    // Check if there are any optional questions
    const hasAnyOptionalQuestions = currentSections.some(section => (section.optionalQuestions || 0) > 0);
    
    if (hasAnyOptionalQuestions) {
      // Add detailed instructions for each section (no "All questions are compulsory" when there are optional questions)
      currentSections.forEach((section, index) => {
        const totalInSection = section.questionCount + (section.optionalQuestions || 0);
        const startQ = currentSections.slice(0, index).reduce((sum, s) => sum + s.questionCount + (s.optionalQuestions || 0), 0) + 1;
        const endQ = startQ + totalInSection - 1;
        
        if ((section.optionalQuestions || 0) > 0) {
          instructions.push(`Q.${startQ} to ${endQ} (${section.name}): ${totalInSection} questions out of which attempt only ${section.questionCount} questions. Each question carries ${section.marksPerQuestion} mark${section.marksPerQuestion > 1 ? 's' : ''}.`);
        } else {
          instructions.push(`Q.${startQ} to ${endQ} (${section.name}): ${section.questionCount} questions. Each question carries ${section.marksPerQuestion} mark${section.marksPerQuestion > 1 ? 's' : ''}.`);
        }
      });
    } else {
      // Add "All questions are compulsory" only if no optional questions exist
      instructions.push("All questions are compulsory.");
      
      // Add question range instructions for sections without optional questions
      currentSections.forEach((section, index) => {
        const startQ = currentSections.slice(0, index).reduce((sum, s) => sum + s.questionCount, 0) + 1;
        const endQ = startQ + section.questionCount - 1;
        instructions.push(`Q.${startQ} to ${endQ} (${section.name}): ${section.questionCount} questions. Each question carries ${section.marksPerQuestion} mark${section.marksPerQuestion > 1 ? 's' : ''}.`);
      });
    }

    return instructions;
  };

  const handleComplete = () => {
    // Commit all pending local values before processing

    Object.keys(localInputValues).forEach(sectionId => {
      const sectionValues = localInputValues[sectionId];
      if (sectionValues) {
        Object.keys(sectionValues).forEach(field => {
          const fieldKey = field as 'questionCount' | 'optionalQuestions' | 'marksPerQuestion';

          commitLocalValue(sectionId, fieldKey);
        });
      }
    });

    // Add a delay to ensure all state updates are processed
    setTimeout(() => {
      const currentSections = latestSections.current; // Use the latest sections from the ref
// Convert time string to number for PaperConfig
      let timeValue: number;
      if (totalTime === '1 Hour') timeValue = 1;
      else if (totalTime === '1.5 Hours') timeValue = 1.5;
      else if (totalTime === '2 Hours') timeValue = 2;
      else if (totalTime === '2.5 Hours') timeValue = 2.5;
      else if (totalTime === '3 Hours') timeValue = 3;
      else if (totalTime === '4 Hours') timeValue = 4;
      else if (totalTime === '5 Hours') timeValue = 5;
      else if (totalTime === '6 Hours') timeValue = 6;
      else if (totalTime === '7 Hours') timeValue = 7;
      else if (totalTime === '8 Hours') timeValue = 8;
      else timeValue = parseFloat(totalTime) || 3; // fallback for custom values
currentSections.forEach((section, index) => {

      });

      const config: PaperConfig = {
        institutionName,
        board,
        subject,
        className,
        topics: topics,
        paperTitle,
        totalTime: timeValue,
        sections: currentSections, // Use currentSections instead of sections
        totalMarks: getTotalMarks(currentSections), // Pass currentSections to getTotalMarks
        totalQuestions: getTotalQuestions(currentSections),
        instructions: generateInstructions(currentSections),
        
        examType: 'Exam' // Default value
      };
      
      // Track form completion with enhanced analytics
      analytics.trackFormCompletion(config);
      
      // Track form completion for admin insights
      if (currentUser) {
        analytics.trackFormComplete(
          currentUser.uid,
          currentUser.email || '',
          currentUser.displayName || 'Unknown User',
          config
        );
      }
      
      // Preflight: check active keys and last 24h usage before proceeding
      (async () => {
        try {
          const resp = await fetch('/api/preflight-generation');
          const data = await resp.json();
          if (data && data.success && typeof data.activeKeys === 'number') {
            if (data.activeKeys === 0) {
              // No active keys: show guidance modal with 24h usage
              setPreflightUsageCount(data.last24hPapers || 0);
              setShowKeyIssueModal(true);
              return;
            }
          }
        } catch (e) {
          // If preflight fails, proceed to avoid blocking generation
        }
        onComplete(config);
      })();
    }, 200);
  };

  const canProceed = () => {
    switch (currentStep) {
      case 1:
        return board.trim() && subject.trim() && className.trim() && paperTitle.trim() && topics.trim();
      case 2:
        // Validate sections: all must have name, questionCount > 0, marksPerQuestion > 0, and no duplicates
        const allSectionsValid = sections.every(s => 
          s.name.trim() !== '' && s.questionCount > 0 && s.marksPerQuestion > 0
        );
        const noDuplicates = duplicateSectionNames.size === 0;
        
        return allSectionsValid && noDuplicates;
      case 3:
        return true; // All validation done in previous steps
      default:
        return false;
    }
  };

  const stepTitles = [
    'Basic Information',
    'Configure Sections',
    'Review & Generate'
  ];

  // === Preflight / No-Active-Key Modal State ===
  const [showKeyIssueModal, setShowKeyIssueModal] = useState(false);
  const [preflightUsageCount, setPreflightUsageCount] = useState<number>(0);
  const [userApiKey, setUserApiKey] = useState('');
  const [savingUserKey, setSavingUserKey] = useState(false);
  const [saveKeyError, setSaveKeyError] = useState<string | null>(null);
  const [saveKeySuccess, setSaveKeySuccess] = useState<string | null>(null);

  const handleAddUserKey = async () => {
    setSaveKeyError(null);
    setSaveKeySuccess(null);
    const key = userApiKey.trim();
    if (!key) {
      setSaveKeyError('Please paste your OpenRouter API key.');
      return;
    }
    if (!key.startsWith('sk-or-v1-') || key.length < 40) {
      setSaveKeyError('This does not look like a valid OpenRouter API key. It should start with sk-or-v1-.');
      return;
    }
    try {
      setSavingUserKey(true);
      const resp = await fetch('/api/add-api-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          apiKey: key,
          userId: currentUser?.uid || 'anonymous',
          userEmail: currentUser?.email || 'unknown'
        })
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        throw new Error(data?.error || 'Failed to add API key');
      }
      setSaveKeySuccess(`API key added successfully (…${data.keyEnd}). You can now generate your paper.`);
      // After success, close modal and proceed to generation shortly
      setTimeout(() => {
        setShowKeyIssueModal(false);
        setSavingUserKey(false);
        setSaveKeyError(null);
        setSaveKeySuccess(null);
        // Trigger generation by simulating the complete flow again
        // Re-run handleComplete pipeline by calling onComplete with current config
        const currentSections = latestSections.current;
        const timeValue = (() => {
          if (totalTime === '1 Hour') return 1;
          if (totalTime === '1.5 Hours') return 1.5;
          if (totalTime === '2 Hours') return 2;
          if (totalTime === '2.5 Hours') return 2.5;
          if (totalTime === '3 Hours') return 3;
          if (totalTime === '4 Hours') return 4;
          if (totalTime === '5 Hours') return 5;
          if (totalTime === '6 Hours') return 6;
          if (totalTime === '7 Hours') return 7;
          if (totalTime === '8 Hours') return 8;
          return parseFloat(totalTime) || 3;
        })();
        const config: PaperConfig = {
          institutionName,
          board,
          subject,
          className,
          topics: topics,
          paperTitle,
          totalTime: timeValue,
          sections: currentSections,
          totalMarks: getTotalMarks(currentSections),
          totalQuestions: getTotalQuestions(currentSections),
          instructions: generateInstructions(currentSections),
          examType: 'Exam'
        };
        analytics.trackFormCompletion(config);
        if (currentUser) {
          analytics.trackFormComplete(
            currentUser.uid,
            currentUser.email || '',
            currentUser.displayName || 'Unknown User',
            config
          );
        }
        onComplete(config);
      }, 800);
    } catch (e: any) {
      setSaveKeyError(e?.message || 'Failed to add API key');
      setSavingUserKey(false);
    }
  };

  // Sortable Section Component
  const SortableSection: React.FC<{ section: Section; index: number }> = React.memo(({ section, index }) => {
const {
      attributes,
      listeners,
      setNodeRef,
      transform,
      transition,
      isDragging,
    } = useSortable({ 
      id: section.id,
      disabled: false,
    });

    const style = {
      transform: CSS.Transform.toString(transform),
      transition,
    };

    return (
      <div
        ref={setNodeRef}
        style={style}
        className={`bg-white border border-gray-200 rounded-xl shadow-sm hover:shadow-md transition-all duration-200 ${
          isDragging ? 'opacity-50 shadow-xl scale-105' : ''
        }`}
      >
        {/* Section Header - Mobile Optimized */}
        <div className="flex items-center justify-between p-3 sm:p-4 border-b border-gray-100">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            <div
              {...attributes}
              {...listeners}
              className="cursor-grab hover:cursor-grabbing text-gray-400 hover:text-gray-600 p-1 sm:p-2 rounded-lg hover:bg-gray-100 select-none transition-colors flex-shrink-0"
              onMouseDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
              }}
              onTouchStart={(e) => {
                e.stopPropagation();
              }}
            >
              <GripVertical className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
              <div className="w-6 h-6 sm:w-8 sm:h-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs sm:text-sm font-bold flex-shrink-0">
                {index + 1}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-sm sm:text-lg font-semibold text-gray-900 truncate">
                  {section.name || 'Untitled Section'}
                </h3>
                <p className="text-xs sm:text-sm text-gray-500">
                  {section.questionCount} questions • {section.totalMarks} marks
                </p>
              </div>
            </div>
          </div>
          
          {sections.length > 1 ? (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();

                removeSection(section.id);
              }}
              onMouseDown={(e) => {
                e.stopPropagation();
              }}
              onTouchStart={(e) => {
                e.stopPropagation();
              }}
              className="text-red-500 hover:text-red-700 p-1 sm:p-2 rounded-lg hover:bg-red-50 transition-colors cursor-pointer flex-shrink-0"
              tabIndex={0}
              title="Delete section"
            >
              <Minus className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          ) : (
            <div className="text-gray-400 text-xs sm:text-sm px-2 py-1 flex-shrink-0">Required</div>
          )}
        </div>

        {/* Section Form Fields - Mobile Optimized */}
        <div className="p-3 sm:p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {/* Section Name Field */}
            <div className="sm:col-span-2 lg:col-span-2">
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2">
                Section Name/ Type of Questions
              </label>
              
              {showCustomInput[section.id] ? (
                // Custom input mode
                <div className="relative">
                  <input
                    type="text"
                    value={section.name}
                    onChange={(e) => {
                      const newName = e.target.value;
// Check for duplicate section names (only if name is not empty)
                      if (newName.trim() !== '') {
                        const isDuplicate = sections.some(s => 
                          s.id !== section.id && s.name.toLowerCase() === newName.toLowerCase()
                        );
                        

                        
                        if (isDuplicate) {

                          // Show error message but don't prevent typing
                          return;
                        }
                      }
                      
                      // Get defaults - use custom defaults for empty names
                      const defaults = newName.trim() === '' 
                        ? { questionCount: 5, optionalQuestions: 0, marksPerQuestion: 1 }
                        : getDefaultValuesForSectionType(newName);
                      

                      
                      updateSectionMultiple(section.id, {
                        name: newName,
                        questionCount: defaults.questionCount,
                        optionalQuestions: defaults.optionalQuestions,
                        marksPerQuestion: defaults.marksPerQuestion
                      });
                      

                    }}
                    onKeyDown={(e) => handleSectionNameKeyDown(e, section.id)}
                    onBlur={() => {

                      // Hide custom input when user clicks away (if name is valid)
                      if (section.name.trim() !== '') {

                        setShowCustomInput(prev => ({ ...prev, [section.id]: false }));
                      }
                    }}
                    placeholder="Enter custom section name..."
                    className={`w-full px-3 sm:px-4 py-2 sm:py-3 pr-8 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-blue-300 text-sm sm:text-base ${
                      duplicateSectionNames.has(section.name.toLowerCase()) 
                        ? 'border-red-500 bg-red-50 focus:ring-red-500' 
                        : 'border-gray-200'
                    }`}
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setShowCustomInput(prev => ({ ...prev, [section.id]: false }));
                      // Reset to a default section name if custom input is empty
                      if (section.name.trim() === '') {
                        handleSectionNameChange(section.id, 'Multiple Choice Questions (MCQs)');
                      }
                    }}
                    className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 text-lg sm:text-xl"
                  >
                    ×
                  </button>
                </div>
              ) : (
                // Dropdown mode
                <div className="relative dropdown-container">
                  <div className="relative">
                    <input
                      type="text"
                      value={section.name}
                      readOnly
                      onClick={() => {

                        const sectionId = section.id;
                        setSections(prev => prev.map(s => ({
                          ...s,
                          isOpen: s.id === sectionId ? !s.isOpen : false
                        })));
                      }}
                      placeholder="Select section type or choose custom..."
                      className="w-full px-3 py-2 pr-10 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-blue-300 cursor-pointer border-gray-200 text-sm sm:text-base"
                      data-section-id={section.id}
                      tabIndex={0}
                    />
                    <button
                      type="button"
                      onClick={() => {

                        const sectionId = section.id;
                        setSections(prev => prev.map(s => ({
                          ...s,
                          isOpen: s.id === sectionId ? !s.isOpen : false
                        })));
                      }}
                      className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 z-20 pointer-events-auto"
                      tabIndex={-1}
                    >
                      <svg 
                        className={`w-3 h-3 sm:w-4 sm:h-4 transition-all duration-300 ease-out ${section.isOpen ? 'rotate-180 text-blue-500' : 'text-gray-400'}`}
                        fill="none" 
                        stroke="currentColor" 
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                  </div>
                  
                  {section.isOpen && (
                    <div className="absolute z-20 w-full bg-white border border-gray-200 rounded-md shadow-xl mt-1 max-h-48 sm:max-h-60 overflow-y-auto dropdown-scroll">
                      {/* Available section types */}
                      {getAvailableSectionTypes(section.id).map((option, index) => (
                        <button
                          key={option}
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleSectionNameChange(section.id, option);
                            setSelectedSectionIndex(prev => ({ ...prev, [section.id]: -1 }));
                            setSections(prev => prev.map(s => ({ ...s, isOpen: false })));
                          }}
                          className={`w-full px-3 py-2 text-left transition-colors duration-200 text-sm sm:text-base ${
                            section.name === option 
                              ? 'bg-blue-100 text-blue-700 font-medium' 
                              : selectedSectionIndex[section.id] === index
                                ? 'bg-blue-50 text-blue-700'
                                : 'text-gray-700 hover:bg-blue-50 hover:text-blue-700'
                          }`}
                          tabIndex={section.isOpen ? 0 : -1}
                        >
                          {option}
                        </button>
                      ))}
                      
                      {/* Custom section option */}
                      <div className="border-t border-gray-200 my-1"></div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setShowCustomInput(prev => ({ ...prev, [section.id]: true }));
                          setSections(prev => prev.map(s => ({ ...s, isOpen: false })));
                          // Clear the section name to allow custom input
                          handleSectionNameChange(section.id, '');
                        }}
                        className="w-full px-3 py-2 text-left transition-colors duration-200 text-gray-700 hover:bg-blue-50 hover:text-blue-700 flex items-center text-sm sm:text-base"
                        tabIndex={section.isOpen ? 0 : -1}
                      >
                        <span className="mr-2">✏️</span>
                        <span className="font-medium">Custom Section Name</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
              
              {duplicateSectionNames.has(section.name.toLowerCase()) && (
                <div className="mt-1 text-xs sm:text-sm text-red-600 flex items-center">
                  <svg className="w-4 h-4 mr-1 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  <span>This section name already exists. Please choose a different name.</span>
                </div>
              )}
            </div>

            {/* Number of Questions Field */}
                      <div>
                        <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2">
                          Number of Questions
                        </label>
                        <div className="relative" onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()}>
                          <input
                            type="text"
                            value={getLocalInputValue(section.id, 'questionCount') || section.questionCount.toString()}
                            readOnly
                            onMouseDown={(e) => { e.stopPropagation(); e.preventDefault(); }}
                            onTouchStart={(e) => { e.stopPropagation(); }}
                            onClick={(e) => {
                              e.stopPropagation();

                              toggleNumberDropdown(section.id, 'questionCount');
                            }}
                            className="w-full px-3 py-2 pr-10 border border-gray-200 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-blue-300 cursor-pointer text-sm sm:text-base"
                            data-section-id={section.id}
                            data-field="questionCount"
                          />
                          <button
                            type="button"
                            onMouseDown={(e) => { e.stopPropagation(); e.preventDefault(); }}
                            onTouchStart={(e) => { e.stopPropagation(); }}
                            onClick={(e) => {
                              e.stopPropagation();

                              toggleNumberDropdown(section.id, 'questionCount');
                            }}
                            className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 z-20 pointer-events-auto"
                            tabIndex={-1}
                          >
                            <svg 
                              className={`w-3 h-3 sm:w-4 sm:h-4 transition-all duration-300 ease-out ${numberDropdownsOpen[section.id]?.questionCount ? 'rotate-180 text-blue-500' : 'text-gray-400'}`}
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                          </button>
                          
                          {numberDropdownsOpen[section.id]?.questionCount && (
                            <div className="absolute z-20 w-full bg-white border border-gray-200 rounded-md shadow-xl mt-1 max-h-48 sm:max-h-60 overflow-y-auto dropdown-scroll" onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()}>
                              {Array.from({ length: 30 }, (_, i) => i + 1).map((num, index) => (
                                <button
                                  key={num}
                                  type="button"
                                  onMouseDown={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                  }}
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();

                                    handleNumberSelection(section.id, 'questionCount', num.toString());
                                  }}
                                  className={`w-full px-3 py-2 text-left transition-colors duration-200 text-sm sm:text-base ${
                                    (getLocalInputValue(section.id, 'questionCount') || section.questionCount.toString()) === num.toString()
                                      ? 'bg-blue-100 text-blue-700 font-medium' 
                                      : selectedNumberIndex[section.id]?.questionCount === index
                                        ? 'bg-blue-50 text-blue-700'
                                        : 'text-gray-700 hover:bg-blue-50 hover:text-blue-700'
                                  }`}
                                  tabIndex={numberDropdownsOpen[section.id]?.questionCount ? 0 : -1}
                                >
                                  {num} {num === 1 ? 'question' : 'questions'}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                        <p className="text-xs text-gray-500 mt-1">Select 1-30 questions</p>
                      </div>

            {/* Optional Questions Field */}
            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2">
                Optional Questions
              </label>
              <div className="relative" onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()}>
                <input
                  type="text"
                  value={getLocalInputValue(section.id, 'optionalQuestions') || (section.optionalQuestions || 0).toString()}
                  readOnly
                  onMouseDown={(e) => { e.stopPropagation(); e.preventDefault(); }}
                  onTouchStart={(e) => { e.stopPropagation(); }}
                  onClick={(e) => {
                    e.stopPropagation();

                    toggleNumberDropdown(section.id, 'optionalQuestions');
                  }}
                  className="w-full px-3 py-2 pr-10 border border-gray-200 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-blue-300 cursor-pointer text-sm sm:text-base"
                  data-section-id={section.id}
                  data-field="optionalQuestions"
                />
                <button
                  type="button"
                  onMouseDown={(e) => { e.stopPropagation(); e.preventDefault(); }}
                  onTouchStart={(e) => { e.stopPropagation(); }}
                  onClick={(e) => {
                    e.stopPropagation();

                    toggleNumberDropdown(section.id, 'optionalQuestions');
                  }}
                  className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 z-20 pointer-events-auto"
                  tabIndex={-1}
                >
                  <svg 
                    className={`w-3 h-3 sm:w-4 sm:h-4 transition-all duration-300 ease-out ${numberDropdownsOpen[section.id]?.optionalQuestions ? 'rotate-180 text-blue-500' : 'text-gray-400'}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
              
              {numberDropdownsOpen[section.id]?.optionalQuestions && (
                <div className="absolute z-20 w-full bg-white border border-gray-200 rounded-md shadow-xl mt-1 max-h-48 sm:max-h-60 overflow-y-auto dropdown-scroll" onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()}>
                  {Array.from({ length: 31 }, (_, i) => i).map((num, index) => (
                    <button
                      key={num}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                      }}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();

                        handleNumberSelection(section.id, 'optionalQuestions', num.toString());
                      }}
                      className={`w-full px-3 py-2 text-left transition-colors duration-200 text-sm sm:text-base ${
                        (getLocalInputValue(section.id, 'optionalQuestions') || (section.optionalQuestions || 0).toString()) === num.toString()
                          ? 'bg-blue-100 text-blue-700 font-medium' 
                          : selectedNumberIndex[section.id]?.optionalQuestions === index
                            ? 'bg-blue-50 text-blue-700'
                            : 'text-gray-700 hover:bg-blue-50 hover:text-blue-700'
                      }`}
                      tabIndex={numberDropdownsOpen[section.id]?.optionalQuestions ? 0 : -1}
                    >
                      {num === 0 ? 'None (All compulsory)' : `${num} ${num === 1 ? 'optional question' : 'optional questions'}`}
                    </button>
                  ))}
                </div>
              )}
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Select 0-30 optional questions
              </p>
            </div>

            {/* Marks per Question Field */}
            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2">
                Marks per Question
              </label>
              <div className="relative" onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()}>
                <input
                  type="text"
                  value={getLocalInputValue(section.id, 'marksPerQuestion') || section.marksPerQuestion.toString()}
                  readOnly
                  onMouseDown={(e) => { e.stopPropagation(); e.preventDefault(); }}
                  onTouchStart={(e) => { e.stopPropagation(); }}
                  onClick={(e) => {
                    e.stopPropagation();

                    toggleNumberDropdown(section.id, 'marksPerQuestion');
                  }}
                  className="w-full px-3 py-2 pr-10 border border-gray-200 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-blue-300 cursor-pointer text-sm sm:text-base"
                  data-section-id={section.id}
                  data-field="marksPerQuestion"
                />
                <button
                  type="button"
                  onMouseDown={(e) => { e.stopPropagation(); e.preventDefault(); }}
                  onTouchStart={(e) => { e.stopPropagation(); }}
                  onClick={(e) => {
                    e.stopPropagation();

                    toggleNumberDropdown(section.id, 'marksPerQuestion');
                  }}
                  className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 z-20 pointer-events-auto"
                  tabIndex={-1}
                >
                  <svg 
                    className={`w-3 h-3 sm:w-4 sm:h-4 transition-all duration-300 ease-out ${numberDropdownsOpen[section.id]?.marksPerQuestion ? 'rotate-180 text-blue-500' : 'text-gray-400'}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
              
              {numberDropdownsOpen[section.id]?.marksPerQuestion && (
                <div className="absolute z-20 w-full bg-white border border-gray-200 rounded-md shadow-xl mt-1 max-h-48 sm:max-h-60 overflow-y-auto dropdown-scroll" onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()}>
                  {Array.from({ length: 15 }, (_, i) => i + 1).map((num, index) => (
                    <button
                      key={num}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                      }}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();

                        handleNumberSelection(section.id, 'marksPerQuestion', num.toString());
                      }}
                      className={`w-full px-3 py-2 text-left transition-colors duration-200 text-sm sm:text-base ${
                        (getLocalInputValue(section.id, 'marksPerQuestion') || section.marksPerQuestion.toString()) === num.toString()
                          ? 'bg-blue-100 text-blue-700 font-medium' 
                          : selectedNumberIndex[section.id]?.marksPerQuestion === index
                            ? 'bg-blue-50 text-blue-700'
                            : 'text-gray-700 hover:bg-blue-50 hover:text-blue-700'
                      }`}
                      tabIndex={numberDropdownsOpen[section.id]?.marksPerQuestion ? 0 : -1}
                    >
                      {num} {num === 1 ? 'mark' : 'marks'}
                    </button>
                  ))}
                </div>
              )}
              </div>
              <p className="text-xs text-gray-500 mt-1">Select 1-15 marks per question</p>
            </div>

            {/* Comprehension Configuration - shown only for comprehension based questions */}
            {section.name.toLowerCase().includes('comprehension') && (
              <>
                {/* Number of Sub-Questions Field */}
                <div>
                  <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2">
                    Number of Sub-Questions
                  </label>
                  <div className="relative" onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()}>
                    <input
                      type="text"
                      value={getLocalInputValue(section.id, 'subQuestionCount') || (section.subQuestionCount || 5).toString()}
                      readOnly
                      onMouseDown={(e) => { e.stopPropagation(); e.preventDefault(); }}
                      onTouchStart={(e) => { e.stopPropagation(); }}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleNumberDropdown(section.id, 'subQuestionCount');
                      }}
                      className="w-full px-3 py-2 pr-10 border border-gray-200 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-blue-300 cursor-pointer text-sm sm:text-base"
                      data-section-id={section.id}
                      data-field="subQuestionCount"
                    />
                    <button
                      type="button"
                      onMouseDown={(e) => { e.stopPropagation(); e.preventDefault(); }}
                      onTouchStart={(e) => { e.stopPropagation(); }}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleNumberDropdown(section.id, 'subQuestionCount');
                      }}
                      className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 z-20 pointer-events-auto"
                      tabIndex={-1}
                    >
                      <svg 
                        className={`w-3 h-3 sm:w-4 sm:h-4 transition-all duration-300 ease-out ${numberDropdownsOpen[section.id]?.subQuestionCount ? 'rotate-180 text-blue-500' : 'text-gray-400'}`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                  
                  {numberDropdownsOpen[section.id]?.subQuestionCount && (
                    <div className="absolute z-20 w-full bg-white border border-gray-200 rounded-md shadow-xl mt-1 max-h-48 sm:max-h-60 overflow-y-auto dropdown-scroll" onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()}>
                      {Array.from({ length: 10 }, (_, i) => i + 1).map((num, index) => (
                        <button
                          key={num}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                          }}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleNumberSelection(section.id, 'subQuestionCount', num.toString());
                          }}
                          className={`w-full px-3 py-2 text-left transition-colors duration-200 text-sm sm:text-base ${
                            (getLocalInputValue(section.id, 'subQuestionCount') || (section.subQuestionCount || 5).toString()) === num.toString()
                              ? 'bg-blue-100 text-blue-700 font-medium' 
                              : selectedNumberIndex[section.id]?.subQuestionCount === index
                                ? 'bg-blue-50 text-blue-700'
                                : 'text-gray-700 hover:bg-blue-50 hover:text-blue-700'
                          }`}
                          tabIndex={numberDropdownsOpen[section.id]?.subQuestionCount ? 0 : -1}
                        >
                          {num} {num === 1 ? 'sub-question' : 'sub-questions'}
                        </button>
                      ))}
                    </div>
                  )}
                  </div>
                  <p className="text-xs text-gray-500 mt-1">Select 1-10 sub-questions per passage</p>
                </div>

                {/* Type of Sub-Questions Field */}
                <div>
                  <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2">
                    Type of Sub-Questions
                  </label>
                  <div className="relative" onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()}>
                    <input
                      type="text"
                      value={getLocalInputValue(section.id, 'subQuestionType') || (section.subQuestionType === 'mcq' ? 'Multiple Choice Questions' : 'Short Answer Questions')}
                      readOnly
                      onMouseDown={(e) => { e.stopPropagation(); e.preventDefault(); }}
                      onTouchStart={(e) => { e.stopPropagation(); }}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleNumberDropdown(section.id, 'subQuestionType');
                      }}
                      className="w-full px-3 py-2 pr-10 border border-gray-200 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-blue-300 cursor-pointer text-sm sm:text-base"
                      data-section-id={section.id}
                      data-field="subQuestionType"
                    />
                    <button
                      type="button"
                      onMouseDown={(e) => { e.stopPropagation(); e.preventDefault(); }}
                      onTouchStart={(e) => { e.stopPropagation(); }}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleNumberDropdown(section.id, 'subQuestionType');
                      }}
                      className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 z-20 pointer-events-auto"
                      tabIndex={-1}
                    >
                      <svg 
                        className={`w-3 h-3 sm:w-4 sm:h-4 transition-all duration-300 ease-out ${numberDropdownsOpen[section.id]?.subQuestionType ? 'rotate-180 text-blue-500' : 'text-gray-400'}`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                  
                  {numberDropdownsOpen[section.id]?.subQuestionType && (
                    <div className="absolute z-20 w-full bg-white border border-gray-200 rounded-md shadow-xl mt-1 max-h-48 sm:max-h-60 overflow-y-auto dropdown-scroll" onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()}>
                      {[
                        { value: 'short', label: 'Short Answer Questions' },
                        { value: 'mcq', label: 'Multiple Choice Questions' }
                      ].map((option, index) => (
                        <button
                          key={option.value}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                          }}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleNumberSelection(section.id, 'subQuestionType', option.value);
                          }}
                          className={`w-full px-3 py-2 text-left transition-colors duration-200 text-sm sm:text-base ${
                            (section.subQuestionType || 'short') === option.value
                              ? 'bg-blue-100 text-blue-700 font-medium' 
                              : selectedNumberIndex[section.id]?.subQuestionType === index
                                ? 'bg-blue-50 text-blue-700'
                                : 'text-gray-700 hover:bg-blue-50 hover:text-blue-700'
                          }`}
                          tabIndex={numberDropdownsOpen[section.id]?.subQuestionType ? 0 : -1}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  )}
                  </div>
                  <p className="text-xs text-gray-500 mt-1">Select the format for sub-questions</p>
                </div>
              </>
            )}

            {/* Custom Prompt Field (Optional) */}
            <div className="sm:col-span-2 lg:col-span-4">
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2">
                Custom Instructions for this Section <span className="text-gray-400 font-normal">(Optional)</span>
              </label>
              <textarea
                key={`custom-prompt-${section.id}`}
                id={`custom-prompt-${section.id}`}
                value={section.customPrompt || ''}
                onChange={(e) => {

                  const cursorPosition = e.target.selectionStart;
                  const textareaId = e.target.id;
                  
                  updateSectionMultiple(section.id, {
                    customPrompt: e.target.value
                  });
                  
                  // Restore focus after state update
                  requestAnimationFrame(() => {
                    const textarea = document.getElementById(textareaId) as HTMLTextAreaElement;
                    if (textarea) {
                      textarea.focus();
                      textarea.setSelectionRange(cursorPosition, cursorPosition);

                    }
                  });
                }}
                onFocus={(e) => {

                }}
                onBlur={(e) => {

                }}
                onMouseDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
                placeholder="e.g., 'Focus on practical applications', 'only numericals', 'Use real-world scenarios'..."
                rows={3}
                className="w-full px-3 py-2 border border-gray-200 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-sm sm:text-base resize-none"
              />
              <p className="text-xs text-gray-500 mt-1">
                Add specific instructions for question generation in this section (e.g., difficulty level, topic focus, question style)
              </p>
            </div>

            {/* Section Summary - Mobile Optimized */}
            <div className="sm:col-span-2 lg:col-span-4 mt-3 sm:mt-4 p-2 sm:p-3 bg-gray-50 rounded-lg">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs sm:text-sm gap-2 sm:gap-0">
                <div className="text-gray-600">
                  <span className="font-medium">Total marks for this section:</span>
                  <span className="ml-2 text-base sm:text-lg font-bold text-blue-600">
                    {getCurrentValue(section.id, 'questionCount') * getCurrentValue(section.id, 'marksPerQuestion')}
                  </span>
                </div>
                <div className="text-blue-600">
                  {getCurrentValue(section.id, 'questionCount')} compulsory + {getCurrentValue(section.id, 'optionalQuestions')} optional
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="animate-pulse space-y-6 max-w-4xl mx-auto">
          {/* Header Skeleton */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="h-8 w-64 bg-gradient-to-r from-gray-200 to-gray-300 rounded shimmer mb-4"></div>
            <div className="h-4 w-48 bg-gradient-to-r from-gray-200 to-gray-300 rounded shimmer"></div>
          </div>

          {/* Form Fields Skeleton */}
          <div className="bg-white rounded-xl shadow-sm p-8 space-y-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="space-y-2">
                <div className="h-5 w-32 bg-gradient-to-r from-gray-200 to-gray-300 rounded shimmer"></div>
                <div className="h-12 w-full bg-gradient-to-r from-gray-100 to-gray-200 rounded-lg shimmer"></div>
              </div>
            ))}
          </div>

          {/* Buttons Skeleton */}
          <div className="flex justify-between">
            <div className="h-12 w-32 bg-gradient-to-r from-gray-200 to-gray-300 rounded-lg shimmer"></div>
            <div className="h-12 w-32 bg-gradient-to-r from-blue-200 to-blue-300 rounded-lg shimmer"></div>
          </div>

          <style>{`
            @keyframes shimmer {
              0% { background-position: -1000px 0; }
              100% { background-position: 1000px 0; }
            }
            .shimmer {
              animation: shimmer 2s infinite linear;
              background: linear-gradient(to right, #f0f0f0 0%, #f8f8f8 20%, #f0f0f0 40%, #f0f0f0 100%);
              background-size: 1000px 100%;
            }
          `}</style>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar currentPage="dashboard" onNavigate={onNavigate} />
      <div className="p-2 sm:p-4 overflow-x-hidden form-wizard-container" onClick={closeAllNumberDropdowns}>
        <div className="max-w-4xl mx-auto form-wizard-content">
          {/* Header */}
          <div className="mb-8">
            <button
              onClick={onBack}
              className="flex items-center text-gray-600 hover:text-gray-900 mb-4 transition-colors"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </button>

          {/* Progress Bar */}

          <div className="mb-6">
            <div className="flex items-center justify-between mb-8 overflow-x-auto">
              <div className="flex min-w-max whitespace-nowrap">
                {['Basic Information', 'Configure Sections', 'Review & Generate'].map((title, index, arr) => (
                  <div key={title} className="flex items-center">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
                      index + 1 === currentStep
                        ? 'bg-blue-600 text-white'
                        : index + 1 < currentStep
                        ? 'bg-green-500 text-white'
                        : 'bg-gray-200 text-gray-600'
                    }`}>
                      {index + 1}
                    </div>
                    <span className={`ml-2 text-sm font-medium ${
                      index + 1 === currentStep
                        ? 'text-blue-600'
                        : index + 1 < currentStep
                        ? 'text-green-600'
                        : 'text-gray-500'
                    }`}>
                      {title}
                    </span>
                    {index < arr.length - 1 && (
                      <div className={`w-16 h-1 mx-4 rounded ${
                        index + 1 < currentStep ? 'bg-green-500' : 'bg-gray-200'
                      }`} />
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Step Content */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 sm:p-6 lg:p-8">
          {currentStep === 1 && (
            <div className="space-y-6">
              <div className="text-center mb-8">
                <BookOpen className="w-12 h-12 text-blue-600 mx-auto mb-4" />
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Basic Information</h2>
                <p className="text-gray-600">Tell us about your question paper</p>
                {(boards.length === 0 || institutions.length === 0) && (
                  <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg max-w-2xl mx-auto">
                    <p className="text-sm text-blue-800">
                      <strong>Setup Required:</strong> No boards or institutions found. Please add them in the 
                      <span className="font-medium"> Management section</span> before creating question papers.
                    </p>
                  </div>
                )}
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <DropdownField
                    label="Institution/School Name"
                    value={institutionName}
                    onChange={setInstitutionName}
                    options={institutions}
                    placeholder={institutions.length > 0 ? "Select an institution or enter custom name" : "No institutions available. Please add institutions in the management section."}
                    className="editable-dropdown"
                    editable={true}
                  />
                </div>
                <div className="md:col-span-2">
                  <DropdownField
                    label="Paper Title"
                    value={paperTitle}
                    onChange={setPaperTitle}
                    options={paperTitles}
                    placeholder={paperTitles.length > 0 ? "Select a paper title or enter custom name" : "No paper titles available. Please add paper titles in the management section."}
                    className="editable-dropdown"
                    editable={true}
                  />
                </div>
                <div className="md:col-span-2">
                  <DropdownField
                    label="Board"
                    value={board}
                    onChange={setBoard}
                    options={boards}
                    placeholder={boards.length > 0 ? "Select a board" : "No boards available. Please add boards in the management section."}
                    className="editable-dropdown"
                    editable={true}
                  />
                </div>

                <div>
                  <DropdownField
                    label="Class/Grade"
                    value={className}
                    onChange={setClassName}
                    options={classes}
                    placeholder={
                      loadingClasses 
                        ? "Loading classes..." 
                        : classes.length > 0 
                          ? "Select a class" 
                          : "No classes available for this board. Please add classes in the management section."
                    }
                    className="editable-dropdown"
                    editable={!loadingClasses}
                    disabled={loadingClasses}
                  />
                  {loadingClasses && (
                    <div className="flex items-center mt-2 text-sm text-blue-600">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
                      Loading classes...
                    </div>
                  )}
                </div>

                <div>
                  <DropdownField
                    label="Subject Name"
                    value={subject}
                    onChange={setSubject}
                    options={subjects}
                    placeholder={
                      loadingSubjects 
                        ? "Loading subjects..." 
                        : subjects.length > 0 
                          ? "Select a subject" 
                          : "No subjects available for this class. Please add subjects in the management section."
                    }
                    className="editable-dropdown"
                    editable={!loadingSubjects}
                    disabled={loadingSubjects}
                  />
                  {loadingSubjects && (
                    <div className="flex items-center mt-2 text-sm text-blue-600">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
                      Loading subjects...
                    </div>
                  )}
                </div>

                <div>
                  <TopicsInput
                   value={topics}
                   onChange={(newValue) => {

                     setTopics(newValue);

                   }}
                   placeholder={
                     loadingTopics 
                       ? "Loading topics..." 
                       : topicsList.length > 0 
                         ? "Select topics or enter custom topics" 
                         : "No topics available for this subject. Please add topics in the management section."
                   }
                   dynamicOptions={topicsList}
                   disabled={loadingTopics}
                  />
                  {loadingTopics && (
                    <div className="flex items-center mt-2 text-sm text-blue-600">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
                      Loading topics...
                    </div>
                  )}
                  {!topics.trim() && (
                    <div className="mt-1 text-sm text-red-600">
                      Please select or add at least one topic/chapter
                    </div>
                  )}
                </div>
              </div>

              <div>
                <DropdownField
                  label="Time Duration"
                  value={totalTime}
                  onChange={setTotalTime}
                  options={commonOptions.timeOptions}
                  placeholder="e.g., 3 Hours, 2.5 Hours"
                  className="time-duration-dropdown"
                />
              </div>

            </div>
          )}

          {currentStep === 2 && (
            <div className="space-y-6">
              {/* Header Section - Mobile Optimized */}
              <div className="text-center mb-6 sm:mb-8">
                <div className="inline-flex items-center justify-center w-12 h-12 sm:w-16 sm:h-16 bg-blue-100 rounded-full mb-3 sm:mb-4">
                  <Users className="w-6 h-6 sm:w-8 sm:h-8 text-blue-600" />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">Configure Sections</h2>
                <p className="text-sm sm:text-base text-gray-600 max-w-md mx-auto px-4 sm:px-0">
                  Set up the structure of your question paper by adding different types of questions
                </p>
              </div>

              {/* Sections Container */}
              <div className="space-y-4">
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={handleDragEnd}
                >
                  <SortableContext
                    items={sections.map(section => section.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    <div className="space-y-4">
                      {sections.map((section, index) => (
                        <SortableSection key={section.id} section={section} index={index} />
                      ))}
                    </div>
                  </SortableContext>
                </DndContext>

                {/* Add Section Button - Mobile Optimized */}
                <button
                  onMouseDown={(e) => {
                    e.preventDefault();
                    addSection();
                  }}
                  className="w-full border-2 border-dashed border-gray-300 rounded-xl p-4 sm:p-6 text-gray-600 hover:border-blue-400 hover:text-blue-600 hover:bg-blue-50 transition-all duration-200 flex items-center justify-center group"
                  tabIndex={0}
                >
                  <div className="flex items-center">
                    <div className="w-6 h-6 sm:w-8 sm:h-8 bg-gray-100 group-hover:bg-blue-100 rounded-full flex items-center justify-center mr-2 sm:mr-3 transition-colors">
                      <Plus className="w-3 h-3 sm:w-4 sm:h-4" />
                    </div>
                    <span className="font-medium text-sm sm:text-base">Add Another Section</span>
                  </div>
                </button>
              </div>

              {/* Summary Section - Mobile Optimized */}
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-4 sm:p-6">
                <div className="text-center mb-4">
                  <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-1">Paper Summary</h3>
                  <p className="text-xs sm:text-sm text-gray-600">Overview of your question paper structure</p>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                  <div className="text-center">
                    <div className="text-2xl sm:text-3xl font-bold text-blue-600 mb-1">{sections.length}</div>
                    <div className="text-xs sm:text-sm text-gray-700">Sections</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl sm:text-3xl font-bold text-blue-600 mb-1">{getCurrentTotalQuestions}</div>
                    <div className="text-xs sm:text-sm text-gray-700">Total Questions</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl sm:text-3xl font-bold text-blue-600 mb-1">{getCurrentTotalMarks}</div>
                    <div className="text-xs sm:text-sm text-gray-700">Total Marks</div>
                  </div>
                </div>

                {/* Section Breakdown - Mobile Optimized */}
                {sections.length > 0 && (
                  <div className="mt-4 sm:mt-6 pt-3 sm:pt-4 border-t border-blue-200">
                    <h4 className="text-xs sm:text-sm font-medium text-gray-900 mb-3">Section Breakdown</h4>
                    <div className="space-y-2">
                      {sections.map((section, index) => {
                        const currentQuestionCount = getCurrentValue(section.id, 'questionCount');
                        const currentMarksPerQuestion = getCurrentValue(section.id, 'marksPerQuestion');
                        const currentTotalMarks = currentQuestionCount * currentMarksPerQuestion;
                        return (
                          <div key={section.id} className="flex flex-col sm:flex-row sm:justify-between sm:items-center py-2 px-3 bg-white rounded-lg border border-blue-100 gap-2 sm:gap-0">
                            <div className="flex items-center">
                              <div className="w-5 h-5 sm:w-6 sm:h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-bold mr-2 sm:mr-3 flex-shrink-0">
                                {index + 1}
                              </div>
                              <span className="font-medium text-gray-900 text-sm sm:text-base truncate">{section.name}</span>
                            </div>
                            <div className="text-xs sm:text-sm text-gray-600 ml-7 sm:ml-0">
                              {currentQuestionCount} questions × {currentMarksPerQuestion} marks = {currentTotalMarks} marks
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {currentStep === 3 && (
            <div className="space-y-12">
              {/* Enhanced Header */}
              <div className="text-center mb-12">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                  <CheckCircle className="w-8 h-8 text-green-600" />
                </div>
                <h2 className="text-3xl font-bold text-gray-900 mb-4">Review & Generate</h2>
                <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                  Review your question paper configuration and generate your customized exam paper
                </p>
              </div>

              {/* Paper Overview Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
                {/* Total Questions Card */}
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-6 rounded-xl border border-blue-200">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center">
                      <BookOpen className="w-6 h-6 text-white" />
                    </div>
                    <span className="text-2xl font-bold text-blue-600">{getCurrentTotalQuestions}</span>
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-1">Total Questions</h3>
                  <p className="text-sm text-gray-600">Questions across all sections</p>
                </div>

                {/* Total Marks Card */}
                <div className="bg-gradient-to-br from-green-50 to-green-100 p-6 rounded-xl border border-green-200">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center">
                      <CheckCircle className="w-6 h-6 text-white" />
                    </div>
                    <span className="text-2xl font-bold text-green-600">{getCurrentTotalMarks}</span>
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-1">Total Marks</h3>
                  <p className="text-sm text-gray-600">Maximum achievable score</p>
                </div>

                {/* Duration Card */}
                <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-6 rounded-xl border border-purple-200">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-12 h-12 bg-purple-500 rounded-lg flex items-center justify-center">
                      <Clock className="w-6 h-6 text-white" />
                    </div>
                    <span className="text-2xl font-bold text-purple-600">{totalTime}</span>
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-1">Duration</h3>
                  <p className="text-sm text-gray-600">Exam time allocation</p>
                </div>
              </div>

              {/* Paper Details Section */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 mb-12">
                <div className="flex items-center mb-8">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mr-4">
                    <BookOpen className="w-5 h-5 text-blue-600" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900">Paper Details</h3>
                </div>
                
                {/* Redesigned with better layout */}
                <div className="space-y-6">
                  {/* Row 1: Paper Title and Institution */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="flex items-center mb-3">
                        <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center mr-3">
                          <span className="text-sm font-semibold text-blue-600">📝</span>
                        </div>
                        <span className="text-gray-600 font-medium text-sm uppercase tracking-wide">Paper Title</span>
                      </div>
                      <p className="font-semibold text-gray-900 text-lg leading-tight">{paperTitle}</p>
                    </div>
                    
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="flex items-center mb-3">
                        <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center mr-3">
                          <span className="text-sm font-semibold text-green-600">🏢</span>
                        </div>
                        <span className="text-gray-600 font-medium text-sm uppercase tracking-wide">Institution</span>
                      </div>
                      <p className="font-semibold text-gray-900 text-lg leading-tight">{institutionName}</p>
                    </div>
                  </div>

                  {/* Row 2: Subject and Board */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="flex items-center mb-3">
                        <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center mr-3">
                          <span className="text-sm font-semibold text-purple-600">📚</span>
                        </div>
                        <span className="text-gray-600 font-medium text-sm uppercase tracking-wide">Subject</span>
                      </div>
                      <p className="font-semibold text-gray-900 text-lg leading-tight">{subject}</p>
                    </div>
                    
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="flex items-center mb-3">
                        <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center mr-3">
                          <span className="text-sm font-semibold text-orange-600">📋</span>
                        </div>
                        <span className="text-gray-600 font-medium text-sm uppercase tracking-wide">Board</span>
                      </div>
                      <p className="font-semibold text-gray-900 text-lg leading-tight">{board}</p>
                    </div>
                  </div>

                  {/* Row 3: Class and Topics */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="flex items-center mb-3">
                        <div className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center mr-3">
                          <span className="text-sm font-semibold text-indigo-600">🎓</span>
                        </div>
                        <span className="text-gray-600 font-medium text-sm uppercase tracking-wide">Class</span>
                      </div>
                      <p className="font-semibold text-gray-900 text-lg leading-tight">{className}</p>
                    </div>
                    
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="flex items-center mb-3">
                        <div className="w-8 h-8 bg-yellow-100 rounded-lg flex items-center justify-center mr-3">
                          <span className="text-sm font-semibold text-yellow-600">🏷️</span>
                        </div>
                        <span className="text-gray-600 font-medium text-sm uppercase tracking-wide">Topics</span>
                      </div>
                      <p className="font-semibold text-gray-900 text-lg leading-tight">{topics || 'General Topics'}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Section Breakdown */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 mb-12">
                <div className="flex items-center mb-8">
                  <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center mr-4">
                    <CheckCircle className="w-5 h-5 text-green-600" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900">Section Breakdown</h3>
                </div>
                
                <div className="space-y-6">
                  {sections.map((section, index) => (
                    <div key={section.id} className="bg-gradient-to-r from-gray-50 to-gray-100 rounded-lg p-6 border border-gray-200">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center">
                          <div className="w-10 h-10 bg-blue-500 text-white rounded-lg flex items-center justify-center mr-6 font-bold text-sm">
                            {index + 1}
                          </div>
                          <div>
                            <h4 className="font-semibold text-gray-900 text-lg">{section.name}</h4>
                            <p className="text-sm text-gray-600 mt-1">
                              {section.questionCount} questions • {section.marksPerQuestion} mark{section.marksPerQuestion > 1 ? 's' : ''} each
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-xl font-bold text-gray-900">{section.totalMarks} marks</div>
                          <div className="text-sm text-gray-600">
                            {(section.optionalQuestions || 0) > 0 && (
                              <span className="text-blue-600">+{section.optionalQuestions} optional</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Summary Stats */}
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-8 border border-blue-200">
                <div className="text-center">
                  <h3 className="text-xl font-semibold text-gray-900 mb-6">Paper Summary</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-blue-600">{sections.length}</div>
                      <div className="text-sm text-gray-600">Sections</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-blue-600">{getCurrentTotalQuestions}</div>
                      <div className="text-sm text-gray-600">Questions</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-blue-600">{getCurrentTotalMarks}</div>
                      <div className="text-sm text-gray-600">Total Marks</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-blue-600">{totalTime}</div>
                      <div className="text-sm text-gray-600">Duration</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Navigation - Mobile Optimized */}
          <div className="flex flex-col sm:flex-row justify-between gap-3 sm:gap-0 mt-6 sm:mt-8 pt-4 sm:pt-6 border-t border-gray-200">
            <button
              onClick={() => setCurrentStep(Math.max(1, currentStep - 1))}
              disabled={currentStep === 1}
              className="flex items-center justify-center px-4 sm:px-6 py-2 sm:py-3 text-gray-600 hover:text-gray-900 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm sm:text-base"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Previous
            </button>

            {currentStep < totalSteps ? (
              <button
                onMouseDown={(e) => {
                  e.preventDefault(); // Prevent default to handle click manually
const canProceedResult = canProceed();
                  if (!canProceedResult) {

                    return;
                  }
                  

                  
                  // Blur any focused input
                  const activeElement = document.activeElement as HTMLElement;
                  if (activeElement && activeElement.tagName === 'INPUT') {

                    activeElement.blur();
                  }
                  
                  // Use setTimeout to ensure blur completes and state updates
                  setTimeout(() => {

                    commitAllLocalValues();
                    setCurrentStep(currentStep + 1);

                  }, 50);
                }}
                disabled={!canProceed()}
                className="flex items-center justify-center px-4 sm:px-6 py-2 sm:py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm sm:text-base"
              >
                Next
                <ArrowRight className="w-4 h-4 ml-2" />
              </button>
            ) : (
              <button
                onClick={handleComplete}
                disabled={!canProceed()}
                className="flex items-center justify-center px-4 sm:px-6 py-2 sm:py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm sm:text-base"
              >
                Generate Paper
                <CheckCircle className="w-4 h-4 ml-2" />
              </button>
            )}
          </div>
        </div>
        
        {/* Footer - Mobile Optimized */}
        <div className="mt-6 sm:mt-8 pt-4 sm:pt-6 border-t border-gray-200">
          <div className="flex items-center justify-center space-x-2 text-xs sm:text-sm text-gray-500">
            <span>Developed by</span>
            <a 
              href="https://theankushjain.blogspot.com/" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-blue-600 hover:text-blue-700 font-medium transition-colors"
            >
              Ankush Jain
            </a>
          </div>
        </div>

      </div>
    </div>
    {/* No Active Keys Modal */}
    {showKeyIssueModal && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        <div className="w-full max-w-xl bg-white rounded-2xl shadow-xl p-6">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0 w-10 h-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center font-bold">!</div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-gray-900">High traffic detected — no active API keys</h3>
              <p className="mt-2 text-sm text-gray-600">
                We can't open the form right now because all shared API keys are rate-limited or out of credit.
              </p>
              <p className="mt-2 text-sm text-gray-700">
                You can try again after 24 hours or add your own API key following the steps given below.
              </p>
              <div className="mt-4 p-3 bg-gray-50 rounded-lg text-sm text-gray-700">
                <p className="font-medium">Continue instantly by using your own OpenRouter API key:</p>
                <ol className="list-decimal pl-5 mt-2 space-y-1">
                  <li>Go to <a className="text-blue-600 hover:underline" href="https://openrouter.ai" target="_blank" rel="noreferrer">openrouter.ai</a> and sign in.</li>
                  <li>Open <span className="font-medium">Dashboard → API Keys</span>.</li>
                  <li>Create a new key and copy it (it starts with <code className="bg-gray-100 px-1 rounded">sk-or-v1-</code>).</li>
                  <li>Paste the key below and click "Add API Key".</li>
                </ol>
                <div className="mt-3 flex items-center gap-2">
                  <input
                    type="text"
                    value={userApiKey}
                    onChange={(e) => setUserApiKey(e.target.value)}
                    placeholder="Paste your OpenRouter API key (sk-or-v1-...)"
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  />
                  <button
                    onClick={handleAddUserKey}
                    disabled={savingUserKey}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 text-sm"
                  >
                    {savingUserKey ? 'Adding…' : 'Add API Key'}
                  </button>
                </div>
                {saveKeyError && <p className="mt-2 text-sm text-red-600">{saveKeyError}</p>}
                {saveKeySuccess && <p className="mt-2 text-sm text-green-700">{saveKeySuccess}</p>}
              </div>
            </div>
          </div>
          <div className="mt-6 flex items-center justify-end gap-2">
            <button
              onClick={() => setShowKeyIssueModal(false)}
              className="px-4 py-2 text-gray-700 hover:text-gray-900 text-sm"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    )}
    </div>
  );
};

export default FormWizard;

