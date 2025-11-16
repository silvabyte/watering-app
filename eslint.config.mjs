import js from "@eslint/js";
import globals from "globals";
import tsPlugin from "@typescript-eslint/eslint-plugin";
import tsParser from "@typescript-eslint/parser";

const tsRules = {
  ...tsPlugin.configs["recommended-type-checked"].rules,
  ...tsPlugin.configs["strict-type-checked"].rules,
  ...tsPlugin.configs["stylistic-type-checked"].rules,
  "@typescript-eslint/explicit-module-boundary-types": "off",
  "@typescript-eslint/no-inferrable-types": "off",
};

export default [
  {
    ignores: ["dist/**", "node_modules/**", "coverage/**", "bun.lock", "bun.lockb"],
  },
  js.configs.recommended,
  {
    files: ["**/*.ts", "**/*.tsx"],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        project: "./tsconfig.json",
        tsconfigRootDir: import.meta.dirname,
      },
      sourceType: "module",
      globals: {
        ...globals.node,
        ...globals.browser,
        Bun: "readonly",
      },
    },
    plugins: {
      "@typescript-eslint": tsPlugin,
    },
    rules: tsRules,
  },
];
