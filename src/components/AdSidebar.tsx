import React from 'react';
import { isProductionEnvironment } from '@/utils/seoConfig';

interface AdSidebarProps {
  className?: string;
  showLabel?: boolean;
  sticky?: boolean;
}

/**
 * Sidebar Ad Component (300x250 or 300x600)
 * Best for: Right sidebar on blog pages, article pages
 * Features: Sticky on scroll for maximum visibility
 * Production-only: Shows real ads on qpcreator.com, placeholders elsewhere
 */
export default function AdSidebar({ 
  className = '', 
  showLabel = true,
  sticky = true
}: AdSidebarProps) {
  const isProduction = isProductionEnvironment();
  
  const containerClass = sticky ? 'sticky top-4' : '';

  if (!isProduction) {
    // Development: Show placeholder
    return (
      <div className={`w-full max-w-sm mx-auto lg:mx-0 ${containerClass} ${className}`}>
        <div className="bg-blue-100 border-2 border-blue-400 rounded-lg p-4 text-center">
          <p className="text-blue-600 text-sm font-semibold">
            📊 Ad Placeholder: Sidebar (300x250)
          </p>
          <p className="text-blue-500 text-xs mt-2">
            {sticky ? '📌 Sticky on scroll' : 'Static'}
          </p>
          <p className="text-blue-500 text-xs mt-1">Production: Real Google Ads will display here</p>
        </div>
      </div>
    );
  }

  // Production: Show real ads
  return (
    <div className={`w-full max-w-sm mx-auto lg:mx-0 ${containerClass} ${className}`}>
      {showLabel && (
        <p className="text-xs text-gray-400 mb-2 uppercase tracking-widest font-medium">
          Advertisement
        </p>
      )}
      <div className="bg-gray-50 rounded-lg border border-gray-200 overflow-hidden">
        <ins 
          className="adsbygoogle"
          style={{ 
            display: 'block',
            minWidth: '300px',
            minHeight: '250px'
          }}
          data-ad-client="ca-pub-3831093012776910"
          data-ad-slot="sidebar-300x250"
          data-ad-format="vertical"
          data-full-width-responsive="false"
        />
      </div>
    </div>
  );
}

