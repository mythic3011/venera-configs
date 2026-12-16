const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const babel = require("@babel/core");
const { createVeneraHostShim } = require("../scripts/runtime/venera-host-shim");

const REPO_ROOT = path.resolve(__dirname, "..");
const MANIFEST_PATH = path.join(REPO_ROOT, ".generated", "build-manifest.json");

function loadBuiltPlugin(id, className, overrides = {}) {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
  const plugin = manifest.plugins.find((entry) => entry.id === id);
  assert.ok(plugin, `Missing plugin ${id} in build manifest`);
  const source = fs.readFileSync(path.join(REPO_ROOT, plugin.outputPath), "utf8");
  const context = createVeneraHostShim(overrides);
  vm.runInContext(`${source}\nthis.__Ctor__ = ${className};`, context, {
    filename: plugin.outputPath,
  });
  return { context, source: new context.__Ctor__(), artifactCode: source };
}

test("tree-shaking drops unused exports and keeps readable plugins below 1 MiB", () => {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
  let totalBytes = 0;
  for (const plugin of manifest.plugins) {
    const code = fs.readFileSync(path.join(REPO_ROOT, plugin.outputPath), "utf8");
    if (plugin.pipeline.mode === "standard") {
      assert.match(code, /^class [\w$]+ extends ComicSource \{\n  /, `${plugin.id} must be unminified`);
      assert.doesNotMatch(code, /\(void 0\)\.exports/, `${plugin.id} contains a dead Node export`);
    }
    totalBytes += Buffer.byteLength(code);
  }
  assert.ok(
    totalBytes < 1024 * 1024,
    `Expected total dist/plugins size < 1 MiB, got ${(totalBytes / 1024).toFixed(1)} KiB`,
  );

  const mh18Code = fs.readFileSync(path.join(REPO_ROOT, "dist/plugins/mh18.js"), "utf8");
  assert.equal(mh18Code.includes("PICACG_ENDPOINT_PATHS"), false);
  assert.equal(mh18Code.includes("COPY_LIKE_ENDPOINT_PATHS"), false);
  assert.equal(mh18Code.includes("/api/v3/homeIndex"), false);
});

test("all built plugin artifacts have zero unexpected undeclared globals", () => {
  const KNOWN = new Set([
    "ComicSource", "Comic", "ComicDetails", "Comment", "Cookie", "Network", "Convert",
    "HtmlDocument", "HtmlElement", "HtmlNode", "Image", "UI", "APP", "console", "log",
    "sendMessage", "setTimeout", "setInterval", "fetch", "createUuid", "randomInt",
    "randomDouble", "URL", "URLSearchParams", "Promise", "Map", "Set", "Object", "Array",
    "String", "Number", "Boolean", "Date", "Math", "RegExp", "Error", "TypeError",
    "RangeError", "SyntaxError", "URIError", "JSON", "Buffer", "ArrayBuffer", "Uint8Array",
    "Int32Array", "DataView", "TextEncoder", "TextDecoder", "parseInt", "parseFloat",
    "isNaN", "isFinite", "encodeURI", "decodeURI", "encodeURIComponent", "decodeURIComponent",
    "escape", "unescape", "undefined", "NaN", "Infinity", "globalThis", "module",
    "exports", "require", "PageJumpTarget", "compute", "arguments", "appVersion",
  ]);
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
  for (const plugin of manifest.plugins) {
    const code = fs.readFileSync(path.join(REPO_ROOT, plugin.outputPath), "utf8");
    const unexpected = [];
    babel.transformSync(code, {
      configFile: false,
      babelrc: false,
      browserslistConfigFile: false,
      plugins: [
        () => ({
          visitor: {
            Program(programPath) {
              for (const name of Object.keys(programPath.scope.globals)) {
                if (!KNOWN.has(name)) {
                  unexpected.push(name);
                }
              }
            },
          },
        }),
      ],
    });
    assert.deepEqual(unexpected, [], `${plugin.id} has unexpected globals: ${unexpected.join(", ")}`);
  }
});

test("ykmh and nhentai pass flat header objects directly to Network.get", async () => {
  const ykmhCalls = [];
  const { source: ykmh } = loadBuiltPlugin("ykmh", "YKMHSource", {
    Network: {
      get: async (url, headers) => {
        ykmhCalls.push({ url, headers });
        if (String(url).includes("/chapter/")) {
          return { status: 200, body: '<script>var chapterImages = ["/img/1.jpg"];</script>' };
        }
        return {
          status: 200,
          body: '<div class="BarTit" id="comicName">Title</div><ul id="chapter-list-1"><li><a href="/chapter/1"><span class="list_con_zj">Ch1</span></a></li></ul>',
        };
      },
    },
  });
  await ykmh.comic.loadInfo("https://m.ykmh.net/manhua/test/");
  await ykmh.comic.loadEp("https://m.ykmh.net/manhua/test/", "https://m.ykmh.net/chapter/1");
  assert.equal(ykmhCalls.length, 2);
  for (const call of ykmhCalls) {
    assert.equal(typeof call.headers["User-Agent"], "string");
    assert.equal(Object.hasOwn(call.headers, "headers"), false);
  }

  const nhentaiCalls = [];
  const { source: nhentai } = loadBuiltPlugin("nhentai", "Nhentai", {
    Network: {
      get: async (url, headers) => {
        nhentaiCalls.push({ url, headers });
        if (String(url).includes("/api/v2/")) {
          return { status: 404, body: "" };
        }
        return {
          status: 200,
          body: '<script>window._gallery = JSON.parse("\\u0022");</script>',
        };
      },
    },
    HtmlDocument: class {
      constructor(html) {
        this.html = html;
      }
      querySelectorAll(sel) {
        if (sel === "script") {
          return [{ text: 'window._gallery = JSON.parse("{\\u0022media_id\\u0022:\\u0022123\\u0022,\\u0022images\\u0022:{\\u0022pages\\u0022:[{\\u0022t\\u0022:\\u0022j\\u0022}]}}");' }];
        }
        return [];
      }
      querySelector() {
        return null;
      }
      dispose() {}
    },
  });
  const ep = await nhentai.comic.loadEp("12345", "1");
  assert.equal(ep.images.length, 1);
  const htmlCall = nhentaiCalls.find((c) => !String(c.url).includes("/api/v2/"));
  assert.ok(htmlCall);
  assert.equal(typeof htmlCall.headers["User-Agent"], "string");
  assert.equal(Object.hasOwn(htmlCall.headers, "headers"), false);
});

test("picacg handles pages=0 without infinite loop, parallelizes pages, and recovers on 401", async () => {
  let epsCalls = 0;
  let infoAttempts = 0;
  let reloginCount = 0;
  let activeEpFetches = 0;
  let maxConcurrentEpFetches = 0;
  const { source } = loadBuiltPlugin("picacg", "Picacg", {
    createUuid: () => "00000000-0000-4000-8000-000000000000",
    Network: {
      get: async (url) => {
        const u = String(url);
        if (u.endsWith("/comics/c1")) {
          infoAttempts += 1;
          if (infoAttempts === 1) return { status: 401, body: "{}" };
          return {
            status: 200,
            body: JSON.stringify({
              data: {
                comic: {
                  title: "T",
                  thumb: { fileServer: "https://img.test", path: "c.jpg" },
                  description: "D",
                  categories: [],
                  tags: [],
                  updated_at: "2026-01-01T00:00:00Z",
                  _creator: { name: "A" },
                  pagesCount: 1,
                },
              },
            }),
          };
        }
        if (u.includes("/eps?")) {
          epsCalls += 1;
          return { status: 200, body: JSON.stringify({ data: { eps: { docs: [], pages: 0 } } }) };
        }
        if (u.includes("/recommendation")) {
          return { status: 200, body: JSON.stringify({ data: { comics: [] } }) };
        }
        if (u.includes("/pages?")) {
          const pageMatch = /page=(\d+)/.exec(u);
          const page = pageMatch ? Number(pageMatch[1]) : 1;
          activeEpFetches += 1;
          if (activeEpFetches > maxConcurrentEpFetches) maxConcurrentEpFetches = activeEpFetches;
          await new Promise((r) => setTimeout(r, 15));
          activeEpFetches -= 1;
          return {
            status: 200,
            body: JSON.stringify({
              data: {
                pages: {
                  pages: 4,
                  docs: [{ media: { fileServer: "https://img.test", path: `p${page}.jpg` } }],
                },
              },
            }),
          };
        }
        return { status: 200, body: "{}" };
      },
    },
  });
  source.loadSetting = () => "https://picaapi.picacomic.com";
  source.loadData = (k) => (k === "token" ? "tok" : ["u", "p"]);
  source.account.reLogin = async () => {
    reloginCount += 1;
  };

  const details = await source.comic.loadInfo("c1");
  assert.equal(details.title, "T");
  assert.equal(reloginCount, 1);
  assert.ok(epsCalls <= 2);

  const ep = await source.comic.loadEp("c1", "1");
  assert.deepEqual(Array.from(ep.images), [
    "https://img.test/static/p1.jpg",
    "https://img.test/static/p2.jpg",
    "https://img.test/static/p3.jpg",
    "https://img.test/static/p4.jpg",
  ]);
  assert.ok(maxConcurrentEpFetches >= 2, `Expected parallel page fetch, max concurrent was ${maxConcurrentEpFetches}`);
});

test("copy-like chapter retry caps 40s rate-limit sleep well below 15s", async () => {
  const delays = [];
  const { source } = loadBuiltPlugin("copy_manga", "CopyManga", {
    setTimeout: (fn, ms) => {
      delays.push(ms);
      fn();
    },
    Network: {
      get: async () => {
        if (delays.length === 0) {
          return { status: 210, body: JSON.stringify({ message: "Expected available in 40 seconds" }) };
        }
        return {
          status: 200,
          body: JSON.stringify({
            results: {
              chapter: {
                contents: [{ url: "https://img.test/1.jpg" }],
                words: [0],
              },
            },
          }),
        };
      },
    },
  });
  source.loadSetting = (k) => (k === "base_url" ? "api.example" : "");
  source.loadData = () => undefined;

  const res = await source.comic.loadEp("comic1", "ep1");
  assert.deepEqual(res.images, ["https://img.test/1.jpg"]);
  assert.equal(delays.length, 1);
  assert.ok(delays[0] <= 2000, `Expected capped wait <= 2000ms, got ${delays[0]}`);
});

test("shonen_jump_plus loadEp does not recurse infinitely when purchase fails to unlock", async () => {
  let fetchCalls = 0;
  let purchaseCalls = 0;
  const { source } = loadBuiltPlugin("shonen_jump_plus", "ShonenJumpPlus", {
    Network: {
      post: async () => {
        fetchCalls += 1;
        return {
          status: 200,
          body: JSON.stringify({
            data: {
              episodeViewer: {
                episode: { isAccessible: false },
                pages: [],
              },
            },
          }),
        };
      },
    },
  });
  source.bearerToken = "tok";
  source.tokenExpiry = Date.now() + 60000;
  source.handleEpisodePurchase = async () => {
    purchaseCalls += 1;
  };

  await assert.rejects(
    () => source.comic.loadEp("c1", "e1"),
    (err) => String(err).includes("Episode is not accessible"),
  );
  assert.equal(purchaseCalls, 1);
  assert.equal(fetchCalls, 2);
});
