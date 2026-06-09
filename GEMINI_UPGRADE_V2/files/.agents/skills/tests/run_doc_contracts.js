#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

function parseArgs(argv) {
  const args = { root: process.cwd(), report: '' };
  for (let i = 0; i < argv.length; i += 1) {
    const raw = argv[i];
    if (raw === '--root' && argv[i + 1]) {
      args.root = path.resolve(argv[i + 1]);
      i += 1;
      continue;
    }
    if (raw.startsWith('--root=')) {
      args.root = path.resolve(raw.slice('--root='.length));
      continue;
    }
    if (raw === '--report' && argv[i + 1]) {
      args.report = path.resolve(args.root, argv[i + 1]);
      i += 1;
      continue;
    }
    if (raw.startsWith('--report=')) {
      args.report = path.resolve(args.root, raw.slice('--report='.length));
      continue;
    }
  }
  return args;
}

function read(filePath) {
  return fs.readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n');
}

function hasAny(text, needles) {
  return needles.some((needle) => text.includes(needle));
}

function fail(result, message) {
  result.ok = false;
  result.errors.push(message);
}

function hasFrontmatter(skillText) {
  return skillText.startsWith('---\n') && skillText.indexOf('\n---\n') > 0;
}

const args = parseArgs(process.argv.slice(2));
const skillsRoot = path.join(args.root, '.agents', 'skills');
const manifest = JSON.parse(read(path.join(skillsRoot, 'SUITE_MANIFEST.json')));
const results = [];

for (const entry of manifest.skills) {
  const skillRoot = path.join(skillsRoot, entry.id);
  const readme = read(path.join(skillRoot, 'README.md'));
  const skill = read(path.join(skillRoot, 'SKILL.md'));
  const result = { id: entry.id, ok: true, errors: [] };

  if (!hasFrontmatter(skill)) {
    fail(result, 'SKILL.md is missing frontmatter.');
  }
  if (!skill.includes(`name: ${entry.id}`)) {
    fail(result, 'SKILL.md frontmatter name drifted.');
  }

  const docs = [readme, skill];
  const joinedDocs = `${readme}\n${skill}`;
  if (entry.primaryScript) {
    docs.forEach((text, index) => {
      const label = index === 0 ? 'README.md' : 'SKILL.md';
      if (!text.includes(entry.primaryScript)) {
        fail(result, `${label} does not mention primaryScript ${entry.primaryScript}`);
      }
    });
  }

  if (Array.isArray(entry.secondaryScripts)) {
    for (const secondary of entry.secondaryScripts) {
      if (!hasAny(`${readme}\n${skill}`, [secondary])) {
        fail(result, `Docs do not mention secondary script ${secondary}`);
      }
    }
  }

  if (entry.supportsChangedFiles) {
    docs.forEach((text, index) => {
      const label = index === 0 ? 'README.md' : 'SKILL.md';
      if (!hasAny(text, ['--changed-files', '--changed-files-file'])) {
        fail(result, `${label} is missing changed-files guidance.`);
      }
    });
  }

  if (entry.supportsRoot) {
    docs.forEach((text, index) => {
      const label = index === 0 ? 'README.md' : 'SKILL.md';
      if (!text.includes('--root')) {
        fail(result, `${label} is missing --root guidance.`);
      }
    });
  }

  if (entry.supportsGovernedSuppressions) {
    docs.forEach((text, index) => {
      const label = index === 0 ? 'README.md' : 'SKILL.md';
      if (!text.includes('--suppressions')) {
        fail(result, `${label} is missing suppression guidance.`);
      }
      if (!text.includes('--strict-suppressions')) {
        fail(result, `${label} is missing strict suppression guidance.`);
      }
    });
  }

  if (Array.isArray(entry.artifacts)) {
    const joined = `${readme}\n${skill}`;
    if (entry.artifacts.includes('json') && !/JSON/i.test(joined)) {
      fail(result, 'Docs are missing JSON artifact guidance.');
    }
    if (entry.artifacts.includes('markdown') && !/Markdown/i.test(joined)) {
      fail(result, 'Docs are missing Markdown artifact guidance.');
    }
    if (entry.artifacts.includes('sarif') && !/SARIF/i.test(joined)) {
      fail(result, 'Docs are missing SARIF artifact guidance.');
    }
  }

  docs.forEach((text, index) => {
    const label = index === 0 ? 'README.md' : 'SKILL.md';
    if (!text.includes('references/skill-contract.json')) {
      fail(result, `${label} is missing skill-contract guidance.`);
    }
    if (!text.includes('references/operating-playbook.md')) {
      fail(result, `${label} is missing operating-playbook guidance.`);
    }
  });

  if (!entry.primaryScript) {
    if (!/guidance only|does not emit scanner artifacts|does not have an executable scanner/i.test(joinedDocs)) {
      fail(result, 'Reference-only skill docs do not clearly say the skill is guidance-only.');
    }
  }

  results.push(result);
}

const ok = results.every((item) => item.ok);
if (args.report) {
  fs.mkdirSync(path.dirname(args.report), { recursive: true });
  fs.writeFileSync(args.report, `${JSON.stringify({ ok, results }, null, 2)}\n`, 'utf8');
}

results.forEach((item) => {
  if (item.ok) {
    console.log(`PASS doc-contract ${item.id}`);
  } else {
    console.log(`FAIL doc-contract ${item.id}`);
    item.errors.forEach((error) => console.log(`- ${error}`));
  }
});

process.exit(ok ? 0 : 1);
