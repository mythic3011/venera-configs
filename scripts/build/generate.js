#!/usr/bin/env node

const fs = require("node:fs");
const path = require("node:path");
const {
  REPO_ROOT,
  BUILD_MANIFEST_PATH,
  PUBLIC_INDEX_PATH,
  writeJson,
  ensureDir,
  sha256Hex,
} = require("./lib");
const { bundlePlugin } = require("./bundle-plugin");
const { compilePluginArtifact } = require("./final-minify");
const { buildManifest } = require("./write-build-manifest");
const { indexFromManifest } = require("./write-public-index");
const { validatePluginConfigs } = require("./validate-plugin-config");

function parseArgs(argv) {
  const args = {
    pluginId: null,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === "--plugin") {
      args.pluginId = argv[i + 1];
      i += 1;
    }
  }
  return args;
}

async function generatePlugins(plugins) {
  return Promise.all(
    plugins.map(async (plugin) => {
      const bundled = await bundlePlugin(plugin, { skipSyntaxCheck: true });
      const finalCode = await compilePluginArtifact(bundled.code, plugin);

      const outputPath = path.join(REPO_ROOT, plugin.outputPath);
      ensureDir(path.dirname(outputPath));
      fs.writeFileSync(outputPath, finalCode, "utf8");

      plugin.checksums = {
        sha256: sha256Hex(finalCode),
        bytes: Buffer.byteLength(finalCode, "utf8"),
      };
      return plugin;
    }),
  );
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  validatePluginConfigs();

  const manifest = buildManifest();
  const plugins = manifest.plugins.filter((plugin) => {
    if (!args.pluginId) return true;
    return plugin.id === args.pluginId;
  });

  if (plugins.length === 0) {
    throw new Error(args.pluginId ? `Unknown plugin id: ${args.pluginId}` : "No plugins to generate");
  }

  await generatePlugins(plugins);

  manifest.generatedAt = new Date().toISOString();
  manifest.publicIndex = indexFromManifest(manifest);
  writeJson(BUILD_MANIFEST_PATH, manifest);
  writeJson(PUBLIC_INDEX_PATH, manifest.publicIndex);
  console.log("Updated index.json");

  console.log(
    args.pluginId
      ? `Generated plugin: ${args.pluginId}`
      : `Generated ${plugins.length} plugin artifact(s)`,
  );
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

module.exports = {
  generatePlugins,
};
