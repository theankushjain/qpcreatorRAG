import React, { useEffect } from 'react';

interface AdPlaceholderProps {
  adSlot: string;
  adFormat?: 'auto' | 'rectangle' | 'vertical' | 'horizontal';
  fullWidth?: boolean;
  className?: string;
  minHeight?: string;
}

/**
 * Google AdSense Placeholder Component
 * 
 * This component displays ads in production (qpcreator.com)
 * In development, it shows a placeholder for design purposes
 * 
 * @param adSlot - Unique identifier for the ad unit (created in AdSense dashboard)
 * @param adFormat - Ad format type (default: 'auto')
 * @param fullWidth - Whether ad should be full width
 * @param className - Additional CSS classes
 * @param minHeight - Minimum height for placeholder (development)
 * 
 * @example
 * <AdPlaceholder 
 *   adSlot="form-wizard-bottom"
 *   adFormat="rectangle"
 *   className="my-4"
 *   minHeight="250px"
 * />
 */
const AdPlaceholder: React.FC<AdPlaceholderProps> = ({
  adSlot,
  adFormat = 'auto',
  fullWidth = false,
  className = '',
  minHeight = '250px'
}) => {
  const isProduction = window.location.hostname === 'qpcreator.com';
  const isStaging = window.location.hostname === 'staging.qpcreator.com';
  const showAds = isProduction || isStaging;

  useEffect(() => {
    // Only initialize ads if in production/staging and ads window object exists
    if (showAds && typeof window !== 'undefined' && (window as any).adsbygoogle) {
      try {
        ((window as any).adsbygoogle = (window as any).adsbygoogle || []).push({});
      } catch (error) {
        console.warn('AdSense initialization error:', error);
      }
    }
  }, [showAds]);

  // Production/Staging: Show actual ads
  if (showAds) {
    return (
      <div className={`${fullWidth ? 'w-full' : ''} ${className}`}>
        <ins
          className="adsbygoogle"
          style={{
            display: 'block',
            textAlign: 'center',
            minHeight: minHeight
          }}
          data-ad-client={`ca-pub-XXXXXXXXXXXXXXXXXX`} {/* Replace with your Publisher ID */}
          data-ad-slot={adSlot}
          data-ad-format={adFormat}
          data-full-width-responsive="true"
        ></ins>
      </div>
    );
  }

  // Development: Show placeholder
  return (
    <div
      className={`bg-gradient-to-r from-blue-100 to-indigo-100 border-2 border-dashed border-blue-400 rounded-lg flex items-center justify-center text-center p-4 ${className}`}
      style={{ minHeight }}
    >
      <div>
        <div className="text-blue-600 font-bold text-sm mb-1">📍 Ad Placeholder</div>
        <div className="text-blue-500 text-xs">
          Slot: <code className="bg-blue-50 px-2 py-1 rounded">{adSlot}</code>
        </div>
        <div className="text-blue-400 text-xs mt-1">
          Production only (qpcreator.com)
        </div>
      </div>
    </div>
  );
};

export default AdPlaceholder;

