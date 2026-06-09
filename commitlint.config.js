// Conventional Commits config. Place at repo root: commitlint.config.js
module.exports = {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'type-enum': [
      2,
      'always',
      [
        'feat',
        'fix',
        'docs',
        'style',
        'refactor',
        'perf',
        'test',
        'build',
        'ci',
        'chore',
        'revert',
      ],
    ],
    'scope-enum': [
      1, // warn (not block) on unknown scopes
      'always',
      [
        'auth',
        'db',
        'sync',
        'ui',
        'i18n',
        'notifications',
        'flags',
        'a11y',
        'perf',
        'ci',
        'docs',
        'deps',
        'release',
        'security',
      ],
    ],
    'subject-case': [2, 'never', ['upper-case', 'pascal-case', 'start-case']],
    'header-max-length': [2, 'always', 100],
  },
};
