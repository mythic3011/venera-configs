const esbuild = require("esbuild");
const { normalizeOutputCode } = require("./lib");
const { compatTransformAsync } = require("./compat-transform");

function enforceClassFirst(sourceCode, pluginId) {
  const code = String(sourceCode || "");
  const firstNonWhitespaceIndex = code.search(/\S/);
  if (firstNonWhitespaceIndex === -1) {
    throw new Error(`Generated output is empty for ${pluginId}`);
  }

  const classPattern = /class\s+([A-Za-z_$][A-Za-z0-9_$]*)\s+extends\s+ComicSource\b/;
  const match = classPattern.exec(code);
  if (!match) {
    throw new Error(`Generated output is missing ComicSource class for ${pluginId}`);
  }

  if (match.index === firstNonWhitespaceIndex) {
    return normalizeOutputCode(code);
  }

  const head = code.slice(firstNonWhitespaceIndex, match.index).trim();
  const body = code.slice(match.index).trimEnd();
  const reordered = head ? `${body}\n\n${head}\n` : `${body}\n`;
  return normalizeOutputCode(reordered);
}

async function finalMinify(sourceCode, plugin) {
  const pluginId = plugin && plugin.id ? plugin.id : "unknown-plugin";
  if (plugin.pipeline && plugin.pipeline.mode === "legacy_passthrough") {
    return enforceClassFirst(String(sourceCode), pluginId);
  }

  const ordered = enforceClassFirst(sourceCode, pluginId);
  const minified = await esbuild.transform(ordered, {
    loader: "js",
    sourcefile: plugin && plugin.artifact ? plugin.artifact : "plugin.js",
    target: "chrome63",
    charset: "utf8",
    minifyWhitespace: true,
    minifyIdentifiers: true,
    minifySyntax: true,
    legalComments: "inline",
  });

  return enforceClassFirst(minified.code || "", pluginId);
}

async function compilePluginArtifact(sourceCode, plugin) {
  const compat = await compatTransformAsync(sourceCode, plugin);
  return finalMinify(compat, plugin);
}

module.exports = {
  enforceClassFirst,
  finalMinify,
  compilePluginArtifact,
};
