const fs = require('fs');
const path = require('path');

const BUDGET_FILE = path.join(__dirname, '../perf-budgets.json');
const DIST_DIR = path.join(__dirname, '../dist/_expo/static/js/web');

function getBudget() {
  if (!fs.existsSync(BUDGET_FILE)) {
    console.error(`Budget file not found: ${BUDGET_FILE}`);
    process.exit(1);
  }
  try {
    const data = JSON.parse(fs.readFileSync(BUDGET_FILE, 'utf8'));
    return data.maxBundleKb || 2048;
  } catch (error) {
    console.error(`Failed to parse budget file: ${error.message}`);
    process.exit(1);
  }
}

function measureBundle() {
  const maxBundleKb = getBudget();
  const maxBytes = maxBundleKb * 1024;

  if (!fs.existsSync(DIST_DIR)) {
    console.error(`Dist JS directory not found: ${DIST_DIR}`);
    console.error('Please run "npx expo export --platform web" first.');
    process.exit(1);
  }

  const files = fs.readdirSync(DIST_DIR);
  // Measure every emitted web JS bundle (entry + lazy-loaded chunks) so the
  // budget reflects the total JavaScript shipped to the browser and stays
  // correct regardless of the entry file's hashed name.
  const jsFiles = files.filter((f) => f.endsWith('.js'));

  if (jsFiles.length === 0) {
    console.error('No web JS bundles found in build directory.');
    console.error('Please run "npx expo export --platform web" first.');
    process.exit(1);
  }

  let totalBytes = 0;
  console.log('\n--- Web JS Bundle Size Report ---');
  jsFiles.forEach((file) => {
    const filePath = path.join(DIST_DIR, file);
    const stats = fs.statSync(filePath);
    totalBytes += stats.size;
    console.log(`- ${file}: ${(stats.size / 1024).toFixed(2)} KB (${stats.size} bytes)`);
  });

  const totalKb = totalBytes / 1024;
  console.log('---------------------------------');
  console.log(`Total Bundle Size: ${totalKb.toFixed(2)} KB (${totalBytes} bytes)`);
  console.log(`Budget Limit:      ${maxBundleKb.toFixed(2)} KB (${maxBytes} bytes)`);

  if (totalBytes > maxBytes) {
    console.error(`\n❌ BUDGET EXCEEDED by ${(totalKb - maxBundleKb).toFixed(2)} KB!`);
    process.exit(1);
  } else {
    console.log(
      `\n✅ BUDGET PASSED! Remaining headroom: ${(maxBundleKb - totalKb).toFixed(2)} KB.`
    );
    process.exit(0);
  }
}

measureBundle();
