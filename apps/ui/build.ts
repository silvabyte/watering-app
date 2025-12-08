#!/usr/bin/env bun
import { existsSync } from "node:fs";
import { rm } from "node:fs/promises";
import path from "node:path";
import plugin from "bun-plugin-tailwind";

if (process.argv.includes("--help") || process.argv.includes("-h")) {
  console.log(`
🏗️  Bun Build Script

Usage: bun run build.ts [options]

Common Options:
  --outdir <path>          Output directory (default: "dist")
  --minify                 Enable minification (or --minify.whitespace, --minify.syntax, etc)
  --sourcemap <type>      Sourcemap type: none|linked|inline|external
  --target <target>        Build target: browser|bun|node
  --format <format>        Output format: esm|cjs|iife
  --splitting              Enable code splitting
  --packages <type>        Package handling: bundle|external
  --public-path <path>     Public path for assets
  --env <mode>             Environment handling: inline|disable|prefix*
  --conditions <list>      Package.json export conditions (comma separated)
  --external <list>        External packages (comma separated)
  --banner <text>          Add banner text to output
  --footer <text>          Add footer text to output
  --define <obj>           Define global constants (e.g. --define.VERSION=1.0.0)
  --help, -h               Show this help message

Example:
  bun run build.ts --outdir=dist --minify --sourcemap=linked --external=react,react-dom
`);
  process.exit(0);
}

const toCamelCase = (str: string): string =>
  str.replace(/-([a-z])/g, (_, char: string) => char.toUpperCase());

const INTEGER_REGEX = /^\d+$/;
const FLOAT_REGEX = /^\d*\.\d+$/;

// biome-ignore lint/suspicious/noExplicitAny: build script arg parsing
const parseValue = (value: string): any => {
  if (value === "true") {
    return true;
  }
  if (value === "false") {
    return false;
  }

  if (INTEGER_REGEX.test(value)) {
    return Number.parseInt(value, 10);
  }
  if (FLOAT_REGEX.test(value)) {
    return Number.parseFloat(value);
  }

  if (value.includes(",")) {
    return value.split(",").map((v) => v.trim());
  }

  return value;
};

const isNegationArg = (arg: string): boolean => arg.startsWith("--no-");

const isBooleanFlag = (arg: string, index: number, args: string[]): boolean => {
  if (arg.includes("=")) {
    return false;
  }
  const nextArg = args[index + 1];
  return nextArg === undefined || nextArg.startsWith("--");
};

const extractKeyValue = (
  arg: string,
  index: number,
  args: string[]
): { key: string; value: string; skip: number } => {
  if (arg.includes("=")) {
    const [key, value] = arg.slice(2).split("=", 2) as [string, string];
    return { key: toCamelCase(key), value, skip: 0 };
  }
  return {
    key: toCamelCase(arg.slice(2)),
    value: args[index + 1] ?? "",
    skip: 1,
  };
};

function parseArgs(): Partial<Bun.BuildConfig> {
  const config: Partial<Bun.BuildConfig> = {};
  const args = process.argv.slice(2);

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === undefined || !arg.startsWith("--")) {
      continue;
    }

    if (isNegationArg(arg)) {
      (config as Record<string, unknown>)[toCamelCase(arg.slice(5))] = false;
      continue;
    }

    if (isBooleanFlag(arg, i, args)) {
      (config as Record<string, unknown>)[toCamelCase(arg.slice(2))] = true;
      continue;
    }

    const { key, value, skip } = extractKeyValue(arg, i, args);
    i += skip;

    // Handle nested keys (e.g., "minify.whitespace")
    if (key.includes(".")) {
      const [parentKey = "", childKey = ""] = key.split(".");
      const parent = (config as Record<string, unknown>)[parentKey];
      const parentObj =
        parent && typeof parent === "object"
          ? (parent as Record<string, unknown>)
          : {};
      parentObj[childKey] = parseValue(value);
      (config as Record<string, unknown>)[parentKey] = parentObj;
    } else {
      (config as Record<string, unknown>)[key] = parseValue(value);
    }
  }

  return config;
}

const formatFileSize = (bytes: number): string => {
  const units = ["B", "KB", "MB", "GB"];
  let size = bytes;
  let unitIndex = 0;

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex++;
  }

  return `${size.toFixed(2)} ${units[unitIndex]}`;
};

console.log("\n🚀 Starting build process...\n");

const cliConfig = parseArgs();
const outdir = cliConfig.outdir || path.join(process.cwd(), "dist");

if (existsSync(outdir)) {
  console.log(`🗑️ Cleaning previous build at ${outdir}`);
  await rm(outdir, { recursive: true, force: true });
}

const start = performance.now();

const entrypoints = [...new Bun.Glob("**.html").scanSync("src")]
  .map((a) => path.resolve("src", a))
  .filter((dir) => !dir.includes("node_modules"));
console.log(
  `📄 Found ${entrypoints.length} HTML ${entrypoints.length === 1 ? "file" : "files"} to process\n`
);

const result = await Bun.build({
  entrypoints,
  outdir,
  plugins: [plugin],
  minify: true,
  target: "browser",
  sourcemap: "linked",
  define: {
    "process.env.NODE_ENV": JSON.stringify("production"),
  },
  ...cliConfig,
});

const end = performance.now();

const outputTable = result.outputs.map((output) => ({
  File: path.relative(process.cwd(), output.path),
  Type: output.kind,
  Size: formatFileSize(output.size),
}));

console.table(outputTable);
const buildTime = (end - start).toFixed(2);

console.log(`\n✅ Build completed in ${buildTime}ms\n`);
