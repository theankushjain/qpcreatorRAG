/**
 * Google AdSense Configuration
 * 
 * Publisher ID: ca-pub-3831093012776910
 * 
 * This file defines all ad slots for your application
 * Each ad slot will be created in your Google AdSense dashboard
 * and should be linked here with its ID
 */

export const PUBLISHER_ID = 'ca-pub-3831093012776910';

export const AD_SLOTS = {
  // Form Wizard / Paper Generation Area
  FORM_WIZARD_BELOW_CONFIG: 'form-wizard-config',
  FORM_WIZARD_BELOW_SETTINGS: 'form-wizard-settings',
  FORM_WIZARD_BEFORE_GENERATE: 'form-wizard-generate',

  // Loading/Generation Screen
  LOADING_SCREEN_CENTER: 'loading-screen-center',
  GENERATION_PROGRESS: 'generation-progress',

  // Preview Screen
  PREVIEW_ABOVE_PREVIEW: 'preview-above',
  PREVIEW_SIDEBAR_RIGHT: 'preview-sidebar',
  PREVIEW_BELOW_PREVIEW: 'preview-below',
  PREVIEW_BEFORE_DOWNLOAD: 'preview-download',

  // User Dashboard
  DASHBOARD_TOP: 'dashboard-top',
  DASHBOARD_BETWEEN_PAPERS: 'dashboard-between',
  DASHBOARD_SIDEBAR: 'dashboard-sidebar',

  // Paper History
  HISTORY_ABOVE_LIST: 'history-above',
  HISTORY_BETWEEN_PAPERS: 'history-between',

  // Public Blog Pages
  BLOG_LIST_TOP: 'blog-list-top',
  BLOG_LIST_BETWEEN: 'blog-list-between',
  BLOG_LIST_BOTTOM: 'blog-list-bottom',

  BLOG_DETAIL_TITLE: 'blog-detail-title',
  BLOG_DETAIL_MIDDLE: 'blog-detail-middle',
  BLOG_DETAIL_SIDEBAR: 'blog-detail-sidebar',
  BLOG_DETAIL_BOTTOM: 'blog-detail-bottom',

  // Landing/Auth Pages
  LANDING_HERO: 'landing-hero',
  LANDING_FEATURES: 'landing-features',
  LANDING_TESTIMONIALS: 'landing-testimonials',

  // About & Contact
  ABOUT_PAGE: 'about-page',
  CONTACT_PAGE: 'contact-page',
};

/**
 * Publisher ID Configuration
 * 
 * IMPORTANT: Replace XXXXXXXXXXXXXXXXXX with your actual Google AdSense Publisher ID
 * Your Publisher ID looks like: ca-pub-1234567890123456
 * 
 * Where to find it:
 * 1. Go to https://adsense.google.com
 * 2. Click "Settings" in left menu
 * 3. Click "Account" tab
 * 4. Your Publisher ID is shown at the top
 */
export const PUBLISHER_ID = 'ca-pub-XXXXXXXXXXXXXXXXXX';

/**
 * Ad Configuration
 * 
 * These are default settings for ad units
 * You can override these per placement if needed
 */
export const AD_CONFIG = {
  // Show ads only in production/staging
  ENABLED_PRODUCTION: true,
  ENABLED_DEVELOPMENT: false,

  // Default ad format
  DEFAULT_FORMAT: 'auto' as const,

  // Responsive settings
  RESPONSIVE: true,

  // Ad sizes to display based on screen
  SIZES: {
    MOBILE: ['320x50', '300x250'],
    TABLET: ['728x90', '300x250'],
    DESKTOP: ['728x90', '300x600', '300x250']
  }
};

/**
 * Helper function to check if ads should be shown
 */
export const shouldShowAds = (): boolean => {
  if (typeof window === 'undefined') return false;
  
  const isProduction = window.location.hostname === 'qpcreator.com';
  const isStaging = window.location.hostname === 'staging.qpcreator.com';
  
  return isProduction || isStaging;
};

/**
 * Helper function to get the correct Publisher ID
 */
export const getPublisherId = (): string => {
  return PUBLISHER_ID;
};

