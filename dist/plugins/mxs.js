class MXS extends ComicSource {
  constructor() {
    super(...arguments);
    // 漫画源基本信息
    __publicField(this, "name", "漫小肆");
    __publicField(this, "key", "mxs");
    __publicField(this, "version", "1.0.0");
    __publicField(this, "minAppVersion", "1.5.0");
    __publicField(this, "url", resolvePluginUpdateUrl("mxs.js"));
    // 漫画源设置项
    __publicField(this, "settings", {
      // 域名选择功能
      domains: {
        title: "选择域名",
        type: "select",
        options: [
          { value: "https://www.mxshm.top", text: "mxshm.top" },
          { value: "https://www.jjmhw1.top", text: "jjmhw1.top" },
          { value: "https://www.jjmh.top", text: "jjmh.top" },
          { value: "https://www.jjmh.cc", text: "jjmh.cc" },
          { value: "https://www.wzd1.cc", text: "wzd1.cc" },
          { value: "https://www.wzdhm1.cc", text: "wzdhm1.cc" },
          { value: "https://www.ikanwzd.cc", text: "ikanwzd.cc" }
        ],
        default: "https://www.mxshm.top"
      },
      // 域名检测功能
      domainCheck: {
        title: "检测当前域名",
        type: "callback",
        buttonText: "检测",
        callback: () => {
          const currentDomain = this.loadSetting("domains");
          const startTime = Date.now();
          let isCompleted = false;
          const loadingId = UI.showLoading(() => {
            UI.showMessage("检测已取消");
            isCompleted = true;
          });
          setTimeout(() => {
            if (!isCompleted) {
              UI.cancelLoading(loadingId);
              UI.showMessage("❌ 连接超时，可能需要 🚀");
              isCompleted = true;
            }
          }, 1e4);
          Network.get(currentDomain).then((res) => {
            if (isCompleted) return;
            const delay = Date.now() - startTime;
            UI.cancelLoading(loadingId);
            UI.showMessage(`✅ 连接正常，延迟: ${delay}ms`);
            isCompleted = true;
          }).catch(() => {
            if (isCompleted) return;
            UI.cancelLoading(loadingId);
            UI.showMessage("❌ 连接失败，可能需要 🚀");
            isCompleted = true;
          });
        }
      }
    });
    // === 探索页面配置 ===
    __publicField(this, "explore", [
      {
        title: "漫小肆",
        type: "multiPartPage",
        load: async (page) => {
          const doc = await this.fetchDocument(this.baseUrl);
          const updateSection = {
            title: "最近更新",
            comics: this.parseComicList(
              doc.querySelectorAll(".index-manga .mh-item")
            ),
            viewMore: {
              page: "category",
              attributes: { category: "最近更新" }
            }
          };
          const hotSection = {
            title: "热门漫画",
            comics: this.parseHotComicList(
              doc.querySelectorAll(".index-original .index-original-list li")
            ),
            viewMore: {
              page: "category",
              attributes: { category: "排行榜" }
            }
          };
          const endSection = {
            title: "完结优选",
            comics: this.parseComicList(
              doc.querySelectorAll(".box-body .mh-item")
            ),
            viewMore: {
              page: "category",
              attributes: { category: "全部漫画" }
            }
          };
          doc.dispose();
          return [updateSection, hotSection, endSection];
        }
      }
    ]);
    // === 分类页面配置 ===
    __publicField(this, "category", {
      title: "漫小肆",
      parts: [
        {
          name: "推荐",
          type: "fixed",
          categories: ["最近更新", "排行榜", "全部漫画"],
          itemType: "category"
        },
        {
          name: "题材",
          type: "fixed",
          categories: [
            "都市",
            "校园",
            "青春",
            "性感",
            "长腿",
            "多人",
            "御姐",
            "巨乳",
            "新婚",
            "媳妇",
            "暧昧",
            "清纯",
            "调教",
            "少妇",
            "风骚",
            "同居",
            "淫乱",
            "好友",
            "女神",
            "诱惑",
            "偷情",
            "出轨",
            "正妹",
            "家教"
          ],
          itemType: "category"
        }
      ],
      enableRankingPage: false
    });
    // === 分类漫画加载配置 ===
    __publicField(this, "categoryComics", {
      // 加载分类漫画
      load: async (category, param, options, page) => {
        let url;
        if (category === "最近更新") {
          url = `${this.baseUrl}/update?page=${page}`;
        } else if (category === "排行榜") {
          url = `${this.baseUrl}/rank`;
        } else {
          const tag = category !== "全部漫画" ? category : "全部";
          const area = options[0] || "-1";
          const end = options[1] || "-1";
          url = `${this.baseUrl}/booklist?tag=${encodeURIComponent(tag)}&area=${area}&end=${end}&page=${page}`;
        }
        const doc = await this.fetchDocument(url);
        let comics = [];
        if (category === "排行榜") {
          const selectedRank = options[0] || "new";
          const rankMapping = {
            new: "新书榜",
            popular: "人气榜",
            end: "完结榜",
            recommend: "推荐榜"
          };
          const rankLists = doc.querySelectorAll(".mh-list.col3.top-cat li");
          let targetList = null;
          for (let list of rankLists) {
            const titleElem = list.querySelector(".title");
            if (titleElem) {
              const title = titleElem.text.trim();
              if (title === rankMapping[selectedRank]) {
                targetList = list;
                break;
              }
            }
          }
          if (!targetList) {
            doc.dispose();
            throw "未找到对应的排行榜";
          }
          comics = this.parseComicList(
            targetList.querySelectorAll(".mh-item.horizontal, .mh-itme-top")
          );
        } else {
          comics = this.parseComicList(
            doc.querySelectorAll(".mh-list.col7 .mh-item")
          );
        }
        let maxPage = 1;
        if (category !== "排行榜") {
          const pageLinks = doc.querySelectorAll(".pagination a[href*='page=']");
          for (let link of pageLinks) {
            const match = link.attributes.href.match(/page=(\d+)/);
            if (match) {
              const pageNum = parseInt(match[1]);
              if (!isNaN(pageNum) && pageNum > maxPage) {
                maxPage = pageNum;
              }
            }
          }
        }
        doc.dispose();
        return { comics, maxPage };
      },
      // 动态加载分类选项
      optionLoader: async (category, param) => {
        if (category === "最近更新") {
          return [];
        } else if (category === "排行榜") {
          return [
            {
              options: [
                "new-新书榜",
                "popular-人气榜",
                "end-完结榜",
                "recommend-推荐榜"
              ]
            }
          ];
        } else {
          return [
            {
              label: "地区",
              options: ["-全部", "1-韩国", "2-日本", "3-台湾"]
            },
            {
              label: "状态",
              options: ["-全部", "0-连载", "1-完结"]
            }
          ];
        }
      }
    });
    // === 搜索功能配置 ===
    __publicField(this, "search", {
      // 搜索漫画
      load: async (keyword, options, page) => {
        const url = `${this.baseUrl}/search?keyword=${encodeURIComponent(keyword)}`;
        const doc = await this.fetchDocument(url);
        const comics = this.parseComicList(doc.querySelectorAll(".mh-item"));
        doc.dispose();
        return {
          comics,
          maxPage: 1
        };
      },
      enableTagsSuggestions: false
    });
    // === 漫画详情和阅读功能配置 ===
    __publicField(this, "comic", {
      // 加载漫画详情
      loadInfo: async (id) => {
        var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k;
        const url = `${this.baseUrl}/book/${id}`;
        const doc = await this.fetchDocument(url);
        const title = (_b = (_a = doc.querySelector(".info h1")) == null ? void 0 : _a.text) == null ? void 0 : _b.trim();
        let author = "";
        let subTitle = "";
        const subTitleElems = doc.querySelectorAll(".info .subtitle");
        for (let elem of subTitleElems) {
          const text = elem.text;
          if (text.includes("别名："))
            subTitle = text.replace("别名：", "").trim();
          if (text.includes("作者：")) author = text.replace("作者：", "").trim();
        }
        const authors = author ? author.split("&").map((a) => a.trim()).filter((a) => a) : [];
        let status = "";
        let area = "";
        let updateTime = "";
        let clickCount = "";
        const tipElems = doc.querySelectorAll(".info .tip span");
        for (let elem of tipElems) {
          const text = elem.text;
          if (text.includes("状态："))
            status = (_d = (_c = elem.querySelector("span")) == null ? void 0 : _c.text) == null ? void 0 : _d.trim();
          if (text.includes("地区："))
            area = (_f = (_e = elem.querySelector("a")) == null ? void 0 : _e.text) == null ? void 0 : _f.trim();
          if (text.includes("更新时间："))
            updateTime = elem.text.replace("更新时间：", "").trim();
          if (text.includes("点击："))
            clickCount = elem.text.replace("点击：", "").trim();
        }
        const description = (_h = (_g = doc.querySelector(".info .content")) == null ? void 0 : _g.text) == null ? void 0 : _h.trim();
        const tagList = [];
        const tagElems = doc.querySelectorAll(".info .tip a[href*='tag=']");
        for (let elem of tagElems) {
          const tagName = (_i = elem.text) == null ? void 0 : _i.trim();
          if (tagName) tagList.push(tagName);
        }
        const chapters = {};
        const chapterElems = doc.querySelectorAll("#detail-list-select li a");
        for (let elem of chapterElems) {
          const chapterUrl = (_j = elem.attributes) == null ? void 0 : _j.href;
          const chapterTitle = (_k = elem.text) == null ? void 0 : _k.trim();
          if (chapterUrl && chapterTitle) {
            const chapterId = chapterUrl.split("/").pop();
            if (chapterId) chapters[chapterId] = chapterTitle;
          }
        }
        const comments = this.parseCommentList(
          doc.querySelectorAll(".view-comment-main .postlist li.dashed")
        );
        const recommend = this.parseComicList(
          doc.querySelectorAll(".index-manga .mh-item")
        );
        doc.dispose();
        return new ComicDetails({
          title,
          subTitle,
          cover: `${this.baseUrl}/static/upload/book/${id}/cover.jpg`,
          description,
          tags: {
            作者: authors,
            题材: tagList,
            地区: [area],
            状态: [status],
            热度: [`🔥${clickCount}`]
          },
          chapters,
          recommend,
          commentCount: comments.length,
          updateTime,
          url,
          comments
        });
      },
      // 加载章节图片
      loadEp: async (comicId, epId) => {
        var _a;
        const url = `${this.baseUrl}/chapter/${epId}`;
        const doc = await this.fetchDocument(url);
        const images = [];
        const imageElems = doc.querySelectorAll("img.lazy");
        for (let img of imageElems) {
          const src = (_a = img.attributes) == null ? void 0 : _a["data-original"];
          const image = src.replace(/https?:\/\/[^\/]+/, this.baseUrl);
          if (image) images.push(image);
        }
        if (images.length === 0) {
          doc.dispose();
          throw "本章中未找到图片";
        }
        doc.dispose();
        return {
          images
        };
      },
      // 加载评论列表
      loadComments: async (comicId, subId, page, replyTo) => {
        const url = `${this.baseUrl}/book/${comicId}`;
        const doc = await this.fetchDocument(url);
        const comments = this.parseCommentList(
          doc.querySelectorAll(".view-comment-main .postlist li.dashed")
        );
        doc.dispose();
        return {
          comments,
          maxPage: 1
        };
      },
      // 处理标签点击事件
      onClickTag: (namespace, tag) => {
        if (namespace === "作者") {
          return {
            page: "search",
            attributes: {
              keyword: tag
            }
          };
        } else if (namespace === "题材") {
          return {
            page: "category",
            attributes: {
              category: tag
            }
          };
        }
      },
      enableTagsTranslate: false
    });
  }
  // 获取基础URL
  get baseUrl() {
    return this.loadSetting("domains");
  }
  // 解析普通漫画列表
  parseComicList(items) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j;
    const comics = [];
    for (let item of items) {
      const linkElem = item.querySelector("a[href^='/book/']");
      const id = linkElem.attributes.href.split("/").pop();
      const title = (_b = (_a = item.querySelector(".title a")) == null ? void 0 : _a.text) == null ? void 0 : _b.trim();
      const author = (_d = (_c = item.querySelector("span a")) == null ? void 0 : _c.text) == null ? void 0 : _d.trim();
      const description = ((_h = (_g = (_f = (_e = item.querySelector(".chapter")) == null ? void 0 : _e.text) == null ? void 0 : _f.replace(/^更新/, "")) == null ? void 0 : _g.replace(/\s+/g, " ")) == null ? void 0 : _h.trim()) || ((_j = (_i = item.querySelector(".zl")) == null ? void 0 : _i.text) == null ? void 0 : _j.trim());
      if (id && title) {
        comics.push(
          new Comic({
            id,
            title,
            subTitle: author,
            cover: `${this.baseUrl}/static/upload/book/${id}/cover.jpg`,
            description
          })
        );
      }
    }
    return comics;
  }
  // 解析热门漫画列表
  parseHotComicList(items) {
    var _a, _b, _c, _d, _e, _f;
    const comics = [];
    for (let item of items) {
      const linkElem = item.querySelector(".cover a[href^='/book/']");
      const id = linkElem.attributes.href.split("/").pop();
      const title = (_b = (_a = item.querySelector(".info .title a")) == null ? void 0 : _a.text) == null ? void 0 : _b.trim();
      const author = (_d = (_c = item.querySelector(".info .desc")) == null ? void 0 : _c.text) == null ? void 0 : _d.trim();
      const clickCount = (_f = (_e = item.querySelector(".info .subtitle span a")) == null ? void 0 : _e.text) == null ? void 0 : _f.trim();
      const tags = [];
      const tagElems = item.querySelectorAll(".info .tag a");
      for (let tagElem of tagElems) {
        if (tagElem.text) tags.push(tagElem.text.trim());
      }
      if (id && title) {
        comics.push(
          new Comic({
            id,
            title,
            subTitle: author,
            cover: `${this.baseUrl}/static/upload/book/${id}/cover.jpg`,
            tags,
            description: `热度: 🔥${clickCount}`
          })
        );
      }
    }
    return comics;
  }
  // 解析评论列表
  parseCommentList(items) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j;
    const comments = [];
    for (let item of items) {
      const userName = (_b = (_a = item.querySelector(".title")) == null ? void 0 : _a.text) == null ? void 0 : _b.trim();
      const content = (_d = (_c = item.querySelector(".content")) == null ? void 0 : _c.text) == null ? void 0 : _d.trim();
      const time = (_h = (_g = (_f = (_e = item.querySelector(".bottom")) == null ? void 0 : _e.text) == null ? void 0 : _f.match(/\d{4}-\d{2}-\d{2}/)) == null ? void 0 : _g[0]) == null ? void 0 : _h.trim();
      const avatar = (_j = (_i = item.querySelector(".cover img")) == null ? void 0 : _i.attributes) == null ? void 0 : _j.src;
      if (userName && content) {
        comments.push(
          new Comment({
            userName,
            avatar: `${this.baseUrl}${avatar}`,
            content,
            time
          })
        );
      }
    }
    return comments;
  }
  // 执行网络请求并返回HTML文档对象
  async fetchDocument(url) {
    const res = await Network.get(url, {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    });
    if (res.status !== 200) {
      throw `请求失败: ${res.status}`;
    }
    return new HtmlDocument(res.body);
  }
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
