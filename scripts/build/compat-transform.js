const esbuild = require("esbuild");

const CLASS_PATTERN = /class\s+([A-Za-z_$][A-Za-z0-9_$]*)\s+extends\s+ComicSource\b/;

function getSourceClassName(sourceCode, pluginId) {
  const match = CLASS_PATTERN.exec(String(sourceCode || ""));
  if (!match) {
    throw new Error(`Generated output is missing ComicSource class for ${pluginId}`);
  }
  return match[1];
}

function normalizeEsbuildClassAndHelpers(code, className) {
  let out = String(code || "").replace(/\bexport\s*\{\s*[A-Za-z0-9_$]+\s*\};?\s*$/, "");
  // Convert esbuild's top-level var __publicField helpers to a hoisted function declaration
  // so static field initializers keep working after enforceClassFirst moves helpers below the class.
  out = out.replace(
    /^var __defProp\s*=\s*Object\.defineProperty;\nvar __defNormalProp\s*=[^\n]+\nvar __publicField\s*=[^\n]+\n/m,
    'function __publicField(o,k,v){k=typeof k!=="symbol"?k+"":k;return k in o?Object.defineProperty(o,k,{enumerable:!0,configurable:!0,writable:!0,value:v}):o[k]=v}\n',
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

function buildPass1Options(plugin) {
  return {
    loader: "js",
    sourcefile: plugin && plugin.artifact ? plugin.artifact : "plugin.js",
    format: "esm",
    target: "chrome63",
    charset: "utf8",
    treeShaking: true,
    minifySyntax: true,
    minifyWhitespace: false,
    minifyIdentifiers: false,
    define: { module: "undefined" },
  };
}

function compatTransform(sourceCode, plugin) {
  if (plugin.pipeline && plugin.pipeline.mode === "legacy_passthrough") {
    return sourceCode;
  }
  const pluginId = plugin && plugin.id ? plugin.id : "unknown-plugin";
  const className = getSourceClassName(sourceCode, pluginId);
  const result = esbuild.transformSync(
    `${sourceCode}\nexport { ${className} };`,
    buildPass1Options(plugin),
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
  const className = getSourceClassName(sourceCode, pluginId);
  const result = await esbuild.transform(
    `${sourceCode}\nexport { ${className} };`,
    buildPass1Options(plugin),
  );
  if (!result || typeof result.code !== "string") {
    throw new Error(`Failed to run compatibility transform for ${pluginId}`);
  }
  return normalizeEsbuildClassAndHelpers(result.code, className);
}

module.exports = {
  compatTransform,
  compatTransformAsync,
};
