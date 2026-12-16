#!/usr/bin/env node

const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const repoRoot = path.resolve(__dirname, "../..");

function collectTestFiles(dirPath, out = []) {
  if (!fs.existsSync(dirPath)) {
    return out;
  }
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      collectTestFiles(fullPath, out);
    } else if (entry.isFile() && entry.name.endsWith(".test.js")) {
      out.push(path.relative(repoRoot, fullPath).split(path.sep).join("/"));
    }
  }
  return out;
}

function main() {
  const files = [
    ...collectTestFiles(path.join(repoRoot, "tests")),
    ...collectTestFiles(path.join(repoRoot, "scripts")),
  ].sort();

  if (files.length === 0) {
    throw new Error("No test files found under tests/ or scripts/");
  }

  const result = spawnSync(process.execPath, ["--test", ...files], {
    cwd: repoRoot,
    stdio: "inherit",
    env: {
      ...process.env,
      BROWSERSLIST_CONFIG: path.join(repoRoot, "package.json"),
    },
  });

  if (result.error) {
    throw result.error;
  }
  if (result.signal) {
    process.exit(1);
  }
  process.exit(result.status ?? 1);
}

main();
