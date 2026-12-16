class JComic extends ComicSource {
  constructor() {
    super(...arguments);
    __publicField(this, "name", "jcomic.net");
    __publicField(this, "key", "jcomic");
    __publicField(this, "version", "1.0.0");
    __publicField(this, "minAppVersion", "1.4.6");
    __publicField(this, "url", resolvePluginUpdateUrl("jcomic.js"));
    __publicField(this, "currentComic", null);
    /// explore
    __publicField(this, "explore", [
      {
        title: "JComic",
        type: "multiPageComicList",
        load: async (page) => {
          if (!page) page = 1;
          const cat = "最近更新";
          const encoded = encodeURI(cat);
          const path = page === 1 ? `/cat/${encoded}` : `/cat/${encoded}/${page}`;
          const url = this._buildUrl(path);
          return await this._loadComicPage(url);
        },
        loadNext(next) {
        }
      }
    ]);
    // 分类列表
    __publicField(this, "category", {
      title: "jcomic.net",
      parts: [
        {
          name: "分類",
          type: "fixed",
          categories: [
            "最近更新",
            "隨機",
            "全彩",
            "長篇",
            "單行本",
            "同人",
            "短篇",
            "Cosplay",
            "歐美",
            "WEBTOON",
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
            "姐姐系",
            "妹妹系",
            "SM",
            "性轉換",
            "足の恋",
            "重口地帶",
            "人妻",
            "NTR",
            "強暴",
            "非人類",
            "艦隊收藏",
            "Love Live",
            "SAO 刀劍神域",
            "Fate",
            "東方",
            "禁書目錄"
          ],
          itemType: "category",
          categoryParams: [
            "最近更新",
            "隨機",
            "全彩",
            "長篇",
            "單行本",
            "同人",
            "短篇",
            "Cosplay",
            "歐美",
            "WEBTOON",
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
            "姐姐系",
            "妹妹系",
            "SM",
            "性轉換",
            "足の恋",
            "重口地帶",
            "人妻",
            "NTR",
            "強暴",
            "非人類",
            "艦隊收藏",
            "Love Live",
            "SAO 刀劍神域",
            "Fate",
            "東方",
            "禁書目錄"
          ]
        }
      ],
      enableRankingPage: false
    });
    __publicField(this, "categoryComics", {
      /**
       * @param category {string}
       * @param param {string}
       * @param options {string[]}
       * @param page {number}
       */
      load: async (category, param, options, page) => {
        if (!page) page = 1;
        const encoded = encodeURI(param);
        const path = page === 1 ? `/cat/${encoded}` : `/cat/${encoded}/${page}`;
        const url = this._buildUrl(path);
        return await this._loadComicPage(url);
      },
      optionList: [],
      ranking: null
    });
    /// 搜索
    __publicField(this, "search", {
      /**
       * @param keyword {string}
       * @param options {string[]}
       * @param page {number}
       */
      load: async (keyword, options, page) => {
        if (!page) page = 1;
        const kw = (keyword || "").trim();
        if (!kw) {
          return { comics: [], maxPage: 1 };
        }
        const encoded = encodeURIComponent(kw);
        const path = page === 1 ? `/search/${encoded}` : `/search/${encoded}/${page}`;
        const url = this._buildUrl(path);
        return await this._loadComicPage(url);
      },
      loadNext: async (keyword, options, next) => {
      },
      optionList: [
        {
          type: "select",
          options: ["0-Default"],
          label: "sort",
          default: null
        }
      ],
      enableTagsSuggestions: false
    });
    /// 单本漫画
    __publicField(this, "comic", {
      /**
       * 载入漫画信息和章节列表
       * @param id {string} - 原始标题字符串
       * @returns {Promise<ComicDetails>}
       */
      loadInfo: async (id) => {
        const encodedId = encodeURI(id);
        const url = this._buildUrl(`/eps/${encodedId}`);
        const resp = await Network.get(url, { referer: JCOMIC_REFERER });
        if (resp.status !== 200) throw new Error(resp.status);
        const doc = new HtmlDocument(resp.body);
        const infoBlock = doc.querySelector("div.row.col-md-6.col-xs-12");
        if (!infoBlock) {
          throw new Error("failed to parse comic info");
        }
        const titleEl = infoBlock.querySelector("p.comic-title");
        const rawTitle = titleEl ? titleEl.text.trim() : id;
        const title = trimTitle(rawTitle);
        let totalPages = 1;
        const pageMatch = /\((\d+)\)/.exec(rawTitle);
        if (pageMatch) {
          totalPages = parseInt(pageMatch[1], 10) || 1;
        }
        const img = infoBlock.querySelector("img.comic-thumb");
        const cover = img ? img.attributes["src"] : "";
        const authorButtons = infoBlock.querySelectorAll(
          'a[href^="/author/"] button'
        );
        const authors = Array.from(authorButtons).map((b) => b.text.trim());
        const catButtons = infoBlock.querySelectorAll('a[href^="/cat/"] button');
        const categories = Array.from(catButtons).map((b) => b.text.trim());
        const dateEl = infoBlock.querySelector("p.comic-date");
        const uploadTime = dateEl ? dateEl.text.trim() : "";
        const allPageLinks = doc.querySelectorAll('a[href^="/page/"]');
        let eps = [];
        allPageLinks.forEach((a) => {
          const href = a.attributes["href"];
          const linkComicId = parseIdFromHref(href);
          if (linkComicId === id) {
            const epId = parseEpIdFromHref(href);
            if (epId) {
              let text = a.text.trim();
              if (!text) {
                const btn = a.querySelector("button");
                if (btn) text = btn.text.trim();
              }
              eps.push({
                id: epId,
                title: text || `第${epId}話`
              });
            }
          }
        });
        const tags = /* @__PURE__ */ new Map();
        if (authors.length) tags.set("authors", authors);
        if (categories.length) tags.set("categories", categories);
        const chapters = /* @__PURE__ */ new Map();
        eps.forEach((ep) => {
          chapters.set(ep.id, ep.title);
        });
        this.currentComic = {
          id,
          title,
          cover,
          authors,
          categories,
          eps
        };
        return new ComicDetails({
          title,
          cover,
          tags,
          chapters,
          maxPage: totalPages,
          thumbnails: [cover],
          uploadTime,
          url,
          recommend: void 0
        });
      },
      /**
       * 载入章节图片
       * @param comicId {string}
       * @param epId {string}
       * @returns {Promise<{images: string[]}>}
       */
      loadEp: async (comicId, epId) => {
        const encodedComicId = encodeURI(comicId);
        let path = `/page/${encodedComicId}`;
        if (epId) {
          path += "/" + encodeURIComponent(epId);
        }
        const url = JCOMIC_BASE + path;
        const resp = await Network.get(url, { referer: JCOMIC_REFERER });
        if (resp.status !== 200) throw new Error(resp.status);
        const doc = new HtmlDocument(resp.body);
        const imgs = doc.querySelectorAll("img.comic-thumb");
        const images = Array.from(imgs).map((img) => img.attributes["src"]);
        return { images };
      },
      onImageLoad: (url, comicId, epId) => {
        return {
          url,
          headers: {
            referer: JCOMIC_REFERER
          }
        };
      },
      onThumbnailLoad: (url) => {
        return {
          url,
          headers: {
            referer: JCOMIC_REFERER
          }
        };
      },
      onClickTag: (namespace, tag) => {
        const keyword = tag;
        return {
          page: "category",
          attributes: {
            category: "分類",
            param: keyword
          }
        };
      },
      link: {
        domains: ["jcomic.net"],
        linkToId: (url) => {
          const reg = /https?:\/\/jcomic\.net\/(?:eps|page)\/([^\/?#]+)(?:\/[^\/?#]+)?/;
          const m = reg.exec(url);
          if (!m) throw new Error("Invalid jcomic url");
          return decodeURIComponent(m[1]);
        }
      }
    });
  }
  _buildUrl(path) {
    if (path.startsWith("http://") || path.startsWith("https://")) return path;
    if (!path.startsWith("/")) path = "/" + path;
    return JCOMIC_BASE + path;
  }
  async _loadComicPage(url) {
    const response = await Network.get(url, { referer: JCOMIC_REFERER });
    if (response.status !== 200) throw new Error(response.status);
    const document = new HtmlDocument(response.body);
    return {
      comics: parseComicList(document),
      maxPage: parseMaxPage(document)
    };
  }
  /**
   * [Optional] init
   */
  init() {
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
const JCOMIC_BASE = "https://jcomic.net";
const JCOMIC_REFERER = JCOMIC_BASE + "/";
function trimTitle(raw) {
  if (!raw) return "";
  const idx = raw.lastIndexOf(" (");
  if (idx > 0) return raw.slice(0, idx).trim();
  return raw.trim();
}
function parseIdFromHref(href) {
  if (!href) return null;
  try {
    const u = href.split("?")[0];
    const parts = u.split("/").filter(Boolean);
    if (parts.length >= 2) {
      return decodeURIComponent(parts[1]);
    }
    return decodeURIComponent(parts[parts.length - 1]);
  } catch (e) {
    return null;
  }
}
function parseEpIdFromHref(href) {
  if (!href) return null;
  const u = href.split("?")[0];
  const parts = u.split("/").filter(Boolean);
  if (parts.length >= 3) {
    return decodeURIComponent(parts[2]);
  }
  return null;
}
function parseComicCard(card) {
  try {
    const link = card.querySelector('a[href^="/eps/"], a[href^="/page/"]');
    if (!link) return null;
    const href = link.attributes["href"];
    const id = parseIdFromHref(href);
    if (!id) return null;
    const img = card.querySelector("img.comic-thumb");
    const cover = img ? img.attributes["src"] : "";
    const titleEl = card.querySelector("p.comic-title");
    const rawTitle = titleEl ? titleEl.text.trim() : id;
    const title = trimTitle(rawTitle);
    const authorButtons = card.querySelectorAll('a[href^="/author/"] button');
    const authors = Array.from(authorButtons).map((b) => b.text.trim());
    const subTitle = authors.join(" ");
    const catButtons = card.querySelectorAll('a[href^="/cat/"] button');
    let tags = [];
    if (catButtons.length) {
      tags = Array.from(catButtons).map((b) => b.text.trim());
    } else {
      const catAnchors = card.querySelectorAll('a[href^="/cat/"]');
      tags = Array.from(catAnchors).map((a) => a.text.trim()).filter(Boolean);
    }
    const dateEl = card.querySelector("p.comic-date");
    const description = dateEl ? dateEl.text.trim() : "";
    return new Comic({
      id,
      title,
      subTitle,
      cover,
      tags,
      language: "zh-Hant",
      description
    });
  } catch (e) {
    return null;
  }
}
function parseMaxPage(doc) {
  const pag = doc.querySelector("ul.pagination");
  if (!pag) return 1;
  const as = pag.querySelectorAll("a");
  let max = 1;
  as.forEach((a) => {
    const t = a.text.trim();
    const n = parseInt(t, 10);
    if (!Number.isNaN(n) && n > max) max = n;
  });
  return max;
}
function parseComicList(doc) {
  const cards = doc.querySelectorAll(
    "div.row.col-lg-4.col-md-6.col-xs-12, div.row.col-md-6.col-xs-12"
  );
  const result = [];
  cards.forEach((card) => {
    const c = parseComicCard(card);
    if (c) result.push(c);
  });
  return result;
}
