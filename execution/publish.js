/**
 * Production Publishing Script for DSA Visualizer
 * Layer 3 Execution Tool
 */

const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const ROOT = path.resolve(__dirname, '..');

console.log('========================================================');
console.log('  🚀 Publishing DSA Visualizer to the Web');
console.log('========================================================\n');

// 1. Run Verification First
console.log('1. Running pre-flight asset and algorithm verification...');
try {
  execSync('node execution/test_algorithms.js', { stdio: 'inherit', cwd: ROOT });
  execSync('node execution/verify_assets.js', { stdio: 'inherit', cwd: ROOT });
  console.log('✓ All verifications passed successfully!\n');
} catch (err) {
  console.error('❌ Verification failed. Fix issues before publishing.');
  process.exit(1);
}

// 2. Prepare CNAME / Domain if publishing to Surge or GitHub Pages
const domain = process.env.SURGE_DOMAIN || `dsa-visualizer-${Math.floor(Math.random() * 89999 + 10000)}.surge.sh`;

console.log('2. Deployment Target Options:');
console.log('   - Surge.sh:   Instant public deployment with zero server setup.');
console.log('   - Vercel:     Run `npx vercel` for global edge hosting.');
console.log('   - Netlify:    Run `npx netlify deploy --prod --dir=.`');
console.log('   - GitHub Pages: Push to `gh-pages` branch.\n');

console.log(`Suggested live domain: https://${domain}`);
console.log(`To publish to Surge right now, run:`);
console.log(`   npx surge . ${domain}\n`);
console.log('========================================================');

