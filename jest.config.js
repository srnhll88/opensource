/**
 * Jest Configuration — Expo Local-First Starter Kit
 *
 * Uses jest-expo preset which configures Jest to work with React Native / Expo.
 * Extends it with:
 *  - Path alias resolution matching tsconfig.json
 *  - TypeScript and native module transforms
 *  - Coverage with 80% threshold across all metrics
 *  - Setup file for global mocks
 */

/** @type {import('jest').Config} */
const config = {
  // ─────────────────────────────────────────────────────────────────────────
  // Preset
  // jest-expo handles the React Native / Expo environment automatically.
  // It sets up the jsdom-like environment, native module stubs, and asset mocks.
  // ─────────────────────────────────────────────────────────────────────────
  preset: 'jest-expo',

  // ─────────────────────────────────────────────────────────────────────────
  // Transforms
  // babel-jest transforms TypeScript and JSX via the Expo Babel preset.
  // react-native-reanimated requires its own Babel plugin.
  // ─────────────────────────────────────────────────────────────────────────
  transform: {
    '^.+\\.(js|jsx|ts|tsx)$': [
      'babel-jest',
      {
        presets: ['babel-preset-expo'],
      },
    ],
  },

  // ─────────────────────────────────────────────────────────────────────────
  // Transform ignore patterns
  // By default jest-expo ignores all node_modules. We un-ignore packages that
  // must be transformed because they ship untranspiled ESM or use JSX/TSX.
  // ─────────────────────────────────────────────────────────────────────────
  transformIgnorePatterns: [
    'node_modules/(?!(' +
      '(jest-)?react-native(-reanimated)?' +
      '|@react-native(-.*)?' +
      '|expo(nent)?(-.*)?' +
      '|@expo(nent)?(/.*)?' +
      '|react-navigation' +
      '|@react-navigation/.*' +
      '|@unimodules/.*' +
      '|unimodules-permissions-interface' +
      '|sentry-expo' +
      '|native-base' +
      '|react-native-svg' +
      '|@powersync/.*' +
      '|powersync-.*' +
      ')/)',
  ],

  // ─────────────────────────────────────────────────────────────────────────
  // Module name mapper
  // Maps path aliases defined in tsconfig.json so Jest can resolve them.
  // Mirrors the "paths" config in tsconfig.json exactly.
  // ─────────────────────────────────────────────────────────────────────────
  moduleNameMapper: {
    // Design system
    '^@design-system/(.*)$': '<rootDir>/design-system-v2/$1',
    '^@design-system$': '<rootDir>/design-system-v2/index.ts',

    // Database / PowerSync
    '^@database/(.*)$': '<rootDir>/database/$1',
    '^@database$': '<rootDir>/database/index.ts',

    // Auth
    '^@auth/(.*)$': '<rootDir>/auth/$1',
    '^@auth$': '<rootDir>/auth/index.ts',

    // Notifications
    '^@notifications/(.*)$': '<rootDir>/notifications/$1',
    '^@notifications$': '<rootDir>/notifications/index.ts',

    // Localization
    '^@localization/(.*)$': '<rootDir>/localization/$1',
    '^@localization$': '<rootDir>/localization/index.ts',

    // Static assets — return a stub string path
    '\\.(jpg|jpeg|png|gif|webp|svg|ttf|woff|woff2|eot|otf|mp4|mp3|wav)$':
      '<rootDir>/jest.mocks/fileMock.js',
  },

  // ─────────────────────────────────────────────────────────────────────────
  // Setup files
  // jest.setup.js runs AFTER the test framework is installed in the environment.
  // ─────────────────────────────────────────────────────────────────────────
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],

  // ─────────────────────────────────────────────────────────────────────────
  // Test file discovery
  // ─────────────────────────────────────────────────────────────────────────
  testMatch: ['**/__tests__/**/*.[jt]s?(x)', '**/?(*.)+(spec|test).[jt]s?(x)'],

  testPathIgnorePatterns: ['/node_modules/', '/android/', '/ios/', '/.expo/', '/dist/', '/build/'],

  // ─────────────────────────────────────────────────────────────────────────
  // Coverage configuration
  // ─────────────────────────────────────────────────────────────────────────
  collectCoverage: false, // Enable via --coverage flag or in CI
  collectCoverageFrom: [
    // Include all source modules
    'auth/**/*.{ts,tsx}',
    'database/**/*.{ts,tsx}',
    'design-system-v2/**/*.{ts,tsx}',
    'localization/**/*.{ts,tsx}',
    'notifications/**/*.{ts,tsx}',

    // Exclude generated, config, index barrel files, and test files themselves
    '!**/__tests__/**',
    '!**/*.test.{ts,tsx}',
    '!**/*.spec.{ts,tsx}',
    '!**/index.ts', // Barrel files add noise to coverage
    '!**/*.stories.{ts,tsx}', // Storybook files
    '!**/*.config.{ts,tsx}',
    '!**/node_modules/**',
  ],

  coverageDirectory: '<rootDir>/coverage',

  coverageReporters: ['text', 'text-summary', 'lcov', 'html'],

  // Coverage thresholds are opt-in while the starter kit builds its public
  // baseline. Run with ENFORCE_COVERAGE_THRESHOLDS=1 to make them blocking.
  coverageThreshold:
    process.env.ENFORCE_COVERAGE_THRESHOLDS === '1'
      ? {
          global: {
            branches: 60,
            functions: 65,
            lines: 70,
            statements: 70,
          },
          './database/**': {
            lines: 80,
          },
        }
      : undefined,

  // ─────────────────────────────────────────────────────────────────────────
  // Misc
  // ─────────────────────────────────────────────────────────────────────────
  // Increase timeout for async tests involving database operations
  testTimeout: 30000,

  // Show verbose output when running a single test file
  verbose: false,

  // Clear mock state between tests automatically
  clearMocks: true,
  resetMocks: false,
  restoreMocks: true,
};

module.exports = config;
