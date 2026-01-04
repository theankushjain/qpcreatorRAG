import React, { useState, useEffect } from 'react';
import { collection, getDocs, addDoc, deleteDoc, doc, updateDoc, writeBatch, query, where } from 'firebase/firestore';
import { db } from '../config/firebase';
import { Plus, Edit, Trash2, Save, X, ChevronDown, ChevronRight, BookOpen, FileText } from 'lucide-react';

interface Subject {
  id: string;
  name: string;
  className: string;
  boardName: string;
  createdAt: Date;
  order?: number;
}

interface Topic {
  id: string;
  name: string;
  subjectName: string;
  className: string;
  boardName: string;
  createdAt: Date;
  order?: number;
}

interface SubjectWithTopics extends Subject {
  topics: Topic[];
  isExpanded: boolean;
}

const SubjectTopicManager: React.FC = () => {
  const [subjectsWithTopics, setSubjectsWithTopics] = useState<SubjectWithTopics[]>([]);
  const [loading, setLoading] = useState(true);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newTopicName, setNewTopicName] = useState('');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);
  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);
  const [editingTopicId, setEditingTopicId] = useState<string | null>(null);
  const [editingSubjectName, setEditingSubjectName] = useState('');
  const [editingTopicName, setEditingTopicName] = useState('');
  const [isAddingSubject, setIsAddingSubject] = useState(false);
  const [isAddingTopic, setIsAddingTopic] = useState(false);

  useEffect(() => {
    fetchSubjectsWithTopics();
  }, []);

  const fetchSubjectsWithTopics = async () => {
    try {
      setLoading(true);
      
      // Fetch all subjects
      const subjectsRef = collection(db, 'subjects');
      const subjectsSnapshot = await getDocs(subjectsRef);
      const subjectsData = subjectsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        order: doc.data().order || 0
      })) as Subject[];

      // Fetch all topics
      const topicsRef = collection(db, 'topics');
      const topicsSnapshot = await getDocs(topicsRef);
      const topicsData = topicsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        order: doc.data().order || 0
      })) as Topic[];

      // Group topics by subject
      const subjectsWithTopicsData: SubjectWithTopics[] = subjectsData.map(subject => ({
        ...subject,
        topics: topicsData.filter(topic => 
          topic.subjectName === subject.name && 
          topic.className === subject.className && 
          topic.boardName === subject.boardName
        ).sort((a, b) => (a.order || 0) - (b.order || 0)),
        isExpanded: false
      })).sort((a, b) => (a.order || 0) - (b.order || 0));

      setSubjectsWithTopics(subjectsWithTopicsData);
    } catch (error) {

    } finally {
      setLoading(false);
    }
  };

  const toggleSubjectExpansion = (subjectId: string) => {
    setSubjectsWithTopics(prev => 
      prev.map(subject => 
        subject.id === subjectId 
          ? { ...subject, isExpanded: !subject.isExpanded }
          : subject
      )
    );
  };

  const handleAddSubject = async () => {
    if (!newSubjectName.trim()) return;

    try {
      await addDoc(collection(db, 'subjects'), {
        name: newSubjectName.trim(),
        className: 'General', // Default values - these should be set based on context
        boardName: 'General',
        createdAt: new Date(),
        order: subjectsWithTopics.length
      });
      
      setNewSubjectName('');
      setIsAddingSubject(false);
      fetchSubjectsWithTopics();
    } catch (error) {

    }
  };

  const handleAddTopic = async (subjectId: string) => {
    if (!newTopicName.trim()) return;

    const subject = subjectsWithTopics.find(s => s.id === subjectId);
    if (!subject) return;

    try {
      await addDoc(collection(db, 'topics'), {
        name: newTopicName.trim(),
        subjectName: subject.name,
        className: subject.className,
        boardName: subject.boardName,
        createdAt: new Date(),
        order: subject.topics.length
      });
      
      setNewTopicName('');
      setIsAddingTopic(false);
      setSelectedSubjectId(null);
      fetchSubjectsWithTopics();
    } catch (error) {

    }
  };

  const handleDeleteSubject = async (subjectId: string) => {
    const subject = subjectsWithTopics.find(s => s.id === subjectId);
    if (!subject) return;

    const confirmMessage = `Are you sure you want to delete "${subject.name}"? This will also delete all ${subject.topics.length} associated topics/chapters.`;
    if (!confirm(confirmMessage)) return;

    try {
      // Use batch to delete subject and all associated topics atomically
      const batch = writeBatch(db);
      
      // Delete the subject
      batch.delete(doc(db, 'subjects', subjectId));
      
      // Delete all associated topics
      subject.topics.forEach(topic => {
        batch.delete(doc(db, 'topics', topic.id));
      });
      
      await batch.commit();
      
      alert(`Successfully deleted subject "${subject.name}" and ${subject.topics.length} associated topics.`);
      fetchSubjectsWithTopics();
    } catch (error) {

      alert(`Error deleting subject: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleDeleteTopic = async (topicId: string, topicName: string) => {
    if (!confirm(`Are you sure you want to delete "${topicName}"?`)) return;

    try {
      await deleteDoc(doc(db, 'topics', topicId));
      fetchSubjectsWithTopics();
    } catch (error) {

      alert(`Error deleting topic: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleEditSubject = async (subjectId: string) => {
    if (!editingSubjectName.trim()) return;

    try {
      await updateDoc(doc(db, 'subjects', subjectId), {
        name: editingSubjectName.trim()
      });
      
      setEditingSubjectId(null);
      setEditingSubjectName('');
      fetchSubjectsWithTopics();
    } catch (error) {

    }
  };

  const handleEditTopic = async (topicId: string) => {
    if (!editingTopicName.trim()) return;

    try {
      await updateDoc(doc(db, 'topics', topicId), {
        name: editingTopicName.trim()
      });
      
      setEditingTopicId(null);
      setEditingTopicName('');
      fetchSubjectsWithTopics();
    } catch (error) {

    }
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
          <h3 className="text-lg font-semibold text-gray-900">Subjects & Topics</h3>
          <p className="text-sm text-gray-600 mt-1">
            Manage subjects and their associated topics/chapters • 
            {subjectsWithTopics.length} subjects • 
            {subjectsWithTopics.reduce((total, subject) => total + subject.topics.length, 0)} topics
          </p>
        </div>
        <button
          onClick={() => setIsAddingSubject(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700 transition-colors flex items-center"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Subject
        </button>
      </div>

      {/* Statistics Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center space-x-3">
            <BookOpen className="w-8 h-8 text-blue-600" />
            <div>
              <p className="text-2xl font-bold text-blue-900">{subjectsWithTopics.length}</p>
              <p className="text-sm text-blue-700">Total Subjects</p>
            </div>
          </div>
        </div>
        
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center space-x-3">
            <FileText className="w-8 h-8 text-green-600" />
            <div>
              <p className="text-2xl font-bold text-green-900">
                {subjectsWithTopics.reduce((total, subject) => total + subject.topics.length, 0)}
              </p>
              <p className="text-sm text-green-700">Total Topics</p>
            </div>
          </div>
        </div>
        
        <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-purple-600 rounded-full flex items-center justify-center">
              <span className="text-white text-sm font-bold">1:M</span>
            </div>
            <div>
              <p className="text-2xl font-bold text-purple-900">
                {subjectsWithTopics.length > 0 
                  ? (subjectsWithTopics.reduce((total, subject) => total + subject.topics.length, 0) / subjectsWithTopics.length).toFixed(1)
                  : '0'
                }
              </p>
              <p className="text-sm text-purple-700">Avg Topics/Subject</p>
            </div>
          </div>
        </div>
      </div>

      {/* Add new subject form */}
      {isAddingSubject && (
        <div className="mb-6 p-4 bg-gray-50 rounded-lg">
          <div className="flex items-center space-x-3">
            <input
              type="text"
              value={newSubjectName}
              onChange={(e) => setNewSubjectName(e.target.value)}
              placeholder="Enter subject name"
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAddSubject();
                if (e.key === 'Escape') {
                  setIsAddingSubject(false);
                  setNewSubjectName('');
                }
              }}
              autoFocus
            />
            <button
              onClick={handleAddSubject}
              className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition-colors flex items-center"
            >
              <Save className="w-4 h-4 mr-1" />
              Save
            </button>
            <button
              onClick={() => {
                setIsAddingSubject(false);
                setNewSubjectName('');
              }}
              className="bg-gray-500 text-white px-4 py-2 rounded-md hover:bg-gray-600 transition-colors flex items-center"
            >
              <X className="w-4 h-4 mr-1" />
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Subjects and Topics List */}
      <div className="space-y-4">
        {subjectsWithTopics.map((subject) => (
          <div key={subject.id} className="border border-gray-200 rounded-lg">
            {/* Subject Header */}
            <div className="flex items-center justify-between p-4 bg-gray-50 border-b border-gray-200">
              <div className="flex items-center space-x-3">
                <button
                  onClick={() => toggleSubjectExpansion(subject.id)}
                  className="text-gray-500 hover:text-gray-700 transition-colors"
                >
                  {subject.isExpanded ? (
                    <ChevronDown className="w-5 h-5" />
                  ) : (
                    <ChevronRight className="w-5 h-5" />
                  )}
                </button>
                <BookOpen className="w-5 h-5 text-blue-600" />
                <div>
                  {editingSubjectId === subject.id ? (
                    <div className="flex items-center space-x-2">
                      <input
                        type="text"
                        value={editingSubjectName}
                        onChange={(e) => setEditingSubjectName(e.target.value)}
                        className="px-2 py-1 border border-gray-300 rounded text-sm"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleEditSubject(subject.id);
                          if (e.key === 'Escape') {
                            setEditingSubjectId(null);
                            setEditingSubjectName('');
                          }
                        }}
                        autoFocus
                      />
                      <button
                        onClick={() => handleEditSubject(subject.id)}
                        className="text-green-600 hover:text-green-800"
                      >
                        <Save className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          setEditingSubjectId(null);
                          setEditingSubjectName('');
                        }}
                        className="text-gray-500 hover:text-gray-700"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center space-x-2">
                      <span className="font-medium text-gray-900">{subject.name}</span>
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        subject.topics.length === 0 
                          ? 'bg-red-100 text-red-700' 
                          : subject.topics.length < 5 
                            ? 'bg-yellow-100 text-yellow-700' 
                            : 'bg-green-100 text-green-700'
                      }`}>
                        {subject.topics.length} topics
                      </span>
                    </div>
                  )}
                </div>
              </div>
              
              {editingSubjectId !== subject.id && (
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => {
                      setEditingSubjectId(subject.id);
                      setEditingSubjectName(subject.name);
                    }}
                    className="text-blue-600 hover:text-blue-800 transition-colors"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteSubject(subject.id)}
                    className="text-red-600 hover:text-red-800 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            {/* Topics List */}
            {subject.isExpanded && (
              <div className="p-4">
                {/* Add Topic Button */}
                <div className="mb-4">
                  <button
                    onClick={() => {
                      setSelectedSubjectId(subject.id);
                      setIsAddingTopic(true);
                    }}
                    className="flex items-center text-blue-600 hover:text-blue-800 transition-colors text-sm"
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Add Topic to {subject.name}
                  </button>
                </div>

                {/* Add Topic Form */}
                {isAddingTopic && selectedSubjectId === subject.id && (
                  <div className="mb-4 p-3 bg-blue-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <input
                        type="text"
                        value={newTopicName}
                        onChange={(e) => setNewTopicName(e.target.value)}
                        placeholder="Enter topic name"
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleAddTopic(subject.id);
                          if (e.key === 'Escape') {
                            setIsAddingTopic(false);
                            setNewTopicName('');
                            setSelectedSubjectId(null);
                          }
                        }}
                        autoFocus
                      />
                      <button
                        onClick={() => handleAddTopic(subject.id)}
                        className="bg-green-600 text-white px-3 py-2 rounded-md hover:bg-green-700 transition-colors flex items-center text-sm"
                      >
                        <Save className="w-4 h-4 mr-1" />
                        Save
                      </button>
                      <button
                        onClick={() => {
                          setIsAddingTopic(false);
                          setNewTopicName('');
                          setSelectedSubjectId(null);
                        }}
                        className="bg-gray-500 text-white px-3 py-2 rounded-md hover:bg-gray-600 transition-colors flex items-center text-sm"
                      >
                        <X className="w-4 h-4 mr-1" />
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {/* Topics List */}
                <div className="space-y-2">
                  {subject.topics.length === 0 ? (
                    <div className="text-center py-4 text-gray-500">
                      <FileText className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                      <p className="text-sm italic">No topics added yet</p>
                      <p className="text-xs text-gray-400">Click "Add Topic" to get started</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2 mb-3">
                        <div className="h-px bg-gray-300 flex-1"></div>
                        <span className="text-xs text-gray-500 font-medium">TOPICS</span>
                        <div className="h-px bg-gray-300 flex-1"></div>
                      </div>
                      {subject.topics.map((topic, index) => (
                        <div key={topic.id} className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg hover:shadow-sm transition-shadow">
                          <div className="flex items-center space-x-3">
                            <div className="flex items-center space-x-2">
                              <div className="w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-xs font-medium">
                                {index + 1}
                              </div>
                              <FileText className="w-4 h-4 text-green-600" />
                            </div>
                            {editingTopicId === topic.id ? (
                              <div className="flex items-center space-x-2">
                                <input
                                  type="text"
                                  value={editingTopicName}
                                  onChange={(e) => setEditingTopicName(e.target.value)}
                                  className="px-2 py-1 border border-gray-300 rounded text-sm"
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleEditTopic(topic.id);
                                    if (e.key === 'Escape') {
                                      setEditingTopicId(null);
                                      setEditingTopicName('');
                                    }
                                  }}
                                  autoFocus
                                />
                                <button
                                  onClick={() => handleEditTopic(topic.id)}
                                  className="text-green-600 hover:text-green-800"
                                >
                                  <Save className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => {
                                    setEditingTopicId(null);
                                    setEditingTopicName('');
                                  }}
                                  className="text-gray-500 hover:text-gray-700"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              </div>
                            ) : (
                              <span className="text-gray-900">{topic.name}</span>
                            )}
                          </div>
                          
                          {editingTopicId !== topic.id && (
                            <div className="flex items-center space-x-2">
                              <button
                                onClick={() => {
                                  setEditingTopicId(topic.id);
                                  setEditingTopicName(topic.name);
                                }}
                                className="text-blue-600 hover:text-blue-800 transition-colors"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteTopic(topic.id, topic.name)}
                                className="text-red-600 hover:text-red-800 transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}

        {subjectsWithTopics.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            <BookOpen className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <p>No subjects added yet</p>
            <p className="text-sm">Click "Add Subject" to get started</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default SubjectTopicManager;

