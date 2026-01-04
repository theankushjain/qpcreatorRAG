/**
 * AUTHENTICATION CONTEXT MODULE (CLIENT-SIDE)
 * 
 * This module manages the global authentication state of the application using React Context.
 * It acts as a bridge between Firebase Authentication (identity) and Firestore (user data/roles).
 * 
 * CORE RESPONSIBILITIES:
 * 1. Auth State Management: Tracks usage of Firebase Auth (currentUser) and Firestore Profiles (userProfile).
 * 2. Role-Based Access Control (RBAC): Determines if a user is 'admin' or 'user' based on Firestore data.
 * 3. Security: Implements an "Admin Whitelist" using `ADMIN_EMAILS` to automatically promote authorized users.
 * 4. User Synchronization: Ensures every authenticated user has a corresponding document in the `users` collection.
 * 
 * KEY FEATURES:
 * - Auto-Admin Promotion: Users in the `ADMIN_EMAILS` list are automatically granted 'admin' role on login.
 * - Non-Blocking UI: Handles background profile fetching to allow immediate UI feedback.
 * - Analytics Integration: Automatically tracks login/logout events.
 */
import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import {
  User,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  updateProfile
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { auth, googleProvider, db } from '../config/firebase';
import { analytics } from '../utils/analytics';

/**
 * ADMIN WHITELIST
 * Critical security configuration. Users with these emails are AUTOMATICALLY promoted to 'admin' role
 * upon their next login or profile refresh. This serves as a hardcoded security fallback.
 */
const ADMIN_EMAILS = [
  'ankushjain358@gmail.com',
  'entrepreneurankushjain@gmail.com',
  'admin@example.com'
];

interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: 'user' | 'admin';
  createdAt: Date;
  lastLoginAt: Date;
}

interface AuthContextType {
  currentUser: User | null;
  userProfile: UserProfile | null;
  loading: boolean;
  signUp: (email: string, password: string, displayName: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  updateUserProfile: (data: Partial<UserProfile>) => Promise<void>;
  refreshUserProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  // `currentUser`: Raw Firebase Auth object (Identity)
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  // `userProfile`: Extended user data from Firestore (Role, settings, etc.)
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  // Start with loading false - we'll show AuthForm immediately if no user
  // Only set to true when we detect a user and need to fetch their profile
  const [loading, setLoading] = useState(false);

  const signUp = async (email: string, password: string, displayName: string) => {
    try {
      const { user } = await createUserWithEmailAndPassword(auth, email, password);

      // Update the user's display name
      await updateProfile(user, { displayName });

      // Create user profile in Firestore
      const userProfile: UserProfile = {
        uid: user.uid,
        email: user.email!,
        displayName,
        role: ADMIN_EMAILS.includes(user.email!) ? 'admin' : 'user', // Check against whitelist
        createdAt: new Date(),
        lastLoginAt: new Date()
      };

      await setDoc(doc(db, 'users', user.uid), userProfile);
      setUserProfile(userProfile);
    } catch (error) {
      throw error;
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const { user } = await signInWithEmailAndPassword(auth, email, password);

      // Update last login time and track login in background (non-blocking)
      (async () => {
        try {
          await updateDoc(doc(db, 'users', user.uid), {
            lastLoginAt: new Date()
          });

          // Track user login
          analytics.trackUserLogin(
            user.uid,
            user.email || '',
            user.displayName || 'Unknown User'
          );
        } catch (bgError) {
        }
      })();

    } catch (error) {
      throw error;
    }
  };

  /**
   * Enhanced Google Sign-In Strategy
   * 
   * WORKFLOW:
   * 1. Perform standard Firebase Google Sign-In.
   * 2. OPTIMISTIC UI: Immediately set `currentUser` and a default `userProfile` (based on auth data) to unblock the UI.
   * 3. BACKGROUND SYNC:
   *    - Check if Firestore profile exists.
   *    - If NEW: Create it with default role (or admin if whitelisted).
   *    - If EXISTING: Update `lastLoginAt`.
   *    - Finally, update state with the specific data from Firestore.
   */
  const signInWithGoogle = async () => {
    try {
      const { user } = await signInWithPopup(auth, googleProvider);

      // Set user immediately for instant UI update
      setCurrentUser(user);

      // Set a default profile immediately so UI can render
      const defaultProfile: UserProfile = {
        uid: user.uid,
        email: user.email!,
        displayName: user.displayName || 'Google User',
        photoURL: user.photoURL || undefined,
        role: ADMIN_EMAILS.includes(user.email!) ? 'admin' : 'user',
        createdAt: new Date(),
        lastLoginAt: new Date()
      };
      setUserProfile(defaultProfile);

      // Handle Firestore operations in background (non-blocking)
      (async () => {
        try {
          // Check if user profile exists
          const userDoc = await getDoc(doc(db, 'users', user.uid));

          if (!userDoc.exists()) {
            // Create new user profile in background
            await setDoc(doc(db, 'users', user.uid), defaultProfile);
          } else {
            // Update last login time and refresh profile
            await updateDoc(doc(db, 'users', user.uid), {
              lastLoginAt: new Date()
            });

            // Update with actual profile from Firestore
            const profileData = userDoc.data();
            setUserProfile({
              ...profileData,
              createdAt: profileData.createdAt?.toDate() || new Date(),
              lastLoginAt: new Date()
            } as UserProfile);
          }

          // Track user login (non-blocking)
          analytics.trackUserLogin(
            user.uid,
            user.email || '',
            user.displayName || 'Google User'
          );
        } catch (bgError) {
          // User is already logged in with default profile, so don't throw
        }
      })();

    } catch (error: any) {
      // Silently ignore user cancellations
      if (error.code !== 'auth/popup-closed-by-user' &&
        error.code !== 'auth/cancelled-popup-request') {
      }
      throw error;
    }
  };

  const logout = async () => {
    try {
      // Track user logout before signing out
      if (currentUser) {
        analytics.trackUserLogout(
          currentUser.uid,
          currentUser.email || '',
          currentUser.displayName || 'Unknown User'
        );
      }

      await signOut(auth);
      setUserProfile(null);
    } catch (error) {
      throw error;
    }
  };

  const updateUserProfile = async (data: Partial<UserProfile>) => {
    if (!currentUser) throw new Error('No user logged in');

    try {
      await updateDoc(doc(db, 'users', currentUser.uid), data);
      setUserProfile(prev => prev ? { ...prev, ...data } : null);
    } catch (error) {
      throw error;
    }
  };

  const refreshUserProfile = async () => {
    if (!currentUser) throw new Error('No user logged in');

    try {
      const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
      if (userDoc.exists()) {
        const profileData = userDoc.data();
        const userProfile = {
          ...profileData,
          createdAt: profileData.createdAt?.toDate() || new Date(),
          lastLoginAt: profileData.lastLoginAt?.toDate() || new Date()
        } as UserProfile;
        setUserProfile(userProfile);
      }
    } catch (error) {
      throw error;
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);

      if (user) {
        // User is logged in - show loading while we fetch their profile
        setLoading(true);

        // Fetch user profile from Firestore asynchronously
        // Fetch user profile from Firestore asynchronously
        try {
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          if (userDoc.exists()) {
            const profileData = userDoc.data();

            // Auto-promote to admin if in whitelist
            if (user.email && ADMIN_EMAILS.includes(user.email) && profileData.role !== 'admin') {
              await updateDoc(doc(db, 'users', user.uid), { role: 'admin' });
              profileData.role = 'admin';
            }

            const userProfile = {
              ...profileData,
              createdAt: profileData.createdAt?.toDate() || new Date(),
              lastLoginAt: profileData.lastLoginAt?.toDate() || new Date()
            } as UserProfile;
            setUserProfile(userProfile);
          } else {
            // User exists in auth but not in Firestore, set default profile
            setUserProfile({
              uid: user.uid,
              email: user.email || '',
              displayName: user.displayName || 'User',
              role: 'user',
              createdAt: new Date(),
              lastLoginAt: new Date()
            });
          }
        } catch (error) {
          // Set minimal profile on error
          setUserProfile({
            uid: user.uid,
            email: user.email || '',
            displayName: user.displayName || 'User',
            role: 'user',
            createdAt: new Date(),
            lastLoginAt: new Date()
          });
        } finally {
          setLoading(false);
        }
      } else {
        // No user - keep loading false, AuthForm will show immediately
        setUserProfile(null);
        setLoading(false);
      }
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const value: AuthContextType = {
    currentUser,
    userProfile,
    loading,
    signUp,
    signIn,
    signInWithGoogle,
    logout,
    updateUserProfile,
    refreshUserProfile
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

