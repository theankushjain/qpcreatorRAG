import React from 'react';
import { isProductionEnvironment } from '@/utils/seoConfig';

interface AdLeaderboardProps {
  className?: string;
  showLabel?: boolean;
}

/**
 * Leaderboard Ad Component (728x90 or 970x90)
 * Best for: After hero section, between content blocks, footer
 * Production-only: Shows real ads on qpcreator.com, placeholders elsewhere
 */
export default function AdLeaderboard({
  className = '',
  showLabel = true
}: AdLeaderboardProps) {
  const isProduction = isProductionEnvironment();

  if (!isProduction) {
    // Development: Show placeholder
    return (
      <div className={`flex justify-center my-6 py-4 ${className}`}>
        <div className="w-full max-w-2xl bg-blue-100 border-2 border-blue-400 rounded-lg p-4 text-center">
          <p className="text-blue-600 text-sm font-semibold">
            📊 Ad Placeholder: Leaderboard (728x90)
          </p>
          <p className="text-blue-500 text-xs mt-1">Production: Real Google Ads will display here</p>
        </div>
      </div>
    );
  }

  // Production: Show real ads with fallback placeholder
  return (
    <div className={`flex justify-center my-6 py-4 ${className}`}>
      <div className="w-full max-w-2xl">
        {showLabel && (
          <p className="text-xs text-gray-400 mb-2 uppercase tracking-widest font-medium">
            Advertisement
          </p>
        )}
        <div className="bg-gray-50 rounded-lg border border-gray-200 overflow-hidden relative" style={{ minHeight: '90px' }}>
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
              minHeight: '90px',
              position: 'relative',
              zIndex: 10
            }}
            data-ad-client="ca-pub-3831093012776910"
            data-ad-slot="leaderboard-728x90"
            data-ad-format="horizontal"
            data-full-width-responsive="false"
          />
        </div>
      </div>
    </div>
  );
}

