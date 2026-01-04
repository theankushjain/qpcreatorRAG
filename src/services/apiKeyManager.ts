import { db } from '../config/firebase';
import { collection, doc, getDoc, setDoc, updateDoc, getDocs, query, where, Timestamp } from 'firebase/firestore';

export interface ApiKeyRecord {
  id: string;
  keyEnd: string; // Last 8 characters for identification
  status: 'active' | 'rate_limited' | 'insufficient_credit' | 'invalid' | 'error';
  lastUsed?: Timestamp;
  lastError?: string;
  errorCount: number;
  rateLimitedUntil?: Timestamp;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

const COLLECTION_NAME = 'apiKeys';

export class ApiKeyManager {
  private static instance: ApiKeyManager;
  private keysCache: Map<string, ApiKeyRecord> = new Map();

  static getInstance(): ApiKeyManager {
    if (!ApiKeyManager.instance) {
      ApiKeyManager.instance = new ApiKeyManager();
    }
    return ApiKeyManager.instance;
  }

  // Initialize all API keys in the database
  async initializeKeys(apiKeys: string[]): Promise<void> {
for (const key of apiKeys) {
      const keyEnd = key.slice(-8);
      const keyId = `key_${keyEnd}`;
      
      try {
        const keyRef = doc(db, COLLECTION_NAME, keyId);
        const keyDoc = await getDoc(keyRef);
        
        if (!keyDoc.exists()) {
          // Create new key record
          const newKeyRecord: ApiKeyRecord = {
            id: keyId,
            keyEnd,
            status: 'active',
            errorCount: 0,
            createdAt: Timestamp.now(),
            updatedAt: Timestamp.now()
          };
          
          await setDoc(keyRef, newKeyRecord);
          this.keysCache.set(key, newKeyRecord);
} else {
          // Load existing key record
          const existingRecord = keyDoc.data() as ApiKeyRecord;
          this.keysCache.set(key, existingRecord);
}
      } catch (error) {
}
    }
}

  // Get all active (non-rate-limited) keys
  async getActiveKeys(): Promise<string[]> {
    const now = Timestamp.now();
    const activeKeys: string[] = [];
    
    for (const [key, record] of this.keysCache) {
      // Check if key is rate limited and if the rate limit has expired
      if (record.status === 'rate_limited' && record.rateLimitedUntil) {
        if (now.toMillis() >= record.rateLimitedUntil.toMillis()) {
          // Rate limit has expired, mark as active
          await this.updateKeyStatus(key, 'active');
          activeKeys.push(key);
        }
        // Skip rate-limited keys that haven't expired
        continue;
      }
      
      // Include active keys and keys with other non-blocking statuses
      if (record.status === 'active' || record.status === 'insufficient_credit' || record.status === 'error') {
        activeKeys.push(key);
      }
    }
return activeKeys;
  }

  // Update key status after a successful request
  async markKeySuccess(key: string): Promise<void> {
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
      
      await updateDoc(doc(db, COLLECTION_NAME, keyId), updates);
      
      // Update cache
      const cachedRecord = this.keysCache.get(key);
      if (cachedRecord) {
        this.keysCache.set(key, { ...cachedRecord, ...updates });
      }
} catch (error) {
}
  }

  // Mark key as rate limited
  async markKeyRateLimited(key: string, errorMessage?: string): Promise<void> {
    const keyEnd = key.slice(-8);
    const keyId = `key_${keyEnd}`;
    const rateLimitedUntil = Timestamp.fromMillis(Date.now() + (12 * 60 * 60 * 1000)); // 12 hours
    
    try {
      const updates = {
        status: 'rate_limited',
        lastError: errorMessage || 'Rate limited',
        errorCount: (this.keysCache.get(key)?.errorCount || 0) + 1,
        rateLimitedUntil,
        updatedAt: Timestamp.now()
      };
      
      await updateDoc(doc(db, COLLECTION_NAME, keyId), updates);
      
      // Update cache
      const cachedRecord = this.keysCache.get(key);
      if (cachedRecord) {
        this.keysCache.set(key, { ...cachedRecord, ...updates });
      }
} catch (error) {
}
  }

  // Mark key as having insufficient credit
  async markKeyInsufficientCredit(key: string, errorMessage?: string): Promise<void> {
    const keyEnd = key.slice(-8);
    const keyId = `key_${keyEnd}`;
    
    try {
      const updates = {
        status: 'insufficient_credit',
        lastError: errorMessage || 'Insufficient credit',
        errorCount: (this.keysCache.get(key)?.errorCount || 0) + 1,
        updatedAt: Timestamp.now()
      };
      
      await updateDoc(doc(db, COLLECTION_NAME, keyId), updates);
      
      // Update cache
      const cachedRecord = this.keysCache.get(key);
      if (cachedRecord) {
        this.keysCache.set(key, { ...cachedRecord, ...updates });
      }
} catch (error) {
}
  }

  // Mark key as invalid
  async markKeyInvalid(key: string, errorMessage?: string): Promise<void> {
    const keyEnd = key.slice(-8);
    const keyId = `key_${keyEnd}`;
    
    try {
      const updates = {
        status: 'invalid',
        lastError: errorMessage || 'Invalid key',
        errorCount: (this.keysCache.get(key)?.errorCount || 0) + 1,
        updatedAt: Timestamp.now()
      };
      
      await updateDoc(doc(db, COLLECTION_NAME, keyId), updates);
      
      // Update cache
      const cachedRecord = this.keysCache.get(key);
      if (cachedRecord) {
        this.keysCache.set(key, { ...cachedRecord, ...updates });
      }
} catch (error) {
}
  }

  // Update key status (generic)
  async updateKeyStatus(key: string, status: ApiKeyRecord['status']): Promise<void> {
    const keyEnd = key.slice(-8);
    const keyId = `key_${keyEnd}`;
    
    try {
      const updates = {
        status,
        updatedAt: Timestamp.now()
      };
      
      await updateDoc(doc(db, COLLECTION_NAME, keyId), updates);
      
      // Update cache
      const cachedRecord = this.keysCache.get(key);
      if (cachedRecord) {
        this.keysCache.set(key, { ...cachedRecord, ...updates });
      }
} catch (error) {
}
  }

  // Get all key records for admin dashboard
  async getAllKeyRecords(): Promise<ApiKeyRecord[]> {
    try {
      const keysRef = collection(db, COLLECTION_NAME);
      const snapshot = await getDocs(keysRef);
      
      const records: ApiKeyRecord[] = [];
      snapshot.forEach(doc => {
        records.push(doc.data() as ApiKeyRecord);
      });
      
      // Sort by creation date (newest first)
      return records.sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());
    } catch (error) {
return [];
    }
  }

  // Clear all rate limits (admin function)
  async clearAllRateLimits(): Promise<void> {
for (const [key, record] of this.keysCache) {
      if (record.status === 'rate_limited') {
        await this.updateKeyStatus(key, 'active');
      }
    }
}

  // Get key status for a specific key
  getKeyStatus(key: string): ApiKeyRecord | undefined {
    return this.keysCache.get(key);
  }
}

export default ApiKeyManager;

