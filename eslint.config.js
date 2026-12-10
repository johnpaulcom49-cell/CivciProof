import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores([
    'dist',
    // Backend is a separate Node package (server/package.json) with its own
    // runtime globals; it is not part of the frontend browser lint scope.
    'server/**',
    'contracts/out',
    'contracts/cache',
    'contracts/lib',
    'contracts/broadcast',
  ]),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      'react-refresh/only-export-components': [
        'error',
        {
          allowConstantExport: true,
          allowExportNames: [
            'buttonStyles',
            'useNetwork',
            'useNotifications',
            'useWallet',
          ],
        },
      ],
    },
  },
])
