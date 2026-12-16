class Kavita extends ComicSource {
  constructor() {
    super(...arguments);
    __publicField(this, "name", "Kavita");
    __publicField(this, "key", "kavita");
    __publicField(this, "version", "1.0.0");
    __publicField(this, "minAppVersion", "1.4.0");
    __publicField(this, "url", resolvePluginUpdateUrl("kavita.js"));
    __publicField(this, "settings", {
      base_url: {
        title: "服务器地址",
        type: "input",
        default: "https://demo.kavita.org",
        validator: "^(https?:\\/\\/).+$"
      }
    });
    __publicField(this, "FilterComparison", {
      Equals: 0,
      GreaterThan: 1,
      GreaterThanEqual: 2,
      LessThan: 3,
      LessThanEqual: 4,
      Contains: 5,
      MustContains: 6,
      Matches: 7,
      NotContains: 8,
      NotEqual: 9,
      BeginsWith: 10,
      EndsWith: 11,
      IsBefore: 12,
      IsAfter: 13,
      IsInLast: 14,
      IsNotInLast: 15,
      IsEmpty: 16
    });
    __publicField(this, "FilterField", {
      Summary: 0,
      SeriesName: 1,
      PublicationStatus: 2,
      Languages: 3,
      AgeRating: 4,
      UserRating: 5,
      Tags: 6,
      CollectionTags: 7,
      Translators: 8,
      Publisher: 10,
      Editor: 11,
      CoverArtist: 12,
      Letterer: 13,
      Colorist: 14,
      Inker: 15,
      Penciller: 16,
      Writers: 17,
      Genres: 18,
      Libraries: 19,
      ReadProgress: 20,
      Formats: 21,
      ReleaseYear: 22,
      ReadTime: 23,
      Path: 24,
      FilePath: 25,
      WantToRead: 26,
      ReadingDate: 27,
      AverageRating: 28,
      Imprint: 29,
      Team: 30,
      Location: 31,
      ReadLast: 32,
      FileSize: 33
    });
    // [Optional] account related
    __publicField(this, "account", {
      /**
       * [Optional] login with account and password, return any value to indicate success
       * @param account {string}
       * @param pwd {string}
       * @returns {Promise<any>}
       */
      login: async (account, pwd) => {
        if (!account || !pwd) {
          throw "账号或密码不能为空";
        }
        const res = await Network.post(
          this.buildUrl(KAVITA_ROUTES.loginPath()),
          this.headers,
          {
            username: account,
            password: pwd
          }
        );
        if (res.status === 401) {
          throw "账号或密码错误";
        }
        if (res.status !== 200) {
          throw `登录失败: ${res.status}`;
        }
        if (res.status === 200) {
          const payload = parseSelfHostedJsonBody(res.body) || {};
          this.saveData("token", payload.token);
          this.saveData("apiKey", payload.apiKey);
          await this.refreshReferenceData(true);
          return account;
        }
      },
      /**
       * logout function, clear account related data
       */
      logout: () => {
        this.deleteData("token");
        this.deleteData("apiKey");
        this.deleteData("kavita_libraries");
        this.deleteData("kavita_genres");
        this.deleteData("kavita_authors");
        this.deleteData("kavita_meta_ts");
      },
      // {string?} - register url
      registerWebsite: null
    });
    // explore page list
    __publicField(this, "explore", [
      {
        title: "Kavita",
        type: "singlePageWithMultiPart",
        load: async () => {
          await this.refreshReferenceData(false);
          const feeds = {};
          const data = {
            id: 0,
            name: "",
            statements: [],
            combination: 0,
            sortOptions: {
              sortField: 4,
              isAscending: false
            },
            limitTo: 0
          };
          const latest = await this.fetchSeriesList(
            KAVITA_ROUTES.seriesV2Path(),
            { PageNumber: 0, PageSize: 12 },
            data
          );
          if (latest.comics.length) feeds["最新上架"] = latest.comics;
          return feeds;
        }
      }
    ]);
    // categories
    __publicField(this, "category", {
      /// title of the category page, used to identify the page, it should be unique
      title: "Kavita",
      parts: [
        createStaticCategoryPart("常用", "全部", "全部", "all"),
        createStoredCategoryPart({
          partName: "书库",
          storageKey: "kavita_libraries",
          getSource: () => this,
          getLabel: (library) => library == null ? void 0 : library.name,
          getCategory: (library) => library == null ? void 0 : library.name,
          getParam: (library) => library && library.id != null ? `library:${library.id}` : null
        }),
        createStoredCategoryPart({
          partName: "作者",
          storageKey: "kavita_authors",
          getSource: () => this,
          getLabel: (author) => author == null ? void 0 : author.name,
          getCategory: (author) => author == null ? void 0 : author.name,
          getParam: (author) => author && author.id != null ? `author:${author.id}` : null
        }),
        createStoredCategoryPart({
          partName: "题材",
          storageKey: "kavita_genres",
          getSource: () => this,
          getLabel: (genre) => genre == null ? void 0 : genre.title,
          getCategory: (genre) => genre == null ? void 0 : genre.title,
          getParam: (genre) => genre && genre.id != null ? `genre:${genre.id}` : null
        })
      ],
      // enable ranking page
      enableRankingPage: false
    });
    /// category comic loading related
    __publicField(this, "categoryComics", {
      /**
       * load comics of a category
       * @param category {string} - category name
       * @param param {string?} - category param
       * @param options {string[]} - options from optionList
       * @param page {number} - page number
       * @returns {Promise<{comics: Comic[], maxPage: number}>}
       */
      load: async (category, param, options, page) => {
        await this.refreshReferenceData(false);
        const pageSize = 30;
        const data = {
          statements: [],
          combination: 0,
          sortOptions: {
            sortField: 4,
            isAscending: false
          },
          limitTo: 0
        };
        if (options && options.length) {
          const [sortField, isAscending] = options[0].split(",");
          data.sortOptions.sortField = parseInt(sortField);
          data.sortOptions.isAscending = isAscending === "true";
        }
        const params = param.split(":");
        if (params[0] === "library" && params[1]) {
          const libraryId = params[1];
          data.statements.push({
            comparison: this.FilterComparison.Equals,
            field: this.FilterField.Libraries,
            value: libraryId
          });
        }
        if (params[0] === "genre" && params[1]) {
          const genreId = params[1];
          data.statements.push({
            comparison: this.FilterComparison.Equals,
            field: this.FilterField.Genres,
            value: genreId
          });
        }
        if (params[0] === "author" && params[1]) {
          const authorId = params[1];
          data.statements.push({
            comparison: this.FilterComparison.Equals,
            field: this.FilterField.Writers,
            value: authorId
          });
        }
        const allowedCategories = ["all", "library", "genre", "author"];
        if (allowedCategories.includes(params[0])) {
          const { comics, totalPages } = await this.fetchSeriesList(
            KAVITA_ROUTES.seriesV2Path(),
            { PageNumber: page, PageSize: pageSize },
            data
          );
          return {
            comics,
            maxPage: totalPages
          };
        }
      },
      optionList: [
        {
          options: [
            "4,false-最近添加",
            "1,true-名称[升序]",
            "1,false-名称[降序]",
            "2,false-创建时间[降序]",
            "2,true-创建时间[升序]",
            "3,false-修改时间[降序]",
            "3,true-修改时间[升序]"
          ],
          notShowWhen: null,
          showWhen: null
        }
      ]
    });
    /// search related
    __publicField(this, "search", {
      /**
       * load search result
       * @param keyword {string}
       * @param options {(string | null)[]} - options from optionList
       * @param page {number}
       * @returns {Promise<{comics: Comic[], maxPage: number}>}
       */
      load: async (keyword, options, page) => {
        const pageSize = 30;
        const data = {
          statements: [],
          combination: 0,
          sortOptions: {
            sortField: 4,
            isAscending: false
          },
          limitTo: 0
        };
        if (options && options.length) {
          const type = options[0];
          if (type === "FilePath") {
            data.statements.push({
              comparison: this.FilterComparison.Matches,
              field: this.FilterField.FilePath,
              value: keyword
            });
          } else if (type === "SeriesName") {
            data.statements.push({
              comparison: this.FilterComparison.Matches,
              field: this.FilterField.SeriesName,
              value: keyword
            });
          } else {
            data.statements.push(
              {
                comparison: this.FilterComparison.Matches,
                field: this.FilterField.SeriesName,
                value: keyword
              },
              {
                comparison: this.FilterComparison.Matches,
                field: this.FilterField.Summary,
                value: keyword
              },
              {
                comparison: this.FilterComparison.Matches,
                field: this.FilterField.FilePath,
                value: keyword
              }
            );
          }
        }
        const { comics, totalPages } = await this.fetchSeriesList(
          KAVITA_ROUTES.seriesV2Path(),
          { PageNumber: page, PageSize: pageSize },
          data
        );
        return {
          comics,
          maxPage: totalPages
        };
      },
      // provide options for search
      optionList: [
        {
          type: "select",
          options: ["All-全部", "SeriesName-名称", "FilePath-文件名"],
          label: "搜索选项"
        }
      ],
      enableTagsSuggestions: false,
      // [Optional] handle tag suggestion click
      onTagSuggestionSelected: (namespace, tag) => {
        return `${namespace}:${tag}`;
      }
    });
    /// single comic related
    __publicField(this, "comic", {
      /**
       * load comic info
       * @param id {string}
       * @returns {Promise<ComicDetails>}
       */
      loadInfo: async (id) => {
        const [data, metadata, volume] = await Promise.all([
          this.getJson(KAVITA_ROUTES.seriesDetailsPath(id)),
          this.getJson(KAVITA_ROUTES.seriesMetadataPath(), {
            seriesId: id
          }),
          this.getJson(KAVITA_ROUTES.seriesVolumesPath(), {
            seriesId: id
          })
        ]);
        const chapters = volume.flatMap((item) => item.chapters || []).reduce((map, { id: id2, titleName, files }) => {
          let title = titleName;
          if (!title) {
            title = files[0].filePath.split("/").pop();
          }
          map[id2] = title;
          return map;
        }, {});
        const authors = metadata.writers.map((item) => item.name);
        const apiKey = this.loadData("apiKey");
        const tagSections = {};
        const isReadable = this.isReadable(data.format);
        console.log(data);
        if (authors.length) tagSections["作者"] = authors;
        if (metadata.genres.length)
          tagSections["类型"] = metadata.genres.map((item) => item.title);
        if (metadata.tags.length)
          tagSections["标签"] = metadata.tags.map((item) => item.title);
        if (!isReadable) tagSections["提示"] = ["该系列包含的项目暂不支持阅读"];
        const info = new ComicDetails({
          title: data.name,
          subtitle: authors.join(", "),
          cover: this.buildUrl(KAVITA_ROUTES.seriesCoverPath(), {
            seriesId: id,
            apiKey
          }),
          description: metadata.summary || "暂无简介",
          tags: tagSections,
          chapters,
          updateTime: data.lastChapterAdded,
          uploadTime: data.created,
          url: this.buildUrl(KAVITA_ROUTES.seriesDetailsPath(id))
        });
        return info;
      },
      /**
       * rate a comic
       * @param id
       * @param rating {number} - [0-10] app use 5 stars, 1 rating = 0.5 stars,
       * @returns {Promise<any>} - return any value to indicate success
       */
      starRating: async (id, rating) => {
      },
      /**
       * load images of a chapter
       * @param comicId {string}
       * @param epId {string?}
       * @returns {Promise<{images: string[]}>}
       */
      loadEp: async (comicId, epId) => {
        const data = await this.getJson(KAVITA_ROUTES.chapterPath(), {
          chapterId: epId
        });
        const page = data.pages;
        const isReadable = this.isReadable(data.format);
        if (!isReadable) {
          throw "该项目暂不支持阅读";
        }
        const apiKey = this.loadData("apiKey");
        const extractPdf = data.format === 4;
        return {
          images: Array.from(
            { length: page },
            (_, i) => this.buildUrl(KAVITA_ROUTES.readerImagePath(), {
              chapterId: epId,
              page: i,
              apiKey,
              extractPdf
            })
          )
        };
      },
      /**
       * [Optional] Handle tag click event
       * @param namespace {string}
       * @param tag {string}
       * @returns {{action: string, keyword: string, param: string?}}
       */
      onClickTag: (namespace, tag) => {
        var _a, _b;
        if (namespace === "类型") {
          const genres = this.loadData("kavita_genres");
          const genreId = (_a = genres.find((item) => item.title === tag)) == null ? void 0 : _a.id;
          if (genreId) {
            return {
              action: "category",
              keyword: tag,
              param: `genre:${genreId}`
            };
          }
        }
        if (namespace === "作者") {
          const authors = this.loadData("kavita_authors");
          const authorId = (_b = authors.find((item) => item.name === tag)) == null ? void 0 : _b.id;
          if (authorId) {
            return {
              action: "category",
              keyword: tag,
              param: `author:${authorId}`
            };
          }
        }
        UI.showMessage(`不支持的标签类型: ${namespace}:${tag}`);
      },
      // enable tags translate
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
  get headers() {
    return withBearer({ Accept: "application/json" }, this.loadData("token"));
  }
  async init() {
    await initKavitaFeature(this);
  }
  async refreshReferenceData(force) {
    await refreshKavitaReferenceDataFeature(this, force);
  }
  async fetchSeriesList(path, query, data) {
    const { content, page } = await this.postJson(path, query, data);
    const series = Array.isArray(content) ? content : [];
    const apiKey = this.loadData("apiKey");
    const comics = series.map((item) => this.parseSeries(item, apiKey)).filter(Boolean);
    return {
      comics,
      totalPages: page.totalPages
    };
  }
  parseSeries(series, apiKey) {
    if (!series) return null;
    const id = series.id || series.seriesId;
    const title = series.name;
    return new Comic({
      id: `${id}`,
      title,
      cover: this.buildUrl(KAVITA_ROUTES.seriesCoverPath(), {
        seriesId: id,
        apiKey
      })
    });
  }
  isReadable(format) {
    const readableFormats = [0, 1, 4];
    return readableFormats.includes(format);
  }
  async getJson(path, query) {
    return await getSelfHostedJson(this, path, query);
  }
  async postJson(path, query, data) {
    const response = await postSelfHostedJson(this, path, query, data);
    return {
      content: response.body,
      page: parseSelfHostedJsonBody(response.headers.pagination)
    };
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
async function postSelfHostedJson(source, path, query, payload, options) {
  if (!source || typeof source !== "object") {
    throw new Error("postSelfHostedJson requires plugin source");
  }
  const opts = options && typeof options === "object" && !Array.isArray(options) ? options : {};
  const headers = opts.headers || source.headers;
  const res = await Network.post(
    source.buildUrl(path, query),
    headers,
    payload
  );
  ensureSelfHostedHttpOk(res, opts);
  return {
    body: parseSelfHostedJsonBody(res.body),
    headers: res.headers || {}
  };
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
function withBearer(headers, token) {
  return withAuthorization(headers, "Bearer", token);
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
function createKavitaRouteHelpers(options) {
  const opts = options && typeof options === "object" && !Array.isArray(options) ? options : {};
  const apiRoot = normalizeSelfHostedRoutePath(opts.apiRoot, "/api");
  const libraryRoot = normalizeSelfHostedRoutePath(
    opts.libraryRoot,
    `${apiRoot}/Library`
  );
  const metadataRoot = normalizeSelfHostedRoutePath(
    opts.metadataRoot,
    `${apiRoot}/Metadata`
  );
  const metadataLegacyRoot = normalizeSelfHostedRoutePath(
    opts.metadataLegacyRoot,
    `${apiRoot}/metadata`
  );
  const accountRoot = normalizeSelfHostedRoutePath(
    opts.accountRoot,
    `${apiRoot}/Account`
  );
  const seriesRoot = normalizeSelfHostedRoutePath(
    opts.seriesRoot,
    `${apiRoot}/Series`
  );
  const imageRoot = normalizeSelfHostedRoutePath(
    opts.imageRoot,
    `${apiRoot}/Image`
  );
  const readerRoot = normalizeSelfHostedRoutePath(
    opts.readerRoot,
    `${apiRoot}/Reader`
  );
  const searchRoot = normalizeSelfHostedRoutePath(
    opts.searchRoot,
    `${apiRoot}/Search`
  );
  return {
    apiRoot,
    libraryRoot,
    metadataRoot,
    metadataLegacyRoot,
    accountRoot,
    seriesRoot,
    imageRoot,
    readerRoot,
    searchRoot,
    librariesPath: () => joinSelfHostedRoutePath(libraryRoot, ["libraries"]),
    genresPath: () => joinSelfHostedRoutePath(metadataRoot, ["genres"]),
    peopleByRolePath: () => joinSelfHostedRoutePath(metadataLegacyRoot, ["people-by-role"]),
    loginPath: () => joinSelfHostedRoutePath(accountRoot, ["login"]),
    seriesV2Path: () => joinSelfHostedRoutePath(seriesRoot, ["v2"]),
    seriesDetailsPath: (seriesId) => joinSelfHostedRoutePath(seriesRoot, [seriesId]),
    seriesMetadataPath: () => joinSelfHostedRoutePath(seriesRoot, ["metadata"]),
    seriesVolumesPath: () => joinSelfHostedRoutePath(seriesRoot, ["volumes"]),
    seriesCoverPath: () => joinSelfHostedRoutePath(imageRoot, ["series-cover"]),
    chapterPath: () => joinSelfHostedRoutePath(seriesRoot, ["chapter"]),
    readerImagePath: () => joinSelfHostedRoutePath(readerRoot, ["image"]),
    searchPath: () => joinSelfHostedRoutePath(searchRoot, ["search"])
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
const refreshKavitaReferenceDataFeature = createSelfHostedReferenceCacheFeature({
  metaTimestampKey: "kavita_meta_ts",
  ttlMs: 5 * 60 * 1e3,
  resetData: {
    kavita_libraries: [],
    kavita_genres: [],
    kavita_authors: []
  },
  hasToken: (source) => Boolean(source.loadData("token")),
  loadPayload: async (source) => {
    const [libraries, genres, authors] = await Promise.all([
      source.getJson(KAVITA_ROUTES.librariesPath()),
      source.getJson(KAVITA_ROUTES.genresPath()),
      source.getJson(KAVITA_ROUTES.peopleByRolePath(), { role: 3 })
    ]);
    return { libraries, genres, authors };
  },
  savePayload: (source, payload) => {
    const libraries = Array.isArray(payload == null ? void 0 : payload.libraries) ? payload.libraries.filter((library) => library && library.id) : [];
    source.saveData(
      "kavita_libraries",
      libraries.map((item) => ({ id: item.id, name: item.name }))
    );
    source.saveData(
      "kavita_genres",
      Array.isArray(payload == null ? void 0 : payload.genres) ? payload.genres : []
    );
    source.saveData(
      "kavita_authors",
      Array.isArray(payload == null ? void 0 : payload.authors) ? payload.authors.map((item) => ({ id: item.id, name: item.name })) : []
    );
  },
  shouldRethrow: (error) => String(error) === "Login expired"
});
const initKavitaFeature = createSafeInitFeature(
  (source, force) => refreshKavitaReferenceDataFeature(source, force)
);
const KAVITA_ROUTES = createKavitaRouteHelpers();
