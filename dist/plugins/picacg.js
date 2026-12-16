class Picacg extends ComicSource {
  constructor() {
    super(...arguments);
    __publicField(this, "name", "Picacg");
    __publicField(this, "key", "picacg");
    __publicField(this, "version", "1.0.5");
    __publicField(this, "minAppVersion", "1.0.0");
    __publicField(this, "url", resolvePluginUpdateUrl("picacg.js"));
    __publicField(this, "apiKey", "C69BAF41DA5ABD1FFEDC6D2FEA56B");
    __publicField(this, "_routes", null);
    __publicField(this, "account", {
      reLogin: async () => {
        this.requireLogin(true);
        let account = this.loadData("account");
        if (!Array.isArray(account)) {
          throw new Error("Failed to reLogin: Invalid account data");
        }
        let username = account[0];
        let password = account[1];
        return await this.account.login(username, password);
      },
      login: async (account, pwd) => {
        var _a;
        const request = this.routes.authSignInRequest();
        let res = await Network.post(
          this.buildRequestUrl(request.path),
          this.buildRequestHeaders("POST", request),
          {
            email: account,
            password: pwd
          }
        );
        if (res.status === 200) {
          let json = JSON.parse(res.body);
          if (!((_a = json.data) == null ? void 0 : _a.token)) {
            throw "Failed to get token\nResponse: " + res.body;
          }
          this.saveData("token", json.data.token);
          return "ok";
        }
        throw "Failed to login";
      },
      logout: () => {
        this.deleteData("token");
      },
      registerWebsite: "https://manhuabika.com/pregister/?"
    });
    __publicField(this, "explore", [
      {
        title: "Picacg Random",
        type: "multiPageComicList",
        load: () => this.loadExploreComics(this.routes.randomComicsRequest())
      },
      {
        title: "Picacg Latest",
        type: "multiPageComicList",
        load: (page) => this.loadExploreComics(
          this.routes.latestComicsRequest({ page, sort: "dd" }),
          true
        )
      },
      ...["H24", "D7", "D30"].map((option) => ({
        title: `Picacg ${option}`,
        type: "multiPageComicList",
        load: () => this.loadExploreComics(this.routes.leaderboardRequest({ option }))
      }))
    ]);
    /// 分类页面
    /// 一个漫画源只能有一个分类页面, 也可以没有, 设置为null禁用分类页面
    __publicField(this, "category", {
      /// 标题, 同时为标识符, 不能与其他漫画源的分类页面重复
      title: "Picacg",
      parts: [
        {
          name: "主题",
          type: "fixed",
          categories: [
            "大家都在看",
            "大濕推薦",
            "那年今天",
            "官方都在看",
            "嗶咔漢化",
            "全彩",
            "長篇",
            "同人",
            "短篇",
            "圓神領域",
            "碧藍幻想",
            "CG雜圖",
            "英語 ENG",
            "生肉",
            "純愛",
            "百合花園",
            "耽美花園",
            "偽娘哲學",
            "後宮閃光",
            "扶他樂園",
            "單行本",
            "姐姐系",
            "妹妹系",
            "SM",
            "性轉換",
            "足の恋",
            "人妻",
            "NTR",
            "強暴",
            "非人類",
            "艦隊收藏",
            "Love Live",
            "SAO 刀劍神域",
            "Fate",
            "東方",
            "WEBTOON",
            "禁書目錄",
            "歐美",
            "Cosplay",
            "重口地帶"
          ],
          itemType: "category"
        }
      ],
      enableRankingPage: true
    });
    /// 分类漫画页面, 即点击分类标签后进入的页面
    __publicField(this, "categoryComics", {
      load: async (category, param, options, page) => {
        let type = param != null ? param : "c";
        const request = this.routes.categoryComicsRequest({
          page,
          type,
          category: encodeURIComponent(category),
          sort: options[0]
        });
        let data = await this.requestJson(request, { retry401: true });
        let comics = this.parseComics(data.data.comics.docs);
        return {
          comics,
          maxPage: data.data.comics.pages
        };
      },
      // 提供选项
      optionList: [
        {
          options: [
            "dd-New to old",
            "da-Old to new",
            "ld-Most likes",
            "vd-Most nominated"
          ]
        }
      ],
      ranking: {
        options: ["H24-Day", "D7-Week", "D30-Month"],
        load: async (option, page) => {
          const request = this.routes.leaderboardRequest({ option });
          let data = await this.requestJson(request, { retry401: true });
          let comics = this.parseComics(data.data.comics);
          return {
            comics,
            maxPage: 1
          };
        }
      }
    });
    /// 搜索
    __publicField(this, "search", {
      load: async (keyword, options, page) => {
        const request = this.routes.advancedSearchRequest({ page });
        let data = await this.requestJson(request, {
          method: "POST",
          body: JSON.stringify({ keyword, sort: options[0] }),
          retry401: true
        });
        let comics = this.parseComics(data.data.comics.docs);
        return {
          comics,
          maxPage: data.data.comics.pages
        };
      },
      optionList: [
        {
          options: [
            "dd-New to old",
            "da-Old to new",
            "ld-Most likes",
            "vd-Most nominated"
          ],
          label: "Sort"
        }
      ]
    });
    /// 收藏
    __publicField(this, "favorites", {
      multiFolder: false,
      /// 添加或者删除收藏
      addOrDelFavorite: async (comicId, folderId, isAdding) => {
        const request = this.routes.comicFavoriteRequest({ comicId });
        let res = await Network.post(
          this.buildRequestUrl(request.path),
          this.buildRequestHeaders("POST", request, this.loadData("token")),
          "{}"
        );
        if (res.status === 401) {
          throw `Login expired`;
        }
        if (res.status !== 200) {
          throw "Invalid status code: " + res.status;
        }
        return "ok";
      },
      /// 加载漫画
      loadComics: async (page, folder) => {
        let sort = this.loadSetting("favoriteSort");
        const request = this.routes.userFavoritesRequest({ page, sort });
        let data = await this.requestJson(request, {
          unauthorizedError: "Login expired"
        });
        let comics = this.parseComics(data.data.comics.docs);
        return {
          comics,
          maxPage: data.data.comics.pages
        };
      }
    });
    /// 单个漫画相关
    __publicField(this, "comic", {
      // 加载漫画信息
      loadInfo: async (id) => {
        var _a, _b;
        let infoLoader = async () => {
          const request = this.routes.comicInfoRequest({ comicId: id });
          let data = await this.requestJson(request);
          return data.data.comic;
        };
        let epsLoader = async () => {
          var _a2, _b2, _c, _d, _e, _f;
          let eps2 = /* @__PURE__ */ new Map();
          let j = 1;
          let allEps = [];
          const firstData = await this.requestJson(
            this.routes.comicEpsRequest({
              comicId: id,
              page: 1
            })
          );
          const firstDocs = (_b2 = (_a2 = firstData == null ? void 0 : firstData.data) == null ? void 0 : _a2.eps) == null ? void 0 : _b2.docs;
          if (Array.isArray(firstDocs)) {
            allEps.push(...firstDocs);
          }
          const totalPages = Number((_d = (_c = firstData == null ? void 0 : firstData.data) == null ? void 0 : _c.eps) == null ? void 0 : _d.pages) || 0;
          if (totalPages > 1) {
            const restPages = [];
            for (let page = 2; page <= totalPages; page += 1) {
              restPages.push(page);
            }
            const responses = await mapWithConcurrency(
              restPages,
              6,
              (page) => this.requestJson(
                this.routes.comicEpsRequest({
                  comicId: id,
                  page
                })
              )
            );
            for (const pageData of responses) {
              const docs = (_f = (_e = pageData == null ? void 0 : pageData.data) == null ? void 0 : _e.eps) == null ? void 0 : _f.docs;
              if (Array.isArray(docs)) {
                allEps.push(...docs);
              }
            }
          }
          allEps.sort((a, b) => a.order - b.order);
          allEps.forEach((e) => {
            eps2.set(j.toString(), e.title);
            j++;
          });
          return eps2;
        };
        let relatedLoader = async () => {
          const request = this.routes.comicRecommendationRequest({ comicId: id });
          let data = await this.requestJson(request);
          let comics = this.parseComics(data.data.comics);
          return comics;
        };
        let info, eps, related;
        try {
          [info, eps, related] = await Promise.all([
            infoLoader(),
            epsLoader(),
            relatedLoader()
          ]);
        } catch (e) {
          if (e === "Invalid status code: 401") {
            await this.account.reLogin();
            [info, eps, related] = await Promise.all([
              infoLoader(),
              epsLoader(),
              relatedLoader()
            ]);
          } else {
            throw e;
          }
        }
        let tags = {};
        if (info.author) {
          tags["Author"] = [info.author];
        }
        if (info.chineseTeam) {
          tags["Chinese Team"] = [info.chineseTeam];
        }
        let updateTime = new Date(info.updated_at);
        let formattedDate = updateTime.getFullYear() + "-" + (updateTime.getMonth() + 1) + "-" + updateTime.getDate();
        return new ComicDetails({
          title: info.title,
          cover: info.thumb.fileServer + "/static/" + info.thumb.path,
          description: info.description,
          tags: {
            ...tags,
            Categories: info.categories,
            Tags: info.tags
          },
          chapters: eps,
          isFavorite: (_a = info.isFavourite) != null ? _a : false,
          isLiked: (_b = info.isLiked) != null ? _b : false,
          recommend: related,
          commentCount: info.commentsCount,
          likesCount: info.likesCount,
          uploader: info._creator.name,
          updateTime: formattedDate,
          maxPage: info.pagesCount
        });
      },
      // 获取章节图片
      loadEp: async (comicId, epId) => {
        var _a, _b;
        let images = [];
        const firstData = await this.requestJson(
          this.routes.comicEpPagesRequest({
            comicId,
            epId,
            page: 1
          })
        );
        const appendPages = (data) => {
          var _a2, _b2;
          const docs = (_b2 = (_a2 = data == null ? void 0 : data.data) == null ? void 0 : _a2.pages) == null ? void 0 : _b2.docs;
          if (!Array.isArray(docs)) return;
          docs.forEach((p) => {
            images.push(p.media.fileServer + "/static/" + p.media.path);
          });
        };
        appendPages(firstData);
        const totalPages = Number((_b = (_a = firstData == null ? void 0 : firstData.data) == null ? void 0 : _a.pages) == null ? void 0 : _b.pages) || 0;
        if (totalPages > 1) {
          const restPages = [];
          for (let page = 2; page <= totalPages; page += 1) {
            restPages.push(page);
          }
          const responses = await mapWithConcurrency(
            restPages,
            6,
            (page) => this.requestJson(
              this.routes.comicEpPagesRequest({
                comicId,
                epId,
                page
              })
            )
          );
          for (const pageData of responses) {
            appendPages(pageData);
          }
        }
        return {
          images
        };
      },
      likeComic: async (id, isLike) => {
        const request = this.routes.comicLikeRequest({ comicId: id });
        var res = await Network.post(
          this.buildRequestUrl(request.path),
          this.buildRequestHeaders("POST", request, this.loadData("token")),
          {}
        );
        if (res.status !== 200) {
          throw "Invalid status code: " + res.status;
        }
        return "ok";
      },
      // 加载评论
      loadComments: async (comicId, subId, page, replyTo) => {
        function parseComment(c) {
          var _a;
          return new Comment({
            userName: c._user.name,
            avatar: c._user.avatar ? c._user.avatar.fileServer + "/static/" + c._user.avatar.path : void 0,
            id: c._id,
            content: c.content,
            isLiked: c.isLiked,
            score: (_a = c.likesCount) != null ? _a : 0,
            replyCount: c.commentsCount,
            time: c.created_at
          });
        }
        let comments = [];
        const request = replyTo ? this.routes.commentChildrenRequest({ replyTo, page }) : this.routes.comicCommentsRequest({ comicId, page });
        let data = await this.requestJson(request);
        data.data.comments.docs.forEach((comment) => {
          comments.push(parseComment(comment));
        });
        return {
          comments,
          maxPage: data.data.comments.pages
        };
      },
      // 发送评论, 返回任意值表示成功
      sendComment: async (comicId, subId, content, replyTo) => {
        if (replyTo) {
          const request = this.routes.commentReplyRequest({ replyTo });
          let res = await Network.post(
            this.buildRequestUrl(request.path),
            this.buildRequestHeaders("POST", request, this.loadData("token")),
            JSON.stringify({
              content
            })
          );
          if (res.status !== 200) {
            throw "Invalid status code: " + res.status;
          }
        } else {
          const request = this.routes.comicCommentRequest({ comicId });
          let res = await Network.post(
            this.buildRequestUrl(request.path),
            this.buildRequestHeaders("POST", request, this.loadData("token")),
            JSON.stringify({
              content
            })
          );
          if (res.status !== 200) {
            throw "Invalid status code: " + res.status;
          }
        }
        return "ok";
      },
      likeComment: async (comicId, subId, commentId, isLike) => {
        const request = this.routes.commentLikeRequest({ commentId });
        let res = await Network.post(
          this.buildRequestUrl(request.path),
          this.buildRequestHeaders("POST", request, this.loadData("token")),
          "{}"
        );
        if (res.status !== 200) {
          throw "Invalid status code: " + res.status;
        }
        return "ok";
      },
      onClickTag: (namespace, tag) => {
        return resolvePicacgTagAction(namespace, tag);
      }
    });
    __publicField(this, "settings", {
      base_url: {
        title: "API地址(地址末尾不要添加斜杠)",
        type: "input",
        validator: null,
        default: Picacg.defaultApiUrl
      },
      imageQuality: {
        type: "select",
        title: "Image quality",
        options: [
          {
            value: "original"
          },
          {
            value: "medium"
          },
          {
            value: "low"
          }
        ],
        default: "original"
      },
      appChannel: {
        type: "select",
        title: "App channel",
        options: [
          {
            value: "1"
          },
          {
            value: "2"
          },
          {
            value: "3"
          }
        ],
        default: "3"
      },
      favoriteSort: {
        type: "select",
        title: "Favorite sort",
        options: [
          {
            value: "dd",
            text: "New to old"
          },
          {
            value: "da",
            text: "Old to new"
          }
        ],
        default: "dd"
      }
    });
    __publicField(this, "translation", {
      zh_CN: {
        "Picacg Random": "哔咔随机",
        "Picacg Latest": "哔咔最新",
        "Picacg H24": "哔咔日榜",
        "Picacg D7": "哔咔周榜",
        "Picacg D30": "哔咔月榜",
        "New to old": "新到旧",
        "Old to new": "旧到新",
        "Most likes": "最多喜欢",
        "Most nominated": "最多指名",
        Day: "日",
        Week: "周",
        Month: "月",
        Author: "作者",
        "Chinese Team": "汉化组",
        Categories: "分类",
        Tags: "标签",
        "Image quality": "图片质量",
        "App channel": "分流",
        "Favorite sort": "收藏排序",
        Sort: "排序"
      },
      zh_TW: {
        "Picacg Random": "哔咔隨機",
        "Picacg Latest": "哔咔最新",
        "Picacg H24": "哔咔日榜",
        "Picacg D7": "哔咔周榜",
        "Picacg D30": "哔咔月榜",
        "New to old": "新到舊",
        "Old to new": "舊到新",
        "Most likes": "最多喜歡",
        "Most nominated": "最多指名",
        Day: "日",
        Week: "周",
        Month: "月",
        Author: "作者",
        "Chinese Team": "漢化組",
        Categories: "分類",
        Tags: "標籤",
        "Image quality": "圖片質量",
        "App channel": "分流",
        "Favorite sort": "收藏排序",
        Sort: "排序"
      }
    });
  }
  createSignature(path, nonce, time, method) {
    let data = path + time + nonce + method + this.apiKey;
    let key = "~d}$Q7$eIni=V)9\\RK/P.RM4;9[7|@/CA}b~OW!3?EV`:<>M7pddUBL5n|0/*Cn";
    let s = Convert.encodeUtf8(key);
    let h = Convert.encodeUtf8(data.toLowerCase());
    return Convert.hmacString(s, h, "sha256");
  }
  buildHeaders(method, path, token) {
    let uuid = createUuid();
    let nonce = uuid.replace(/-/g, "");
    let time = ((/* @__PURE__ */ new Date()).getTime() / 1e3).toFixed(0);
    let signature = this.createSignature(
      path,
      nonce,
      time,
      method.toUpperCase()
    );
    return {
      "api-key": "C69BAF41DA5ABD1FFEDC6D2FEA56B",
      accept: "application/vnd.picacomic.com.v1+json",
      "app-channel": this.loadSetting("appChannel"),
      authorization: token != null ? token : "",
      time,
      nonce,
      "app-version": "2.2.1.3.3.4",
      "app-uuid": "defaultUuid",
      "image-quality": this.loadSetting("imageQuality"),
      "app-platform": "android",
      "app-build-version": "45",
      "Content-Type": "application/json; charset=UTF-8",
      "user-agent": "okhttp/3.8.1",
      version: "v1.4.1",
      Host: "picaapi.picacomic.com",
      signature
    };
  }
  get routes() {
    if (!this._routes) {
      this._routes = createPicacgRouteHelpers();
    }
    return this._routes;
  }
  buildRequestUrl(path) {
    return buildPicacgEndpointUrl(this.loadSetting("base_url"), path);
  }
  buildRequestHeaders(method, request, token) {
    return this.buildHeaders(method, request.signaturePath, token);
  }
  parseComic(comic) {
    var _a, _b, _c;
    let tags = [];
    tags.push(...(_a = comic.tags) != null ? _a : []);
    tags.push(...(_b = comic.categories) != null ? _b : []);
    return new Comic({
      id: comic._id,
      title: comic.title,
      subTitle: comic.author,
      cover: comic.thumb.fileServer + "/static/" + comic.thumb.path,
      tags,
      description: `${(_c = comic.totalLikes) != null ? _c : comic.likesCount} likes`,
      maxPage: comic.pagesCount
    });
  }
  parseComics(records) {
    const comics = [];
    records.forEach((comic) => comics.push(this.parseComic(comic)));
    return comics;
  }
  requireLogin(asError = false) {
    if (this.isLogged) return;
    const message = "Not logged in";
    if (asError) throw new Error(message);
    throw message;
  }
  async loadExploreComics(request, useDocs = false) {
    this.requireLogin();
    const data = await this.requestJson(request, { retry401: true });
    const records = useDocs ? data.data.comics.docs : data.data.comics;
    const comics = this.parseComics(records);
    return { comics };
  }
  async requestJson(request, options = {}) {
    const method = options.method || "GET";
    const send = () => {
      const url = this.buildRequestUrl(request.path);
      const headers = this.buildRequestHeaders(
        method,
        request,
        this.loadData("token")
      );
      return method === "POST" ? Network.post(url, headers, options.body) : Network.get(url, headers);
    };
    let response = await send();
    if (options.retry401 && response.status === 401) {
      await this.account.reLogin();
      response = await send();
    } else if (response.status === 401 && options.unauthorizedError) {
      throw options.unauthorizedError;
    }
    if (response.status !== 200) {
      throw "Invalid status code: " + response.status;
    }
    return JSON.parse(response.body);
  }
};
__publicField(Picacg, "defaultApiUrl", "https://picaapi.picacomic.com");
function joinRawQueryEntries(entries) {
  const parts = [];
  for (const entry of entries || []) {
    if (!Array.isArray(entry) || entry.length < 2) continue;
    const [key, value] = entry;
    if (key != null && value != null) parts.push(`${String(key)}=${String(value)}`);
  }
  return parts.join("&");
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
const PICACG_ENDPOINT_PATHS = {
  AUTH_SIGN_IN: "auth/sign-in",
  COMICS: "comics",
  COMICS_RANDOM: "comics/random",
  COMICS_LEADERBOARD: "comics/leaderboard",
  COMICS_ADVANCED_SEARCH: "comics/advanced-search",
  USERS_FAVOURITE: "users/favourite",
  COMMENTS: "comments"
};
const PICACG_RANKING_CATEGORY = "VC";
const PICACG_TAG_NAMESPACES = {
  AUTHOR: "Author",
  CATEGORIES: "Categories"
};
function normalizePicacgBaseUrl(rawValue, fallbackValue) {
  const fallback = typeof fallbackValue === "string" ? String(fallbackValue).trim() : "";
  const raw = typeof rawValue === "string" && rawValue.trim() ? rawValue.trim() : fallback;
  return String(raw || "").replace(/\/+$/, "");
}
function buildPicacgEndpointUrl(baseUrl, endpointPath) {
  const root = normalizePicacgBaseUrl(baseUrl);
  const path = String(endpointPath || "").replace(/^\/+/, "");
  if (!root) {
    return path;
  }
  if (!path) {
    return root;
  }
  return `${root}/${path}`;
}
function buildPicacgQueryString(entries) {
  return joinRawQueryEntries(entries);
}
function buildPicacgPathWithQuery(path, entries) {
  const query = buildPicacgQueryString(entries);
  return query ? `${String(path || "")}?${query}` : String(path || "");
}
function createPicacgRequest(path, signaturePath) {
  const requestPath = String(path || "");
  return {
    path: requestPath,
    signaturePath: signaturePath == null ? requestPath : String(signaturePath || "")
  };
}
function resolvePicacgTagAction(namespace, tag, options) {
  const config = options && typeof options === "object" && !Array.isArray(options) ? options : {};
  const authorNamespace = config.authorNamespace || PICACG_TAG_NAMESPACES.AUTHOR;
  const categoryNamespace = config.categoryNamespace || PICACG_TAG_NAMESPACES.CATEGORIES;
  if (namespace === authorNamespace) {
    return {
      action: "category",
      keyword: tag,
      param: "a"
    };
  }
  if (namespace === categoryNamespace) {
    return {
      action: "category",
      keyword: tag,
      param: "c"
    };
  }
  return {
    action: "search",
    keyword: tag
  };
}
function createPicacgRouteHelpers(options) {
  const config = options && typeof options === "object" && !Array.isArray(options) ? options : {};
  const rankingCategory = config.rankingCategory || PICACG_RANKING_CATEGORY;
  return {
    authSignInRequest: () => createPicacgRequest(PICACG_ENDPOINT_PATHS.AUTH_SIGN_IN),
    randomComicsRequest: () => createPicacgRequest(PICACG_ENDPOINT_PATHS.COMICS_RANDOM),
    latestComicsRequest: ({ page, sort }) => createPicacgRequest(
      buildPicacgPathWithQuery(PICACG_ENDPOINT_PATHS.COMICS, [
        ["page", page],
        ["s", sort]
      ])
    ),
    leaderboardRequest: ({ option, categoryType }) => createPicacgRequest(
      buildPicacgPathWithQuery(PICACG_ENDPOINT_PATHS.COMICS_LEADERBOARD, [
        ["tt", option],
        ["ct", categoryType == null ? rankingCategory : categoryType]
      ])
    ),
    categoryComicsRequest: ({ page, type, category, sort }) => createPicacgRequest(
      buildPicacgPathWithQuery(PICACG_ENDPOINT_PATHS.COMICS, [
        ["page", page],
        [type || "c", category],
        ["s", sort]
      ])
    ),
    advancedSearchRequest: ({ page }) => createPicacgRequest(
      buildPicacgPathWithQuery(PICACG_ENDPOINT_PATHS.COMICS_ADVANCED_SEARCH, [
        ["page", page]
      ])
    ),
    comicFavoriteRequest: ({ comicId }) => createPicacgRequest(
      `${PICACG_ENDPOINT_PATHS.COMICS}/${comicId}/favourite`
    ),
    userFavoritesRequest: ({ page, sort }) => createPicacgRequest(
      buildPicacgPathWithQuery(PICACG_ENDPOINT_PATHS.USERS_FAVOURITE, [
        ["page", page],
        ["s", sort]
      ])
    ),
    comicInfoRequest: ({ comicId }) => createPicacgRequest(`${PICACG_ENDPOINT_PATHS.COMICS}/${comicId}`),
    comicEpsRequest: ({ comicId, page }) => createPicacgRequest(
      buildPicacgPathWithQuery(
        `${PICACG_ENDPOINT_PATHS.COMICS}/${comicId}/eps`,
        [["page", page]]
      )
    ),
    comicRecommendationRequest: ({ comicId }) => createPicacgRequest(
      `${PICACG_ENDPOINT_PATHS.COMICS}/${comicId}/recommendation`
    ),
    comicEpPagesRequest: ({ comicId, epId, page }) => createPicacgRequest(
      buildPicacgPathWithQuery(
        `${PICACG_ENDPOINT_PATHS.COMICS}/${comicId}/order/${epId}/pages`,
        [["page", page]]
      )
    ),
    comicLikeRequest: ({ comicId }) => createPicacgRequest(`${PICACG_ENDPOINT_PATHS.COMICS}/${comicId}/like`),
    commentChildrenRequest: ({ replyTo, page }) => createPicacgRequest(
      buildPicacgPathWithQuery(
        `${PICACG_ENDPOINT_PATHS.COMMENTS}/${replyTo}/childrens`,
        [["page", page]]
      )
    ),
    comicCommentsRequest: ({ comicId, page }) => createPicacgRequest(
      buildPicacgPathWithQuery(
        `${PICACG_ENDPOINT_PATHS.COMICS}/${comicId}/comments`,
        [["page", page]]
      )
    ),
    commentReplyRequest: ({ replyTo }) => createPicacgRequest(
      `${PICACG_ENDPOINT_PATHS.COMMENTS}/${replyTo}`,
      `/${PICACG_ENDPOINT_PATHS.COMMENTS}/${replyTo}`
    ),
    comicCommentRequest: ({ comicId }) => createPicacgRequest(
      `${PICACG_ENDPOINT_PATHS.COMICS}/${comicId}/comments`,
      `/${PICACG_ENDPOINT_PATHS.COMICS}/${comicId}/comments`
    ),
    commentLikeRequest: ({ commentId }) => createPicacgRequest(
      `${PICACG_ENDPOINT_PATHS.COMMENTS}/${commentId}/like`,
      `/${PICACG_ENDPOINT_PATHS.COMMENTS}/${commentId}/like`
    )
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
