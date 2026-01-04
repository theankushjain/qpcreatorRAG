#!/usr/bin/env node

/**
 * Toggle Frontend Maintenance Mode Script
 * 
 * This script allows you to easily enable/disable maintenance mode
 * in the frontend application by modifying App.tsx.
 * 
 * Usage:
 *   node scripts/toggle-frontend-maintenance.js enable
 *   node scripts/toggle-frontend-maintenance.js disable
 *   node scripts/toggle-frontend-maintenance.js status
 */

const fs = require('fs');
const path = require('path');

const APP_FILE = path.join(__dirname, '..', 'src', 'App.tsx');

function readAppFile() {
  try {
    return fs.readFileSync(APP_FILE, 'utf8');
  } catch (error) {
    console.error('❌ Error reading App.tsx file:', error.message);
    process.exit(1);
  }
}

function writeAppFile(content) {
  try {
    fs.writeFileSync(APP_FILE, content, 'utf8');
    console.log('✅ App.tsx file updated successfully');
  } catch (error) {
    console.error('❌ Error writing App.tsx file:', error.message);
    process.exit(1);
  }
}

function enableMaintenanceMode() {
  console.log('🔧 Enabling frontend maintenance mode...');
  
  const content = readAppFile();
  
  // Check if already in maintenance mode
  if (content.includes('// MAINTENANCE MODE - Show maintenance page instead of normal application')) {
    console.log('⚠️  Frontend maintenance mode is already enabled');
    return;
  }
  
  // Replace the AppContent function with maintenance mode
  const maintenanceModeCode = `const AppContent: React.FC = () => {
  // MAINTENANCE MODE - Show maintenance page instead of normal application
  return <MaintenancePage />;

  // The following code is commented out during maintenance mode
  /*
  const { currentUser, userProfile, loading } = useAuth();
  const [currentScreen, setCurrentScreen] = useState<'welcome' | 'form' | 'preview'>('welcome');
  const [paperConfig, setPaperConfig] = useState<PaperConfig | null>(null);

  // Show loading spinner while checking authentication
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Show authentication form if user is not logged in
  if (!currentUser) {
    return <AuthForm />;
  }

  // Show admin dashboard if user is admin
  if (userProfile?.role === 'admin') {
    return <AdminDashboard />;
  }

  // Show user dashboard if user is logged in (default to user role if profile not loaded yet)
  if (currentUser) {
    return <UserDashboard />;
  }

  // Fallback to original app flow (this shouldn't normally be reached)
  const handleStart = () => {
    setCurrentScreen('form');
  };

  const handleFormComplete = (config: PaperConfig) => {
    setPaperConfig(config);
    setCurrentScreen('preview');
  };

  const handleBack = () => {
    if (currentScreen === 'preview') {
      setCurrentScreen('form');
    } else if (currentScreen === 'form') {
      setCurrentScreen('welcome');
    }
  };

  const handleStartOver = () => {
    setPaperConfig(null);
    setCurrentScreen('welcome');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {currentScreen === 'welcome' && (
        <div>
          <WelcomeScreen onStart={handleStart} />
        </div>
      )}
      {currentScreen === 'form' && <FormWizard onComplete={handleFormComplete} onBack={handleBack} />}
      {currentScreen === 'preview' && paperConfig && (
        <PreviewScreen 
          config={paperConfig} 
          onBack={handleBack} 
          onStartOver={handleStartOver}
        />
      )}
    </div>
  );
  */
};`;

  // Find and replace the AppContent function
  const appContentRegex = /const AppContent: React\.FC = \(\) => \{[\s\S]*?\};/;
  const newContent = content.replace(appContentRegex, maintenanceModeCode);
  
  if (newContent === content) {
    console.log('⚠️  Could not find the AppContent function to replace');
    return;
  }
  
  writeAppFile(newContent);
  console.log('✅ Frontend maintenance mode enabled successfully');
  console.log('📝 The frontend will now show the maintenance page');
  console.log('🔄 The frontend will automatically reload with the changes');
}

function disableMaintenanceMode() {
  console.log('🔧 Disabling frontend maintenance mode...');
  
  const content = readAppFile();
  
  // Check if not in maintenance mode
  if (!content.includes('// MAINTENANCE MODE - Show maintenance page instead of normal application')) {
    console.log('⚠️  Frontend maintenance mode is not currently enabled');
    return;
  }
  
  // Restore the original AppContent function
  const originalCode = `const AppContent: React.FC = () => {
  const { currentUser, userProfile, loading } = useAuth();
  const [currentScreen, setCurrentScreen] = useState<'welcome' | 'form' | 'preview'>('welcome');
  const [paperConfig, setPaperConfig] = useState<PaperConfig | null>(null);

  // Show loading spinner while checking authentication
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Show authentication form if user is not logged in
  if (!currentUser) {
    return <AuthForm />;
  }

  // Show admin dashboard if user is admin
  if (userProfile?.role === 'admin') {
    return <AdminDashboard />;
  }

  // Show user dashboard if user is logged in (default to user role if profile not loaded yet)
  if (currentUser) {
    return <UserDashboard />;
  }

  // Fallback to original app flow (this shouldn't normally be reached)
  const handleStart = () => {
    setCurrentScreen('form');
  };

  const handleFormComplete = (config: PaperConfig) => {
    setPaperConfig(config);
    setCurrentScreen('preview');
  };

  const handleBack = () => {
    if (currentScreen === 'preview') {
      setCurrentScreen('form');
    } else if (currentScreen === 'form') {
      setCurrentScreen('welcome');
    }
  };

  const handleStartOver = () => {
    setPaperConfig(null);
    setCurrentScreen('welcome');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {currentScreen === 'welcome' && (
        <div>
          <WelcomeScreen onStart={handleStart} />
        </div>
      )}
      {currentScreen === 'form' && <FormWizard onComplete={handleFormComplete} onBack={handleBack} />}
      {currentScreen === 'preview' && paperConfig && (
        <PreviewScreen 
          config={paperConfig} 
          onBack={handleBack} 
          onStartOver={handleStartOver}
        />
      )}
    </div>
  );
};`;

  // Find and replace the maintenance mode function
  const maintenanceRegex = /const AppContent: React\.FC = \(\) => \{[\s\S]*?\};/;
  const newContent = content.replace(maintenanceRegex, originalCode);
  
  if (newContent === content) {
    console.log('⚠️  Could not find the maintenance mode function to replace');
    return;
  }
  
  writeAppFile(newContent);
  console.log('✅ Frontend maintenance mode disabled successfully');
  console.log('📝 The frontend will now show the normal application');
  console.log('🔄 The frontend will automatically reload with the changes');
}

function checkStatus() {
  console.log('🔍 Checking frontend maintenance mode status...');
  
  const content = readAppFile();
  const isMaintenanceMode = content.includes('// MAINTENANCE MODE - Show maintenance page instead of normal application');
  
  if (isMaintenanceMode) {
    console.log('🚧 Status: FRONTEND MAINTENANCE MODE ENABLED');
    console.log('📄 The frontend is currently showing the maintenance page');
  } else {
    console.log('✅ Status: NORMAL FRONTEND MODE');
    console.log('📄 The frontend is showing the normal application');
  }
  
  // Check if MaintenancePage component exists
  const maintenancePagePath = path.join(__dirname, '..', 'src', 'components', 'MaintenancePage.tsx');
  if (fs.existsSync(maintenancePagePath)) {
    console.log('📄 Maintenance page component exists: src/components/MaintenancePage.tsx');
  } else {
    console.log('⚠️  Maintenance page component not found: src/components/MaintenancePage.tsx');
  }
}

function showHelp() {
  console.log(`
🔧 QPCreator Frontend Maintenance Mode Toggle

Usage:
  node scripts/toggle-frontend-maintenance.js <command>

Commands:
  enable   - Enable frontend maintenance mode (show maintenance page)
  disable  - Disable frontend maintenance mode (show normal app)
  status   - Check current frontend maintenance mode status
  help     - Show this help message

Examples:
  node scripts/toggle-frontend-maintenance.js enable
  node scripts/toggle-frontend-maintenance.js disable
  node scripts/toggle-frontend-maintenance.js status

Note: After enabling/disabling maintenance mode, the frontend will automatically reload with the changes.
  `);
}

// Main execution
const command = process.argv[2];

switch (command) {
  case 'enable':
    enableMaintenanceMode();
    break;
  case 'disable':
    disableMaintenanceMode();
    break;
  case 'status':
    checkStatus();
    break;
  case 'help':
  case '--help':
  case '-h':
    showHelp();
    break;
  default:
    console.log('❌ Invalid command. Use "help" to see available commands.');
    showHelp();
    process.exit(1);
}
