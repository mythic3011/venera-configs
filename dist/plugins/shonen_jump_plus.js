class ShonenJumpPlus extends ComicSource {
  constructor() {
    super(...arguments);
    __publicField(this, "name", "少年ジャンプ＋");
    __publicField(this, "key", "shonen_jump_plus");
    __publicField(this, "version", "1.1.1");
    __publicField(this, "minAppVersion", "1.2.1");
    __publicField(this, "url", resolvePluginUpdateUrl("shonen_jump_plus.js"));
    __publicField(this, "deviceId", this.generateDeviceId());
    __publicField(this, "bearerToken", null);
    __publicField(this, "userAccountId", null);
    __publicField(this, "tokenExpiry", 0);
    __publicField(this, "latestVersion", "4.0.24");
    __publicField(this, "apiBase", `https://shonenjumpplus.com/api/v1`);
    __publicField(this, "explore", [
      {
        title: "少年ジャンプ＋",
        type: "singlePageWithMultiPart",
        load: async () => {
          await this.ensureAuth();
          const response = await this.graphqlRequest("HomeCacheable", {});
          if (!response || !response.data || !response.data.homeSections) {
            throw "Cannot fetch home sections";
          }
          const sections = response.data.homeSections;
          const dailyRankingSection = sections.find(
            (section) => section.__typename === "DailyRankingSection"
          );
          if (!dailyRankingSection || !dailyRankingSection.dailyRankings) {
            throw "Cannot fetch daily ranking data";
          }
          const dailyRanking = dailyRankingSection.dailyRankings.find(
            (ranking) => ranking.ranking && ranking.ranking.__typename === "DailyRanking"
          );
          if (!dailyRanking || !dailyRanking.ranking || !dailyRanking.ranking.items || !dailyRanking.ranking.items.edges) {
            throw "Cannot fetch ranking data structure";
          }
          const rankingItems = dailyRanking.ranking.items.edges.map((edge) => edge.node).filter(
            (node) => node.__typename === "DailyRankingValidItem" && node.product
          );
          function parseComic(item) {
            const series = item.product.series;
            if (!series) return null;
            const cover = series.squareThumbnailUriTemplate || series.horizontalThumbnailUriTemplate;
            return {
              id: series.databaseId,
              title: series.title || "",
              cover: cover ? cover.replace("{height}", "500").replace("{width}", "500") : "",
              tags: [],
              description: `Ranking: ${item.rank} · Views: ${item.viewCount || "Unknown"}`
            };
          }
          const comics = rankingItems.map(parseComic).filter((comic) => comic !== null);
          const result = {};
          result["Daily Ranking"] = comics;
          return result;
        }
      }
    ]);
    __publicField(this, "search", {
      load: async (keyword, _, page) => {
        var _a, _b, _c, _d;
        if (!this.bearerToken || Date.now() > this.tokenExpiry) {
          await this.fetchBearerToken();
        }
        const operationName = "SearchResult";
        const response = await this.graphqlRequest(operationName, {
          keyword
        });
        const edges = ((_b = (_a = response == null ? void 0 : response.data) == null ? void 0 : _a.search) == null ? void 0 : _b.edges) || [];
        const pageInfo = ((_d = (_c = response == null ? void 0 : response.data) == null ? void 0 : _c.search) == null ? void 0 : _d.pageInfo) || {};
        const comics = edges.map(({ node }) => {
          var _a2, _b2;
          const authors = (((_a2 = node.author) == null ? void 0 : _a2.name) || "").split(/\s*\/\s*/).filter(Boolean);
          const cover = ((_b2 = node.latestIssue) == null ? void 0 : _b2.thumbnailUriTemplate) || node.thumbnailUriTemplate;
          if (node.__typename === "Series") {
            return new Comic({
              id: node.databaseId,
              title: node.title || "",
              cover: this.replaceCoverUrl(cover),
              description: node.description || "",
              tags: authors
            });
          }
          if (node.__typename === "MagazineLabel") {
            return new Comic({
              id: node.databaseId,
              title: node.title || "",
              cover: this.replaceCoverUrl(cover)
            });
          }
          return null;
        }).filter(Boolean);
        return {
          comics,
          maxPage: pageInfo.hasNextPage ? (page || 1) + 1 : page || 1,
          endCursor: pageInfo.endCursor
        };
      }
    });
    __publicField(this, "comic", {
      loadInfo: async (id) => {
        var _a;
        await this.ensureAuth();
        const [seriesData, episodes] = await Promise.all([
          this.fetchSeriesDetail(id),
          this.fetchEpisodes(id)
        ]);
        const chapters = {};
        let latestPublishAt = "";
        for (const ep of episodes) {
          chapters[ep.databaseId] = ep.title || "";
          if (ep.publishedAt && ep.publishedAt > latestPublishAt) {
            latestPublishAt = ep.publishedAt;
          }
        }
        const maxDate = latestPublishAt > seriesData.openAt ? latestPublishAt : seriesData.openAt;
        const updateDate = new Date(new Date(maxDate) - 60 * 60 * 1e3);
        const authors = (((_a = seriesData.author) == null ? void 0 : _a.name) || "").split(/\s*\/\s*/).filter(Boolean);
        return new ComicDetails({
          title: seriesData.title || "",
          subtitle: authors.join(" / "),
          cover: this.replaceCoverUrl(seriesData.thumbnailUriTemplate),
          description: seriesData.description || "",
          tags: {
            Author: authors,
            Update: [updateDate.toISOString().slice(0, 10)]
          },
          url: `https://shonenjumpplus.com/app/episode/${seriesData.publisherId}`,
          chapters
        });
      },
      loadEp: async (comicId, epId, _retried = false) => {
        await this.ensureAuth();
        const episodeId = this.normalizeEpisodeId(epId);
        const episodeData = await this.fetchEpisodePages(episodeId);
        if (!this.isEpisodeAccessible(episodeData)) {
          if (_retried) {
            throw "Episode is not accessible";
          }
          await this.handleEpisodePurchase(episodeData);
          return this.comic.loadEp(comicId, epId, true);
        }
        return this.buildImageUrls(episodeData);
      },
      onImageLoad: (url) => {
        const [cleanUrl, token] = url.split("?token=");
        return {
          url: cleanUrl,
          headers: { "X-Giga-Page-Image-Auth": token }
        };
      },
      onClickTag: (namespace, tag) => {
        if (namespace === "Author") {
          return {
            action: "search",
            keyword: `${tag}`,
            param: null
          };
        }
        throw "Unsupported tag namespace: " + namespace;
      }
    });
  }
  get headers() {
    return {
      Origin: "https://shonenjumpplus.com",
      Referer: "https://shonenjumpplus.com/",
      "X-Giga-Device-Id": this.deviceId,
      "User-Agent": `ShonenJumpPlus-Android/${this.latestVersion}`
    };
  }
  generateDeviceId() {
    let result = "";
    const chars = "0123456789abcdef";
    for (let i = 0; i < 16; i++) {
      result += chars[randomInt(0, chars.length - 1)];
    }
    return result;
  }
  async init() {
    const url = "https://apps.apple.com/jp/app/id875750302";
    try {
      const resp = await Network.get(url);
      const match = resp && typeof resp.body === "string" && resp.body.match(/whats-new__latest__version">[^<]*?([\d.]+)</);
      if (match && match[1]) {
        this.latestVersion = match[1];
      }
    } catch (_) {
    }
  }
  async ensureAuth() {
    if (!this.bearerToken || Date.now() > this.tokenExpiry) {
      await this.fetchBearerToken();
    }
  }
  async graphqlRequest(operationName, variables) {
    const payload = {
      operationName,
      variables,
      query: GraphQLQueries[operationName]
    };
    const response = await Network.post(
      `${this.apiBase}/graphql?opname=${operationName}`,
      {
        ...this.headers,
        Authorization: `Bearer ${this.bearerToken}`,
        Accept: "application/json",
        "X-APOLLO-OPERATION-NAME": operationName,
        "Content-Type": "application/json"
      },
      JSON.stringify(payload)
    );
    if (response.status !== 200) throw `Invalid status: ${response.status}`;
    return JSON.parse(response.body);
  }
  normalizeEpisodeId(epId) {
    if (typeof epId === "object") return epId.id;
    if (typeof epId === "string" && epId.includes("/")) {
      return epId.split("/").pop();
    }
    return epId;
  }
  replaceCoverUrl(url) {
    return (url || "").replace("{height}", "1500").replace("{width}", "1500") || "";
  }
  async fetchBearerToken() {
    const response = await Network.post(
      `${this.apiBase}/user_account/access_token`,
      this.headers,
      ""
    );
    const { access_token, user_account_id } = JSON.parse(response.body);
    this.bearerToken = access_token;
    this.userAccountId = user_account_id;
    this.tokenExpiry = Date.now() + 36e5;
  }
  async fetchSeriesDetail(id) {
    var _a;
    const response = await this.graphqlRequest("SeriesDetail", { id });
    return ((_a = response == null ? void 0 : response.data) == null ? void 0 : _a.series) || {};
  }
  async fetchEpisodes(id) {
    var _a, _b, _c;
    const response = await this.graphqlRequest("SeriesDetailEpisodeList", {
      id,
      episodeOffset: 0,
      episodeFirst: 1500,
      episodeSort: "NUMBER_ASC"
    });
    const episodes = (((_c = (_b = (_a = response == null ? void 0 : response.data) == null ? void 0 : _a.series) == null ? void 0 : _b.episodes) == null ? void 0 : _c.edges) || []).map(
      (edge) => edge.node
    );
    return episodes;
  }
  async fetchEpisodePages(episodeId) {
    var _a;
    const response = await this.graphqlRequest(
      "EpisodeViewerConditionallyCacheable",
      { episodeID: episodeId }
    );
    return ((_a = response == null ? void 0 : response.data) == null ? void 0 : _a.episode) || {};
  }
  isEpisodeAccessible({ purchaseInfo }) {
    return (purchaseInfo == null ? void 0 : purchaseInfo.isFree) || (purchaseInfo == null ? void 0 : purchaseInfo.hasPurchased) || (purchaseInfo == null ? void 0 : purchaseInfo.hasRented);
  }
  async handleEpisodePurchase(episodeData) {
    const { id, purchaseInfo } = episodeData;
    const { purchasableViaOnetimeFree, rentable, unitPrice } = purchaseInfo || {};
    if (purchasableViaOnetimeFree) await this.consumeOnetimeFree(id);
    if (rentable) await this.rentChapter(id, unitPrice);
  }
  buildImageUrls({ pageImages, pageImageToken }) {
    const validImages = pageImages.edges.flatMap((edge) => {
      var _a;
      return (_a = edge.node) == null ? void 0 : _a.src;
    }).filter(Boolean);
    return {
      images: validImages.map((url) => `${url}?token=${pageImageToken}`)
    };
  }
  async consumeOnetimeFree(episodeId) {
    var _a, _b;
    const response = await this.graphqlRequest("ConsumeOnetimeFree", {
      input: { id: episodeId }
    });
    return (_b = (_a = response == null ? void 0 : response.data) == null ? void 0 : _a.consumeOnetimeFree) == null ? void 0 : _b.isSuccess;
  }
  async rentChapter(episodeId, unitPrice, retryCount = 0) {
    var _a, _b, _c, _d, _e, _f;
    if (retryCount > 3) {
      throw "Failed to rent chapter after multiple attempts.";
    }
    const response = await this.graphqlRequest("Rent", {
      input: { id: episodeId, unitPrice }
    });
    if (((_c = (_b = (_a = response.errors) == null ? void 0 : _a[0]) == null ? void 0 : _b.extensions) == null ? void 0 : _c.code) === "FAILED_TO_USE_POINT") {
      await this.refreshAccount();
      return this.rentChapter(episodeId, unitPrice, retryCount + 1);
    }
    this.userAccountId = (_f = (_e = (_d = response == null ? void 0 : response.data) == null ? void 0 : _d.rent) == null ? void 0 : _e.userAccount) == null ? void 0 : _f.databaseId;
    return true;
  }
  async refreshAccount() {
    this.deviceId = this.generateDeviceId();
    this.bearerToken = this.userAccountId = null;
    this.tokenExpiry = 0;
    await this.fetchBearerToken();
    await this.addUserDevice();
  }
  async addUserDevice() {
    await this.graphqlRequest("AddUserDevice", {
      input: {
        deviceName: `Android ${21 + Math.floor(Math.random() * 14)}`,
        modelName: `Device-${Math.random().toString(36).slice(2, 10)}`,
        osName: `Android ${9 + Math.floor(Math.random() * 6)}`
      }
    });
    this.addUserDeviceCalled = true;
  }
}
const GraphQLQueries = {
  SearchResult: `query SearchResult($after: String, $keyword: String!) {
        search(after: $after, first: 50, keyword: $keyword, types: [SERIES,MAGAZINE_LABEL]) {
            pageInfo { hasNextPage endCursor }
            edges {
                node {
                    __typename
                    ... on Series { id databaseId title thumbnailUriTemplate author { name } description }
                    ... on MagazineLabel { id databaseId title thumbnailUriTemplate latestIssue { thumbnailUriTemplate } }
                }
            }
        }
    }`,
  SeriesDetail: `query SeriesDetail($id: String!) {
        series(databaseId: $id) {
            id databaseId title thumbnailUriTemplate
            author { name }
            description
            hashtags serialUpdateScheduleLabel
            openAt
            publisherId
        }
    }`,
  SeriesDetailEpisodeList: `query SeriesDetailEpisodeList($id: String!, $episodeOffset: Int, $episodeFirst: Int, $episodeSort: ReadableProductSorting) {
        series(databaseId: $id) {
            episodes: readableProducts(types: [EPISODE], first: $episodeFirst, offset: $episodeOffset, sort: $episodeSort) {
                edges { node { databaseId title publishedAt } }
            }
        }
    }`,
  EpisodeViewerConditionallyCacheable: `query EpisodeViewerConditionallyCacheable($episodeID: String!) {
        episode(databaseId: $episodeID) {
            id pageImages { edges { node { src } } } pageImageToken
            purchaseInfo {
                isFree hasPurchased hasRented
                purchasableViaOnetimeFree rentable unitPrice
            }
        }
    }`,
  ConsumeOnetimeFree: `mutation ConsumeOnetimeFree($input: ConsumeOnetimeFreeInput!) {
        consumeOnetimeFree(input: $input) { isSuccess }
    }`,
  Rent: `mutation Rent($input: RentInput!) {
        rent(input: $input) {
            userAccount { databaseId }
        }
    }`,
  AddUserDevice: `mutation AddUserDevice($input: AddUserDeviceInput!) {
        addUserDevice(input: $input) { isSuccess }
    }`,
  HomeCacheable: `query HomeCacheable {
    homeSections {
      __typename
      ...DailyRankingSection
    }
  }
  fragment DesignSectionImage on DesignSectionImage {
    imageUrl width height
  }
  fragment SerialInfoIcon on SerialInfo {
    isOriginal isIndies
  }
  fragment DailyRankingSeries on Series {
    id databaseId publisherId title
    horizontalThumbnailUriTemplate: subThumbnailUri(type: HORIZONTAL_WITH_LOGO)
    squareThumbnailUriTemplate: subThumbnailUri(type: SQUARE_WITHOUT_LOGO)
    isNewOngoing supportsOnetimeFree
    serialInfo {
      __typename ...SerialInfoIcon
      status isTrial
    }
    jamEpisodeWorkType
  }
  fragment DailyRankingItem on DailyRankingItem {
    __typename
    ... on DailyRankingValidItem {
      product {
        __typename
        ... on Episode {
          id databaseId publisherId commentCount
          series {
            __typename ...DailyRankingSeries
          }
        }
        ... on SpecialContent {
          publisherId linkUrl
          series {
            __typename ...DailyRankingSeries
          }
        }
      }
      badge { name label }
      label rank viewCount
    }
    ... on DailyRankingInvalidItem {
      publisherWorkId
    }
  }
  fragment DailyRanking on DailyRanking {
    date firstPositionSeriesId
    items {
      edges {
        node {
          __typename ...DailyRankingItem
        }
      }
    }
  }
  fragment DailyRankingSection on DailyRankingSection {
    title
    titleImage {
      __typename ...DesignSectionImage
    }
    dailyRankings {
      ranking {
        __typename ...DailyRanking
      }
    }
  }`
};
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
