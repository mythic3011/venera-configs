class Komga extends ComicSource {
  constructor() {
    super(...arguments);
    __publicField(this, "name", "Komga");
    __publicField(this, "key", "komga");
    __publicField(this, "version", "1.0.0");
    __publicField(this, "minAppVersion", "1.4.0");
    __publicField(this, "url", resolvePluginUpdateUrl("komga.js"));
    __publicField(this, "settings", {
      base_url: {
        title: "服务器地址",
        type: "input",
        default: "https://demo.komga.org",
        validator: "^(https?:\\/\\/).+$"
      }
      // default_username: {
      // 	title: "默认账号",
      // 	type: "input",
      // 	default: "demo@komga.org"
      // },
      // default_password: {
      // 	title: "默认密码",
      // 	type: "input",
      // 	default: "komga-demo"
      // }
    });
    __publicField(this, "account", {
      login: async (account, pwd) => {
        if (!account || !pwd) {
          throw "账号或密码不能为空";
        }
        const basic = Convert.encodeBase64(
          Convert.encodeUtf8(`${account}:${pwd}`)
        );
        const token = typeof basic === "string" ? basic : Convert.decodeUtf8(basic);
        const res = await Network.get(this.buildUrl(KOMGA_ROUTES.currentUserPath()), {
          ...withBasic({ Accept: "application/json" }, token)
        });
        if (res.status === 401) {
          throw "账号或密码错误";
        }
        if (res.status !== 200) {
          throw `登录失败: ${res.status}`;
        }
        this.saveData("komga_auth", token);
        this.saveData("komga_account_email", account);
        await this.refreshReferenceData(true);
        return account;
      },
      logout: () => {
        this.deleteData("komga_auth");
        this.deleteData("komga_account_email");
        this.deleteData("komga_libraries");
        this.deleteData("komga_tags");
        this.deleteData("komga_genres");
        this.deleteData("komga_languages");
        this.deleteData("komga_collections");
        this.deleteData("komga_meta_ts");
      },
      registerWebsite: null
    });
    __publicField(this, "explore", [
      {
        title: "Komga",
        type: "singlePageWithMultiPart",
        load: async () => {
          await this.refreshReferenceData(false);
          const feeds = {};
          const libraries = this.loadData("komga_libraries");
          const selectedLibraries = Array.isArray(libraries) ? libraries.slice(0, 4) : [];
          const [latest, updated, libraryLists] = await Promise.all([
            this.fetchSeriesList(KOMGA_ROUTES.latestSeriesPath(), {
              size: 12,
              page: 0
            }),
            this.fetchSeriesList(KOMGA_ROUTES.updatedSeriesPath(), {
              size: 12,
              page: 0
            }),
            Promise.all(
              selectedLibraries.map(
                (library) => this.fetchSeriesList(KOMGA_ROUTES.seriesPath(), {
                  page: 0,
                  size: 12,
                  sort: ["metadata.lastModified,desc"],
                  library_id: [library.id]
                })
              )
            )
          ]);
          if (latest.comics.length) feeds["最新上架"] = latest.comics;
          if (updated.comics.length) feeds["最近更新"] = updated.comics;
          selectedLibraries.forEach((library, idx) => {
            const list = libraryLists[idx];
            if (list && list.comics.length) {
              feeds[`书库 ${library.name}`] = list.comics;
            }
          });
          if (!Object.keys(feeds).length) {
            throw "未找到可展示的数据，请确认已登录且服务器可用";
          }
          return feeds;
        }
      }
    ]);
    __publicField(this, "category", {
      title: "Komga",
      parts: [
        createStaticCategoryPart("常用", "all", "all", null),
        createStoredCategoryPart({
          partName: "书库",
          storageKey: "komga_libraries",
          getSource: () => this,
          getLabel: (library) => library == null ? void 0 : library.name,
          getCategory: () => "library",
          getParam: (library) => library == null ? void 0 : library.id
        }),
        createStoredCategoryPart({
          partName: "合集",
          storageKey: "komga_collections",
          getSource: () => this,
          getLabel: (collection) => collection == null ? void 0 : collection.name,
          getCategory: () => "collection",
          getParam: (collection) => collection == null ? void 0 : collection.id
        }),
        createStoredCategoryPart({
          partName: "标签",
          storageKey: "komga_tags",
          getSource: () => this,
          getLabel: (tag) => tag,
          getCategory: () => "tag",
          getParam: (tag) => tag
        }),
        createStoredCategoryPart({
          partName: "语言",
          storageKey: "komga_languages",
          getSource: () => this,
          getLabel: (lang) => lang,
          getCategory: () => "language",
          getParam: (lang) => lang
        }),
        createStoredCategoryPart({
          partName: "题材",
          storageKey: "komga_genres",
          getSource: () => this,
          getLabel: (genre) => genre,
          getCategory: () => "genre",
          getParam: (genre) => genre
        })
      ],
      enableRankingPage: false
    });
    __publicField(this, "categoryComics", {
      load: async (category, param, options, page) => {
        await this.refreshReferenceData(false);
        const pageIndex = Math.max(0, (page || 1) - 1);
        const defaultSort = category === "all" ? "created,desc" : "metadata.lastModified,desc";
        const sortValue = this.extractOption(options, 0, defaultSort);
        const query = {
          page: pageIndex,
          size: 30,
          sort: [sortValue]
        };
        if (category === "all") {
          const list2 = await this.fetchSeriesList(KOMGA_ROUTES.seriesPath(), query);
          return {
            comics: list2.comics,
            maxPage: Math.max(1, list2.totalPages)
          };
        }
        if (category === "library" && param) {
          query.library_id = [param];
          const list2 = await this.fetchSeriesList(KOMGA_ROUTES.seriesPath(), query);
          return {
            comics: list2.comics,
            maxPage: Math.max(1, list2.totalPages)
          };
        }
        if (category === "collection" && param) {
          const list2 = await this.fetchSeriesList(
            KOMGA_ROUTES.collectionSeriesPath(param),
            query
          );
          return {
            comics: list2.comics,
            maxPage: Math.max(1, list2.totalPages)
          };
        }
        if (category === "tag" && param) {
          query.tag = [param];
          const list2 = await this.fetchSeriesList(KOMGA_ROUTES.seriesPath(), query);
          return {
            comics: list2.comics,
            maxPage: Math.max(1, list2.totalPages)
          };
        }
        if (category === "language" && param) {
          query.language = [param];
          const list2 = await this.fetchSeriesList(KOMGA_ROUTES.seriesPath(), query);
          return {
            comics: list2.comics,
            maxPage: Math.max(1, list2.totalPages)
          };
        }
        query.genre = [param];
        const list = await this.fetchSeriesList(KOMGA_ROUTES.seriesPath(), query);
        return {
          comics: list.comics,
          maxPage: Math.max(1, list.totalPages)
        };
      },
      optionList: [
        {
          options: [
            "*created,desc-添加时间(新→旧)",
            "created,asc-添加时间(旧→新)",
            "metadata.lastModified,desc-更新时间(新→旧)",
            "metadata.lastModified,asc-更新时间(旧→新)",
            "metadata.titleSort,asc-标题(A-Z)",
            "metadata.titleSort,desc-标题(Z-A)"
          ],
          notShowWhen: null,
          showWhen: null
        }
      ]
    });
    __publicField(this, "search", {
      load: async (keyword, options, page) => {
        const pageIndex = Math.max(0, (page || 1) - 1);
        const sortValue = this.extractOption(
          options,
          0,
          "metadata.lastModified,desc"
        );
        const query = {
          page: pageIndex,
          size: 30,
          sort: [sortValue]
        };
        let term = (keyword || "").trim();
        const colonIdx = term.indexOf(":");
        if (colonIdx > 0) {
          const prefix = term.slice(0, colonIdx).toLowerCase();
          const value = term.slice(colonIdx + 1).trim();
          if (value) {
            if (prefix === "tag") query.tag = [value];
            else if (prefix === "author") query.author = [`${value},`];
            else if (prefix === "language") query.language = [value];
            else if (prefix === "genre") query.genre = [value];
            else if (prefix === "publisher") query.publisher = [value];
            else query.search = value;
          }
          term = "";
        }
        if (term) query.search = term;
        const list = await this.fetchSeriesList(KOMGA_ROUTES.seriesPath(), query);
        return {
          comics: list.comics,
          maxPage: Math.max(1, list.totalPages)
        };
      },
      optionList: [
        {
          type: "select",
          options: [
            "*metadata.lastModified,desc-更新时间(新→旧)",
            "metadata.lastModified,asc-更新时间(旧→新)",
            "metadata.titleSort,asc-标题(A-Z)",
            "metadata.titleSort,desc-标题(Z-A)"
          ],
          label: "排序",
          default: null
        }
      ]
    });
    __publicField(this, "comic", {
      loadInfo: async (id) => {
        var _a, _b, _c;
        const bookId = this.extractBookId(id);
        if (bookId) {
          return await this.loadBookDetails(bookId);
        }
        const [series, booksPage] = await Promise.all([
          this.getJson(KOMGA_ROUTES.seriesDetailsPath(id)),
          this.getJson(KOMGA_ROUTES.seriesBooksPath(id), {
            unpaged: true,
            sort: ["metadata.numberSort,asc"]
          })
        ]);
        const books = Array.isArray(booksPage == null ? void 0 : booksPage.content) ? booksPage.content : [];
        const readable = books.filter((book) => this.isSupportedBook(book));
        readable.sort((a, b) => this.compareBooks(a, b));
        const chapters = /* @__PURE__ */ new Map();
        readable.forEach((book, index) => {
          chapters.set(book.id, this.formatBookTitle(book, index));
        });
        const metadata = (series == null ? void 0 : series.metadata) || {};
        const summary = ((_a = series == null ? void 0 : series.booksMetadata) == null ? void 0 : _a.summary) || metadata.summary || "";
        const authors = this.collectAuthors((_b = series == null ? void 0 : series.booksMetadata) == null ? void 0 : _b.authors);
        const genres = Array.isArray(metadata.genres) ? metadata.genres : [];
        const tags = Array.isArray((_c = series == null ? void 0 : series.booksMetadata) == null ? void 0 : _c.tags) ? series.booksMetadata.tags : [];
        const description = summary || "暂无简介";
        const tagSections = {};
        if (authors.length) tagSections["作者"] = authors;
        if (genres.length) tagSections["类型"] = this.uniqueArray(genres);
        if (tags.length) tagSections["标签"] = this.uniqueArray(tags);
        if (!readable.length && books.length) {
          tagSections["提示"] = ["该系列包含的项目暂不支持阅读"];
        }
        const info = new ComicDetails({
          title: metadata.title || (series == null ? void 0 : series.name) || id,
          subTitle: authors.slice(0, 3).join(", "),
          cover: this.buildUrl(KOMGA_ROUTES.seriesThumbnailPath(id)),
          description,
          tags: tagSections,
          chapters,
          updateTime: this.formatDate(series == null ? void 0 : series.lastModified),
          uploadTime: this.formatDate(series == null ? void 0 : series.created),
          url: (series == null ? void 0 : series.url) || this.buildUrl(KOMGA_ROUTES.seriesWebPath(id))
        });
        return info;
      },
      loadEp: async (comicId, epId) => {
        let bookId = epId || comicId;
        if (typeof bookId === "string" && bookId.startsWith("book:")) {
          bookId = bookId.slice(5);
        }
        if (typeof comicId === "string" && comicId.startsWith("book:") && !epId) {
          bookId = comicId.slice(5);
        }
        const pages = await this.getJson(KOMGA_ROUTES.bookPagesPath(bookId));
        const list = Array.isArray(pages) ? pages : [];
        list.sort((a, b) => {
          var _a, _b;
          return ((_a = a == null ? void 0 : a.number) != null ? _a : 0) - ((_b = b == null ? void 0 : b.number) != null ? _b : 0);
        });
        const zeroBased = list.some((page) => {
          var _a;
          return ((_a = page == null ? void 0 : page.number) != null ? _a : 1) === 0;
        });
        const images = list.filter((page) => this.isPageRenderable(page)).map((page) => {
          var _a;
          const number = (_a = page == null ? void 0 : page.number) != null ? _a : 0;
          return this.buildUrl(
            KOMGA_ROUTES.bookPageImagePath(bookId, number),
            zeroBased ? { zero_based: true } : null
          );
        });
        return { images };
      },
      onImageLoad: (url) => {
        return {
          headers: this.imageHeaders
        };
      },
      onThumbnailLoad: () => {
        return {
          headers: this.imageHeaders
        };
      },
      onClickTag: (namespace, tag) => {
        if (!tag) throw "无效的标签";
        const ns = (namespace || "").toLowerCase();
        if (ns === "作者") {
          return {
            action: "search",
            keyword: `author:${tag}`,
            param: null
          };
        }
        if (ns === "类型" || ns === "标签") {
          return {
            action: "category",
            keyword: `genre:${tag}`,
            param: `${tag}`
          };
        }
        return {
          action: "search",
          keyword: tag,
          param: null
        };
      },
      enableTagsTranslate: false
    });
  }
  get baseUrl() {
    return resolveSelfHostedBaseUrl(
      this.loadSetting("base_url"),
      this.settings.base_url.default,
      { defaultScheme: "https" }
    );
  }
  get authToken() {
    const stored = this.loadData("komga_auth");
    if (stored) {
      return stored;
    }
    const username = this.loadSetting("default_username");
    const password = this.loadSetting("default_password");
    if (!username || !password) {
      return null;
    }
    const encoded = Convert.encodeBase64(
      Convert.encodeUtf8(`${username}:${password}`)
    );
    return typeof encoded === "string" ? encoded : Convert.decodeUtf8(encoded);
  }
  get headers() {
    return withBasic({ Accept: "application/json" }, this.authToken);
  }
  get imageHeaders() {
    return withBasic({}, this.authToken);
  }
  async init() {
    await initKomgaFeature(this);
  }
  async refreshReferenceData(force) {
    await refreshKomgaReferenceDataFeature(this, force);
  }
  async fetchSeriesList(path, query) {
    var _a;
    const data = await this.getJson(path, query);
    const content = Array.isArray(data == null ? void 0 : data.content) ? data.content : [];
    const comics = content.map((item) => this.parseSeries(item)).filter(Boolean);
    return {
      comics,
      totalPages: (_a = data == null ? void 0 : data.totalPages) != null ? _a : 1
    };
  }
  async fetchBookList(path, query) {
    var _a;
    const data = await this.getJson(path, query);
    const content = Array.isArray(data == null ? void 0 : data.content) ? data.content : [];
    const comics = content.map((item) => this.parseBook(item)).filter(Boolean);
    return {
      comics,
      totalPages: (_a = data == null ? void 0 : data.totalPages) != null ? _a : 1
    };
  }
  parseBook(book) {
    if (!book || !this.isSupportedBook(book)) return null;
    const metadata = book.metadata || {};
    const title = metadata.title || book.name || book.id;
    const authors = this.collectAuthors(metadata.authors);
    const tags = Array.isArray(metadata.tags) ? metadata.tags : [];
    const description = metadata.summary || "";
    const subtitleParts = [];
    if (book.seriesTitle) subtitleParts.push(book.seriesTitle);
    if (authors.length) subtitleParts.push(authors[0]);
    return new Comic({
      id: `book:${book.id}`,
      title,
      subTitle: subtitleParts.join(" · "),
      cover: this.buildUrl(KOMGA_ROUTES.bookThumbnailPath(book.id)),
      tags: this.uniqueArray(tags).slice(0, 12),
      description
    });
  }
  extractBookId(id) {
    if (typeof id !== "string") return null;
    return id.startsWith("book:") ? id.slice(5) : null;
  }
  async loadBookDetails(bookId) {
    const book = await this.getJson(KOMGA_ROUTES.bookDetailsPath(bookId));
    if (!book) throw "未找到该图书";
    const metadata = book.metadata || {};
    const authors = this.collectAuthors(metadata.authors);
    const tags = this.uniqueArray(
      Array.isArray(metadata.tags) ? metadata.tags : []
    );
    const description = metadata.summary || "暂无简介";
    const tagSections = {};
    if (authors.length) tagSections["作者"] = authors;
    if (tags.length) tagSections["标签"] = tags;
    if (book.seriesTitle) tagSections["系列"] = [book.seriesTitle];
    if (!this.isSupportedBook(book))
      tagSections["提示"] = ["该图书暂不支持阅读"];
    const chapters = /* @__PURE__ */ new Map();
    const chapterTitle = metadata.title || book.name || "立即阅读";
    chapters.set(book.id, chapterTitle);
    return new ComicDetails({
      title: metadata.title || book.name || bookId,
      subTitle: book.seriesTitle || authors.slice(0, 3).join(", "),
      cover: this.buildUrl(KOMGA_ROUTES.bookThumbnailPath(bookId)),
      description,
      tags: tagSections,
      chapters,
      updateTime: this.formatDate(book.lastModified),
      uploadTime: this.formatDate(book.created),
      url: book.url || this.buildUrl(KOMGA_ROUTES.bookWebPath(bookId))
    });
  }
  parseSeries(series) {
    var _a, _b, _c;
    if (!series) return null;
    const metadata = series.metadata || {};
    const title = metadata.title || series.name || series.id;
    const authors = this.collectAuthors((_a = series == null ? void 0 : series.booksMetadata) == null ? void 0 : _a.authors);
    const tags = [];
    if (Array.isArray(metadata.genres)) tags.push(...metadata.genres);
    if (Array.isArray((_b = series == null ? void 0 : series.booksMetadata) == null ? void 0 : _b.tags))
      tags.push(...series.booksMetadata.tags);
    const description = ((_c = series == null ? void 0 : series.booksMetadata) == null ? void 0 : _c.summary) || metadata.summary || "";
    return new Comic({
      id: series.id,
      title,
      subTitle: authors.slice(0, 2).join(", "),
      cover: this.buildUrl(KOMGA_ROUTES.seriesThumbnailPath(series.id)),
      tags: this.uniqueArray(tags).slice(0, 12),
      description
    });
  }
  collectAuthors(authors) {
    if (!Array.isArray(authors)) return [];
    return this.uniqueArray(
      authors.map((author) => author == null ? void 0 : author.name).filter(Boolean)
    );
  }
  uniqueArray(list) {
    if (!Array.isArray(list)) return [];
    const set = /* @__PURE__ */ new Set();
    const result = [];
    for (const item of list) {
      const value = typeof item === "string" ? item.trim() : "";
      if (!value) continue;
      const key = value.toLowerCase();
      if (set.has(key)) continue;
      set.add(key);
      result.push(value);
    }
    return result;
  }
  isSupportedBook(book) {
    if (!book || !book.media) return false;
    const status = String(book.media.status || "").toUpperCase();
    if (status && status !== "READY") return false;
    const mediaType = String(book.media.mediaType || "").toLowerCase();
    if (!mediaType) return false;
    if (mediaType.includes("epub") || mediaType.includes("pdf") || mediaType.includes("mobi"))
      return false;
    if ((book.media.pagesCount || 0) <= 0) return false;
    return true;
  }
  isPageRenderable(page) {
    if (!page) return false;
    const mediaType = String(page.mediaType || "").toLowerCase();
    if (!mediaType) return true;
    return mediaType.startsWith("image/") || mediaType.includes("jpeg") || mediaType.includes("png") || mediaType.includes("webp");
  }
  compareBooks(a, b) {
    var _a, _b, _c, _d, _e, _f;
    const aSort = typeof ((_a = a == null ? void 0 : a.metadata) == null ? void 0 : _a.numberSort) === "number" ? a.metadata.numberSort : NaN;
    const bSort = typeof ((_b = b == null ? void 0 : b.metadata) == null ? void 0 : _b.numberSort) === "number" ? b.metadata.numberSort : NaN;
    if (!Number.isNaN(aSort) && !Number.isNaN(bSort)) return aSort - bSort;
    const aNumber = parseFloat((_c = a == null ? void 0 : a.metadata) == null ? void 0 : _c.number);
    const bNumber = parseFloat((_d = b == null ? void 0 : b.metadata) == null ? void 0 : _d.number);
    if (!Number.isNaN(aNumber) && !Number.isNaN(bNumber))
      return aNumber - bNumber;
    return (((_e = a == null ? void 0 : a.metadata) == null ? void 0 : _e.title) || (a == null ? void 0 : a.name) || "").localeCompare(
      ((_f = b == null ? void 0 : b.metadata) == null ? void 0 : _f.title) || (b == null ? void 0 : b.name) || ""
    );
  }
  formatBookTitle(book, index) {
    const metadata = (book == null ? void 0 : book.metadata) || {};
    if (metadata.title) return metadata.title;
    if (metadata.number) return `第${metadata.number}卷`;
    if ((book == null ? void 0 : book.number) != null) return `第${book.number}卷`;
    return `章节 ${index + 1}`;
  }
  extractOption(options, index, fallback) {
    if (!Array.isArray(options) || options.length <= index) return fallback;
    let value = options[index];
    if (typeof value !== "string") return fallback;
    if (value.startsWith("*")) value = value.slice(1);
    const idx = value.indexOf("-");
    return idx > -1 ? value.slice(0, idx) : value;
  }
  async getJson(path, query) {
    return await getSelfHostedJson(this, path, query);
  }
  ensureOk(res) {
    ensureSelfHostedHttpOk(res);
  }
  buildUrl(path, query) {
    return buildSelfHostedUrlFromSource(this, path, query);
  }
  buildQuery(query) {
    return buildSelfHostedQueryFromSource(query);
  }
  formatDate(value) {
    if (!value) return null;
    try {
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) return null;
      return date.toISOString().split("T")[0];
    } catch (_) {
      return null;
    }
  }
}
async function getSelfHostedJson(source, path, query, options) {
  if (!source || typeof source !== "object") {
    throw new Error("getSelfHostedJson requires plugin source");
  }
  const opts = options && typeof options === "object" && !Array.isArray(options) ? options : {};
  const headers = opts.headers || source.headers;
  const res = await Network.get(source.buildUrl(path, query), headers);
  ensureSelfHostedHttpOk(res, opts);
  return parseSelfHostedJsonBody(res.body);
}
function ensureSelfHostedHttpOk(res, options) {
  const opts = options && typeof options === "object" && !Array.isArray(options) ? options : {};
  const unauthorizedMessage = opts.unauthorizedMessage || "Login expired";
  const requestFailedMessage = opts.requestFailedMessage || "请求失败";
  if (!res) {
    throw requestFailedMessage;
  }
  if (res.status === 401 || res.status === 403) {
    throw unauthorizedMessage;
  }
  if (res.status < 200 || res.status >= 300) {
    throw `${requestFailedMessage}: ${res.status}`;
  }
}
function parseSelfHostedJsonBody(body) {
  if (!body) {
    return null;
  }
  return JSON.parse(body);
}
function withAuthorization(headers, scheme, token) {
  const next = { ...headers || {} };
  if (!token) {
    return next;
  }
  next.Authorization = `${scheme} ${token}`;
  return next;
}
function withBasic(headers, token) {
  return withAuthorization(headers, "Basic", token);
}
function normalizeSelfHostedBaseUrl(url) {
  const raw = String(url || "").trim();
  if (!raw) {
    return "";
  }
  return raw.replace(/\/+$/, "");
}
function normalizeSelfHostedRoutePath(path, fallback) {
  const source = String(path == null ? fallback || "" : path).trim();
  if (!source) {
    return "";
  }
  const withoutTrailingSlash = source.replace(/\/+$/, "");
  return withoutTrailingSlash.startsWith("/") ? withoutTrailingSlash : `/${withoutTrailingSlash}`;
}
function joinSelfHostedRoutePath(rootPath, segments) {
  const root = normalizeSelfHostedRoutePath(rootPath, "/");
  const parts = Array.isArray(segments) ? segments : [];
  let next = root;
  for (const segment of parts) {
    const cleaned = String(segment == null ? "" : segment).trim().replace(/^\/+|\/+$/g, "");
    if (!cleaned) {
      continue;
    }
    next = `${next}/${cleaned}`;
  }
  return next;
}
function createKomgaRouteHelpers(options) {
  const opts = options && typeof options === "object" && !Array.isArray(options) ? options : {};
  const apiV1Root = normalizeSelfHostedRoutePath(opts.apiV1Root, "/api/v1");
  const apiV2Root = normalizeSelfHostedRoutePath(opts.apiV2Root, "/api/v2");
  const seriesWebRoot = normalizeSelfHostedRoutePath(opts.seriesWebRoot, "/series");
  const booksWebRoot = normalizeSelfHostedRoutePath(opts.booksWebRoot, "/books");
  const seriesRoot = joinSelfHostedRoutePath(apiV1Root, ["series"]);
  const booksRoot = joinSelfHostedRoutePath(apiV1Root, ["books"]);
  const collectionsRoot = joinSelfHostedRoutePath(apiV1Root, ["collections"]);
  return {
    apiV1Root,
    apiV2Root,
    seriesWebRoot,
    booksWebRoot,
    librariesPath: () => joinSelfHostedRoutePath(apiV1Root, ["libraries"]),
    seriesTagsPath: () => joinSelfHostedRoutePath(apiV1Root, ["tags", "series"]),
    languagesPath: () => joinSelfHostedRoutePath(apiV1Root, ["languages"]),
    collectionsPath: () => collectionsRoot,
    genresPath: () => joinSelfHostedRoutePath(apiV1Root, ["genres"]),
    currentUserPath: () => joinSelfHostedRoutePath(apiV2Root, ["users", "me"]),
    seriesPath: () => seriesRoot,
    latestSeriesPath: () => joinSelfHostedRoutePath(seriesRoot, ["latest"]),
    updatedSeriesPath: () => joinSelfHostedRoutePath(seriesRoot, ["updated"]),
    collectionSeriesPath: (collectionId) => joinSelfHostedRoutePath(collectionsRoot, [collectionId, "series"]),
    seriesDetailsPath: (seriesId) => joinSelfHostedRoutePath(seriesRoot, [seriesId]),
    seriesBooksPath: (seriesId) => joinSelfHostedRoutePath(seriesRoot, [seriesId, "books"]),
    seriesThumbnailPath: (seriesId) => joinSelfHostedRoutePath(seriesRoot, [seriesId, "thumbnail"]),
    seriesWebPath: (seriesId) => joinSelfHostedRoutePath(seriesWebRoot, [seriesId]),
    bookDetailsPath: (bookId) => joinSelfHostedRoutePath(booksRoot, [bookId]),
    bookThumbnailPath: (bookId) => joinSelfHostedRoutePath(booksRoot, [bookId, "thumbnail"]),
    bookPagesPath: (bookId) => joinSelfHostedRoutePath(booksRoot, [bookId, "pages"]),
    bookPageImagePath: (bookId, pageNumber) => joinSelfHostedRoutePath(booksRoot, [bookId, "pages", pageNumber]),
    bookWebPath: (bookId) => joinSelfHostedRoutePath(booksWebRoot, [bookId])
  };
}
function resolveSelfHostedBaseUrl(rawValue, fallbackValue, options) {
  const opts = options && typeof options === "object" && !Array.isArray(options) ? options : {};
  const fallback = typeof fallbackValue === "string" ? fallbackValue : "";
  const raw = typeof rawValue === "string" && rawValue.trim() ? rawValue.trim() : fallback;
  let normalized = normalizeSelfHostedBaseUrl(raw);
  if (!normalized) {
    return normalized;
  }
  const defaultScheme = typeof opts.defaultScheme === "string" ? opts.defaultScheme.trim() : "";
  if (defaultScheme && !/^https?:\/\//i.test(normalized)) {
    normalized = `${defaultScheme.replace(/:$/, "")}://${normalized}`;
  }
  return normalizeSelfHostedBaseUrl(normalized);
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
function buildSelfHostedQueryFromSource(query) {
  return buildSelfHostedQuery(query);
}
function createSelfHostedReferenceCacheFeature(options) {
  const opts = options && typeof options === "object" && !Array.isArray(options) ? options : {};
  const ttlMs = Number(opts.ttlMs || 5 * 60 * 1e3);
  const metaTimestampKey = String(opts.metaTimestampKey || "");
  const resetData = opts.resetData && typeof opts.resetData === "object" ? opts.resetData : {};
  const hasToken = typeof opts.hasToken === "function" ? opts.hasToken : () => false;
  const loadPayload = typeof opts.loadPayload === "function" ? opts.loadPayload : null;
  const savePayload = typeof opts.savePayload === "function" ? opts.savePayload : null;
  const shouldRethrow = typeof opts.shouldRethrow === "function" ? opts.shouldRethrow : null;
  if (!metaTimestampKey || !loadPayload || !savePayload) {
    throw new Error("Invalid createSelfHostedReferenceCacheFeature options");
  }
  const reset = (source) => {
    for (const [key, value] of Object.entries(resetData)) {
      if (Array.isArray(value)) {
        source.saveData(key, value.slice());
      } else if (value && typeof value === "object") {
        source.saveData(key, { ...value });
      } else {
        source.saveData(key, value);
      }
    }
  };
  return async function refreshSelfHostedReferenceData(source, force) {
    if (!source || typeof source !== "object") {
      throw new Error("refreshSelfHostedReferenceData requires plugin source");
    }
    if (!hasToken(source)) {
      reset(source);
      return;
    }
    const now = Date.now();
    const last = Number(source.loadData(metaTimestampKey) || 0);
    if (!force && last > 0 && now - last < ttlMs) {
      return;
    }
    try {
      const payload = await loadPayload(source);
      await savePayload(source, payload, now);
      source.saveData(metaTimestampKey, now);
    } catch (error) {
      reset(source);
      if (shouldRethrow && shouldRethrow(error, source)) {
        throw error;
      }
    }
  };
}
function createSafeInitFeature(refresher) {
  if (typeof refresher !== "function") {
    throw new Error("createSafeInitFeature requires refresher");
  }
  return async function initSelfHostedFeature(source) {
    try {
      await refresher(source, false);
    } catch (_) {
    }
  };
}
function createStaticCategoryPart(partName, label, category, param) {
  return {
    name: partName,
    type: "dynamic",
    loader: function() {
      return [
        {
          label,
          target: {
            page: "category",
            attributes: {
              category,
              param: param == null ? null : param
            }
          }
        }
      ];
    }
  };
}
function createStoredCategoryPart(options) {
  const opts = options && typeof options === "object" && !Array.isArray(options) ? options : {};
  const partName = String(opts.partName || "");
  const storageKey = String(opts.storageKey || "");
  const getLabel = typeof opts.getLabel === "function" ? opts.getLabel : null;
  const getCategory = typeof opts.getCategory === "function" ? opts.getCategory : null;
  const getParam = typeof opts.getParam === "function" ? opts.getParam : null;
  const usePageJumpTarget = opts.usePageJumpTarget === true;
  const getSource = typeof opts.getSource === "function" ? opts.getSource : null;
  if (!partName || !storageKey || !getLabel || !getCategory || !getParam) {
    throw new Error("Invalid createStoredCategoryPart options");
  }
  return {
    name: partName,
    type: "dynamic",
    loader: function() {
      const source = getSource ? getSource() : this;
      const items = source && typeof source.loadData === "function" ? source.loadData(storageKey) : null;
      if (!Array.isArray(items) || !items.length) {
        return [];
      }
      const result = [];
      for (const item of items) {
        const label = getLabel(item);
        const category = getCategory(item);
        const param = getParam(item);
        if (!label || !category) {
          continue;
        }
        const attributes = { category, param: param == null ? null : param };
        let target;
        if (usePageJumpTarget && typeof PageJumpTarget === "function") {
          target = new PageJumpTarget({ page: "category", attributes });
        } else {
          target = { page: "category", attributes };
        }
        result.push({ label, target });
      }
      return result;
    }
  };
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
const refreshKomgaReferenceDataFeature = createSelfHostedReferenceCacheFeature({
  metaTimestampKey: "komga_meta_ts",
  ttlMs: 5 * 60 * 1e3,
  resetData: {
    komga_libraries: [],
    komga_tags: [],
    komga_genres: [],
    komga_languages: [],
    komga_collections: []
  },
  hasToken: (source) => Boolean(source.authToken),
  loadPayload: async (source) => {
    const [libraries, tags, languages, collections, genres] = await Promise.all([
      source.getJson(KOMGA_ROUTES.librariesPath()),
      source.getJson(KOMGA_ROUTES.seriesTagsPath()),
      source.getJson(KOMGA_ROUTES.languagesPath()),
      source.getJson(KOMGA_ROUTES.collectionsPath(), {
        unpaged: true,
        sort: ["name,asc"]
      }),
      source.getJson(KOMGA_ROUTES.genresPath())
    ]);
    return { libraries, tags, languages, collections, genres };
  },
  savePayload: (source, payload) => {
    const libraryList = Array.isArray(payload == null ? void 0 : payload.libraries) ? payload.libraries.filter((library) => library && library.id) : [];
    const collectionPage = (payload == null ? void 0 : payload.collections) && typeof payload.collections === "object" ? payload.collections : null;
    const collectionList = Array.isArray(collectionPage == null ? void 0 : collectionPage.content) ? collectionPage.content : Array.isArray(payload == null ? void 0 : payload.collections) ? payload.collections : [];
    source.saveData("komga_libraries", libraryList);
    source.saveData("komga_tags", Array.isArray(payload == null ? void 0 : payload.tags) ? payload.tags : []);
    source.saveData(
      "komga_genres",
      Array.isArray(payload == null ? void 0 : payload.genres) ? payload.genres : []
    );
    source.saveData(
      "komga_languages",
      Array.isArray(payload == null ? void 0 : payload.languages) ? payload.languages : []
    );
    source.saveData("komga_collections", collectionList);
  },
  shouldRethrow: (error) => String(error) === "Login expired"
});
const initKomgaFeature = createSafeInitFeature(
  (source, force) => refreshKomgaReferenceDataFeature(source, force)
);
const KOMGA_ROUTES = createKomgaRouteHelpers();
