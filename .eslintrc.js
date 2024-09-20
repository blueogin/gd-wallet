/**
 * @type {import("eslint").Linter.Config}
 */
module.exports = {
  root: true,
  plugins: ["@typescript-eslint"],
  extends: [
    "next",
    "prettier",
    "plugin:@typescript-eslint/strict",
    "plugin:valtio/recommended",
  ],
  rules: {
    "@next/next/no-html-link-for-pages": "off",
  },
  parserOptions: {
    babelOptions: {
      presets: [require.resolve("next/babel")],
    },
  },
}
