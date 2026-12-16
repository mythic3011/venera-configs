class ManHuaRen extends ComicSource {
  constructor() {
    super(...arguments);
    __publicField(this, "name", "漫画人");
    __publicField(this, "key", "manhuaren");
    __publicField(this, "version", "1.0.0");
    __publicField(this, "minAppVersion", "1.6.0");
    __publicField(this, "url", resolvePluginUpdateUrl("manhuaren.js"));
    // explore page list
    __publicField(this, "explore", [
      {
        title: "漫画人",
        type: "multiPartPage",
        load: async (page) => {
          let url = this.baseUrl + "/";
          let res = await Network.get(url, this._buildHeaders());
          if (res.status !== 200) {
            throw `Invalid status code: ${res.status}`;
          }
          let html = res.body || "";
          let doc = new HtmlDocument(html);
          let parts = [];
          let banner = doc.querySelector(".index-banner");
          if (banner) {
            let comics = [];
            let items = banner.querySelectorAll("li");
            for (let i = 0; i < items.length; i++) {
              let item = items[i];
              let a = item.querySelector("a");
              if (!a) continue;
              let img = item.querySelector("img");
              let href = a.attributes["href"];
              let title = a.attributes["title"];
              let cover = img ? img.attributes["src"] || img.attributes["data-src"] : "";
              if (href) {
                if (!href.startsWith("http")) href = this.baseUrl + href;
                if (cover && !cover.startsWith("http")) {
                  if (cover.startsWith("//")) cover = "https:" + cover;
                  else cover = this.baseUrl + cover;
                }
                comics.push(
                  new Comic({
                    id: href,
                    title: title || "",
                    cover: cover || "",
                    description: ""
                  })
                );
              }
            }
            if (comics.length > 0) {
              parts.push({ title: "热门推荐", comics });
            }
          }
          let lists = doc.querySelectorAll(".manga-list");
          for (let i = 0; i < lists.length; i++) {
            let list = lists[i];
            let titleNode = list.querySelector(".manga-list-title");
            let title = titleNode ? titleNode.text.trim() : "";
            let viewMore = null;
            if (titleNode) {
              let moreNode = titleNode.querySelector("a");
              if (moreNode) {
                let href = moreNode.attributes["href"];
                if (href) {
                  if (!href.startsWith("http")) href = this.baseUrl + href;
                  viewMore = href;
                }
              }
            }
            let comics = [];
            let items = list.querySelectorAll("li");
            for (let j = 0; j < items.length; j++) {
              let item = items[j];
              let a = item.querySelector("a");
              if (!a) continue;
              let href = a.attributes["href"];
              let comicTitle = a.attributes["title"];
              if (!comicTitle) {
                let t = item.querySelector(".manga-list-2-title");
                if (t) comicTitle = t.text.trim();
              }
              let img = item.querySelector("img");
              let cover = img ? img.attributes["data-src"] || img.attributes["src"] : "";
              let tip = item.querySelector(".manga-list-1-tip") || item.querySelector(".manga-list-2-tip");
              let desc = tip ? tip.text.trim() : "";
              let badgeNode = item.querySelector(".manga-list-1-cover-logo-font");
              let badge = badgeNode ? badgeNode.text.trim() : "";
              if (href) {
                if (!href.startsWith("http")) href = this.baseUrl + href;
                if (cover && !cover.startsWith("http")) {
                  if (cover.startsWith("//")) cover = "https:" + cover;
                  else cover = this.baseUrl + cover;
                }
                comics.push(
                  new Comic({
                    id: href,
                    title: comicTitle || "",
                    cover: cover || "",
                    description: desc,
                    tags: badge ? [badge] : []
                  })
                );
              }
            }
            if (comics.length > 0) {
              if (!title) {
                if (comics[0].tags && comics[0].tags.length > 0) {
                  title = comics[0].tags[0];
                } else {
                  title = "漫画列表";
                }
              }
              let part = { title, comics };
              if (viewMore) part.viewMore = viewMore;
              parts.push(part);
            }
          }
          return parts;
        },
        loadNext(next) {
        }
      }
    ]);
    // categories
    __publicField(this, "category", {
      /// title of the category page, used to identify the page, it should be unique
      title: "漫画人",
      parts: [
        {
          // title of the part
          name: "类型",
          // fixed list of categories
          type: "fixed",
          itemType: "category",
          // human readable categories and params mapped in categoryParams
          categories: [
            "全部",
            "热血",
            "恋爱",
            "校园",
            "伪娘",
            "冒险",
            "职场",
            "后宫",
            "治愈",
            "科幻",
            "轻小说",
            "励志",
            "生活",
            "战争",
            "悬疑",
            "推理",
            "搞笑",
            "奇幻",
            "魔法",
            "神鬼",
            "萌系",
            "历史",
            "美食",
            "同人",
            "运动",
            "绅士",
            "机甲",
            "百合"
          ],
          // corresponding params (tag ids). Keep order aligned with `categories` above.
          categoryParams: [
            "",
            // 全部
            "31",
            // 热血
            "26",
            // 恋爱
            "1",
            // 校园
            "5",
            // 伪娘
            "2",
            // 冒险
            "6",
            // 职场
            "8",
            // 后宫
            "9",
            // 治愈
            "25",
            // 科幻
            "156",
            // 轻小说
            "10",
            // 励志
            "11",
            // 生活
            "12",
            // 战争
            "17",
            // 悬疑
            "33",
            // 推理
            "37",
            // 搞笑
            "14",
            // 奇幻
            "15",
            // 魔法
            "20",
            // 神鬼
            "21",
            // 萌系
            "4",
            // 历史
            "7",
            // 美食
            "30",
            // 同人
            "34",
            // 运动
            "36",
            // 绅士
            "40",
            // 机甲
            "3"
            // 百合
          ]
        }
      ],
      // enable ranking page
      enableRankingPage: false
    });
    __publicField(this, "categoryComics", {
      load: async (category, param, options, page) => {
        let tag = param || "";
        let statusOpt = options && options[0] ? options[0].split("-")[0] : "";
        let sortOpt = options && options[1] ? options[1].split("-")[0] : "";
        let path = "manhua-list";
        if (tag) path += `-tag${tag}`;
        if (statusOpt) path += `-${statusOpt}`;
        if (sortOpt) path += `-${sortOpt}`;
        let url = `${this.baseUrl}/${path}/dm5.ashx`;
        let pageIndex = Math.max(0, parseInt(page) || 1);
        let pageSize = 21;
        let statusNum = 0;
        if (statusOpt && statusOpt.startsWith("st")) {
          let m = statusOpt.match(/st(\d+)/);
          if (m) statusNum = parseInt(m[1]);
        }
        let sortNum = 0;
        if (sortOpt && sortOpt.startsWith("s")) {
          let m = sortOpt.match(/s(\d+)/);
          if (m) sortNum = parseInt(m[1]);
        }
        let tagId = tag && tag.length > 0 ? tag : "0";
        let body = `action=getclasscomics&pageindex=${pageIndex}&pagesize=${pageSize}&categoryid=0&tagid=${encodeURIComponent(tagId)}&status=${statusNum}&usergroup=0&pay=-1&areaid=0&sort=${sortNum}&iscopyright=0`;
        let categoryHeaders = {
          accept: "application/json, text/javascript, */*; q=0.01",
          "accept-encoding": "gzip, deflate, br, zstd",
          "accept-language": "zh-CN,zh;q=0.9,en;q=0.8",
          "cache-control": "no-cache",
          connection: "keep-alive",
          "content-type": "application/x-www-form-urlencoded; charset=UTF-8",
          host: "www.manhuaren.com",
          origin: this.baseUrl,
          pragma: "no-cache",
          referer: `${this.baseUrl}/${path}/`,
          "sec-fetch-dest": "empty",
          "sec-fetch-mode": "cors",
          "sec-fetch-site": "same-origin",
          "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1",
          "x-requested-with": "XMLHttpRequest"
        };
        let res = await Network.post(url, categoryHeaders, body);
        if (res.status !== 200) {
          throw `加载分类漫画失败: ${res.status}`;
        }
        let data = {};
        try {
          data = JSON.parse(res.body || "{}");
        } catch (e) {
          throw "解析分类返回数据失败";
        }
        let items = data.UpdateComicItems || [];
        let comics = items.map((it) => {
          let id = it.UrlKey ? `/${it.UrlKey}/` : it.ID ? `/m${it.ID}/` : "";
          let cover = it.ShowPicUrlB || it.ShowConver || "";
          if (cover && cover.startsWith("//")) cover = "https:" + cover;
          if (cover && !cover.startsWith("http")) cover = this.baseUrl + cover;
          let tags = [];
          if (it.Author && Array.isArray(it.Author)) tags = it.Author.slice(0, 3);
          return new Comic({
            id,
            title: it.Title,
            cover,
            description: it.Content || "",
            tags
          });
        });
        let perPage = items.length || 20;
        let total = data.Count || 0;
        let maxPage = perPage > 0 ? Math.max(1, Math.ceil(total / perPage)) : comics.length > 0 ? page + 1 : page;
        return {
          comics,
          maxPage: maxPage + 1
        };
      },
      // provide options for category comic loading: status and sort
      optionList: [
        {
          type: "select",
          label: "状态",
          options: ["st0-全部", "st1-连载", "st2-已完结"],
          default: "st0"
        },
        {
          type: "select",
          label: "排序",
          options: ["s2-最近更新", "s10-人气最旺", "s18-最近上架"],
          default: "s2"
        }
      ]
    });
    /// search related
    __publicField(this, "search", {
      /**
       * load search result
       * @param keyword {string}
       * @param options {string[]} - options from optionList
       * @param page {number}
       * @returns {Promise<{comics: Comic[], maxPage: number}>}
       */
      load: async (keyword, options, page) => {
        var _a, _b, _c, _d, _e, _f;
        let url = `${this.baseUrl}/search?title=${encodeURIComponent(keyword)}&language=1&page=${page}`;
        let res = await Network.get(url, this._buildHeaders());
        if (res.status !== 200) {
          throw `Search failed: ${res.status}`;
        }
        let doc = new HtmlDocument(res.body);
        let comics = [];
        let list = doc.querySelectorAll(".book-list > li");
        for (let item of list) {
          let link = item.querySelector(".book-list-info > a");
          let href = link == null ? void 0 : link.attributes["href"];
          if (!href) continue;
          if (!href.startsWith("http")) {
            href = this.baseUrl + href;
          }
          let title = (_b = (_a = item.querySelector(".book-list-info-title")) == null ? void 0 : _a.text) == null ? void 0 : _b.trim();
          let coverEl = item.querySelector(".book-list-cover-img");
          let cover = coverEl == null ? void 0 : coverEl.attributes["src"];
          if (cover) {
            if (cover.startsWith("//")) cover = "https:" + cover;
            else if (!cover.startsWith("http")) cover = this.baseUrl + cover;
          }
          let desc = (_d = (_c = item.querySelector(".book-list-info-desc")) == null ? void 0 : _c.text) == null ? void 0 : _d.trim();
          let tags = [];
          let tagEls = item.querySelectorAll(".book-list-info-bottom-item");
          for (let t of tagEls) {
            tags.push(t.text.trim());
          }
          let status = (_f = (_e = item.querySelector(".book-list-info-bottom-right-font")) == null ? void 0 : _e.text) == null ? void 0 : _f.trim();
          if (status) tags.push(status);
          comics.push(
            new Comic({
              id: href,
              title,
              cover,
              description: desc,
              tags
            })
          );
        }
        let maxPage = comics.length > 0 ? page + 1 : page;
        return {
          comics,
          maxPage
        };
      },
      optionList: [],
      enableTagsSuggestions: false
    });
    /// single comic related
    __publicField(this, "comic", {
      /**
       * load comic info
       * @param id {string}
       * @returns {Promise<ComicDetails>}
       */
      loadInfo: async (id) => {
        var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l, _m, _n, _o, _p, _q, _r, _s, _t, _u, _v, _w, _x, _y, _z;
        if (!id || typeof id !== "string") {
          throw "ID不能为空";
        }
        let targetUrl = id;
        if (!targetUrl.startsWith("http")) {
          if (targetUrl.startsWith("/")) targetUrl = this.baseUrl + targetUrl;
          else targetUrl = this.baseUrl + "/" + targetUrl;
        }
        let res = await Network.get(targetUrl, this._buildHeaders());
        if (res.status !== 200) {
          throw `请求失败，状态码: ${res.status}，URL: ${targetUrl}`;
        }
        let html = res.body || "";
        this.comic.id = id;
        let toAbsUrl = (value) => {
          if (!value) return "";
          let trimmed = value.trim();
          if (trimmed.startsWith("http")) return trimmed;
          if (trimmed.startsWith("//")) return "https:" + trimmed;
          if (trimmed.startsWith("/")) return this.baseUrl + trimmed;
          return this.baseUrl + "/" + trimmed;
        };
        let doc = new HtmlDocument(html);
        let title = ((_b = (_a = doc.querySelector("p.detail-main-info-title")) == null ? void 0 : _a.text) == null ? void 0 : _b.trim()) || ((_d = (_c = doc.querySelector("span.normal-top-title")) == null ? void 0 : _c.text) == null ? void 0 : _d.trim()) || ((_g = (_f = (_e = doc.querySelector("title")) == null ? void 0 : _e.text) == null ? void 0 : _f.trim()) == null ? void 0 : _g.replace(/漫画.*$/i, "")) || "未知标题";
        let coverEl = doc.querySelector(".detail-main-cover img") || doc.querySelector(".detail-main-cover .cover-img img");
        let cover = toAbsUrl(
          ((_h = coverEl == null ? void 0 : coverEl.attributes) == null ? void 0 : _h.src) || ((_i = coverEl == null ? void 0 : coverEl.attributes) == null ? void 0 : _i["data-src"]) || ""
        );
        let authorContainer = doc.querySelector(".detail-main-info-author");
        let author = "未知作者";
        if (authorContainer) {
          let authors = [];
          let links = authorContainer.querySelectorAll("a") || [];
          for (let i = 0; i < links.length; i++) {
            let text = (_j = links[i].text) == null ? void 0 : _j.trim();
            if (text) authors.push(text);
          }
          if (authors.length > 0) {
            author = authors.join("，");
          } else {
            let raw = (_k = authorContainer.text) == null ? void 0 : _k.replace(/作者[:：]/, "").trim();
            if (raw) author = raw;
          }
        } else {
          let metaAuthor = (_m = (_l = doc.querySelector('meta[name="Author"]')) == null ? void 0 : _l.attributes) == null ? void 0 : _m.content;
          if (metaAuthor) {
            author = metaAuthor.includes(":") ? metaAuthor.split(":").pop().trim() : metaAuthor.trim();
          }
        }
        let status = ((_o = (_n = doc.querySelector(".detail-list-title-1")) == null ? void 0 : _n.text) == null ? void 0 : _o.trim()) || "未知状态";
        let descriptionEl = doc.querySelector(".detail-desc");
        let description = ((_p = descriptionEl == null ? void 0 : descriptionEl.text) == null ? void 0 : _p.trim()) || "";
        if (!description) {
          description = ((_r = (_q = doc.querySelector('meta[name="Description"]')) == null ? void 0 : _q.attributes) == null ? void 0 : _r.content) || "";
        }
        let tags = [];
        let tagElements = doc.querySelectorAll(".detail-main-info-class a") || [];
        for (let i = 0; i < tagElements.length; i++) {
          let tagText = (_s = tagElements[i].text) == null ? void 0 : _s.trim();
          if (tagText) tags.push(tagText);
        }
        let updateTime = ((_u = (_t = doc.querySelector(".detail-list-title-3")) == null ? void 0 : _t.text) == null ? void 0 : _u.trim()) || "";
        let starValue = null;
        let starElement = doc.querySelector(".detail-main-info-star");
        if (starElement && starElement.attributes && starElement.attributes["class"]) {
          let starClass = starElement.attributes["class"];
          let match = starClass.match(/star-(\d+)/i);
          if (match && match[1]) {
            let num = parseInt(match[1], 10);
            if (!isNaN(num)) {
              starValue = num;
            }
          }
        }
        let chapters = /* @__PURE__ */ new Map();
        let selectorItems = doc.querySelectorAll(
          ".detail-selector .detail-selector-item"
        );
        if (selectorItems.length > 0) {
          for (let item of selectorItems) {
            let groupName = (_v = item.text) == null ? void 0 : _v.trim();
            if (!groupName || groupName.includes("评论")) continue;
            let onclick = item.attributes["onclick"];
            let listId = null;
            if (onclick) {
              let match = onclick.match(/titleSelect\(.*?,.*?, *['"](.*?)['"]\)/);
              if (match) {
                listId = match[1];
              }
            }
            if (listId) {
              let listEl = doc.getElementById(listId);
              if (listEl) {
                let groupChapters = /* @__PURE__ */ new Map();
                let links = listEl.querySelectorAll("a.chapteritem");
                for (let link of links) {
                  let href = link.attributes["href"];
                  let title2 = ((_w = link.text) == null ? void 0 : _w.trim()) || ((_x = link.attributes["title"]) == null ? void 0 : _x.trim());
                  if (href && title2) {
                    if (!href.startsWith("http")) href = toAbsUrl(href);
                    groupChapters.set(href, title2);
                  }
                }
                if (groupChapters.size > 0) {
                  chapters.set(groupName, groupChapters);
                }
              }
            }
          }
        }
        if (chapters.size === 0) {
          let groupChapters = /* @__PURE__ */ new Map();
          let links = doc.querySelectorAll("a.chapteritem");
          for (let link of links) {
            let href = link.attributes["href"];
            let title2 = ((_y = link.text) == null ? void 0 : _y.trim()) || ((_z = link.attributes["title"]) == null ? void 0 : _z.trim());
            if (href && title2) {
              if (!href.startsWith("http")) href = toAbsUrl(href);
              groupChapters.set(href, title2);
            }
          }
          if (groupChapters.size > 0) {
            chapters.set("连载", groupChapters);
          }
        }
        let parseRecommends = (htmlContent) => {
          let recs = [];
          let recPattern = /<li[^>]*class=["'][^"']*(?:list-comic|rec|recommend)[^"']*["'][^>]*>[\s\S]*?<a[^>]*href=["']([^"']+)["'][^>]*>[\s\S]*?<img[^>]*src=["']([^"']+)["'][^>]*>[^<]*<\/a>[\s\S]*?<a[^>]*>\s*([^<]+)\s*<\/a>/gi;
          let m;
          let count = 0;
          while ((m = recPattern.exec(htmlContent)) !== null && count < 12) {
            let url = m[1];
            let cover2 = m[2];
            let titleText = (m[3] || "").trim();
            if (!url || !titleText) continue;
            if (!url.startsWith("http")) url = toAbsUrl(url);
            if (cover2 && !cover2.startsWith("http")) cover2 = toAbsUrl(cover2);
            recs.push(new Comic({ id: url, title: titleText, cover: cover2 }));
            count++;
          }
          return recs;
        };
        let recommends = parseRecommends(html);
        let midMatch = html.match(/mid["\s:]*(\d+)/i) || html.match(/var mid = (\d+)/i) || html.match(/mid=(\d+)/i) || html.match(/var DM5_MID = (\d+)/i) || html.match(/var COMIC_MID=(\d+)/i);
        if (midMatch) {
          this.comic.mid = parseInt(midMatch[1]);
        }
        return new ComicDetails({
          title,
          cover,
          description: description || "暂无描述",
          tags: {
            作者: [author || "未知作者"],
            状态: [status || "未知状态"],
            标签: tags
          },
          chapters,
          recommend: recommends,
          updateTime,
          stars: starValue,
          subId: this.comic.mid ? this.comic.mid.toString() : "73225"
        });
      },
      /**
       * load images of a chapter
       * @param comicId {string}
       * @param epId {string?}
       * @returns {Promise<{images: string[]}>}
       */
      loadEp: async (comicId, epId) => {
        let url = `${epId}/`;
        let res = await Network.get(url, this._buildHeaders());
        if (res.status !== 200)
          throw new Error("获取章节内容失败: " + res.status);
        let html = res.body;
        let document = new HtmlDocument(html);
        let scripts = document.querySelectorAll("script");
        let script = null;
        for (let s of scripts) {
          if (s.innerHTML.includes("eval(function(p,a,c,k,e,d)")) {
            script = s.innerHTML;
            break;
          }
        }
        if (!script) throw "无法显示付费内容/章节不存在";
        let pStart = script.indexOf("}('") + 3;
        let boundaryMatch = script.substring(pStart).match(/',(\d+),(\d+),'/);
        if (!boundaryMatch) throw new Error("无法解析脚本参数边界");
        let boundaryIndex = boundaryMatch.index + pStart;
        let rawP = script.substring(pStart, boundaryIndex);
        let a = parseInt(boundaryMatch[1]);
        let c = parseInt(boundaryMatch[2]);
        let kContentStart = boundaryIndex + boundaryMatch[0].length;
        let kEnd = script.indexOf("'.split", kContentStart);
        let rawK = script.substring(kContentStart, kEnd);
        let dict = rawK.split("|");
        let decrypt = (p, a2, c2, k) => {
          let e = (c3) => (c3 < a2 ? "" : e(parseInt(c3 / a2))) + ((c3 = c3 % a2) > 35 ? String.fromCharCode(c3 + 29) : c3.toString(36));
          let d = {};
          while (c2--) d[e(c2)] = k[c2] || e(c2);
          return p.replace(/\b\w+\b/g, (w) => d[w] || w);
        };
        let decrypted = decrypt(rawP, a, c, dict);
        let arrayMatch = decrypted.match(/\[(.*?)\]/);
        if (!arrayMatch) throw new Error("无法从解密后的脚本中提取图片数组");
        let arrayContent = arrayMatch[1];
        let images = arrayContent.split(",").map((item) => {
          return item.trim().replace(/^\\?['"]|\\?['"]$/g, "");
        }).filter((url2) => url2 && url2.startsWith("http"));
        return { images };
      },
      /**
       * [Optional] provide configs for an image loading
       * @param url
       * @param comicId
       * @param epId
       * @returns {ImageLoadingConfig | Promise<ImageLoadingConfig>}
       */
      onImageLoad: (url, comicId, epId) => {
        let referer = "";
        if (epId && typeof epId === "string") {
          if (!epId.startsWith("http")) {
            referer = this.baseUrl + epId;
          } else {
            referer = epId;
          }
        } else {
          referer = this.baseUrl + "/";
        }
        return {
          headers: this._buildImageHeaders(url, referer)
        };
      },
      /**
       * [Optional] provide configs for a thumbnail loading
       * @param url {string}
       * @returns {ImageLoadingConfig | Promise<ImageLoadingConfig>}
       *
       * `ImageLoadingConfig.modifyImage` and `ImageLoadingConfig.onLoadFailed` will be ignored.
       * They are not supported for thumbnails.
       */
      onThumbnailLoad: (url) => {
        return {
          headers: this._buildImageHeaders(url, this.baseUrl + "/")
        };
      },
      /**
       * [Optional] like or unlike a comic
       * @param id {string}
       * @param isLike {boolean} - true for like, false for unlike
       * @returns {Promise<void>}
       */
      likeComic: async (id, isLike) => {
      },
      /**
       * [Optional] load comments
       *
       * Since app version 1.0.6, rich text is supported in comments.
       * Following html tags are supported: ['a', 'b', 'i', 'u', 's', 'br', 'span', 'img'].
       * span tag supports style attribute, but only support font-weight, font-style, text-decoration.
       * All images will be placed at the end of the comment.
       * Auto link detection is enabled, but only http/https links are supported.
       * @param comicId {string}
       * @param subId {string?} - ComicDetails.subId
       * @param page {number}
       * @param replyTo {string?} - commentId to reply, not null when reply to a comment
       * @returns {Promise<{comments: Comment[], maxPage: number?}>}
       */
      loadComments: async (comicId, subId, page, replyTo) => {
        if (!subId) {
          throw new Error("漫画ID未找到，无法加载评论");
        }
        let requestPage = page;
        let targetCommentId = null;
        if (replyTo) {
          let parts = replyTo.split("//");
          targetCommentId = parts[0];
          requestPage = parseInt(parts[1]);
        }
        let url = `${this.baseUrl}/manhua-${comicId}/pagerdata.ashx`;
        let params = {
          d: Date.now(),
          pageindex: requestPage - 1,
          pagesize: 767,
          mid: subId,
          t: 4
        };
        let query = Object.keys(params).map((k) => `${k}=${encodeURIComponent(params[k])}`).join("&");
        url += "?" + query;
        let headers = this._buildCommentHeaders(
          `${this.baseUrl}/manhua-${comicId}/`,
          null,
          true
        );
        let res = await Network.get(url, headers);
        if (res.status !== 200) {
          throw new Error(`加载评论失败，状态码: ${res.status}`);
        }
        let data = JSON.parse(res.body);
        return this._parseComments(data, page, targetCommentId, replyTo);
      },
      /**
       * load chapter comments
       * @param comicId {string}
       * @param epId {string}
       * @param page {number}
       * @param replyTo {string?}
       * @returns {Promise<{comments: Comment[], maxPage: number}>}
       */
      loadChapterComments: async (comicId, epId, page, replyTo) => {
        let cidMatch = epId.match(/m(\d+)/);
        let cid = cidMatch ? cidMatch[1] : null;
        if (!cid) {
          let match = epId.match(/(\d+)\/?$/);
          if (match) cid = match[1];
        }
        if (!cid) return { comments: [], maxPage: page };
        let requestPage = page;
        let targetCommentId = null;
        if (replyTo) {
          let parts = replyTo.split("//");
          targetCommentId = parts[0];
          requestPage = parseInt(parts[1]);
        }
        let pageSize = 20;
        let url = `https://www.manhuaren.com/showcomment/pagerdata.ashx?d=${Date.now()}&pageindex=${requestPage}&pagesize=${pageSize}&cid=${cid}&t=9`;
        let headers = this._buildCommentHeaders(
          `https://www.manhuaren.com/showcomment/?cid=${cid}`,
          "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1",
          false
        );
        let res = await Network.get(url, headers);
        if (res.status !== 200) return { comments: [], maxPage: page };
        let data = [];
        try {
          data = JSON.parse(res.body);
        } catch (e) {
        }
        if (!Array.isArray(data)) return { comments: [], maxPage: page };
        return this._parseComments(data, page, targetCommentId, replyTo);
      }
    });
  }
  init() {
  }
  get baseUrl() {
    return "https://www.manhuaren.com";
  }
  _mapComment(item, page, isReply) {
    return new Comment({
      id: isReply ? item.Id.toString() : `${item.Id}//${page}`,
      userName: item.Poster,
      content: item.PostContent,
      time: item.PostTime,
      avatar: item.HeadUrl,
      score: Number(item.PraiseCount) || 0,
      isLiked: item.IsPraise,
      replyCount: isReply ? 0 : item.ToPostShowDataItems ? item.ToPostShowDataItems.length : 0
    });
  }
  _parseComments(data, page, targetCommentId, replyTo) {
    let comments = [];
    let maxPage = 0;
    if (replyTo) {
      let target = data.find(
        (item) => item.Id.toString() === targetCommentId
      );
      if (target && target.ToPostShowDataItems) {
        comments = target.ToPostShowDataItems.map(
          (item) => this._mapComment(item, page, true)
        );
      }
    } else {
      comments = data.map((item) => this._mapComment(item, page, false));
      maxPage = comments.length === 0 ? page : null;
    }
    return { comments, maxPage: replyTo ? 1 : maxPage };
  }
  // helper to build common request headers
  _buildHeaders() {
    return {
      "user-agent": "Mozilla/5.0 (Linux; Android 6.0; Nexus 5 Build/MRA58N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Mobile Safari/537.36",
      accept: "*/*",
      "accept-encoding": "gzip, deflate, br, zstd",
      "accept-language": "zh-CN,zh;q=0.9,en;q=0.8",
      "cache-control": "no-cache",
      pragma: "no-cache",
      "sec-ch-ua": '"Chromium";v="142", "Google Chrome";v="142", "Not_A Brand";v="99"',
      "sec-ch-ua-mobile": "?1",
      "sec-ch-ua-platform": '"Android"',
      host: "www.manhuaren.com"
    };
  }
  _buildCommentHeaders(referer, userAgent, includeClientHints) {
    const headers = this._buildHeaders();
    if (userAgent) headers["user-agent"] = userAgent;
    if (!includeClientHints) {
      delete headers["sec-ch-ua"];
      delete headers["sec-ch-ua-mobile"];
      delete headers["sec-ch-ua-platform"];
    }
    return Object.assign(headers, {
      connection: "keep-alive",
      referer,
      "sec-fetch-dest": "empty",
      "sec-fetch-mode": "cors",
      "sec-fetch-site": "same-origin",
      "x-requested-with": "XMLHttpRequest"
    });
  }
  _buildImageHeaders(imageUrl, referer) {
    let host = "";
    try {
      let u = new URL(imageUrl);
      host = u.host;
    } catch (e) {
      let m = imageUrl.match(/^https?:\/\/([^\/]+)/i);
      host = m ? m[1] : "";
    }
    return {
      Accept: "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
      "Accept-Encoding": "gzip, deflate, br, zstd",
      "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
      //'Host': host || '',
      Pragma: "no-cache",
      Referer: referer || this.baseUrl + "/",
      "Sec-Fetch-Dest": "image",
      "Sec-Fetch-Mode": "no-cors",
      "Sec-Fetch-Site": "cross-site",
      "Sec-Fetch-Storage-Access": "active",
      "User-Agent": "Mozilla/5.0 (Linux; Android 6.0; Nexus 5 Build/MRA58N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Mobile Safari/537.36",
      "sec-ch-ua": '"Chromium";v="142", "Google Chrome";v="142", "Not_A Brand";v="99"',
      "sec-ch-ua-mobile": "?1",
      "sec-ch-ua-platform": '"Android"'
    };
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
