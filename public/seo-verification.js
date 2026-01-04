/**
 * SEO Verification Script
 * 
 * Run this in the browser console on qpcreator.com to verify SEO implementation
 * 
 * Usage:
 * 1. Open qpcreator.com in browser
 * 2. Open Developer Tools (F12)
 * 3. Go to Console tab
 * 4. Copy-paste this entire script
 * 5. Press Enter
 * 6. Review the checklist
 */

(function() {
  console.clear();
  console.log('%c🔍 SEO VERIFICATION CHECKLIST', 'font-size: 20px; font-weight: bold; color: #3B82F6;');
  console.log('%c━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', 'color: #3B82F6;');
  console.log('');

  let passed = 0;
  let failed = 0;

  function check(name, condition, recommendation = '') {
    if (condition) {
      console.log(`%c✅ ${name}`, 'color: #10B981;');
      passed++;
    } else {
      console.log(`%c❌ ${name}`, 'color: #EF4444;');
      if (recommendation) {
        console.log(`   💡 ${recommendation}`);
      }
      failed++;
    }
  }

  // Meta Tags Checks
  console.log('%c\n📋 META TAGS', 'font-size: 16px; font-weight: bold; color: #3B82F6;');
  console.log('─────────────────────────────────────────────────────');
  
  const title = document.title;
  check('Title tag exists', title && title.length > 0, 'Add a title tag in <head>');
  check('Title length optimal (50-60 chars)', title && title.length >= 50 && title.length <= 60, `Current: ${title?.length || 0} chars`);
  
  const description = document.querySelector('meta[name="description"]');
  check('Meta description exists', description, 'Add <meta name="description" content="...">');
  check('Description length optimal (150-160 chars)', description && description.content.length >= 150 && description.content.length <= 160, `Current: ${description?.content.length || 0} chars`);
  
  const keywords = document.querySelector('meta[name="keywords"]');
  check('Meta keywords exists', keywords, 'Add <meta name="keywords" content="...">');
  
  const viewport = document.querySelector('meta[name="viewport"]');
  check('Viewport meta tag exists', viewport, 'Add <meta name="viewport" content="width=device-width, initial-scale=1.0">');

  // Open Graph Tags
  console.log('%c\n📱 OPEN GRAPH TAGS (Social Media)', 'font-size: 16px; font-weight: bold; color: #3B82F6;');
  console.log('─────────────────────────────────────────────────────');
  
  const ogTitle = document.querySelector('meta[property="og:title"]');
  check('OG: Title', ogTitle, 'Add <meta property="og:title" content="...">');
  
  const ogDescription = document.querySelector('meta[property="og:description"]');
  check('OG: Description', ogDescription, 'Add <meta property="og:description" content="...">');
  
  const ogImage = document.querySelector('meta[property="og:image"]');
  check('OG: Image', ogImage, 'Add <meta property="og:image" content="...">');
  
  const ogUrl = document.querySelector('meta[property="og:url"]');
  check('OG: URL', ogUrl, 'Add <meta property="og:url" content="...">');
  
  const ogType = document.querySelector('meta[property="og:type"]');
  check('OG: Type', ogType, 'Add <meta property="og:type" content="website">');

  // Twitter Card Tags
  console.log('%c\n🐦 TWITTER CARD TAGS', 'font-size: 16px; font-weight: bold; color: #3B82F6;');
  console.log('─────────────────────────────────────────────────────');
  
  const twitterCard = document.querySelector('meta[name="twitter:card"]');
  check('Twitter: Card type', twitterCard, 'Add <meta name="twitter:card" content="summary_large_image">');
  
  const twitterTitle = document.querySelector('meta[name="twitter:title"]');
  check('Twitter: Title', twitterTitle, 'Add <meta name="twitter:title" content="...">');
  
  const twitterDescription = document.querySelector('meta[name="twitter:description"]');
  check('Twitter: Description', twitterDescription, 'Add <meta name="twitter:description" content="...">');
  
  const twitterImage = document.querySelector('meta[name="twitter:image"]');
  check('Twitter: Image', twitterImage, 'Add <meta name="twitter:image" content="...">');

  // Canonical URL
  console.log('%c\n🔗 CANONICAL URL', 'font-size: 16px; font-weight: bold; color: #3B82F6;');
  console.log('─────────────────────────────────────────────────────');
  
  const canonical = document.querySelector('link[rel="canonical"]');
  check('Canonical URL exists', canonical, 'Add <link rel="canonical" href="...">');

  // Structured Data
  console.log('%c\n📊 STRUCTURED DATA (JSON-LD)', 'font-size: 16px; font-weight: bold; color: #3B82F6;');
  console.log('─────────────────────────────────────────────────────');
  
  const jsonLdScripts = document.querySelectorAll('script[type="application/ld+json"]');
  check('JSON-LD scripts exist', jsonLdScripts.length > 0, 'Add structured data with <script type="application/ld+json">');
  
  if (jsonLdScripts.length > 0) {
    console.log(`   Found ${jsonLdScripts.length} JSON-LD script(s)`);
    jsonLdScripts.forEach((script, index) => {
      try {
        const data = JSON.parse(script.textContent);
        console.log(`   Schema #${index + 1}:`, data['@type'] || 'Unknown type');
      } catch (e) {
        console.log(`   ⚠️ Schema #${index + 1}: Invalid JSON`);
      }
    });
  }

  // Performance
  console.log('%c\n⚡ PERFORMANCE', 'font-size: 16px; font-weight: bold; color: #3B82F6;');
  console.log('─────────────────────────────────────────────────────');
  
  const preconnects = document.querySelectorAll('link[rel="preconnect"]');
  check('Preconnect links exist', preconnects.length > 0, 'Add <link rel="preconnect" href="..."> for external domains');

  // Security
  console.log('%c\n🔒 SECURITY', 'font-size: 16px; font-weight: bold; color: #3B82F6;');
  console.log('─────────────────────────────────────────────────────');
  
  check('HTTPS enabled', window.location.protocol === 'https:', 'Enable HTTPS for your domain');

  // Images
  console.log('%c\n🖼️ IMAGES', 'font-size: 16px; font-weight: bold; color: #3B82F6;');
  console.log('─────────────────────────────────────────────────────');
  
  const images = document.querySelectorAll('img');
  const imagesWithAlt = document.querySelectorAll('img[alt]');
  check('All images have alt text', images.length === imagesWithAlt.length, `${imagesWithAlt.length}/${images.length} images have alt text`);

  // External Files
  console.log('%c\n📄 EXTERNAL FILES', 'font-size: 16px; font-weight: bold; color: #3B82F6;');
  console.log('─────────────────────────────────────────────────────');
  console.log('   ℹ️ Testing robots.txt and sitemap.xml...');
  
  fetch('/robots.txt')
    .then(res => {
      if (res.ok) {
        console.log('   %c✅ robots.txt accessible', 'color: #10B981;');
        passed++;
      } else {
        console.log('   %c❌ robots.txt not found', 'color: #EF4444;');
        failed++;
      }
      return fetch('/sitemap.xml');
    })
    .then(res => {
      if (res.ok) {
        console.log('   %c✅ sitemap.xml accessible', 'color: #10B981;');
        passed++;
      } else {
        console.log('   %c❌ sitemap.xml not found', 'color: #EF4444;');
        failed++;
      }
      
      // Final Score
      setTimeout(() => {
        const total = passed + failed;
        const percentage = Math.round((passed / total) * 100);
        
        console.log('%c\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', 'color: #3B82F6;');
        console.log('%c📊 FINAL SCORE', 'font-size: 20px; font-weight: bold; color: #3B82F6;');
        console.log('%c━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', 'color: #3B82F6;');
        console.log('');
        console.log(`%c✅ Passed: ${passed}`, 'color: #10B981; font-size: 16px; font-weight: bold;');
        console.log(`%c❌ Failed: ${failed}`, 'color: #EF4444; font-size: 16px; font-weight: bold;');
        console.log(`%c📈 Score: ${percentage}%`, 'color: #3B82F6; font-size: 18px; font-weight: bold;');
        console.log('');
        
        if (percentage >= 90) {
          console.log('%c🎉 EXCELLENT! Your SEO is in great shape!', 'color: #10B981; font-size: 16px; font-weight: bold;');
        } else if (percentage >= 70) {
          console.log('%c👍 GOOD! A few improvements needed.', 'color: #F59E0B; font-size: 16px; font-weight: bold;');
        } else if (percentage >= 50) {
          console.log('%c⚠️ NEEDS WORK! Several important items missing.', 'color: #F59E0B; font-size: 16px; font-weight: bold;');
        } else {
          console.log('%c🚨 CRITICAL! Major SEO elements missing.', 'color: #EF4444; font-size: 16px; font-weight: bold;');
        }
        
        console.log('');
        console.log('%c📚 Next Steps:', 'font-size: 14px; font-weight: bold;');
        console.log('   1. Fix all failed checks above');
        console.log('   2. Create social media images (og-image.jpg, twitter-image.jpg)');
        console.log('   3. Set up Google Search Console');
        console.log('   4. Set up Google Analytics 4');
        console.log('   5. Submit sitemap to search engines');
        console.log('   6. Create content pages (About, Features, etc.)');
        console.log('');
        console.log('%c📖 Documentation:', 'font-size: 14px; font-weight: bold;');
        console.log('   • SEO_IMPLEMENTATION_SUMMARY.md - Quick overview');
        console.log('   • SEO_QUICK_CHECKLIST.md - Action items');
        console.log('   • SEO_GEO_IMPLEMENTATION_GUIDE.md - Complete guide');
        console.log('');
        console.log('%c━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', 'color: #3B82F6;');
      }, 500);
    });

})();
