import { doc, updateDoc, getDoc } from 'firebase/firestore';
import { db } from '../config/firebase';

/**
 * Update user role in Firestore
 * @param userId - The user's UID
 * @param newRole - The new role ('admin' or 'user')
 */
export const updateUserRole = async (userId: string, newRole: 'admin' | 'user'): Promise<void> => {
  try {
    const userRef = doc(db, 'users', userId);
    const userDoc = await getDoc(userRef);
    
    if (!userDoc.exists()) {
      throw new Error('User not found');
    }
    
    await updateDoc(userRef, {
      role: newRole
    });
} catch (error) {
throw error;
  }
};

/**
 * Get user by email and update their role
 * @param email - The user's email
 * @param newRole - The new role ('admin' or 'user')
 */
export const updateUserRoleByEmail = async (email: string, newRole: 'admin' | 'user'): Promise<void> => {
  try {
    // This would require a query to find user by email
    // For now, we'll use the direct updateUserRole function
  } catch (error) {
throw error;
  }
};

/**
 * Quick fix for entrepreneurankushjain@gmail.com to admin role
 * This function can be called from the browser console
 */
export const fixAdminRole = async (): Promise<void> => {
  try {
    // You'll need to find the user's UID first
    // This is a placeholder - you'll need to get the actual UID
  } catch (error) {
}
};

// Make functions available globally for console use
if (typeof window !== 'undefined') {
  (window as any).updateUserRole = updateUserRole;
  (window as any).updateUserRoleByEmail = updateUserRoleByEmail;
  (window as any).fixAdminRole = fixAdminRole;
}

