/**
 * Babel Configuration
 *
 * Uses the Expo preset as the base, then layers on `babel-plugin-module-resolver`
 * so that the path aliases defined in tsconfig.json also resolve at runtime
 * (Metro bundler reads Babel, not TypeScript paths directly).
 *
 * Alias map must stay in sync with tsconfig.json → compilerOptions.paths
 */
module.exports = function (api) {
  api.cache(true);

  return {
    presets: ['babel-preset-expo'],

    plugins: [
      /* ── Path Aliases ── */
      [
        'module-resolver',
        {
          root: ['.'],
          extensions: [
            '.ios.ts',
            '.android.ts',
            '.ts',
            '.ios.tsx',
            '.android.tsx',
            '.tsx',
            '.ios.js',
            '.android.js',
            '.js',
            '.jsx',
            '.json',
          ],
          alias: {
            '@design-system': './design-system-v2',
            '@database': './database',
            '@auth': './auth',
            '@notifications': './notifications',
            '@localization': './localization',
            '@config': './config',
            '@shared': './shared',
          },
        },
      ],

      /* ── React Native Reanimated (must be last) ── */
      'react-native-reanimated/plugin',
    ],
  };
};
