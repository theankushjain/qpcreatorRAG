import React from 'react';
import { isProductionEnvironment } from '@/utils/seoConfig';

interface AdInlineProps {
  className?: string;
  showLabel?: boolean;
  size?: 'small' | 'large'; // small: 728x90, large: 600x400
}

/**
 * Inline Ad Component (728x90 or 600x400)
 * Best for: Between content sections, creating natural reading breaks
 * Production-only: Shows real ads on qpcreator.com, placeholders elsewhere
 */
export default function AdInline({
  className = '',
  showLabel = true,
  size = 'large'
}: AdInlineProps) {
  const isProduction = isProductionEnvironment();
  const slotId = size === 'small' ? 'inline-728x90' : 'inline-600x400';
  const minHeight = size === 'small' ? '90px' : '400px';

  if (!isProduction) {
    // Development: Show placeholder
    return (
      <div className={`my-8 py-4 border-y border-gray-200 ${className}`}>
        <div className="flex justify-center">
          <div className="bg-blue-100 border-2 border-blue-400 rounded-lg p-4 text-center w-full max-w-2xl">
            <p className="text-blue-600 text-sm font-semibold">
              📊 Ad Placeholder: Inline ({size === 'small' ? '728x90' : '600x400'})
            </p>
            <p className="text-blue-500 text-xs mt-1">Natural reading break placement</p>
            <p className="text-blue-500 text-xs mt-1">Production: Real Google Ads will display here</p>
          </div>
        </div>
      </div>
    );
  }

  // Production: Show real ads with fallback placeholder
  return (
    <div className={`my-8 py-4 border-y border-gray-200 ${className}`}>
      {showLabel && (
        <p className="text-xs text-gray-400 mb-3 uppercase tracking-widest font-medium text-center">
          Advertisement
        </p>
      )}
      <div className="flex justify-center">
        <div className="bg-gray-50 rounded-lg border border-gray-200 overflow-hidden relative" style={{ minHeight: minHeight, width: '100%', maxWidth: size === 'small' ? '728px' : '600px' }}>
          {/* Placeholder that shows until AdSense loads */}
          <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 border border-gray-200">
            <div className="text-center px-4">
              <p className="text-gray-400 text-sm font-medium">Advertisement Space</p>
              <p className="text-gray-300 text-xs mt-1">Sponsored content will appear here</p>
            </div>
          </div>
          {/* Real AdSense ad - will overlay placeholder when loaded */}
          <ins
            className="adsbygoogle"
            style={{
              display: 'block',
              minHeight: minHeight,
              width: '100%',
              maxWidth: size === 'small' ? '728px' : '600px',
              position: 'relative',
              zIndex: 10
            }}
            data-ad-client="ca-pub-3831093012776910"
            data-ad-slot={slotId}
            data-ad-format={size === 'small' ? 'horizontal' : 'auto'}
            data-full-width-responsive="true"
          />
        </div>
      </div>
    </div>
  );
}

