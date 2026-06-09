#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

function normalizeSlashes(value) {
  return String(value || '').replace(/\\/g, '/');
}

function pathExists(targetPath) {
  try {
    fs.accessSync(targetPath);
    return true;
  } catch (_error) {
    return false;
  }
}

function readText(filePath) {
  try {
    return fs.readFileSync(filePath, 'utf8');
  } catch (_error) {
    return '';
  }
}

function normalizeLineEndings(text) {
  return String(text || '').replace(/\r\n/g, '\n');
}

function ensureDirForFile(filePath) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
}

function lineOfIndex(text, index) {
  if (!Number.isFinite(index) || index <= 0) return 1;
  return text.slice(0, index).split(/\r?\n/).length;
}

function isRuleId(value) {
  return /^[A-Z][A-Z0-9-]*-[A-Z0-9-]+-\d{3}$/.test(String(value || ''));
}

function extractObjectLiteral(source, openBraceIndex) {
  if (openBraceIndex < 0 || source[openBraceIndex] !== '{') return '';
  let depth = 0;
  let quote = '';
  let escaped = false;
  for (let index = openBraceIndex; index < source.length; index += 1) {
    const char = source[index];
    if (quote) {
      if (escaped) {
        escaped = false;
        continue;
      }
      if (char === '\\') {
        escaped = true;
        continue;
      }
      if (char === quote) quote = '';
      continue;
    }
    if (char === '\'' || char === '"' || char === '`') {
      quote = char;
      continue;
    }
    if (char === '{') depth += 1;
    else if (char === '}') {
      depth -= 1;
      if (depth === 0) {
        return source.slice(openBraceIndex, index + 1);
      }
    }
  }
  return source.slice(openBraceIndex);
}

function parseField(snippet, name) {
  const pattern = String(name) + "\\s*:\\s*(['\"`])([\\s\\S]*?)\\1";
  const regex = new RegExp(pattern);
  const match = snippet.match(regex);
  if (match) return match[2].replace(/\\\n/g, '\n').trim();

  if (name === 'severity') {
    const conditionalRegex = /severity\s*:\s*[^,\n{}]*\?\s*(['"`])([^'"`]+)\1\s*:\s*(['"`])([^'"`]+)\3/;
    const conditionalMatch = snippet.match(conditionalRegex);
    if (conditionalMatch) {
      const severityOrder = { critical: 0, high: 1, error: 2, medium: 3, warn: 4, warning: 5, low: 6, info: 7 };
      const candidates = [conditionalMatch[2], conditionalMatch[4]].map((value) => String(value || '').trim());
      return candidates.sort((left, right) => (severityOrder[left] ?? 99) - (severityOrder[right] ?? 99))[0] || '';
    }
  }

  return '';
}

function parseRecordFromSnippet(ruleId, snippet, scriptPath, line) {
  const severity = parseField(snippet, 'severity');
  const category = parseField(snippet, 'category');
  const message = parseField(snippet, 'message');
  const remediation = parseField(snippet, 'remediation');
  const confidence = parseField(snippet, 'confidence');
  const supportsFix = /\bfix\s*:/.test(snippet);
  return {
    ruleId,
    severity: severity || 'unknown',
    category: category || '',
    message: message || '',
    remediation: remediation || '',
    confidence: confidence || '',
    supportsFix,
    sourceScript: normalizeSlashes(scriptPath),
    line,
  };
}

function mergeRecords(existing, incoming) {
  if (!existing) return incoming;
  const merged = { ...existing };
  for (const key of ['severity', 'category', 'message', 'remediation', 'confidence']) {
    if ((!merged[key] || merged[key] === 'unknown') && incoming[key]) merged[key] = incoming[key];
  }
  merged.supportsFix = Boolean(existing.supportsFix || incoming.supportsFix);
  if (!merged.sourceScript && incoming.sourceScript) merged.sourceScript = incoming.sourceScript;
  if (!merged.line && incoming.line) merged.line = incoming.line;
  return merged;
}

function extractRuleCatalogFromSource(source, scriptPath) {
  const byRule = new Map();
  const seenPositions = new Set();

  const ruleLiteralRegex = /ruleId\s*:\s*(['"`])([^'"`]+)\1/g;
  let match;
  while ((match = ruleLiteralRegex.exec(source)) !== null) {
    const ruleId = match[2];
    if (!isRuleId(ruleId)) continue;
    const openBraceIndex = source.lastIndexOf('{', match.index);
    const snippet = extractObjectLiteral(source, openBraceIndex);
    if (!snippet) continue;
    const key = `${ruleId}:${openBraceIndex}`;
    if (seenPositions.has(key)) continue;
    seenPositions.add(key);
    byRule.set(ruleId, mergeRecords(byRule.get(ruleId), parseRecordFromSnippet(ruleId, snippet, scriptPath, lineOfIndex(source, match.index))));
  }

  const ruleMetadataRegex = /(['"`])([A-Z][A-Z0-9-]*-[A-Z0-9-]+-\d{3})\1\s*:\s*\{/g;
  while ((match = ruleMetadataRegex.exec(source)) !== null) {
    const ruleId = match[2];
    if (!isRuleId(ruleId)) continue;
    const openBraceIndex = source.indexOf('{', match.index);
    const snippet = extractObjectLiteral(source, openBraceIndex);
    if (!snippet) continue;
    const key = `${ruleId}:${openBraceIndex}`;
    if (seenPositions.has(key)) continue;
    seenPositions.add(key);
    byRule.set(ruleId, mergeRecords(byRule.get(ruleId), parseRecordFromSnippet(ruleId, snippet, scriptPath, lineOfIndex(source, match.index))));
  }

  return Array.from(byRule.values()).sort((left, right) => {
    const severityOrder = { critical: 0, high: 1, error: 2, medium: 3, warn: 4, warning: 5, low: 6, info: 7, unknown: 8 };
    return (severityOrder[left.severity] ?? 99) - (severityOrder[right.severity] ?? 99) || left.ruleId.localeCompare(right.ruleId);
  });
}

function extractRuleCatalogFromScripts(rootDir, scriptPaths) {
  const byRule = new Map();
  for (const relPath of scriptPaths || []) {
    const absolute = path.resolve(rootDir, relPath);
    const source = readText(absolute);
    if (!source) continue;
    for (const record of extractRuleCatalogFromSource(source, relPath)) {
      byRule.set(record.ruleId, mergeRecords(byRule.get(record.ruleId), record));
    }
  }
  return Array.from(byRule.values()).sort((left, right) => left.ruleId.localeCompare(right.ruleId));
}

function buildRuleCatalogMarkdown(skillId, records, options = {}) {
  const title = options.title || `${skillId} rule catalog`;
  const lines = [];
  lines.push(`# ${title}`);
  lines.push('');
  lines.push('This file is generated from the executable script implementation. Do not hand-edit rule IDs here.');
  lines.push('');
  lines.push(`- Skill: ${skillId}`);
  lines.push(`- Rule count: ${records.length}`);
  lines.push('');
  if (records.length === 0) {
    lines.push('No extracted rule IDs were found in the current implementation.');
    lines.push('');
    return `${lines.join('\n')}\n`;
  }
  lines.push('| Rule | Severity | Category | Supports fix plan | Summary |');
  lines.push('|---|---|---|---|---|');
  for (const record of records) {
    lines.push(`| ${record.ruleId} | ${record.severity || 'unknown'} | ${record.category || ''} | ${record.supportsFix ? 'yes' : 'no'} | ${String(record.message || '').replace(/\|/g, '\\|')} |`);
  }
  lines.push('');
  lines.push('## Rule details');
  lines.push('');
  for (const record of records) {
    lines.push(`### ${record.ruleId}`);
    lines.push('');
    lines.push(`- Severity: ${record.severity || 'unknown'}`);
    lines.push(`- Category: ${record.category || 'n/a'}`);
    lines.push(`- Supports fix plan: ${record.supportsFix ? 'yes' : 'no'}`);
    if (record.sourceScript) lines.push(`- Source: ${record.sourceScript}:${record.line || 1}`);
    if (record.message) {
      lines.push(`- Summary: ${record.message}`);
    }
    if (record.remediation) {
      lines.push(`- Remediation: ${record.remediation}`);
    }
    lines.push('');
  }
  return `${lines.join('\n')}\n`;
}

function buildChecklistMarkdown(skillId, records, options = {}) {
  const title = options.title || `${skillId} review checklist`;
  const lines = [];
  lines.push(`# ${title}`);
  lines.push('');
  lines.push('This checklist is generated from the implemented rule catalog so the documented review order matches the executable audit.');
  lines.push('');
  if (records.length === 0) {
    lines.push('- No rule-based checklist items were generated for this skill.');
    lines.push('');
    return `${lines.join('\n')}\n`;
  }
  const buckets = [
    ['critical', 'Blockers to fix first'],
    ['high', 'High-priority follow-up'],
    ['error', 'Error-level follow-up'],
    ['medium', 'Warning review'],
    ['warn', 'Warning review'],
    ['low', 'Informational cleanup'],
    ['info', 'Informational cleanup'],
    ['unknown', 'Unclassified rules'],
  ];
  const seen = new Set();
  for (const [severity, heading] of buckets) {
    const bucketRecords = records.filter((record) => (record.severity || 'unknown') === severity);
    if (bucketRecords.length === 0 || seen.has(heading)) continue;
    seen.add(heading);
    lines.push(`## ${heading}`);
    lines.push('');
    for (const record of bucketRecords) {
      lines.push(`- [${record.ruleId}] ${record.message || 'Review the flagged implementation path.'}`);
      if (record.remediation) lines.push(`  - Expected fix: ${record.remediation}`);
      if (record.supportsFix) lines.push('  - The executable audit can emit a fix plan for this rule when requested.');
    }
    lines.push('');
  }
  return `${lines.join('\n')}\n`;
}

function defaultCatalogTargets(skillId) {
  return {
    json: path.join('.agents', 'skills', skillId, 'references', 'rule-catalog.json'),
    markdown: path.join('.agents', 'skills', skillId, 'references', skillId === 'design-system-compat-auditor' ? 'rules-matrix.md' : 'rules.md'),
    checklist: path.join('.agents', 'skills', skillId, 'references', 'checklist.md'),
  };
}

function loadSuiteManifest(rootDir) {
  const manifestPath = path.join(rootDir, '.agents', 'skills', 'SUITE_MANIFEST.json');
  if (!pathExists(manifestPath)) return { manifestPath, skills: [] };
  try {
    return {
      manifestPath,
      ...(JSON.parse(fs.readFileSync(manifestPath, 'utf8')) || {}),
    };
  } catch (_error) {
    return { manifestPath, skills: [] };
  }
}

function buildSkillRuleCatalogs(rootDir) {
  const manifest = loadSuiteManifest(rootDir);
  const results = [];
  for (const entry of manifest.skills || []) {
    const scriptPaths = [entry.primaryScript, ...(entry.secondaryScripts || [])].filter(Boolean);
    const records = extractRuleCatalogFromScripts(rootDir, scriptPaths);
    const targets = defaultCatalogTargets(entry.id);
    results.push({
      skillId: entry.id,
      scriptPaths,
      records,
      targets,
      jsonContent: `${JSON.stringify({ skillId: entry.id, ruleCount: records.length, scripts: scriptPaths, rules: records }, null, 2)}\n`,
      markdownContent: buildRuleCatalogMarkdown(entry.id, records, { title: `${entry.id} rule catalog` }),
      checklistContent: buildChecklistMarkdown(entry.id, records, { title: `${entry.id} review checklist` }),
    });
  }
  return results;
}

function writeRuleCatalogFiles(rootDir, catalogs) {
  for (const catalog of catalogs || []) {
    if (!catalog.records.length) continue;
    const jsonPath = path.join(rootDir, catalog.targets.json);
    const markdownPath = path.join(rootDir, catalog.targets.markdown);
    const checklistPath = path.join(rootDir, catalog.targets.checklist);
    ensureDirForFile(jsonPath);
    ensureDirForFile(markdownPath);
    ensureDirForFile(checklistPath);
    fs.writeFileSync(jsonPath, catalog.jsonContent, 'utf8');
    fs.writeFileSync(markdownPath, catalog.markdownContent, 'utf8');
    fs.writeFileSync(checklistPath, catalog.checklistContent, 'utf8');
  }
}

function compareRuleCatalogFiles(rootDir, catalogs) {
  const mismatches = [];
  for (const catalog of catalogs || []) {
    if (!catalog.records.length) continue;
    const expected = [
      [catalog.targets.json, catalog.jsonContent],
      [catalog.targets.markdown, catalog.markdownContent],
      [catalog.targets.checklist, catalog.checklistContent],
    ];
    for (const [relPath, expectedContent] of expected) {
      const absolute = path.join(rootDir, relPath);
      const actual = normalizeLineEndings(readText(absolute));
      if (actual !== normalizeLineEndings(expectedContent)) {
        mismatches.push({ skillId: catalog.skillId, path: normalizeSlashes(relPath) });
      }
    }
  }
  return mismatches;
}

module.exports = {
  buildChecklistMarkdown,
  buildRuleCatalogMarkdown,
  buildSkillRuleCatalogs,
  compareRuleCatalogFiles,
  defaultCatalogTargets,
  extractRuleCatalogFromScripts,
  extractRuleCatalogFromSource,
  loadSuiteManifest,
  writeRuleCatalogFiles,
};
