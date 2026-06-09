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

function safeRead(filePath) {
  try {
    return fs.readFileSync(filePath, 'utf8');
  } catch (_error) {
    return '';
  }
}

function isObjectRecord(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function wildcardToRegExp(pattern) {
  const escaped = String(pattern || '')
    .replace(/[.+^${}()|[\]\\]/g, '\\$&')
    .replace(/\*/g, '.*')
    .replace(/\?/g, '.');
  return new RegExp(`^${escaped}$`, 'i');
}

function matchesPattern(value, pattern) {
  if (!pattern) return false;
  if (pattern === '*') return true;
  return wildcardToRegExp(pattern).test(String(value || ''));
}

function normalizeExtraValue(options, ...keys) {
  for (const key of keys) {
    if (options && Object.prototype.hasOwnProperty.call(options, key) && options[key] !== undefined) {
      return options[key];
    }
    if (options && isObjectRecord(options.extras) && Object.prototype.hasOwnProperty.call(options.extras, key) && options.extras[key] !== undefined) {
      return options.extras[key];
    }
  }
  return undefined;
}

function parseBoolean(value, defaultValue = false) {
  if (value === undefined || value === null || value === '') return defaultValue;
  if (typeof value === 'boolean') return value;
  const normalized = String(value).trim().toLowerCase();
  if (['1', 'true', 'yes', 'on'].includes(normalized)) return true;
  if (['0', 'false', 'no', 'off'].includes(normalized)) return false;
  return defaultValue;
}

function resolveSuppressionPath(rootDir, options = {}) {
  const raw = normalizeExtraValue(options, 'suppressions', 'suppression-file', 'suppressionFile');
  if (!raw || raw === true) return '';
  return path.resolve(rootDir, String(raw));
}

function parseSuppressionDate(raw) {
  if (!raw) return Number.NaN;
  const value = Date.parse(String(raw));
  return Number.isFinite(value) ? value : Number.NaN;
}

function createIssue(code, severity, message, details = {}) {
  return {
    code,
    severity,
    message,
    ...details,
  };
}

function normalizeSuppressionEntry(auditId, entry, defaults = {}) {
  const normalized = {
    audit: String(entry.audit || defaults.audit || auditId || '*').trim() || '*',
    ruleId: String(entry.ruleId || entry.rule || defaults.ruleId || defaults.rule || '*').trim() || '*',
    category: String(entry.category || defaults.category || '').trim(),
    severity: String(entry.severity || defaults.severity || '*').trim() || '*',
    file: String(entry.file || entry.path || defaults.file || defaults.path || '').trim(),
    line: entry.line === undefined || entry.line === null || entry.line === '' ? null : Number(entry.line),
    owner: String(entry.owner || defaults.owner || '').trim(),
    reason: String(entry.reason || defaults.reason || '').trim(),
    expiresAt: String(entry.expiresAt || entry.expires_at || defaults.expiresAt || defaults.expires_at || '').trim(),
    scope: String(entry.scope || defaults.scope || '').trim(),
    safe: parseBoolean(entry.safe !== undefined ? entry.safe : defaults.safe, false),
    metadata: isObjectRecord(entry.metadata) ? entry.metadata : {},
  };
  return normalized;
}

function createLedgerSections(raw, auditId) {
  if (Array.isArray(raw)) {
    return [{ defaults: {}, entries: raw }];
  }
  if (!isObjectRecord(raw)) return [{ defaults: {}, entries: [] }];

  const sections = [];
  const globalDefaults = isObjectRecord(raw.defaults) ? raw.defaults : {};

  function pushSection(sectionValue, inheritedDefaults = {}) {
    if (Array.isArray(sectionValue)) {
      sections.push({ defaults: inheritedDefaults, entries: sectionValue });
      return;
    }
    if (isObjectRecord(sectionValue)) {
      sections.push({
        defaults: {
          ...inheritedDefaults,
          ...(isObjectRecord(sectionValue.defaults) ? sectionValue.defaults : {}),
        },
        entries: Array.isArray(sectionValue.entries) ? sectionValue.entries : [],
      });
    }
  }

  pushSection(raw.all, globalDefaults);
  if (isObjectRecord(raw.audits)) {
    pushSection(raw.audits[auditId], globalDefaults);
  }
  if (sections.length === 0 && Array.isArray(raw.entries)) {
    sections.push({ defaults: globalDefaults, entries: raw.entries });
  }
  if (sections.length === 0) {
    sections.push({ defaults: globalDefaults, entries: [] });
  }
  return sections;
}

function loadGovernedSuppressions(rootDir, auditId, options = {}) {
  const suppressionPath = resolveSuppressionPath(rootDir, options);
  const strict = parseBoolean(normalizeExtraValue(options, 'strict-suppressions', 'strictSuppressions'), Boolean(suppressionPath));
  const ledgerOut = normalizeExtraValue(options, 'suppression-ledger-out', 'suppressionLedgerOut');
  if (!suppressionPath) {
    return {
      suppressionPath: '',
      strict,
      ledgerOut: ledgerOut && ledgerOut !== true ? path.resolve(rootDir, String(ledgerOut)) : '',
      entries: [],
      issues: [],
      rawSource: '',
    };
  }
  if (!pathExists(suppressionPath)) {
    return {
      suppressionPath,
      strict,
      ledgerOut: ledgerOut && ledgerOut !== true ? path.resolve(rootDir, String(ledgerOut)) : '',
      entries: [],
      issues: [
        createIssue('SUPPRESS-GOV-000', 'error', 'Suppression ledger file was requested but does not exist.', {
          path: normalizeSlashes(path.relative(rootDir, suppressionPath)),
        }),
      ],
      rawSource: '',
    };
  }

  const rawSource = safeRead(suppressionPath);
  let raw;
  try {
    raw = JSON.parse(rawSource);
  } catch (_error) {
    return {
      suppressionPath,
      strict,
      ledgerOut: ledgerOut && ledgerOut !== true ? path.resolve(rootDir, String(ledgerOut)) : '',
      entries: [],
      issues: [
        createIssue('SUPPRESS-GOV-001', 'error', 'Suppression ledger is not valid JSON.', {
          path: normalizeSlashes(path.relative(rootDir, suppressionPath)),
        }),
      ],
      rawSource,
    };
  }

  const sections = createLedgerSections(raw, auditId);
  const now = Date.now();
  const entries = [];
  const issues = [];

  for (const section of sections) {
    for (const entry of section.entries || []) {
      if (!isObjectRecord(entry)) {
        issues.push(createIssue('SUPPRESS-GOV-002', 'error', 'Suppression entry must be a JSON object.', {
          path: normalizeSlashes(path.relative(rootDir, suppressionPath)),
        }));
        continue;
      }
      const normalized = normalizeSuppressionEntry(auditId, entry, section.defaults || {});
      let valid = true;
      if (!normalized.reason) {
        valid = false;
        issues.push(createIssue('SUPPRESS-GOV-003', 'error', 'Suppression entry is missing a reason.', {
          path: normalizeSlashes(path.relative(rootDir, suppressionPath)),
          ruleId: normalized.ruleId,
          file: normalized.file,
        }));
      }
      if (!normalized.owner) {
        valid = false;
        issues.push(createIssue('SUPPRESS-GOV-004', 'error', 'Suppression entry is missing an owner.', {
          path: normalizeSlashes(path.relative(rootDir, suppressionPath)),
          ruleId: normalized.ruleId,
          file: normalized.file,
        }));
      }
      if (!normalized.expiresAt) {
        valid = false;
        issues.push(createIssue('SUPPRESS-GOV-005', 'error', 'Suppression entry is missing expiresAt.', {
          path: normalizeSlashes(path.relative(rootDir, suppressionPath)),
          ruleId: normalized.ruleId,
          file: normalized.file,
        }));
      } else {
        const expiry = parseSuppressionDate(normalized.expiresAt);
        if (!Number.isFinite(expiry)) {
          valid = false;
          issues.push(createIssue('SUPPRESS-GOV-006', 'error', 'Suppression entry uses an invalid expiresAt value.', {
            path: normalizeSlashes(path.relative(rootDir, suppressionPath)),
            ruleId: normalized.ruleId,
            file: normalized.file,
            expiresAt: normalized.expiresAt,
          }));
        } else if (expiry < now) {
          valid = false;
          issues.push(createIssue('SUPPRESS-GOV-007', 'error', `Suppression entry expired on ${normalized.expiresAt}.`, {
            path: normalizeSlashes(path.relative(rootDir, suppressionPath)),
            ruleId: normalized.ruleId,
            file: normalized.file,
            expiresAt: normalized.expiresAt,
          }));
        }
      }
      if (!normalized.scope && !normalized.file) {
        valid = false;
        issues.push(createIssue('SUPPRESS-GOV-008', 'error', 'Suppression entry is missing explicit scope.', {
          path: normalizeSlashes(path.relative(rootDir, suppressionPath)),
          ruleId: normalized.ruleId,
        }));
      }
      if (normalized.line !== null && !Number.isFinite(normalized.line)) {
        valid = false;
        issues.push(createIssue('SUPPRESS-GOV-009', 'error', 'Suppression entry line must be numeric when provided.', {
          path: normalizeSlashes(path.relative(rootDir, suppressionPath)),
          ruleId: normalized.ruleId,
          file: normalized.file,
        }));
      }
      if (valid) {
        entries.push(normalized);
      }
    }
  }

  return {
    suppressionPath,
    strict,
    ledgerOut: ledgerOut && ledgerOut !== true ? path.resolve(rootDir, String(ledgerOut)) : '',
    entries,
    issues,
    rawSource,
  };
}

function findingMatchesSuppression(auditId, finding, suppression) {
  const auditMatch = !suppression.audit || suppression.audit === '*' || suppression.audit === auditId;
  if (!auditMatch) return false;
  const ruleMatch = !suppression.ruleId || suppression.ruleId === '*' || suppression.ruleId === String(finding.ruleId || '');
  if (!ruleMatch) return false;
  const categoryMatch = !suppression.category || suppression.category === '*' || suppression.category === String(finding.category || '');
  if (!categoryMatch) return false;
  const severityMatch = !suppression.severity || suppression.severity === '*' || suppression.severity.toLowerCase() === String(finding.severity || '').toLowerCase();
  if (!severityMatch) return false;
  const fileValue = normalizeSlashes(finding.file || '');
  const fileMatch = !suppression.file || matchesPattern(fileValue, suppression.file);
  if (!fileMatch) return false;
  const lineMatch = suppression.line === null || suppression.line === undefined || Number(suppression.line) === Number(finding.line || 0);
  if (!lineMatch) return false;
  if (suppression.scope && suppression.scope !== 'repo') {
    const scopePattern = suppression.scope.includes('*') ? suppression.scope : `${String(suppression.scope).replace(/\/$/, '')}*`;
    if (!matchesPattern(fileValue, scopePattern)) return false;
  }
  return true;
}

function fingerprintFinding(finding) {
  return [finding.ruleId || '', finding.file || '', Number(finding.line || 0), finding.category || ''].join('|');
}

function applyGovernedSuppressions(auditId, findings, suppressionState) {
  const activeFindings = [];
  const suppressedFindings = [];
  const matches = [];
  for (const finding of findings || []) {
    const suppression = (suppressionState.entries || []).find((entry) => findingMatchesSuppression(auditId, finding, entry));
    if (!suppression) {
      activeFindings.push(finding);
      continue;
    }
    suppressedFindings.push({
      ...finding,
      suppressedBy: {
        owner: suppression.owner,
        reason: suppression.reason,
        expiresAt: suppression.expiresAt,
        scope: suppression.scope,
        file: suppression.file,
        safe: suppression.safe,
      },
    });
    matches.push({
      fingerprint: fingerprintFinding(finding),
      ruleId: finding.ruleId || '',
      file: finding.file || '',
      line: Number(finding.line || 0),
      owner: suppression.owner,
      reason: suppression.reason,
      expiresAt: suppression.expiresAt,
      safe: suppression.safe,
    });
  }
  return {
    activeFindings,
    suppressedFindings,
    matches,
  };
}

module.exports = {
  applyGovernedSuppressions,
  findingMatchesSuppression,
  fingerprintFinding,
  loadGovernedSuppressions,
  normalizeExtraValue,
  parseBoolean,
  resolveSuppressionPath,
};
