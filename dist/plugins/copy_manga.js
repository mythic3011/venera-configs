class CopyManga extends ComicSource {
  constructor() {
    super(...arguments);
    __publicField(this, "name", "拷贝漫画");
    __publicField(this, "key", "copy_manga");
    __publicField(this, "version", "1.4.1");
    __publicField(this, "minAppVersion", "1.6.0");
    __publicField(this, "url", resolvePluginUpdateUrl("copy_manga.js"));
    /// account
    /// set this to null to desable account feature
    __publicField(this, "account", {
      /// login func
      login: async (account, pwd) => {
        let salt = randomInt(1e3, 9999);
        let base64 = Convert.encodeBase64(Convert.encodeUtf8(`${pwd}-${salt}`));
        let res = await Network.post(
          buildCopyLikeEndpointUrl(this.apiUrl, COPY_LIKE_ENDPOINT_PATHS.LOGIN),
          withCopyLikeFormHeaders(this.headers),
          `username=${account}&password=${base64}
&salt=${salt}&authorization=Token+`
        );
        if (res.status === 200) {
          let data = JSON.parse(res.body);
          let token = data.results.token;
          this.saveData("token", token);
          return "ok";
        } else {
          throw `Invalid Status Code ${res.status}`;
        }
      },
      // callback when user log out
      logout: () => {
        this.deleteData("token");
      },
      registerWebsite: null
    });
    /// explore pages
    __publicField(this, "explore", [
      createCopyLikeExploreSectionsFeature({
        title: "拷贝漫画",
        sections: CopyManga.homeSections,
        parseComic: this.baseComicParser,
        context: "copy_manga home",
        getApiUrl: () => this.apiUrl,
        getHeaders: () => this.headers
      })
    ]);
    __publicField(this, "category", {
      title: "拷贝漫画",
      parts: [
        {
          name: "拷贝漫画",
          type: "fixed",
          categories: ["排行"],
          categoryParams: ["ranking"],
          itemType: "category"
        },
        {
          name: "主题",
          type: "fixed",
          categories: Object.keys(CopyManga.category_param_dict),
          categoryParams: Object.values(CopyManga.category_param_dict),
          itemType: "category"
        }
      ]
    });
    __publicField(this, "categoryComics", {
      load: createCopyLikeCategoryLoaderFeature({
        context: "copy_manga category",
        parseComic: this.rankedComicParser,
        getHeaders: () => this.headers,
        buildRequestUrl: createCopyLikeCategoryRequestUrlBuilder({
          getApiUrl: () => this.apiUrl,
          isRankingCategory: (category, param) => category === "排行" || param === "ranking",
          rankingAudienceOptionIndex: 0,
          rankingDateOptionIndex: 1,
          categoryParamMap: CopyManga.category_param_dict,
          themedTopOptionIndex: 0,
          themedOrderingOptionIndex: 1
        })
      }),
      optionList: [
        {
          options: [
            "-全部",
            "japan-日漫",
            "korea-韩漫",
            "west-美漫",
            "finish-已完结"
          ],
          notShowWhen: null,
          showWhen: Object.keys(CopyManga.category_param_dict)
        },
        {
          options: [
            "*datetime_updated-时间倒序",
            "datetime_updated-时间正序",
            "*popular-热度倒序",
            "popular-热度正序"
          ],
          notShowWhen: null,
          showWhen: Object.keys(CopyManga.category_param_dict)
        },
        {
          options: ["male-男频", "female-女频"],
          notShowWhen: null,
          showWhen: ["排行"]
        },
        {
          options: [
            "day-上升最快",
            "week-最近7天",
            "month-最近30天",
            "total-總榜單"
          ],
          notShowWhen: null,
          showWhen: ["排行"]
        }
      ]
    });
    __publicField(this, "search", {
      load: createCopyLikeSearchLoaderFeature({
        context: "copy_manga search",
        parseComic: this.datedComicParser,
        getHeaders: () => this.headers,
        resolveAuthorPathWord: (authorName) => this.author_path_word_dict[authorName],
        buildAuthorRequestUrl: (params) => this.searchRequestUrlBuilders.buildAuthorRequestUrl(params),
        buildKeywordRequestUrl: (params) => this.searchRequestUrlBuilders.buildKeywordRequestUrl(params)
      }),
      optionList: [
        {
          type: "select",
          options: ["-全部", "name-名称", "author-作者", "local-汉化组"],
          label: "搜索选项"
        }
      ]
    });
    __publicField(this, "favorites", {
      multiFolder: false,
      addOrDelFavorite: (comicId, folderId, isAdding) => updateCopyLikeFavorite({
        apiUrl: this.apiUrl,
        comicId,
        isAdding,
        token: this.loadData("token"),
        getHeaders: () => this.headers,
        getRequestId: () => this.getReqID()
      }),
      loadComics: async (page, folder) => {
        let ordering = this.loadSetting("favorites_ordering") || "-datetime_updated";
        var res = await Network.get(
          buildCopyLikeFavoriteComicsUrl({
            apiUrl: this.apiUrl,
            page,
            limit: 30,
            freeType: 1,
            ordering
          }),
          this.headers
        );
        if (res.status === 401) {
          throw COPY_LIKE_LOGIN_EXPIRED;
        }
        assertRuntimeStatus(res, 200, "copy_manga favorites");
        let data = parseRuntimeJsonBody(res, "copy_manga favorites");
        const list = readCopyLikePath(data, ["results", "list"], []);
        const total = readCopyLikePath(data, ["results", "total"], 0);
        return {
          comics: Array.isArray(list) ? list.map(this.datedComicParser) : [],
          maxPage: computeCopyLikeMaxPage(total, 21)
        };
      }
    });
    __publicField(this, "comic", {
      loadInfo: async (id) => {
        let reqId = await this.getReqID();
        let results = await Promise.all([
          Network.get(
            buildCopyLikeComicDetailUrl({
              apiUrl: this.apiUrl,
              id,
              inMainland: true,
              requestId: reqId,
              platform: 3
            }),
            this.headers
          ),
          loadCopyLikeFavoriteStatus({
            apiUrl: this.apiUrl,
            id,
            headers: this.headers
          })
        ]);
        if (results[0].status !== 200) {
          throw copyLikeStatusError(results[0].status);
        }
        let data = JSON.parse(results[0].body).results;
        let comicData = data.comic;
        let title = comicData.name;
        let cover = comicData.cover;
        if (Object.keys(this.author_path_word_dict).length > 100) {
          this.author_path_word_dict = {};
        }
        comicData.author.forEach(
          (author) => this.author_path_word_dict[author.name] = author.path_word
        );
        let chapters = await loadCopyLikeGroupChapters({
          apiUrl: this.apiUrl,
          id,
          groups: data.groups,
          getHeaders: () => this.headers,
          inMainland: true,
          getRequestId: () => this.getReqID(),
          appVersion: APP.version
        });
        const mapDetailTags = createCopyLikeDetailTagMapper({});
        return {
          title,
          cover,
          description: comicData.brief,
          tags: mapDetailTags(comicData),
          chapters,
          isFavorite: results[1],
          subId: comicData.uuid
        };
      },
      loadEp: async (comicId, epId) => loadCopyLikeChapterData({
        apiUrl: this.apiUrl,
        comicId,
        chapterId: epId,
        chapterEndpoint: "chapter2",
        inMainland: true,
        getRequestId: () => this.getReqID(),
        getHeaders: () => this.headers,
        mapResponse: (data) => {
          const chapter = data.results.chapter;
          const urls = chapter.contents.map((entry) => entry.url);
          const images = new Array(urls.length).fill("");
          urls.forEach((url, index) => {
            const hdUrl = url.replace(
              /([./])c\d+x\.[a-zA-Z]+$/,
              `$1c${this.imageQuality}x.webp`
            );
            images[chapter.words[index]] = hdUrl;
          });
          return { images };
        }
      }),
      loadComments: async (comicId, subId, page, replyTo) => {
        const commentQuery = [
          ["comic_id", subId],
          ["limit", 20],
          ["offset", (page - 1) * 20]
        ];
        if (replyTo) {
          commentQuery.push(["reply_id", replyTo]);
          commentQuery.push(["_update", true]);
        }
        const url = buildCopyLikeUrlWithQuery(
          this.apiUrl,
          COPY_LIKE_ENDPOINT_PATHS.COMMENTS,
          commentQuery
        );
        let res = await Network.get(url, this.headers);
        if (res.status !== 200) {
          if (res.status === 210) {
            throw "210：注冊用戶一天可以發5條評論";
          }
          throw copyLikeStatusError(res.status);
        }
        let data = JSON.parse(res.body);
        let total = data.results.total;
        return {
          comments: data.results.list.map((e) => {
            return {
              userName: replyTo ? `${e.user_name}  👉  ${e.parent_user_name}` : e.user_name,
              // 拷贝的回复页并没有楼中楼（所有回复都在一个response中），但会显示谁回复了谁。所以加上👉显示。
              avatar: e.user_avatar,
              content: e.comment,
              time: e.create_at,
              replyCount: e.count,
              id: e.id
            };
          }),
          maxPage: (total - total % 20) / 20 + 1
        };
      },
      sendComment: async (comicId, subId, content, replyTo) => {
        let token = this.loadData("token");
        if (!token) {
          throw "未登录";
        }
        if (!replyTo) {
          replyTo = "";
        }
        let res = await Network.post(
          buildCopyLikeEndpointUrl(
            this.apiUrl,
            COPY_LIKE_ENDPOINT_PATHS.COMMENT_ACTION
          ),
          withCopyLikeFormHeaders(this.headers),
          `comic_id=${subId}&comment=${encodeURIComponent(content)}&reply_id=${replyTo}`
        );
        if (res.status === 401) {
          throw COPY_LIKE_LOGIN_EXPIRED;
        }
        if (res.status !== 200) {
          throw copyLikeStatusError(res.status);
        } else {
          return "ok";
        }
      },
      loadChapterComments: async (comicId, epId, page, replyTo) => {
        const url = buildCopyLikeUrlWithQuery(
          this.apiUrl,
          COPY_LIKE_ENDPOINT_PATHS.ROASTS,
          [
            ["chapter_id", epId],
            ["limit", 20],
            ["offset", (page - 1) * 20]
          ]
        );
        let res = await Network.get(url, this.headers);
        if (res.status !== 200) {
          throw copyLikeStatusError(res.status);
        }
        let data = JSON.parse(res.body);
        let total = data.results.total;
        return {
          comments: data.results.list.map((e) => {
            return {
              userName: e.user_name,
              avatar: e.user_avatar,
              content: e.comment,
              time: e.create_at,
              replyCount: null,
              id: null
            };
          }),
          maxPage: (total - total % 20) / 20 + 1
        };
      },
      sendChapterComment: async (comicId, epId, content, replyTo) => {
        let token = this.loadData("token");
        if (!token) {
          throw "未登录";
        }
        let res = await Network.post(
          buildCopyLikeEndpointUrl(
            this.apiUrl,
            COPY_LIKE_ENDPOINT_PATHS.ROAST_ACTION
          ),
          withCopyLikeFormHeaders(this.headers),
          `chapter_id=${epId}&roast=${encodeURIComponent(content)}`
        );
        if (res.status === 401) {
          throw COPY_LIKE_LOGIN_EXPIRED;
        }
        if (res.status !== 200) {
          if (res.status === 210) {
            throw `210:评论过于频繁或评论内容过短过长`;
          }
          throw copyLikeStatusError(res.status);
        } else {
          return "ok";
        }
      },
      onClickTag: createCopyLikeTagClickActionHandler({})
    });
    __publicField(this, "settings", {
      favorites_ordering: {
        title: "收藏排序方式",
        type: "select",
        options: [
          {
            value: "-datetime_updated",
            text: "更新时间"
          },
          {
            value: "-datetime_modifier",
            text: "收藏时间"
          },
          {
            value: "-datetime_browse",
            text: "阅读时间"
          }
        ],
        default: "-datetime_updated"
      },
      region: {
        title: "CDN线路",
        type: "select",
        options: [
          {
            value: "1",
            text: "大陆线路"
          },
          {
            value: "0",
            text: "海外线路"
          }
        ],
        default: CopyManga.defaultCopyRegion
      },
      image_quality: {
        title: "图片质量",
        type: "select",
        options: [
          {
            value: "800",
            text: "低 (800)"
          },
          {
            value: "1200",
            text: "中 (1200)"
          },
          {
            value: "1500",
            text: "高 (1500)"
          }
        ],
        default: CopyManga.defaultImageQuality
      },
      search_api: {
        title: "搜索方式",
        type: "select",
        options: [
          {
            value: "baseAPI",
            text: "基础API"
          },
          {
            value: "webAPI",
            text: "网页端API"
          }
        ],
        default: "baseAPI"
      },
      base_url: {
        title: "API地址",
        type: "input",
        validator: "^(?!:\\/\\/)(?=.{1,253})([a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\\.)+[a-zA-Z]{2,}$",
        default: CopyManga.defaultApiUrl
      },
      clear_device_info: {
        title: "清除设备信息",
        type: "callback",
        buttonText: "点击清除设备信息",
        callback: () => {
          this.deleteData("_deviceinfo");
          this.deleteData("_device");
          this.deleteData("_pseudoid");
          this.refreshAppApi();
        }
      }
      // version: {
      //     title: "拷贝版本（重启APP生效）",
      //     type: "input",
      //     default: CopyManga.defaultCopyVersion,
      // },
      // platform: {
      //     title: "平台代号（重启APP生效）",
      //     type: "input",
      //     validator: '^\\d+(?:\\.\\d+)*$',
      //     default: CopyManga.defaultCopyPlatform,
      // },
    });
  }
  async getReqID() {
    if (this.copyRegion === "0") {
      return "";
    }
    const reqIdUrl = "https://marketing.aiacgn.com/api/v2/adopr/query3/?format=json&ident=200100001";
    let reqId = "";
    try {
      const response = await Network.get(reqIdUrl, this.headers);
      if (response.status === 200) {
        const data = JSON.parse(response.body);
        reqId = data.results.request_id;
      }
    } catch (e) {
    }
    return reqId;
  }
  get headers() {
    const token = this.loadData("token");
    const secret = "M2FmMDg1OTAzMTEwMzJlZmUwNjYwNTUwYTA1NjNhNTM=";
    const requestSigning = buildCopyLikeRequestSigningMeta(Date.now());
    const sig = buildCopyLikeHmacSignature(secret, requestSigning.ts);
    return {
      "User-Agent": `COPY/3.0.6`,
      source: "copyApp",
      deviceinfo: this.deviceinfo,
      dt: requestSigning.dt,
      platform: "3",
      referer: `com.copymanga.app-3.0.6`,
      version: "3.0.6",
      device: this.device,
      pseudoid: this.pseudoid,
      Accept: "application/json",
      region: this.copyRegion,
      authorization: buildCopyLikeTokenHeader(token),
      umstring: "b4c89ca4104ea9a97750314d791520ac",
      "x-auth-timestamp": requestSigning.ts,
      "x-auth-signature": sig
    };
  }
  get deviceinfo() {
    let info = this.loadData("_deviceinfo");
    if (!info) {
      info = CopyManga.generateDeviceInfo();
      this.saveData("_deviceinfo", info);
    }
    return info;
  }
  get device() {
    let dev = this.loadData("_device");
    if (!dev) {
      dev = CopyManga.generateDevice();
      this.saveData("_device", dev);
    }
    return dev;
  }
  get pseudoid() {
    let pid = this.loadData("_pseudoid");
    if (!pid) {
      pid = CopyManga.generatePseudoid();
      this.saveData("_pseudoid", pid);
    }
    return pid;
  }
  // get copyVersion() {
  //     return this.loadSetting('version')
  // }
  // get copyPlatform()
  // return this.loadSetting('platform')
  // }
  static generateDeviceInfo() {
    return `${randomInt(1e6, 9999999)}V-${randomInt(1e3, 9999)}`;
  }
  static generateDevice() {
    function randCharA() {
      return String.fromCharCode(65 + randomInt(0, 25));
    }
    function randDigit() {
      return String.fromCharCode(48 + randomInt(0, 9));
    }
    return randCharA() + randCharA() + randDigit() + randCharA() + "." + randDigit() + randDigit() + randDigit() + randDigit() + randDigit() + randDigit() + "." + randDigit() + randDigit() + randDigit();
  }
  static generatePseudoid() {
    const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let pseudoid = "";
    for (let i = 0; i < 16; i++) {
      pseudoid += chars.charAt(randomInt(0, chars.length - 1));
    }
    return pseudoid;
  }
  get apiUrl() {
    return buildCopyLikeApiUrl(
      this.loadSetting("base_url"),
      CopyManga.defaultApiUrl
    );
  }
  get copyRegion() {
    return this.loadSetting("region") || this.defaultCopyRegion;
  }
  get imageQuality() {
    return this.loadSetting("image_quality") || this.defaultImageQuality;
  }
  init() {
    this.author_path_word_dict = {};
    this.refreshSearchApi();
    this.refreshAppApi();
  }
  get baseComicParser() {
    return createCopyLikeComicParser({});
  }
  get datedComicParser() {
    return createCopyLikeComicParser({
      includeUpdateDescription: true
    });
  }
  get rankedComicParser() {
    return createCopyLikeComicParser({
      includeUpdateDescription: true,
      includeRankingDescription: true
    });
  }
  get searchRequestUrlBuilders() {
    return createCopyLikeSearchRequestUrlBuilders({
      getApiUrl: () => this.apiUrl,
      authorLimit: 30,
      authorOrdering: "-datetime_updated",
      keywordLimit: 30,
      queryTypeOptionIndex: 0,
      queryTypeDefault: "",
      getKeywordEndpointPath: () => this.loadSetting("search_api") === "webAPI" ? CopyManga.searchApi : COPY_LIKE_ENDPOINT_PATHS.SEARCH_COMIC
    });
  }
  async refreshSearchApi() {
    try {
      let url = "https://www.copy20.com/search";
      let res = await fetch(url);
      if (res.status === 200) {
        let text = await res.text();
        let match = text.match(/const countApi = "([^"]+)"/);
        if (match && match[1]) {
          CopyManga.searchApi = match[1];
        }
      }
    } catch (_) {
    }
  }
  async refreshAppApi() {
    var _a, _b, _c, _d;
    try {
      const url = "https://api.copy-manga.com/api/v3/system/network2?platform=3";
      const res = await fetch(url, { headers: this.headers });
      if (res.status === 200) {
        let data = await res.json();
        const apiHost = (_c = (_b = (_a = data == null ? void 0 : data.results) == null ? void 0 : _a.api) == null ? void 0 : _b[0]) == null ? void 0 : _c[0];
        if (apiHost && ((_d = this.settings) == null ? void 0 : _d.base_url) && typeof this.settings.base_url === "object") {
          this.settings.base_url.default = apiHost;
        }
      }
    } catch (_) {
    }
  }
};
// static defaultCopyVersion = "3.0.6"
// static defaultCopyPlatform = "2"
__publicField(CopyManga, "defaultCopyRegion", "0");
__publicField(CopyManga, "defaultImageQuality", "1500");
__publicField(CopyManga, "defaultApiUrl", "api.copy2000.online");
__publicField(CopyManga, "searchApi", "/api/kb/web/searchb/comics");
__publicField(CopyManga, "homeSections", [
  { title: "推荐", path: ["results", "recComics", "list"] },
  { title: "热门", path: ["results", "hotComics"] },
  { title: "最新", path: ["results", "newComics"] },
  { title: "完结", path: ["results", "finishComics", "list"] },
  { title: "今日排行", path: ["results", "rankDayComics", "list"] },
  { title: "本周排行", path: ["results", "rankWeekComics", "list"] },
  { title: "本月排行", path: ["results", "rankMonthComics", "list"] }
]);
__publicField(CopyManga, "category_param_dict", {
  全部: "",
  愛情: "aiqing",
  歡樂向: "huanlexiang",
  冒險: "maoxian",
  奇幻: "qihuan",
  百合: "baihe",
  校园: "xiaoyuan",
  科幻: "kehuan",
  東方: "dongfang",
  耽美: "danmei",
  生活: "shenghuo",
  格鬥: "gedou",
  轻小说: "qingxiaoshuo",
  悬疑: "xuanyi",
  其他: "qita",
  神鬼: "shengui",
  职场: "zhichang",
  TL: "teenslove",
  萌系: "mengxi",
  治愈: "zhiyu",
  長條: "changtiao",
  四格: "sige",
  节操: "jiecao",
  舰娘: "jianniang",
  竞技: "jingji",
  搞笑: "gaoxiao",
  伪娘: "weiniang",
  热血: "rexue",
  励志: "lizhi",
  性转换: "xingzhuanhuan",
  彩色: "COLOR",
  後宮: "hougong",
  美食: "meishi",
  侦探: "zhentan",
  AA: "aa",
  音乐舞蹈: "yinyuewudao",
  魔幻: "mohuan",
  战争: "zhanzheng",
  历史: "lishi",
  异世界: "yishijie",
  惊悚: "jingsong",
  机战: "jizhan",
  都市: "dushi",
  穿越: "chuanyue",
  恐怖: "kongbu",
  C100: "comiket100",
  重生: "chongsheng",
  C99: "comiket99",
  C101: "comiket101",
  C97: "comiket97",
  C96: "comiket96",
  生存: "shengcun",
  宅系: "zhaixi",
  武侠: "wuxia",
  C98: "C98",
  C95: "comiket95",
  FATE: "fate",
  转生: "zhuansheng",
  無修正: "Uncensored",
  仙侠: "xianxia",
  LoveLive: "loveLive"
});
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
function joinRawQueryEntries(entries) {
  const parts = [];
  for (const entry of entries || []) {
    if (!Array.isArray(entry) || entry.length < 2) continue;
    const [key, value] = entry;
    if (key != null && value != null) parts.push(`${String(key)}=${String(value)}`);
  }
  return parts.join("&");
}
function runtimeGet(url, headers) {
  return Network.get(url, headers);
}
async function getRuntimeJson(url, headers, context) {
  const response = await runtimeGet(url, headers);
  if (typeof assertRuntimeStatus === "function") {
    assertRuntimeStatus(response, 200, context || url);
  }
  return parseRuntimeJsonBody(response, context || url);
}
function parseRuntimeJsonBody(response, context) {
  try {
    return JSON.parse(response.body);
  } catch (_) {
    const suffix = context ? ` (${context})` : "";
    throw `Invalid JSON response${suffix}`;
  }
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
function buildOffsetByPage(page, pageSize) {
  const safePage = Number.isFinite(Number(page)) ? Math.max(1, Number(page)) : 1;
  const safePageSize = Number.isFinite(Number(pageSize)) ? Math.max(1, Number(pageSize)) : 1;
  return (safePage - 1) * safePageSize;
}
function normalizeStarOption(value) {
  return String(value == null ? "" : value).replace("*", "-");
}
function normalizeStarOptions(options) {
  if (!Array.isArray(options)) {
    return [];
  }
  return options.map((option) => normalizeStarOption(option));
}
function unwrapCopyLikeComic(rawComic) {
  if (rawComic && rawComic.comic != null) {
    return rawComic.comic;
  }
  return rawComic || {};
}
function readCopyLikePath(root, path, fallbackValue) {
  if (!Array.isArray(path) || path.length === 0) {
    return root;
  }
  let cursor = root;
  for (const key of path) {
    if (cursor == null || typeof cursor !== "object" || !(key in cursor)) {
      return fallbackValue;
    }
    cursor = cursor[key];
  }
  return cursor;
}
function parseCopyLikeThemeTags(comic) {
  if (!comic || !Array.isArray(comic.theme)) {
    return [];
  }
  return comic.theme.map((item) => item && item.name).filter((name) => name != null);
}
function parseCopyLikePrimaryAuthor(comic) {
  if (!comic || !Array.isArray(comic.author) || comic.author.length === 0) {
    return null;
  }
  return comic.author[0] && comic.author[0].name ? comic.author[0].name : null;
}
function parseCopyLikeAuthorCount(comic) {
  if (!comic || !Array.isArray(comic.author)) {
    return 0;
  }
  return comic.author.length;
}
function formatCopyLikeRankingDescription(sourceComic, author, authorCount) {
  const sort = sourceComic && sourceComic.sort != null ? sourceComic.sort : null;
  if (sort == null) {
    return null;
  }
  const riseSort = sourceComic.rise_sort || 0;
  const popular = Number(sourceComic.popular || 0);
  const trend = riseSort > 0 ? "▲" : riseSort < 0 ? "▽" : "-";
  const authorLine = authorCount > 1 ? `${author} 等${authorCount}位` : author;
  return `${sort} ${trend}
${authorLine}
🔥${(popular / 1e4).toFixed(1)}W`;
}
function computeCopyLikeMaxPage(total, divisor) {
  const base = Number.isFinite(Number(divisor)) && Number(divisor) > 0 ? Number(divisor) : 21;
  const safeTotal = Number.isFinite(Number(total)) ? Number(total) : 0;
  return Math.floor((safeTotal - safeTotal % base) / base) + 1;
}
function createCopyLikeComicParser(options) {
  const settings = options || {};
  return (rawComic) => {
    const comic = unwrapCopyLikeComic(rawComic);
    const author = parseCopyLikePrimaryAuthor(comic);
    const authorCount = parseCopyLikeAuthorCount(comic);
    const result = {
      id: comic.path_word,
      title: comic.name,
      subTitle: author,
      cover: comic.cover,
      tags: parseCopyLikeThemeTags(comic)
    };
    if (settings.includeRankingDescription) {
      const rankingDescription = formatCopyLikeRankingDescription(
        rawComic,
        author,
        authorCount
      );
      if (rankingDescription != null) {
        result.description = rankingDescription;
        return result;
      }
    }
    if (settings.includeUpdateDescription) {
      result.description = comic.datetime_updated;
    }
    if (typeof settings.describe === "function") {
      const described = settings.describe({
        sourceComic: rawComic,
        comic,
        author,
        authorCount
      });
      if (described != null) {
        result.description = described;
      }
    }
    return result;
  };
}
function normalizeCopyLikeBaseUrl(baseUrl, fallbackHost) {
  const fallback = String(fallbackHost || "").trim().replace(/^https?:\/\//i, "").replace(/\/+$/, "");
  let value = String(baseUrl || "").trim();
  if (!value) {
    return fallback;
  }
  value = value.replace(/^https?:\/\//i, "").replace(/\/+$/, "");
  const slashIndex = value.indexOf("/");
  if (slashIndex >= 0) {
    value = value.slice(0, slashIndex);
  }
  return value || fallback;
}
function buildCopyLikeApiUrl(baseUrl, fallbackHost) {
  return `https://${normalizeCopyLikeBaseUrl(baseUrl, fallbackHost)}`;
}
function buildCopyLikeTokenHeader(token) {
  const normalized = token ? ` ${token}` : "";
  return `Token${normalized}`;
}
function buildCopyLikeRequestSigningMeta(nowMs) {
  const now = new Date(nowMs == null ? Date.now() : nowMs);
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  const ts = String(Math.floor(now.getTime() / 1e3));
  return {
    dt: `${year}.${month}.${day}`,
    ts
  };
}
function buildCopyLikeHmacSignature(secretBase64, timestampSeconds) {
  return Convert.hmacString(
    Convert.decodeBase64(secretBase64),
    Convert.encodeUtf8(String(timestampSeconds || "")),
    "sha256"
  );
}
const COPY_LIKE_MULTI_GROUP_MINIMUM_APP_VERSION = "1.3.0";
const COPY_LIKE_LOGIN_EXPIRED = "Login expired";
const COPY_LIKE_RETRY_ERROR = "Retry";
const COPY_LIKE_CHAPTER_RETRY_LIMIT = 5;
const COPY_LIKE_CHAPTER_RATE_LIMIT_STATUS = 210;
const COPY_LIKE_CHAPTER_DEFAULT_WAIT_MS = 2e3;
const COPY_LIKE_CHAPTER_MAX_WAIT_MS = 2e3;
const COPY_LIKE_GROUP_CHAPTER_PAGE_SIZE = 100;
const COPY_LIKE_GROUP_CHAPTER_CONCURRENCY = 6;
function isCopyLikeAppVersionAfter(current, target) {
  const currentArr = current.split(".");
  const targetArr = target.split(".");
  for (let i = 0; i < 3; i++) {
    if (parseInt(currentArr[i]) < parseInt(targetArr[i])) {
      return false;
    }
  }
  return true;
}
function copyLikeStatusError(status) {
  return `Invalid status code: ${status}`;
}
async function loadCopyLikeFavoriteStatus(config) {
  const options = config || {};
  const res = await Network.get(
    buildCopyLikeComicQueryUrl({ apiUrl: options.apiUrl, id: options.id }),
    options.headers
  );
  if (res.status !== 200) {
    throw copyLikeStatusError(res.status);
  }
  return JSON.parse(res.body).results.collect != null;
}
async function updateCopyLikeFavorite(config) {
  const options = config || {};
  const requestId = options.getRequestId ? await options.getRequestId() : void 0;
  const comicData = await Network.get(
    buildCopyLikeComicDetailUrl({
      apiUrl: options.apiUrl,
      id: options.comicId,
      inMainland: true,
      requestId,
      platform: 3
    }),
    options.getHeaders ? options.getHeaders() : options.headers
  );
  if (comicData.status !== 200) {
    throw copyLikeStatusError(comicData.status);
  }
  const comicId = JSON.parse(comicData.body).results.comic.uuid;
  const response = await Network.post(
    buildCopyLikeEndpointUrl(
      options.apiUrl,
      COPY_LIKE_ENDPOINT_PATHS.FAVORITE_COMIC_ACTION
    ),
    withCopyLikeFormHeaders(
      options.getHeaders ? options.getHeaders() : options.headers
    ),
    `comic_id=${comicId}&is_collect=${options.isAdding ? 1 : 0}&authorization=Token+${options.token}`
  );
  if (response.status === 401) throw COPY_LIKE_LOGIN_EXPIRED;
  if (response.status !== 200) {
    throw copyLikeStatusError(response.status);
  }
  return "ok";
}
async function loadCopyLikeGroupChapters(config) {
  const options = config || {};
  const keys = Object.keys(options.groups);
  const result = {};
  const getHeaders = () => options.getHeaders ? options.getHeaders() : options.headers;
  await Promise.all(
    keys.map(async (group) => {
      const groupPath = options.groups[group].path_word;
      const requestId = options.getRequestId ? await options.getRequestId() : void 0;
      let res = await Network.get(
        buildCopyLikeGroupChaptersUrl({
          apiUrl: options.apiUrl,
          id: options.id,
          groupPath,
          limit: COPY_LIKE_GROUP_CHAPTER_PAGE_SIZE,
          offset: 0,
          inMainland: options.inMainland,
          requestId
        }),
        getHeaders()
      );
      if (res.status !== 200) {
        throw copyLikeStatusError(res.status);
      }
      let data = JSON.parse(res.body);
      const eps = /* @__PURE__ */ new Map();
      const append = (rows) => {
        rows.forEach((episode) => eps.set(episode.uuid, episode.name));
      };
      append(data.results.list);
      const maxChapter = Number(data.results.total) || 0;
      const offsets = [];
      for (let offset = COPY_LIKE_GROUP_CHAPTER_PAGE_SIZE; offset < maxChapter; offset += COPY_LIKE_GROUP_CHAPTER_PAGE_SIZE) {
        offsets.push(offset);
      }
      if (offsets.length > 0) {
        const pages = await mapWithConcurrency(
          offsets,
          COPY_LIKE_GROUP_CHAPTER_CONCURRENCY,
          async (offset) => {
            const pageRes = await Network.get(
              buildCopyLikeGroupChaptersUrl({
                apiUrl: options.apiUrl,
                id: options.id,
                groupPath,
                limit: COPY_LIKE_GROUP_CHAPTER_PAGE_SIZE,
                offset
              }),
              getHeaders()
            );
            if (pageRes.status !== 200) {
              throw copyLikeStatusError(pageRes.status);
            }
            return JSON.parse(pageRes.body);
          }
        );
        for (const pageData of pages) {
          const list = pageData && pageData.results && pageData.results.list;
          if (!Array.isArray(list) || list.length === 0) {
            break;
          }
          append(list);
        }
      }
      result[group] = eps;
    })
  );
  if (isCopyLikeAppVersionAfter(
    options.appVersion,
    COPY_LIKE_MULTI_GROUP_MINIMUM_APP_VERSION
  )) {
    const sortedResult = /* @__PURE__ */ new Map();
    for (const key of keys) {
      sortedResult.set(options.groups[key].name, result[key]);
    }
    return sortedResult;
  }
  const merged = /* @__PURE__ */ new Map();
  for (const key of keys) {
    for (const [id, title] of result[key]) merged.set(id, title);
  }
  return merged;
}
async function loadCopyLikeChapterData(config) {
  const options = config || {};
  let attempt = 0;
  while (attempt < COPY_LIKE_CHAPTER_RETRY_LIMIT) {
    try {
      const requestId = options.getRequestId ? await options.getRequestId() : options.requestId;
      const res = await Network.get(
        buildCopyLikeChapterUrl({
          apiUrl: options.apiUrl,
          comicId: options.comicId,
          chapterId: options.chapterId,
          chapterEndpoint: options.chapterEndpoint,
          inMainland: options.inMainland,
          requestId,
          platform: options.platform,
          update: options.update
        }),
        { ...options.getHeaders ? options.getHeaders() : options.headers || {} }
      );
      if (res.status === COPY_LIKE_CHAPTER_RATE_LIMIT_STATUS) {
        let waitTime = COPY_LIKE_CHAPTER_DEFAULT_WAIT_MS;
        try {
          const responseBody = JSON.parse(res.body);
          if (responseBody.message && responseBody.message.includes("Expected available in")) {
            const match = responseBody.message.match(/(\d+)\s*seconds/);
            if (match && match[1]) waitTime = parseInt(match[1]) * 1e3;
          }
        } catch (_) {
          console.log("Unable to parse wait time, using default wait time 40s");
        }
        const boundedWaitMs = Math.min(
          Math.max(0, Number(waitTime) || 0),
          COPY_LIKE_CHAPTER_MAX_WAIT_MS
        );
        console.log(
          `Chapter${options.chapterId} access too frequent, waiting ${boundedWaitMs / 1e3}s`
        );
        await new Promise((resolve) => setTimeout(resolve, boundedWaitMs));
        throw COPY_LIKE_RETRY_ERROR;
      }
      if (res.status !== 200) {
        throw copyLikeStatusError(res.status);
      }
      const data = JSON.parse(res.body);
      return options.mapResponse ? options.mapResponse(data) : data;
    } catch (error) {
      if (error !== COPY_LIKE_RETRY_ERROR) throw error;
      attempt += 1;
      if (attempt >= COPY_LIKE_CHAPTER_RETRY_LIMIT) throw error;
    }
  }
}
const COPY_LIKE_ENDPOINT_PATHS = {
  LOGIN: "/api/v3/login",
  RANKS: "/api/v3/ranks",
  COMICS: "/api/v3/comics",
  SEARCH_COMIC: "/api/v3/search/comic",
  HOME_INDEX: "/api/v3/h5/homeIndex",
  HOME_INDEX_COMICS: "/api/v3/h5/homeIndex/comics",
  FAVORITE_COMICS: "/api/v3/member/collect/comics",
  FAVORITE_COMIC_ACTION: "/api/v3/member/collect/comic",
  COMMENTS: "/api/v3/comments",
  COMMENT_ACTION: "/api/v3/member/comment",
  ROASTS: "/api/v3/roasts",
  ROAST_ACTION: "/api/v3/member/roast",
  COMIC_DETAIL_PREFIX: "/api/v3/comic2/",
  COMIC_GROUP_PREFIX: "/api/v3/comic/"
};
const COPY_LIKE_FORM_URLENCODED_CONTENT_TYPE = "application/x-www-form-urlencoded;charset=utf-8";
function withCopyLikeFormHeaders(headers) {
  return {
    ...headers || {},
    "Content-Type": COPY_LIKE_FORM_URLENCODED_CONTENT_TYPE
  };
}
function buildCopyLikeEndpointUrl(apiUrl, endpointPath) {
  const root = String(apiUrl || "").replace(/\/+$/, "");
  const endpoint = String(endpointPath || "");
  if (!endpoint) {
    return root;
  }
  if (endpoint.startsWith("http://") || endpoint.startsWith("https://")) {
    return endpoint;
  }
  if (endpoint.startsWith("/")) {
    return `${root}${endpoint}`;
  }
  return `${root}/${endpoint}`;
}
function buildCopyLikeQueryString(entries) {
  return joinRawQueryEntries(entries);
}
function buildCopyLikeUrlWithQuery(apiUrl, endpointPath, entries) {
  const url = buildCopyLikeEndpointUrl(apiUrl, endpointPath);
  const query = buildCopyLikeQueryString(entries);
  return query ? `${url}?${query}` : url;
}
function buildCopyLikeRankingUrl(config) {
  const options = config || {};
  return buildCopyLikeUrlWithQuery(options.apiUrl, COPY_LIKE_ENDPOINT_PATHS.RANKS, [
    ["free_type", options.freeType],
    ["limit", options.limit == null ? 30 : options.limit],
    [
      "offset",
      options.offset == null ? buildOffsetByPage(
        options.page,
        options.limit == null ? 30 : options.limit
      ) : options.offset
    ],
    ["_update", options.update == null ? true : options.update],
    ["type", options.type == null ? 1 : options.type],
    ["audience_type", options.audienceType],
    ["region", options.region],
    ["date_type", options.dateType]
  ]);
}
function buildCopyLikeComicsUrl(config) {
  const options = config || {};
  const limit = options.limit == null ? 30 : options.limit;
  return buildCopyLikeUrlWithQuery(
    options.apiUrl,
    options.endpointPath || COPY_LIKE_ENDPOINT_PATHS.COMICS,
    [
      ["free_type", options.freeType],
      ["limit", limit],
      [
        "offset",
        options.offset == null ? buildOffsetByPage(options.page, limit) : options.offset
      ],
      ["ordering", options.ordering],
      ["theme", options.theme],
      ["top", options.top],
      ["author", options.author],
      ["q", options.keyword],
      ["q_type", options.queryType],
      ["platform", options.platform],
      ["_update", options.update]
    ]
  );
}
function buildCopyLikeSearchUrl(config) {
  const options = config || {};
  const limit = options.limit == null ? 20 : options.limit;
  const keyword = options.keyword == null ? "" : encodeURIComponent(String(options.keyword));
  return buildCopyLikeUrlWithQuery(
    options.apiUrl,
    options.endpointPath || COPY_LIKE_ENDPOINT_PATHS.SEARCH_COMIC,
    [
      ["platform", options.platform],
      ["q", keyword],
      ["limit", limit],
      [
        "offset",
        options.offset == null ? buildOffsetByPage(options.page, limit) : options.offset
      ],
      ["free_type", options.freeType],
      ["_update", options.update],
      ["q_type", options.queryType]
    ]
  );
}
function buildCopyLikeHomeIndexComicsUrl(config) {
  const options = config || {};
  const limit = options.limit == null ? 20 : options.limit;
  return buildCopyLikeUrlWithQuery(
    options.apiUrl,
    options.endpointPath || COPY_LIKE_ENDPOINT_PATHS.HOME_INDEX_COMICS,
    [
      ["limit", limit],
      [
        "offset",
        options.offset == null ? buildOffsetByPage(options.page, limit) : options.offset
      ],
      ["top", options.top],
      ["ordering", options.ordering]
    ]
  );
}
function buildCopyLikeFavoriteComicsUrl(config) {
  const options = config || {};
  const limit = options.limit == null ? 30 : options.limit;
  return buildCopyLikeUrlWithQuery(
    options.apiUrl,
    options.endpointPath || COPY_LIKE_ENDPOINT_PATHS.FAVORITE_COMICS,
    [
      ["limit", limit],
      [
        "offset",
        options.offset == null ? buildOffsetByPage(options.page, limit) : options.offset
      ],
      ["free_type", options.freeType],
      ["ordering", options.ordering]
    ]
  );
}
function buildCopyLikeComicDetailUrl(config) {
  const options = config || {};
  return buildCopyLikeUrlWithQuery(
    options.apiUrl,
    `${COPY_LIKE_ENDPOINT_PATHS.COMIC_DETAIL_PREFIX}${options.id}`,
    [
      ["in_mainland", options.inMainland],
      ["request_id", options.requestId],
      ["platform", options.platform]
    ]
  );
}
function buildCopyLikeComicQueryUrl(config) {
  const options = config || {};
  return buildCopyLikeEndpointUrl(
    options.apiUrl,
    `${COPY_LIKE_ENDPOINT_PATHS.COMIC_DETAIL_PREFIX}${options.id}/query`
  );
}
function buildCopyLikeGroupChaptersUrl(config) {
  const options = config || {};
  return buildCopyLikeUrlWithQuery(
    options.apiUrl,
    `${COPY_LIKE_ENDPOINT_PATHS.COMIC_GROUP_PREFIX}${options.id}/group/${options.groupPath}/chapters`,
    [
      ["limit", options.limit == null ? 100 : options.limit],
      ["offset", options.offset == null ? 0 : options.offset],
      ["in_mainland", options.inMainland],
      ["request_id", options.requestId]
    ]
  );
}
function buildCopyLikeChapterUrl(config) {
  const options = config || {};
  const chapterEndpoint = options.chapterEndpoint || "chapter2";
  return buildCopyLikeUrlWithQuery(
    options.apiUrl,
    `${COPY_LIKE_ENDPOINT_PATHS.COMIC_GROUP_PREFIX}${options.comicId}/${chapterEndpoint}/${options.chapterId}`,
    [
      ["in_mainland", options.inMainland],
      ["request_id", options.requestId],
      ["platform", options.platform],
      ["_update", options.update]
    ]
  );
}
function normalizeCopyLikeCategoryParam(category, categoryParamMap, fallbackParam) {
  if (category == null) {
    return fallbackParam;
  }
  const map = categoryParamMap || {};
  return map[category] || "";
}
function parseCopyLikeDetailAuthors(comicData) {
  if (!comicData || !Array.isArray(comicData.author)) {
    return [];
  }
  return comicData.author.map((item) => item && item.name).filter((name) => name != null);
}
function parseCopyLikeDetailTags(comicData) {
  if (!comicData || !Array.isArray(comicData.theme)) {
    return [];
  }
  return comicData.theme.map((item) => item && item.name).filter((name) => name != null);
}
function buildCopyLikeDetailTagMap(comicData, options) {
  const settings = options || {};
  const authorNamespace = settings.authorNamespace || "作者";
  const updateNamespace = settings.updateNamespace || "更新";
  const tagNamespace = settings.tagNamespace || "标签";
  const statusNamespace = settings.statusNamespace || "状态";
  const updateValue = comicData && comicData.datetime_updated ? comicData.datetime_updated : "";
  const statusValue = comicData && comicData.status && comicData.status.display ? comicData.status.display : "";
  return {
    [authorNamespace]: parseCopyLikeDetailAuthors(comicData),
    [updateNamespace]: [updateValue],
    [tagNamespace]: parseCopyLikeDetailTags(comicData),
    [statusNamespace]: [statusValue]
  };
}
function resolveCopyLikeTagAction(namespace, tag, options) {
  const settings = options || {};
  const categoryNamespace = settings.categoryNamespace || "标签";
  const authorNamespace = settings.authorNamespace || "作者";
  const unsupportedError = settings.unsupportedError || "未支持此类Tag检索";
  if (namespace === categoryNamespace) {
    return {
      action: "category",
      keyword: `${tag}`,
      param: null
    };
  }
  if (namespace === authorNamespace) {
    return {
      action: "search",
      keyword: `${namespace}:${tag}`,
      param: null
    };
  }
  throw unsupportedError;
}
function buildCopyLikeHomeSections(payload, sectionDefinitions, parseComic) {
  const result = {};
  for (const section of sectionDefinitions || []) {
    const list = readCopyLikePath(payload, section.path, []);
    result[section.title] = Array.isArray(list) ? list.map(parseComic) : [];
  }
  return result;
}
async function loadCopyLikeHomeSectionsModule(config) {
  const payload = await getRuntimeJson(
    `${config.apiUrl}${config.endpoint || COPY_LIKE_ENDPOINT_PATHS.HOME_INDEX}`,
    config.headers,
    config.context || "copy_like home"
  );
  return buildCopyLikeHomeSections(
    payload,
    config.sections || [],
    config.parseComic
  );
}
async function loadCopyLikeListModule(config) {
  const payload = await getRuntimeJson(
    config.requestUrl,
    config.headers,
    config.context || "copy_like list"
  );
  const list = readCopyLikePath(
    payload,
    config.listPath || ["results", "list"],
    []
  );
  const total = readCopyLikePath(
    payload,
    config.totalPath || ["results", "total"],
    0
  );
  const comics = Array.isArray(list) ? list.map(config.parseComic) : [];
  return {
    comics,
    maxPage: computeCopyLikeMaxPage(total, config.maxPageDivisor || 21)
  };
}
function parseCopyLikeAuthorKeyword(keyword) {
  const value = String(keyword || "");
  if (!value.startsWith("作者:")) {
    return null;
  }
  return value.substring("作者:".length).trim();
}
async function loadCopyLikeSearchModule(config) {
  const authorName = parseCopyLikeAuthorKeyword(config.keyword);
  const pathWord = authorName ? config.resolveAuthorPathWord(authorName) : null;
  const requestUrl = pathWord ? config.buildAuthorRequestUrl({
    pathWord: encodeURIComponent(pathWord),
    page: config.page,
    keyword: config.keyword,
    options: config.options
  }) : config.buildKeywordRequestUrl({
    page: config.page,
    keyword: config.keyword,
    options: config.options
  });
  return loadCopyLikeListModule({
    requestUrl,
    headers: config.headers,
    parseComic: config.parseComic,
    context: config.context || "copy_like search",
    listPath: config.listPath,
    totalPath: config.totalPath,
    maxPageDivisor: config.maxPageDivisor
  });
}
function createCopyLikeExploreFeature(config) {
  return {
    title: config.title,
    type: "singlePageWithMultiPart",
    load: async () => loadCopyLikeHomeSectionsModule({
      apiUrl: config.getApiUrl(),
      headers: config.getHeaders(),
      parseComic: config.parseComic,
      sections: config.sections,
      endpoint: config.endpoint,
      context: config.context
    })
  };
}
function createCopyLikeCategoryLoadFeature(config) {
  return async (category, param, options, page) => {
    const requestUrl = config.buildRequestUrl({
      category,
      param,
      options,
      page
    });
    return loadCopyLikeListModule({
      requestUrl,
      headers: config.getHeaders(),
      parseComic: config.parseComic,
      context: config.context,
      listPath: config.listPath,
      totalPath: config.totalPath,
      maxPageDivisor: config.maxPageDivisor
    });
  };
}
function createCopyLikeSearchLoadFeature(config) {
  return async (keyword, options, page) => loadCopyLikeSearchModule({
    keyword,
    options,
    page,
    headers: config.getHeaders(),
    parseComic: config.parseComic,
    resolveAuthorPathWord: config.resolveAuthorPathWord,
    buildAuthorRequestUrl: config.buildAuthorRequestUrl,
    buildKeywordRequestUrl: config.buildKeywordRequestUrl,
    context: config.context,
    listPath: config.listPath,
    totalPath: config.totalPath,
    maxPageDivisor: config.maxPageDivisor
  });
}
function createCopyLikeCategoryRequestUrlBuilder(config) {
  return ({ category, param, options, page }) => {
    const safeOptions = Array.isArray(options) ? options : [];
    const normalizedOptions = config.normalizeOptions === false ? safeOptions : normalizeStarOptions(safeOptions);
    const apiUrl = config.getApiUrl();
    if (typeof config.isRankingCategory === "function" && config.isRankingCategory(category, param)) {
      return buildCopyLikeRankingUrl({
        apiUrl,
        page,
        limit: config.rankingLimit == null ? 30 : config.rankingLimit,
        freeType: config.rankingFreeType,
        audienceType: config.rankingAudienceOptionIndex == null ? void 0 : safeOptions[config.rankingAudienceOptionIndex],
        region: config.rankingRegionOptionIndex == null ? void 0 : safeOptions[config.rankingRegionOptionIndex],
        dateType: config.rankingDateOptionIndex == null ? void 0 : safeOptions[config.rankingDateOptionIndex]
      });
    }
    if (typeof config.isHomepageCategory === "function" && config.isHomepageCategory(category, param)) {
      return buildCopyLikeHomeIndexComicsUrl({
        apiUrl,
        page,
        limit: config.homepageLimit == null ? 20 : config.homepageLimit,
        top: param,
        ordering: config.homepageOrderingOptionIndex == null ? void 0 : safeOptions[config.homepageOrderingOptionIndex]
      });
    }
    const mappedParam = normalizeCopyLikeCategoryParam(
      category,
      config.categoryParamMap,
      param
    );
    return buildCopyLikeComicsUrl({
      apiUrl,
      page,
      limit: config.themedLimit == null ? 30 : config.themedLimit,
      freeType: config.themedFreeType,
      ordering: config.themedOrderingOptionIndex == null ? void 0 : normalizedOptions[config.themedOrderingOptionIndex],
      theme: mappedParam || "",
      top: config.themedTopOptionIndex == null ? void 0 : normalizedOptions[config.themedTopOptionIndex]
    });
  };
}
function createCopyLikeSearchRequestUrlBuilders(config) {
  return {
    buildAuthorRequestUrl: ({ pathWord, page }) => buildCopyLikeComicsUrl({
      apiUrl: config.getApiUrl(),
      page,
      limit: config.authorLimit == null ? 30 : config.authorLimit,
      ordering: config.authorOrdering || "-datetime_updated",
      author: pathWord
    }),
    buildKeywordRequestUrl: ({ keyword, options, page }) => {
      const safeOptions = Array.isArray(options) ? options : [];
      const queryType = config.queryTypeOptionIndex == null ? config.queryTypeDefault : safeOptions[config.queryTypeOptionIndex] != null ? safeOptions[config.queryTypeOptionIndex] : config.queryTypeDefault;
      return buildCopyLikeSearchUrl({
        apiUrl: config.getApiUrl(),
        endpointPath: typeof config.getKeywordEndpointPath === "function" ? config.getKeywordEndpointPath() : config.keywordEndpointPath,
        page,
        limit: config.keywordLimit == null ? 20 : config.keywordLimit,
        keyword,
        queryType,
        platform: config.keywordPlatform,
        freeType: config.keywordFreeType,
        update: config.keywordUpdate
      });
    }
  };
}
function createCopyLikeDetailTagMapper(config) {
  const settings = config || {};
  return (comicData) => buildCopyLikeDetailTagMap(comicData, settings);
}
function createCopyLikeTagClickActionHandler(config) {
  const settings = config || {};
  return (namespace, tag) => resolveCopyLikeTagAction(namespace, tag, settings);
}
function createCopyLikeExploreSectionsFeature(config) {
  return createCopyLikeExploreFeature({
    title: config.title,
    sections: config.sections,
    endpoint: config.endpoint,
    parseComic: config.parseComic,
    context: config.context,
    getApiUrl: config.getApiUrl,
    getHeaders: config.getHeaders
  });
}
function createCopyLikeCategoryLoaderFeature(config) {
  return createCopyLikeCategoryLoadFeature(config);
}
function createCopyLikeSearchLoaderFeature(config) {
  return createCopyLikeSearchLoadFeature(config);
}

function __publicField(obj, key, value) {
  if (typeof key !== "symbol") key += "";
  if (key in obj) {
    return Object.defineProperty(obj, key, { enumerable: true, configurable: true, writable: true, value });
  }
  return obj[key] = value;
}
