#!/usr/bin/env node
const path = require('path');
const { lineOfIndex, relativeToRoot } = require('../../../_shared/audit_toolkit');

function push(findings, item) {
  findings.push({
    severity: item.severity || 'medium',
    category: item.category || 'dangerous-api',
    line: item.line || 1,
    message: item.message || 'Security-sensitive API usage detected.',
    evidence: item.evidence || '',
    confidence: item.confidence || 'medium',
    remediation: item.remediation || 'Review the call site and add an explicit security guard.',
  });
}

function scanPattern(findings, sourceText, regex, buildFinding) {
  let match;
  while ((match = regex.exec(sourceText)) !== null) {
    push(findings, buildFinding(match));
  }
}

function getAstSecurityFindings({ filePath, sourceText }) {
  const findings = [];
  const source = String(sourceText || '');

  scanPattern(findings, source, /\beval\s*\(/g, (match) => ({
    severity: 'critical',
    category: 'dangerous-eval',
    line: lineOfIndex(source, match.index),
    message: 'Dynamic eval detected in application code.',
    evidence: match[0],
    confidence: 'high',
    remediation: 'Remove eval and replace it with explicit, typed control flow.',
  }));

  scanPattern(findings, source, /\bnew\s+Function\s*\(/g, (match) => ({
    severity: 'critical',
    category: 'dangerous-eval',
    line: lineOfIndex(source, match.index),
    message: 'Dynamic Function constructor detected.',
    evidence: match[0],
    confidence: 'high',
    remediation: 'Remove dynamic code execution and replace it with explicit handlers.',
  }));

  scanPattern(findings, source, /\bdangerouslySetInnerHTML\b/g, (match) => ({
    severity: 'high',
    category: 'dangerous-html',
    line: lineOfIndex(source, match.index),
    message: 'dangerouslySetInnerHTML detected.',
    evidence: match[0],
    confidence: 'high',
    remediation: 'Avoid injecting unsanitized HTML or sanitize strictly before rendering.',
  }));

  scanPattern(findings, source, /\bLinking\.openURL\s*\(([^)]*)\)/g, (match) => ({
    severity: /https?:\/\//i.test(match[1]) ? 'medium' : 'high',
    category: 'unsafe-linking',
    line: lineOfIndex(source, match.index),
    message: 'Linking.openURL used without an obvious allowlist guard.',
    evidence: match[0].slice(0, 220),
    confidence: /https?:\/\//i.test(match[1]) ? 'medium' : 'high',
    remediation: 'Validate or allowlist outbound URLs before calling Linking.openURL.',
  }));

  scanPattern(findings, source, /<WebView[\s\S]{0,260}?javaScriptEnabled\s*=\s*{?true}?/g, (match) => ({
    severity: 'high',
    category: 'webview-js-enabled',
    line: lineOfIndex(source, match.index),
    message: 'WebView has javascript enabled; verify origin trust and bridge isolation.',
    evidence: match[0].slice(0, 220),
    confidence: 'medium',
    remediation: 'Restrict origins, disable mixed content, and validate any injected bridge or URL input.',
  }));

  scanPattern(findings, source, /\bAsyncStorage\.(?:setItem|multiSet)\s*\(([^)]*)\)/g, (match) => {
    const payload = String(match[1] || '');
    const highRisk = /(token|secret|password|session|jwt|refresh)/i.test(payload);
    return {
      severity: highRisk ? 'high' : 'medium',
      category: highRisk ? 'sensitive-storage' : 'local-storage-review',
      line: lineOfIndex(source, match.index),
      message: highRisk
        ? 'Potentially sensitive material appears to be stored in AsyncStorage.'
        : 'AsyncStorage write detected in a security-sensitive review scope.',
      evidence: match[0].slice(0, 220),
      confidence: highRisk ? 'high' : 'medium',
      remediation: highRisk
        ? 'Move secrets and tokens to SecureStore or a stronger secure-storage abstraction.'
        : 'Verify that local storage is appropriate for the written data and that tamper/replay risks are understood.',
    };
  });

  scanPattern(findings, source, /\b(?:SUPABASE_SERVICE_ROLE_KEY|service_role)\b/g, (match) => ({
    severity: 'critical',
    category: 'service-role-material',
    line: lineOfIndex(source, match.index),
    message: 'Service-role credential material or marker detected in app code.',
    evidence: match[0],
    confidence: 'high',
    remediation: 'Keep service-role credentials server-side only and remove them from client bundles.',
  }));

  scanPattern(findings, source, /\bfetch\s*\([^)]*\{[\s\S]{0,220}?Authorization\s*:/g, (match) => ({
    severity: 'medium',
    category: 'manual-auth-header',
    line: lineOfIndex(source, match.index),
    message: 'Manual Authorization header construction detected.',
    evidence: match[0].slice(0, 220),
    confidence: 'medium',
    remediation: 'Centralize auth header creation and validate token scope before request dispatch.',
  }));

  scanPattern(findings, source, /\bpostMessage\s*\(/g, (match) => ({
    severity: 'medium',
    category: 'message-bridge-review',
    line: lineOfIndex(source, match.index),
    message: 'Message bridge usage detected; verify origin and payload validation.',
    evidence: match[0],
    confidence: 'medium',
    remediation: 'Validate bridge message origin and sanitize any untrusted payload before use.',
  }));

  return findings.map((finding) => ({
    ...finding,
    file: relativeToRoot(process.cwd(), filePath),
  }));
}

module.exports = {
  getAstSecurityFindings,
};
