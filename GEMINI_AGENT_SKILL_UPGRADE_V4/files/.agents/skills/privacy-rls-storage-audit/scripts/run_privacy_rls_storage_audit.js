#!/usr/bin/env node
// CLI options supported: --root, --changed-files, --changed-files-file, --output, --suppressions, --strict-suppressions
const fs = require('fs');
const path = require('path');
const {
  parseCommonArgsWithRoot,
  collectFiles,
  readText,
  lineOfIndex,
  relativeToRoot,
  writeAuditArtifacts,
  printSummary,
} = require('../../_shared/audit_toolkit');
const ROOT = path.resolve(__dirname, '..', '..', '..', '..');
function exists(root, rel) { return fs.existsSync(path.join(root, rel)); }
function add(findings, ruleId, severity, category, file, line, message, evidence, remediation, confidence='high') {
  findings.push({ ruleId, severity, category, file, line: line || 1, message, evidence: String(evidence || '').slice(0, 240), remediation, confidence });
}
function lineOf(text, needle) { const idx = text.indexOf(needle); return idx >= 0 ? lineOfIndex(text, idx) : 1; }

const RULES = [
  { ruleId: 'PRV-RLS-001', severity: 'error', category: 'rls', message: 'Supabase table is created without nearby row level security enablement.', remediation: 'Enable RLS and add least-privilege policies for every app table.', confidence: 'medium' },
  { ruleId: 'PRV-RLS-002', severity: 'error', category: 'rls', message: 'RLS policy contains broad true/using true condition.', remediation: 'Restrict policies to auth.uid(), ownership, team membership, or explicit service boundary.', confidence: 'high' },
  { ruleId: 'PRV-RLS-003', severity: 'error', category: 'secrets', message: 'Service role or privileged Supabase key appears in client-reachable code.', remediation: 'Move service-role operations to Supabase edge functions or CI secrets.', confidence: 'high' },
  { ruleId: 'PRV-RLS-004', severity: 'warn', category: 'storage', message: 'Storage bucket appears public or unrestricted.', remediation: 'Use private buckets plus signed URLs unless public access is intentionally documented.', confidence: 'medium' },
  { ruleId: 'PRV-RLS-005', severity: 'warn', category: 'pii', message: 'Potential PII logging or analytics event detected.', remediation: 'Redact email/token/session/user payloads before logging or sending analytics.', confidence: 'medium' }
];
function runPrivacyRlsStorageAudit(options = {}) {
  const argv = Array.isArray(options.argv) ? options.argv : process.argv.slice(2);
  const { rootDir, args } = parseCommonArgsWithRoot(argv, { rootDir: options.rootDir || ROOT, dirs: ['supabase','database','auth','features','notifications','shared','config'], output: '.tmp/privacy-rls-storage.json', failOn: 'error' });
  const files = collectFiles(rootDir, args.dirs, { includeTests: args.includeTests, extensions: new Set(['.ts','.tsx','.js','.jsx','.sql','.yaml','.yml','.json']) });
  const findings = [];
  for (const filePath of files) {
    const rel = relativeToRoot(rootDir, filePath);
    const text = readText(filePath);
    if (/create\s+table/i.test(text) && !/enable\s+row\s+level\s+security/i.test(text) && rel.startsWith('supabase/migrations/')) {
      add(findings, 'PRV-RLS-001', 'error', 'rls', rel, lineOf(text, 'create table'), 'Migration creates a table without enabling row level security in the same file.', 'create table', 'Add ALTER TABLE ... ENABLE ROW LEVEL SECURITY and restrictive policies.');
    }
    const broad = text.match(/create\s+policy[\s\S]{0,500}(using|with\s+check)\s*\(\s*true\s*\)/i);
    if (broad) {
      const policyText = broad[0];
      const readOnlyAuthenticated = /for\s+select\s+to\s+authenticated/i.test(policyText) && !/\bfor\s+(?:insert|update|delete|all)\b/i.test(policyText.replace(/CREATE\s+POLICY\s+"[^"]*"/i, 'CREATE POLICY')); 
      const featureFlagPublicRead = /feature_flags/i.test(text) && readOnlyAuthenticated;
      add(findings, 'PRV-RLS-002', featureFlagPublicRead ? 'warn' : 'error', 'rls', rel, lineOf(text, broad[0]), featureFlagPublicRead ? 'Broad read-only authenticated RLS policy should be explicitly documented.' : 'Broad RLS policy allows true.', broad[0], featureFlagPublicRead ? 'Keep only if feature flags are intentionally readable by every authenticated user; document that decision.' : 'Constrain the policy with auth.uid() or ownership checks.');
    }
    const service = text.match(/(?:service_role|SUPABASE_SERVICE_ROLE|supabase_service_role|anon\s*service)/i);
    if (service && !/supabase\/functions|\.github\/workflows|scripts\//.test(rel)) add(findings, 'PRV-RLS-003', 'error', 'secrets', rel, lineOf(text, service[0]), 'Privileged Supabase key term appears outside server/CI-only surfaces.', service[0], 'Remove privileged key from client-reachable code.');
    const publicBucket = text.match(/createBucket|public\s*[:=]\s*true|public\s+bucket/i);
    if (publicBucket && /storage|bucket|supabase/.test(text)) add(findings, 'PRV-RLS-004', 'warn', 'storage', rel, lineOf(text, publicBucket[0]), 'Public/unrestricted storage bucket pattern detected.', publicBucket[0], 'Document intentional public access or make the bucket private with signed URL access.');
    const piiLog = text.match(/(?:console\.(?:log|warn|error)|logger\.(?:info|warn|error|debug))[\s\S]{0,160}(email|token|session|password|secret|authorization)/i);
    if (piiLog) add(findings, 'PRV-RLS-005', 'warn', 'pii', rel, lineOf(text, piiLog[0]), 'Potential sensitive data logging detected.', piiLog[0], 'Redact sensitive fields before logging.');
  }
  const written = writeAuditArtifacts({ rootDir, auditId: 'privacy-rls-storage-audit', title: 'Privacy RLS Storage Audit Report', output: args.output, options: args, findings, manualReviewQueue: findings, notes: ['Specialized Supabase RLS/storage/privacy scanner.'], extraJson: { filesScanned: files.length } });
  printSummary('privacy-rls-storage-audit', written.payload);
  return { ...written.payload, exitCode: written.shouldExitWithFailure ? 2 : 0, jsonPath: written.jsonPath, markdownPath: written.markdownPath, sarifPath: written.sarifPath };
}
if (require.main === module) process.exit(runPrivacyRlsStorageAudit().exitCode || 0);
module.exports = { runPrivacyRlsStorageAudit, RULES };
