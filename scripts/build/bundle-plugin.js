const fs = require("node:fs");
const path = require("node:path");
const esbuild = require("esbuild");
const crypto = require("node:crypto");
const { REPO_ROOT } = require("./lib");
const {
  resolveSupportSpecifierPath,
  isSupportFile,
  toPosixRelative,
} = require("./support-boundaries");
const RUNTIME_RELEASE_AUTHORITY_PATH = path.join(
  REPO_ROOT,
  "support",
  "runtime",
  "settings.js",
);

function resolveModuleImport(fromFilePath, specifier, pluginId, options = {}) {
  if (typeof specifier !== "string" || specifier.trim() === "") {
    throw new Error(`Invalid import specifier in ${pluginId}: ${fromFilePath}`);
  }
  const trimmed = specifier.trim();
  let resolved = null;

  if (trimmed.startsWith("support/")) {
    resolved = resolveSupportSpecifierPath(trimmed, fromFilePath, {
      allowTesting: options.allowTesting === true,
    });
  } else if (trimmed.startsWith("shared/")) {
    throw new Error("shared/ has been replaced by support/.");
  } else if (trimmed.startsWith("./") || trimmed.startsWith("../")) {
    resolved = path.resolve(path.dirname(fromFilePath), trimmed);
  } else {
    throw new Error(
      `Unsupported import "${specifier}" in ${path.relative(REPO_ROOT, fromFilePath)} (${pluginId}). Only relative paths or support/* are allowed.`,
    );
  }

  if (!resolved.startsWith(REPO_ROOT)) {
    throw new Error(
      `Import escapes repository root in ${path.relative(REPO_ROOT, fromFilePath)}: ${specifier}`,
    );
  }
  if (!resolved.endsWith(".js") && !resolved.endsWith(".json")) {
    throw new Error(
      `Import must target a .js or .json file in ${path.relative(REPO_ROOT, fromFilePath)}: ${specifier}`,
    );
  }
  if (!fs.existsSync(resolved)) {
    throw new Error(
      `Missing import target ${specifier} from ${path.relative(REPO_ROOT, fromFilePath)}`,
    );
  }
  return resolved;
}

function parseNamedImports(importClause, sourcePath) {
  const clause = String(importClause || "").trim();
  if (clause === "") {
    return [];
  }
  if (!clause.startsWith("{") || !clause.endsWith("}")) {
    throw new Error(
      `Unsupported import clause "${clause}" in ${path.relative(REPO_ROOT, sourcePath)}. Use named imports or side-effect imports only.`,
    );
  }

  const inner = clause.slice(1, -1).trim();
  if (!inner) {
    return [];
  }

  return inner
    .split(",")
    .map((token) => token.trim())
    .filter(Boolean)
    .map((token) => {
      const asParts = token.split(/\s+as\s+/);
      if (asParts.length === 1) {
        return { imported: asParts[0], local: asParts[0] };
      }
      if (asParts.length === 2) {
        return { imported: asParts[0].trim(), local: asParts[1].trim() };
      }
      throw new Error(
        `Invalid named import token "${token}" in ${path.relative(REPO_ROOT, sourcePath)}`,
      );
    });
}

const moduleCache = new Map();
const preludeCache = new Map();

function collectModuleAndImports(filePath, pluginId, options = {}) {
  const allowTesting = options.allowTesting === true;
  const cacheKey = `${path.resolve(filePath)}::${allowTesting}`;
  const stat = fs.statSync(filePath);
  const cached = moduleCache.get(cacheKey);
  if (cached && cached.mtimeMs === stat.mtimeMs) {
    return cached.value;
  }

  let value;
  if (filePath.endsWith(".json")) {
    const parsedJson = JSON.parse(fs.readFileSync(filePath, "utf8"));
    value = {
      code: `const ${jsonModuleName(filePath)} = /* @__PURE__ */ JSON.parse(${JSON.stringify(JSON.stringify(parsedJson))});`,
      imports: [],
      aliasPairs: [],
    };
    moduleCache.set(cacheKey, { mtimeMs: stat.mtimeMs, value });
    return value;
  }
  const source = fs.readFileSync(filePath, "utf8").trimEnd();
  const imports = [];
  const aliasPairs = [];
  const importRegex =
    /^\s*import(?:\s+([^'";]+?)\s+from\s+)?\s*["']([^"']+)["']\s*;?\s*$/gm;

  const strippedSource = source.replace(
    importRegex,
    (_, importClause, specifier) => {
      const resolved = resolveModuleImport(filePath, specifier, pluginId, {
        allowTesting: allowTesting && !isSupportFile(filePath),
      });
      imports.push(resolved);
      const named = resolved.endsWith(".json")
        ? parseJsonImport(importClause, resolved)
        : parseNamedImports(importClause, filePath);
      for (const pair of named) {
        aliasPairs.push(pair);
      }
      return "";
    },
  );

  const normalized = strippedSource
    // Keep module code executable in script mode after inlining.
    .replace(/^\s*export\s+(?=(?:async\s+)?(?:function|class|const|let|var)\b)/gm, "")
    .replace(/^\s*export\s*\{[^}]*\}\s*;?\s*$/gm, "")
    .trimEnd();

  value = {
    code: normalized,
    imports,
    aliasPairs,
  };
  moduleCache.set(cacheKey, { mtimeMs: stat.mtimeMs, value });
  return value;
}

function jsonModuleName(filePath) {
  return "__veneraJson_" + crypto.createHash("sha256").update(toPosixRelative(filePath)).digest("hex").slice(0, 16);
}

function parseJsonImport(clause, filePath) {
  const local = String(clause || "").trim();
  if (!/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(local)) {
    throw new Error(`JSON imports require a default binding: ${toPosixRelative(filePath)}`);
  }
  return [{ imported: jsonModuleName(filePath), local }];
}

function collectFlattenedModules(entryPaths, pluginId, options = {}) {
  const appendedByPath = new Set();
  const appendedModules = [];
  const aliasPairs = [];
  const entryMode =
    options && options.entryMode === "imports-first"
      ? "imports-first"
      : "entry-first";

  function visit(filePath, isEntry) {
    const normalizedPath = path.resolve(filePath);
    if (appendedByPath.has(normalizedPath)) {
      return;
    }

    const { code, imports, aliasPairs: localAliases } = collectModuleAndImports(
      normalizedPath,
      pluginId,
      options,
    );

    // Keep configured plugin entry modules first to preserve parser expectations.
    // runtimeShared facades can opt into imports-first so index modules can aggregate
    // imported helpers without relying on declaration-only shells.
    const appendBeforeImports = isEntry && entryMode === "entry-first";
    if (appendBeforeImports) {
      appendedModules.push(code);
      appendedByPath.add(normalizedPath);
    }
    for (const importedPath of imports) {
      visit(importedPath, false);
    }
    if (!appendBeforeImports) {
      appendedModules.push(code);
      appendedByPath.add(normalizedPath);
    }
    for (const pair of localAliases) {
      aliasPairs.push(pair);
    }
  }

  for (const entryPath of entryPaths) {
    const fullPath = path.isAbsolute(entryPath)
      ? entryPath
      : path.join(REPO_ROOT, entryPath);
    if (!fs.existsSync(fullPath)) {
      throw new Error(`Missing module ${toPosixRelative(fullPath)} for ${pluginId}`);
    }
    visit(fullPath, true);
  }

  return {
    appendedModules,
    aliasPairs,
    appendedPaths: Array.from(appendedByPath),
  };
}

function finalizeFlattenedModules(appendedModules, aliasPairs) {
  const aliasLines = aliasPairs
    .filter((pair) => pair.imported && pair.local && pair.imported !== pair.local)
    .map((pair) => `const ${pair.local} = ${pair.imported};`);

  return `${[...appendedModules, ...aliasLines].filter(Boolean).join("\n\n")}\n`;
}

function readConcatSourceFromModuleOrder(moduleOrder, pluginId, options = {}) {
  const { appendedModules, aliasPairs } = collectFlattenedModules(
    moduleOrder,
    pluginId,
    options,
  );
  return finalizeFlattenedModules(appendedModules, aliasPairs);
}

function resolveRuntimePreludeCode(plugin) {
  const injectRuntimeReleaseAuthority =
    !plugin.pipeline || plugin.pipeline.injectRuntimeReleaseAuthority !== false;
  const runtimeSharedFiles = Array.isArray(plugin.runtimeShared)
    ? plugin.runtimeShared.slice()
    : [];
  const cacheKey = JSON.stringify([runtimeSharedFiles, injectRuntimeReleaseAuthority]);
  if (preludeCache.has(cacheKey)) {
    return preludeCache.get(cacheKey);
  }
  const runtimeSharedFlattened = collectRuntimeSharedModules(
    runtimeSharedFiles,
    plugin.id,
  );
  const includesRuntimeSettings =
    runtimeSharedFlattened?.appendedPaths?.some(
      (filePath) =>
        path.resolve(filePath) === path.resolve(RUNTIME_RELEASE_AUTHORITY_PATH),
    ) || false;
  const runtimeReleaseAuthorityCode =
    injectRuntimeReleaseAuthority && !includesRuntimeSettings
      ? collectModuleAndImports(
          RUNTIME_RELEASE_AUTHORITY_PATH,
          plugin.id,
          { allowTesting: false },
        ).code
      : "";
  const runtimeSharedCode =
    runtimeSharedFlattened
      ? finalizeFlattenedModules(
          runtimeSharedFlattened.appendedModules,
          runtimeSharedFlattened.aliasPairs,
        ).trimEnd()
      : "";
  const runtimePreludeCode = [runtimeSharedCode, runtimeReleaseAuthorityCode]
    .filter((part) => part && part.trim() !== "")
    .join("\n\n");
  preludeCache.set(cacheKey, runtimePreludeCode);
  return runtimePreludeCode;
}

async function bundlePlugin(plugin, options = {}) {
  const runtimePreludeCode = resolveRuntimePreludeCode(plugin);

  if (plugin.source.type === "single") {
    const sourcePath = path.join(REPO_ROOT, plugin.source.entry);
    const sourceCode = fs.readFileSync(sourcePath, "utf8").trimEnd();
    const finalCode = runtimePreludeCode
      ? `${sourceCode}\n\n${runtimePreludeCode}\n`
      : `${sourceCode}\n`;
    return {
      stage: "single",
      code: finalCode,
    };
  }

  const baseJoined = readConcatSourceFromModuleOrder(
    plugin.source.moduleOrder,
    plugin.id,
    {
      allowTesting: false,
    },
  );
  const joined = runtimePreludeCode
    ? `${baseJoined}\n${runtimePreludeCode}\n`
    : baseJoined;

  if (!options.skipSyntaxCheck) {
    // Compile-time syntax validation in esbuild for deterministic bundling path.
    await esbuild.transform(joined, {
      loader: "js",
      target: "es2018",
      format: "iife",
      minify: false,
      sourcemap: false,
    });
  }

  return {
    stage: "concat",
    code: joined,
  };
}

function collectRuntimeSharedModules(runtimeSharedFiles, pluginId) {
  if (!runtimeSharedFiles.length) {
    return null;
  }
  return collectFlattenedModules(runtimeSharedFiles, pluginId, {
    allowTesting: false,
    entryMode: "imports-first",
  });
}

module.exports = {
  bundlePlugin,
  readConcatSourceFromModuleOrder,
};
