const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { createVeneraHostShim } = require("../../scripts/runtime/venera-host-shim");

const root = path.resolve(__dirname, "../..");
// Unlike the permissive test doubles, Venera discards unknown model fields.
const models = vm.runInNewContext(
  fs.readFileSync(path.join(root, "_venera_.js"), "utf8") +
    "\n({ Comic, ComicDetails, Comment })",
);

function loadPlugin(id, get, document) {
  const filename = path.join(root, `dist/plugins/${id}.js`);
  const code = fs.readFileSync(filename, "utf8");
  const [, name] = code.match(/^class (\w+) extends ComicSource/);
  const context = createVeneraHostShim({
    ...models,
    Network: { get },
    HtmlDocument: function () { return document; },
  });
  return vm.runInContext(`${code}\nnew ${name}()`, context, { filename });
}

test("NHentai exposes API recommendations through ComicDetails", async () => {
  const source = loadPlugin("nhentai", async () => ({
    status: 200,
    body: JSON.stringify({ related: [{ id: 42 }], pages: [{ thumbnail: "1.jpg" }] }),
  }));
  const details = await source.comic.loadInfo("1");
  assert.equal(details.recommend[0].id, "42");
});

test("NHentai exposes HTML fallback recommendations through ComicDetails", async () => {
  const gallery = {
    querySelector: (selector) => selector === "a" ? { attributes: { href: "/g/42/" } } : null,
  };
  const source = loadPlugin("nhentai", async (url) => ({
    status: url.includes("/api/") ? 404 : 200,
  }), {
    querySelector: () => null,
    querySelectorAll: (selector) => selector === "div.gallery" ? [gallery] : [],
  });
  const details = await source.comic.loadInfo("1");
  assert.equal(details.recommend[0].id, "42");
});

test("WNACG keeps comic page counts separate from favorites pagination", async () => {
  const item = {
    querySelector: () => ({
      text: "頁數：24頁",
      attributes: { src: "//example.test/cover.jpg", href: "-aid-1", onclick: "del-id-2" },
    }),
  };
  const source = loadPlugin("wnacg", async () => ({ status: 200 }), {
    ...item,
    querySelectorAll(selector) {
      if (selector === "div.asTB") return [item];
      if (selector.endsWith("label")) return [{ text: "分類：A" }, { text: "頁數：24頁" }];
      return [];
    },
    dispose() {},
  });
  source.loadSetting = (key) => key === "domain0" ? "example.test" : 0;
  const favorites = await source.favorites.loadComics(1, "all");
  assert.equal(favorites.maxPage, 1);
  assert.equal(favorites.comics[0].maxPage, 24);
  const details = await source.comic.loadInfo("1");
  assert.equal(details.maxPage, 24);
  assert.equal(details.tags.get("頁數")[0], "24頁");
});

test("ManHuaRen preserves numeric scores for comments and replies", async () => {
  const data = [{ Id: 1, PraiseCount: "5", ToPostShowDataItems: [{ Id: 2, PraiseCount: 0 }] }];
  const source = loadPlugin("manhuaren", async () => ({ status: 200, body: JSON.stringify(data) }));
  const page = await source.comic.loadComments("1", "2", 1);
  assert.equal(page.comments[0].score, 5);
  assert.equal(page.maxPage, null);
  const replies = await source.comic.loadComments("1", "2", 1, page.comments[0].id);
  assert.equal(replies.comments[0].score, 0);
  assert.equal(replies.maxPage, 1);
});

test("ManHuaRen stops pagination on an empty comment page", async () => {
  const source = loadPlugin("manhuaren", async () => ({ status: 200, body: "[]" }));
  const page = await source.comic.loadComments("1", "2", 3);
  assert.equal(page.maxPage, 3);
});
