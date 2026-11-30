import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'
import esX from 'eslint-plugin-es-x'

export default defineConfig([
  globalIgnores(['dist', 'work/**', 'test-results/**', 'playwright-report/**', 'android/**/build/**', 'ios/App/App/public/**', 'android/app/src/main/assets/public/**']),
  { files: ['scripts/**/*.mjs', 'tests/**/*.js', 'playwright.config.js'], languageOptions: { globals: globals.node } },
  // App code runs in phone WebViews as old as Android WebView 91 / iOS Safari 15.0.
  // Vite converts newer syntax for those engines, but not built-ins like Array.prototype.at
  // (Chrome 92), so flag any built-in newer than ES2021. Aggressive mode also checks calls on
  // values whose type it can't infer (e.g. history.at(-1)).
  {
    files: ['src/**/*.{js,jsx}'],
    ...esX.configs['flat/restrict-to-es2021'],
    settings: { 'es-x': { aggressive: true } },
    rules: {
      ...esX.configs['flat/restrict-to-es2021'].rules,
      // Aggressive mode can't tell array methods (map, some, every…, fine everywhere) from the
      // ES2025 iterator helpers of the same name, so those rules only produce false positives.
      ...Object.fromEntries(Object.keys(esX.rules)
        .filter(name => name.startsWith('no-iterator-prototype-'))
        .map(name => [`es-x/${name}`, 'off'])),
    },
  },
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parserOptions: {
        ecmaVersion: 'latest',
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
    rules: {
      'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]' }],
    },
  },
])
