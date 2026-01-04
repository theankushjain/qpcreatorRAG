#!/usr/bin/env node

/**
 * Toggle Maintenance Mode Script
 * 
 * This script allows you to easily enable/disable maintenance mode
 * by modifying the server configuration.
 * 
 * Usage:
 *   node scripts/toggle-maintenance.js enable
 *   node scripts/toggle-maintenance.js disable
 *   node scripts/toggle-maintenance.js status
 */

const fs = require('fs');
const path = require('path');

const SERVER_FILE = path.join(__dirname, '..', 'src', 'server', 'index.cjs');
const MAINTENANCE_FILE = path.join(__dirname, '..', 'public', 'maintenance.html');

function readServerFile() {
  try {
    return fs.readFileSync(SERVER_FILE, 'utf8');
  } catch (error) {
    console.error('❌ Error reading server file:', error.message);
    process.exit(1);
  }
}

function writeServerFile(content) {
  try {
    fs.writeFileSync(SERVER_FILE, content, 'utf8');
    console.log('✅ Server file updated successfully');
  } catch (error) {
    console.error('❌ Error writing server file:', error.message);
    process.exit(1);
  }
}

function enableMaintenanceMode() {
  console.log('🔧 Enabling maintenance mode...');
  
  const content = readServerFile();
  
  // Check if already in maintenance mode
  if (content.includes('MAINTENANCE MODE')) {
    console.log('⚠️  Maintenance mode is already enabled');
    return;
  }
  
  // Replace the catch-all route with maintenance mode
  const maintenanceModeCode = `// MAINTENANCE MODE - Serve maintenance page instead of main application
app.get('*', (req, res) => {
  // Skip if this is an asset request
  if (req.url.match(/\\.(js|css|png|jpg|jpeg|gif|svg|ico|woff|woff2|ttf|eot|map)$/)) {
    return res.status(404).json({ error: 'Asset not found' });
  }
  
  // Skip API routes - they should still work during maintenance
  if (req.url.startsWith('/api/')) {
    return res.status(404).json({ error: 'API endpoint not found' });
  }
  
  // Serve maintenance page
  const maintenancePath = path.resolve(process.cwd(), 'public', 'maintenance.html');
  
  try {
    if (fs.existsSync(maintenancePath)) {
      res.sendFile(maintenancePath);
    } else {
      // Fallback maintenance message
      res.status(503).send(\`
        <!DOCTYPE html>
        <html>
        <head>
          <title>QPCreator - Under Maintenance</title>
          <style>
            body { font-family: Arial, sans-serif; text-align: center; padding: 50px; background: #f5f5f5; }
            .container { background: white; padding: 40px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); max-width: 500px; margin: 0 auto; }
            h1 { color: #333; margin-bottom: 20px; }
            p { color: #666; line-height: 1.6; }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>🚧 Under Maintenance</h1>
            <p>We're currently performing scheduled maintenance to improve your experience.</p>
            <p><strong>We'll be back online within 48 hours</strong> with enhanced features and better performance.</p>
            <p>Thank you for your patience!</p>
          </div>
        </body>
        </html>
      \`);
    }
  } catch (e) {
    console.error('Error serving maintenance page:', e.message);
    res.status(503).json({ 
      error: 'Service temporarily unavailable',
      message: 'We are currently under maintenance. Please check back within 48 hours.'
    });
  }
});`;

  // Find and replace the catch-all route
  const catchAllRegex = /\/\/ Simple SPA catch-all route.*?app\.get\('\*',.*?\}\);/s;
  const newContent = content.replace(catchAllRegex, maintenanceModeCode);
  
  if (newContent === content) {
    console.log('⚠️  Could not find the catch-all route to replace');
    return;
  }
  
  writeServerFile(newContent);
  console.log('✅ Maintenance mode enabled successfully');
  console.log('📝 The website will now show the maintenance page');
  console.log('🔄 Restart the server to apply changes');
}

function disableMaintenanceMode() {
  console.log('🔧 Disabling maintenance mode...');
  
  const content = readServerFile();
  
  // Check if not in maintenance mode
  if (!content.includes('MAINTENANCE MODE')) {
    console.log('⚠️  Maintenance mode is not currently enabled');
    return;
  }
  
  // Restore the original catch-all route
  const originalCode = `// Simple SPA catch-all route (no complex regex)
app.get('*', (req, res) => {
  // Skip if this is an asset request
  if (req.url.match(/\\.(js|css|png|jpg|jpeg|gif|svg|ico|woff|woff2|ttf|eot|map)$/)) {
    return res.status(404).json({ error: 'Asset not found' });
  }
  
  // Try to serve index.html from multiple locations
  const indexPath = distDir ? 
    path.join(distDir, 'index.html') : 
    path.join(path.resolve(__dirname, '..', '..', 'dist'), 'index.html');
  
  try {
    if (fs.existsSync(indexPath)) {
      res.sendFile(indexPath);
    } else {
      // Try fallback locations
      const fallbackPaths = [
        path.resolve(__dirname, '..', '..', 'dist', 'index.html'),
        path.resolve(__dirname, '..', 'dist', 'index.html'),
        path.resolve(process.cwd(), 'dist', 'index.html'),
        path.resolve(process.cwd(), 'public', 'index.html'),
        path.resolve(process.cwd(), 'index.html')
      ];
      
      let found = false;
      for (const fallbackPath of fallbackPaths) {
        if (fs.existsSync(fallbackPath)) {
          res.sendFile(fallbackPath);
          found = true;
          break;
        }
      }
      
      if (!found) {
        console.error('Could not find index.html in any location');
        res.status(404).json({ error: 'Frontend not found' });
      }
    }
  } catch (e) {
    console.error('Error serving index.html:', e.message);
    res.status(500).json({ error: 'Internal server error' });
  }
});`;

  // Find and replace the maintenance mode route
  const maintenanceRegex = /\/\/ MAINTENANCE MODE.*?app\.get\('\*',.*?\}\);/s;
  const newContent = content.replace(maintenanceRegex, originalCode);
  
  if (newContent === content) {
    console.log('⚠️  Could not find the maintenance mode route to replace');
    return;
  }
  
  writeServerFile(newContent);
  console.log('✅ Maintenance mode disabled successfully');
  console.log('📝 The website will now show the normal application');
  console.log('🔄 Restart the server to apply changes');
}

function checkStatus() {
  console.log('🔍 Checking maintenance mode status...');
  
  const content = readServerFile();
  const isMaintenanceMode = content.includes('MAINTENANCE MODE');
  
  if (isMaintenanceMode) {
    console.log('🚧 Status: MAINTENANCE MODE ENABLED');
    console.log('📄 The website is currently showing the maintenance page');
  } else {
    console.log('✅ Status: NORMAL MODE');
    console.log('📄 The website is showing the normal application');
  }
  
  // Check if maintenance.html exists
  if (fs.existsSync(MAINTENANCE_FILE)) {
    console.log('📄 Maintenance page file exists: public/maintenance.html');
  } else {
    console.log('⚠️  Maintenance page file not found: public/maintenance.html');
  }
}

function showHelp() {
  console.log(`
🔧 QPCreator Maintenance Mode Toggle

Usage:
  node scripts/toggle-maintenance.js <command>

Commands:
  enable   - Enable maintenance mode (show maintenance page)
  disable  - Disable maintenance mode (show normal app)
  status   - Check current maintenance mode status
  help     - Show this help message

Examples:
  node scripts/toggle-maintenance.js enable
  node scripts/toggle-maintenance.js disable
  node scripts/toggle-maintenance.js status

Note: After enabling/disabling maintenance mode, restart the server to apply changes.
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
