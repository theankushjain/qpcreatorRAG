import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, ChevronUp, X as XIcon } from 'lucide-react';

interface DropdownFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder?: string;
  className?: string;
  editable?: boolean;
  disabled?: boolean;
}

const DropdownField: React.FC<DropdownFieldProps> = ({
  label,
  value,
  onChange,
  options,
  placeholder = "Select an option...",
  className = "",
  editable = false,
  disabled = false
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [showOtherInput, setShowOtherInput] = useState(false);
  const [otherValue, setOtherValue] = useState('');
  const [filteredOptions, setFilteredOptions] = useState<string[]>(options);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Check if current value is not in the predefined options
  useEffect(() => {
    if (value && !options.includes(value)) {
      setShowOtherInput(true);
      setOtherValue(value);
    }
  }, [value, options]);

  // Filter options based on current value (only for editable fields)
  useEffect(() => {
    // Only filter if editable and user is typing
    if (editable && value && value.trim() && isOpen) {
      const filtered = options.filter(option => 
        option.toLowerCase().includes(value.toLowerCase())
      );
      setFilteredOptions(filtered);
    } else {
      setFilteredOptions(options);
    }
  }, [value, options, editable, isOpen]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Prevent page scroll when dropdown is open (but allow dropdown scroll)
  useEffect(() => {
    if (isOpen) {
      // Save current scroll position
      const scrollY = window.scrollY;
      
      // On mobile, prevent body scroll but allow dropdown scroll
      if (window.innerWidth <= 768) {
        // Mobile: Don't freeze the page, just prevent background scroll
        document.body.style.overflow = 'hidden';
        document.body.style.position = 'fixed';
        document.body.style.top = `-${scrollY}px`;
        document.body.style.width = '100%';
      } else {
        // Desktop: Prevent page scrolling
        document.body.classList.add('dropdown-open');
        document.body.style.overflow = 'hidden';
        document.body.style.position = 'fixed';
        document.body.style.top = `-${scrollY}px`;
        document.body.style.width = '100%';
      }
      
      // Special handling for Time Duration dropdown
      if (className === 'time-duration-dropdown') {
        // Add a small delay to ensure the dropdown is fully rendered
        setTimeout(() => {
          const currentScrollY = window.scrollY;
          if (currentScrollY !== scrollY) {
            document.body.style.top = `-${scrollY}px`;
          }
        }, 0);
      }
    } else {
      // Get the scroll position from the top style
      const scrollY = document.body.style.top;
      
      // Restore page scrolling
      document.body.classList.remove('dropdown-open');
      document.body.style.overflow = '';
      document.body.style.position = '';
      document.body.style.top = '';
      document.body.style.width = '';
      
      // Restore scroll position
      if (scrollY) {
        window.scrollTo(0, parseInt(scrollY || '0') * -1);
      }
    }

    // Cleanup on unmount
    return () => {
      const scrollY = document.body.style.top;
      document.body.classList.remove('dropdown-open');
      document.body.style.overflow = '';
      document.body.style.position = '';
      document.body.style.top = '';
      document.body.style.width = '';
      
      if (scrollY) {
        window.scrollTo(0, parseInt(scrollY || '0') * -1);
      }
    };
  }, [isOpen, className]);

  const handleOptionSelect = (option: string) => {
    if (option === 'Other') {
      setShowOtherInput(true);
      setIsOpen(false);
      setOtherValue(value && !options.includes(value) ? value : '');
    } else {
      setShowOtherInput(false);
      onChange(option);
      setIsOpen(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    onChange(newValue);
    
    // Show dropdown when typing
    if (newValue.trim()) {
      setIsOpen(true);
    }
  };

  const handleInputFocus = () => {
    setIsOpen(true);
  };

  const handleDropdownToggle = () => {
    if (!isOpen) {
      // When opening dropdown, show all options (reset filtering)
      setFilteredOptions(options);
      setSelectedIndex(-1);
    }
    setIsOpen(!isOpen);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleDropdownToggle();
      }
      return;
    }

    const availableOptions = filteredOptions.filter(option => option !== 'Other');
    const totalOptions = availableOptions.length + 1; // +1 for "Custom (Other)"
    
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => 
          prev < totalOptions - 1 ? prev + 1 : 0
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => 
          prev > 0 ? prev - 1 : totalOptions - 1
        );
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0 && selectedIndex < availableOptions.length) {
          onChange(availableOptions[selectedIndex]);
          setIsOpen(false);
          setSelectedIndex(-1);
        } else if (selectedIndex === availableOptions.length) {
          // "Custom (Other)" option selected
          handleOptionSelect('Other');
        }
        break;
      case 'Escape':
        e.preventDefault();
        setIsOpen(false);
        setSelectedIndex(-1);
        break;
    }
  };

  const handleOtherInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setOtherValue(newValue);
    onChange(newValue);
  };

  const handleOtherInputBlur = () => {
    if (!otherValue.trim()) {
      setShowOtherInput(false);
      onChange('');
    }
  };

  const displayValue = showOtherInput ? otherValue : value;

  // For editable fields (like class), show dropdown with "Custom (Other)" option
  if (editable && className === 'editable-dropdown') {
    return (
      <div className={className}>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          {label}
        </label>
        <div className="relative" ref={dropdownRef}>
          {showOtherInput ? (
            <div className="relative">
              <input
                type="text"
                value={otherValue}
                onChange={handleOtherInputChange}
                onBlur={handleOtherInputBlur}
                placeholder="Enter custom value..."
                className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                autoFocus
              />
              <button
                onClick={() => setShowOtherInput(false)}
                className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                ×
              </button>
            </div>
          ) : (
            <div className="relative">
              <button
                type="button"
                onClick={handleDropdownToggle}
                onKeyDown={handleKeyDown}
                className="w-full px-4 pr-12 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white text-left flex items-center justify-between hover:border-blue-300"
                tabIndex={0}
                disabled={disabled}
              >
                <span className={value ? 'text-gray-900' : 'text-gray-500'}>
                  {value || placeholder}
                </span>
                {!value && (
                  isOpen ? (
                    <ChevronUp className="w-4 h-4 text-gray-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-gray-400" />
                  )
                )}
              </button>
              {/* Clear (×) button to deselect current option */}
              {!disabled && value && (
                <button
                  type="button"
                  aria-label="Clear selection"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setShowOtherInput(false);
                    setOtherValue('');
                    onChange('');
                    setIsOpen(false);
                  }}
                  className="absolute right-8 top-1/2 -translate-y-1/2 z-10 text-gray-400 hover:text-gray-600 px-1 leading-none"
                >
                  <XIcon className="w-4 h-4" />
                </button>
              )}
              
              {isOpen && (
                <div 
                  ref={listRef}
                  data-dropdown-list="true"
                  className="absolute z-50 w-full top-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg"
              style={{ 
                WebkitOverflowScrolling: 'touch', 
                touchAction: 'pan-y',
                    transform: 'translateZ(0)',
                    willChange: 'scroll-position',
                    maxHeight: '180px',
                    overflowY: 'auto' as const,
                    height: 'auto'
                  }}
                  onTouchMove={(e) => {
                    // Allow touch scrolling within the dropdown
                    e.stopPropagation();
                  }}
                >
                  {/* Predefined options */}
                  {filteredOptions.filter(option => option !== 'Other').map((option, index) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => {
                        onChange(option);
                        setIsOpen(false);
                        setSelectedIndex(-1);
                      }}
                      className={`w-full px-4 py-3 text-left hover:bg-blue-50 transition-colors ${
                        index === 0 ? 'rounded-t-lg' : ''
                      } ${
                        index === filteredOptions.filter(opt => opt !== 'Other').length - 1 ? 'rounded-b-lg' : ''
                      } ${
                        value === option ? 'bg-blue-100 text-blue-700' : 
                        selectedIndex === index ? 'bg-blue-50 text-blue-700' : 'text-gray-700'
                      }`}
                      style={{ touchAction: 'manipulation' }}
                    >
                      {option}
                    </button>
                  ))}
                  
                  {/* Custom (Other) option */}
                  <button
                    type="button"
                    onClick={() => handleOptionSelect('Other')}
                    className="w-full px-4 py-3 text-left hover:bg-blue-50 transition-colors border-t border-gray-200 text-gray-700 hover:text-blue-700"
                    style={{ touchAction: 'manipulation' }}
                  >
                    Custom (Other)
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={className}>
      <label className="block text-sm font-semibold text-gray-700 mb-2">
        {label}
      </label>
      
      {showOtherInput ? (
        <div className="relative">
          <input
            type="text"
            value={otherValue}
            onChange={handleOtherInputChange}
            onBlur={handleOtherInputBlur}
            placeholder="Enter custom value..."
            className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            autoFocus
          />
          <button
            onClick={() => setShowOtherInput(false)}
            className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
          >
            ×
          </button>
        </div>
      ) : (
        <div className="relative" ref={dropdownRef}>
           <button
             type="button"
             onClick={handleDropdownToggle}
             onKeyDown={handleKeyDown}
             className="w-full px-4 pr-12 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white text-left flex items-center justify-between hover:border-blue-300"
             tabIndex={0}
           >
            <span className={displayValue ? 'text-gray-900' : 'text-gray-500'}>
              {displayValue || placeholder}
            </span>
            {!displayValue && (
              isOpen ? (
                <ChevronUp className="w-4 h-4 text-gray-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-gray-400" />
              )
            )}
          </button>
          {/* Clear (×) button to deselect current option */}
          {displayValue && (
            <button
              type="button"
              aria-label="Clear selection"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setShowOtherInput(false);
                setOtherValue('');
                onChange('');
                setIsOpen(false);
              }}
              className="absolute right-8 top-1/2 -translate-y-1/2 z-10 text-gray-400 hover:text-gray-600 px-1 leading-none"
            >
              <XIcon className="w-4 h-4" />
            </button>
          )}
          
          {isOpen && (
            <div 
              ref={listRef}
              data-dropdown-list="true"
              className="absolute z-50 w-full top-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg"
              style={{ 
                WebkitOverflowScrolling: 'touch', 
                touchAction: 'pan-y',
                transform: 'translateZ(0)',
                willChange: 'scroll-position',
                maxHeight: '180px',
                overflowY: 'auto' as const,
                height: 'auto'
              }}
              onTouchMove={(e) => {
                // Allow touch scrolling within the dropdown
                e.stopPropagation();
              }}
            >
               {/* Predefined options */}
               {filteredOptions.filter(option => option !== 'Other').map((option, index) => (
                 <button
                   key={option}
                   type="button"
                   onClick={() => handleOptionSelect(option)}
                   className={`w-full px-4 py-3 text-left hover:bg-blue-50 transition-colors ${
                     index === 0 ? 'rounded-t-lg' : ''
                   } ${
                     index === filteredOptions.filter(opt => opt !== 'Other').length - 1 ? 'rounded-b-lg' : ''
                   } ${
                     value === option ? 'bg-blue-100 text-blue-700' : 
                     selectedIndex === index ? 'bg-blue-50 text-blue-700' : 'text-gray-700'
                   }`}
                   style={{ touchAction: 'manipulation' }}
                 >
                   {option}
                 </button>
               ))}
               
               {/* Custom (Other) option */}
               <button
                 type="button"
                 onClick={() => handleOptionSelect('Other')}
                 className={`w-full px-4 py-3 text-left hover:bg-blue-50 transition-colors border-t border-gray-200 ${
                   selectedIndex === filteredOptions.filter(opt => opt !== 'Other').length ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:text-blue-700'
                 }`}
                 style={{ touchAction: 'manipulation' }}
               >
                 Custom (Other)
               </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default DropdownField;

