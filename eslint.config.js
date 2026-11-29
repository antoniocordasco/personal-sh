// https://docs.expo.dev/guides/using-eslint/
/* global __dirname */ // this file runs in Node (CommonJS)
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettierConfig = require('eslint-config-prettier');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', '.expo/*', 'android/*', 'ios/*'],
  },
  // One type-aware rule: catch async calls (getCredentials, graphql, …) that are neither awaited
  // nor handled — they fail silently otherwise.
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: __dirname,
      },
    },
    rules: {
      '@typescript-eslint/no-floating-promises': 'error',
    },
  },
  // must be last: turns off rules that would fight with Prettier's formatting
  prettierConfig,
]);
