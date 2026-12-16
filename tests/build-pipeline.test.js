const test = require("node:test");
const assert = require("node:assert/strict");
const { runPipeline } = require("../scripts/build/pipeline");
const { compilePluginArtifact } = require("../scripts/build/compat-transform");

test("plugin builds preserve readable syntax and identifiers", async () => {
  const plugin = { id: "example", artifact: "example.js" };
  const source = `class Example extends ComicSource {
    hasTitle(bookTitle) {
      if (bookTitle) return true;
      return false;
    }
  }`;
  const readable = await compilePluginArtifact(source, plugin);
  assert.match(readable, /^class Example extends ComicSource \{\n/);
  assert.match(readable, /hasTitle\(bookTitle\) \{\s+if \(bookTitle\) return true;/);
});

test("plugin builds drop Node export guards without editing matching text in strings", async () => {
  const guard = `if (typeof module !== "undefined" && module && module.exports) {
  module.exports = { unusedHelper };
}`;
  const source = `class Example extends ComicSource {
    example() { return \`\n${guard}\n\`; }
  }
  function unusedHelper() { return "unused"; }
  ${guard}`;
  const readable = await compilePluginArtifact(source, { id: "example" });
  assert.ok(readable.includes(guard));
  assert.doesNotMatch(readable, /function unusedHelper|\(void 0\)\.exports/);
});

test("legacy passthrough preserves the original class body", async () => {
  const source = "class Legacy extends ComicSource {\n    title() { return 'Legacy'; }\n}\n";
  const plugin = { id: "legacy", pipeline: { mode: "legacy_passthrough" } };
  assert.equal(await compilePluginArtifact(source, plugin), source);
});

test("verify and CI run the explicit build, index, and test sequence", () => {
  for (const name of ["verify", "ci"]) {
    const steps = [];
    runPipeline(name, (step) => steps.push(step[0]));
    assert.deepEqual(steps, [
      "Check release authority",
      "Check plugin support boundaries",
      "Generate plugin artifacts",
      "Check generated artifacts",
      "Write public catalog",
      "Write legacy catalog",
      "Check public index",
      "Check canonical catalog",
      "Check legacy catalog",
      "Run tests",
      "Run runtime tests",
      "Check unsafe runtime code",
    ]);
  }
});

test("pipeline stops immediately when a stage fails", () => {
  const steps = [];
  assert.throws(() => runPipeline("build", (step) => {
    steps.push(step[0]);
    throw new Error("failed as requested");
  }), /failed as requested/);
  assert.deepEqual(steps, ["Check release authority"]);
});

test("unknown pipeline names fail with the supported stage list", () => {
  assert.throws(() => runPipeline("missing", () => {}), /validate\|build\|test\|verify\|ci/);
});
