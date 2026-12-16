const babel = require("@babel/core");
const esbuild = require("esbuild");
const { normalizeOutputCode } = require("./lib");

const CLASS_PATTERN = /class\s+([A-Za-z_$][A-Za-z0-9_$]*)\s+extends\s+ComicSource\b/;
const NODE_EXPORT_GUARD = babel.template.expression.ast`typeof module !== "undefined" && module && module.exports`;

function matchSourceClass(sourceCode, pluginId) {
  const match = CLASS_PATTERN.exec(String(sourceCode || ""));
  if (!match) {
    throw new Error(`Generated output is missing ComicSource class for ${pluginId}`);
  }
  return match;
}

// Without syntax minification esbuild retains the support modules' dead Node export blocks.
// Remove only top-level guarded statements, preserving source text and tree-shaking annotations.
function stripNodeExports(sourceCode) {
  if (!sourceCode.includes("module.exports")) return sourceCode;
  const { program } = babel.parseSync(sourceCode, {
    babelrc: false,
    configFile: false,
    browserslistConfigFile: false,
  });
  let code = sourceCode;
  for (const statement of program.body.reverse()) {
    if (
      statement.type === "IfStatement" &&
      !statement.alternate &&
      babel.types.isNodesEquivalent(statement.test, NODE_EXPORT_GUARD)
    ) {
      code = code.slice(0, statement.start) + code.slice(statement.end);
    }
  }
  return code;
}

function enforceClassFirst(code, pluginId) {
  if (!code.trim()) {
    throw new Error(`Generated output is empty for ${pluginId}`);
  }
  const { index } = matchSourceClass(code, pluginId);
  const head = code.slice(0, index).trim();
  return normalizeOutputCode(head ? `${code.slice(index).trimEnd()}\n\n${head}` : code);
}

function normalizeEsbuildClassAndHelpers(code, className) {
  let out = String(code || "").replace(/\bexport\s*\{\s*[A-Za-z0-9_$]+\s*\};?\s*$/, "");
  // Convert esbuild's top-level var __publicField helpers to a hoisted function declaration
  // so static field initializers keep working after enforceClassFirst moves helpers below the class.
  out = out.replace(
    /^var __defProp\s*=\s*Object\.defineProperty;\nvar __defNormalProp\s*=[^\n]+\nvar __publicField\s*=[^\n]+\n/m,
    `function __publicField(obj, key, value) {
  if (typeof key !== "symbol") key += "";
  if (key in obj) {
    return Object.defineProperty(obj, key, { enumerable: true, configurable: true, writable: true, value });
  }
  return obj[key] = value;
}
`,
  );
  const exprRe = new RegExp(`const (_${className})\\s*=\\s*class\\s+\\1\\s+extends\\s+ComicSource\\b`);
  const match = exprRe.exec(out);
  if (match) {
    const tmp = match[1];
    out = out
      .replace(exprRe, `class ${className} extends ComicSource`)
      .replace(new RegExp(`\\blet\\s+${className}\\s*=\\s*${tmp};?\\s*`), "")
      .replace(new RegExp(`\\b${tmp}\\b`, "g"), className);
  }
  return out;
}

function buildTransformOptions(plugin) {
  return {
    loader: "js",
    sourcefile: plugin && plugin.artifact ? plugin.artifact : "plugin.js",
    format: "esm",
    target: "chrome63",
    charset: "utf8",
    treeShaking: true,
    minify: false,
    define: { module: "undefined" },
  };
}

function compatTransform(sourceCode, plugin) {
  if (plugin.pipeline && plugin.pipeline.mode === "legacy_passthrough") {
    return sourceCode;
  }
  const pluginId = plugin && plugin.id ? plugin.id : "unknown-plugin";
  const [, className] = matchSourceClass(sourceCode, pluginId);
  const result = esbuild.transformSync(
    `${stripNodeExports(sourceCode)}\nexport { ${className} };`,
    buildTransformOptions(plugin),
  );
  if (!result || typeof result.code !== "string") {
    throw new Error(`Failed to run compatibility transform for ${pluginId}`);
  }
  return normalizeEsbuildClassAndHelpers(result.code, className);
}

async function compatTransformAsync(sourceCode, plugin) {
  if (plugin.pipeline && plugin.pipeline.mode === "legacy_passthrough") {
    return sourceCode;
  }
  const pluginId = plugin && plugin.id ? plugin.id : "unknown-plugin";
  const [, className] = matchSourceClass(sourceCode, pluginId);
  const result = await esbuild.transform(
    `${stripNodeExports(sourceCode)}\nexport { ${className} };`,
    buildTransformOptions(plugin),
  );
  if (!result || typeof result.code !== "string") {
    throw new Error(`Failed to run compatibility transform for ${pluginId}`);
  }
  return normalizeEsbuildClassAndHelpers(result.code, className);
}

async function compilePluginArtifact(sourceCode, plugin) {
  const compat = await compatTransformAsync(sourceCode, plugin);
  return enforceClassFirst(compat, plugin.id);
}

module.exports = {
  compilePluginArtifact,
  compatTransform,
  compatTransformAsync,
};
