/**
 * API KEY MANAGER MODULE (SERVER-SIDE)
 * 
 * This module manages the lifecycle and health of OpenRouter API keys using Firestore as a 
 * synchronized state store. It enables a distributed, resilient API key rotation strategy.
 * 
 * CORE RESPONSIBILITIES:
 * 1. Centralized State: Maintains the status (active, rate_limited, error) of all API keys in Firestore.
 * 2. Intelligent Rotation: Prioritizes healthy keys based on success rates and error counts.
 * 3. Rate Limit Handling: Automatically "cools down" keys that hit 429 limits for 12 hours.
 * 4. Persistency: Ensures key status persists across server restarts (crucial for serverless environments).
 * 
 * KEY FEATURES:
 * - Singleton Pattern: Ensures valid state management within the same process.
 * - Health Scoring: Calculates a performance score to pick the "best" key first.
 * - Automatic Expiry: Automatically re-activates rate-limited keys after the cooldown period.
 */
const { initializeApp } = require('firebase/app');
const {
  getFirestore,
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  getDocs,
  Timestamp
} = require('firebase/firestore');

class FirestoreApiKeyManager {
  constructor() {
    this.db = null;
    this.keysCache = new Map();
    this.initializeFirestore();
  }

  /**
   * Singleton Accessor
   * Ensures only one instance of the KeyManager exists to handle caching and database connections.
   * @returns {FirestoreApiKeyManager} The singleton instance.
   */
  static getInstance() {
    if (!FirestoreApiKeyManager.instance) {
      FirestoreApiKeyManager.instance = new FirestoreApiKeyManager();
    }
    return FirestoreApiKeyManager.instance;
  }

  // Initialize Firestore connection
  initializeFirestore() {
    try {
      const firebaseConfig = {
        apiKey: process.env.VITE_FIREBASE_API_KEY,
        authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
        projectId: process.env.VITE_FIREBASE_PROJECT_ID,
        storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
        messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
        appId: process.env.VITE_FIREBASE_APP_ID
      };

      const app = initializeApp(firebaseConfig);
      this.db = getFirestore(app);

    } catch (error) {

      this.db = null;
    }
  }

  // Initialize all API keys in Firestore
  async initializeKeys(apiKeys) {
    if (!this.db) {

      return this.initializeKeysInMemory(apiKeys);
    }

    const batch = [];

    for (const key of apiKeys) {
      const keyEnd = key.slice(-8);
      const keyId = `key_${keyEnd}`;
      const keyRef = doc(this.db, 'apiKeys', keyId);

      try {
        // Check if key already exists
        const keyDoc = await getDoc(keyRef);

        if (!keyDoc.exists()) {
          const keyRecord = {
            id: keyId,
            keyEnd,
            status: 'active',
            errorCount: 0,
            source: 'env', // Mark as environment/hardcoded key
            createdAt: Timestamp.now(),
            updatedAt: Timestamp.now()
          };

          await setDoc(keyRef, keyRecord);
          this.keysCache.set(key, keyRecord);

        } else {
          // Load existing record into cache
          const existingRecord = keyDoc.data();
          this.keysCache.set(key, existingRecord);

        }
      } catch (error) {

      }
    }


  }

  // Fallback: Initialize keys in memory if Firestore is not available
  async initializeKeysInMemory(apiKeys) {

    for (const key of apiKeys) {
      const keyEnd = key.slice(-8);
      const keyId = `key_${keyEnd}`;

      const keyRecord = {
        id: keyId,
        keyEnd,
        status: 'active',
        errorCount: 0,
        source: 'env', // Mark as environment/hardcoded key
        createdAt: new Date(),
        updatedAt: new Date()
      };

      this.keysCache.set(key, keyRecord);

    }

  }

  // Get active API keys
  async getActiveKeys() {
    if (!this.db) {
      return this.getActiveKeysFromMemory();
    }

    const now = new Date();
    const activeKeys = [];

    // First, try to get from cache
    for (const [key, record] of this.keysCache) {
      if (this.isKeyActive(record, now)) {
        activeKeys.push(key);
      }
    }

    // If cache is empty, fetch from Firestore
    if (this.keysCache.size === 0) {
      try {
        const keysSnapshot = await getDocs(collection(this.db, 'apiKeys'));
        keysSnapshot.forEach((doc) => {
          const data = doc.data();
          // Find the full key from the keyEnd
          // This is a simplified approach - in production you might want to store the full key
          this.keysCache.set(data.keyEnd, data);
        });

        // Re-check with fresh data
        for (const [key, record] of this.keysCache) {
          if (this.isKeyActive(record, now)) {
            activeKeys.push(key);
          }
        }
      } catch (error) {

      }
    }


    return activeKeys;
  }

  /**
   * Retrieves active keys sorted by their "Health Score".
   * 
   * STRATEGY:
   * Instead of random selection, we pick keys that have historically performed best.
   * - High success rate = Higher priority.
   * - Recent errors = Lower priority.
   * This maximizes the success probability of the *first* attempt.
   * 
   * @returns {Promise<string[]>} Array of health-sorted API keys.
   */
  async getPrioritizedActiveKeys() {
    const activeKeys = await this.getActiveKeys();

    // Sort keys by performance metrics
    const prioritizedKeys = activeKeys.sort((a, b) => {
      const aRecord = this.keysCache.get(a);
      const bRecord = this.keysCache.get(b);

      if (!aRecord || !bRecord) return 0;

      // Calculate performance score
      const aScore = this.calculateKeyScore(aRecord);
      const bScore = this.calculateKeyScore(bRecord);

      return bScore - aScore; // Higher score first
    });


    return prioritizedKeys;
  }

  // Calculate key performance score
  calculateKeyScore(record) {
    const successRate = record.successRate || 0;
    const errorCount = record.errorCount || 0;
    const lastUsed = record.lastUsed || 0;

    // Score based on success rate (70%) and error count (30%)
    const successScore = successRate * 0.7;
    const errorScore = Math.max(0, 1 - (errorCount / 10)) * 0.3; // Penalize high error count

    return successScore + errorScore;
  }

  /**
   * Checks if a key is currently valid for use.
   * 
   * LOGIC:
   * 1. If status is 'active', it's valid.
   * 2. If status is 'rate_limited', it checks the 'rateLimitedUntil' timestamp.
   *    - If current time > timestamp, the cooldown has expired -> Re-activate key.
   *    - Otherwise, it remains skipped.
   * 
   * @param {Object} record - The key record from Firestore/Cache.
   * @param {Date} now - Current timestamp.
   * @returns {boolean} True if key can be used.
   */
  isKeyActive(record, now) {
    if (record.status === 'active') {
      return true;
    }

    if (record.status === 'rate_limited' && record.rateLimitedUntil) {
      const expiryTime = record.rateLimitedUntil.toDate ?
        record.rateLimitedUntil.toDate() :
        new Date(record.rateLimitedUntil);

      if (now >= expiryTime) {
        // Rate limit has expired, mark as active
        this.updateKeyStatus(record.keyEnd, 'active');
        return true;
      }
    }

    return false;
  }

  // Fallback: Get active keys from memory
  async getActiveKeysFromMemory() {
    const now = new Date();
    const activeKeys = [];

    for (const [key, record] of this.keysCache) {
      if (this.isKeyActive(record, now)) {
        activeKeys.push(key);
      }
    }


    return activeKeys;
  }

  // Update key status after a successful request
  async markKeySuccess(key) {
    const keyEnd = key.slice(-8);
    const keyId = `key_${keyEnd}`;

    try {
      const updates = {
        status: 'active',
        lastUsed: Timestamp.now(),
        errorCount: 0,
        lastError: null,
        rateLimitedUntil: null,
        updatedAt: Timestamp.now()
      };

      if (this.db) {
        const keyRef = doc(this.db, 'apiKeys', keyId);
        await updateDoc(keyRef, updates);

      }

      // Update cache
      const cachedRecord = this.keysCache.get(key);
      if (cachedRecord) {
        this.keysCache.set(key, { ...cachedRecord, ...updates });
      }
    } catch (error) {

    }
  }

  /**
   * Handles 429 Rate Limit errors.
   * 
   * ACTION:
   * 1. Marks status as 'rate_limited'.
   * 2. Sets a 'rateLimitedUntil' timestamp to 12 hours in the future.
   * 3. Syncs this state to Firestore so ALL server instances stop using this key immediately.
   */
  async markKeyRateLimited(key, errorMessage) {
    const keyEnd = key.slice(-8);
    const keyId = `key_${keyEnd}`;
    const rateLimitedUntil = new Date(Date.now() + (12 * 60 * 60 * 1000)); // 12 hours

    try {
      const updates = {
        status: 'rate_limited',
        lastError: errorMessage || 'Rate limited',
        errorCount: (this.keysCache.get(key)?.errorCount || 0) + 1,
        rateLimitedUntil: Timestamp.fromDate(rateLimitedUntil),
        updatedAt: Timestamp.now()
      };

      if (this.db) {
        const keyRef = doc(this.db, 'apiKeys', keyId);
        await updateDoc(keyRef, updates);

      }

      // Update cache
      const cachedRecord = this.keysCache.get(key);
      if (cachedRecord) {
        this.keysCache.set(key, { ...cachedRecord, ...updates });
      }
    } catch (error) {

    }
  }

  // Track successful API key usage
  async trackKeySuccess(apiKey) {
    const keyEnd = apiKey.slice(-8);
    const keyId = `key_${keyEnd}`;

    try {
      const updates = {
        successCount: (this.keysCache.get(apiKey)?.successCount || 0) + 1,
        totalAttempts: (this.keysCache.get(apiKey)?.totalAttempts || 0) + 1,
        lastUsed: Timestamp.now(),
        updatedAt: Timestamp.now()
      };

      // Calculate success rate
      const successCount = updates.successCount;
      const totalAttempts = updates.totalAttempts;
      updates.successRate = successCount / totalAttempts;

      if (this.db) {
        const keyRef = doc(this.db, 'apiKeys', keyId);
        await updateDoc(keyRef, updates);

      }

      // Update cache
      const cachedRecord = this.keysCache.get(apiKey);
      if (cachedRecord) {
        this.keysCache.set(apiKey, { ...cachedRecord, ...updates });
      }
    } catch (error) {

    }
  }

  // Mark key as having insufficient credit
  async markKeyInsufficientCredit(key, errorMessage) {
    const keyEnd = key.slice(-8);
    const keyId = `key_${keyEnd}`;

    try {
      const updates = {
        status: 'insufficient_credit',
        lastError: errorMessage || 'Insufficient credit',
        errorCount: (this.keysCache.get(key)?.errorCount || 0) + 1,
        updatedAt: Timestamp.now()
      };

      if (this.db) {
        const keyRef = doc(this.db, 'apiKeys', keyId);
        await updateDoc(keyRef, updates);

      }

      // Update cache
      const cachedRecord = this.keysCache.get(key);
      if (cachedRecord) {
        this.keysCache.set(key, { ...cachedRecord, ...updates });
      }
    } catch (error) {

    }
  }

  // Mark key as invalid
  async markKeyInvalid(key, errorMessage) {
    const keyEnd = key.slice(-8);
    const keyId = `key_${keyEnd}`;

    try {
      const updates = {
        status: 'invalid',
        lastError: errorMessage || 'Invalid key',
        errorCount: (this.keysCache.get(key)?.errorCount || 0) + 1,
        updatedAt: Timestamp.now()
      };

      if (this.db) {
        const keyRef = doc(this.db, 'apiKeys', keyId);
        await updateDoc(keyRef, updates);

      }

      // Update cache
      const cachedRecord = this.keysCache.get(key);
      if (cachedRecord) {
        this.keysCache.set(key, { ...cachedRecord, ...updates });
      }
    } catch (error) {

    }
  }

  // Update key status
  async updateKeyStatus(key, status) {
    const keyEnd = key.slice(-8);
    const keyId = `key_${keyEnd}`;

    try {
      const updates = {
        status,
        updatedAt: Timestamp.now()
      };

      if (this.db) {
        const keyRef = doc(this.db, 'apiKeys', keyId);
        await updateDoc(keyRef, updates);

      }

      // Update cache
      const cachedRecord = this.keysCache.get(key);
      if (cachedRecord) {
        this.keysCache.set(key, { ...cachedRecord, ...updates });
      }
    } catch (error) {

    }
  }

  // Get all key records
  async getAllKeyRecords() {
    if (!this.db) {
      return this.getAllKeyRecordsFromMemory();
    }

    try {
      const keysSnapshot = await getDocs(collection(this.db, 'apiKeys'));
      const records = [];

      keysSnapshot.forEach((doc) => {
        const data = doc.data();
        records.push(data);
      });


      return records.sort((a, b) => {
        const aTime = a.createdAt.toDate ? a.createdAt.toDate().getTime() : a.createdAt.getTime();
        const bTime = b.createdAt.toDate ? b.createdAt.toDate().getTime() : b.createdAt.getTime();
        return bTime - aTime;
      });
    } catch (error) {

      return this.getAllKeyRecordsFromMemory();
    }
  }

  // Fallback: Get all key records from memory
  async getAllKeyRecordsFromMemory() {
    const records = Array.from(this.keysCache.values());

    return records.sort((a, b) => {
      const aTime = a.createdAt instanceof Date ? a.createdAt.getTime() : a.createdAt.toMillis();
      const bTime = b.createdAt instanceof Date ? b.createdAt.getTime() : b.createdAt.toMillis();
      return bTime - aTime;
    });
  }

  // Clear all rate limits
  async clearAllRateLimits() {


    if (this.db) {
      try {
        const keysSnapshot = await getDocs(collection(this.db, 'apiKeys'));
        const batch = [];

        keysSnapshot.forEach((docSnapshot) => {
          const data = docSnapshot.data();
          if (data.status === 'rate_limited') {
            batch.push(updateDoc(docSnapshot.ref, {
              status: 'active',
              rateLimitedUntil: null,
              updatedAt: Timestamp.now()
            }));
          }
        });

        await Promise.all(batch);

      } catch (error) {

      }
    }

    // Update cache
    for (const [key, record] of this.keysCache) {
      if (record.status === 'rate_limited') {
        record.status = 'active';
        record.rateLimitedUntil = null;
        record.updatedAt = new Date();
        this.keysCache.set(key, record);
      }
    }


  }

  // Refresh cache from Firestore (reload all key records)
  async refreshCacheFromFirestore() {
    if (!this.db) {
      return;
    }

    try {
      const keysSnapshot = await getDocs(collection(this.db, 'apiKeys'));

      // Clear and rebuild cache with fresh data
      keysSnapshot.forEach((docSnapshot) => {
        const data = docSnapshot.data();
        // Find the full key in cache that matches this keyEnd
        const fullKey = Array.from(this.keysCache.keys()).find(k => k.slice(-8) === data.keyEnd);
        if (fullKey) {
          this.keysCache.set(fullKey, data);
        }
      });

    } catch (error) {

    }
  }

  // Reset all keys to active status
  async resetAllKeysToActive() {
    if (!this.db) {

      return;
    }

    try {


      // Get all key records
      const records = await this.getAllKeyRecords();

      // Update each record to active status
      for (const record of records) {
        const keyRef = doc(this.db, 'apiKeys', record.id);
        await updateDoc(keyRef, {
          status: 'active',
          lastError: null,
          errorCount: 0,
          rateLimitedUntil: null,
          updatedAt: new Date()
        });

        // Update cache
        const key = Array.from(this.keysCache.keys()).find(k => k.endsWith(record.keyEnd));
        if (key) {
          const cachedRecord = this.keysCache.get(key);
          if (cachedRecord) {
            cachedRecord.status = 'active';
            cachedRecord.lastError = null;
            cachedRecord.errorCount = 0;
            cachedRecord.rateLimitedUntil = null;
            cachedRecord.updatedAt = new Date();
            this.keysCache.set(key, cachedRecord);
          }
        }
      }


    } catch (error) {

    }
  }
}

module.exports = FirestoreApiKeyManager;

