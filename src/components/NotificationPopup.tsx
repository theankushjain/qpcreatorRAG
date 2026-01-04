import React, { useEffect } from 'react';
import { X, CheckCircle, AlertTriangle } from 'lucide-react';

interface NotificationPopupProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  message: string;
  type: 'success' | 'error';
  autoCloseDelay?: number;
}

const NotificationPopup: React.FC<NotificationPopupProps> = ({
  isOpen,
  onClose,
  title,
  message,
  type,
  autoCloseDelay = 3000 // Auto close after 3 seconds by default
}) => {
  useEffect(() => {
    if (isOpen && autoCloseDelay > 0) {
      const timer = setTimeout(onClose, autoCloseDelay);
      return () => clearTimeout(timer);
    }
  }, [isOpen, autoCloseDelay, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 flex items-start justify-center z-50 pt-16 px-4">
      <div className={`flex items-center p-4 rounded-lg shadow-lg max-w-md w-full ${
        type === 'success' ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
      }`}>
        <div className="flex-shrink-0 mr-3">
          {type === 'success' ? (
            <CheckCircle className="w-5 h-5 text-green-600" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-red-600" />
          )}
        </div>
        <div className="flex-1">
          <h3 className={`font-semibold text-sm ${
            type === 'success' ? 'text-green-800' : 'text-red-800'
          }`}>
            {title}
          </h3>
          <p className={`text-sm mt-1 ${
            type === 'success' ? 'text-green-700' : 'text-red-700'
          }`}>
            {message}
          </p>
        </div>
        <button
          onClick={onClose}
          className={`flex-shrink-0 ml-3 p-1 rounded-full transition-colors ${
            type === 'success' 
              ? 'text-green-500 hover:text-green-700' 
              : 'text-red-500 hover:text-red-700'
          }`}
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default NotificationPopup;

