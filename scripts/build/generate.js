#!/usr/bin/env node

const fs = require("node:fs");
const path = require("node:path");
const { parseArgs } = require("node:util");
const {
  REPO_ROOT,
  BUILD_MANIFEST_PATH,
  PUBLIC_INDEX_PATH,
  writeJson,
  ensureDir,
  sha256Hex,
} = require("./lib");
const { bundlePlugin } = require("./bundle-plugin");
const { compilePluginArtifact } = require("./compat-transform");
const { buildManifest } = require("./write-build-manifest");
const { indexFromManifest } = require("./write-public-index");
const { validatePluginConfigs } = require("./validate-plugin-config");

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
  const { values: { plugin: pluginId } } = parseArgs({
    options: { plugin: { type: "string" } },
  });

  validatePluginConfigs();

  const manifest = buildManifest();
  const plugins = manifest.plugins.filter((plugin) => pluginId === undefined || plugin.id === pluginId);

  if (plugins.length === 0) {
    throw new Error(pluginId === undefined ? "No plugins to generate" : `Unknown plugin id: ${pluginId}`);
  }

  await generatePlugins(plugins);

  manifest.generatedAt = new Date().toISOString();
  manifest.publicIndex = indexFromManifest(manifest);
  writeJson(BUILD_MANIFEST_PATH, manifest);
  writeJson(PUBLIC_INDEX_PATH, manifest.publicIndex);
  console.log("Updated index.json");

  console.log(
    pluginId
      ? `Generated plugin: ${pluginId}`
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
