import React, { useState, useEffect } from 'react';
import { 
  Key, 
  CheckCircle, 
  XCircle, 
  AlertCircle, 
  RefreshCw, 
  Clock,
  Shield,
  Zap,
  Database
} from 'lucide-react';

interface ApiKeyStatus {
  keyEnd: string;
  status: number;
  ok: boolean;
  error?: string;
  lastChecked?: string;
}

interface ApiKeyCheckerProps {
  className?: string;
}

const ApiKeyStatusChecker: React.FC<ApiKeyCheckerProps> = ({ className = '' }) => {
  const [keyStatuses, setKeyStatuses] = useState<ApiKeyStatus[]>([]);
  const [loading, setLoading] = useState(false);
  const [lastChecked, setLastChecked] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [clearingLimits, setClearingLimits] = useState(false);
  const [dbKeyStatuses, setDbKeyStatuses] = useState<any[]>([]);
  const [showDbStatus, setShowDbStatus] = useState(true); // Show DB status by default
  const [dbLoading, setDbLoading] = useState(false);
  const [testingKeys, setTestingKeys] = useState(false);
  const [testResults, setTestResults] = useState<any[]>([]);
  const [simulatingNoKeys, setSimulatingNoKeys] = useState(false);

  const checkApiKeys = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const apiBaseUrl = import.meta.env.DEV ? 'http://localhost:8080' : '';

      
      const response = await fetch(`${apiBaseUrl}/api/check-keys`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        mode: 'cors',
        credentials: 'omit'
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      
      if (data.success && data.results) {
        const now = new Date();
        const checkedTime = now.toLocaleTimeString('en-US', { 
          hour12: true, 
          hour: '2-digit', 
          minute: '2-digit',
          second: '2-digit'
        });
        
        setKeyStatuses(data.results);
        setLastChecked(checkedTime);
      } else {
        throw new Error(data.error || 'Failed to check API keys');
      }
  } catch (err) {
// Retry logic for network errors
    const msg = err instanceof Error ? err.message : String(err || '');
    if (msg.includes('Failed to fetch') || msg.includes('NetworkError')) {

        setTimeout(() => {
          checkApiKeys();
        }, 2000);
        return;
      }
      
  setError(err instanceof Error ? err.message : 'Unknown error occurred');
    } finally {
      setLoading(false);
    }
  };

  const simulateNoKeys = async () => {
    if (!window.confirm('Simulate no active keys by rate-limiting all keys for ~12 hours? You can clear later with "Clear Rate Limits".')) {
      return;
    }
    setSimulatingNoKeys(true);
    setError(null);
    try {
      const apiBaseUrl = import.meta.env.DEV ? 'http://localhost:8080' : '';
      const response = await fetch(`${apiBaseUrl}/api/rate-limit-all-keys`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        mode: 'cors',
        credentials: 'omit',
        body: JSON.stringify({})
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      await checkDbKeyStatus();
      await checkApiKeys();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error occurred');
    } finally {
      setSimulatingNoKeys(false);
    }
  };

  useEffect(() => {
    // Add a small delay to ensure the page is fully loaded before making API calls
    const timer = setTimeout(() => {

      checkApiKeys();
      checkDbKeyStatus();
    }, 1000); // 1 second delay
    
    return () => clearTimeout(timer);
  }, []);

  const clearRateLimits = async () => {
    setClearingLimits(true);
    setError(null);
    
    try {
      const apiBaseUrl = import.meta.env.DEV ? 'http://localhost:8080' : '';
      const response = await fetch(`${apiBaseUrl}/api/clear-rate-limits`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      
      if (data.success) {
        // Refresh both key statuses after clearing limits
        await checkApiKeys();
        await checkDbKeyStatus();
      } else {
        throw new Error(data.error || 'Failed to clear rate limits');
      }
    } catch (err) {

      setError(err instanceof Error ? err.message : 'Unknown error occurred');
    } finally {
      setClearingLimits(false);
    }
  };

  const checkDbKeyStatus = async () => {
    setDbLoading(true);
    setError(null);
    
    try {
      const apiBaseUrl = import.meta.env.DEV ? 'http://localhost:8080' : '';

      
      const response = await fetch(`${apiBaseUrl}/api/db-key-status`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        mode: 'cors',
        credentials: 'omit'
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      
      if (data.success && data.records) {
        setDbKeyStatuses(data.records);
        const now = new Date();
        const checkedTime = now.toLocaleTimeString('en-US', { 
          hour12: true, 
          hour: '2-digit', 
          minute: '2-digit',
          second: '2-digit'
        });
        setLastChecked(checkedTime);
      } else {
        throw new Error(data.error || 'Failed to fetch database key status');
      }
  } catch (err) {
// Retry logic for network errors
    const msg = err instanceof Error ? err.message : String(err || '');
    if (msg.includes('Failed to fetch') || msg.includes('NetworkError')) {

        setTimeout(() => {
          checkDbKeyStatus();
        }, 2000);
        return;
      }
      
      setError(err instanceof Error ? err.message : 'Unknown error occurred');
    } finally {
      setDbLoading(false);
    }
  };

  const testAllApiKeys = async () => {
    setTestingKeys(true);
    setError(null);
    setTestResults([]);
    
    try {
      const apiBaseUrl = import.meta.env.DEV ? 'http://localhost:8080' : '';

      
      const response = await fetch(`${apiBaseUrl}/api/test-all-keys`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        mode: 'cors',
        credentials: 'omit'
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      
      if (data.success && data.results) {
        setTestResults(data.results);

        
        // Refresh the database status to show updated results
        await checkDbKeyStatus();
      } else {
        throw new Error(data.error || 'Failed to test API keys');
      }
    } catch (err) {

      setError(err instanceof Error ? err.message : 'Unknown error occurred');
    } finally {
      setTestingKeys(false);
    }
  };

  const getStatusIcon = (status: ApiKeyStatus) => {
    if (status.ok) {
      return <CheckCircle className="w-4 h-4 text-green-500" />;
    } else if (status.status === 401 || status.status === 403) {
      return <XCircle className="w-4 h-4 text-red-500" />;
    } else if (status.status === 402) {
      return <AlertCircle className="w-4 h-4 text-yellow-500" />;
    } else {
      return <XCircle className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusText = (status: ApiKeyStatus) => {
    if (status.ok) {
      return 'Active';
    } else if (status.status === 401 || status.status === 403) {
      return 'Invalid Key';
    } else if (status.status === 402) {
      return 'Insufficient Credit';
    } else if (status.status === 429) {
      return 'Rate Limited';
    } else {
      return `Error ${status.status}`;
    }
  };

  const getStatusColor = (status: ApiKeyStatus) => {
    if (status.ok) {
      return 'text-green-600 bg-green-50 border-green-200';
    } else if (status.status === 401 || status.status === 403) {
      return 'text-red-600 bg-red-50 border-red-200';
    } else if (status.status === 402) {
      return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    } else if (status.status === 429) {
      return 'text-orange-600 bg-orange-50 border-orange-200';
    } else {
      return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getDbStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'rate_limited':
        return <Clock className="w-4 h-4 text-orange-500" />;
      case 'insufficient_credit':
        return <AlertCircle className="w-4 h-4 text-yellow-500" />;
      case 'invalid':
        return <XCircle className="w-4 h-4 text-red-500" />;
      case 'error':
        return <XCircle className="w-4 h-4 text-gray-400" />;
      default:
        return <XCircle className="w-4 h-4 text-gray-400" />;
    }
  };

  const getDbStatusText = (status: string) => {
    switch (status) {
      case 'active':
        return 'Active';
      case 'rate_limited':
        return 'Rate Limited';
      case 'insufficient_credit':
        return 'No Credit';
      case 'invalid':
        return 'Invalid';
      case 'error':
        return 'Error';
      default:
        return 'Unknown';
    }
  };

  const getDbStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'rate_limited':
        return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'insufficient_credit':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'invalid':
        return 'text-red-600 bg-red-50 border-red-200';
      case 'error':
        return 'text-gray-600 bg-gray-50 border-gray-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const activeKeys = keyStatuses.filter(k => k.ok).length;
  const totalKeys = keyStatuses.length;
  const priorityKeys = keyStatuses.slice(0, 3); // First 3 are highest priority
  
  // Use database status for summary stats (shows actual database state)
  const dbActiveKeys = dbKeyStatuses.filter(k => k.status === 'active').length;
  const dbRateLimitedKeys = dbKeyStatuses.filter(k => k.status === 'rate_limited' && k.rateLimitedUntil && new Date(k.rateLimitedUntil) > new Date()).length;
  const dbInsufficientCreditKeys = dbKeyStatuses.filter(k => k.status === 'insufficient_credit').length;
  const dbInvalidKeys = dbKeyStatuses.filter(k => k.status === 'invalid').length;

  return (
    <div className={`bg-white rounded-lg shadow-sm border p-6 ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <Shield className="w-5 h-5 text-blue-600" />
          <h3 className="text-lg font-semibold text-gray-900">API Key Status</h3>
          </div>
        <div className="flex flex-col sm:flex-row gap-2 sm:gap-2">
          <button
            onClick={checkApiKeys}
            disabled={loading}
            className="flex items-center justify-center space-x-2 px-3 py-1.5 text-sm bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'Checking...' : 'Refresh'}</span>
          </button>
          <button
            onClick={clearRateLimits}
            disabled={clearingLimits || loading}
            className="flex items-center justify-center space-x-2 px-3 py-1.5 text-sm bg-orange-50 text-orange-600 rounded-lg hover:bg-orange-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw className={`w-4 h-4 ${clearingLimits ? 'animate-spin' : ''}`} />
            <span>{clearingLimits ? 'Clearing...' : 'Clear Rate Limits'}</span>
          </button>
          <button
            onClick={simulateNoKeys}
            disabled={simulatingNoKeys || loading || dbLoading}
            className="flex items-center justify-center space-x-2 px-3 py-1.5 text-sm bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw className={`w-4 h-4 ${simulatingNoKeys ? 'animate-spin' : ''}`} />
            <span>{simulatingNoKeys ? 'Simulating...' : 'Simulate No Keys'}</span>
          </button>
      <button
            onClick={checkDbKeyStatus}
            disabled={dbLoading}
            className="flex items-center justify-center space-x-2 px-3 py-1.5 text-sm bg-purple-50 text-purple-600 rounded-lg hover:bg-purple-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw className={`w-4 h-4 ${dbLoading ? 'animate-spin' : ''}`} />
            <span>{dbLoading ? 'Refreshing...' : 'Refresh DB Status'}</span>
      </button>
            <button
            onClick={testAllApiKeys}
            disabled={testingKeys || loading || dbLoading}
            className="flex items-center justify-center space-x-2 px-3 py-1.5 text-sm bg-green-50 text-green-600 rounded-lg hover:bg-green-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
            <RefreshCw className={`w-4 h-4 ${testingKeys ? 'animate-spin' : ''}`} />
            <span>{testingKeys ? 'Testing...' : 'Test All Keys'}</span>
            </button>
        </div>
          </div>

          {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-center space-x-2">
            <XCircle className="w-4 h-4 text-red-500" />
            <span className="text-sm text-red-600">{error}</span>
              </div>
                </div>
              )}

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
        <div className="text-center p-3 bg-green-50 rounded-lg border border-green-200">
          <div className="text-2xl font-bold text-green-600">{dbActiveKeys}</div>
          <div className="text-sm text-green-700">Active Keys</div>
        </div>
        <div className="text-center p-3 bg-orange-50 rounded-lg border border-orange-200">
          <div className="text-2xl font-bold text-orange-600">{dbRateLimitedKeys}</div>
          <div className="text-sm text-orange-700">Rate Limited</div>
        </div>
        <div className="text-center p-3 bg-yellow-50 rounded-lg border border-yellow-200">
          <div className="text-2xl font-bold text-yellow-600">{dbInsufficientCreditKeys}</div>
          <div className="text-sm text-yellow-700">No Credit</div>
        </div>
        <div className="text-center p-3 bg-red-50 rounded-lg border border-red-200">
          <div className="text-2xl font-bold text-red-600">{dbInvalidKeys}</div>
          <div className="text-sm text-red-700">Invalid</div>
        </div>
      </div>

      {/* Priority Keys Section */}
      {priorityKeys.length > 0 && (
        <div className="mb-6">
          <div className="flex items-center space-x-2 mb-3">
            <Zap className="w-4 h-4 text-yellow-500" />
            <h4 className="text-sm font-medium text-gray-900">Priority Keys (Highest Priority)</h4>
          </div>
          <div className="space-y-2">
            {priorityKeys.map((key, index) => (
              <div key={key.keyEnd} className="flex items-center justify-between p-3 rounded-lg border">
                <div className="flex items-center space-x-3">
                  {getStatusIcon(key)}
                  <div>
                    <div className="text-sm font-medium text-gray-900">
                      Key #{index + 1} (...{key.keyEnd})
                    </div>
                    <div className="text-xs text-gray-500">
                      {key.error || `Status: ${key.status}`}
                    </div>
                  </div>
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(key)}`}>
                  {getStatusText(key)}
                </span>
                  </div>
                ))}
              </div>
            </div>
          )}

      {/* All Keys Section */}
      {keyStatuses.length > 3 && (
        <div>
          <h4 className="text-sm font-medium text-gray-900 mb-3">All Keys ({keyStatuses.length - 3} additional)</h4>
          <div className="space-y-1 max-h-64 overflow-y-auto border border-gray-200 rounded-lg p-2">
            {keyStatuses.slice(3).map((key, index) => (
              <div key={key.keyEnd} className="flex items-center justify-between p-2 rounded-md hover:bg-gray-50 transition-colors">
                <div className="flex items-center space-x-2">
                  {getStatusIcon(key)}
                  <div className="text-sm text-gray-700">
                    Key #{index + 4} (...{key.keyEnd})
                  </div>
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(key)}`}>
                  {getStatusText(key)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Test Results Section */}
      {testResults.length > 0 && (
        <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
          <div className="flex items-center space-x-2 mb-3">
            <CheckCircle className="w-4 h-4 text-green-600" />
            <h4 className="text-sm font-medium text-green-900">API Key Test Results</h4>
          </div>
          
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {testResults.map((result, index) => (
              <div key={result.keyEnd} className="flex items-center justify-between p-3 bg-white rounded-lg border shadow-sm">
                <div className="flex items-center space-x-3">
                  {getDbStatusIcon(result.status)}
                  <div>
                    <div className="text-sm font-medium text-gray-900">
                      Key #{index + 1} (...{result.keyEnd})
                    </div>
                    <div className="text-xs text-gray-500">
                      Test completed: {result.testCompleted ? 'Yes' : 'No'} | 
                      Response time: {result.responseTime}ms
                    </div>
                    {result.error && (
                      <div className="text-xs text-red-500 mt-1">
                        Error: {result.error}
                      </div>
                    )}
                  </div>
                </div>
                <div className="text-right">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getDbStatusColor(result.status)}`}>
                    {getDbStatusText(result.status)}
                  </span>
                  <div className="text-xs text-gray-500 mt-1">
                    Status Code: {result.statusCode}
                  </div>
                </div>
              </div>
            ))}
          </div>
            </div>
          )}

      {/* Database Key Status - Primary View */}
      <div className="mt-6 p-4 bg-purple-50 border border-purple-200 rounded-lg">
        <div className="flex items-center space-x-2 mb-3">
          <Database className="w-4 h-4 text-purple-600" />
          <h4 className="text-sm font-medium text-purple-900">Firestore Database Status (Real-time)</h4>
        </div>
        
        {dbKeyStatuses.length > 0 ? (
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {dbKeyStatuses.map((record, index) => (
              <div key={record.id} className="flex items-center justify-between p-3 bg-white rounded-lg border shadow-sm">
                <div className="flex items-center space-x-3">
                  {getDbStatusIcon(record.status)}
                  <div>
                    <div className="text-sm font-medium text-gray-900">
                      Key #{index + 1} (...{record.keyEnd})
                    </div>
                    <div className="text-xs text-gray-500">
                      Errors: {record.errorCount} | Last used: {record.lastUsed ? 
                        (record.lastUsed.toMillis ? 
                          new Date(record.lastUsed.toMillis()).toLocaleString() : 
                          new Date(record.lastUsed).toLocaleString()
                        ) : 'Never'}
                    </div>
                    {record.lastError && (
                      <div className="text-xs text-red-500 mt-1">
                        Last error: {record.lastError}
                      </div>
                    )}
                  </div>
                    </div>
                    <div className="text-right">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getDbStatusColor(record.status)}`}>
                    {getDbStatusText(record.status)}
                  </span>
                  {record.rateLimitedUntil && (
                    <div className="text-xs text-gray-500 mt-1">
                      Until: {record.rateLimitedUntil.toMillis ? 
                        new Date(record.rateLimitedUntil.toMillis()).toLocaleString() : 
                        new Date(record.rateLimitedUntil).toLocaleString()}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
        ) : (
          <div className="text-center py-4 text-gray-500">
            <Database className="w-8 h-8 mx-auto mb-2 text-gray-300" />
            <p>No database records found</p>
            </div>
          )}
      </div>

      {/* Last Checked Time */}
      {lastChecked && (
        <div className="mt-4 pt-3 border-t border-gray-200">
          <div className="flex items-center space-x-2 text-xs text-gray-500">
            <Clock className="w-3 h-3" />
            <span>Last checked: {lastChecked}</span>
          </div>
        </div>
      )}

      {/* Info Note */}
      <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
        <div className="flex items-start space-x-2">
          <Key className="w-4 h-4 text-blue-500 mt-0.5" />
          <div className="text-xs text-blue-700">
            <p className="font-medium mb-1">Firestore Key Management Information:</p>
            <ul className="space-y-1 text-blue-600">
              <li>• All key statuses are stored in your Firestore database</li>
              <li>• Rate-limited keys are automatically blocked for 12 hours</li>
              <li>• Keys automatically become active after 12 hours</li>
              <li>• Status updates in real-time from Firestore</li>
              <li>• Error tracking and usage statistics included</li>
              <li>• "Clear Rate Limits" resets all rate-limited keys immediately</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ApiKeyStatusChecker;

