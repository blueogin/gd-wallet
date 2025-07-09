import js from '@eslint/js'
import { FlatCompat } from '@eslint/eslintrc'
 
const compat = new FlatCompat({
  // import.meta.dirname is available after Node.js v20.11.0
  baseDirectory: import.meta.dirname,
  recommendedConfig: js.configs.recommended,
})
 
const eslintConfig = [
  ...compat.config({
    plugins: ['compat'],
    extends: ['next', 'plugin:react/recommended', 'plugin:@typescript-eslint/strict', 'plugin:valtio/recommended', 'prettier', 'plugin:compat/recommended'],
    rules: {
      "@next/next/no-html-link-for-pages": "off",
      "react/react-in-jsx-scope": "off",
      "jest/valid-expect": 0
    },
    env: {
      browser: true
    }
  }),
]
 
export default eslintConfig