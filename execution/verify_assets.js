const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

const regex = /(?:href|src)=["']([^"'?#]+)["']/g;
let match;
let missing = 0;
const foundAssets = [];

while ((match = regex.exec(html)) !== null) {
  const asset = match[1];
  if (asset.startsWith('http://') || asset.startsWith('https://') || asset.startsWith('data:')) {
    continue;
  }
  foundAssets.push(asset);
  const fullPath = path.join(root, asset);
  if (!fs.existsSync(fullPath)) {
    console.error(`[FAIL] Missing file: ${asset} at ${fullPath}`);
    missing++;
  } else {
    console.log(`[OK]   Found: ${asset}`);
  }
}

if (missing === 0) {
  console.log(`\n🎉 Verification passed! All ${foundAssets.length} referenced local assets exist.`);
} else {
  console.error(`\n❌ Failed: ${missing} asset(s) missing.`);
  process.exit(1);
}

