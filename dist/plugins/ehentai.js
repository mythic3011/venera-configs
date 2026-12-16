class Ehentai extends ComicSource {
  constructor() {
    super();
    this.name = "ehentai";
    this.key = "ehentai";
    this.version = "1.2.0";
    this.minAppVersion = "1.5.3";
    this.url = resolvePluginUpdateUrl("ehentai.js");
    this.apikey = null;
    this.uid = null;
    this._accountFieldNames = [
      "ipb_member_id",
      "ipb_pass_hash",
      "igneous",
      "star"
    ];
    this._cachedDomain = null;
    this._cachedBaseUrl = null;
    this._cachedApiUrl = null;
    this._accountStoreCache = null;
    this._abuseResponsePattern = /your ip address has been banned|access denied|request denied|temporarily banned/i;
    this.requestState = {
      queues: /* @__PURE__ */ new Map(),
      inflight: /* @__PURE__ */ new Map(),
      cooldownUntil: /* @__PURE__ */ new Map()
    };
    this.responseCache = /* @__PURE__ */ new Map();
    this.thumbnailCache = /* @__PURE__ */ new Map();
    this.keyCache = /* @__PURE__ */ new Map();
    this.galleryInfoCache = /* @__PURE__ */ new Map();
    this.imageSessionCache = /* @__PURE__ */ new Map();
    this.account = createEhentaiAccountFeature(this);
    this.explore = createEhentaiExploreFeature(this);
    this.category = createEhentaiCategory();
    this.categoryComics = createEhentaiCategoryComics(this);
    this.search = createSearchFeature(this);
    this.favorites = createFavoritesFeature(this);
    this.comic = createComicFeature(this);
    this.settings = createSettings(this);
    this.translation = i18n;
  }
  parseUrl(url) {
    return parseGalleryUrl(url);
  }
  get requestClient() {
    if (!this._requestClient) {
      this._requestClient = new EhentaiRequestClient(this);
    }
    return this._requestClient;
  }
  get imageSessions() {
    if (!this._imageSessions) {
      this._imageSessions = new ImageLoadingSessionManager(this);
    }
    return this._imageSessions;
  }
  getErrorMessage(error) {
    return ehentaiGetErrorMessage(error);
  }
  isRedirectError(error) {
    return ehentaiIsRedirectError(error);
  }
  isAbuseResponseBody(body) {
    return ehentaiIsAbuseResponseBody(this, body);
  }
  hasNonWhitespace(text) {
    return hasNonWhitespaceText(text);
  }
  firstNonWhitespaceChar(text) {
    return ehentaiFirstNonWhitespaceChar(text);
  }
  formatRequestError(action, error) {
    return ehentaiFormatRequestError(action, error);
  }
  formatResponseError(action, response) {
    return ehentaiFormatResponseError(this, action, response);
  }
  requireStatus(action, response, expectedStatus = 200) {
    return ehentaiRequireStatus(this, action, response, expectedStatus);
  }
  requireNonEmptyBody(action, response) {
    return ehentaiRequireNonEmptyBody(this, action, response);
  }
  requireHtmlBody(action, response) {
    return ehentaiRequireHtmlBody(this, action, response);
  }
  parseJsonResponse(action, response) {
    return ehentaiParseJsonResponse(this, action, response);
  }
  async withDocument(html, parser) {
    return ehentaiWithDocument(html, parser);
  }
  buildRequestHeaders(method, url, headers, options) {
    return ehentaiBuildRequestHeaders(this, method, url, headers, options);
  }
  async checkEHEvent() {
    return ehentaiCheckEvent(this);
  }
  get baseUrl() {
    return ehentaiResolveBaseUrl(this);
  }
  get apiUrl() {
    return ehentaiResolveApiUrl(this);
  }
  get accountFieldNames() {
    return this._accountFieldNames;
  }
  normalizeAccountValues(values) {
    return ehentaiNormalizeAccountValues(this, values);
  }
  createAccountCookies(values) {
    return ehentaiCreateAccountCookies(this, values);
  }
  applyCookiesFromValues(values) {
    return ehentaiApplyCookiesFromValues(this, values);
  }
  clearRuntimeCaches() {
    return ehentaiClearRuntimeCaches(this);
  }
  clearSessionCookies() {
    return ehentaiClearSessionCookies();
  }
  loadAccountStore() {
    return ehentaiLoadAccountStore(this);
  }
  saveAccountStore(store) {
    return ehentaiSaveAccountStore(this, store);
  }
  getAccountDisplayName(profile, index) {
    return ehentaiGetAccountDisplayName(this, profile, index);
  }
  upsertAccountProfile(values, preferredName) {
    return ehentaiUpsertAccountProfile(this, values, preferredName);
  }
  async captureAccountFromCookieJar(preferredName) {
    return ehentaiCaptureAccountFromCookieJar(this, preferredName);
  }
  async collectAccountValuesFromCookieDomains() {
    return ehentaiCollectAccountValuesFromCookieDomains(this);
  }
  async activateAccountProfile(profileId) {
    return ehentaiActivateAccountProfile(this, profileId);
  }
  logoutAccountSession() {
    return ehentaiLogoutAccountSession(this);
  }
  getStarsFromPosition(position) {
    return ehentaiParseStarsFromPosition(position);
  }
  async onLoadFailed(reason = null) {
    return ehentaiOnLoadFailed(this, reason);
  }
  async getGalleries(url, isLeaderBoard) {
    return ehentaiGetGalleries(this, url, isLeaderBoard);
  }
}
function hasValue(value) {
  return value !== null && value !== void 0 && value !== "";
}
function buildEncodedPairs(params, includeValue) {
  return Object.entries(params).filter(([, value]) => includeValue(value)).map(
    ([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`
  ).join("&");
}
function buildQuery(params) {
  return buildEncodedPairs(params, hasValue);
}
function buildFormBody(params) {
  return buildEncodedPairs(params, (value) => value !== null && value !== void 0);
}
const URL_HOSTS = {
  EH: "e-hentai.org",
  EX: "exhentai.org",
  FORUMS: "forums.e-hentai.org",
  API_EH: "api.e-hentai.org"
};
function buildBaseUrl(domain) {
  return `https://${domain}`;
}
function buildPathUrl(baseUrl, path) {
  const normalizedPath = String(path || "").replace(/^\/+/, "");
  if (!normalizedPath) {
    return String(baseUrl);
  }
  return `${baseUrl}/${normalizedPath}`;
}
function buildPathQueryUrl(baseUrl, path, params, keepTrailingQuestion = false) {
  const base = buildPathUrl(baseUrl, path);
  const query = buildQuery(params || {});
  if (!query) {
    return keepTrailingQuestion ? `${base}?` : base;
  }
  return `${base}?${query}`;
}
function buildApiUrl(baseUrl) {
  if (baseUrl.includes(URL_HOSTS.EX)) {
    return buildPathUrl(
      buildBaseUrl(URL_HOSTS.EX),
      "api.php"
    );
  }
  return buildPathUrl(
    buildBaseUrl(URL_HOSTS.API_EH),
    "api.php"
  );
}
function buildEhNewsUrl() {
  return buildPathUrl(
    buildBaseUrl(URL_HOSTS.EH),
    "news.php"
  );
}
function buildForumsLoginUrl() {
  return buildPathQueryUrl(
    buildBaseUrl(URL_HOSTS.FORUMS),
    "index.php",
    { act: "Login", CODE: "00" }
  );
}
function buildForumsHomeUrl() {
  return `${buildPathUrl(
    buildBaseUrl(URL_HOSTS.FORUMS),
    ""
  )}/`;
}
function buildForumsIndexRefererUrl() {
  return buildPathQueryUrl(
    buildBaseUrl(URL_HOSTS.FORUMS),
    "index.php",
    {},
    true
  );
}
function buildEhCookieUrl() {
  return buildBaseUrl(URL_HOSTS.EH);
}
function buildExCookieUrl() {
  return buildBaseUrl(URL_HOSTS.EX);
}
function buildForumsCookieUrl() {
  return buildBaseUrl(URL_HOSTS.FORUMS);
}
function buildPopularUrl(baseUrl) {
  return buildPathUrl(baseUrl, "popular");
}
function buildWatchedUrl(baseUrl) {
  return buildPathUrl(baseUrl, "watched");
}
function buildGalleryPageUrl(comicId, pageToken) {
  if (!hasValue(pageToken)) {
    return comicId;
  }
  return buildPathQueryUrl(comicId, "", { p: pageToken });
}
function parseGalleryUrl(url) {
  const clean = String(url || "").split("?")[0].split("#")[0];
  const segments = clean.split("/");
  return { id: segments[4], token: segments[5] };
}
function buildFavoritesUrl(baseUrl, folderId) {
  if (!hasValue(folderId) || folderId === "-1") {
    return buildPathUrl(baseUrl, "favorites.php");
  }
  return buildPathQueryUrl(baseUrl, "favorites.php", {
    favcat: folderId
  });
}
function buildSearchUrl(baseUrl, keyword, fcats, stars) {
  const query = {
    f_search: keyword,
    f_cats: fcats ? String(fcats) : null,
    f_srdd: stars || null
  };
  return buildPathQueryUrl(baseUrl, "", query);
}
function buildToplistUrl(baseUrl, option, page) {
  return buildPathQueryUrl(baseUrl, "toplist.php", {
    tl: option,
    p: page
  });
}
function buildGalleryPopupUrl(baseUrl, galleryId, token) {
  return buildPathQueryUrl(baseUrl, "gallerypopups.php", {
    gid: galleryId,
    t: token,
    act: "addfav"
  });
}
function buildArchiverUrl(baseUrl, gid, token) {
  return buildPathQueryUrl(baseUrl, "archiver.php", {
    gid,
    token
  });
}
function buildCommentsUrl(comicId) {
  return buildPathQueryUrl(comicId, "", { hc: 1 });
}
function extractHost(url) {
  const regex = /^(?:https?:\/\/)?(?:www\.)?([^\/]+)/i;
  const match = String(url || "").match(regex);
  return match ? match[1] : null;
}
function buildArchiveResultUrl(downloadPageUrl, hrefPath) {
  const host = extractHost(downloadPageUrl);
  if (!host || !hrefPath) {
    return null;
  }
  return `${buildBaseUrl(host)}${String(hrefPath)}`;
}
function normalizeGalleryLink(baseUrl, url) {
  const parsed = parseGalleryUrl(url);
  if (!hasValue(parsed.id) || !hasValue(parsed.token)) {
    return null;
  }
  return `${baseUrl}/g/${parsed.id}/${parsed.token}/`;
}
function normalizeThumbnailHost(url) {
  if (String(url || "").includes("s.exhentai.org")) {
    return String(url).replace("s.exhentai.org", "ehgt.org");
  }
  return url;
}
function imageKeyFromPageUrl(url) {
  return String(url || "").split("/")[4] || "";
}
function defaultManagedDomainKey(url) {
  try {
    return new URL(String(url || "")).hostname || "default";
  } catch (_) {
    return "default";
  }
}
function defaultManagedDispatch(method, url, headers, body) {
  if (method === "GET") {
    return Network.get(url, headers);
  }
  if (method === "POST") {
    return Network.post(url, headers, body);
  }
  return Network.sendRequest(method, url, headers, body);
}
function defaultManagedRequestError(source, action, error) {
  if (source && typeof source.formatRequestError === "function") {
    return source.formatRequestError(action, error);
  }
  return `${action}: ${String(error)}`;
}
function defaultManagedResponseError(source, action, response) {
  if (source && typeof source.formatResponseError === "function") {
    return source.formatResponseError(action, response);
  }
  return `${action}: status=${response && response.status}`;
}
function normalizeManagedRequestHooks(hooks) {
  return hooks && typeof hooks === "object" && !Array.isArray(hooks) ? hooks : {};
}
class ManagedRequestClient {
  constructor(source, hooks) {
    if (!source || typeof source !== "object") {
      throw new Error("ManagedRequestClient requires plugin source");
    }
    if (!source.requestState || typeof source.requestState !== "object") {
      throw new Error("ManagedRequestClient requires source.requestState");
    }
    this.source = source;
    this.hooks = normalizeManagedRequestHooks(hooks);
  }
  get(url, headers, options) {
    return this.send("GET", url, headers || {}, null, options || {});
  }
  post(url, headers, body, options) {
    return this.send(
      "POST",
      url,
      headers || {},
      body == null ? null : body,
      options || {}
    );
  }
  head(url, headers, options) {
    return this.send("HEAD", url, headers || {}, null, options || {});
  }
  async send(method, url, headers, body, options) {
    const source = this.source;
    const settings = options && typeof options === "object" && !Array.isArray(options) ? options : {};
    const isMutation = settings.mutation == null ? method !== "GET" : settings.mutation === true;
    const requestKey = settings.requestKey || defaultRequestKey(method, url, body, isMutation);
    const domainKeyResolver = typeof this.hooks.domainKeyResolver === "function" ? this.hooks.domainKeyResolver : defaultManagedDomainKey;
    const resolved = {
      action: settings.action || `${method} ${url}`,
      requestKey,
      domainKey: settings.domainKey || domainKeyResolver(url, method, body, settings, source, this),
      expectedStatus: settings.expectedStatus == null ? 200 : settings.expectedStatus,
      maxRetries: settings.maxRetries == null ? method === "GET" ? 1 : 0 : settings.maxRetries,
      cooldownMs: settings.cooldownMs == null ? 6e4 : settings.cooldownMs,
      classifyBody: settings.classifyBody == null ? true : settings.classifyBody,
      mutation: isMutation,
      allowDedup: settings.allowDedup == null ? !isMutation : settings.allowDedup
    };
    const cooldownUntil = source.requestState.cooldownUntil.get(
      resolved.domainKey
    );
    if (cooldownUntil && cooldownUntil > Date.now()) {
      throw `${resolved.action} blocked: temporary cooldown in effect`;
    }
    const finalHeaders = this._resolveHeaders(
      method,
      url,
      headers || {},
      resolved
    );
    const inflightKey = resolved.requestKey;
    if (resolved.allowDedup && inflightKey && source.requestState.inflight.has(inflightKey)) {
      return source.requestState.inflight.get(inflightKey);
    }
    const run = createDomainQueue(
      source.requestState,
      resolved.domainKey,
      () => {
        return this._sendWithRetry(method, url, finalHeaders, body, resolved);
      }
    );
    if (resolved.allowDedup && inflightKey) {
      source.requestState.inflight.set(inflightKey, run);
    }
    try {
      return await run;
    } finally {
      if (resolved.allowDedup && inflightKey) {
        source.requestState.inflight.delete(inflightKey);
      }
    }
  }
  _resolveHeaders(method, url, headers, options) {
    if (typeof this.hooks.buildHeaders === "function") {
      return this.hooks.buildHeaders(
        method,
        url,
        headers,
        options,
        this.source,
        this
      );
    }
    if (this.source && typeof this.source.buildRequestHeaders === "function") {
      return this.source.buildRequestHeaders(
        method,
        url,
        headers || {},
        options || {}
      );
    }
    return headers || {};
  }
  async _sendWithRetry(method, url, headers, body, options) {
    let attempt = 0;
    const maxAttempts = Math.max(0, options.maxRetries) + 1;
    while (attempt < maxAttempts) {
      attempt += 1;
      let response;
      try {
        response = await this._dispatch(method, url, headers, body, options);
      } catch (error) {
        if (attempt >= maxAttempts) {
          throw defaultManagedRequestError(this.source, options.action, error);
        }
        continue;
      }
      if (this._shouldCooldown(response, options)) {
        this._markCooldown(options.domainKey, options.cooldownMs);
        throw defaultManagedResponseError(
          this.source,
          options.action,
          response
        );
      }
      if (response.status !== options.expectedStatus) {
        if (attempt >= maxAttempts || options.mutation) {
          throw defaultManagedResponseError(
            this.source,
            options.action,
            response
          );
        }
        continue;
      }
      return response;
    }
    throw `${options.action} failed after retries`;
  }
  _dispatch(method, url, headers, body, options) {
    if (typeof this.hooks.dispatch === "function") {
      return this.hooks.dispatch(
        method,
        url,
        headers,
        body,
        options,
        this.source,
        this
      );
    }
    return defaultManagedDispatch(method, url, headers, body);
  }
  _shouldCooldown(response, options) {
    if (response.status === 403 || response.status === 429) {
      return true;
    }
    if (!options.classifyBody) {
      return false;
    }
    const body = String(response && response.body || "");
    if (!hasNonWhitespaceText(body)) {
      return false;
    }
    if (typeof this.hooks.shouldCooldown === "function") {
      return this.hooks.shouldCooldown(response, options, this.source, this);
    }
    if (this.source && typeof this.source.isAbuseResponseBody === "function") {
      return this.source.isAbuseResponseBody(body);
    }
    return false;
  }
  _markCooldown(domainKey2, cooldownMs) {
    markCooldown(this.source.requestState, domainKey2, cooldownMs);
  }
}
function createManagedRequestClient(source, hooks) {
  return new ManagedRequestClient(source, hooks);
}
function hasNonWhitespaceText(text) {
  const value = String(text || "");
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code !== 32 && code !== 9 && code !== 10 && code !== 13) {
      return true;
    }
  }
  return false;
}
function defaultRequestKey(method, url, body, isMutation) {
  if (!isMutation) {
    return `${method}:${url}`;
  }
  return null;
}
function createDomainQueue(requestState, domainKey2, task) {
  const tail = requestState.queues.get(domainKey2) || Promise.resolve();
  const run = tail.then(task, task);
  const queueNext = run.then(
    () => void 0,
    () => void 0
  );
  requestState.queues.set(domainKey2, queueNext);
  queueNext.finally(() => {
    if (requestState.queues.get(domainKey2) === queueNext) {
      requestState.queues.delete(domainKey2);
    }
  });
  return run;
}
function markCooldown(requestState, domainKey2, cooldownMs) {
  requestState.cooldownUntil.set(domainKey2, Date.now() + cooldownMs);
}
function ehentaiGetErrorMessage(error) {
  if (error == null) {
    return "Unknown error";
  }
  if (typeof error === "string") {
    return error;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  if (typeof error === "object" && error !== null && typeof error.message === "string" && error.message.length > 0) {
    return error.message;
  }
  return String(error);
}
function ehentaiIsRedirectError(error) {
  return ehentaiGetErrorMessage(error).toLowerCase().includes("redirect");
}
function ehentaiIsAbuseResponseBody(source, body) {
  let text = String(body && body.body || body || "");
  if (!hasNonWhitespaceText(text)) {
    return true;
  }
  return source._abuseResponsePattern.test(text);
}
function ehentaiFirstNonWhitespaceChar(text) {
  let value = String(text || "");
  for (let i = 0; i < value.length; i++) {
    let code = value.charCodeAt(i);
    if (code !== 32 && code !== 9 && code !== 10 && code !== 13) {
      return value[i];
    }
  }
  return "";
}
function ehentaiFormatRequestError(action, error) {
  let message = ehentaiGetErrorMessage(error);
  let lowered = message.toLowerCase();
  if (lowered.includes("redirect")) {
    return `${action} failed: request was redirected by the server`;
  }
  if (lowered.includes("timeout") || lowered.includes("network") || lowered.includes("socket")) {
    return `${action} failed: network error (${message})`;
  }
  return `${action} failed: ${message}`;
}
function ehentaiFormatResponseError(source, action, response) {
  let status = response ? response.status : null;
  let body = String(response && response.body ? response.body : "").trim();
  if (status === 403 || status === 429) {
    return `${action} failed: server returned ${status}`;
  }
  if (body.length === 0) {
    return `${action} failed: empty response from server`;
  }
  if (source.isAbuseResponseBody(body)) {
    return `${action} failed: access was denied by the server`;
  }
  return `${action} failed: invalid status code ${status}`;
}
function ehentaiRequireStatus(source, action, response, expectedStatus) {
  let targetStatus = expectedStatus == null ? 200 : expectedStatus;
  if (!response || response.status !== targetStatus) {
    throw source.formatResponseError(action, response || {});
  }
}
function ehentaiRequireNonEmptyBody(source, action, response) {
  const body = String(response && response.body || "");
  if (!hasNonWhitespaceText(body)) {
    throw source.formatResponseError(action, response || {});
  }
  return body;
}
function ehentaiRequireHtmlBody(source, action, response) {
  const body = ehentaiRequireNonEmptyBody(source, action, response);
  if (ehentaiFirstNonWhitespaceChar(body) !== "<") {
    throw `${action} failed: invalid HTML response`;
  }
  return body;
}
function ehentaiParseJsonResponse(source, action, response) {
  ehentaiRequireNonEmptyBody(source, action, response);
  try {
    return JSON.parse(response.body);
  } catch (_) {
    throw `${action} failed: invalid JSON response`;
  }
}
async function ehentaiWithDocument(html, parser) {
  const document = new HtmlDocument(html);
  try {
    return await parser(document);
  } finally {
    document.dispose();
  }
}
function ehentaiBuildRequestHeaders(source, method, url, headers, options) {
  const settings = options || {};
  const merged = { ...headers || {} };
  if (settings.headerProfile === "json-api" && !merged["Content-Type"]) {
    merged["Content-Type"] = "application/json";
  }
  if (settings.headerProfile === "form-urlencoded" && !merged["Content-Type"]) {
    merged["Content-Type"] = "application/x-www-form-urlencoded";
  }
  if (settings.headerProfile === "gallery-view" && !merged.cookie) {
    merged.cookie = "nw=1";
  }
  if (settings.headerProfile === "thumbnail" && !merged.referer) {
    merged.referer = source.baseUrl;
  }
  if (settings.headerProfile === "forums-browser") {
    if (!merged.accept) {
      merged.accept = "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7";
    }
    if (!merged["accept-encoding"]) {
      merged["accept-encoding"] = "gzip, deflate, br";
    }
    if (!merged["accept-language"]) {
      merged["accept-language"] = "zh-CN,zh;q=0.9,en-US;q=0.8,en;q=0.7";
    }
  }
  if (settings.refererUrl && !merged.referer) {
    merged.referer = settings.refererUrl;
  }
  if (settings.networkClient === "dart-io" && !merged.http_client) {
    merged.http_client = "dart:io";
  }
  return merged;
}
async function ehentaiCheckEvent(source) {
  if (!source.isLogged) {
    return;
  }
  if (!source.loadSetting("ehevent")) {
    return;
  }
  if (source._checkingEhEvent) {
    return;
  }
  source._checkingEhEvent = true;
  try {
    const lastEvent = source.loadData("lastEventTime");
    const newTime = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
    if (lastEvent === newTime) {
      return;
    }
    const res = await source.requestClient.get(
      buildEhNewsUrl(),
      {},
      {
        action: "Failed to load event news",
        requestKey: "event-news",
        maxRetries: 0
      }
    );
    if (res.status !== 200 || source.isAbuseResponseBody(res.body)) {
      return;
    }
    source.saveData("lastEventTime", newTime);
    await source.withDocument(res.body, async (document) => {
      const eventPane = document.getElementById("eventpane");
      if (eventPane == null) {
        return;
      }
      const dawnInfo = eventPane.querySelector("div > p:nth-child(2)");
      if (dawnInfo == null) {
        return;
      }
      UI.showMessage(dawnInfo.text);
    });
  } catch (_) {
  } finally {
    source._checkingEhEvent = false;
  }
}
function ehentaiResolveBaseUrl(source) {
  const domain = source.loadSetting("domain");
  if (domain !== source._cachedDomain || !source._cachedBaseUrl) {
    source._cachedDomain = domain;
    source._cachedBaseUrl = buildBaseUrl(domain);
    source._cachedApiUrl = buildApiUrl(source._cachedBaseUrl);
  }
  return source._cachedBaseUrl;
}
function ehentaiResolveApiUrl(source) {
  if (!source._cachedApiUrl) {
    source._cachedApiUrl = buildApiUrl(source.baseUrl);
  }
  return source._cachedApiUrl;
}
function ehentaiParseStarsFromPosition(position) {
  let value = String(position || "");
  let i = 0;
  while (value[i] !== ";") {
    i++;
    if (i === value.length) {
      break;
    }
  }
  switch (value.substring(0, i)) {
    case "background-position:0px -1px":
      return 5;
    case "background-position:0px -21px":
      return 4.5;
    case "background-position:-16px -1px":
      return 4;
    case "background-position:-16px -21px":
      return 3.5;
    case "background-position:-32px -1px":
      return 3;
    case "background-position:-32px -21px":
      return 2.5;
    case "background-position:-48px -1px":
      return 2;
    case "background-position:-48px -21px":
      return 1.5;
    case "background-position:-64px -1px":
      return 1;
    case "background-position:-64px -21px":
      return 0.5;
    default:
      return 0.5;
  }
}
async function ehentaiOnLoadFailed(source, reason) {
  let cookies;
  try {
    cookies = await Network.getCookies(buildEhCookieUrl());
  } catch (error) {
    throw source.formatRequestError("Failed to recover session cookies", error);
  }
  cookies.forEach((cookie) => {
    cookie.domain = ".exhentai.org";
  });
  cookies = cookies.filter((item) => item.name !== "igneous");
  Network.deleteCookies(buildExCookieUrl());
  Network.setCookies(buildExCookieUrl(), cookies);
  let suffix = reason ? ` (${reason})` : "";
  throw `You may not have permission to access this page${suffix}. Please check your network or try to login again.`;
}
async function ehentaiGetGalleries(source, url, isLeaderBoard) {
  source.checkEHEvent().catch(() => {
  });
  let res;
  try {
    res = await source.requestClient.get(
      url,
      {},
      {
        action: "Failed to load gallery list",
        requestKey: `galleries:${url}`
      }
    );
  } catch (error) {
    if (source.isRedirectError(error)) {
      await source.onLoadFailed("request was redirected");
    }
    throw source.formatRequestError("Failed to load gallery list", error);
  }
  if (res.status !== 200) {
    throw source.formatResponseError("Failed to load gallery list", res);
  }
  if (!hasNonWhitespaceText(res.body)) {
    await source.onLoadFailed("empty response from gallery list");
  }
  if (ehentaiFirstNonWhitespaceChar(res.body) !== "<") {
    if (source.isAbuseResponseBody(res.body)) {
      throw "Your IP address has been banned";
    }
    throw "Failed to load gallery list";
  }
  const document = new HtmlDocument(res.body);
  try {
    return parseGalleryList({
      document,
      source,
      url,
      isLeaderBoard
    });
  } finally {
    document.dispose();
  }
}
function ehentaiCreateEmptyAccountStore() {
  return {
    version: 1,
    activeProfileId: null,
    profiles: []
  };
}
function ehentaiNormalizeAccountValues(source, values) {
  let normalized = [];
  for (let i = 0; i < source.accountFieldNames.length; i++) {
    normalized.push(String(values && values[i] || ""));
  }
  return normalized;
}
function ehentaiCreateAccountCookies(source, values) {
  let normalized = ehentaiNormalizeAccountValues(source, values);
  let cookies = [];
  for (let i = 0; i < source.accountFieldNames.length; i++) {
    let name = source.accountFieldNames[i];
    let value = normalized[i];
    cookies.push(
      new Cookie({
        name,
        value,
        domain: ".e-hentai.org"
      })
    );
    cookies.push(
      new Cookie({
        name,
        value,
        domain: ".exhentai.org"
      })
    );
  }
  return cookies;
}
function ehentaiApplyCookiesFromValues(source, values) {
  let cookies = source.createAccountCookies(values);
  Network.deleteCookies(buildEhCookieUrl());
  Network.deleteCookies(buildExCookieUrl());
  Network.setCookies(buildEhCookieUrl(), cookies);
  Network.setCookies(buildExCookieUrl(), cookies);
}
function ehentaiClearRuntimeCaches(source) {
  source.responseCache.clear();
  source.thumbnailCache.clear();
  source.keyCache.clear();
  source.galleryInfoCache.clear();
  source.imageSessionCache.clear();
  source.apikey = null;
  source.uid = null;
}
function ehentaiClearSessionCookies() {
  Network.deleteCookies(buildEhCookieUrl());
  Network.deleteCookies(buildForumsCookieUrl());
  Network.deleteCookies(buildExCookieUrl());
}
function ehentaiLoadAccountStore(source) {
  if (source._accountStoreCache) {
    return source._accountStoreCache;
  }
  let raw = source.loadData("accountStore");
  if (!raw) {
    source._accountStoreCache = ehentaiCreateEmptyAccountStore();
    return source._accountStoreCache;
  }
  let parsed = null;
  if (typeof raw === "string") {
    try {
      parsed = JSON.parse(raw);
    } catch (_) {
      parsed = null;
    }
  } else if (typeof raw === "object") {
    parsed = raw;
  }
  if (!parsed || !Array.isArray(parsed.profiles)) {
    source._accountStoreCache = ehentaiCreateEmptyAccountStore();
    return source._accountStoreCache;
  }
  let profiles = parsed.profiles.map((profile, index) => {
    let values = ehentaiNormalizeAccountValues(source, profile && profile.values);
    return {
      id: String(profile && profile.id || `${Date.now()}_${index}`),
      name: profile && profile.name ? String(profile.name) : "",
      values,
      createdAt: String(
        profile && profile.createdAt || (/* @__PURE__ */ new Date()).toISOString()
      ),
      lastUsedAt: String(
        profile && profile.lastUsedAt || (/* @__PURE__ */ new Date()).toISOString()
      )
    };
  }).filter((profile) => profile.values[0] && profile.values[1]);
  let activeProfileId = parsed.activeProfileId && profiles.some((profile) => profile.id === parsed.activeProfileId) ? String(parsed.activeProfileId) : null;
  source._accountStoreCache = {
    version: 1,
    activeProfileId,
    profiles
  };
  return source._accountStoreCache;
}
function ehentaiSaveAccountStore(source, store) {
  let normalized = {
    version: 1,
    activeProfileId: store.activeProfileId || null,
    profiles: store.profiles || []
  };
  source._accountStoreCache = normalized;
  source.saveData("accountStore", JSON.stringify(normalized));
}
function ehentaiGetAccountDisplayName(source, profile, index) {
  let base = profile && profile.name ? profile.name : `${source.translate("account")} ${index + 1}`;
  let memberId = profile && profile.values ? profile.values[0] : "";
  return memberId ? `${base} (${memberId})` : base;
}
function ehentaiUpsertAccountProfile(source, values, preferredName) {
  let normalized = ehentaiNormalizeAccountValues(source, values);
  if (!normalized[0] || !normalized[1]) {
    return null;
  }
  let store = source.loadAccountStore();
  let now = (/* @__PURE__ */ new Date()).toISOString();
  let existing = store.profiles.find((profile) => {
    return profile.values[0] === normalized[0] && profile.values[1] === normalized[1];
  });
  if (existing) {
    existing.values = normalized;
    if (preferredName) {
      existing.name = preferredName;
    }
    existing.lastUsedAt = now;
    store.activeProfileId = existing.id;
    source.saveAccountStore(store);
    return existing.id;
  }
  let id = `${Date.now()}_${Math.floor(Math.random() * 1e5)}`;
  store.profiles.push({
    id,
    name: preferredName || "",
    values: normalized,
    createdAt: now,
    lastUsedAt: now
  });
  store.activeProfileId = id;
  source.saveAccountStore(store);
  return id;
}
async function ehentaiCaptureAccountFromCookieJar(source, preferredName) {
  let values = await source.collectAccountValuesFromCookieDomains();
  return source.upsertAccountProfile(values, preferredName || "");
}
async function ehentaiCollectAccountValuesFromCookieDomains(source) {
  let domains = [
    buildForumsCookieUrl(),
    buildEhCookieUrl(),
    buildExCookieUrl()
  ];
  let byName = /* @__PURE__ */ new Map();
  for (let domain of domains) {
    let cookies = [];
    try {
      cookies = await Network.getCookies(domain);
    } catch (_) {
      cookies = [];
    }
    for (let cookie of cookies) {
      if (!cookie || !cookie.name) {
        continue;
      }
      let name = String(cookie.name);
      let value = String(cookie.value || "");
      if (value.length === 0) {
        continue;
      }
      if (!byName.has(name)) {
        byName.set(name, value);
      }
    }
  }
  let values = [];
  for (let key of source.accountFieldNames) {
    values.push(byName.get(key) || "");
  }
  return values;
}
async function ehentaiActivateAccountProfile(source, profileId) {
  let store = source.loadAccountStore();
  let profile = store.profiles.find((item) => item.id === profileId);
  if (!profile) {
    throw "Account profile not found";
  }
  source.applyCookiesFromValues(profile.values);
  source.clearRuntimeCaches();
  profile.lastUsedAt = (/* @__PURE__ */ new Date()).toISOString();
  store.activeProfileId = profile.id;
  source.saveAccountStore(store);
  return profile;
}
function ehentaiLogoutAccountSession(source) {
  source.clearSessionCookies();
  source.clearRuntimeCaches();
  let store = source.loadAccountStore();
  store.activeProfileId = null;
  source.saveAccountStore(store);
}
function buildRateGalleryPayload({
  galleryId,
  token,
  rating,
  apikey,
  apiuid
}) {
  return {
    gid: galleryId,
    token,
    method: "rategallery",
    rating,
    apikey,
    apiuid
  };
}
function buildVoteCommentPayload({
  galleryId,
  token,
  commentId,
  isUp,
  apikey,
  apiuid
}) {
  return {
    gid: galleryId,
    token,
    method: "votecomment",
    comment_id: commentId,
    comment_vote: isUp ? 1 : -1,
    apikey,
    apiuid
  };
}
function buildImageDispatchPayload({
  galleryId,
  imgKey,
  page,
  mpvkey,
  nl
}) {
  return {
    gid: galleryId,
    imgkey: imgKey,
    method: "imagedispatch",
    page,
    mpvkey,
    nl
  };
}
function buildShowPagePayload({
  galleryId,
  imgKey,
  page,
  showkey,
  nl
}) {
  return {
    gid: galleryId,
    imgkey: imgKey,
    method: "showpage",
    page,
    showkey,
    nl
  };
}
function buildAddFavoriteForm(folderId) {
  return buildFormBody({
    favcat: folderId,
    favnote: "",
    apply: "Add to Favorites",
    update: 1
  });
}
function buildDeleteFavoriteForm() {
  return buildFormBody({
    favcat: "favdel",
    favnote: "",
    apply: "Apply Changes",
    update: 1
  });
}
function buildCommentForm(content) {
  return buildFormBody({
    commenttext_new: content
  });
}
function buildArchiveDownloadForm(aid) {
  if (aid === "0") {
    return buildFormBody({
      dltype: "org",
      dlcheck: "Download Original Archive"
    });
  }
  if (aid === "1") {
    return buildFormBody({
      dltype: "res",
      dlcheck: "Download Resample Archive"
    });
  }
  throw new Error("Invalid archive type");
}
function buildHathDownloadForm(resolution) {
  return buildFormBody({
    hathdl_xres: resolution
  });
}
function domainKey(url) {
  try {
    return new URL(url).hostname;
  } catch (_) {
    return "default";
  }
}
function thumbnailCacheKey(comicId, pageToken) {
  return `${comicId}::${pageToken != null ? pageToken : "0"}`;
}
function ehSafeText(node, fallback) {
  if (node && typeof node.text === "string") {
    return node.text;
  }
  return fallback;
}
function ehSafeAttr(node, key, fallback) {
  if (node && node.attributes && typeof node.attributes[key] !== "undefined") {
    return node.attributes[key];
  }
  return fallback;
}
function parseGalleryList({
  document,
  source,
  url,
  isLeaderBoard
}) {
  function firstNumber(text, fallback) {
    let match = text ? text.match(/\d+/) : null;
    if (!match) {
      return fallback;
    }
    let value = Number(match[0]);
    return isNaN(value) ? fallback : value;
  }
  const t = isLeaderBoard ? 1 : 0;
  const galleries = [];
  for (let item of document.querySelectorAll("table.itg.gltc > tbody > tr")) {
    try {
      let infoCell = item.children.length > 1 + t ? item.children[1 + t] : null;
      if (!infoCell) {
        continue;
      }
      let metaContainer = infoCell.children.length > 2 ? infoCell.children[2] : null;
      let time = ehSafeText(metaContainer && metaContainer.children.length > 0 ? metaContainer.children[0] : null, "");
      let stars = source.getStarsFromPosition(
        ehSafeAttr(metaContainer && metaContainer.children.length > 1 ? metaContainer.children[1] : null, "style", "")
      );
      let coverNode = infoCell;
      if (coverNode && coverNode.children.length > 1) {
        coverNode = coverNode.children[1];
      }
      if (coverNode && coverNode.children.length > 0) {
        coverNode = coverNode.children[0];
      }
      if (coverNode && coverNode.children.length > 0) {
        coverNode = coverNode.children[0];
      }
      let cover = ehSafeAttr(coverNode, "src", "");
      if (cover && cover[0] === "d") {
        cover = ehSafeAttr(coverNode, "data-src", cover);
      }
      let detailsCell = item.children.length > 2 + t ? item.children[2 + t] : null;
      let detailsRoot = detailsCell && detailsCell.children.length > 0 ? detailsCell.children[0] : null;
      let title = ehSafeText(detailsRoot && detailsRoot.children.length > 0 ? detailsRoot.children[0] : null, "Unknown");
      let link = ehSafeAttr(detailsRoot, "href", "");
      let uploader = "";
      let pages = 0;
      try {
        if (url.includes("/favorites.php")) {
          let favNode = infoCell;
          if (favNode.children.length > 1) favNode = favNode.children[1];
          if (favNode.children.length > 1) favNode = favNode.children[1];
          if (favNode.children.length > 1) favNode = favNode.children[1];
          pages = firstNumber(ehSafeText(favNode && favNode.children.length > 1 ? favNode.children[1] : null, ""), 0);
        } else {
          let uploaderCell = item.children.length > 3 + t ? item.children[3 + t] : null;
          pages = firstNumber(ehSafeText(uploaderCell && uploaderCell.children.length > 1 ? uploaderCell.children[1] : null, ""), 0);
          let uploaderAnchor = null;
          if (uploaderCell && uploaderCell.children.length > 0) {
            uploaderAnchor = uploaderCell.children[0];
          }
          if (uploaderAnchor && uploaderAnchor.children.length > 0) {
            uploaderAnchor = uploaderAnchor.children[0];
          }
          uploader = ehSafeText(uploaderAnchor, "");
        }
      } catch (_) {
      }
      let tags = [];
      let language = null;
      let tagContainer = detailsRoot && detailsRoot.children.length > 1 ? detailsRoot.children[1] : null;
      for (let node of tagContainer ? tagContainer.children : []) {
        let tag = ehSafeAttr(node, "title", "");
        if (!tag) {
          continue;
        }
        if (tag.startsWith("language:")) {
          let l = tag.split(":")[1].trim();
          language = l === "translated" ? language : l;
          continue;
        }
        tags.push(tag);
      }
      galleries.push(
        new Comic({
          id: link,
          title,
          subTitle: uploader,
          cover,
          tags,
          description: time,
          stars,
          maxPage: pages,
          language
        })
      );
    } catch (_) {
    }
  }
  for (let item of document.querySelectorAll("div.gl1t")) {
    try {
      let title = ehSafeText(item.querySelector("a"), "Unknown");
      let gl5Rows = item.querySelectorAll("div.gl5t > div > div");
      let time = gl5Rows.find((element) => !isNaN(Date.parse(element.text)));
      time = ehSafeText(time, "");
      let coverPath = ehSafeAttr(item.querySelector("img"), "src", "");
      let stars = source.getStarsFromPosition(
        ehSafeAttr(item.querySelector("div.gl5t > div > div.ir"), "style", "")
      );
      let link = ehSafeAttr(item.querySelector("a"), "href", "");
      let pageElement = gl5Rows.find((element) => element.text.includes("page"));
      let pages = firstNumber(ehSafeText(pageElement, ""), 0);
      galleries.push(
        new Comic({
          id: link,
          title,
          cover: coverPath,
          description: time,
          stars,
          maxPage: pages
        })
      );
    } catch (_) {
    }
  }
  for (let item of document.querySelectorAll("table.itg.glte > tbody > tr")) {
    try {
      let title = ehSafeText(item.querySelector("td.gl2e > div > a > div > div.glink"), "Unknown");
      let gl3Rows = item.querySelectorAll("td.gl2e > div > div.gl3e > div");
      let time = ehSafeText(
        gl3Rows.find((element) => !isNaN(Date.parse(element.text))),
        "Unknown"
      );
      let uploader = ehSafeText(item.querySelector("td.gl2e > div > div.gl3e > div > a"), "Unknown");
      let coverPath = ehSafeAttr(item.querySelector("td.gl1e > div > a > img"), "src", "");
      let stars = source.getStarsFromPosition(
        ehSafeAttr(item.querySelector("td.gl2e > div > div.gl3e > div.ir"), "style", "")
      );
      let link = ehSafeAttr(item.querySelector("td.gl1e > div > a"), "href", "");
      let tags = item.querySelectorAll("div.gt, div.gtl").map((e) => ehSafeAttr(e, "title", ""));
      tags = tags.filter((tag) => !!tag);
      let pages = firstNumber(
        ehSafeText(
          gl3Rows.find((element) => element.text.includes("page")),
          ""
        ),
        0
      );
      let language = null;
      let languageTag = tags.find((e) => e.startsWith("language:") && !e.includes("translated"));
      if (languageTag && languageTag.includes(":")) {
        language = languageTag.split(":")[1].trim();
      }
      galleries.push(
        new Comic({
          id: link,
          title,
          subTitle: uploader,
          cover: coverPath,
          tags,
          description: time,
          stars,
          maxPage: pages,
          language
        })
      );
    } catch (_) {
    }
  }
  for (let item of document.querySelectorAll("table.itg.gltm > tbody > tr")) {
    try {
      let title = ehSafeText(item.querySelector("td.gl3m > a > div.glink"), "Unknown");
      let gl2Rows = item.querySelectorAll("td.gl2m > div");
      let time = ehSafeText(
        gl2Rows.find((element) => !isNaN(Date.parse(element.text))),
        "Unknown"
      );
      let uploader = ehSafeText(item.querySelector("td.gl5m > div > a"), "Unknown");
      let coverNode = item.querySelector("td.gl2m > div > div > img");
      let coverPath = ehSafeAttr(coverNode, "src", "");
      if (coverPath && coverPath[0] === "d") {
        coverPath = ehSafeAttr(coverNode, "data-src", coverPath);
      }
      let stars = source.getStarsFromPosition(
        ehSafeAttr(item.querySelector("td.gl4m > div.ir"), "style", "")
      );
      let link = ehSafeAttr(item.querySelector("td.gl3m > a"), "href", "");
      galleries.push(
        new Comic({
          id: link,
          title,
          subTitle: uploader,
          cover: coverPath,
          description: time,
          stars
        })
      );
    } catch (_) {
    }
  }
  const next = ehSafeAttr(document.querySelector("a#dnext"), "href", void 0);
  return { comics: galleries, next };
}
function parseGalleryDetails(document) {
  function firstMatch(text, regExp) {
    if (!text) {
      return null;
    }
    let match2 = regExp.exec(text);
    return match2 ? match2[0] : null;
  }
  let tags = /* @__PURE__ */ new Map();
  for (let tr of document.querySelectorAll(
    "div#taglist > table > tbody > tr"
  )) {
    let keyNode = tr.children.length > 0 ? tr.children[0] : null;
    let valuesNode = tr.children.length > 1 ? tr.children[1] : null;
    let keyText = ehSafeText(keyNode, "");
    if (!keyText) {
      continue;
    }
    let values = [];
    let children = valuesNode ? valuesNode.children : [];
    for (let e of children) {
      try {
        let target = e.children.length > 0 ? e.children[0] : null;
        let onclick = target && target.attributes ? target.attributes["onclick"] : null;
        if (!onclick) {
          continue;
        }
        let parts = onclick.split(":");
        if (parts.length < 2) {
          continue;
        }
        let value = parts[1].split("'")[0];
        if (value) {
          values.push(value);
        }
      } catch (_) {
      }
    }
    tags.set(keyText.substring(0, keyText.length - 1), values);
  }
  let maxPage = "1";
  for (let element of document.querySelectorAll("td.gdt2")) {
    if (element.text.includes("page")) {
      let matched = firstMatch(element.text, /\d+/);
      if (matched) {
        maxPage = matched;
      }
    }
  }
  let isFavorited = ehSafeText(document.querySelector("a#favoritelink"), "") !== " Add to Favorites";
  let folder = null;
  if (isFavorited) {
    let favNode = document.querySelector("div#fav");
    let style = null;
    if (favNode && favNode.children.length > 0 && favNode.children[0].attributes) {
      style = favNode.children[0].attributes["style"];
    }
    if (style && style.includes("background-position:0px -")) {
      let parts = style.split("background-position:0px -");
      if (parts.length > 1) {
        let positionText = parts[1].split("px;")[0];
        let position = Number(positionText);
        if (!isNaN(position)) {
          folder = ((position - 2) / 19).toString();
        }
      }
    }
  }
  let coverPath = "";
  let coverNode = document.querySelector("div#gleft > div#gd1 > div");
  let coverStyle = coverNode && coverNode.attributes ? coverNode.attributes["style"] : "";
  let coverMatch = RegExp(
    "https?://([-a-zA-Z0-9.]+(/\\S*)?\\.(?:jpg|jpeg|gif|png|webp))"
  ).exec(coverStyle || "");
  if (coverMatch) {
    coverPath = coverMatch[0];
  }
  let uploaderNode = document.getElementById("gdn");
  let uploader = uploaderNode && uploaderNode.children.length > 0 ? uploaderNode.children[0].text : void 0;
  let _ratingLabel = document.getElementById("rating_label");
  let _labelText = _ratingLabel ? _ratingLabel.text : "";
  let _parts = _labelText ? _labelText.split(":") : [];
  let _star = _parts.length > 1 ? _parts[1].trim() : "0";
  let stars = Number(_star);
  let category = ehSafeText(document.querySelector("div.cs"), "Unknown");
  tags.set("Category", [category]);
  if (uploader) {
    tags.set("uploader", [uploader]);
  }
  let time = ehSafeText(
    document.querySelector("div#gdd > table > tbody > tr > td.gdt2"),
    ""
  );
  let script = document.querySelectorAll("script").find((e) => e.text.includes("var token"));
  let reg = RegExp("var\\s+(\\w+)\\s*=\\s*(.*?);", "g");
  let variables = /* @__PURE__ */ new Map();
  let scriptText = script && script.text ? script.text : "";
  let match;
  while ((match = reg.exec(scriptText)) !== null) {
    variables.set(match[1], match[2]);
  }
  let title = ehSafeText(document.querySelector("h1#gn"), "Unknown");
  let subtitle = ehSafeText(document.querySelector("h1#gj"), null);
  if (subtitle != null && subtitle.trim() === "") {
    subtitle = null;
  }
  return {
    title,
    subtitle,
    coverPath,
    tags,
    stars,
    maxPage: Number(maxPage),
    isFavorited,
    folder,
    time,
    token: variables.get("token"),
    apikey: variables.get("apikey"),
    uid: variables.get("apiuid")
  };
}
function parseThumbnailPage(document, next) {
  const parseImageUrl = (e) => {
    let style = ehSafeAttr(e, "style", "");
    if (!style) {
      return "";
    }
    let width = 0;
    let height = 0;
    let widthMatch = style.match(/width:(\d+)px/);
    let heightMatch = style.match(/height:(\d+)px/);
    if (widthMatch) {
      width = Number(widthMatch[1]);
    }
    if (heightMatch) {
      height = Number(heightMatch[1]);
    }
    let styleParts = style.split("background:transparent url(");
    if (styleParts.length < 2) {
      return "";
    }
    let r = styleParts[1];
    let url = r.split(")")[0];
    if (!url) {
      return "";
    }
    let range = "";
    if (r.includes("px")) {
      let positionParts = r.split(") -");
      if (positionParts.length > 1) {
        let position = Number(positionParts[1].split("px")[0]);
        if (!isNaN(position)) {
          range += `x=${position}-${position + width}`;
        }
      }
    }
    if (height) range += `${range ? "&" : ""}y=0-${height}`;
    if (range) url += `@${range}`;
    return url;
  };
  const collectImageUrls = (selector, extractor) => {
    return document.querySelectorAll(selector).map((node) => extractor(node)).filter((url) => !!url);
  };
  let images = document.querySelectorAll("div.gdtm > div").map((e) => parseImageUrl(e)).filter((url) => !!url);
  images.push(
    ...collectImageUrls("div.gdtl > a > img", (e) => ehSafeAttr(e, "src", ""))
  );
  if (images.length === 0) {
    const fallbackSelectors = ["div.gt100 > a > div", "div.gt200 > a > div"];
    for (let selector of fallbackSelectors) {
      images.push(
        ...collectImageUrls(selector, (e) => {
          let target = e.children.length === 0 ? e : e.children[0];
          return parseImageUrl(target);
        })
      );
    }
  }
  let urls = collectImageUrls(
    "table.ptb > tbody > tr > td > a",
    (e) => ehSafeAttr(e, "href", "")
  );
  let maxPage = 0;
  for (let e of urls) {
    let parts = e.split("=");
    let n = Number(parts.length > 1 ? parts[1] : "");
    if (!isNaN(n) && n > maxPage) {
      maxPage = n;
    }
  }
  let current = next ? Number(next) : 0;
  current += 1;
  let nextToken = current > maxPage ? null : current.toString();
  let imagePageUrls = collectImageUrls("div#gdt a", (e) => ehSafeAttr(e, "href", ""));
  return {
    thumbnails: images,
    urls: imagePageUrls,
    next: nextToken
  };
}
function parseDispatchKey(document) {
  let scripts = document.querySelectorAll("script");
  let showScript = null;
  let mpvScriptNode = null;
  for (let script of scripts) {
    let text = ehSafeText(script, "");
    if (!showScript && text.includes("showkey")) {
      showScript = script;
    }
    if (!mpvScriptNode && text.includes("mpvkey")) {
      mpvScriptNode = script;
    }
    if (showScript && mpvScriptNode) {
      break;
    }
  }
  if (showScript) {
    let reg = RegExp('showkey="(.*?)"', "g");
    let match = reg.exec(ehSafeText(showScript, ""));
    if (match) {
      return { showkey: match[1] };
    }
  }
  let scriptText = ehSafeText(mpvScriptNode, "");
  if (scriptText) {
    let mpvkey = "";
    let imageKeys = [];
    let statements = scriptText.split(";");
    let mpvStatement = statements.find((e) => e.includes("mpvkey"));
    if (mpvStatement) {
      let cleaned = mpvStatement.replace(/ /g, "");
      let parts = cleaned.split("=");
      if (parts.length > 1) {
        mpvkey = parts[1].replace(/"/g, "");
      }
    }
    let imageStatement = statements.find((e) => e.includes("imagelist"));
    if (imageStatement) {
      let cleaned = imageStatement.replace(/ /g, "");
      let parts = cleaned.split("=");
      if (parts.length > 1) {
        try {
          let parsed = JSON.parse(parts[1]);
          imageKeys = Array.isArray(parsed) ? parsed.map((e) => e && typeof e.k !== "undefined" ? e.k : null).filter((k) => k != null) : [];
        } catch (_) {
          imageKeys = [];
        }
      }
    }
    if (mpvkey || imageKeys.length > 0) {
      return { mpvkey, imageKeys };
    }
  }
  throw "Failed to get dispatch key";
}
function parseComments(document) {
  let comments = [];
  for (let c of document.querySelectorAll("div.c1")) {
    let name = ehSafeText(c.querySelector("div.c3 > a"), "");
    let _c3 = c.querySelector("div.c3");
    let _text = _c3 && _c3.text ? _c3.text : null;
    let _posted = _text ? _text.split("Posted on") : [];
    let _afterPosted = _posted.length > 1 ? _posted[1] : "";
    let _byParts = _afterPosted ? _afterPosted.split("by") : [];
    let _afterBy = _byParts.length > 0 ? _byParts[0] : "";
    let time = _afterBy && _afterBy.trim ? _afterBy.trim() : "unknown";
    let content = "";
    let contentNode = c.querySelector("div.c6");
    if (typeof APP !== "undefined" && APP && APP.version || typeof appVersion !== "undefined") {
      content = contentNode && typeof contentNode.innerHTML === "string" ? contentNode.innerHTML : "";
    } else {
      content = ehSafeText(contentNode, "");
    }
    let score = Number(ehSafeText(c.querySelector("div.c5 > span"), ""));
    if (isNaN(score)) {
      score = null;
    }
    let id = "0";
    let previousName = ehSafeAttr(c.previousElementSibling, "name");
    let idMatch = previousName ? previousName.match(/\d+/) : null;
    if (idMatch) {
      id = idMatch[0];
    }
    let upStyle = ehSafeAttr(c.querySelector(`a#comment_vote_up_${id}`), "style");
    let downStyle = ehSafeAttr(c.querySelector(`a#comment_vote_down_${id}`), "style");
    let isUp = typeof upStyle === "string" && upStyle.length > 0;
    let isDown = typeof downStyle === "string" && downStyle.length > 0;
    comments.push(
      new Comment({
        id,
        content,
        time,
        userName: name,
        score,
        voteStatus: isUp ? 1 : isDown ? -1 : 0
      })
    );
  }
  return {
    comments,
    maxPage: 1
  };
}
function parseArchiveOptions(document, baseUrl) {
  let body = document.querySelector("div#db");
  let index = baseUrl.includes("exhentai") ? 1 : 3;
  let archives = [];
  let hathTable = document.querySelector("table");
  if (hathTable) {
    let hathCells = hathTable.querySelectorAll("td");
    for (let cell of hathCells) {
      let link = cell.querySelector("a");
      if (link) {
        let onclick = link.attributes ? link.attributes["onclick"] : null;
        let resolutionMatch = onclick ? onclick.match(/do_hathdl\('([^']+)'\)/) : null;
        if (resolutionMatch) {
          let resolution = resolutionMatch[1];
          let linkText = ehSafeText(link, "Unknown");
          let paragraphs = cell.querySelectorAll("p");
          let size = paragraphs.length > 1 ? ehSafeText(paragraphs[1], "Unknown") : "Unknown";
          let cost = paragraphs.length > 2 ? ehSafeText(paragraphs[2], "Unknown") : "Unknown";
          archives.push({
            id: `h@h_${resolution}`,
            title: `H@H ${linkText}`,
            description: `Size: ${size}, Cost: ${cost}`
          });
        }
      }
    }
  }
  let origin = null;
  if (body && body.children.length > index && body.children[index].children.length > 0) {
    origin = body.children[index].children[0];
  }
  if (origin) {
    let originCost = ehSafeText(origin.querySelector("div > strong"), "Unknown");
    let originSize = ehSafeText(origin.querySelector("p > strong"), "Unknown");
    archives.push({
      id: "0",
      title: "Original",
      description: `Cost: ${originCost}, Size: ${originSize}`
    });
  }
  let resample = null;
  if (body && body.children.length > index && body.children[index].children.length > 1) {
    resample = body.children[index].children[1];
  }
  if (resample) {
    let resampleCost = ehSafeText(resample.querySelector("div > strong"), "Unknown");
    let resampleSize = ehSafeText(resample.querySelector("p > strong"), "Unknown");
    archives.push({
      id: "1",
      title: "Resample",
      description: `Cost: ${resampleCost}, Size: ${resampleSize}`
    });
  }
  return archives;
}
function createSearchFeature(source) {
  return {
    /**
     * load search result with next page token
     * @param keyword {string}
     * @param options {(string)[]} - options from optionList
     * @param next {string | null}
     * @returns {Promise<{comics: Comic[], maxPage: number}>}
     */
    loadNext: async (keyword, options, next) => {
      let category = [];
      try {
        category = JSON.parse(options[0]);
      } catch (_) {
        throw "Failed to parse search options";
      }
      let stars = options[1];
      let language = options[2];
      let fcats = 1023;
      if (!Array.isArray(category)) {
        category = [category];
      }
      for (let c of category) {
        fcats -= 1 << Number(c);
      }
      if (language && !keyword.includes("language:")) {
        keyword += ` language:${language}`;
      }
      let url = buildSearchUrl(source.baseUrl, keyword, fcats, stars);
      return source.getGalleries(next != null ? next : url, false);
    },
    // provide options for search
    optionList: [
      {
        // type: select, multi-select, dropdown
        type: "multi-select",
        // For a single option, use `-` to separate the value and text, left for value, right for text
        options: [
          "0-Misc",
          "1-Doujinshi",
          "2-Manga",
          "3-Artist CG",
          "4-Game CG",
          "5-Image Set",
          "6-Cosplay",
          "7-Asian Porn",
          "8-Non-H",
          "9-Western"
        ],
        // option label
        label: "Category",
        // default selected options
        default: ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"]
      },
      {
        // type: select, multi-select, dropdown
        // For select, there is only one selected value
        // For multi-select, there are multiple selected values or none. The `load` function will receive a json string which is an array of selected values
        // For dropdown, there is one selected value at most. If no selected value, the `load` function will receive a null
        type: "dropdown",
        // For a single option, use `-` to separate the value and text, left for value, right for text
        options: ["-<none>", "0-0", "1-1", "2-2", "3-3", "4-4", "5-5"],
        // option label
        label: "Min Stars"
      },
      {
        // type: select, multi-select, dropdown
        type: "dropdown",
        // For a single option, use `-` to separate the value and text, left for value, right for text
        options: [
          "-<none>",
          "chinese-Chinese",
          "english-English",
          "japanese-Japanese"
        ],
        // option label
        label: "Language"
      }
    ],
    // enable tags suggestions
    enableTagsSuggestions: true
  };
}
function createFavoritesFeature(source) {
  return {
    // whether support multi folders
    multiFolder: true,
    singleFolderForSingleComic: true,
    /**
     * add or delete favorite.
     * throw `Login expired` to indicate login expired, App will automatically re-login and re-add/delete favorite
     * @param comicId {string}
     * @param folderId {string}
     * @param isAdding {boolean} - true for add, false for delete
     * @param favoriteId {string?} - [Comic.favoriteId]
     * @returns {Promise<any>} - return any value to indicate success
     */
    addOrDelFavorite: async (comicId, folderId, isAdding, favoriteId) => {
      let parsed = source.parseUrl(comicId);
      let id = parsed.id;
      let token = parsed.token;
      const url = buildGalleryPopupUrl(source.baseUrl, id, token);
      if (isAdding) {
        let res = await source.requestClient.post(
          url,
          {},
          buildAddFavoriteForm(folderId),
          {
            action: "Failed to add favorite",
            requestKey: `favorite:add:${comicId}:${folderId}`,
            mutation: true,
            maxRetries: 0,
            headerProfile: "form-urlencoded"
          }
        );
        source.requireStatus("Failed to add favorite", res);
        source.requireHtmlBody("Failed to add favorite", res);
        return "ok";
      } else {
        let res = await source.requestClient.post(
          url,
          {},
          buildDeleteFavoriteForm(),
          {
            action: "Failed to delete favorite",
            requestKey: `favorite:del:${comicId}`,
            mutation: true,
            maxRetries: 0,
            headerProfile: "form-urlencoded"
          }
        );
        source.requireStatus("Failed to delete favorite", res);
        source.requireHtmlBody("Failed to delete favorite", res);
        return "ok";
      }
    },
    /**
     * load favorite folders.
     * throw `Login expired` to indicate login expired, App will automatically re-login retry.
     * if comicId is not null, return favorite folders which contains the comic.
     * @param comicId {string?}
     * @returns {Promise<{folders: {[p: string]: string}, favorited: string[]}>} - `folders` is a map of folder id to folder name, `favorited` is a list of folder id which contains the comic
     */
    loadFolders: async (comicId) => {
      try {
        await source.checkEHEvent();
      } catch (_) {
      }
      let res = await source.requestClient.get(
        buildFavoritesUrl(source.baseUrl, "-1"),
        {},
        {
          action: "Failed to load favorite folders",
          requestKey: "favorites:folders"
        }
      );
      source.requireStatus("Failed to load favorite folders", res);
      source.requireHtmlBody("Failed to load favorite folders", res);
      let folders = await source.withDocument(res.body, async (document) => {
        var _a, _b, _c;
        let map = /* @__PURE__ */ new Map();
        map.set("-1", "All");
        let sum = 0;
        for (let item of document.querySelectorAll("div.fp")) {
          if (item.text === "Show All Favorites") continue;
          let name = (_b = (_a = item.children[2]) == null ? void 0 : _a.text) != null ? _b : `Favorite ${map.size}`;
          let length = (_c = item.children[0]) == null ? void 0 : _c.text;
          if (length) {
            name += ` (${length})`;
            sum += +length;
          }
          map.set((map.size - 1).toString(), name);
        }
        map.set("-1", `All (${sum})`);
        return map;
      });
      let favorited = [];
      if (comicId) {
        let comic = await source.comic.loadInfo(comicId);
        if (comic.isFavorite) {
          favorited.push(comic.folder);
        }
      }
      return {
        folders,
        favorited
      };
    },
    loadNext: async (next, folder) => {
      let url = buildFavoritesUrl(source.baseUrl, folder);
      return source.getGalleries(next != null ? next : url, false);
    }
  };
}
function createComicFeature(source) {
  return {
    /**
     * load comic info
     * @param id {string}
     * @returns {Promise<ComicDetails>}
     */
    loadInfo: async (id) => {
      if (source.galleryInfoCache.has(id)) {
        return source.galleryInfoCache.get(id);
      }
      source.checkEHEvent().catch(() => {
      });
      let res = await source.requestClient.get(
        id,
        {},
        {
          action: "Failed to load gallery details",
          requestKey: `gallery:${id}`,
          headerProfile: "gallery-view"
        }
      );
      source.requireStatus("Failed to load gallery details", res);
      source.requireHtmlBody("Failed to load gallery details", res);
      let comic = await source.withDocument(res.body, async (document) => {
        var _a;
        if (source.isLogged && source.loadSetting("hvevent")) {
          const eventPane = document.getElementById("eventpane");
          if (eventPane != null) {
            const hvUrl = (_a = eventPane.querySelector("div > a")) == null ? void 0 : _a.attributes["href"];
            if (hvUrl != null) {
              UI.showDialog("HentaiVerse", source.translate("hentaiverse"), [
                {
                  text: source.translate("cancel"),
                  callback: () => {
                  }
                },
                {
                  text: source.translate("fight"),
                  callback: () => {
                    UI.launchUrl(hvUrl);
                  }
                }
              ]);
            }
          }
        }
        const parsed = parseGalleryDetails(document);
        let comments = source.comic.parseComments(document);
        let details = new ComicDetails({
          id,
          title: parsed.title,
          subTitle: parsed.subtitle,
          cover: parsed.coverPath,
          tags: parsed.tags,
          stars: parsed.stars,
          maxPage: parsed.maxPage,
          isFavorite: parsed.isFavorited,
          uploadTime: parsed.time,
          url: id,
          comments: comments.comments
        });
        details.folder = parsed.folder;
        details.token = parsed.token;
        source.apikey = parsed.apikey;
        if (source.apikey && source.apikey[0] === '"') {
          source.apikey = source.apikey.substring(1, source.apikey.length - 1);
        }
        source.uid = parsed.uid;
        return details;
      });
      source.galleryInfoCache.set(id, comic);
      return comic;
    },
    /**
     * [Optional] load thumbnails of a comic
     * @param id {string}
     * @param next {string?} - next page token, null for first page
     * @returns {Promise<{thumbnails: string[], next: string?, urls: string[]}>} - `next` is next page token, null for no more
     */
    loadThumbnails: async (id, next) => {
      const cacheKey = thumbnailCacheKey(id, next);
      if (source.thumbnailCache.has(cacheKey)) {
        return source.thumbnailCache.get(cacheKey);
      }
      let url = buildGalleryPageUrl(id, next);
      let res = await source.requestClient.get(
        url,
        {
          "cache-time": "long",
          "prevent-parallel": "true"
        },
        {
          action: "Failed to load thumbnails",
          requestKey: `thumbnails:${cacheKey}`,
          headerProfile: "gallery-view"
        }
      );
      source.requireStatus("Failed to load thumbnails", res);
      source.requireHtmlBody("Failed to load thumbnails", res);
      const parsed = await source.withDocument(res.body, async (document) => {
        return parseThumbnailPage(document, next);
      });
      source.thumbnailCache.set(cacheKey, parsed);
      return parsed;
    },
    /**
     * rate a comic
     * @param id
     * @param rating {number} - [0-10] app use 5 stars, 1 rating = 0.5 stars,
     * @returns {Promise<any>}
     */
    starRating: async (id, rating) => {
      const parsed = source.parseUrl(id);
      let res = await source.requestClient.post(
        source.apiUrl,
        {},
        buildRateGalleryPayload({
          galleryId: parsed.id,
          token: parsed.token,
          rating,
          apikey: source.apikey,
          apiuid: source.uid
        }),
        {
          action: "Failed to submit rating",
          requestKey: `rate:${id}:${rating}`,
          mutation: true,
          maxRetries: 0,
          classifyBody: false,
          headerProfile: "json-api"
        }
      );
      source.requireStatus("Failed to submit rating", res);
      return "ok";
    },
    getKey: async (url) => {
      if (source.keyCache.has(url)) {
        return source.keyCache.get(url);
      }
      let res = await source.requestClient.get(
        url,
        {
          "cache-time": "long",
          "prevent-parallel": "true"
        },
        {
          action: "Failed to load dispatch key",
          requestKey: `key:${url}`
        }
      );
      source.requireStatus("Failed to load dispatch key", res);
      source.requireHtmlBody("Failed to load dispatch key", res);
      const parsed = await source.withDocument(res.body, async (document) => {
        return parseDispatchKey(document);
      });
      source.keyCache.set(url, parsed);
      return parsed;
    },
    /**
     * load images of a chapter
     * @param comicId {string}
     * @param epId {string?}
     * @returns {Promise<{images: string[]}>}
     */
    loadEp: async (comicId, epId) => {
      let comic = await source.comic.loadInfo(comicId);
      return {
        images: Array.from({ length: comic.maxPage }, (_, i) => i.toString())
      };
    },
    /**
     * [Optional] provide configs for an image loading
     * @param image
     * @param comicId
     * @param epId
     * @param nl
     * @returns {{}}
     */
    onImageLoad: async (image, comicId, epId, nl) => {
      return source.imageSessions.load({ image, comicId, epId, nl, attempt: 0 });
    },
    /**
     * [Optional] provide configs for a thumbnail loading
     * @param url {string}
     * @returns {{}}
     */
    onThumbnailLoad: (url) => {
      url = normalizeThumbnailHost(url);
      return {
        url,
        headers: source.buildRequestHeaders(
          "GET",
          url,
          {},
          { headerProfile: "thumbnail" }
        )
      };
    },
    parseComments: (document) => {
      return parseComments(document);
    },
    /**
     * [Optional] load comments
     * @param comicId {string}
     * @param subId {string?} - ComicDetails.subId
     * @param page {number}
     * @param replyTo {string?} - commentId to reply, not null when reply to a comment
     * @returns {Promise<{comments: Comment[], maxPage: number?}>}
     */
    loadComments: async (comicId, subId, page, replyTo) => {
      let res = await source.requestClient.get(
        buildCommentsUrl(comicId),
        {},
        {
          action: "Failed to load comments",
          requestKey: `comments:${comicId}`,
          headerProfile: "gallery-view"
        }
      );
      source.requireStatus("Failed to load comments", res);
      source.requireHtmlBody("Failed to load comments", res);
      return source.withDocument(res.body, async (document) => {
        return source.comic.parseComments(document);
      });
    },
    /**
     * [Optional] send a comment, return any value to indicate success
     * @param comicId {string}
     * @param subId {string?} - ComicDetails.subId
     * @param content {string}
     * @param replyTo {string?} - commentId to reply, not null when reply to a comment
     * @returns {Promise<any>}
     */
    sendComment: async (comicId, subId, content, replyTo) => {
      let res = await source.requestClient.post(
        comicId,
        {},
        buildCommentForm(content),
        {
          action: "Failed to submit comment",
          requestKey: `comment:${comicId}`,
          mutation: true,
          maxRetries: 0,
          headerProfile: "form-urlencoded",
          refererUrl: comicId
        }
      );
      if (res.status >= 400) {
        throw source.formatResponseError("Failed to submit comment", res);
      }
      source.requireHtmlBody("Failed to submit comment", res);
      await source.withDocument(res.body, async (document) => {
        const errorNode = document.querySelector("p.br");
        if (errorNode) {
          throw errorNode.text;
        }
      });
      return "ok";
    },
    /**
     * [Optional] vote a comment
     * @param id {string} - comicId
     * @param subId {string?} - ComicDetails.subId
     * @param commentId {string} - commentId
     * @param isUp {boolean} - true for up, false for down
     * @param isCancel {boolean} - true for cancel, false for vote
     * @returns {Promise<number>} - new score
     */
    voteComment: async (id, subId, commentId, isUp, isCancel) => {
      if (source.apikey == null || source.uid == null) {
        throw "Login required";
      }
      const parsed = source.parseUrl(id);
      let res = await source.requestClient.post(
        source.apiUrl,
        {},
        buildVoteCommentPayload({
          galleryId: parsed.id,
          token: parsed.token,
          commentId,
          isUp,
          apikey: source.apikey,
          apiuid: source.uid
        }),
        {
          action: "Failed to vote comment",
          requestKey: `vote:${id}:${commentId}:${isUp ? "up" : "down"}`,
          mutation: true,
          maxRetries: 0,
          classifyBody: false,
          headerProfile: "json-api"
        }
      );
      source.requireStatus("Failed to vote comment", res);
      let json = source.parseJsonResponse("Failed to vote comment", res);
      if (json.error) {
        throw json.error;
      }
      return json.comment_score;
    },
    archive: {
      getArchives: async (cid) => {
        await source.comic.loadInfo(cid);
        let urlParseResult = source.parseUrl(cid);
        let gid = urlParseResult.id;
        let token = urlParseResult.token;
        const archiveUrl = buildArchiverUrl(source.baseUrl, gid, token);
        let res = await source.requestClient.get(
          archiveUrl,
          {},
          {
            action: "Failed to load archive options",
            requestKey: `archive:options:${cid}`
          }
        );
        source.requireStatus("Failed to load archive options", res);
        source.requireHtmlBody("Failed to load archive options", res);
        return source.withDocument(res.body, async (document) => {
          return parseArchiveOptions(document, source.baseUrl);
        });
      },
      getDownloadUrl: async (cid, aid) => {
        let urlParseResult = source.parseUrl(cid);
        let gid = urlParseResult.id;
        let token = urlParseResult.token;
        const archiveUrl = buildArchiverUrl(source.baseUrl, gid, token);
        if (aid.startsWith("h@h_")) {
          let resolution = aid.substring(4);
          let hathRes = await source.requestClient.post(
            archiveUrl,
            {},
            buildHathDownloadForm(resolution),
            {
              action: "Failed to send H@H download command",
              requestKey: `archive:hath:${cid}:${resolution}`,
              mutation: true,
              maxRetries: 0,
              headerProfile: "form-urlencoded"
            }
          );
          source.requireStatus("Failed to send H@H download command", hathRes);
          source.requireHtmlBody("Failed to send H@H download command", hathRes);
          await source.withDocument(hathRes.body, async (hathDocument) => {
            let errorElement = hathDocument.querySelector("p.br");
            if (errorElement) {
              let errorMessage = errorElement.text;
              if (errorMessage.includes("H@H client")) {
                throw "You need an H@H client associated with your account to use this feature";
              } else if (errorMessage.includes("offline")) {
                throw "Your H@H client appears to be offline. Please start it and try again";
              } else if (errorMessage.includes("resolution")) {
                throw "This gallery cannot be downloaded at the selected resolution";
              } else {
                throw errorMessage;
              }
            }
          });
          let resolutionText = resolution === "org" ? "Original" : resolution === "800" ? "800x" : resolution === "1280" ? "1280x" : resolution === "1920" ? "1920x" : resolution === "2560" ? "2560x" : resolution;
          return "";
        }
        let res = await source.requestClient.post(
          archiveUrl,
          {},
          buildArchiveDownloadForm(aid),
          {
            action: "Failed to create archive download",
            requestKey: `archive:create:${cid}:${aid}`,
            mutation: true,
            maxRetries: 0,
            headerProfile: "form-urlencoded"
          }
        );
        source.requireStatus("Failed to create archive download", res);
        source.requireHtmlBody("Failed to create archive download", res);
        let link = await source.withDocument(res.body, async (document) => {
          var _a;
          return (_a = document.querySelector("a")) == null ? void 0 : _a.attributes["href"];
        });
        if (!link) {
          throw "Failed to get download link";
        }
        let res2 = await source.requestClient.get(
          link,
          {},
          {
            action: "Failed to load archive download page",
            requestKey: `archive:page:${link}`,
            networkClient: "dart-io"
            // The server is uncomfortable with the default client
          }
        );
        source.requireStatus("Failed to load archive download page", res2);
        source.requireHtmlBody("Failed to load archive download page", res2);
        let link2 = await source.withDocument(res2.body, async (document) => {
          var _a;
          return (_a = document.querySelector("a")) == null ? void 0 : _a.attributes["href"];
        });
        let resultLink = buildArchiveResultUrl(link, link2);
        if (!resultLink) {
          throw "Failed to build final download URL";
        }
        let test = await source.requestClient.head(
          resultLink,
          {},
          {
            action: "Failed to validate archive link",
            requestKey: `archive:head:${resultLink}`,
            classifyBody: false,
            networkClient: "dart-io"
          }
        );
        if (test.status === 410) {
          throw "IP quota exhausted.";
        }
        return resultLink;
      }
    },
    /**
     * [Optional] Handle tag click event
     * @param namespace {string}
     * @param tag {string}
     * @returns {{action: string, keyword: string, param: string?}}
     */
    onClickTag: (namespace, tag) => {
      if (namespace == "Category") {
        const categories = [
          "misc",
          "doujinshi",
          "manga",
          "artist cg",
          "game cg",
          "image set",
          "cosplay",
          "asian porn",
          "non-h",
          "western"
        ];
        return {
          page: "search",
          attributes: {
            keyword: "",
            options: [categories.indexOf(tag.toLowerCase()).toString(), "", ""]
          }
        };
      }
      if (tag.includes(" ")) {
        tag = `"${tag}"`;
      }
      return {
        // 'search' or 'category'
        action: "search",
        keyword: `${namespace}:${tag}`,
        // {string?} only for category action
        param: null
      };
    },
    /**
     * [Optional] Handle links
     */
    link: {
      /**
       * set accepted domains
       */
      domains: ["e-hentai.org", "exhentai.org"],
      /**
       * parse url to comic id
       * @param url {string}
       * @returns {string | null}
       */
      linkToId: (url) => {
        return normalizeGalleryLink(source.baseUrl, url);
      }
    },
    enableTagsTranslate: true
  };
}
function createSettings(source) {
  return Object.freeze({
    domain: {
      title: "domain",
      type: "select",
      options: [
        {
          value: "e-hentai.org"
        },
        {
          value: "exhentai.org"
        }
      ],
      default: "e-hentai.org"
    },
    ehevent: {
      title: "ehevent",
      type: "switch",
      default: false
    },
    hvevent: {
      title: "hvevent",
      type: "switch",
      default: false
    },
    account_switch: {
      title: "accountSwitch",
      type: "callback",
      buttonText: "accountSwitchButton",
      callback: async () => {
        let store = source.loadAccountStore();
        if (!store.profiles.length) {
          UI.showMessage(source.translate("noSavedAccounts"));
          return;
        }
        let options = store.profiles.map((profile, index) => {
          let name = source.getAccountDisplayName(profile, index);
          if (store.activeProfileId === profile.id) {
            return `${name} *`;
          }
          return name;
        });
        let initialIndex = store.profiles.findIndex((profile) => {
          return profile.id === store.activeProfileId;
        });
        if (initialIndex < 0) {
          initialIndex = 0;
        }
        let selectedIndex = await UI.showSelectDialog(
          source.translate("accountSwitch"),
          options,
          initialIndex
        );
        if (selectedIndex == null || selectedIndex < 0 || selectedIndex >= store.profiles.length) {
          return;
        }
        let selected = store.profiles[selectedIndex];
        await source.activateAccountProfile(selected.id);
        UI.showMessage(source.translate("accountSwitched"));
      }
    }
  });
}
function freezeLocaleTable(table) {
  return Object.freeze(table);
}
const commonKeys = freezeLocaleTable({
  "H@H Original": "H@H Original",
  "H@H 800x": "H@H 800x",
  "H@H 1280x": "H@H 1280x",
  "H@H 1920x": "H@H 1920x",
  "H@H 2560x": "H@H 2560x"
});
const enBase = freezeLocaleTable({
  domain: "Domain",
  ehevent: "Trigger Dawn Event",
  hvevent: "HV Encounter Alert",
  hentaiverse: "You have encountered a monster!",
  fight: "Fight",
  cancel: "Cancel",
  language: "Language",
  artist: "Artist",
  male: "Male",
  female: "Female",
  mixed: "Mixed",
  other: "Other",
  parody: "Parody",
  character: "Character",
  group: "Group",
  cosplayer: "Cosplayer",
  reclass: "Reclass",
  uploader: "Uploader",
  Languages: "Languages",
  Artists: "Artists",
  Characters: "Characters",
  Groups: "Groups",
  Tags: "Tags",
  Parodies: "Parodies",
  Categories: "Categories",
  Category: "Category",
  "Min Stars": "Min Stars",
  Language: "Language",
  Original: "Original",
  Resample: "Resample",
  account: "Account",
  accountSwitch: "Switch Account",
  accountSwitchButton: "Choose Account",
  noSavedAccounts: "No saved accounts",
  accountSwitched: "Account switched"
});
const zhCNBase = freezeLocaleTable({
  domain: "域名",
  ehevent: "触发黎明事件",
  hvevent: "提示HV遭遇战",
  hentaiverse: "你遇到了怪物！",
  fight: "战斗",
  cancel: "取消",
  language: "语言",
  artist: "画师",
  male: "男性",
  female: "女性",
  mixed: "混合",
  other: "其它",
  parody: "原作",
  character: "角色",
  group: "团队",
  cosplayer: "Coser",
  reclass: "重新分类",
  uploader: "上传者",
  Languages: "语言",
  Artists: "画师",
  Characters: "角色",
  Groups: "团队",
  Tags: "标签",
  Parodies: "原作",
  Categories: "分类",
  Category: "分类",
  "Min Stars": "最少星星",
  Language: "语言",
  Original: "原版",
  Resample: "重采样",
  account: "账号",
  accountSwitch: "切换账号",
  accountSwitchButton: "选择账号",
  noSavedAccounts: "没有已保存的账号",
  accountSwitched: "已切换账号"
});
const zhTWBase = freezeLocaleTable({
  domain: "域名",
  ehevent: "觸發黎明事件",
  hvevent: "提示HV遭遇戰",
  hentaiverse: "你遇到了怪物！",
  fight: "戰鬥",
  cancel: "取消",
  language: "語言",
  artist: "畫師",
  male: "男性",
  female: "女性",
  mixed: "混合",
  other: "其他",
  parody: "原作",
  character: "角色",
  group: "團隊",
  cosplayer: "Coser",
  reclass: "重新分類",
  uploader: "上傳者",
  Languages: "語言",
  Artists: "畫師",
  Characters: "角色",
  Groups: "團隊",
  Tags: "標籤",
  Parodies: "原作",
  Categories: "分類",
  Category: "分類",
  "Min Stars": "最少星星",
  Language: "語言",
  Original: "原版",
  Resample: "重採樣",
  account: "帳號",
  accountSwitch: "切換帳號",
  accountSwitchButton: "選擇帳號",
  noSavedAccounts: "沒有已儲存的帳號",
  accountSwitched: "已切換帳號"
});
const enLocale = freezeLocaleTable({
  ...enBase,
  ...commonKeys
});
const zhCNLocale = freezeLocaleTable({
  ...zhCNBase,
  ...commonKeys
});
const zhTWLocale = freezeLocaleTable({
  ...zhTWBase,
  ...commonKeys
});
const i18n = Object.freeze({
  // Chinese
  zh_CN: zhCNLocale,
  zh_Hans: zhCNLocale,
  // Traditional Chinese
  zh_TW: zhTWLocale,
  zh_HK: zhTWLocale,
  // English
  en_US: enLocale,
  en: enLocale
});
function createEhentaiAccountFeature(source) {
  return {
    loginWithWebview: {
      url: buildForumsLoginUrl(),
      checkStatus: (url, title) => {
        return title === "E-Hentai Forums";
      },
      onLoginSuccess: async () => {
        let cookies = await Network.getCookies(buildForumsCookieUrl());
        let accountCookies = [];
        cookies.forEach((cookie) => {
          if (!cookie || !cookie.name) {
            return;
          }
          if (!source.accountFieldNames.includes(String(cookie.name))) {
            return;
          }
          let value = String(cookie.value || "");
          if (value.length === 0) {
            return;
          }
          accountCookies.push(
            new Cookie({
              name: String(cookie.name),
              value,
              domain: ".e-hentai.org"
            })
          );
          accountCookies.push(
            new Cookie({
              name: String(cookie.name),
              value,
              domain: ".exhentai.org"
            })
          );
        });
        if (accountCookies.length > 0) {
          Network.setCookies(buildEhCookieUrl(), accountCookies);
          Network.setCookies(buildExCookieUrl(), accountCookies);
        }
        try {
          await source.captureAccountFromCookieJar("");
        } catch (_) {
        }
      }
    },
    loginWithCookies: {
      fields: ["ipb_member_id", "ipb_pass_hash", "igneous", "star"],
      validate: async (values) => {
        if (values.length !== 4) {
          return false;
        }
        if (values[0].length === 0 || values[1].length === 0) {
          return false;
        }
        source.applyCookiesFromValues(values);
        let res = await source.requestClient.get(
          buildForumsHomeUrl(),
          {},
          {
            action: "Failed to validate forum cookies",
            requestKey: "forums:cookie-validate",
            classifyBody: false,
            headerProfile: "forums-browser",
            refererUrl: buildForumsIndexRefererUrl()
          }
        );
        if (res.status !== 200) {
          return false;
        }
        let userName = null;
        let valid = await source.withDocument(res.body, async (document) => {
          let nameNode = document.querySelector("div#userlinks > p.home > b > a");
          if (!nameNode) {
            return false;
          }
          userName = nameNode.text;
          return true;
        });
        if (!valid) {
          return false;
        }
        source.upsertAccountProfile(values, userName || "");
        return true;
      }
    },
    logout: () => {
      source.logoutAccountSession();
    },
    registerWebsite: null
  };
}
const EHENTAI_EXPLORE_PAGES = [
  {
    title: "eh latest",
    url: (source) => source.baseUrl
  },
  {
    title: "eh popular",
    url: (source) => buildPopularUrl(source.baseUrl)
  },
  {
    title: "eh watched",
    url: (source) => buildWatchedUrl(source.baseUrl),
    requiresLogin: true
  }
];
const EHENTAI_RANKING = [
  ["15", "yesterday"],
  ["13", "month"],
  ["12", "year"],
  ["11", "all"]
];
function createMappedExploreFeature(source, pages) {
  return pages.map((page) => {
    return {
      title: page.title,
      type: "multiPageComicList",
      loadNext: async (next) => {
        if (page.requiresLogin && !source.isLogged) {
          UI.showMessage("Need login first");
          return {
            comics: [],
            next: null
          };
        }
        let target = next != null ? next : page.url(source);
        return source.getGalleries(target, false);
      }
    };
  });
}
function createEhentaiExploreFeature(source) {
  return createMappedExploreFeature(source, EHENTAI_EXPLORE_PAGES);
}
function createEhentaiCategory() {
  return {
    title: "ehentai",
    parts: [],
    enableRankingPage: true
  };
}
function createEhentaiCategoryComics(source) {
  return {
    ranking: {
      options: EHENTAI_RANKING.map((pair) => `${pair[0]}-${pair[1]}`),
      load: async (option, page) => {
        let res = await source.getGalleries(
          buildToplistUrl(buildBaseUrl("e-hentai.org"), option, page - 1),
          true
        );
        let comics = res.comics;
        if (source.loadSetting("domain") === "exhentai.org") {
          comics.forEach((comic) => {
            comic.id = comic.id.replace("e-hentai", "exhentai");
          });
        }
        return {
          comics,
          maxPage: 200
        };
      }
    }
  };
}
class EhentaiRequestClient {
  constructor(source) {
    this.source = source;
    this._managedClient = null;
  }
  get(url, headers = {}, options = {}) {
    return this._getManagedClient().get(url, headers, options);
  }
  post(url, headers = {}, body = null, options = {}) {
    return this._getManagedClient().post(url, headers, body, options);
  }
  head(url, headers = {}, options = {}) {
    return this._getManagedClient().head(url, headers, options);
  }
  _getManagedClient() {
    if (!this._managedClient) {
      this._managedClient = createManagedRequestClient(this.source, {
        domainKeyResolver: (url) => domainKey(url),
        shouldCooldown: (response, options, source) => {
          if (!options.classifyBody) {
            return false;
          }
          const body = String(response && response.body || "");
          if (!hasNonWhitespaceText(body)) {
            return false;
          }
          return source.isAbuseResponseBody(body);
        }
      });
    }
    return this._managedClient;
  }
}
class ImageLoadingSessionManager {
  constructor(source) {
    this.source = source;
    this.pendingSessions = /* @__PURE__ */ new Map();
  }
  async ensureSession(comicId) {
    const cached = this.source.imageSessionCache.get(comicId);
    if (cached) {
      return cached;
    }
    if (this.pendingSessions.has(comicId)) {
      return this.pendingSessions.get(comicId);
    }
    const pending = this._createSession(comicId);
    this.pendingSessions.set(comicId, pending);
    try {
      return await pending;
    } finally {
      this.pendingSessions.delete(comicId);
    }
  }
  async _createSession(comicId) {
    const firstPage = await this.source.comic.loadThumbnails(comicId, null);
    if (!firstPage.urls || firstPage.urls.length === 0) {
      throw "Failed to load image session: no thumbnail page URLs";
    }
    const key = await this.source.comic.getKey(firstPage.urls[0]);
    const session = {
      comicId,
      firstPage,
      key,
      attempts: /* @__PURE__ */ new Map()
    };
    this.source.imageSessionCache.set(comicId, session);
    return session;
  }
  async getPageUrl(session, page) {
    var _a;
    if (page < 0) {
      throw `Invalid page index: ${page}`;
    }
    if (page < session.firstPage.urls.length) {
      return session.firstPage.urls[page];
    }
    const onePageLength = session.firstPage.thumbnails.length;
    if (!onePageLength) {
      throw "Failed to resolve page URL: empty thumbnail page";
    }
    const thumbnailPage = Math.floor(page / onePageLength);
    const index = page % onePageLength;
    const thumbnails = await this.source.comic.loadThumbnails(
      session.comicId,
      thumbnailPage.toString()
    );
    const pageUrl = (_a = thumbnails.urls) == null ? void 0 : _a[index];
    if (!pageUrl) {
      throw `Failed to resolve page URL for page ${page}`;
    }
    return pageUrl;
  }
  async dispatchImage({ comicId, page, nl }) {
    var _a;
    const session = await this.ensureSession(comicId);
    const parsed = this.source.parseUrl(comicId);
    const nlKey = nl || "initial";
    if (session.key.mpvkey) {
      const imgKey2 = (_a = session.key.imageKeys) == null ? void 0 : _a[page];
      if (!imgKey2) {
        throw `Failed to dispatch image: missing mpv image key for page ${page}`;
      }
      const payload2 = buildImageDispatchPayload({
        galleryId: parsed.id,
        imgKey: imgKey2,
        page: page + 1,
        mpvkey: session.key.mpvkey,
        nl
      });
      const response2 = await this.source.requestClient.post(
        this.source.apiUrl,
        {},
        payload2,
        {
          action: "Failed to dispatch image",
          requestKey: `image:mpv:${comicId}:${page}:${imgKey2}:${nlKey}`,
          mutation: true,
          allowDedup: false,
          maxRetries: 0,
          classifyBody: false,
          headerProfile: "json-api"
        }
      );
      const json2 = this.source.parseJsonResponse(
        "Failed to dispatch image",
        response2
      );
      const url2 = String(json2.i || "");
      const nextNl2 = String(json2.s || "");
      if (!url2) {
        throw "Failed to dispatch image: response missing image URL";
      }
      return { url: url2, nl: nextNl2 };
    }
    const pageUrl = await this.getPageUrl(session, page);
    const imgKey = imageKeyFromPageUrl(pageUrl);
    if (!imgKey) {
      throw `Failed to dispatch image: missing showpage image key for page ${page}`;
    }
    const payload = buildShowPagePayload({
      galleryId: parsed.id,
      imgKey,
      page: page + 1,
      showkey: session.key.showkey,
      nl
    });
    const response = await this.source.requestClient.post(
      this.source.apiUrl,
      {},
      payload,
      {
        action: "Failed to dispatch image",
        requestKey: `image:show:${comicId}:${page}:${imgKey}:${nlKey}`,
        mutation: true,
        allowDedup: false,
        maxRetries: 0,
        classifyBody: false,
        headerProfile: "json-api"
      }
    );
    const json = this.source.parseJsonResponse(
      "Failed to dispatch image",
      response
    );
    const nextNl = this._parseNl(json.i6);
    const url = this._parseImageSrc(json.i3);
    return { url, nl: nextNl };
  }
  _parseNl(value) {
    const text = String(value || "");
    const match = /nl\('([^']+)'\)/.exec(text);
    return match ? match[1] : null;
  }
  _parseImageSrc(value) {
    const text = String(value || "");
    const match = /<img\b[^>]*\bsrc="([^"]+)"/i.exec(text);
    if (!match || !match[1]) {
      throw "Failed to parse image URL from dispatch response";
    }
    return match[1];
  }
  createRetry({ image, comicId, epId, nl, attempt }) {
    if (!nl) {
      return null;
    }
    const maxRetry = 2;
    if (attempt >= maxRetry) {
      return null;
    }
    return async () => this.source.imageSessions.load({
      image,
      comicId,
      epId,
      nl,
      attempt: attempt + 1
    });
  }
  async load({ image, comicId, epId, nl, attempt = 0 }) {
    const page = Number(image);
    const res = await this.dispatchImage({ comicId, page, nl });
    return {
      url: res.url,
      headers: this.source.buildRequestHeaders(
        "GET",
        res.url,
        {},
        { headerProfile: "thumbnail" }
      ),
      onLoadFailed: this.createRetry({
        image,
        comicId,
        epId,
        nl: res.nl,
        attempt
      })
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
