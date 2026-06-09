/**
 * Metro Configuration
 *
 * Extends the default Expo Metro config with:
 *  - Explicit source & asset extension lists so Metro resolves all common
 *    file types (TypeScript, JS, images, fonts, SVGs, etc.)
 *  - A commented-out `watchFolders` block for monorepo setups — uncomment
 *    and adjust the path if you hoist this project into a pnpm/yarn workspace.
 *
 * @see https://docs.expo.dev/guides/customizing-metro/
 */

const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

/* ── Source Extensions ── */
// Ensure Metro resolves platform-specific variants before generic ones.
config.resolver.sourceExts = [
  'ios.ts',
  'android.ts',
  'ts',
  'ios.tsx',
  'android.tsx',
  'tsx',
  'ios.js',
  'android.js',
  'js',
  'jsx',
  'json',
  'cjs',
  'mjs',
  'wasm',
];

/* ── Asset Extensions ── */
config.resolver.assetExts = [
  ...config.resolver.assetExts.filter((ext) => ext !== 'svg'),
  // Images
  'png',
  'jpg',
  'jpeg',
  'gif',
  'webp',
  'bmp',
  'ico',
  // Fonts
  'ttf',
  'otf',
  'woff',
  'woff2',
  // Audio / Video
  'mp3',
  'wav',
  'm4a',
  'mp4',
  'mov',
  // Other
  'pdf',
  'zip',
];

/* ── SVG Transformer (optional) ──
 * If you install react-native-svg-transformer, uncomment the block below:
 *
 * config.transformer.babelTransformerPath = require.resolve(
 *   'react-native-svg-transformer',
 * );
 * config.resolver.sourceExts.push('svg');
 */

/* ── Monorepo Support ──
 * If this project lives inside a pnpm / yarn workspace, add the workspace
 * root to watchFolders so Metro can resolve hoisted node_modules.
 *
 * const workspaceRoot = path.resolve(__dirname, '../..');
 * config.watchFolders = [workspaceRoot];
 * config.resolver.nodeModulesPaths = [
 *   path.resolve(__dirname, 'node_modules'),
 *   path.resolve(workspaceRoot, 'node_modules'),
 * ];
 */

/* ── Unstable Package Exports ──
 * Some packages (e.g. @powersync) ship modern package.json `exports` fields.
 * Enable the experimental resolver flag so Metro honours them.
 */
config.resolver.unstable_enablePackageExports = true;

/* ── Optional Dependency Stubs ──
 * `@supabase/supabase-js` performs a guarded dynamic `import('@opentelemetry/api')`
 * for optional tracing and falls back to `null` when it is absent. Metro does not
 * honour the `webpackIgnore`/`@vite-ignore` hints on that import, so it tries to
 * resolve the package at build time and fails because it is not installed. Stub it
 * with an empty module so bundling succeeds on every platform without pulling in an
 * unused tracing dependency.
 */
const OPTIONAL_EMPTY_MODULES = new Set(['@opentelemetry/api']);
const defaultResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (OPTIONAL_EMPTY_MODULES.has(moduleName)) {
    return { type: 'empty' };
  }
  const resolver = defaultResolveRequest || context.resolveRequest;
  return resolver(context, moduleName, platform);
};

module.exports = config;
