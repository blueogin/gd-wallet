/* eslint-disable @typescript-eslint/no-var-requires */

// prettier.config.js or .prettierrc.js
// https://prettier.io/docs/en/options.html

const fs = require("node:fs")
const packages = fs
  .readdirSync("packages", { withFileTypes: true })
  .filter((f) => f.isDirectory())
  .map((f) => f.name)

module.exports = {
  // "printWidth": 120,
  semi: false,
  trailingComma: "all",
  importOrder: [`^(${packages.join("|")})(/(.*))?$`, "^([./]|@/)"],
  importOrderSeparation: true,
  importOrderSortSpecifiers: true,
  plugins: ["@trivago/prettier-plugin-sort-imports"],
}
