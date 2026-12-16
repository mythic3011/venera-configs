class Lanraragi extends ComicSource {
  constructor() {
    super(...arguments);
    __publicField(this, "name", "Lanraragi");
    __publicField(this, "key", "lanraragi");
    __publicField(this, "version", "1.2.12");
    __publicField(this, "minAppVersion", "1.4.0");
    __publicField(this, "url", resolvePluginUpdateUrl("lanraragi.js"));
    __publicField(this, "settings", {
      translationUrl: {
        title: "Translation JSON URL (optional HTTPS)",
        type: "input",
        default: `${resolvePluginUpdateUrl("")}/support/i18n/tags.json`
      },
      api: { title: "API", type: "input", default: "http://lrr.tvc-16.science" },
      apiKey: { title: "APIKEY", type: "input", default: "" }
    });
    // The app owns login state. Requests always use the key in source settings.
    __publicField(this, "account", {
      loginWithCookies: {
        fields: ["apiKey"],
        validate: (values) => {
          const key = this._apiKey();
          return !!key && Array.isArray(values) && values[0] === key;
        }
      },
      logout: () => {
        this.deleteData("account");
      }
    });
    __publicField(this, "explore", [
      {
        title: "Latest",
        type: "multiPageComicList",
        load: (page) => this._loadArchivePage(
          page,
          {
            sortby: "date_added",
            order: "desc",
            groupby_tanks: "true"
          },
          false
        )
      },
      {
        title: "New",
        type: "multiPageComicList",
        load: (page) => this._loadArchivePage(
          page,
          {
            sortby: "date_added",
            order: "desc",
            newonly: "true",
            groupby_tanks: "true"
          },
          false
        )
      },
      {
        title: "Recently read",
        type: "multiPageComicList",
        load: (page) => this._loadArchivePage(
          page,
          {
            sortby: "lastread",
            order: "desc",
            groupby_tanks: "false"
          },
          false
        )
      },
      {
        title: "Random",
        type: "multiPageComicList",
        load: () => this._loadRandomExplore()
      }
    ]);
    __publicField(this, "category", {
      title: "Lanraragi",
      parts: [
        {
          name: "ALL",
          type: "dynamic",
          loader: () => {
            var _a, _b, _c;
            const data = this._loadScopedList("categories");
            if (!Array.isArray(data) || data.length === 0)
              throw "Please check your API settings or categories.";
            const items = [];
            for (const cat of data) {
              if (!cat) continue;
              const id = (_b = (_a = cat.id) != null ? _a : cat._id) != null ? _b : cat.name;
              if (typeof id !== "string" || !id) throw "Invalid LANraragi category ID.";
              items.push({
                label: String((_c = cat.name) != null ? _c : id),
                target: { page: "category", attributes: { category: id, param: null } }
              });
            }
            return items;
          }
        }
      ],
      enableRankingPage: false
    });
    __publicField(this, "categoryComics", {
      load: async (category, param, options, page) => {
        return await this._loadArchivePage(
          page,
          {
            category: category || "",
            sortby: "date_added",
            order: "desc",
            groupby_tanks: "false"
          },
          true
        );
      }
    });
    __publicField(this, "search", {
      load: (keyword, options, page = 1) => this._loadArchivePage(page, lrrSearchQuery(keyword, options), false),
      loadNext: async (keyword, options, next) => {
        if (next != null && (typeof next !== "string" || !/^(0|[1-9]\d*)$/.test(next))) {
          throw "Invalid LANraragi search cursor.";
        }
        const start = next == null ? 0 : Number(next);
        if (!Number.isSafeInteger(start)) throw "Invalid LANraragi search cursor.";
        const { list, total } = await this._fetchLrrSearch(lrrSearchQuery(keyword, options), start);
        const end = start + list.length;
        if (!Number.isSafeInteger(end)) throw "Invalid LANraragi search offset.";
        return {
          comics: await this._listArchiveComics(list),
          next: list.length && (total === null || end < total) ? String(end) : null
        };
      },
      optionList: [
        {
          type: "select",
          options: ["title-按标题", "date_added-最新添加", "lastread-最近阅读"],
          label: "sortby",
          default: "title"
        },
        {
          type: "select",
          options: ["asc-升序", "desc-降序"],
          label: "order",
          default: "asc"
        },
        {
          type: "select",
          options: ["false-全部", "true-仅新"],
          label: "newonly",
          default: "false"
        },
        {
          type: "select",
          options: ["false-全部", "true-仅未打标签"],
          label: "untaggedonly",
          default: "false"
        },
        {
          type: "select",
          options: ["true-启用", "false-禁用"],
          label: "groupby_tanks",
          default: "true"
        }
      ],
      enableTagsSuggestions: false
    });
    __publicField(this, "favorites", {
      multiFolder: true,
      singleFolderForSingleComic: false,
      addOrDelFavorite: async (comicId, folderId, isAdding) => {
        if (isLrrTankId(comicId)) throw "Cannot favorite a LANraragi tankoubon";
        const hdrs = this.headers;
        if (!hdrs.Authorization) throw "API token required to modify favorites";
        if (!isLrrArchiveId(comicId)) throw "Invalid LANraragi archive ID.";
        if (!isLrrCategoryId(folderId)) throw "Invalid folder id";
        if (typeof isAdding !== "boolean") throw "Invalid LANraragi favorite action.";
        const url = buildSelfHostedUrlFromSource(
          this,
          LRR_ROUTES.categoryArchivePath(folderId, comicId)
        );
        const res = isAdding ? await Network.put(url, hdrs) : await Network.delete(url, hdrs);
        return lrrWriteResult(res);
      },
      loadFolders: async (comicId) => {
        var _a, _b;
        const folders = {};
        for (const cat of this._loadScopedList("favorites")) {
          const id = (_a = cat == null ? void 0 : cat.id) != null ? _a : cat == null ? void 0 : cat._id;
          if (!isLrrCategoryId(id)) throw "Invalid LANraragi category ID.";
          folders[id] = String((_b = cat.name) != null ? _b : id);
        }
        const membership = comicId && !isLrrTankId(comicId) ? await this._archiveFolderIds(comicId) : [];
        const favorited = membership.filter((id) => Object.prototype.hasOwnProperty.call(folders, id));
        return { folders, favorited };
      },
      loadComics: async (page, folder) => {
        const n = typeof page === "number" && page > 0 ? page : 1;
        return await this._loadArchivePage(
          n,
          {
            category: folder || "",
            sortby: "date_added",
            order: "desc",
            groupby_tanks: "false"
          },
          false
        );
      }
    });
    __publicField(this, "comic", {
      loadInfo: async (id) => {
        if (isLrrTankId(id)) return await this._loadTankInfo(id);
        if (isLrrArchiveId(id)) {
          try {
            await this._ensureTankIndex();
            const parent = this._memberTank && this._memberTank[String(id).toLowerCase()];
            if (isLrrTankId(parent)) return await this._loadTankInfo(parent);
          } catch (error) {
            if (error === LRR_TANK_INDEX_INCOMPLETE) throw error;
          }
        }
        const url = buildSelfHostedUrlFromSource(this, LRR_ROUTES.archiveMetadataPath(id));
        const res = await this._get(url);
        if (res.status !== 200) throw `Invalid status code: ${res.status}`;
        const data = JSON.parse(res.body);
        const cover = buildSelfHostedUrlFromSource(
          this,
          LRR_ROUTES.archiveThumbnailPath(id)
        );
        let flatTags = toSelfHostedTagArray(data.tags);
        const rating = this._extractRatingFromTags(flatTags);
        flatTags = removeSelfHostedTagsByPrefix(flatTags, [LRR_TAG_PREFIXES.rating], {
          caseSensitive: false
        });
        let uploadTime = null;
        const dateTag = extractSelfHostedTagValue(flatTags, LRR_TAG_PREFIXES.dateAdded);
        if (dateTag) {
          uploadTime = dateTag;
          flatTags = removeSelfHostedTagsByPrefix(flatTags, [
            LRR_TAG_PREFIXES.dateAdded
          ]);
        }
        const nsMap = /* @__PURE__ */ new Map();
        const nonNs = [];
        for (const t of flatTags) {
          const idx = t.indexOf(":");
          if (idx > 0) {
            const ns = t.slice(0, idx);
            const val = t.slice(idx + 1);
            if (!nsMap.has(ns)) nsMap.set(ns, []);
            nsMap.get(ns).push(val);
          } else {
            nonNs.push(t);
          }
        }
        const tagsObj = {};
        for (const [k, v] of nsMap.entries()) {
          if (k === "__proto__" || k === "constructor" || k === "prototype") {
            for (const item of v) nonNs.push(item);
            continue;
          }
          tagsObj[k] = v;
        }
        tagsObj.Tags = (tagsObj.Tags || []).concat(nonNs);
        const pageCount = lrrPageCount(data.pagecount);
        if (pageCount != null) tagsObj.Pages = [String(pageCount)];
        if (typeof data.extension === "string" && data.extension) {
          tagsObj.Extension = [data.extension];
        }
        const urlEntries = extractSelfHostedUrlEntriesFromTagMap(tagsObj, {
          sourceNamespace: "source",
          sourceScheme: "https",
          skipKeys: ["Extension", "Pages"]
        });
        let summary = data.summary || "";
        if (urlEntries.length) {
          if (summary) summary += "\n";
          summary += "关联：" + urlEntries.join(", ");
        }
        let folders = null;
        try {
          folders = await this._archiveFolderIds(id);
        } catch (_) {
          console.warn("LANraragi favorite status unavailable.");
        }
        const chapters = {};
        chapters[id] = data.title || "Local manga";
        let stars = this._toStarsFromValue(rating);
        if (stars === null || stars === void 0) stars = 0;
        return {
          title: data.title || data.filename || id,
          cover,
          description: summary,
          uploadTime,
          tags: tagsObj,
          stars,
          chapters,
          isFavorite: folders === null ? null : folders.length > 0,
          folders: folders != null ? folders : []
        };
      },
      loadThumbnails: async (id, next) => {
        var _a;
        if (isLrrTankId(id)) {
          const info = await this._loadTankInfo(id);
          const thumbnails2 = Object.keys(info.chapters || {}).map(
            (archiveId) => buildSelfHostedUrlFromSource(
              this,
              LRR_ROUTES.archiveThumbnailPath(archiveId)
            )
          );
          return { thumbnails: thumbnails2, next: null };
        }
        const metaUrl = buildSelfHostedUrlFromSource(
          this,
          LRR_ROUTES.archiveMetadataPath(id)
        );
        const res = await this._get(metaUrl);
        if (res.status !== 200) throw `Invalid status code: ${res.status}`;
        const data = JSON.parse(res.body);
        const pagecount = (_a = lrrPageCount(data.pagecount)) != null ? _a : 1;
        const base = this.baseUrl;
        const path = LRR_ROUTES.archiveThumbnailPath(id);
        const thumbnails = [];
        for (let page = 1; page <= pagecount; page++) {
          thumbnails.push(buildSelfHostedUrl(base, path, { page }));
        }
        return { thumbnails, next: null };
      },
      starRating: async (id, rating) => {
        if (isLrrTankId(id)) throw "Cannot rate a LANraragi tankoubon";
        if (!isLrrArchiveId(id)) throw "Invalid LANraragi archive ID.";
        if (!Number.isInteger(rating) || rating < 0 || rating > 10) {
          throw "Invalid LANraragi rating.";
        }
        const identity = this._identity();
        if (!identity.key) throw "API token required to submit rating";
        const metaUrl = buildSelfHostedUrl(identity.baseUrl, LRR_ROUTES.archiveMetadataPath(id));
        const getRes = await Network.get(metaUrl, { ...identity.headers, "cache-time": "no" });
        if (getRes.status !== 200) throw `Invalid status code: ${getRes.status}`;
        if (this._identity() !== identity) throw "LANraragi connection changed during rating.";
        let data;
        try {
          data = JSON.parse(getRes.body);
        } catch (_) {
          throw "Invalid LANraragi metadata.";
        }
        if (!isLrrObject(data) || data.arcid != null && data.arcid !== id || !(typeof data.tags === "string" || Array.isArray(data.tags) && data.tags.every((tag) => typeof tag === "string"))) {
          throw "Invalid LANraragi metadata.";
        }
        let tagsArr = toSelfHostedTagArray(data.tags);
        tagsArr = removeSelfHostedTagsByPrefix(tagsArr, [LRR_TAG_PREFIXES.rating], {
          caseSensitive: false
        });
        if (rating > 0) {
          tagsArr.push(rating % 2 ? LRR_TAG_PREFIXES.rating + String(rating / 2) : buildSelfHostedEmojiRatingTag(rating, { prefix: LRR_TAG_PREFIXES.rating }));
        }
        const tagsStr = tagsArr.join(", ");
        const body = `tags=${encodeURIComponent(tagsStr)}`;
        const putRes = await Network.put(
          metaUrl,
          {
            ...identity.headers,
            "Content-Type": "application/x-www-form-urlencoded"
          },
          body
        );
        return lrrWriteResult(putRes);
      },
      loadEp: async (comicId, epId) => {
        const comic = String(comicId || "");
        const episode = String(epId || "");
        let archiveId = "";
        if (isLrrTankId(comic)) {
          if (!isLrrArchiveId(episode)) throw "LANraragi tankoubon has no chapters.";
          archiveId = episode.toLowerCase();
          if (!this._imageBelongs(comic, archiveId, archiveId)) {
            throw "LANraragi page belongs to another archive.";
          }
        } else if (isLrrArchiveId(comic)) {
          const own = comic.toLowerCase();
          const requested = isLrrArchiveId(episode) ? episode.toLowerCase() : own;
          if (requested !== own && !this._sameTankChapter(own, requested)) {
            throw "LANraragi archive has no chapters.";
          }
          archiveId = requested;
        } else {
          throw "Invalid LANraragi archive ID.";
        }
        const base = String(this.baseUrl || "").replace(/\/$/, "");
        const url = buildSelfHostedUrlFromSource(this, LRR_ROUTES.archiveFilesPath(archiveId), {
          force: "false"
        });
        const res = await this._get(url);
        if (res.status !== 200) throw `Invalid status code: ${res.status}`;
        const data = JSON.parse(res.body);
        const pages = data && Array.isArray(data.pages) ? data.pages : null;
        if (!pages || pages.length === 0) throw "LANraragi archive has no pages yet.";
        if (pages.length > LRR_MAX_ARCHIVE_PAGES) throw "Invalid LANraragi page list.";
        const images = [];
        for (const page of pages) {
          if (typeof page !== "string") throw "Invalid LANraragi page URL.";
          images.push(lrrPageKey(archiveId, page, base));
        }
        return { images };
      },
      onImageLoad: (url, comicId, epId) => {
        const value = String(url || "");
        let archiveId = "";
        let resolved = "";
        if (value.startsWith("lrr-page:")) {
          const match = /^lrr-page:([a-f0-9]{40}):/i.exec(value);
          if (!match) throw "Invalid LANraragi image key.";
          archiveId = match[1].toLowerCase();
          resolved = lrrResolvePageKey(value, this.baseUrl);
        } else {
          const owner = isLrrArchiveId(epId) ? String(epId).toLowerCase() : isLrrArchiveId(comicId) ? String(comicId).toLowerCase() : "";
          if (!owner) throw "Invalid LANraragi image key.";
          const key = lrrPageKey(owner, value, this.baseUrl);
          archiveId = owner;
          resolved = lrrResolvePageKey(key, this.baseUrl);
        }
        if (!this._imageBelongs(comicId, epId, archiveId)) {
          throw "LANraragi page belongs to another archive.";
        }
        return {
          url: resolved,
          headers: this._authHeaders()
        };
      },
      onThumbnailLoad: (url) => {
        const value = String(url || "");
        const base = String(this.baseUrl || "").replace(/\/+$/, "");
        if (!value.startsWith(base + "/")) return { headers: {} };
        return {
          headers: this._authHeaders()
        };
      },
      // likeComic: async (id, isLike) => {},
      // loadComments: async (comicId, subId, page, replyTo) => {},
      // sendComment: async (comicId, subId, content, replyTo) => {},
      // likeComment: async (comicId, subId, commentId, isLike) => {},
      // voteComment: async (id, subId, commentId, isUp, isCancel) => {},
      // idMatch: null,
      onClickTag: (namespace, tag) => {
        const ns = namespace ? String(namespace) : "";
        const nsLower = ns.toLowerCase();
        if (nsLower === "pages" || nsLower === "extension") return null;
        let t = String(tag);
        if (t.includes(" ")) t = `"${t}"`;
        const keyword = ns ? `${ns}:${t}` : t;
        return { action: "search", keyword, param: null };
      },
      // link: { domains: ['example.com'], linkToId: (url) => null },
      enableTagsTranslate: true
    });
    __publicField(this, "translation", createSharedTranslations());
  }
  get baseUrl() {
    return this._identity().baseUrl;
  }
  _identity() {
    const rawApi = this.loadSetting("api");
    const rawKey = this.loadSetting("apiKey");
    const cached = this._identityCache;
    if (cached && cached.rawApi === rawApi && cached.rawKey === rawKey) {
      return cached;
    }
    const baseUrl = resolveLrrBaseUrl(rawApi, this.settings.api.default);
    const key = String(rawKey || "").trim();
    if (key.length > 512 || /[\r\n\u0000-\u001f\u007f]/.test(key)) {
      throw "Invalid LANraragi API Key.";
    }
    const authorization = key ? `Bearer ${encodeLrrBearer(key)}` : "";
    const authHeaders = authorization ? { Authorization: authorization } : {};
    const headers = authorization ? { Accept: "application/json", Authorization: authorization } : { Accept: "application/json" };
    const next = {
      rawApi,
      rawKey,
      baseUrl,
      key,
      stamp: lrrFingerprint(`${baseUrl}
${key}`),
      authHeaders,
      headers
    };
    this._identityCache = next;
    return next;
  }
  _apiKey() {
    return this._identity().key;
  }
  _serverStamp() {
    return this._identity().stamp;
  }
  _authHeaders() {
    const headers = this._identity().authHeaders;
    return headers.Authorization ? { Authorization: headers.Authorization } : {};
  }
  get headers() {
    const headers = this._identity().headers;
    return Object.assign({}, headers);
  }
  _get(url) {
    const idn = this._identity();
    const stamp = idn.stamp;
    if (!this._gets || this._gets.stamp !== stamp) {
      this._gets = { stamp, map: /* @__PURE__ */ Object.create(null) };
    }
    const pending = this._gets.map[url];
    if (pending) return pending;
    const request = Network.get(url, Object.assign({}, idn.headers));
    this._gets.map[url] = request;
    const drop = () => {
      if (this._gets && this._gets.stamp === stamp && this._gets.map[url] === request) {
        delete this._gets.map[url];
      }
    };
    Promise.resolve(request).then(drop, drop);
    return request;
  }
  _loadScopedList(name) {
    if (this.loadData(`${name}_server`) !== this._serverStamp()) return [];
    const data = this.loadData(name);
    return Array.isArray(data) ? data : [];
  }
  _saveScopedList(name, stamp, data) {
    this.saveData(name, data);
    this.saveData(`${name}_server`, stamp);
  }
  _categoriesFresh(stamp) {
    if (typeof this.loadData !== "function") return false;
    if (this.loadData("categories_server") !== stamp) return false;
    if (this.loadData("favorites_server") !== stamp) return false;
    const ts = Number(this.loadData("categories_ts"));
    if (!Number.isFinite(ts) || Date.now() - ts >= LRR_CATEGORY_TTL_MS) return false;
    const data = this.loadData("categories");
    return Array.isArray(data) && data.length > 0;
  }
  _toAbsoluteBaseUrl(baseUrl) {
    const raw = String(baseUrl || "").trim();
    if (!raw) return "";
    return resolveLrrBaseUrl(raw, "");
  }
  _mapArchiveComic(item, baseUrl) {
    const base = this._toAbsoluteBaseUrl(baseUrl);
    const cover = isLrrTankId(item && item.arcid) ? "" : buildSelfHostedUrl(base, LRR_ROUTES.archiveThumbnailPath(item.arcid));
    const tagRating = this._extractRatingFromTags(item.tags);
    const stars = this._toStarsFromValue(tagRating != null ? tagRating : null);
    const pageCount = item && item.pagecount != null ? String(item.pagecount).trim() : "";
    const markedNew = item && (item.isnew === true || item.isnew === "true" || item.isnew === "1");
    const subTitle = [pageCount ? pageCount + "p" : "", markedNew ? "new" : ""].filter(Boolean).join(" · ");
    return new Comic({
      id: item.arcid,
      title: item.title || item.filename || item.arcid,
      subTitle,
      cover,
      tags: this._cleanListTags(item.tags),
      description: "",
      stars
    });
  }
  _acceptTankPage(response) {
    if (!isLrrObject(response) || !Array.isArray(response.result) || response.result.length > 1e3 || !Number.isSafeInteger(Number(response.total)) || Number(response.total) < 0 || Number(response.total) > 1e5) {
      return null;
    }
    return response;
  }
  async _fetchTankPage(base, page) {
    try {
      const url = buildSelfHostedUrl(base, "/api/tankoubons", {
        page: String(page)
      });
      const res = await this._get(url);
      if (!res || res.status !== 200) return null;
      return this._acceptTankPage(JSON.parse(res.body));
    } catch (_) {
      return null;
    }
  }
  async _fetchTankPageBatch(base, startPage, count) {
    const jobs = [];
    for (let i = 0; i < count; i++) {
      jobs.push(this._fetchTankPage(base, startPage + i));
    }
    return Promise.all(jobs);
  }
  _absorbTankPage(response, memberTank, covers, names, ambiguous) {
    for (const item of response.result) {
      if (!isLrrObject(item)) continue;
      if (!isLrrTankId(item.id) || !Array.isArray(item.archives)) continue;
      if (item.archives.length > 2e3) continue;
      const members = [];
      const local = /* @__PURE__ */ Object.create(null);
      for (const raw of item.archives) {
        if (typeof raw !== "string" || !isLrrArchiveId(raw)) continue;
        const archive = raw.toLowerCase();
        if (local[archive]) continue;
        local[archive] = true;
        members.push(archive);
      }
      if (!members.length) continue;
      covers[item.id] = members[0];
      if (typeof item.name === "string" && item.name.trim()) {
        names[item.id] = item.name.trim().slice(0, 300);
      }
      for (const archive of members) {
        if (ambiguous[archive]) continue;
        const existing = memberTank[archive];
        if (existing && existing !== item.id) {
          delete memberTank[archive];
          ambiguous[archive] = true;
          continue;
        }
        memberTank[archive] = item.id;
      }
    }
  }
  async _ensureTankIndex() {
    const idn = this._identity();
    const base = idn.baseUrl;
    const auth = idn.key;
    if (this._tankServer === base && this._tankAuth === auth && this._memberTank) {
      return;
    }
    if (this._tankIndexPromise && this._tankIndexBase === base && this._tankIndexAuth === auth) {
      return await this._tankIndexPromise;
    }
    const generation = (this._tankGeneration || 0) + 1;
    this._tankGeneration = generation;
    const load = this._loadTankIndex(base, auth, generation);
    this._tankIndexPromise = load;
    this._tankIndexBase = base;
    this._tankIndexAuth = auth;
    try {
      await load;
    } finally {
      if (this._tankIndexPromise === load) this._tankIndexPromise = null;
    }
  }
  async _loadTankIndex(base, auth, generation) {
    const memberTank = /* @__PURE__ */ Object.create(null);
    const covers = /* @__PURE__ */ Object.create(null);
    const names = /* @__PURE__ */ Object.create(null);
    const ambiguous = /* @__PURE__ */ Object.create(null);
    const first = await this._fetchTankPage(base, 0);
    let seen = 0;
    let total = 0;
    if (first) {
      total = Number(first.total);
      if (first.result.length > 0) {
        this._absorbTankPage(first, memberTank, covers, names, ambiguous);
        seen = first.result.length;
      }
    }
    for (let page = 1; first && page < LRR_TANK_INDEX_PAGES && seen < total; page += LRR_TANK_PAGE_FETCHES) {
      const count = Math.min(LRR_TANK_PAGE_FETCHES, LRR_TANK_INDEX_PAGES - page);
      const batch = await this._fetchTankPageBatch(base, page, count);
      let stop = false;
      for (let i = 0; i < batch.length; i++) {
        const response = batch[i];
        if (!response || response.result.length === 0) {
          stop = true;
          break;
        }
        this._absorbTankPage(response, memberTank, covers, names, ambiguous);
        seen += response.result.length;
        total = Number(response.total);
        if (seen >= total) {
          stop = true;
          break;
        }
      }
      if (stop) break;
    }
    if (first && seen < total) {
      throw LRR_TANK_INDEX_INCOMPLETE;
    }
    if (this._tankGeneration !== generation || this._identity().baseUrl !== base || this._identity().key !== auth) {
      return;
    }
    this._memberTank = memberTank;
    this._tankCover = covers;
    this._tankName = names;
    this._tankServer = base;
    this._tankAuth = auth;
  }
  _tankListComic(tankId, fallbackTitle, extras) {
    const coverArchive = this._tankCover && this._tankCover[tankId];
    const name = this._tankName && this._tankName[tankId];
    const cover = isLrrArchiveId(coverArchive) ? buildSelfHostedUrl(
      this._toAbsoluteBaseUrl(this.baseUrl),
      LRR_ROUTES.archiveThumbnailPath(String(coverArchive).toLowerCase())
    ) : "";
    const extra = extras && typeof extras === "object" ? extras : {};
    return new Comic({
      id: tankId,
      title: name || fallbackTitle || tankId,
      subTitle: extra.subTitle || "",
      cover,
      tags: extra.tags || [],
      description: extra.description || "",
      stars: extra.stars == null ? null : extra.stars
    });
  }
  async _fetchTankCard(tankId) {
    try {
      const url = buildSelfHostedUrlFromSource(this, `/api/tankoubons/${tankId}`);
      const res = await this._get(url);
      if (!res || res.status !== 200) return null;
      const data = JSON.parse(res.body);
      if (!isLrrObject(data)) return null;
      const archives = Array.isArray(data.archives) ? data.archives : [];
      let cover = "";
      for (const raw of archives) {
        if (!isLrrArchiveId(raw)) continue;
        cover = String(raw).toLowerCase();
        break;
      }
      const name = typeof data.name === "string" ? data.name.trim().slice(0, 300) : "";
      return { name, cover };
    } catch (_) {
      return null;
    }
  }
  async _fillListedTanks(ids) {
    const stamp = this._serverStamp();
    if (!this._tankCards || this._tankCards.stamp !== stamp) {
      this._tankCards = { stamp, byId: /* @__PURE__ */ Object.create(null) };
    }
    const missing = [];
    for (const id of ids) {
      if (!this._tankCards.byId[id]) missing.push(id);
    }
    if (!missing.length) return;
    const jobs = [];
    for (let i = 0; i < missing.length; i++) {
      jobs.push(this._fetchTankCard(missing[i]));
    }
    const cards = await Promise.all(jobs);
    if (!this._tankCards || this._tankCards.stamp !== stamp) return;
    for (let i = 0; i < missing.length; i++) {
      if (cards[i]) this._tankCards.byId[missing[i]] = cards[i];
    }
  }
  _tankListComicFromCard(comic, card) {
    const cover = isLrrArchiveId(card && card.cover) ? buildSelfHostedUrl(
      this._toAbsoluteBaseUrl(this.baseUrl),
      LRR_ROUTES.archiveThumbnailPath(card.cover)
    ) : comic.cover || "";
    return new Comic({
      id: comic.id,
      title: card && card.name || comic.title || comic.id,
      subTitle: comic.subTitle || "",
      cover,
      tags: comic.tags || [],
      description: comic.description || "",
      stars: comic.stars == null ? null : comic.stars
    });
  }
  async _decorateListedComics(comics) {
    const list = Array.isArray(comics) ? comics : [];
    const ids = [];
    const seen = /* @__PURE__ */ Object.create(null);
    for (const comic of list) {
      if (!comic || !isLrrTankId(comic.id) || seen[comic.id]) continue;
      seen[comic.id] = true;
      ids.push(comic.id);
    }
    if (!ids.length) return list;
    const idn = this._identity();
    const indexed = this._tankServer === idn.baseUrl && this._tankAuth === idn.key && this._memberTank;
    if (!indexed) {
      try {
        await this._fillListedTanks(ids);
      } catch (_) {
        return list;
      }
    }
    const cards = !indexed && this._tankCards && this._tankCards.stamp === this._serverStamp() ? this._tankCards.byId : null;
    return list.map((comic) => {
      if (!comic || !isLrrTankId(comic.id)) return comic;
      if (indexed) return this._tankListComic(comic.id, comic.title, comic);
      const card = cards && cards[comic.id];
      if (!card) return comic;
      return this._tankListComicFromCard(comic, card);
    });
  }
  async _fetchSearchJson(url) {
    const res = await this._get(url);
    if (!res || res.status !== 200) {
      throw `Invalid status code: ${res ? res.status : 0}`;
    }
    try {
      return JSON.parse(res.body);
    } catch (_) {
      throw "Invalid LANraragi search response.";
    }
  }
  async _loadRandomExplore() {
    const url = buildSelfHostedUrlFromSource(this, `${LRR_ROUTES.searchPath}/random`, {
      count: String(LRR_EXPLORE_RANDOM_COUNT),
      groupby_tanks: "true"
    });
    const data = await this._fetchSearchJson(url);
    const rows = data && Array.isArray(data.data) ? data.data : [];
    const comics = [];
    for (const item of rows) {
      if (!isLrrObject(item) || !item.arcid) {
        continue;
      }
      comics.push(this._mapArchiveComic(item, this.baseUrl));
    }
    return {
      comics: await this._decorateListedComics(comics),
      maxPage: 1
    };
  }
  async _collapseTankItems(items) {
    const list = Array.isArray(items) ? items : [];
    try {
      await this._ensureTankIndex();
    } catch (error) {
      if (error === LRR_TANK_INDEX_INCOMPLETE) throw error;
    }
    const comics = [];
    const shown = {};
    for (const item of list) {
      if (!isLrrObject(item)) continue;
      if (isLrrTankId(item.arcid)) {
        if (shown[item.arcid]) continue;
        shown[item.arcid] = true;
        comics.push(this._tankListComic(item.arcid, item.title || item.filename));
        continue;
      }
      const rawId = String(item.arcid || "");
      if (!isLrrArchiveId(rawId)) {
        comics.push(this._mapArchiveComic(item, this.baseUrl));
        continue;
      }
      const tank = this._memberTank && this._memberTank[rawId.toLowerCase()];
      if (!isLrrTankId(tank)) {
        comics.push(this._mapArchiveComic(item, this.baseUrl));
        continue;
      }
      if (shown[tank]) continue;
      shown[tank] = true;
      comics.push(this._tankListComic(tank, item.title || item.filename));
    }
    return comics;
  }
  _lrrPageSizeKey() {
    return `lrr_page_size_${this._serverStamp()}`;
  }
  _readLrrPageSize() {
    if (typeof this.loadData !== "function") return null;
    const size = Number(this.loadData(this._lrrPageSizeKey()));
    return Number.isInteger(size) && size >= 1 ? size : null;
  }
  _storeLrrPageSize(size) {
    if (typeof this.saveData !== "function") return;
    if (!Number.isInteger(size) || size < 1) return;
    this.saveData(this._lrrPageSizeKey(), size);
  }
  _fullLrrPageSize(start, returned, total) {
    if (!(returned > 0 && typeof total === "number" && start + returned < total)) {
      return null;
    }
    return returned;
  }
  _lrrMaxPage(page, returned, total, size) {
    if (total === 0) return 1;
    if (typeof total === "number" && Number.isInteger(size) && size >= 1) {
      return Math.max(1, Math.ceil(total / size));
    }
    if (typeof total === "number") return 1;
    if (returned > 0) return page + 1;
    return Math.max(1, page > 1 ? page - 1 : 1);
  }
  async _fetchLrrSearch(query, start) {
    var _a;
    const url = buildSelfHostedUrlFromSource(
      this,
      LRR_ROUTES.searchPath,
      Object.assign({}, query, { start: String(start) })
    );
    const data = await this._fetchSearchJson(url);
    if (!isLrrObject(data) || !Array.isArray(data.data)) {
      throw "Invalid LANraragi search response.";
    }
    const total = (_a = data.recordsFiltered) != null ? _a : null;
    if (total !== null && (!Number.isSafeInteger(total) || total < 0)) {
      throw "Invalid LANraragi search total.";
    }
    return { list: data.data, total };
  }
  _listArchiveComics(list) {
    const base = this.baseUrl;
    return this._decorateListedComics(list.map((item) => this._mapArchiveComic(item, base)));
  }
  async _loadArchivePage(page, query, collapse) {
    const parsed = Number(page);
    const requested = Number.isInteger(parsed) && parsed >= 1 ? parsed : 1;
    let size = this._readLrrPageSize();
    if (requested > 1 && !size) {
      const probe = await this._fetchLrrSearch(query, 0);
      const learned2 = this._fullLrrPageSize(0, probe.list.length, probe.total);
      if (!learned2) {
        return { comics: [], maxPage: 1 };
      }
      this._storeLrrPageSize(learned2);
      size = learned2;
      if ((requested - 1) * size >= probe.total) {
        return { comics: [], maxPage: Math.max(1, Math.ceil(probe.total / size)) };
      }
    }
    const start = requested <= 1 ? 0 : (requested - 1) * size;
    let fetched = await this._fetchLrrSearch(query, start);
    const learned = this._fullLrrPageSize(start, fetched.list.length, fetched.total);
    if (learned && learned !== size) {
      this._storeLrrPageSize(learned);
      if (size && requested > 1) {
        const corrected = (requested - 1) * learned;
        if (corrected !== start) {
          fetched = await this._fetchLrrSearch(query, corrected);
          const again = this._fullLrrPageSize(
            corrected,
            fetched.list.length,
            fetched.total
          );
          if (again && again !== learned) this._storeLrrPageSize(again);
        }
      }
      size = learned;
    } else if (learned) {
      this._storeLrrPageSize(learned);
      size = learned;
    }
    const comics = collapse ? await this._collapseTankItems(fetched.list) : await this._listArchiveComics(fetched.list);
    return {
      comics,
      maxPage: this._lrrMaxPage(requested, fetched.list.length, fetched.total, size)
    };
  }
  // Parse various rating string/number formats and convert to 0-5 scale with 0.5 step
  _toStarsFromValue(v) {
    if (v === null || v === void 0) return null;
    const s = String(v).trim();
    if (s.length === 0) return null;
    const toStars = (value) => Number.isFinite(value) ? Math.min(5, Math.max(0, Math.round(value * 2) / 2)) : null;
    if (s.includes("⭐") || s.includes("★")) {
      const count = (s.match(/⭐/g) || s.match(/★/g) || []).length;
      if (count >= 0) return Math.max(0, Math.min(5, count));
    }
    if (s.includes("/")) {
      const parts = s.split("/");
      const num = parseFloat(parts[0]);
      const den = parseFloat(parts[1]) || 10;
      if (!isNaN(num) && !isNaN(den) && den > 0) {
        const scaled = num / den * 5;
        return toStars(scaled);
      }
    }
    if (s.includes("%")) {
      const num = parseFloat(s.replace("%", ""));
      if (!isNaN(num)) {
        const scaled = num / 100 * 5;
        return toStars(scaled);
      }
    }
    const n = parseFloat(s);
    if (isNaN(n)) return null;
    return toStars(n > 5 ? n / 2 : n);
  }
  // Extract rating value from tags (tags can be comma-separated string or array)
  _extractRatingFromTags(tags) {
    return parseSelfHostedRatingValueFromTags(tags, {
      prefix: LRR_TAG_PREFIXES.rating,
      caseSensitive: false,
      starSymbols: ["⭐", "★"]
    });
  }
  // Convert tags input (string comma-separated or array) to array of trimmed strings
  _tagsToArray(tags) {
    return toSelfHostedTagArray(tags);
  }
  // Clean tags for list display: remove rating:, date_added:, URL-like and source: entries
  _cleanListTags(tags) {
    return filterSelfHostedDisplayTags(tags, {
      blockedPrefixes: LRR_TAG_FILTER_PREFIXES,
      caseSensitive: false,
      excludeUrlLike: true
    });
  }
  async init() {
    const configuredUrl = this.loadSetting("translationUrl");
    const defaultUrl = this.settings.translationUrl.default;
    const translationUrl = configuredUrl == null ? defaultUrl : String(configuredUrl).trim();
    let translations = createSharedTranslations();
    if (translationUrl) {
      try {
        translations = await loadSharedTranslations(translationUrl);
      } catch (error) {
        if (translationUrl !== defaultUrl) throw error;
        console.log("Shared translation refresh failed; using bundled translations.");
      }
    }
    this.translation = translations;
    let stamp = "";
    try {
      stamp = this._serverStamp();
      if (this._categoriesFresh(stamp)) return;
      const url = buildSelfHostedUrlFromSource(this, LRR_ROUTES.categoriesPath());
      const res = await this._get(url);
      if (this._serverStamp() !== stamp) return;
      if (res.status !== 200) {
        this._saveScopedList("categories", stamp, []);
        this._saveScopedList("favorites", stamp, []);
        return;
      }
      let data = [];
      try {
        data = JSON.parse(res.body);
      } catch (_) {
        data = [];
      }
      if (!Array.isArray(data)) data = [];
      this._saveScopedList("categories", stamp, data);
      this.saveData("categories_ts", Date.now());
      const favorites = data.filter(
        (c) => c && (c.search === "" || c.search === null || typeof c.search === "undefined")
      );
      this._saveScopedList("favorites", stamp, favorites);
      this.saveData("favorites_ts", Date.now());
    } catch (_) {
      if (stamp && this._serverStamp() === stamp) {
        this._saveScopedList("categories", stamp, []);
        this._saveScopedList("favorites", stamp, []);
      }
    }
  }
  async _archiveFolderIds(id) {
    var _a, _b;
    if (!isLrrArchiveId(id)) throw "Invalid LANraragi archive ID.";
    const url = buildSelfHostedUrlFromSource(this, LRR_ROUTES.archiveCategoriesPath(id));
    const response = await Network.get(url, { ...this.headers, "cache-time": "no" });
    if (response.status !== 200) throw `Invalid status code: ${response.status}`;
    const data = JSON.parse(response.body);
    const categories = Array.isArray(data) ? data : (_a = data == null ? void 0 : data.categories) != null ? _a : data == null ? void 0 : data.data;
    if (!Array.isArray(categories)) throw "Invalid LANraragi archive categories.";
    const ids = /* @__PURE__ */ new Set();
    for (const category of categories) {
      const folderId = (_b = category == null ? void 0 : category.id) != null ? _b : category == null ? void 0 : category._id;
      if (!isLrrCategoryId(folderId)) throw "Invalid LANraragi category ID.";
      if (category.search) continue;
      if (Array.isArray(category.archives) && !category.archives.includes(id)) continue;
      ids.add(folderId);
    }
    return Array.from(ids);
  }
  async _loadTankInfo(id) {
    const tankId = String(id || "");
    if (!isLrrTankId(tankId)) throw "Invalid LANraragi tankoubon ID.";
    const stamp = this._serverStamp();
    if (!this._tankInfo || this._tankInfo.stamp !== stamp) {
      this._tankInfo = {
        stamp,
        byId: /* @__PURE__ */ Object.create(null),
        pending: /* @__PURE__ */ Object.create(null)
      };
    }
    const cached = this._tankInfo.byId[tankId];
    if (cached) return cached;
    const pending = this._tankInfo.pending[tankId];
    if (pending) return pending;
    const job = this._readTankInfo(tankId, stamp);
    this._tankInfo.pending[tankId] = job;
    try {
      return await job;
    } finally {
      if (this._tankInfo && this._tankInfo.stamp === stamp && this._tankInfo.pending[tankId] === job) {
        delete this._tankInfo.pending[tankId];
      }
    }
  }
  async _readTankInfo(tankId, stamp) {
    const url = buildSelfHostedUrlFromSource(this, `/api/tankoubons/${tankId}`);
    const res = await this._get(url);
    if (res.status !== 200) throw `Invalid status code: ${res.status}`;
    const data = JSON.parse(res.body);
    const rawArchives = data && Array.isArray(data.archives) ? data.archives : [];
    const archives = [];
    const seen = {};
    for (const raw of rawArchives) {
      if (!isLrrArchiveId(raw)) continue;
      const archiveId = String(raw).toLowerCase();
      if (Object.prototype.hasOwnProperty.call(seen, archiveId)) continue;
      seen[archiveId] = true;
      archives.push(archiveId);
      if (archives.length >= 2e3) break;
    }
    if (!archives.length) throw "LANraragi tankoubon has no chapters.";
    if (!this._tankChapters) this._tankChapters = /* @__PURE__ */ Object.create(null);
    this._tankChapters[tankId] = archives;
    const titles = {};
    const titled = archives.slice(0, 40);
    await Promise.all(
      titled.map(async (archiveId, index) => {
        titles[archiveId] = "Chapter " + (index + 1);
        try {
          const metaUrl = buildSelfHostedUrlFromSource(
            this,
            LRR_ROUTES.archiveMetadataPath(archiveId)
          );
          const metaRes = await this._get(metaUrl);
          if (metaRes.status !== 200) return;
          const meta = JSON.parse(metaRes.body);
          if (meta && typeof meta.title === "string" && meta.title.trim()) {
            titles[archiveId] = meta.title.trim().slice(0, 300);
          }
        } catch (_) {
        }
      })
    );
    const chapters = {};
    for (let i = 0; i < archives.length; i++) {
      const archiveId = archives[i];
      chapters[archiveId] = titles[archiveId] || "Chapter " + (i + 1);
    }
    const cover = buildSelfHostedUrlFromSource(
      this,
      LRR_ROUTES.archiveThumbnailPath(archives[0])
    );
    const info = {
      title: data && (data.name || data.title) || tankId,
      cover,
      description: data && data.summary || "",
      tags: {},
      stars: 0,
      chapters,
      isFavorite: false,
      folders: []
    };
    if (this._tankInfo && this._tankInfo.stamp === stamp) {
      this._tankInfo.byId[tankId] = info;
    }
    return info;
  }
  _sameTankChapter(comicId, archiveId) {
    const comic = String(comicId || "").toLowerCase();
    const archive = String(archiveId || "").toLowerCase();
    if (!isLrrArchiveId(comic) || !isLrrArchiveId(archive) || comic === archive) return false;
    const parent = this._memberTank && this._memberTank[comic];
    if (!isLrrTankId(parent)) return false;
    const chapters = this._tankChapters && this._tankChapters[parent];
    return !!(chapters && chapters.indexOf(archive) >= 0);
  }
  _imageBelongs(comicId, epId, archiveId) {
    const archive = String(archiveId || "").toLowerCase();
    const episode = String(epId || "");
    const comic = String(comicId || "");
    if (isLrrArchiveId(episode) && episode.toLowerCase() !== archive) return false;
    if (isLrrArchiveId(comic)) {
      return comic.toLowerCase() === archive || this._sameTankChapter(comic, archive);
    }
    if (!isLrrTankId(comic)) return false;
    const chapters = this._tankChapters && this._tankChapters[comic];
    if (chapters) return chapters.indexOf(archive) >= 0;
    const mapped = this._memberTank && this._memberTank[archive];
    if (mapped) return mapped === comic;
    const cover = this._tankCover && this._tankCover[comic];
    if (cover) return cover === archive;
    return isLrrArchiveId(episode) && episode.toLowerCase() === archive;
  }
}
const __veneraJson_e7a1950b77e82a71 = /* @__PURE__ */ JSON.parse('{"zh_CN":{"language":"语言","artist":"画师","male":"男性","female":"女性","mixed":"混合","other":"其它","parody":"原作","character":"角色","group":"团队","cosplayer":"Coser","reclass":"重新分类","uploader":"上传者","Languages":"语言","Artists":"画师","Characters":"角色","Groups":"团队","Tags":"标签","Parodies":"原作","Categories":"分类","Category":"分类","series":"系列","Series":"系列","Pages":"页数","Extension":"文件类型"},"en_US":{"language":"Language","artist":"Artist","male":"Male","female":"Female","mixed":"Mixed","other":"Other","parody":"Parody","character":"Character","group":"Group","cosplayer":"Cosplayer","reclass":"Reclass","uploader":"Uploader","Languages":"Languages","Artists":"Artists","Characters":"Characters","Groups":"Groups","Tags":"Tags","Parodies":"Parodies","Categories":"Categories","Category":"Category","series":"Series","Series":"Series","Pages":"Pages","Extension":"Extension"},"zh_TW":{"language":"語言","artist":"畫師","male":"男性","female":"女性","mixed":"混合","other":"其他","parody":"原作","character":"角色","group":"團隊","cosplayer":"Coser","reclass":"重新分類","uploader":"上傳者","Languages":"語言","Artists":"畫師","Characters":"角色","Groups":"團隊","Tags":"標籤","Parodies":"原作","Categories":"分類","Category":"分類","series":"系列","Series":"系列","Pages":"頁數","Extension":"檔案類型"},"zh_HK":{"language":"語言","artist":"畫師","male":"男性","female":"女性","mixed":"混合","other":"其他","parody":"原作","character":"角色","group":"團隊","cosplayer":"Coser","reclass":"重新分類","uploader":"上傳者","Languages":"語言","Artists":"畫師","Characters":"角色","Groups":"團隊","Tags":"標籤","Parodies":"原作","Categories":"分類","Category":"分類","series":"系列","Series":"系列","Pages":"頁數","Extension":"檔案類型"},"zh_Hans":{"language":"语言","artist":"画师","male":"男性","female":"女性","mixed":"混合","other":"其它","parody":"原作","character":"角色","group":"团队","cosplayer":"Coser","reclass":"重新分类","uploader":"上传者","Languages":"语言","Artists":"画师","Characters":"角色","Groups":"团队","Tags":"标签","Parodies":"原作","Categories":"分类","Category":"分类","series":"系列","Series":"系列","Pages":"页数","Extension":"文件类型"},"en":{"language":"Language","artist":"Artist","male":"Male","female":"Female","mixed":"Mixed","other":"Other","parody":"Parody","character":"Character","group":"Group","cosplayer":"Cosplayer","reclass":"Reclass","uploader":"Uploader","Languages":"Languages","Artists":"Artists","Characters":"Characters","Groups":"Groups","Tags":"Tags","Parodies":"Parodies","Categories":"Categories","Category":"Category","series":"Series","Series":"Series","Pages":"Pages","Extension":"Extension"}}');
function createSharedTranslations(catalog, overrides) {
  const result = /* @__PURE__ */ Object.create(null);
  for (const source of [sharedTagTranslations, catalog, overrides]) {
    if (source === void 0) continue;
    if (!source || typeof source !== "object" || Array.isArray(source)) {
      throw new Error("Translation catalog must be a locale-keyed object.");
    }
    for (const locale of Object.keys(source)) {
      if (!/^[a-z]{2,3}(?:_[A-Za-z]{2,8})?$/.test(locale)) {
        throw new Error("Invalid translation locale: " + locale);
      }
      const table = source[locale];
      if (!table || typeof table !== "object" || Array.isArray(table)) {
        throw new Error("Translation locale must contain a key-to-text object.");
      }
      if (!result[locale]) result[locale] = /* @__PURE__ */ Object.create(null);
      for (const key of Object.keys(table)) {
        if (typeof table[key] !== "string") {
          throw new Error("Translation values must be strings.");
        }
        result[locale][key] = table[key];
      }
    }
  }
  return result;
}
async function loadSharedTranslations(url, overrides) {
  if (typeof url !== "string" || !/^https:\/\/[^/?#\s@\\]+(?:[/?][^\s#\\]*)?$/i.test(url) || /[\u0000-\u001f\u007f]/.test(url)) {
    throw new Error("Translation URL must be an HTTPS JSON URL.");
  }
  const response = await Network.get(url, { Accept: "application/json" });
  if (!response || response.status !== 200) {
    throw new Error("Could not download translation JSON.");
  }
  if (typeof response.body !== "string" || response.body.length > 2 * 1024 * 1024) {
    throw new Error("Translation JSON exceeds the size limit.");
  }
  return createSharedTranslations(JSON.parse(response.body), overrides);
}
const sharedTagTranslations = __veneraJson_e7a1950b77e82a71;
function normalizeSelfHostedPathRoot(path, fallback) {
  const source = String(path || fallback || "").trim();
  if (!source) {
    return "";
  }
  return `/${source.replace(/^\/+/, "").replace(/\/+$/, "")}`;
}
function normalizeSelfHostedPathSegment(segment) {
  return String(segment == null ? "" : segment).replace(/^\/+|\/+$/g, "");
}
function joinSelfHostedPath(rootPath, segments) {
  const root = normalizeSelfHostedPathRoot(rootPath, "/");
  const list = Array.isArray(segments) ? segments : [];
  let next = root;
  for (const part of list) {
    const cleaned = normalizeSelfHostedPathSegment(part);
    if (!cleaned) {
      continue;
    }
    next = `${next}/${cleaned}`;
  }
  return next;
}
function createSelfHostedRouteHelpers(options) {
  const opts = options && typeof options === "object" && !Array.isArray(options) ? options : {};
  const apiRoot = normalizeSelfHostedPathRoot(opts.apiRoot, "/api");
  const archivesRoot = normalizeSelfHostedPathRoot(
    opts.archivesRoot,
    `${apiRoot}/archives`
  );
  const categoriesRoot = normalizeSelfHostedPathRoot(
    opts.categoriesRoot,
    `${apiRoot}/categories`
  );
  const searchPath = normalizeSelfHostedPathRoot(
    opts.searchPath,
    `${apiRoot}/search`
  );
  return {
    apiRoot,
    archivesRoot,
    categoriesRoot,
    searchPath,
    categoriesPath() {
      return categoriesRoot;
    },
    categoryArchivePath(categoryId, archiveId) {
      return joinSelfHostedPath(categoriesRoot, [categoryId, archiveId]);
    },
    archivePath(archiveId) {
      return joinSelfHostedPath(archivesRoot, [archiveId]);
    },
    archiveMetadataPath(archiveId) {
      return joinSelfHostedPath(archivesRoot, [archiveId, "metadata"]);
    },
    archiveThumbnailPath(archiveId) {
      return joinSelfHostedPath(archivesRoot, [archiveId, "thumbnail"]);
    },
    archiveCategoriesPath(archiveId) {
      return joinSelfHostedPath(archivesRoot, [archiveId, "categories"]);
    },
    archiveFilesPath(archiveId) {
      return joinSelfHostedPath(archivesRoot, [archiveId, "files"]);
    }
  };
}
function normalizeSelfHostedBaseUrl(url) {
  const raw = String(url || "").trim();
  if (!raw) {
    return "";
  }
  return raw.replace(/\/+$/, "");
}
function buildSelfHostedQuery(query) {
  if (!query) {
    return "";
  }
  const parts = [];
  for (const key of Object.keys(query)) {
    const value = query[key];
    if (value === void 0 || value === null) {
      continue;
    }
    if (Array.isArray(value)) {
      for (const item of value) {
        if (item === void 0 || item === null) {
          continue;
        }
        parts.push(
          `${encodeURIComponent(key)}=${encodeURIComponent(String(item))}`
        );
      }
    } else {
      parts.push(
        `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`
      );
    }
  }
  return parts.join("&");
}
function buildSelfHostedUrl(baseUrl, path, query) {
  let url = path;
  if (!/^https?:\/\//i.test(path)) {
    const safeBase = normalizeSelfHostedBaseUrl(baseUrl || "");
    url = `${safeBase}${String(path).startsWith("/") ? "" : "/"}${path}`;
  }
  const qs = buildSelfHostedQuery(query);
  return qs ? `${url}?${qs}` : url;
}
function buildSelfHostedUrlFromSource(source, path, query) {
  if (!source || typeof source !== "object") {
    throw new Error("buildSelfHostedUrlFromSource requires plugin source");
  }
  return buildSelfHostedUrl(source.baseUrl, path, query);
}
function toSelfHostedTagArray(tags, options) {
  const opts = options && typeof options === "object" && !Array.isArray(options) ? options : {};
  const delimiter = typeof opts.delimiter === "string" ? opts.delimiter : ",";
  const normalize = typeof opts.normalizeTag === "function" ? opts.normalizeTag : (value) => String(value).trim();
  if (!tags) {
    return [];
  }
  if (Array.isArray(tags)) {
    return tags.map((tag) => normalize(tag)).filter(Boolean);
  }
  return String(tags).split(delimiter).map((tag) => normalize(tag)).filter(Boolean);
}
function startsWithSelfHostedTagPrefix(tag, prefix, caseSensitive) {
  const sourceTag = String(tag || "");
  const sourcePrefix = String(prefix || "");
  if (!sourcePrefix) {
    return false;
  }
  if (caseSensitive === false) {
    return sourceTag.toLowerCase().startsWith(sourcePrefix.toLowerCase());
  }
  return sourceTag.startsWith(sourcePrefix);
}
function extractSelfHostedTagValue(tags, prefix, options) {
  const opts = options && typeof options === "object" && !Array.isArray(options) ? options : {};
  const caseSensitive = opts.caseSensitive !== false;
  const transform = typeof opts.transform === "function" ? opts.transform : (value) => value;
  const list = toSelfHostedTagArray(tags, opts);
  const prefixText = String(prefix || "");
  for (const tag of list) {
    if (!startsWithSelfHostedTagPrefix(tag, prefixText, caseSensitive)) {
      continue;
    }
    const raw = String(tag).slice(prefixText.length).trim();
    return transform(raw, tag);
  }
  return null;
}
function removeSelfHostedTagsByPrefix(tags, prefixes, options) {
  const opts = options && typeof options === "object" && !Array.isArray(options) ? options : {};
  const caseSensitive = opts.caseSensitive !== false;
  const list = toSelfHostedTagArray(tags, opts);
  const prefixList = Array.isArray(prefixes) ? prefixes.map((value) => String(value)) : [String(prefixes || "")];
  return list.filter(
    (tag) => !prefixList.some(
      (prefix) => startsWithSelfHostedTagPrefix(tag, prefix, caseSensitive)
    )
  );
}
function filterSelfHostedDisplayTags(tags, options) {
  const opts = options && typeof options === "object" && !Array.isArray(options) ? options : {};
  const blockedPrefixes = Array.isArray(opts.blockedPrefixes) ? opts.blockedPrefixes : [];
  const caseSensitive = opts.caseSensitive === true;
  const excludeUrlLike = opts.excludeUrlLike !== false;
  const extraFilter = typeof opts.extraFilter === "function" ? opts.extraFilter : null;
  const list = toSelfHostedTagArray(tags, opts);
  const result = [];
  for (const tag of list) {
    if (blockedPrefixes.some(
      (prefix) => startsWithSelfHostedTagPrefix(tag, prefix, caseSensitive)
    )) {
      continue;
    }
    if (excludeUrlLike && String(tag).includes("://")) {
      continue;
    }
    if (extraFilter && !extraFilter(tag)) {
      continue;
    }
    result.push(tag);
  }
  return result;
}
function parseSelfHostedRatingValueFromTags(tags, options) {
  const opts = options && typeof options === "object" && !Array.isArray(options) ? options : {};
  const prefix = String(opts.prefix || "rating:");
  const starSymbols = Array.isArray(opts.starSymbols) ? opts.starSymbols : ["⭐", "★"];
  const caseSensitive = opts.caseSensitive === true;
  const raw = extractSelfHostedTagValue(tags, prefix, {
    caseSensitive
  });
  if (!raw) {
    return null;
  }
  if (starSymbols.some((symbol) => String(raw).includes(symbol))) {
    let count = 0;
    for (const symbol of starSymbols) {
      const escaped = String(symbol).replace(
        /[-/\\^$*+?.()|[\]{}]/g,
        "\\$&"
      );
      const matches = String(raw).match(new RegExp(escaped, "g"));
      if (matches && matches.length > 0) {
        count = matches.length;
        break;
      }
    }
    return String(count);
  }
  return String(raw).trim();
}
function extractSelfHostedUrlEntriesFromTagMap(tagsMap, options) {
  const opts = options && typeof options === "object" && !Array.isArray(options) ? options : {};
  const sourceNamespace = String(opts.sourceNamespace || "source").toLowerCase();
  const sourceScheme = String(opts.sourceScheme || "https").replace(/:$/, "");
  const skipKeys = new Set(
    Array.isArray(opts.skipKeys) ? opts.skipKeys.map((key) => String(key)) : []
  );
  const result = [];
  if (!tagsMap || typeof tagsMap !== "object") {
    return result;
  }
  for (const key of Object.keys(tagsMap)) {
    if (skipKeys.has(key)) {
      continue;
    }
    const values = tagsMap[key];
    if (!Array.isArray(values)) {
      continue;
    }
    const keep = [];
    for (const value of values) {
      if (typeof value !== "string") {
        keep.push(value);
        continue;
      }
      if (value.includes("://")) {
        result.push(value);
        continue;
      }
      if (String(key).toLowerCase() === sourceNamespace) {
        let normalized = value;
        if (normalized.startsWith("//")) {
          normalized = `${sourceScheme}:${normalized}`;
        } else if (!/^https?:\/\//i.test(normalized)) {
          normalized = `${sourceScheme}://${normalized}`;
        }
        result.push(normalized);
        continue;
      }
      keep.push(value);
    }
    tagsMap[key] = keep;
  }
  return result;
}
function buildSelfHostedEmojiRatingTag(rating, options) {
  const opts = options && typeof options === "object" && !Array.isArray(options) ? options : {};
  const prefix = String(opts.prefix || "rating:");
  const symbol = String(opts.symbol || "⭐");
  const stars = Number(rating) / 2;
  return `${prefix}${symbol.repeat(stars)}`;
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
const LRR_ROUTES = createSelfHostedRouteHelpers();
const LRR_TAG_PREFIXES = {
  rating: "rating:",
  dateAdded: "date_added:",
  source: "source:"
};
const LRR_TAG_FILTER_PREFIXES = [
  LRR_TAG_PREFIXES.rating,
  LRR_TAG_PREFIXES.dateAdded,
  LRR_TAG_PREFIXES.source
];
const LRR_SORT_KEYS = ["title", "date_added", "lastread"];
const LRR_ORDERS = ["asc", "desc"];
const LRR_BOOLS = ["true", "false"];
const LRR_TANK_INDEX_PAGES = 100;
const LRR_TANK_INDEX_INCOMPLETE = "LANraragi tank index is incomplete.";
const LRR_TANK_PAGE_FETCHES = 16;
const LRR_EXPLORE_RANDOM_COUNT = 20;
const LRR_MAX_ARCHIVE_PAGES = 1e4;
const LRR_CATEGORY_TTL_MS = 6e4;
function unwrapLrrOption(value, fallback) {
  let v = value;
  if (typeof v === "string") {
    const trimmed = v.trim();
    if (trimmed.length >= 2 && trimmed.startsWith('"') && trimmed.endsWith('"')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (typeof parsed === "string" || typeof parsed === "boolean" || typeof parsed === "number") {
          v = parsed;
        }
      } catch (_) {
        v = trimmed.slice(1, -1);
      }
    }
    if (typeof v === "string") {
      const idx = v.indexOf("-");
      if (idx > 0) v = v.slice(0, idx);
    }
  }
  if (v === true) return "true";
  if (v === false) return "false";
  if (v === void 0 || v === null || v === "") return fallback;
  return String(v);
}
function lrrChoice(value, fallback, allowed) {
  const token = unwrapLrrOption(value, fallback);
  return allowed.indexOf(token) >= 0 ? token : fallback;
}
function lrrSearchQuery(keyword, options) {
  const raw = (index) => options && options[index];
  return {
    filter: String(keyword || "").trim(),
    sortby: lrrChoice(raw(0), "title", LRR_SORT_KEYS),
    order: lrrChoice(raw(1), "asc", LRR_ORDERS),
    newonly: lrrChoice(raw(2), "false", LRR_BOOLS),
    untaggedonly: lrrChoice(raw(3), "false", LRR_BOOLS),
    groupby_tanks: lrrChoice(raw(4), "true", LRR_BOOLS)
  };
}
function lrrWriteResult(response) {
  if (response.status === 204) return "ok";
  if (response.status !== 200) throw `Invalid status code: ${response.status}`;
  let result;
  try {
    result = JSON.parse(response.body);
  } catch (_) {
    throw "Invalid LANraragi operation response.";
  }
  if (!result || result.success !== 1 && result.success !== true) {
    throw "LANraragi operation failed.";
  }
  return "ok";
}
function isLrrTankId(value) {
  return /^TANK_[0-9]{10}$/.test(String(value || ""));
}
function isLrrArchiveId(value) {
  return /^[a-f0-9]{40}$/i.test(String(value || ""));
}
function isLrrCategoryId(value) {
  return typeof value === "string" && /^SET_[0-9]{10}$/.test(value);
}
function lrrPageCount(value) {
  if (value == null || value === "") return null;
  const count = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : value;
  if (!Number.isInteger(count) || count < 0 || count > LRR_MAX_ARCHIVE_PAGES) {
    throw "Invalid LANraragi page count.";
  }
  return count;
}
function isLrrObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function lrrPagePath(value) {
  if (typeof value !== "string" || value.length === 0 || value.length > 4096 || /[\u0000-\u001f\u007f\\?]/.test(value) || value.charAt(0) === "/" || value.split("/").some((part) => !part || part === "." || part === "..") || /%(?:2e|2f|5c|00)/i.test(value)) {
    throw "Unsafe LANraragi image filename.";
  }
  return value;
}
function lrrPageKey(archiveId, rawValue, baseUrl) {
  const id = String(archiveId || "").toLowerCase();
  if (!isLrrArchiveId(id)) throw "Invalid LANraragi archive ID.";
  if (typeof rawValue !== "string" || rawValue.length > 8192) {
    throw "Invalid LANraragi page URL.";
  }
  let raw = rawValue;
  if (/^https?:\/\//i.test(raw)) {
    const base = String(baseUrl || "").replace(/\/+$/, "");
    if (!raw.startsWith(base + "/")) throw "Unexpected LANraragi page origin.";
    raw = raw.slice(base.length + 1);
  }
  raw = raw.replace(/^\.\//, "").replace(/^\//, "");
  const match = /^api\/archives\/([a-f0-9]{40})\/page[?&]path=([^&#]+)$/i.exec(raw);
  if (!match || match[1].toLowerCase() !== id) {
    throw "Unexpected LANraragi page URL format.";
  }
  let filename;
  try {
    filename = decodeURIComponent(match[2].replace(/\+/g, " "));
  } catch (_) {
    throw "Invalid LANraragi image filename encoding.";
  }
  return "lrr-page:" + id + ":" + encodeURIComponent(lrrPagePath(filename));
}
function lrrResolvePageKey(key, baseUrl) {
  const match = /^lrr-page:([a-f0-9]{40}):(.+)$/i.exec(String(key || ""));
  if (!match) throw "Invalid LANraragi image key.";
  const id = match[1].toLowerCase();
  let filename;
  try {
    filename = decodeURIComponent(match[2]);
  } catch (_) {
    throw "Invalid LANraragi image key encoding.";
  }
  const base = String(baseUrl || "").replace(/\/+$/, "");
  return base + "/api/archives/" + id + "/page?path=" + encodeURIComponent(lrrPagePath(filename));
}
function lrrFingerprint(value) {
  let hash = 2166136261;
  const text = String(value || "");
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16);
}
function encodeLrrBearer(value) {
  const escaped = encodeURIComponent(String(value));
  const bytes = [];
  for (let i = 0; i < escaped.length; i++) {
    if (escaped.charAt(i) === "%") {
      bytes.push(parseInt(escaped.slice(i + 1, i + 3), 16));
      i += 2;
    } else {
      bytes.push(escaped.charCodeAt(i));
    }
  }
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2] : 0;
    out += chars.charAt(a >> 2);
    out += chars.charAt((a & 3) << 4 | b >> 4);
    out += i + 1 < bytes.length ? chars.charAt((b & 15) << 2 | c >> 6) : "=";
    out += i + 2 < bytes.length ? chars.charAt(c & 63) : "=";
  }
  return out;
}
function resolveLrrBaseUrl(rawValue, fallbackValue) {
  let value = String(rawValue || "").trim();
  if (!value) value = String(fallbackValue || "").trim();
  if (!value || value.length > 2048 || /[\s\\\u0000-\u001f\u007f]/.test(value)) {
    throw "Set a valid LANraragi API URL.";
  }
  if (!/^https?:\/\//i.test(value)) {
    value = `http://${value.replace(/^\/+/, "")}`;
  }
  value = value.replace(/\/+$/, "");
  const match = /^(https?):\/\/([^/?#]+)(\/[^?#]*)?$/i.exec(value);
  if (!match || /[@%]/.test(match[2]) || !/^(?:[A-Za-z0-9._-]+(?::[0-9]{1,5})?|\[[0-9a-fA-F:.]+\](?::[0-9]{1,5})?)$/.test(
    match[2]
  )) {
    throw "Set a valid LANraragi API URL.";
  }
  const port = /:([0-9]{1,5})$/.exec(match[2]);
  if (port && (Number(port[1]) < 1 || Number(port[1]) > 65535)) {
    throw "Invalid LANraragi server port.";
  }
  const path = match[3] || "";
  if (path && (path.indexOf("//") >= 0 || /%2f|%5c|%2e|%00/i.test(path) || path.split("/").some((part) => part === "." || part === ".."))) {
    throw "Unsafe LANraragi base path.";
  }
  return value;
}
