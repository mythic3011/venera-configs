class Goda extends ComicSource {
  constructor() {
    super(...arguments);
    // Note: The fields which are marked as [Optional] should be removed if not used
    // name of the source
    __publicField(this, "name", "GoDa漫画");
    // unique id of the source
    __publicField(this, "key", "goda");
    __publicField(this, "version", "1.0.0");
    __publicField(this, "minAppVersion", "1.4.0");
    // update url
    __publicField(this, "url", resolvePluginUpdateUrl("goda.js"));
    __publicField(this, "settings", {
      domains: {
        title: "域名",
        type: "input",
        default: "godamh.com"
      },
      api: {
        title: "API域名",
        type: "input",
        default: "api-get-v3.mgsearcher.com"
      },
      image: {
        title: "图片域名",
        type: "input",
        default: "t40-1-4.g-mh.online"
      }
    });
    // explore page list
    __publicField(this, "explore", [
      createMhLikeExplorePageFeature({
        title: this.name,
        context: "goda home",
        getBaseUrl: () => this.baseUrl,
        getHeaders: () => this.headers,
        parseComics: (root) => this.parseComics(root)
      })
    ]);
    // categories
    __publicField(this, "category", {
      /// title of the category page, used to identify the page, it should be unique
      title: this.name,
      parts: [
        {
          name: "类型",
          type: "fixed",
          categories: [
            "全部",
            "韩漫",
            "热门漫画",
            "国漫",
            "其他",
            "日漫",
            "欧美"
          ],
          itemType: "category",
          categoryParams: [
            "/manga",
            "/manga-genre/kr",
            "/manga-genre/hots",
            "/manga-genre/cn",
            "/manga-genre/qita",
            "/manga-genre/jp",
            "/manga-genre/ou-mei"
          ]
        },
        {
          name: "标签",
          type: "fixed",
          categories: [
            "复仇",
            "古风",
            "奇幻",
            "逆袭",
            "异能",
            "宅向",
            "穿越",
            "热血",
            "纯爱",
            "系统",
            "重生",
            "冒险",
            "灵异",
            "大女主",
            "剧情",
            "恋爱",
            "玄幻",
            "女神",
            "科幻",
            "魔幻",
            "推理",
            "猎奇",
            "治愈",
            "都市",
            "异形",
            "青春",
            "末日",
            "悬疑",
            "修仙",
            "战斗"
          ],
          itemType: "category",
          categoryParams: [
            "/manga-tag/fuchou",
            "/manga-tag/gufeng",
            "/manga-tag/qihuan",
            "/manga-tag/nixi",
            "/manga-tag/yineng",
            "/manga-tag/zhaixiang",
            "/manga-tag/chuanyue",
            "/manga-tag/rexue",
            "/manga-tag/chunai",
            "/manga-tag/xitong",
            "/manga-tag/zhongsheng",
            "/manga-tag/maoxian",
            "/manga-tag/lingyi",
            "/manga-tag/danvzhu",
            "/manga-tag/juqing",
            "/manga-tag/lianai",
            "/manga-tag/xuanhuan",
            "/manga-tag/nvshen",
            "/manga-tag/kehuan",
            "/manga-tag/mohuan",
            "/manga-tag/tuili",
            "/manga-tag/lieqi",
            "/manga-tag/zhiyu",
            "/manga-tag/doushi",
            "/manga-tag/yixing",
            "/manga-tag/qingchun",
            "/manga-tag/mori",
            "/manga-tag/xuanyi",
            "/manga-tag/xiuxian",
            "/manga-tag/zhandou"
          ]
        }
      ],
      // enable ranking page
      enableRankingPage: false
    });
    /// category comic loading related
    __publicField(this, "categoryComics", {
      load: createMhLikeCategoryLoaderFeature({
        context: "goda category",
        getBaseUrl: () => this.baseUrl,
        getHeaders: () => this.headers,
        parseComics: (doc) => this.parseComics(doc),
        buildRequestUrl: createMhLikeCategoryRequestUrlBuilder({
          getBaseUrl: () => this.baseUrl
        })
      })
    });
    /// search related
    __publicField(this, "search", {
      load: createMhLikeSearchLoaderFeature({
        context: "goda search",
        getBaseUrl: () => this.baseUrl,
        getHeaders: () => this.headers,
        parseComics: (doc) => this.parseComics(doc),
        buildRequestUrl: createMhLikeSearchRequestUrlBuilder({
          getBaseUrl: () => this.baseUrl
        })
      }),
      // enable tags suggestions
      enableTagsSuggestions: false
    });
    /// single comic related
    __publicField(this, "comic", {
      onThumbnailLoad: (url) => {
        return {
          headers: this.headers
        };
      },
      loadInfo: async (id) => {
        const info = await loadMhLikeBaseComicInfoFeature({
          context: "goda detail",
          detailUrl: this.baseUrl + id,
          headers: this.headers
        });
        const mangaId = info.mangaId;
        const jsonRes = await Network.get(
          this.chapterRequests.buildChapterListRequestUrl({ mangaId }),
          this.headers
        );
        const jsonData = JSON.parse(jsonRes.body);
        const chapters = {};
        for (let ch of jsonData["data"]["chapters"]) {
          chapters[`${mangaId}@${ch["id"]}`] = ch["attributes"]["title"];
        }
        return new ComicDetails({
          title: info.title,
          cover: info.cover,
          description: info.description,
          tags: info.tags,
          chapters,
          recommend: info.recommend
        });
      },
      loadEp: async (comicId, epId) => {
        const ids = epId.split("@");
        const res = await Network.get(
          this.chapterRequests.buildChapterInfoRequestUrl({
            mangaId: ids[0],
            chapterId: ids[1]
          }),
          this.headers
        );
        if (res.status !== 200) {
          throw `Invalid status code: ${res.status}`;
        }
        const jsonData = JSON.parse(res.body);
        const images = [];
        for (let i of jsonData["data"]["info"]["images"]["images"]) {
          images.push(this.imageUrl + i["url"]);
        }
        return { images };
      },
      // enable tags translate
      enableTagsTranslate: false
    });
  }
  get baseUrl() {
    return buildMhLikeBaseUrl(this.loadSetting("domains"));
  }
  get apiUrl() {
    return buildMhLikeApiBaseUrl(this.loadSetting("api"), "/api");
  }
  get imageUrl() {
    return `https://${this.loadSetting("image")}`;
  }
  get headers() {
    return buildMhLikeHeaders(this.baseUrl);
  }
  get chapterRequests() {
    return createMhLikeChapterRequestUrlBuilders({
      getBaseUrl: () => this.apiUrl
    });
  }
  parseComics(doc) {
    return parseMhLikeComicCards(doc);
  }
}
function createRuntimeInvalidStatusError(status, context) {
  const suffix = context ? ` (${context})` : "";
  return `Invalid status code: ${status}${suffix}`;
}
function assertRuntimeStatus(response, expectedStatus, context) {
  const statusList = Array.isArray(expectedStatus) ? expectedStatus : [expectedStatus == null ? 200 : expectedStatus];
  const status = response && typeof response.status === "number" ? response.status : -1;
  if (!statusList.includes(status)) {
    throw createRuntimeInvalidStatusError(status, context);
  }
  return response;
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
function runtimeGet(url, headers) {
  return Network.get(url, headers);
}
async function getRuntimeDocument(url, headers, context) {
  const response = await runtimeGet(url, headers);
  if (typeof assertRuntimeStatus === "function") {
    assertRuntimeStatus(response, 200, context || url);
  }
  return new HtmlDocument(response.body);
}
const MH_LIKE_USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:144.0) Gecko/20100101 Firefox/144.0";
const MH_LIKE_ENDPOINT_PATHS = {
  CATEGORY_PAGE_SEGMENT: "/page",
  SEARCH: "/s",
  CHAPTER_LIST: "/manga/get",
  CHAPTER_INFO: "/chapter/getinfo",
  CHAPTER_CONTENT: "/chapter/getcontent"
};
function normalizeMhLikeDomain(value) {
  return String(value || "").trim().replace(/^https?:\/\//i, "").replace(/\/+$/, "");
}
function buildMhLikeBaseUrl(value) {
  return `https://${normalizeMhLikeDomain(value)}`;
}
function buildMhLikeHeaders(baseUrl) {
  return {
    "User-Agent": MH_LIKE_USER_AGENT,
    Referer: String(baseUrl || "")
  };
}
function normalizeMhLikePath(value, fallback) {
  let path = String(value == null ? fallback || "" : value).trim();
  if (!path) {
    path = String(fallback || "");
  }
  if (!path) {
    return "";
  }
  path = path.replace(/\/+$/, "");
  if (!path.startsWith("/")) {
    path = `/${path}`;
  }
  return path;
}
function buildMhLikeRelativeUrl(baseUrl, relativePath) {
  const root = String(baseUrl || "").replace(/\/+$/, "");
  const path = String(relativePath || "").trim();
  if (!path) {
    return root;
  }
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  if (path.startsWith("/")) {
    return `${root}${path}`;
  }
  return `${root}/${path}`;
}
function buildMhLikeApiBaseUrl(domain, apiRootPath) {
  return buildMhLikeRelativeUrl(
    buildMhLikeBaseUrl(domain),
    normalizeMhLikePath(apiRootPath, "/api")
  );
}
function buildMhLikeCategoryUrl(config) {
  const options = config || {};
  const categoryPath = String(options.categoryPath || "").replace(/\/+$/, "");
  const pageSegment = normalizeMhLikePath(
    options.pageSegment,
    MH_LIKE_ENDPOINT_PATHS.CATEGORY_PAGE_SEGMENT
  );
  return buildMhLikeRelativeUrl(
    options.baseUrl,
    `${categoryPath}${pageSegment}/${options.page}`
  );
}
function buildMhLikeSearchUrl(config) {
  const options = config || {};
  const searchPath = normalizeMhLikePath(
    options.searchPath,
    MH_LIKE_ENDPOINT_PATHS.SEARCH
  );
  const keyword = encodeURIComponent(
    String(options.keyword == null ? "" : options.keyword)
  );
  return buildMhLikeRelativeUrl(
    options.baseUrl,
    `${searchPath}/${keyword}?page=${options.page}`
  );
}
function buildMhLikeChapterListUrl(config) {
  const options = config || {};
  const chapterListPath = normalizeMhLikePath(
    options.chapterListPath,
    MH_LIKE_ENDPOINT_PATHS.CHAPTER_LIST
  );
  const mode = options.mode == null ? "all" : options.mode;
  const timestamp = options.timestamp == null ? Date.now() : options.timestamp;
  return buildMhLikeRelativeUrl(
    options.baseUrl,
    `${chapterListPath}?mid=${options.mangaId}&mode=${mode}&t=${timestamp}`
  );
}
function buildMhLikeChapterEndpointUrl(config) {
  const options = config || {};
  const chapterPath = normalizeMhLikePath(options.chapterPath, "");
  return buildMhLikeRelativeUrl(
    options.baseUrl,
    `${chapterPath}?m=${options.mangaId}&c=${options.chapterId}`
  );
}
function buildMhLikeChapterInfoUrl(config) {
  const options = config || {};
  return buildMhLikeChapterEndpointUrl({
    baseUrl: options.baseUrl,
    chapterPath: options.chapterPath == null ? MH_LIKE_ENDPOINT_PATHS.CHAPTER_INFO : options.chapterPath,
    mangaId: options.mangaId,
    chapterId: options.chapterId
  });
}
function buildMhLikeChapterContentUrl(config) {
  const options = config || {};
  return buildMhLikeChapterEndpointUrl({
    baseUrl: options.baseUrl,
    chapterPath: options.chapterPath == null ? MH_LIKE_ENDPOINT_PATHS.CHAPTER_CONTENT : options.chapterPath,
    mangaId: options.mangaId,
    chapterId: options.chapterId
  });
}
function parseMhLikeComicCards(root) {
  const result = [];
  if (!root) {
    return result;
  }
  for (let item of root.querySelectorAll(".pb-2")) {
    result.push(
      new Comic({
        id: item.querySelector("a").attributes.href,
        title: item.querySelector("h3").text,
        cover: item.querySelector("img").attributes.src
      })
    );
  }
  return result;
}
function parseMhLikeHomeSections(document, parseComics) {
  const result = [{ title: "近期更新", comics: [], viewMore: null }];
  const recentListRoot = document.querySelector(".pb-unit-md");
  if (recentListRoot) {
    for (let item of recentListRoot.querySelectorAll(".slicarda")) {
      result[0].comics.push(
        new Comic({
          id: item.attributes.href,
          title: item.querySelector("h3").text,
          cover: item.querySelector("img").attributes.src
        })
      );
    }
  }
  const cardlists = document.querySelectorAll(".cardlist");
  const hometitles = document.querySelectorAll(".hometitle");
  for (let i = 0; i < hometitles.length; i += 1) {
    const titleNode = hometitles[i].querySelector("h2");
    result.push({
      title: titleNode.text,
      comics: parseComics(cardlists[i]),
      viewMore: {
        page: "category",
        attributes: {
          category: titleNode.text,
          param: hometitles[i].attributes.href
        }
      }
    });
  }
  return result;
}
function parseMhLikeMaxPage(document) {
  try {
    return parseInt(
      document.querySelectorAll("button.text-small").pop().text.replaceAll("\n", "").replaceAll(" ", ""),
      10
    );
  } catch (_) {
    return 1;
  }
}
function parseMhLikeDetailTags(document) {
  const infos = document.querySelectorAll("div.py-1");
  const tags = { 作者: [], 类型: [], 标签: [] };
  for (let author of infos[0].querySelectorAll("a > span")) {
    let authorName = author.text.trim();
    if (authorName.endsWith(",")) {
      authorName = authorName.slice(0, -1).trim();
    }
    tags["作者"].push(authorName);
  }
  for (let category of infos[1].querySelectorAll("a > span")) {
    let categoryName = category.text.trim();
    if (categoryName.endsWith(",")) {
      categoryName = categoryName.slice(0, -1).trim();
    }
    tags["类型"].push(categoryName);
  }
  for (let tag of infos[2].querySelectorAll("a")) {
    tags["标签"].push(
      tag.text.replace("\n", "").replaceAll(" ", "").replace("#", "")
    );
  }
  return tags;
}
function parseMhLikeRecommendComics(document) {
  const result = [];
  for (let item of document.querySelectorAll("div.cardlist > div.pb-2")) {
    result.push(
      new Comic({
        id: item.querySelector("a").attributes.href,
        title: item.querySelector("h3").text,
        cover: item.querySelector("img").attributes.src
      })
    );
  }
  return result;
}
async function loadMhLikePagedComicsFromUrl(config) {
  const document = await getRuntimeDocument(
    config.requestUrl,
    config.headers,
    config.context
  );
  return {
    comics: config.parseComics(document),
    maxPage: parseMhLikeMaxPage(document)
  };
}
function createMhLikeExploreFeature(config) {
  return {
    title: config.title,
    type: "multiPartPage",
    load: async () => {
      const document = await getRuntimeDocument(
        config.getBaseUrl(),
        config.getHeaders(),
        config.context || "mh_like home"
      );
      return parseMhLikeHomeSections(document, config.parseComics);
    }
  };
}
function createMhLikeCategoryLoadFeature(config) {
  return async (category, params, options, page) => {
    const requestUrl = config.buildRequestUrl ? config.buildRequestUrl({ category, params, options, page }) : buildMhLikeCategoryUrl({
      baseUrl: config.getBaseUrl(),
      categoryPath: params,
      page,
      pageSegment: config.categoryPageSegment
    });
    return loadMhLikePagedComicsFromUrl({
      requestUrl,
      headers: config.getHeaders(),
      parseComics: config.parseComics,
      context: config.context || "mh_like category"
    });
  };
}
function createMhLikeSearchLoadFeature(config) {
  return async (keyword, options, page) => {
    const requestUrl = config.buildRequestUrl ? config.buildRequestUrl({ keyword, options, page }) : buildMhLikeSearchUrl({
      baseUrl: config.getBaseUrl(),
      keyword,
      page,
      searchPath: config.searchPath
    });
    return loadMhLikePagedComicsFromUrl({
      requestUrl,
      headers: config.getHeaders(),
      parseComics: config.parseComics,
      context: config.context || "mh_like search"
    });
  };
}
async function loadMhLikeBaseComicInfo(config) {
  const document = await getRuntimeDocument(
    config.detailUrl,
    config.headers,
    config.context || "mh_like comic detail"
  );
  const title = document.querySelector(".text-xl").text.trim().split("   ")[0];
  const cover = document.querySelector(".object-cover").attributes.src;
  const description = document.querySelector("p.text-medium").text;
  return {
    document,
    title,
    cover,
    description,
    tags: parseMhLikeDetailTags(document),
    recommend: parseMhLikeRecommendComics(document),
    mangaId: document.querySelector("#mangachapters").attributes["data-mid"]
  };
}
function createMhLikeCategoryRequestUrlBuilder(config) {
  const options = config || {};
  return ({ params, page }) => buildMhLikeCategoryUrl({
    baseUrl: options.getBaseUrl(),
    categoryPath: params,
    page,
    pageSegment: options.categoryPageSegment
  });
}
function createMhLikeSearchRequestUrlBuilder(config) {
  const options = config || {};
  return ({ keyword, page }) => buildMhLikeSearchUrl({
    baseUrl: options.getBaseUrl(),
    keyword,
    page,
    searchPath: options.searchPath
  });
}
function createMhLikeChapterRequestUrlBuilders(config) {
  const options = config || {};
  return {
    buildChapterListRequestUrl: ({ mangaId, timestamp, mode }) => buildMhLikeChapterListUrl({
      baseUrl: options.getBaseUrl(),
      mangaId,
      timestamp,
      mode,
      chapterListPath: options.chapterListPath
    }),
    buildChapterInfoRequestUrl: ({ mangaId, chapterId }) => buildMhLikeChapterInfoUrl({
      baseUrl: options.getBaseUrl(),
      mangaId,
      chapterId,
      chapterPath: options.chapterInfoPath
    }),
    buildChapterContentRequestUrl: ({ mangaId, chapterId }) => buildMhLikeChapterContentUrl({
      baseUrl: options.getBaseUrl(),
      mangaId,
      chapterId,
      chapterPath: options.chapterContentPath
    })
  };
}
function createMhLikeExplorePageFeature(config) {
  return createMhLikeExploreFeature(config);
}
function createMhLikeCategoryLoaderFeature(config) {
  return createMhLikeCategoryLoadFeature(config);
}
function createMhLikeSearchLoaderFeature(config) {
  return createMhLikeSearchLoadFeature(config);
}
function loadMhLikeBaseComicInfoFeature(config) {
  return loadMhLikeBaseComicInfo(config);
}

function __publicField(obj, key, value) {
  if (typeof key !== "symbol") key += "";
  if (key in obj) {
    return Object.defineProperty(obj, key, { enumerable: true, configurable: true, writable: true, value });
  }
  return obj[key] = value;
}
