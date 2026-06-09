#!/usr/bin/env node

/**
 * Translation Parity Verification Script
 *
 * Compares translation keys in tr, es, ar, fr, and de locales against the base "en" locale
 * to ensure completeness and prevent missing/extra key regressions.
 */

'use strict';

const fs = require('fs');
const path = require('path');

const localesDir = path.resolve(__dirname, '../localization/translations');
const baseLang = 'en';
const targetLangs = ['tr', 'es', 'ar', 'fr', 'de'];
const namespaces = ['common', 'notifications'];

let totalErrors = 0;

function getDeepKeys(obj, prefix = '') {
  let keys = [];
  for (const key of Object.keys(obj)) {
    const val = obj[key];
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      keys = keys.concat(getDeepKeys(val, fullKey));
    } else {
      keys.push(fullKey);
    }
  }
  return keys;
}

console.log(`\n🔍 Verifying translation catalogs against base locale "${baseLang}"...`);

for (const ns of namespaces) {
  const basePath = path.join(localesDir, baseLang, `${ns}.json`);
  if (!fs.existsSync(basePath)) {
    console.error(`❌ Base namespace file not found: ${basePath}`);
    process.exit(1);
  }

  const baseContent = JSON.parse(fs.readFileSync(basePath, 'utf8'));
  const baseKeys = getDeepKeys(baseContent);

  for (const lang of targetLangs) {
    const targetPath = path.join(localesDir, lang, `${ns}.json`);
    if (!fs.existsSync(targetPath)) {
      console.error(`❌ Target locale file is missing: ${targetPath}`);
      totalErrors++;
      continue;
    }

    let targetContent;
    try {
      targetContent = JSON.parse(fs.readFileSync(targetPath, 'utf8'));
    } catch (err) {
      console.error(`❌ Failed to parse JSON at ${targetPath}: ${err.message}`);
      totalErrors++;
      continue;
    }

    const targetKeys = getDeepKeys(targetContent);

    // Find missing keys
    const missingKeys = baseKeys.filter((k) => !targetKeys.includes(k));
    // Find extra keys
    const extraKeys = targetKeys.filter((k) => !baseKeys.includes(k));

    if (missingKeys.length > 0) {
      console.error(
        `❌ ${lang}/${ns}.json: Missing ${missingKeys.length} key(s) from base locale:`
      );
      missingKeys.forEach((k) => console.error(`  - ${k}`));
      totalErrors += missingKeys.length;
    }

    if (extraKeys.length > 0) {
      console.error(`❌ ${lang}/${ns}.json: Found ${extraKeys.length} unexpected extra key(s):`);
      extraKeys.forEach((k) => console.error(`  + ${k}`));
      totalErrors += extraKeys.length;
    }

    if (missingKeys.length === 0 && extraKeys.length === 0) {
      console.log(`  ✔ ${lang}/${ns}.json: 100% key parity with base locale`);
    }
  }
}

if (totalErrors > 0) {
  console.error(
    `\n❌ Translation completeness verification failed with ${totalErrors} error(s).\n`
  );
  process.exit(1);
} else {
  console.log('\n✔ All translation files are fully synchronized and complete!\n');
  process.exit(0);
}
