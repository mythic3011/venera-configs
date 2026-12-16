const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { createVeneraHostShim } = require("../scripts/runtime/venera-host-shim");

function createSource(get, { apiKey = "", ...network } = {}) {
  const bundled = fs.readFileSync(path.join(__dirname, "../dist/plugins/lanraragi.js"), "utf8");
  const context = createVeneraHostShim({ Network: { get, ...network } });
  vm.runInContext(`${bundled}\nthis.__Ctor__ = Lanraragi;`, context);
  const source = new context.__Ctor__();
  source.loadSetting = (key) => ({ api: "http://127.0.0.1:3000", apiKey })[key];
  return source;
}

const archive = "a".repeat(40);
const folder = "SET_0000000001";
const json = (value) => ({ status: 200, body: JSON.stringify(value) });

test("LANraragi search cursors advance by server rows and stop at the filtered total", async () => {
  const calls = [];
  const rows = ["a", "b", "c"].map((letter) => ({ arcid: letter.repeat(40) }));
  const source = createSource(async (url) => {
    const params = new URL(url).searchParams;
    calls.push(params);
    const start = Number(params.get("start"));
    return json({ data: rows.slice(start, start + 2), recordsFiltered: rows.length });
  });
  const options = ['"date_added"', "desc", '"true"', "false", "false"];
  const first = await source.search.loadNext("cats & dogs", options, null);
  assert.equal(first.next, "2");
  assert.equal("maxPage" in first, false);
  const last = await source.search.loadNext("cats & dogs", options, first.next);
  assert.equal(last.next, null);
  assert.equal(last.comics[0].id, rows[2].arcid);
  assert.deepEqual(calls.map((params) => params.get("start")), ["0", "2"]);
  for (const params of calls) {
    assert.equal(params.get("filter"), "cats & dogs");
    assert.equal(params.get("sortby"), "date_added");
    assert.equal(params.get("newonly"), "true");
    assert.equal(params.get("groupby_tanks"), "false");
  }
  for (const cursor of ["-1", "01", "1e3", "1.5", "9007199254740992", ""]) {
    await assert.rejects(source.search.loadNext("", [], cursor), /cursor/);
  }
  assert.equal(calls.length, 2);
});

test("LANraragi detail tags contain only strings when optional metadata is absent", async () => {
  const source = createSource(async (url) => {
    if (url.includes("/tankoubons?")) return json({ result: [], total: 0 });
    if (url.endsWith("/categories")) return json({ categories: [] });
    return json({ title: "Book", tags: "artist:One, color, Rating:3.5" });
  });
  const details = await source.comic.loadInfo(archive);
  assert.deepEqual(JSON.parse(JSON.stringify(details.tags)), { artist: ["One"], Tags: ["color"] });
  assert.equal(details.stars, 3.5);
  assert.equal(details.chapters[archive], "Book");
});

test("LANraragi account callbacks use the configured key and owning source", async () => {
  const source = createSource(undefined, { apiKey: "test-key" });
  const deleted = [];
  source.deleteData = (key) => deleted.push(key);
  assert.equal(await source.account.loginWithCookies.validate(["unrelated"]), false);
  assert.equal(await source.account.loginWithCookies.validate(["test-key"]), true);
  assert.equal(await createSource().account.loginWithCookies.validate(["test-key"]), false);
  await source.account.logout();
  assert.deepEqual(deleted, ["account"]);
});

test("LANraragi refuses favorites and ratings without credentials before any request", async () => {
  const calls = [];
  const request = async (url) => {
    calls.push(url);
    return json({ tags: "" });
  };
  const source = createSource(request, { put: request, delete: request });
  for (const adding of [true, false]) {
    await assert.rejects(source.favorites.addOrDelFavorite(archive, folder, adding), /API token/);
  }
  await assert.rejects(source.comic.starRating(archive, 5), /API token/);
  assert.deepEqual(calls, []);
});

test("LANraragi handles three-argument favorites and reports failed operations", async () => {
  const calls = [];
  const source = createSource(undefined, {
    apiKey: "test-key",
    put: async (url, headers) => {
      calls.push(["PUT", url, headers]);
      return json({ success: 1 });
    },
    delete: async (url, headers) => {
      calls.push(["DELETE", url, headers]);
      return json({ success: 0 });
    },
  });
  assert.equal(source.favorites.addOrDelFavorite.length, 3);
  await source.favorites.addOrDelFavorite(archive, folder, true);
  await assert.rejects(source.favorites.addOrDelFavorite(archive, folder, false), /failed/);
  assert.deepEqual(calls.map(([method]) => method), ["PUT", "DELETE"]);
  for (const [, url, headers] of calls) {
    assert.equal(url, source.baseUrl + "/api/categories/" + folder + "/" + archive);
    assert.equal(headers.Authorization, source.headers.Authorization);
  }
});

test("LANraragi checks archive folder membership even when the comic opens as a tank", async () => {
  const calls = [];
  const other = "SET_0000000002";
  const source = createSource(async (url) => {
    calls.push(url);
    return json({ categories: [{ id: folder, name: "Shelf", archives: [archive] }] });
  });
  source._loadScopedList = () => [{ id: folder, name: "Shelf" }, { id: other, name: "Shelf" }];
  source.comic.loadInfo = async () => ({ title: "Tank", tags: {}, isFavorite: false, folders: [] });
  const result = await source.favorites.loadFolders(archive);
  assert.deepEqual(Array.from(result.favorited), [folder]);
  assert.deepEqual(Object.keys(result.folders), [folder, other]);
  assert.deepEqual(calls, [source.baseUrl + "/api/archives/" + archive + "/categories"]);
  assert.deepEqual(Array.from((await source.favorites.loadFolders(null)).favorited), []);
  assert.equal(calls.length, 1);
});

test("LANraragi bounds thumbnail generation and keeps image callbacks synchronous", async () => {
  let pagecount = 2;
  const source = createSource(async () => json({ pagecount }), { apiKey: "test-key" });
  const { thumbnails, next } = await source.comic.loadThumbnails(archive, null);
  assert.equal(next, null);
  assert.equal(thumbnails.length, 2);
  assert.equal(thumbnails[1], source.baseUrl + "/api/archives/" + archive + "/thumbnail?page=2");
  assert.equal(source.comic.onThumbnailLoad(thumbnails[0]).headers.Authorization, source.headers.Authorization);
  for (pagecount of [-2, 1.5, "invalid", 10001]) {
    await assert.rejects(source.comic.loadThumbnails(archive, null), /page count/);
  }
});

test("LANraragi keeps unrelated tags and half stars when writing a rating", async () => {
  let metadata = { tags: "artist:One, Rating:⭐⭐" };
  const values = [];
  const source = createSource(async () => json(metadata), {
    apiKey: "test-key",
    put: async (url, headers, body) => {
      values.push(new URLSearchParams(body).get("tags"));
      return { status: 204, body: "" };
    },
  });
  for (const rating of [5, 8, 0]) await source.comic.starRating(archive, rating);
  assert.deepEqual(values, ["artist:One, rating:2.5", "artist:One, rating:⭐⭐⭐⭐", "artist:One"]);
  for (metadata of [{}, { tags: null }, { tags: [42] }, { arcid: "b".repeat(40), tags: "" }]) {
    await assert.rejects(source.comic.starRating(archive, 2), /metadata/);
  }
  assert.equal(values.length, 3);
});

test("LANraragi cancels a rating if the server changes during the metadata read", async () => {
  let server = "https://first.example";
  let puts = 0;
  const source = createSource(async () => {
    server = "https://second.example";
    return json({ tags: "artist:One" });
  }, {
    put: async () => { puts++; return { status: 204 }; },
  });
  source.loadSetting = (key) => ({ api: server, apiKey: "test-key" })[key];
  await assert.rejects(source.comic.starRating(archive, 6), /changed/);
  assert.equal(puts, 0);
});

test("LANraragi search and random explore validate responses consistently", async () => {
  const source = createSource(async () => ({
    status: 200,
    body: JSON.stringify({ data: [{ arcid: "a".repeat(40) }], recordsFiltered: 1 }),
  }));

  const random = await source.explore.find((entry) => entry.title === "Random").load();
  assert.equal(random.comics.length, 1);
  const search = await source._fetchLrrSearch({}, 0);
  assert.equal(search.list.length, 1);

  const failureCases = [
    [null, "Invalid status code: 0"],
    [{ status: 204, body: "{}" }, "Invalid status code: 204"],
    [{ status: 200, body: "invalid" }, "Invalid LANraragi search response"],
  ];
  for (const [response, expected] of failureCases) {
    const randomSource = createSource(async () => response);
    await assert.rejects(
      randomSource.explore.find((entry) => entry.title === "Random").load(),
      (error) => String(error).includes(expected),
    );
    const searchSource = createSource(async () => response);
    await assert.rejects(
      searchSource.search.load("query", {}, 1),
      (error) => String(error).includes(expected),
    );
  }
});

test("LANraragi record guard rejects arrays and primitives while retaining objects", () => {
  const source = createSource(async () => ({ status: 200, body: "{}" }));
  assert.equal(source._acceptTankPage([]), null);
  assert.equal(source._acceptTankPage(null), null);
  assert.deepEqual(
    JSON.parse(JSON.stringify(source._acceptTankPage({ result: [], total: 0 }))),
    { result: [], total: 0 },
  );
});
