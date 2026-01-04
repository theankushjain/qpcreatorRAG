import React, { useState, useEffect, useRef } from 'react';
import './TopicsInput.css'; // Optional styling file

interface TopicsInputProps {
  value: string | string[];
  onChange: (value: string) => void;
  label?: string;
  placeholder?: string;
  aiGenerated?: boolean;
  dynamicOptions?: string[];
  disabled?: boolean;
}

const TopicsInput: React.FC<TopicsInputProps> = ({
  value,
  onChange,
  label = 'Topics/Chapters',
  placeholder = 'E.g. Algebra,Geometry,Trigonometry',
  aiGenerated = false,
  dynamicOptions = [],
  disabled = false
}) => {
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedValues, setSelectedValues] = useState<string[]>([]);
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customTopic, setCustomTopic] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);
  
  const wholeSyllabusOptions = [
    'Whole Syllabus CBSE',
    'Whole Syllabus NCERT'
  ];

  // Combine dynamic options with whole syllabus options
  const allOptions = [...wholeSyllabusOptions, ...dynamicOptions];

  // Update selectedValues when value prop changes
  useEffect(() => {
    const newSelectedValues = Array.isArray(value) 
      ? value 
      : (value ? value.split(',').map(item => item.trim()).filter(item => item.length > 0) : []);
    setSelectedValues(newSelectedValues);

  }, [value]);
  
  const isWholeSyllabusSelected = selectedValues.some(val => wholeSyllabusOptions.includes(val));

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleToggleOption = (option: string) => {

    
    let newValues: string[];
    
    if (selectedValues.includes(option)) {
      // Remove from selection
      newValues = selectedValues.filter(val => val !== option);

    } else {
      // Add to selection
      newValues = [...selectedValues, option];

    }
    
    // Update local state immediately
    setSelectedValues(newValues);
    
    // Convert back to string format for onChange
    const newValue = newValues.join(', ');

    onChange(newValue);
  };

  const handleCustomTopicSubmit = () => {
    if (customTopic.trim() && !selectedValues.includes(customTopic.trim())) {
      const newValues = [...selectedValues, customTopic.trim()];
      setSelectedValues(newValues);
      onChange(newValues.join(', '));
    }
    setCustomTopic('');
    setShowCustomInput(false);
  };

  const handleCustomTopicKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleCustomTopicSubmit();
    } else if (e.key === 'Escape') {
      setCustomTopic('');
      setShowCustomInput(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && showDropdown) {
      e.preventDefault();
      setShowDropdown(false);
    }
  };

  const handleDropdownToggle = () => {
    setShowDropdown(!showDropdown);
  };

  const handleDropdownMouseDown = (e: React.MouseEvent) => {
    // Only prevent default for the dropdown container, not for checkbox clicks
    if (e.target === e.currentTarget) {
      e.preventDefault();
    }
  };

  const getDisplayValue = () => {
    if (selectedValues.length === 0) return '';
    if (selectedValues.length === 1) return selectedValues[0];
    return `${selectedValues.length} topics selected`;
  };

  return (
    <div className="mb-4 relative" ref={dropdownRef}>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label}
      </label>
      <div className="relative">
        <button
          type="button"
          onClick={handleDropdownToggle}
          onKeyDown={handleKeyDown}
          className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-100 text-left flex items-center justify-between"
          tabIndex={0}
          disabled={disabled}
        >
          <span className={selectedValues.length > 0 ? 'text-gray-900' : 'text-gray-500'}>
            {getDisplayValue() || placeholder}
          </span>
          <svg
            className={`w-4 h-4 transition-all duration-300 ease-out ${showDropdown ? 'rotate-180 text-blue-500' : 'text-gray-400'}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
      </div>

      {/* Dropdown Menu */}
      {showDropdown && (
        <div 
          className="absolute z-10 w-full bg-white/95 backdrop-blur-sm border border-gray-200 rounded-md shadow-xl mt-1 max-h-60 flex flex-col"
          onMouseDown={handleDropdownMouseDown}
        >
          {/* Scrollable Topics List */}
          <div className="flex-1 overflow-y-auto">
            {allOptions.length === 0 ? (
              <div className="px-3 py-2 text-gray-500 text-sm">
                No topics found. Try adding a custom topic below.
              </div>
            ) : (
              allOptions.map((option) => {
                const isSelected = selectedValues.includes(option);
                return (
                  <div
                    key={option}
                    className="flex items-center px-3 py-2 hover:bg-gray-50 cursor-pointer"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleToggleOption(option);
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleToggleOption(option);
                      }}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleToggleOption(option);
                      }}
                      className="mr-3 h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded cursor-pointer"
                    />
                    <span className={`text-sm ${isSelected ? 'text-indigo-600 font-medium' : 'text-gray-700'}`}>
                      {option}
                    </span>
                  </div>
                );
              })
            )}
          </div>

          {/* Custom Topic Input - Moved to the end */}
          {showCustomInput ? (
            <div className="p-2 border-t border-gray-200 bg-blue-50">
              <div className="flex items-center space-x-2">
                <input
                  type="text"
                  value={customTopic}
                  onChange={(e) => setCustomTopic(e.target.value)}
                  onKeyDown={handleCustomTopicKeyDown}
                  placeholder="Enter custom topic..."
                  className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={handleCustomTopicSubmit}
                  className="px-3 py-2 text-sm bg-indigo-600 text-white rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  Add
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCustomTopic('');
                    setShowCustomInput(false);
                  }}
                  className="px-3 py-2 text-sm bg-gray-500 text-white rounded-md hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-gray-500"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="p-2 border-t border-gray-200">
              <button
                type="button"
                onClick={() => setShowCustomInput(true)}
                className="w-full px-3 py-2 text-sm text-indigo-600 hover:bg-indigo-50 rounded-md border border-indigo-200 hover:border-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                + Add Custom Topic
              </button>
            </div>
          )}
          
          {/* Fixed Done Button */}
          <div className="border-t border-gray-200 p-2 bg-white flex-shrink-0">
            <button
              type="button"
              onClick={() => setShowDropdown(false)}
              className="w-full px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-colors"
            >
              Done {selectedValues.length > 0 && `(${selectedValues.length} selected)`}
            </button>
          </div>
        </div>
      )}

      {/* Selected Topics Display */}
      {selectedValues.length > 0 && !showDropdown && (
        <div className="mt-2">
          <div className="flex flex-wrap gap-1">
            {selectedValues.map((topic, index) => (
              <span
                key={index}
                className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800"
              >
                {topic}
                <button
                  type="button"
                  onClick={() => handleToggleOption(topic)}
                  className="ml-1 inline-flex items-center justify-center w-4 h-4 rounded-full hover:bg-indigo-200"
                  disabled={disabled}
                >
                  <svg className="w-2 h-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </button>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default TopicsInput;

