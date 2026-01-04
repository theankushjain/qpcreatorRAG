import React, { useState, useEffect } from 'react';
import { collection, getDocs, addDoc, deleteDoc, doc, updateDoc, writeBatch, query, where } from 'firebase/firestore';
import { db } from '../config/firebase';
import { Plus, Edit, Trash2, Save, X, GripVertical } from 'lucide-react';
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

interface ManagementItem {
  id: string;
  name: string;
  createdAt: Date;
  order?: number;
}

interface AdminManagementProps {
  collectionName: string;
  title: string;
  placeholder: string;
}

// Sortable Item Component
const SortableItem: React.FC<{
  item: ManagementItem;
  isEditing: boolean;
  editingName: string;
  onEdit: (item: ManagementItem) => void;
  onDelete: (id: string) => void;
  onSaveEdit: (id: string) => void;
  onCancelEdit: () => void;
  onNameChange: (name: string) => void;
}> = ({ 
  item, 
  isEditing, 
  editingName, 
  onEdit, 
  onDelete, 
  onSaveEdit, 
  onCancelEdit, 
  onNameChange 
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:bg-gray-50 ${
        isDragging ? 'shadow-lg' : ''
      }`}
    >
      <div className="flex items-center space-x-3 flex-1">
        {/* Drag handle - always visible */}
        <div
          {...attributes}
          {...listeners}
          className="cursor-grab hover:cursor-grabbing p-2 text-gray-400 hover:text-gray-600 touch-none"
          style={{ touchAction: 'none' }}
        >
          <GripVertical className="w-5 h-5" />
        </div>
        
        {isEditing ? (
          <div className="flex items-center space-x-3 flex-1">
            <input
              type="text"
              value={editingName}
              onChange={(e) => onNameChange(e.target.value)}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              onKeyDown={(e) => {
                if (e.key === 'Enter') onSaveEdit(item.id);
                if (e.key === 'Escape') onCancelEdit();
              }}
              autoFocus
            />
            <button
              onClick={() => onSaveEdit(item.id)}
              className="bg-green-600 text-white px-3 py-2 rounded-md hover:bg-green-700 transition-colors"
            >
              <Save className="w-4 h-4" />
            </button>
            <button
              onClick={onCancelEdit}
              className="bg-gray-500 text-white px-3 py-2 rounded-md hover:bg-gray-600 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="flex-1">
            <span className="font-medium text-gray-900">{item.name}</span>
            <div className="text-sm text-gray-500">
              Created: {item.createdAt.toLocaleDateString()}
            </div>
          </div>
        )}
      </div>
      
      {!isEditing && (
        <div className="flex items-center space-x-2">
          <button
            onClick={() => onEdit(item)}
            className="text-blue-600 hover:text-blue-800 transition-colors"
          >
            <Edit className="w-4 h-4" />
          </button>
          <button
            onClick={() => onDelete(item.id)}
            className="text-red-600 hover:text-red-800 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};

const AdminManagement: React.FC<AdminManagementProps> = ({ 
  collectionName, 
  title, 
  placeholder 
}) => {
  const [items, setItems] = useState<ManagementItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [newItemName, setNewItemName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {

    fetchItems();
  }, []);

  const fetchItems = async () => {

    try {
      const itemsRef = collection(db, collectionName);
      const snapshot = await getDocs(itemsRef);
      const itemsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date(),
        order: doc.data().order || 0
      })) as ManagementItem[];
// Sort by order first, then by name for items without order
      const sortedItems = itemsData.sort((a, b) => {
        if (a.order !== undefined && b.order !== undefined) {
          return a.order - b.order;
        }
        if (a.order !== undefined) return -1;
        if (b.order !== undefined) return 1;
        return a.name.localeCompare(b.name);
      });
setItems(sortedItems);
    } catch (error) {

    } finally {
      setLoading(false);
    }
  };

  const handleAddItem = async () => {
    if (!newItemName.trim()) return;

    try {
      // Set order to be at the end of the list
      const maxOrder = Math.max(...items.map(item => item.order || 0), 0);
      await addDoc(collection(db, collectionName), {
        name: newItemName.trim(),
        createdAt: new Date(),
        order: maxOrder + 1
      });
      
      setNewItemName('');
      setIsAdding(false);
      fetchItems();
    } catch (error) {

    }
  };

  const handleEditItem = async (id: string) => {
    if (!editingName.trim()) return;

    try {
      await updateDoc(doc(db, collectionName, id), {
        name: editingName.trim()
      });
      
      setEditingId(null);
      setEditingName('');
      fetchItems();
    } catch (error) {

    }
  };

  const handleDeleteItem = async (id: string) => {
    // Get the item name for confirmation message
    const item = items.find(item => item.id === id);
    const itemName = item?.name || 'this item';
    
    // Special confirmation message for subjects (cascading delete)
    const confirmMessage = collectionName === 'subjects' 
      ? `Are you sure you want to delete "${itemName}"? This will also delete all associated topics/chapters.`
      : `Are you sure you want to delete "${itemName}"?`;
    
    if (!confirm(confirmMessage)) return;

    try {
      // If deleting a subject, also delete all associated topics
      if (collectionName === 'subjects') {
        await handleSubjectCascadingDelete(id, itemName);
      } else {
        await deleteDoc(doc(db, collectionName, id));
      }
      fetchItems();
    } catch (error) {

      alert(`Error deleting ${collectionName}: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleSubjectCascadingDelete = async (subjectId: string, subjectName: string) => {
    try {
// First, get all topics associated with this subject
      const topicsRef = collection(db, 'topics');
      const topicsQuery = query(topicsRef, where('subjectName', '==', subjectName));
      const topicsSnapshot = await getDocs(topicsQuery);
      

      
      // Use batch to delete subject and all associated topics atomically
      const batch = writeBatch(db);
      
      // Delete the subject
      batch.delete(doc(db, 'subjects', subjectId));

      
      // Delete all associated topics
      const topicIds = [];
      topicsSnapshot.docs.forEach(topicDoc => {
        batch.delete(topicDoc.ref);
        topicIds.push(topicDoc.id);
      });

      
      // Commit the batch
      await batch.commit();

      
      const deletedTopicsCount = topicsSnapshot.docs.length;
      if (deletedTopicsCount > 0) {
        alert(`Successfully deleted subject "${subjectName}" and ${deletedTopicsCount} associated topics/chapters.`);
      } else {
        alert(`Successfully deleted subject "${subjectName}".`);
      }
      
    } catch (error) {

      // Provide more specific error messages
      if (error instanceof Error) {
        if (error.message.includes('permission')) {
          throw new Error('Permission denied. You may not have sufficient rights to delete subjects and topics.');
        } else if (error.message.includes('network')) {
          throw new Error('Network error. Please check your connection and try again.');
        } else {
          throw new Error(`Database error: ${error.message}`);
        }
      }
      throw error;
    }
  };

  const startEditing = (item: ManagementItem) => {
    setEditingId(item.id);
    setEditingName(item.name);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditingName('');
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
if (active.id !== over?.id && over) {
      const oldIndex = items.findIndex(item => item.id === active.id);
      const newIndex = items.findIndex(item => item.id === over.id);

      const newItems = arrayMove(items, oldIndex, newIndex);
setItems(newItems);

      // Update order in database
      try {
        const batch = writeBatch(db);
        newItems.forEach((item, index) => {
          const itemRef = doc(db, collectionName, item.id);
          batch.update(itemRef, { order: index });
        });
        await batch.commit();

      } catch (error) {

        
        // Check if it's a permission error
        if (error instanceof Error && error.message.includes('permission')) {

          // Don't revert - keep the local order
          // Show a warning to the user
          alert('⚠️ Reordering is working locally but cannot be saved to database due to permission restrictions. The order will reset when you refresh the page.');
        } else if (error instanceof Error && error.message.includes('network')) {
          alert('Network error. Please try again.');
          fetchItems();
        } else {
          // For other errors, keep the local state and let user retry

        }
      }
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="space-y-3">
            <div className="h-4 bg-gray-200 rounded"></div>
            <div className="h-4 bg-gray-200 rounded"></div>
            <div className="h-4 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
          {collectionName === 'subjects' && (
            <p className="text-sm text-amber-600 mt-1 flex items-center">
              <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              Deleting a subject will also delete all associated topics/chapters
            </p>
          )}
        </div>
        <button
          onClick={() => setIsAdding(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700 transition-colors flex items-center"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add {title.slice(0, -1)}
        </button>
      </div>

      {/* Add new item form */}
      {isAdding && (
        <div className="mb-6 p-4 bg-gray-50 rounded-lg">
          <div className="flex items-center space-x-3">
            <input
              type="text"
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              placeholder={placeholder}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAddItem();
                if (e.key === 'Escape') {
                  setIsAdding(false);
                  setNewItemName('');
                }
              }}
              autoFocus
            />
            <button
              onClick={handleAddItem}
              className="bg-green-600 text-white px-3 py-2 rounded-md hover:bg-green-700 transition-colors"
            >
              <Save className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                setIsAdding(false);
                setNewItemName('');
              }}
              className="bg-gray-500 text-white px-3 py-2 rounded-md hover:bg-gray-600 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Items list */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={(event) => {

        }}
        onDragEnd={handleDragEnd}
      >
        <SortableContext items={items.map(item => item.id)} strategy={verticalListSortingStrategy}>
          <div className="space-y-3">
            {items.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No {title.toLowerCase()} found. Add your first one above.
              </div>
            ) : (
              items.map((item) => (
                <SortableItem
                  key={item.id}
                  item={item}
                  isEditing={editingId === item.id}
                  editingName={editingName}
                  onEdit={startEditing}
                  onDelete={handleDeleteItem}
                  onSaveEdit={handleEditItem}
                  onCancelEdit={cancelEditing}
                  onNameChange={setEditingName}
                />
              ))
            )}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
};

export default AdminManagement;

