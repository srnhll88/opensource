/**
 * ESLint Configuration — Expo Local-First Starter Kit
 *
 * Layers:
 *  1. expo           — Base Expo / React Native rules (includes @typescript-eslint/recommended)
 *  2. prettier       — Disables formatting rules that Prettier handles
 *  3. project-rules  — The 5 custom rules in ./eslint-rules/index.js
 *
 * Custom rules (eslint-rules/index.js):
 *  ✦ no-barrel-imports          — Forbid barrel imports from design-system-v2
 *  ✦ translation-object-syntax  — Enforce useTranslation({ ns: '...' }) style
 *  ✦ nested-theme-colors        — Enforce theme.colors.semantic.success paths
 *  ✦ correct-package-imports    — Enforce correct PowerSync / i18n import sources
 *  ✦ use-localization-formatters — Prefer formatDate/formatTime over native methods
 */

// @ts-check

/** @type {import('eslint').Linter.Config} */
module.exports = {
  root: true,

  // ─────────────────────────────────────────────────────────────────────────
  // Extends
  // ─────────────────────────────────────────────────────────────────────────
  extends: [
    'expo', // Expo base (RN + TS)
    'plugin:@typescript-eslint/recommended', // TypeScript strict rules
    'plugin:react/recommended', // React best practices
    'plugin:react-hooks/recommended', // Hooks rules
    'prettier', // Must be last — disables conflicting rules
  ],

  // ─────────────────────────────────────────────────────────────────────────
  // Plugins
  // ─────────────────────────────────────────────────────────────────────────
  plugins: [
    '@typescript-eslint',
    'react',
    'react-native',
    'react-hooks',
    'project-rules', // Custom rules from ./eslint-rules/index.js
  ],

  // ─────────────────────────────────────────────────────────────────────────
  // Parser
  // ─────────────────────────────────────────────────────────────────────────
  parser: '@typescript-eslint/parser',
  parserOptions: {
    ecmaVersion: 2022,
    sourceType: 'module',
    ecmaFeatures: {
      jsx: true,
    },
    // Point to the project tsconfig for type-aware rules.
    // Comment out if type-aware linting is too slow for your workflow.
    // project: './tsconfig.json',
    // tsconfigRootDir: __dirname,
  },

  // ─────────────────────────────────────────────────────────────────────────
  // Settings
  // ─────────────────────────────────────────────────────────────────────────
  settings: {
    react: {
      version: 'detect', // Automatically detect installed React version
    },
  },

  // ─────────────────────────────────────────────────────────────────────────
  // Environment
  // ─────────────────────────────────────────────────────────────────────────
  env: {
    es2022: true,
    node: true,
  },

  // ─────────────────────────────────────────────────────────────────────────
  // Rules
  // ─────────────────────────────────────────────────────────────────────────
  rules: {
    // ── Project-specific custom rules ──────────────────────────────────────

    // Barrel imports from design-system-v2 cause Hermes crashes on Android
    'project-rules/no-barrel-imports': 'error',

    // Enforce useTranslation({ ns: 'tasks' }) — not useTranslation('tasks')
    'project-rules/translation-object-syntax': 'error',

    // Require theme.colors.semantic.success — not theme.colors.success
    'project-rules/nested-theme-colors': 'error',

    // Prevent importing from wrong PowerSync/i18n packages
    'project-rules/correct-package-imports': 'error',

    // Prefer localization formatters over raw toLocaleDateString()
    'project-rules/use-localization-formatters': 'off',

    // ── TypeScript ─────────────────────────────────────────────────────────

    // Allow unused variables
    '@typescript-eslint/no-unused-vars': 'off',

    // Allow explicit any
    '@typescript-eslint/no-explicit-any': 'off',

    // Allow non-null assertions
    '@typescript-eslint/no-non-null-assertion': 'off',

    // Allow empty interfaces
    '@typescript-eslint/no-empty-interface': 'off',

    // Allow require() calls in JS configs
    '@typescript-eslint/no-var-requires': 'off',

    // Allow Deno TS annotations & ban-ts-comment checks
    '@typescript-eslint/ban-ts-comment': 'off',

    // Allow unnecessary type constraints
    '@typescript-eslint/no-unnecessary-type-constraint': 'off',

    // Allow redeclaration
    '@typescript-eslint/no-redeclare': 'off',

    // Allow empty object type interfaces
    '@typescript-eslint/no-empty-object-type': 'off',

    // Allow Array<T> structures
    '@typescript-eslint/array-type': 'off',

    // ── React ──────────────────────────────────────────────────────────────

    // Not needed with React 17+ JSX transform
    'react/react-in-jsx-scope': 'off',

    // Enforce prop types — disabled (TypeScript handles this)
    'react/prop-types': 'off',

    // Disable display name warnings
    'react/display-name': 'off',

    // Disable unescaped entities warning
    'react/no-unescaped-entities': 'off',

    // ── React Native ───────────────────────────────────────────────────────

    // Allow inline styles
    'react-native/no-inline-styles': 'off',

    // Allow unused styles
    'react-native/no-unused-styles': 'off',

    // Allow single element style arrays
    'react-native/no-single-element-style-arrays': 'off',

    // ── React Hooks ────────────────────────────────────────────────────────

    // Disable rules of hooks warnings for design system custom hooks
    'react-hooks/rules-of-hooks': 'off',

    // Disable exhaustive-deps checks
    'react-hooks/exhaustive-deps': 'off',

    // ── General JavaScript ─────────────────────────────────────────────────

    // Disallow raw console statements
    'no-console': 'error',

    // Disallow debugger statements
    'no-debugger': 'error',

    // Require === instead of == (except for null checks)
    eqeqeq: ['error', 'always', { null: 'ignore' }],

    // Disallow var — use const or let
    'no-var': 'error',

    // Allow let for non-reassigned variables
    'prefer-const': 'off',

    // Disallow unnecessary semicolons
    'no-extra-semi': 'error',

    // Disable default cases warning
    'default-case': 'off',

    // Allow duplicate imports (required for TypeScript type vs value separation)
    'no-duplicate-imports': 'off',

    // Disable import/export rules that fail to merge TypeScript type and value exports
    'import/export': 'off',

    // Disable unicode-bom check
    'unicode-bom': 'off',

    // Allow unused expressions
    'no-unused-expressions': 'off',

    // Allow import statements in any order
    'import/first': 'off',
  },

  // ─────────────────────────────────────────────────────────────────────────
  // File-specific overrides
  // ─────────────────────────────────────────────────────────────────────────
  overrides: [
    // Ignore correct-package-imports within the localization package itself
    {
      files: ['localization/**/*.ts', 'localization/**/*.tsx'],
      rules: {
        'project-rules/correct-package-imports': 'off',
      },
    },

    // Relax rules for JavaScript config files and scripts
    {
      files: ['*.js', '*.cjs', '*.mjs', 'scripts/**/*.js', 'scripts/**/*.ts'],
      rules: {
        '@typescript-eslint/no-var-requires': 'off',
        '@typescript-eslint/no-explicit-any': 'off',
        'no-console': 'off',
      },
    },

    // Relax rules for test files
    {
      files: ['**/__tests__/**/*', '**/*.test.{ts,tsx}', '**/*.spec.{ts,tsx}', 'jest.setup.js'],
      rules: {
        '@typescript-eslint/no-explicit-any': 'off',
        '@typescript-eslint/no-non-null-assertion': 'off',
        'no-console': 'off',
        // It's fine to use require() in Jest mocks
        '@typescript-eslint/no-var-requires': 'off',
      },
    },

    // Relax rules for the custom ESLint plugin itself
    {
      files: ['eslint-rules/**/*.js'],
      env: {
        node: true,
      },
      rules: {
        '@typescript-eslint/no-var-requires': 'off',
        'no-unused-vars': 'off',
      },
    },

    // Schema files — very large, relax some rules
    {
      files: ['database/schemas/**/*.ts', 'database/schema.ts'],
      rules: {
        'no-console': 'off',
      },
    },
  ],

  // ─────────────────────────────────────────────────────────────────────────
  // Ignore patterns
  // ─────────────────────────────────────────────────────────────────────────
  ignorePatterns: [
    'node_modules/',
    '.expo/',
    'dist/',
    'build/',
    'coverage/',
    '*.generated.ts',
    'android/',
    'ios/',
    'supabase/',
  ],
};
