class ComicWalker extends ComicSource {
  constructor() {
    super(...arguments);
    __publicField(this, "name", "カドコミ");
    __publicField(this, "key", "comic_walker");
    __publicField(this, "version", "1.0.0");
    __publicField(this, "minAppVersion", "1.6.0");
    __publicField(this, "url", resolvePluginUpdateUrl("comic_walker.js"));
    __publicField(this, "api_key", "ytBrdQ2ZYdRQguqEusVLxQVUgakNnVht");
    __publicField(this, "latestVersion", "1.4.13");
    __publicField(this, "api_base", "https://mobileapp.comic-walker.com");
    __publicField(this, "explore", [
      {
        title: "カドコミ",
        type: "singlePageWithMultiPart",
        load: async () => {
          const res = await this.request(
            `${this.api_base}/v2/screens/home`,
            this.headers
          );
          const result = {};
          result["今日の更新"] = res.resources.new_arrival_comics.map(
            (item) => mapComicWalkerCard(item, "id", "thumbnail_1x1")
          );
          result["注目作品"] = res.resources.attention_comics.map(
            (item) => mapComicWalkerCard(item, "comic_id", "image_url")
          );
          for (const pickup of res.resources.pickup_comics) {
            result[pickup.name] = pickup.comics.map(
              (item) => mapComicWalkerCard(item, "id", "thumbnail_1x1")
            );
          }
          result["新連載"] = res.resources.new_serialization_comics.map(
            (item) => mapComicWalkerCard(item, "id", "thumbnail_1x1")
          );
          return result;
        }
      }
    ]);
    __publicField(this, "search", {
      load: async (keyword, _, page) => {
        const res = await this.request(
          `${this.api_base}/v1/search/comics?keyword=${keyword}&limit=20&offset=${(page - 1) * 20}`,
          this.headers
        );
        const comics = res.resources.map(
          (item) => {
            var _a, _b;
            return new Comic({
              id: item.id,
              title: item.title,
              cover: item.thumbnail_1x1 || "",
              tags: [
                ...((_a = item.authors) == null ? void 0 : _a.map((a) => a.name)) || [],
                ...((_b = item.comic_labels) == null ? void 0 : _b.map((l) => l.name)) || []
              ]
            });
          }
        );
        const pageInfo = {
          hasNextPage: res.resources.length === 20,
          endCursor: null
        };
        return {
          comics,
          maxPage: pageInfo.hasNextPage ? (page || 1) + 1 : page || 1,
          endCursor: pageInfo.endCursor
        };
      }
    });
    __publicField(this, "comic", {
      loadInfo: async (id) => {
        var _a, _b;
        const res = await this.request(
          `${this.api_base}/v2/screens/comics/${id}`,
          this.headers
        );
        const detail = res.resources.detail;
        const totalCount = res.resources.episode_total_count || 0;
        const offsets = [];
        for (let offset = 0; offset < totalCount; offset += 100) {
          offsets.push(offset);
        }
        const chunks = await mapWithConcurrency(
          offsets,
          6,
          (offset) => this.request(
            `${this.api_base}/v1/comics/${id}/episodes?offset=${offset}&limit=100&sort=asc`,
            this.headers
          )
        );
        const episodes = { resources: [] };
        for (const chunk of chunks) {
          episodes.resources.push(...chunk.resources || []);
        }
        const tags = /* @__PURE__ */ new Map();
        if (detail.authors) {
          detail.authors.forEach((a) => {
            if (!tags.has(a.role)) tags.set(a.role, []);
            tags.get(a.role).push(a.name);
          });
        }
        if (detail.comic_labels) {
          detail.comic_labels.forEach((l) => {
            if (!tags.has("Labels")) tags.set("Labels", []);
            tags.get("Labels").push(l.name);
          });
        }
        if (detail.tags) {
          detail.tags.forEach((t) => {
            if (!tags.has(t.type)) tags.set(t.type, []);
            tags.get(t.type).push(t.name);
          });
        }
        const chapters = /* @__PURE__ */ new Map();
        for (const ep of episodes.resources) {
          let canRent = false;
          const plans = (ep.plans || []).filter((plan) => plan.type !== "paid");
          if (Array.isArray(plans) && plans.length > 0) {
            canRent = true;
          }
          const title = canRent ? ep.title : `❌ ${ep.title}`;
          chapters.set(ep.id, title);
        }
        return new ComicDetails({
          title: detail.title,
          subtitle: ((_a = detail.authors) == null ? void 0 : _a.map((a) => a.name).join("・")) || "",
          cover: detail.thumbnail_1x1 || "",
          description: ((_b = detail.story) == null ? void 0 : _b.replace(/<br\s*\/?>/gi, "\n")) || "",
          tags,
          chapters,
          updateTime: detail.next_update_at,
          url: detail.share_url,
          maxPage: totalCount
        });
      },
      loadEp: async (comicId, epId) => {
        let detail = await this.request(
          `${this.api_base}/v1/episodes/${epId}`,
          this.headers
        );
        const plans = (detail.plans || []).filter(
          (plan) => (
            // plan.type !== "daily_video_free" &&
            plan.type !== "paid"
          )
        );
        if (!Array.isArray(plans) || plans.length === 0) {
          throw new Error("No available rental plans after filtering");
        }
        console.log(plans);
        const freePlan = plans.find((plan) => plan.type === "free");
        if (!freePlan) {
          const plan = plans[randomInt(0, plans.length - 1)];
          await this.request(
            `${this.api_base}/v1/users/me/rental_episodes`,
            this.headers,
            "POST",
            { episode_id: epId, reading_method: plan.type }
          );
        }
        let res = await this.request(
          `${this.api_base}/v1/screens/comics/${comicId}/episodes/${epId}/viewer`,
          this.headers
        );
        const manuscripts = res.resources.manuscripts || [];
        return {
          images: manuscripts.map(
            (m) => `${m.drm_image_url}&drm_hash=${m.drm_hash}`
          )
        };
      },
      onImageLoad: (url) => {
        let drm_hash = null;
        let cleanUrl = url;
        const drmHashMatch = url.match(/[?&]drm_hash=([^&]+)/);
        if (drmHashMatch) {
          drm_hash = decodeURIComponent(drmHashMatch[1]);
          cleanUrl = url.replace(/([?&])drm_hash=[^&]+(&)?/, (match, p1, p2) => {
            if (p2) return p1;
            return "";
          }).replace(/[?&]$/, "");
        }
        cleanUrl = cleanUrl.replace(/([?&])weight=[^&]+(&)?/, (match, p1, p2) => {
          if (p2) return p1;
          return "";
        }).replace(/[?&]$/, "");
        cleanUrl = cleanUrl.replace(/([?&])height=[^&]+(&)?/, (match, p1, p2) => {
          if (p2) return p1;
          return "";
        }).replace(/[?&]$/, "");
        if (drm_hash.length < 2) {
          throw new Error("drm_hash must be at least 2 characters long");
        }
        var version = drm_hash.slice(0, 2);
        if (version !== "01") {
          throw new Error("Unsupported version: " + version);
        }
        var key_part = drm_hash.slice(2);
        if (key_part.length < 16) {
          throw new Error("Key part must be 16 characters long (8 hex numbers)");
        }
        var key = [];
        for (var i = 0; i < 8; i++) {
          key.push(parseInt(key_part.slice(i * 2, i * 2 + 2), 16));
        }
        const keyArray = key;
        const onResponseScript = `
        function onResponse(buffer) {
          var key = [${keyArray.join(",")}];
          var view = new Uint8Array(buffer);
          for (var i = 0; i < view.length; i++) {
        view[i] ^= key[i % key.length];
          }
          return buffer;
        }
        onResponse;
      `;
        return {
          url: cleanUrl,
          headers: this.headers,
          onResponse: async (buffer) => {
            return await compute(onResponseScript, buffer);
          }
        };
      },
      onClickTag: (namespace, tag) => {
        if (namespace === "漫画" || namespace === "原作" || namespace === "キャラクター原案" || namespace === "著者") {
          return {
            action: "search",
            keyword: tag,
            param: null
          };
        }
        throw "未支持此类Tag检索";
      }
    });
  }
  get headers() {
    const headers = {
      "X-API-Environment-Key": this.api_key,
      "User-Agent": `BookWalkerApp/${this.latestVersion} (Android 13)`,
      Host: "mobileapp.comic-walker.com",
      "Content-Type": "application/json"
    };
    const token = this.loadData("token");
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
    return headers;
  }
  async refreshToken() {
    const res = await this.request(
      `${this.api_base}/v1/users`,
      this.headers,
      "POST"
    );
    this.saveData("token", res.resources.access_token);
    return res.resources.access_token;
  }
  async request(url, headers, method = "GET", data) {
    let response;
    if (method === "GET") {
      response = await Network.get(url, headers);
    } else if (method === "POST") {
      response = await Network.post(url, headers, data);
    } else {
      throw new Error(`Unsupported method: ${method}`);
    }
    if (response.status === 204) {
      return response;
    }
    response = JSON.parse(response.body);
    if (response.code === "invalid_request_parameter" || response.code === "free_daily_reward_quota_exceeded" || response.code === "unauthorized") {
      await this.refreshToken();
      if (method === "GET") {
        response = await Network.get(url, this.headers);
      } else if (method === "POST") {
        response = await Network.post(url, this.headers, data);
      } else {
        throw new Error(`Unsupported method: ${method}`);
      }
      if (response.status === 204) {
        return response;
      }
      response = JSON.parse(response.body);
    }
    return response;
  }
  async init() {
    var _a, _b;
    const itunes_api = "https://itunes.apple.com/lookup?bundleId=jp.co.bookwalker.cwapp.ios&country=jp";
    try {
      const resp = await Network.get(itunes_api);
      if (resp && resp.status == 200) {
        const parsed = JSON.parse(resp.body);
        const ver = ((_b = (_a = parsed == null ? void 0 : parsed.results) == null ? void 0 : _a[0]) == null ? void 0 : _b.version) || (parsed == null ? void 0 : parsed.version);
        if (ver) {
          this.latestVersion = ver;
        }
      }
    } catch (_) {
    }
    if (!this.loadData("token")) {
      try {
        await this.refreshToken();
      } catch (_) {
      }
    }
  }
}
function mapComicWalkerCard(item, idField, coverField) {
  var _a;
  return new Comic({
    id: item[idField],
    title: item.title,
    cover: item[coverField] || "",
    tags: ((_a = item.comic_labels) == null ? void 0 : _a.map((label) => label.name)) || []
  });
}
async function mapWithConcurrency(items, limit, worker) {
  const list = Array.isArray(items) ? items : [];
  if (list.length === 0) {
    return [];
  }
  const concurrency = Math.max(1, Math.min(Number(limit) || 1, list.length));
  const results = new Array(list.length);
  let nextIndex = 0;
  async function runWorker() {
    while (nextIndex < list.length) {
      const current = nextIndex;
      nextIndex += 1;
      results[current] = await worker(list[current], current);
    }
  }
  const workers = [];
  for (let i = 0; i < concurrency; i += 1) {
    workers.push(runWorker());
  }
  await Promise.all(workers);
  return results;
}
function __veneraGetRuntimeGlobal() {
  if (typeof globalThis === "object" && globalThis !== null) {
    return globalThis;
  }
  return {};
}
function __veneraNormalizeAuthorityPart(value, fallback, trimSlashes) {
  const raw = String(value == null ? "" : value).trim();
  const next = raw || fallback;
  if (!trimSlashes) {
    return next;
  }
  return next.replace(/^\/+|\/+$/g, "");
}
function resolvePluginUpdateUrl(fileName) {
  const runtimeGlobal = __veneraGetRuntimeGlobal();
  const overrides = runtimeGlobal.__VENERA_RELEASE_AUTHORITY__ && typeof runtimeGlobal.__VENERA_RELEASE_AUTHORITY__ === "object" ? runtimeGlobal.__VENERA_RELEASE_AUTHORITY__ : {};
  const cdnOrigin = __veneraNormalizeAuthorityPart(
    overrides.cdnOrigin,
    "https://cdn.jsdelivr.net",
    false
  ).replace(/\/+$/, "");
  const providerPath = __veneraNormalizeAuthorityPart(
    overrides.providerPath,
    "gh",
    true
  );
  const repository = __veneraNormalizeAuthorityPart(
    overrides.repository,
    "mythic3011/venera-configs",
    true
  );
  const releaseRef = __veneraNormalizeAuthorityPart(
    overrides.releaseRef,
    "main",
    false
  );
  const artifactPathPrefix = __veneraNormalizeAuthorityPart(
    overrides.artifactPathPrefix,
    "dist/plugins",
    true
  );
  const normalizedFileName = String(fileName || "").replace(/^\/+/, "");
  if (!normalizedFileName) {
    return `${cdnOrigin}/${providerPath}/${repository}@${releaseRef}`;
  }
  const normalizedArtifactPath = artifactPathPrefix ? `${artifactPathPrefix}/${normalizedFileName}` : normalizedFileName;
  const artifactPath = normalizedFileName.startsWith(`${artifactPathPrefix}/`) ? normalizedFileName : normalizedArtifactPath;
  return `${cdnOrigin}/${providerPath}/${repository}@${releaseRef}/${artifactPath}`;
}

function __publicField(obj, key, value) {
  if (typeof key !== "symbol") key += "";
  if (key in obj) {
    return Object.defineProperty(obj, key, { enumerable: true, configurable: true, writable: true, value });
  }
  return obj[key] = value;
}
