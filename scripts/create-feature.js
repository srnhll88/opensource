#!/usr/bin/env node

/**
 * Expo Local-First Starter Kit — Feature Scaffolder CLI
 *
 * Interactive Developer Experience (DX) tool that helps scaffold a new feature.
 * Generates:
 *   1. Feature registry TypeScript snippet
 *   2. Basic PostgreSQL migration SQL template
 *   3. i18n translation JSON template
 *   4. Guide/next steps
 *
 * Usage:  node scripts/create-feature.js
 */

'use strict';

const fs = require('fs');
const path = require('path');
const readline = require('readline');

// ANSI helpers
const c = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  bGreen: '\x1b[92m',
  bYellow: '\x1b[93m',
  bCyan: '\x1b[96m',
};

const paint = (colour, text) => `${colour}${text}${c.reset}`;

const log = {
  info: (msg) => console.log(`${c.bold}${c.blue}ℹ${c.reset}  ${msg}`),
  success: (msg) => console.log(`${c.bGreen}✔${c.reset}  ${msg}`),
  warn: (msg) => console.log(`${c.bYellow}⚠${c.reset}  ${msg}`),
  error: (msg) => console.log(`${c.bRed}✖${c.reset}  ${msg}`),
  divider: () => console.log(paint(c.dim, '─'.repeat(60))),
  blank: () => console.log(),
};

function printHeader() {
  console.log();
  console.log(paint(c.bold + c.magenta, '  🔨  Expo Local-First Starter Kit — Feature Scaffolder'));
  console.log(paint(c.dim, '      Generate schemas, migrations, and localization instantly'));
  log.divider();
  log.blank();
}

async function main() {
  printHeader();

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const ask = (question, defaultVal = '') =>
    new Promise((resolve) => {
      const qText = defaultVal ? `${question} (${defaultVal})` : question;
      rl.question(`  ${paint(c.bCyan, '?')} ${qText}: `, (ans) => {
        resolve(ans.trim() || defaultVal);
      });
    });

  try {
    // 1. Get feature name
    const rawFeatureName = await ask('Feature Name (e.g. Projects, Habits)');
    if (!rawFeatureName) {
      log.error('Feature name is required.');
      process.exit(1);
    }

    const featureSlug = rawFeatureName.toLowerCase().replace(/[^a-z0-9]/g, '');
    const pascalName = rawFeatureName.charAt(0).toUpperCase() + rawFeatureName.slice(1);

    // 2. Get table names
    const rawTables = await ask('Table Names (comma-separated, e.g. projects, tasks)');
    const tableNames = rawTables
      .split(',')
      .map((t) =>
        t
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9_]/g, '')
      )
      .filter((t) => t.length > 0);

    log.blank();
    log.info(`Scaffolding feature: ${paint(c.bold + c.bCyan, pascalName)}`);
    log.info(`Tables: ${paint(c.bold, tableNames.map((t) => `${featureSlug}_${t}`).join(', '))}`);
    log.divider();

    // 3. Create translation JSON template files
    const locales = ['en', 'tr'];
    const localizationFolder = path.resolve(__dirname, '..', 'localization', 'translations');

    for (const locale of locales) {
      const localePath = path.join(localizationFolder, locale);
      if (!fs.existsSync(localePath)) {
        fs.mkdirSync(localePath, { recursive: true });
      }

      const filePath = path.join(localePath, `${featureSlug}.json`);
      const transObj = {
        title: pascalName,
        actions: {
          create: `Create ${pascalName}`,
          edit: `Edit ${pascalName}`,
          delete: `Delete ${pascalName}`,
          save: 'Save',
          cancel: 'Cancel',
        },
        states: {
          empty: `No ${rawFeatureName.toLowerCase()} data found`,
          loading: `Loading ${rawFeatureName.toLowerCase()}…`,
        },
      };

      // Add table keys
      for (const t of tableNames) {
        transObj[t] = {
          name: t.charAt(0).toUpperCase() + t.slice(1),
          create_success: `${t.charAt(0).toUpperCase() + t.slice(1)} created successfully`,
          delete_confirm: `Are you sure you want to delete this ${t}?`,
        };
      }

      fs.writeFileSync(filePath, JSON.stringify(transObj, null, 2), 'utf8');
      log.success(
        `Created localization file: ${paint(c.dim, `localization/translations/${locale}/${featureSlug}.json`)}`
      );
    }

    // 4. Generate SQL Migration file
    const supabaseMigrationsFolder = path.resolve(__dirname, '..', 'supabase', 'migrations');
    if (!fs.existsSync(supabaseMigrationsFolder)) {
      fs.mkdirSync(supabaseMigrationsFolder, { recursive: true });
    }

    const timestamp = new Date()
      .toISOString()
      .replace(/[^0-9]/g, '')
      .slice(0, 14);
    const migrationFilename = `${timestamp}_create_${featureSlug}_tables.sql`;
    const migrationPath = path.join(supabaseMigrationsFolder, migrationFilename);

    let migrationSql = `-- Migration: Create ${pascalName} Tables\n`;
    migrationSql += `-- Generated on ${new Date().toISOString()}\n\n`;

    for (const t of tableNames) {
      const fullTableName = `${featureSlug}_${t}`;
      migrationSql += `-- ============================================================================\n`;
      migrationSql += `-- ${fullTableName.toUpperCase()} TABLE\n`;
      migrationSql += `-- ============================================================================\n\n`;
      migrationSql += `CREATE TABLE public.${fullTableName} (\n`;
      migrationSql += `    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),\n`;
      migrationSql += `    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,\n`;
      migrationSql += `    name TEXT NOT NULL,\n`;
      migrationSql += `    description TEXT,\n`;
      migrationSql += `    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,\n`;
      migrationSql += `    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,\n`;
      migrationSql += `    deleted_at TIMESTAMPTZ\n`;
      migrationSql += `);\n\n`;
      migrationSql += `-- RLS Policies\n`;
      migrationSql += `ALTER TABLE public.${fullTableName} ENABLE ROW LEVEL SECURITY;\n\n`;
      migrationSql += `CREATE POLICY "Users can manage their own ${fullTableName}" ON public.${fullTableName}\n`;
      migrationSql += `    FOR ALL USING (auth.uid() = user_id);\n\n`;
      migrationSql += `-- Publication for PowerSync replication\n`;
      migrationSql += `ALTER KEYSPACE public.${fullTableName} REPLICA IDENTITY FULL; -- if on RDS\n\n`;
    }

    fs.writeFileSync(migrationPath, migrationSql, 'utf8');
    log.success(
      `Created Supabase migration: ${paint(c.dim, `supabase/migrations/${migrationFilename}`)}`
    );

    // 5. Output Registry TS Code Snippet
    log.divider();
    console.log(
      paint(c.bold + c.bGreen, '  📋 Feature Registry Entry Snippet (add to your registry):')
    );
    log.blank();

    let registryCode = `// Feature Registry Config for ${pascalName}\n`;
    registryCode += `export const ${featureSlug}Feature = {\n`;
    registryCode += `  name: '${featureSlug}',\n`;
    registryCode += `  displayName: '${pascalName}',\n`;
    registryCode += `  tables: {\n`;
    for (const t of tableNames) {
      registryCode += `    ${t}: '${featureSlug}_${t}',\n`;
    }
    registryCode += `  },\n`;
    registryCode += `  namespaces: ['${featureSlug}'],\n`;
    registryCode += `};\n`;

    console.log(paint(c.cyan, registryCode));
    log.divider();

    // 6. Detailed Next Steps Instructions
    console.log(paint(c.bold, '  👉 Next Steps:'));
    log.blank();
    console.log(`    1. Edit your tables and indices in the generated migration file:`);
    console.log(`       ${paint(c.bCyan, `supabase/migrations/${migrationFilename}`)}`);
    console.log(
      `    2. Run: ${paint(c.bCyan, 'node scripts/reset-db.js')} to apply changes locally.`
    );
    console.log(
      `    3. Add sync rules in ${paint(c.dim, 'database/sync-rules/sync-rules.yaml')} for these tables.`
    );
    console.log(
      `    4. Create PowerSync TypeScript schema tables in ${paint(c.dim, 'database/schemas/')} under a new file.`
    );
    console.log(`    5. Import your new schema into ${paint(c.dim, 'database/schema.ts')}.`);
    log.blank();
  } catch (err) {
    log.error(`Scaffolding failed: ${err.message}`);
  } finally {
    rl.close();
  }
}

main();
