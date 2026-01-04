import React, { useState, useEffect } from 'react';
import { collection, getDocs, addDoc, deleteDoc, doc, updateDoc, writeBatch, query, where } from 'firebase/firestore';
import { db } from '../config/firebase';
import { 
  Plus, Edit, Trash2, Save, X, ChevronDown, ChevronRight, 
  Building, GraduationCap, BookOpen, FileText, 
  School, Users, Book, FolderOpen, AlertTriangle, CheckCircle
} from 'lucide-react';

interface Board {
  id: string;
  name: string;
  createdAt: Date;
  order?: number;
}

interface Class {
  id: string;
  name: string;
  boardName: string;
  createdAt: Date;
  order?: number;
}

interface Subject {
  id: string;
  name: string;
  className: string;
  boardName: string;
  createdAt: Date;
  order?: number;
}

interface Chapter {
  id: string;
  name: string;
  subjectName: string;
  className: string;
  boardName: string;
  createdAt: Date;
  order?: number;
}

interface BoardWithHierarchy extends Board {
  classes: ClassWithHierarchy[];
  isExpanded: boolean;
}

interface ClassWithHierarchy extends Class {
  subjects: SubjectWithHierarchy[];
  isExpanded: boolean;
}

interface SubjectWithHierarchy extends Subject {
  chapters: Chapter[];
  isExpanded: boolean;
}

const CompleteHierarchyManager: React.FC = () => {
  const [hierarchy, setHierarchy] = useState<BoardWithHierarchy[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPath, setSelectedPath] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedPaths, setExpandedPaths] = useState<Set<string>>(new Set());
  
  // Form states
  const [newItemName, setNewItemName] = useState('');
  const [editingItem, setEditingItem] = useState<{type: string, id: string, name: string} | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [addingType, setAddingType] = useState<'board' | 'class' | 'subject' | 'chapter'>('board');
  const [parentPath, setParentPath] = useState<string[]>([]);

  useEffect(() => {
    fetchCompleteHierarchy();
  }, []);

  const fetchCompleteHierarchy = async () => {
    try {
      setLoading(true);
      
      // Fetch all data
      const [boardsSnapshot, classesSnapshot, subjectsSnapshot, chaptersSnapshot] = await Promise.all([
        getDocs(collection(db, 'boards')),
        getDocs(collection(db, 'classes')),
        getDocs(collection(db, 'subjects')),
        getDocs(collection(db, 'topics'))
      ]);

      const boards = boardsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        order: doc.data().order || 0
      })) as Board[];

      const classes = classesSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        order: doc.data().order || 0
      })) as Class[];

      const subjects = subjectsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        order: doc.data().order || 0
      })) as Subject[];

      const chapters = chaptersSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        order: doc.data().order || 0
      })) as Chapter[];

      // Build hierarchy
      const hierarchyData: BoardWithHierarchy[] = boards.map(board => {
        const boardClasses = classes.filter(cls => cls.boardName === board.name);
        const classesWithSubjects: ClassWithHierarchy[] = boardClasses.map(cls => {
          const classSubjects = subjects.filter(subj => 
            subj.className === cls.name && subj.boardName === board.name
          );
          const subjectsWithChapters: SubjectWithHierarchy[] = classSubjects.map(subj => ({
            ...subj,
            chapters: chapters.filter(ch => 
              ch.subjectName === subj.name && 
              ch.className === subj.className && 
              ch.boardName === subj.boardName
            ).sort((a, b) => (a.order || 0) - (b.order || 0)),
            isExpanded: false
          })).sort((a, b) => (a.order || 0) - (b.order || 0));
          
          return {
            ...cls,
            subjects: subjectsWithChapters,
            isExpanded: false
          };
        }).sort((a, b) => (a.order || 0) - (b.order || 0));

        return {
          ...board,
          classes: classesWithSubjects,
          isExpanded: false
        };
      }).sort((a, b) => (a.order || 0) - (b.order || 0));

      hierarchyData.forEach((board, index) => {
board.classes.forEach((cls, clsIndex) => {
cls.subjects.forEach((subject, subjIndex) => {
});
        });
      });
      setHierarchy(hierarchyData);
    } catch (error) {

    } finally {
      setLoading(false);
    }
  };

  const toggleExpansion = (path: string[]) => {

    setHierarchy(prev => {
      // Deep copy the hierarchy to ensure React detects changes
      const newHierarchy = prev.map(board => ({
        ...board,
        classes: board.classes.map(cls => ({
          ...cls,
          subjects: cls.subjects.map(subject => ({
            ...subject,
            chapters: [...subject.chapters]
          }))
        }))
      }));
      
      if (path.length === 1) {
        // Toggle board
        const boardIndex = parseInt(path[0]);

        newHierarchy[boardIndex].isExpanded = !newHierarchy[boardIndex].isExpanded;

      } else if (path.length === 2) {
        // Toggle class
        const boardIndex = parseInt(path[0]);
        const classIndex = parseInt(path[1]);

        newHierarchy[boardIndex].classes[classIndex].isExpanded = !newHierarchy[boardIndex].classes[classIndex].isExpanded;
      } else if (path.length === 3) {
        // Toggle subject
        const boardIndex = parseInt(path[0]);
        const classIndex = parseInt(path[1]);
        const subjectIndex = parseInt(path[2]);

        newHierarchy[boardIndex].classes[classIndex].subjects[subjectIndex].isExpanded = !newHierarchy[boardIndex].classes[classIndex].subjects[subjectIndex].isExpanded;
      }
      
      return newHierarchy;
    });
  };

  const handleAddItem = async () => {
    if (!newItemName.trim()) return;

    try {
      let collectionName = '';
      let data: any = {
        name: newItemName.trim(),
        createdAt: new Date()
      };

      switch (addingType) {
        case 'board':
          collectionName = 'boards';
          break;
        case 'class':
          collectionName = 'classes';
          data.boardName = parentPath[0];
          break;
        case 'subject':
          collectionName = 'subjects';
          data.className = parentPath[1];
          data.boardName = parentPath[0];
          break;
        case 'chapter':
          collectionName = 'topics';
          data.subjectName = parentPath[2];
          data.className = parentPath[1];
          data.boardName = parentPath[0];
          break;
      }

      await addDoc(collection(db, collectionName), data);
      setNewItemName('');
      setIsAdding(false);
      setParentPath([]);
      fetchCompleteHierarchy();
    } catch (error) {

    }
  };

  const handleEditItem = async () => {
    if (!editingItem || !editingItem.name.trim()) return;

    try {
      let collectionName = '';
      switch (editingItem.type) {
        case 'board': collectionName = 'boards'; break;
        case 'class': collectionName = 'classes'; break;
        case 'subject': collectionName = 'subjects'; break;
        case 'chapter': collectionName = 'topics'; break;
      }

      await updateDoc(doc(db, collectionName, editingItem.id), {
        name: editingItem.name.trim()
      });
      
      setEditingItem(null);
      fetchCompleteHierarchy();
    } catch (error) {

    }
  };

  const handleDeleteItem = async (type: string, id: string, name: string, path: string[]) => {
    // First, let's check what will be deleted
    let itemsToDelete = [];
    
    try {
      if (type === 'subject') {
        // Check how many topics will be deleted
        const topicsQuery = query(
          collection(db, 'topics'),
          where('boardName', '==', path[0]),
          where('className', '==', path[1]),
          where('subjectName', '==', path[2])
        );
        const topicsSnapshot = await getDocs(topicsQuery);
        itemsToDelete = topicsSnapshot.docs.map(doc => ({
          id: doc.id,
          name: doc.data().name,
          type: 'topic'
        }));
      }
    } catch (error) {

    }

    const confirmMessage = `Are you sure you want to delete "${name}"? This will also delete ${itemsToDelete.length} associated topics/chapters: ${itemsToDelete.map(item => item.name).join(', ')}`;
    if (!confirm(confirmMessage)) return;

    try {
      let collectionName = '';
      let relatedCollections: string[] = [];

      switch (type) {
        case 'board':
          collectionName = 'boards';
          relatedCollections = ['classes', 'subjects', 'topics'];
          break;
        case 'class':
          collectionName = 'classes';
          relatedCollections = ['subjects', 'topics'];
          break;
        case 'subject':
          collectionName = 'subjects';
          relatedCollections = ['topics'];
          break;
        case 'chapter':
          collectionName = 'topics';
          break;
      }

      const batch = writeBatch(db);
      
      // Delete main item
      batch.delete(doc(db, collectionName, id));
      
      // Delete related items
      for (const relatedCollection of relatedCollections) {
        let relatedQuery;
        
        if (type === 'board') {
          // For board deletion, delete all items under this board
          relatedQuery = query(collection(db, relatedCollection), where('boardName', '==', path[0]));
        } else if (type === 'class') {
          // For class deletion, delete all items under this board and class
          relatedQuery = query(
            collection(db, relatedCollection), 
            where('boardName', '==', path[0]),
            where('className', '==', path[1])
          );
        } else if (type === 'subject') {
          // For subject deletion, delete all items under this board, class, and subject
          relatedQuery = query(
            collection(db, relatedCollection), 
            where('boardName', '==', path[0]),
            where('className', '==', path[1]),
            where('subjectName', '==', path[2])
          );
        }
        
        if (relatedQuery) {
const relatedSnapshot = await getDocs(relatedQuery);

          
          if (relatedSnapshot.docs.length > 0) {

            relatedSnapshot.docs.forEach((doc, index) => {
              const data = doc.data();
batch.delete(doc.ref);
            });
            
            // Safety check: if we're deleting too many items, something might be wrong
            if (relatedSnapshot.docs.length > 50) {

            }
          } else {

          }
        }
      }
      
      await batch.commit();
      fetchCompleteHierarchy();
    } catch (error) {

    }
  };

  const startAdding = (type: 'board' | 'class' | 'subject' | 'chapter', path: string[] = []) => {
    setAddingType(type);
    setParentPath(path);
    setIsAdding(true);
    setNewItemName('');
  };

  const startEditing = (type: string, id: string, name: string) => {
    setEditingItem({ type, id, name });
  };

  const getItemIcon = (type: string) => {
    switch (type) {
      case 'board': return <Building className="w-4 h-4" />;
      case 'class': return <GraduationCap className="w-4 h-4" />;
      case 'subject': return <BookOpen className="w-4 h-4" />;
      case 'chapter': return <FileText className="w-4 h-4" />;
      default: return <FolderOpen className="w-4 h-4" />;
    }
  };

  const getItemColor = (type: string) => {
    switch (type) {
      case 'board': return 'text-blue-600';
      case 'class': return 'text-green-600';
      case 'subject': return 'text-purple-600';
      case 'chapter': return 'text-orange-600';
      default: return 'text-gray-600';
    }
  };

  const getStatsForItem = (item: any, type: string) => {
    switch (type) {
      case 'board':
        const totalClasses = item.classes.length;
        const totalSubjects = item.classes.reduce((sum: number, cls: any) => sum + cls.subjects.length, 0);
        const totalChapters = item.classes.reduce((sum: number, cls: any) => 
          sum + cls.subjects.reduce((subSum: number, subj: any) => subSum + subj.chapters.length, 0), 0);
        return `${totalClasses} classes, ${totalSubjects} subjects, ${totalChapters} chapters`;
      case 'class':
        const classSubjects = item.subjects.length;
        const classChapters = item.subjects.reduce((sum: number, subj: any) => sum + subj.chapters.length, 0);
        return `${classSubjects} subjects, ${classChapters} chapters`;
      case 'subject':
        return `${item.chapters.length} chapters`;
      default:
        return '';
    }
  };

  const matchesSearch = (item: any, searchTerm: string): boolean => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return item.name.toLowerCase().includes(term);
  };

  const getFilteredHierarchy = () => {
    if (!searchTerm) return hierarchy;
    
    return hierarchy.filter(board => {
      const boardMatches = matchesSearch(board, searchTerm);
      const filteredClasses = board.classes.filter((cls: any) => {
        const classMatches = matchesSearch(cls, searchTerm);
        const filteredSubjects = cls.subjects.filter((subject: any) => {
          const subjectMatches = matchesSearch(subject, searchTerm);
          const filteredChapters = subject.chapters.filter((chapter: any) => matchesSearch(chapter, searchTerm));
          return subjectMatches || filteredChapters.length > 0;
        });
        return classMatches || filteredSubjects.length > 0;
      });
      
      return boardMatches || filteredClasses.length > 0;
    });
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="space-y-3">
            <div className="h-4 bg-gray-200 rounded"></div>
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Complete Educational Hierarchy</h3>
          <p className="text-sm text-gray-600 mt-1">
            Manage the complete Board → Class → Subject → Chapters structure
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={() => {
              setHierarchy(prev => {
                return prev.map(board => ({
                  ...board,
                  isExpanded: true,
                  classes: board.classes.map(cls => ({
                    ...cls,
                    isExpanded: true,
                    subjects: cls.subjects.map(subject => ({
                      ...subject,
                      isExpanded: true,
                      chapters: [...subject.chapters]
                    }))
                  }))
                }));
              });
            }}
            className="bg-green-600 text-white px-3 py-2 rounded-lg font-medium hover:bg-green-700 transition-colors flex items-center text-sm"
          >
            <ChevronDown className="w-4 h-4 mr-1" />
            Expand All
          </button>
          <button
            onClick={() => {
              setHierarchy(prev => {
                return prev.map(board => ({
                  ...board,
                  isExpanded: false,
                  classes: board.classes.map(cls => ({
                    ...cls,
                    isExpanded: false,
                    subjects: cls.subjects.map(subject => ({
                      ...subject,
                      isExpanded: false,
                      chapters: [...subject.chapters]
                    }))
                  }))
                }));
              });
            }}
            className="bg-gray-600 text-white px-3 py-2 rounded-lg font-medium hover:bg-gray-700 transition-colors flex items-center text-sm"
          >
            <ChevronRight className="w-4 h-4 mr-1" />
            Collapse All
          </button>
          <button
            onClick={() => fetchCompleteHierarchy()}
            className="bg-yellow-600 text-white px-3 py-2 rounded-lg font-medium hover:bg-yellow-700 transition-colors flex items-center text-sm"
          >
            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh Data
          </button>
          <button
            onClick={async () => {

              try {
                const topicsSnapshot = await getDocs(collection(db, 'topics'));

                topicsSnapshot.docs.forEach((doc, index) => {
                  const data = doc.data();
});
              } catch (error) {

              }
            }}
            className="bg-purple-600 text-white px-3 py-2 rounded-lg font-medium hover:bg-purple-700 transition-colors flex items-center text-sm"
          >
            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Test Query
          </button>
          <button
            onClick={() => startAdding('board')}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700 transition-colors flex items-center"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Board
          </button>
        </div>
      </div>

      {/* Debug Info */}
      {process.env.NODE_ENV === 'development' && (
        <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
          <p className="text-sm text-yellow-800">
            <strong>Debug Info:</strong> {hierarchy.length} boards loaded
            {hierarchy.length > 0 && (
              <span> | First board: {hierarchy[0].name} (expanded: {hierarchy[0].isExpanded ? 'yes' : 'no'})</span>
            )}
          </p>
          {hierarchy.length > 0 && hierarchy[0].classes.length > 0 && (
            <p className="text-sm text-yellow-800">
              First class: {hierarchy[0].classes[0].name} (expanded: {hierarchy[0].classes[0].isExpanded ? 'yes' : 'no'})
            </p>
          )}
        </div>
      )}

      {/* Search Bar */}
      <div className="mb-6">
        <div className="relative">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search boards, classes, subjects, or chapters..."
            className="w-full px-4 py-3 pl-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute inset-y-0 right-0 pr-3 flex items-center"
            >
              <X className="h-5 w-5 text-gray-400 hover:text-gray-600" />
            </button>
          )}
        </div>
      </div>

      {/* Add/Edit Form */}
      {(isAdding || editingItem) && (
        <div className="mb-6 p-4 bg-gray-50 rounded-lg">
          <div className="flex items-center space-x-3">
            <input
              type="text"
              value={isAdding ? newItemName : editingItem?.name || ''}
              onChange={(e) => isAdding ? setNewItemName(e.target.value) : setEditingItem({...editingItem!, name: e.target.value})}
              placeholder={`Enter ${addingType} name`}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              onKeyDown={(e) => {
                if (e.key === 'Enter') isAdding ? handleAddItem() : handleEditItem();
                if (e.key === 'Escape') {
                  setIsAdding(false);
                  setEditingItem(null);
                }
              }}
              autoFocus
            />
            <button
              onClick={isAdding ? handleAddItem : handleEditItem}
              className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition-colors flex items-center"
            >
              <Save className="w-4 h-4 mr-1" />
              {isAdding ? 'Add' : 'Save'}
            </button>
            <button
              onClick={() => {
                setIsAdding(false);
                setEditingItem(null);
              }}
              className="bg-gray-500 text-white px-4 py-2 rounded-md hover:bg-gray-600 transition-colors flex items-center"
            >
              <X className="w-4 h-4 mr-1" />
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Hierarchy Tree */}
      <div className="space-y-2">
        {getFilteredHierarchy().length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Building className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <p>No boards added yet</p>
            <p className="text-sm">Click "Add Board" to get started</p>
          </div>
        ) : (
          getFilteredHierarchy().map((board, boardIndex) => (
            <div key={board.id} className="border border-gray-200 rounded-lg">
              {/* Board Level */}
              <div className="flex items-center justify-between p-4 bg-blue-50 border-b border-blue-200">
                <div className="flex items-center space-x-3">
                  <button
                    onClick={() => {

                      toggleExpansion([boardIndex.toString()]);
                    }}
                    className="text-blue-600 hover:text-blue-800 transition-colors"
                  >
                    {board.isExpanded ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                  </button>
                  <Building className="w-5 h-5 text-blue-600" />
                  <div>
                    <span className="font-medium text-blue-900">{board.name}</span>
                    <span className="text-sm text-blue-700 ml-2">({getStatsForItem(board, 'board')})</span>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => startAdding('class', [board.name])}
                    className="text-blue-600 hover:text-blue-800 text-sm"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => startEditing('board', board.id, board.name)}
                    className="text-blue-600 hover:text-blue-800"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteItem('board', board.id, board.name, [board.name])}
                    className="text-red-600 hover:text-red-800"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Classes */}
              {board.isExpanded && (
                <div className="p-4 space-y-2">
                  {board.classes.length === 0 ? (
                    <div className="text-center py-4 text-gray-500">
                      <GraduationCap className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                      <p className="text-sm italic">No classes added yet</p>
                    </div>
                  ) : (
                    board.classes.map((cls, classIndex) => (
                      <div key={cls.id} className="border border-gray-200 rounded-lg bg-green-50">
                        {/* Class Level */}
                        <div className="flex items-center justify-between p-3 border-b border-green-200">
                          <div className="flex items-center space-x-3">
                            <button
                              onClick={() => toggleExpansion([boardIndex.toString(), classIndex.toString()])}
                              className="text-green-600 hover:text-green-800 transition-colors"
                            >
                              {cls.isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                            </button>
                            <GraduationCap className="w-4 h-4 text-green-600" />
                            <div>
                              <span className="font-medium text-green-900">{cls.name}</span>
                              <span className="text-sm text-green-700 ml-2">({getStatsForItem(cls, 'class')})</span>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() => startAdding('subject', [board.name, cls.name])}
                              className="text-green-600 hover:text-green-800 text-sm"
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => startEditing('class', cls.id, cls.name)}
                              className="text-green-600 hover:text-green-800"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteItem('class', cls.id, cls.name, [board.name, cls.name])}
                              className="text-red-600 hover:text-red-800"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Subjects */}
                        {cls.isExpanded && (
                          <div className="p-3 space-y-2">
                            {cls.subjects.length === 0 ? (
                              <div className="text-center py-4 text-gray-500">
                                <BookOpen className="w-6 h-6 mx-auto mb-2 text-gray-300" />
                                <p className="text-sm italic">No subjects added yet</p>
                              </div>
                            ) : (
                              cls.subjects.map((subject, subjectIndex) => (
                                <div key={subject.id} className="border border-gray-200 rounded-lg bg-purple-50">
                                  {/* Subject Level */}
                                  <div className="flex items-center justify-between p-3 border-b border-purple-200">
                                    <div className="flex items-center space-x-3">
                                      <button
                                        onClick={() => toggleExpansion([boardIndex.toString(), classIndex.toString(), subjectIndex.toString()])}
                                        className="text-purple-600 hover:text-purple-800 transition-colors"
                                      >
                                        {subject.isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                                      </button>
                                      <BookOpen className="w-4 h-4 text-purple-600" />
                                      <div>
                                        <span className="font-medium text-purple-900">{subject.name}</span>
                                        <span className="text-sm text-purple-700 ml-2">({getStatsForItem(subject, 'subject')})</span>
                                      </div>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                      <button
                                        onClick={() => startAdding('chapter', [board.name, cls.name, subject.name])}
                                        className="text-purple-600 hover:text-purple-800 text-sm"
                                      >
                                        <Plus className="w-4 h-4" />
                                      </button>
                                      <button
                                        onClick={() => startEditing('subject', subject.id, subject.name)}
                                        className="text-purple-600 hover:text-purple-800"
                                      >
                                        <Edit className="w-4 h-4" />
                                      </button>
                                      <button
                                        onClick={() => handleDeleteItem('subject', subject.id, subject.name, [board.name, cls.name, subject.name])}
                                        className="text-red-600 hover:text-red-800"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    </div>
                                  </div>

                                  {/* Chapters */}
                                  {subject.isExpanded && (
                                    <div className="p-3 space-y-1">
                                      {subject.chapters.length === 0 ? (
                                        <div className="text-center py-4 text-gray-500">
                                          <FileText className="w-6 h-6 mx-auto mb-2 text-gray-300" />
                                          <p className="text-sm italic">No chapters added yet</p>
                                        </div>
                                      ) : (
                                        subject.chapters.map((chapter, chapterIndex) => (
                                          <div key={chapter.id} className="flex items-center justify-between p-2 bg-white border border-gray-200 rounded hover:shadow-sm transition-shadow">
                                            <div className="flex items-center space-x-3">
                                              <div className="w-6 h-6 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center text-xs font-medium">
                                                {chapterIndex + 1}
                                              </div>
                                              <FileText className="w-4 h-4 text-orange-600" />
                                              <span className="text-gray-900">{chapter.name}</span>
                                            </div>
                                            <div className="flex items-center space-x-2">
                                              <button
                                                onClick={() => startEditing('chapter', chapter.id, chapter.name)}
                                                className="text-orange-600 hover:text-orange-800"
                                              >
                                                <Edit className="w-4 h-4" />
                                              </button>
                                              <button
                                                onClick={() => handleDeleteItem('chapter', chapter.id, chapter.name, [board.name, cls.name, subject.name, chapter.name])}
                                                className="text-red-600 hover:text-red-800"
                                              >
                                                <Trash2 className="w-4 h-4" />
                                              </button>
                                            </div>
                                          </div>
                                        ))
                                      )}
                                    </div>
                                  )}
                                </div>
                              ))
                            )}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default CompleteHierarchyManager;

