#!/usr/bin/env node
// Generate a Claude Code skills mirror (.claude/skills) from the canonical .agents/skills suite.
// Each Claude skill is a thin, spec-compliant wrapper that reuses the same canonical scripts/docs
// under .agents/skills, so the two surfaces never diverge.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.argv.includes('--root')
  ? process.argv[process.argv.indexOf('--root') + 1]
  : '.';
const SK = path.join(ROOT, '.agents', 'skills');
const OUT = path.join(ROOT, '.claude', 'skills');

const manifest = JSON.parse(fs.readFileSync(path.join(SK, 'SUITE_MANIFEST.json'), 'utf8'));
const catalog = JSON.parse(fs.readFileSync(path.join(SK, 'COMMAND_CATALOG.json'), 'utf8'));
const catMap = new Map(catalog.skills.map((s) => [s.id, s]));

function frontmatterDescription(id) {
  const sp = path.join(SK, id, 'SKILL.md');
  if (fs.existsSync(sp)) {
    const txt = fs.readFileSync(sp, 'utf8');
    const m = txt.match(/^---\s*[\s\S]*?\bdescription:\s*([\s\S]*?)\n(?:[a-zA-Z_]+:|---)/);
    if (m) return m[1].replace(/\s+/g, ' ').trim();
  }
  const cp = path.join(SK, id, 'references', 'skill-contract.json');
  if (fs.existsSync(cp)) {
    try { return JSON.parse(fs.readFileSync(cp, 'utf8')).description || ''; } catch {}
  }
  return '';
}

function clamp(s, n) { return s.length > n ? s.slice(0, n - 1).trimEnd() + '\u2026' : s; }

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const rows = [];
for (const entry of manifest.skills) {
  const id = entry.id;
  const cat = catMap.get(id) || {};
  const desc = clamp(frontmatterDescription(id) || `Repo-aware ${id} skill.`, 900);
  const dir = path.join(OUT, id);
  fs.mkdirSync(dir, { recursive: true });

  const isRef = !entry.primaryScript;
  const canonical = `.agents/skills/${id}`;
  const cmds = [];
  if (cat.featureCommand) cmds.push(['Feature scope', cat.featureCommand]);
  if (cat.patchCommand) cmds.push(['Patch / changed-files scope', cat.patchCommand]);
  if (cat.advancedCommand) cmds.push(['Advanced', cat.advancedCommand]);

  let body = `---\nname: ${id}\ndescription: ${desc}\n---\n\n`;
  body += `# ${id} (Claude Code skill)\n\n`;
  body += `This is the Claude Code wrapper for the canonical repo-aware skill at \`${canonical}\`. `;
  body += `It reuses the same scanner logic, rule catalog, and operating playbook so the Claude and \`.agents\` surfaces never diverge.\n\n`;
  body += `## When to use\n\n`;
  for (const w of (entry.primaryUseCases || cat.whenToUse || [])) body += `- ${w}\n`;
  body += `\n## Read first\n\n`;
  body += `1. \`${canonical}/SKILL.md\` — full instructions\n`;
  body += `2. \`${canonical}/references/operating-playbook.md\` — repo-aware read order + checklist\n`;
  body += `3. \`${canonical}/references/skill-contract.json\` — machine-readable contract\n`;
  body += `4. \`.agents/skills/REPO_HOTSPOTS_BY_SKILL.md\` and \`.agents/skills/REPO_CONTEXT.md\`\n\n`;
  if (isRef) {
    body += `## Outputs\n\nGuidance only — this is a reference skill and emits no executable scanner artifacts.\n\n`;
  } else {
    body += `## How to run\n\nRun from the repo root with Node:\n\n`;
    for (const [label, cmd] of cmds) body += `**${label}:**\n\n\`\`\`bash\n${cmd}\n\`\`\`\n\n`;
    body += `Scope to a patch with \`--changed-files=<csv>\` or \`--changed-files-file=<path>\`. `;
    body += `Exit codes: \`0\` clean, \`2\` completed-with-blocking-findings, \`1\` failure.\n\n`;
  }
  body += `## Follow-up skills\n\n`;
  for (const f of (entry.followUpSkills || cat.followUpSkills || [])) body += `- \`${f}\`\n`;
  body += `\n> Canonical source of truth: \`${canonical}\`. Do not fork logic here; regenerate this wrapper with \`node .agents/skills/_tools/build-claude-skills.mjs --root .\`.\n`;

  fs.writeFileSync(path.join(dir, 'SKILL.md'), body);
  rows.push(`| \`${id}\` | ${isRef ? 'reference' : (entry.kind || 'scanner')} | \`${canonical}\` |`);
}

const readme = `# Claude Code Skills (generated mirror)\n\n`
  + `This folder is a **generated** Claude Code mirror of the canonical repo-aware suite at \`.agents/skills/\`.\n\n`
  + `Each \`SKILL.md\` here is a thin, spec-compliant Claude Code wrapper (YAML frontmatter + usage) that points back to the canonical skill. All scanner logic, rule catalogs, and playbooks live in \`.agents/skills/\` so the two surfaces cannot drift.\n\n`
  + `## Regenerate\n\n\`\`\`bash\nnode .agents/skills/_tools/build-claude-skills.mjs --root .\n\`\`\`\n\n`
  + `## Skills\n\n| Skill | Kind | Canonical source |\n| --- | --- | --- |\n${rows.join('\n')}\n`;
fs.writeFileSync(path.join(OUT, 'README.md'), readme);

console.log('Generated', manifest.skills.length, 'Claude skills at', OUT);
