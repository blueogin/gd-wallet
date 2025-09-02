// eslint.config.mjs
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import nextPlugin from '@next/eslint-plugin-next';
import reactPlugin from 'eslint-plugin-react';
import reactHooksPlugin from 'eslint-plugin-react-hooks';
import valtioPlugin from 'eslint-plugin-valtio';
import prettierConfig from 'eslint-config-prettier';
import compatPlugin from 'eslint-plugin-compat';

export default [
  // Global ignores
  {
    ignores: [
      "node_modules/**", 
      ".next/**", 
      "out/**", 
      "build/**", 
      "next-env.d.ts"
    ],
  },
  
  // Base ESLint recommended rules
  js.configs.recommended,

  // Node-specific configuration for config files
  {
    files: [
      'jest.config.js',
      'jest.setup.js',
      'next.config.mjs',
      'postcss.config.js',
      'prettier.config.cjs',
      'tailwind.config.js'
    ],
    languageOptions: {
      globals: {
        module: 'readonly',
        global: 'readonly',
        process: 'readonly',
      }
    },
  },
  
  // Next.js config
  {
    files: ['**/*.{js,jsx,ts,tsx}'],
    plugins: {
      '@next/next': nextPlugin
    },
    rules: {
      ...nextPlugin.configs['recommended'].rules,
      ...nextPlugin.configs['core-web-vitals'].rules,
      '@next/next/no-html-link-for-pages': 'off',
    }
  },

  // TypeScript-specific configuration
  ...tseslint.configs.strict,

  // React and React-Hooks configuration
  {
    files: ['**/*.{js,jsx,ts,tsx}'],
    plugins: {
      react: reactPlugin,
      'react-hooks': reactHooksPlugin,
    },
    languageOptions: {
      parserOptions: {
        ecmaFeatures: {
          jsx: true
        }
      }
    },
    settings: {
      react: {
        version: 'detect',
      },
    },
    rules: {
      ...reactPlugin.configs.recommended.rules,
      ...reactHooksPlugin.configs.recommended.rules,
      "react/react-in-jsx-scope": "off", 
      "react/prop-types": "off", // Disable prop-types as you're likely using TypeScript
    }
  },

  // Valtio plugin
  {
    files: ['**/*.{js,jsx,ts,tsx}'],
    plugins: {
      'valtio': valtioPlugin
    },
    rules: {
      ...valtioPlugin.configs['flat/recommended'].rules,
    },
  },

  // eslint-plugin-compat
  compatPlugin.configs['flat/recommended'],

  // Custom rules that were enabled with the old config
  {
    rules: {
      'no-case-declarations': 'off', // Disable this to match your previous behavior
      'no-empty': 'off', // Disable if you have empty blocks you don't want to fix
    }
  },
  
  // Prettier configuration (must be last)
  prettierConfig,
];