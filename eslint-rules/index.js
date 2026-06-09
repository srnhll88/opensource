/**
 * Custom ESLint Rules for Expo Local-First Starter Kit
 *
 * Enforces project-specific coding standards:
 * - No barrel imports from design-system-v2
 * - Object syntax for useTranslation
 * - Nested theme color paths
 * - Correct package imports
 *
 * @version 1.0.0
 */

module.exports = {
  rules: {
    /**
     * Disallow barrel imports from design-system-v2
     * WRONG: import { Button } from '../../../design-system-v2'
     * CORRECT: import { Button } from '../../../design-system-v2/components/Button'
     */
    'no-barrel-imports': {
      meta: {
        type: 'problem',
        docs: {
          description: 'Disallow barrel imports from design-system-v2',
          recommended: true,
        },
        messages: {
          noBarrelImport:
            'Use direct imports from design-system-v2/components/[Component]. Barrel imports cause Hermes errors.',
        },
        schema: [],
      },
      create(context) {
        return {
          ImportDeclaration(node) {
            const source = node.source.value;
            // Check for barrel imports (ending with design-system-v2 or design-system-v2/)
            if (source.match(/design-system-v2\/?$/)) {
              context.report({
                node,
                messageId: 'noBarrelImport',
              });
            }
          },
        };
      },
    },

    /**
     * Enforce object syntax for useTranslation
     * WRONG: useTranslation('tasks')
     * CORRECT: useTranslation({ ns: 'tasks' })
     */
    'translation-object-syntax': {
      meta: {
        type: 'problem',
        docs: {
          description: 'Enforce object syntax for useTranslation hook',
          recommended: true,
        },
        messages: {
          useObjectSyntax:
            "useTranslation must use object syntax: useTranslation({ ns: 'namespace' })",
        },
        fixable: 'code',
        schema: [],
      },
      create(context) {
        return {
          CallExpression(node) {
            if (
              node.callee.name === 'useTranslation' &&
              node.arguments.length > 0 &&
              node.arguments[0].type === 'Literal' &&
              typeof node.arguments[0].value === 'string'
            ) {
              const namespace = node.arguments[0].value;
              context.report({
                node,
                messageId: 'useObjectSyntax',
                fix(fixer) {
                  return fixer.replaceText(node.arguments[0], `{ ns: '${namespace}' }`);
                },
              });
            }
          },
        };
      },
    },

    /**
     * Disallow flat theme color paths
     * WRONG: theme.colors.success
     * CORRECT: theme.colors.semantic.success
     */
    'nested-theme-colors': {
      meta: {
        type: 'problem',
        docs: {
          description: 'Enforce nested theme color paths',
          recommended: true,
        },
        messages: {
          useNestedPath: 'Use nested theme color path: theme.colors.{{ category }}.{{ color }}',
        },
        schema: [],
      },
      create(context) {
        const flatColors = ['success', 'error', 'warning', 'info', 'primary', 'secondary'];
        const colorMapping = {
          success: 'semantic.success',
          error: 'semantic.error',
          warning: 'semantic.warning',
          info: 'semantic.info',
          primary: 'interactive.primary',
          secondary: 'interactive.secondary',
        };

        return {
          MemberExpression(node) {
            // Check for theme.colors.<flatColor>
            if (
              node.object.type === 'MemberExpression' &&
              node.object.property.name === 'colors' &&
              node.object.object.type === 'Identifier' &&
              node.object.object.name === 'theme' &&
              flatColors.includes(node.property.name)
            ) {
              // Make sure it's not already nested (e.g., theme.colors.semantic.success)
              const parent = node.parent;
              if (parent.type !== 'MemberExpression' || parent.object !== node) {
                context.report({
                  node,
                  messageId: 'useNestedPath',
                  data: {
                    category: colorMapping[node.property.name].split('.')[0],
                    color: node.property.name,
                  },
                });
              }
            }
          },
        };
      },
    },

    /**
     * Disallow wrong package imports
     */
    'correct-package-imports': {
      meta: {
        type: 'problem',
        docs: {
          description: 'Enforce correct package imports',
          recommended: true,
        },
        messages: {
          wrongPowerSync: "Use '@powersync/react' instead of '@powersync/react-native'",
          wrongI18n: "Import useTranslation from 'localization', not 'react-i18next'",
        },
        schema: [],
      },
      create(context) {
        return {
          ImportDeclaration(node) {
            const source = node.source.value;

            if (source === '@powersync/react-native') {
              // Check if it's importing useQuery or similar
              const hasQueryImport = node.specifiers.some(
                (spec) => spec.imported && ['useQuery', 'useStatus'].includes(spec.imported.name)
              );
              if (hasQueryImport) {
                context.report({
                  node,
                  messageId: 'wrongPowerSync',
                });
              }
            }

            if (source === 'react-i18next') {
              context.report({
                node,
                messageId: 'wrongI18n',
              });
            }
          },
        };
      },
    },

    /**
     * Warn about toLocaleDateString/toLocaleTimeString
     */
    'use-localization-formatters': {
      meta: {
        type: 'suggestion',
        docs: {
          description: 'Prefer localization formatters over native date methods',
          recommended: true,
        },
        messages: {
          useFormatDate: "Use formatDate() from 'localization' instead of toLocaleDateString()",
          useFormatTime: "Use formatTime() from 'localization' instead of toLocaleTimeString()",
        },
        schema: [],
      },
      create(context) {
        return {
          CallExpression(node) {
            if (node.callee.type === 'MemberExpression') {
              const methodName = node.callee.property.name;
              if (methodName === 'toLocaleDateString') {
                context.report({ node, messageId: 'useFormatDate' });
              }
              if (methodName === 'toLocaleTimeString') {
                context.report({ node, messageId: 'useFormatTime' });
              }
            }
          },
        };
      },
    },
  },

  configs: {
    recommended: {
      plugins: ['project-rules'],
      rules: {
        'project-rules/no-barrel-imports': 'error',
        'project-rules/translation-object-syntax': 'error',
        'project-rules/nested-theme-colors': 'error',
        'project-rules/correct-package-imports': 'error',
        'project-rules/use-localization-formatters': 'warn',
      },
    },
  },
};
