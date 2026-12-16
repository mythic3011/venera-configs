class ShonenJumpPlus extends ComicSource{constructor(){super(...arguments),__publicField(this,"name","少年ジャンプ＋"),__publicField(this,"key","shonen_jump_plus"),__publicField(this,"version","1.1.1"),__publicField(this,"minAppVersion","1.2.1"),__publicField(this,"url",resolvePluginUpdateUrl("shonen_jump_plus.js")),__publicField(this,"deviceId",this.generateDeviceId()),__publicField(this,"bearerToken",null),__publicField(this,"userAccountId",null),__publicField(this,"tokenExpiry",0),__publicField(this,"latestVersion","4.0.24"),__publicField(this,"apiBase","https://shonenjumpplus.com/api/v1"),__publicField(this,"explore",[{title:"少年ジャンプ＋",type:"singlePageWithMultiPart",load:async()=>{await this.ensureAuth();const e=await this.graphqlRequest("HomeCacheable",{});if(!e||!e.data||!e.data.homeSections)throw"Cannot fetch home sections";const i=e.data.homeSections.find(a=>a.__typename==="DailyRankingSection");if(!i||!i.dailyRankings)throw"Cannot fetch daily ranking data";const t=i.dailyRankings.find(a=>a.ranking&&a.ranking.__typename==="DailyRanking");if(!t||!t.ranking||!t.ranking.items||!t.ranking.items.edges)throw"Cannot fetch ranking data structure";const n=t.ranking.items.edges.map(a=>a.node).filter(a=>a.__typename==="DailyRankingValidItem"&&a.product);function s(a){const l=a.product.series;if(!l)return null;const o=l.squareThumbnailUriTemplate||l.horizontalThumbnailUriTemplate;return{id:l.databaseId,title:l.title||"",cover:o?o.replace("{height}","500").replace("{width}","500"):"",tags:[],description:`Ranking: ${a.rank} · Views: ${a.viewCount||"Unknown"}`}}const r=n.map(s).filter(a=>a!==null),d={};return d["Daily Ranking"]=r,d}}]),__publicField(this,"search",{load:async(e,i,t)=>{var n,s,r,d;(!this.bearerToken||Date.now()>this.tokenExpiry)&&await this.fetchBearerToken();const a=await this.graphqlRequest("SearchResult",{keyword:e}),l=((s=(n=a==null?void 0:a.data)==null?void 0:n.search)==null?void 0:s.edges)||[],o=((d=(r=a==null?void 0:a.data)==null?void 0:r.search)==null?void 0:d.pageInfo)||{};return{comics:l.map(({node:u})=>{var p,h;const g=(((p=u.author)==null?void 0:p.name)||"").split(/\s*\/\s*/).filter(Boolean),m=((h=u.latestIssue)==null?void 0:h.thumbnailUriTemplate)||u.thumbnailUriTemplate;return u.__typename==="Series"?new Comic({id:u.databaseId,title:u.title||"",cover:this.replaceCoverUrl(m),description:u.description||"",tags:g}):u.__typename==="MagazineLabel"?new Comic({id:u.databaseId,title:u.title||"",cover:this.replaceCoverUrl(m)}):null}).filter(Boolean),maxPage:o.hasNextPage?(t||1)+1:t||1,endCursor:o.endCursor}}}),__publicField(this,"comic",{loadInfo:async e=>{var i;await this.ensureAuth();const[t,n]=await Promise.all([this.fetchSeriesDetail(e),this.fetchEpisodes(e)]),s={};let r="";for(const o of n)s[o.databaseId]=o.title||"",o.publishedAt&&o.publishedAt>r&&(r=o.publishedAt);const d=r>t.openAt?r:t.openAt,a=new Date(new Date(d)-3600*1e3),l=(((i=t.author)==null?void 0:i.name)||"").split(/\s*\/\s*/).filter(Boolean);return new ComicDetails({title:t.title||"",subtitle:l.join(" / "),cover:this.replaceCoverUrl(t.thumbnailUriTemplate),description:t.description||"",tags:{Author:l,Update:[a.toISOString().slice(0,10)]},url:`https://shonenjumpplus.com/app/episode/${t.publisherId}`,chapters:s})},loadEp:async(e,i,t=!1)=>{await this.ensureAuth();const n=this.normalizeEpisodeId(i),s=await this.fetchEpisodePages(n);if(!this.isEpisodeAccessible(s)){if(t)throw"Episode is not accessible";return await this.handleEpisodePurchase(s),this.comic.loadEp(e,i,!0)}return this.buildImageUrls(s)},onImageLoad:e=>{const[i,t]=e.split("?token=");return{url:i,headers:{"X-Giga-Page-Image-Auth":t}}},onClickTag:(e,i)=>{if(e==="Author")return{action:"search",keyword:`${i}`,param:null};throw"Unsupported tag namespace: "+e}})}get headers(){return{Origin:"https://shonenjumpplus.com",Referer:"https://shonenjumpplus.com/","X-Giga-Device-Id":this.deviceId,"User-Agent":`ShonenJumpPlus-Android/${this.latestVersion}`}}generateDeviceId(){let e="";const i="0123456789abcdef";for(let t=0;t<16;t++)e+=i[randomInt(0,i.length-1)];return e}async init(){const e="https://apps.apple.com/jp/app/id875750302";try{const i=await Network.get(e),t=i&&typeof i.body=="string"&&i.body.match(/whats-new__latest__version">[^<]*?([\d.]+)</);t&&t[1]&&(this.latestVersion=t[1])}catch(i){}}async ensureAuth(){(!this.bearerToken||Date.now()>this.tokenExpiry)&&await this.fetchBearerToken()}async graphqlRequest(e,i){const t={operationName:e,variables:i,query:GraphQLQueries[e]},n=await Network.post(`${this.apiBase}/graphql?opname=${e}`,{...this.headers,Authorization:`Bearer ${this.bearerToken}`,Accept:"application/json","X-APOLLO-OPERATION-NAME":e,"Content-Type":"application/json"},JSON.stringify(t));if(n.status!==200)throw`Invalid status: ${n.status}`;return JSON.parse(n.body)}normalizeEpisodeId(e){return typeof e=="object"?e.id:typeof e=="string"&&e.includes("/")?e.split("/").pop():e}replaceCoverUrl(e){return(e||"").replace("{height}","1500").replace("{width}","1500")||""}async fetchBearerToken(){const e=await Network.post(`${this.apiBase}/user_account/access_token`,this.headers,""),{access_token:i,user_account_id:t}=JSON.parse(e.body);this.bearerToken=i,this.userAccountId=t,this.tokenExpiry=Date.now()+36e5}async fetchSeriesDetail(e){var i;const t=await this.graphqlRequest("SeriesDetail",{id:e});return((i=t==null?void 0:t.data)==null?void 0:i.series)||{}}async fetchEpisodes(e){var i,t,n;const s=await this.graphqlRequest("SeriesDetailEpisodeList",{id:e,episodeOffset:0,episodeFirst:1500,episodeSort:"NUMBER_ASC"});return(((n=(t=(i=s==null?void 0:s.data)==null?void 0:i.series)==null?void 0:t.episodes)==null?void 0:n.edges)||[]).map(r=>r.node)}async fetchEpisodePages(e){var i;const t=await this.graphqlRequest("EpisodeViewerConditionallyCacheable",{episodeID:e});return((i=t==null?void 0:t.data)==null?void 0:i.episode)||{}}isEpisodeAccessible({purchaseInfo:e}){return(e==null?void 0:e.isFree)||(e==null?void 0:e.hasPurchased)||(e==null?void 0:e.hasRented)}async handleEpisodePurchase(e){const{id:i,purchaseInfo:t}=e,{purchasableViaOnetimeFree:n,rentable:s,unitPrice:r}=t||{};n&&await this.consumeOnetimeFree(i),s&&await this.rentChapter(i,r)}buildImageUrls({pageImages:e,pageImageToken:i}){return{images:e.edges.flatMap(t=>{var n;return(n=t.node)==null?void 0:n.src}).filter(Boolean).map(t=>`${t}?token=${i}`)}}async consumeOnetimeFree(e){var i,t;const n=await this.graphqlRequest("ConsumeOnetimeFree",{input:{id:e}});return(t=(i=n==null?void 0:n.data)==null?void 0:i.consumeOnetimeFree)==null?void 0:t.isSuccess}async rentChapter(e,i,t=0){var n,s,r,d,a,l;if(t>3)throw"Failed to rent chapter after multiple attempts.";const o=await this.graphqlRequest("Rent",{input:{id:e,unitPrice:i}});return((r=(s=(n=o.errors)==null?void 0:n[0])==null?void 0:s.extensions)==null?void 0:r.code)==="FAILED_TO_USE_POINT"?(await this.refreshAccount(),this.rentChapter(e,i,t+1)):(this.userAccountId=(l=(a=(d=o==null?void 0:o.data)==null?void 0:d.rent)==null?void 0:a.userAccount)==null?void 0:l.databaseId,!0)}async refreshAccount(){this.deviceId=this.generateDeviceId(),this.bearerToken=this.userAccountId=null,this.tokenExpiry=0,await this.fetchBearerToken(),await this.addUserDevice()}async addUserDevice(){await this.graphqlRequest("AddUserDevice",{input:{deviceName:`Android ${21+Math.floor(Math.random()*14)}`,modelName:`Device-${Math.random().toString(36).slice(2,10)}`,osName:`Android ${9+Math.floor(Math.random()*6)}`}}),this.addUserDeviceCalled=!0}}const GraphQLQueries={SearchResult:`query SearchResult($after: String, $keyword: String!) {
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
    }`,SeriesDetail:`query SeriesDetail($id: String!) {
        series(databaseId: $id) {
            id databaseId title thumbnailUriTemplate
            author { name }
            description
            hashtags serialUpdateScheduleLabel
            openAt
            publisherId
        }
    }`,SeriesDetailEpisodeList:`query SeriesDetailEpisodeList($id: String!, $episodeOffset: Int, $episodeFirst: Int, $episodeSort: ReadableProductSorting) {
        series(databaseId: $id) {
            episodes: readableProducts(types: [EPISODE], first: $episodeFirst, offset: $episodeOffset, sort: $episodeSort) {
                edges { node { databaseId title publishedAt } }
            }
        }
    }`,EpisodeViewerConditionallyCacheable:`query EpisodeViewerConditionallyCacheable($episodeID: String!) {
        episode(databaseId: $episodeID) {
            id pageImages { edges { node { src } } } pageImageToken
            purchaseInfo {
                isFree hasPurchased hasRented
                purchasableViaOnetimeFree rentable unitPrice
            }
        }
    }`,ConsumeOnetimeFree:`mutation ConsumeOnetimeFree($input: ConsumeOnetimeFreeInput!) {
        consumeOnetimeFree(input: $input) { isSuccess }
    }`,Rent:`mutation Rent($input: RentInput!) {
        rent(input: $input) {
            userAccount { databaseId }
        }
    }`,AddUserDevice:`mutation AddUserDevice($input: AddUserDeviceInput!) {
        addUserDevice(input: $input) { isSuccess }
    }`,HomeCacheable:`query HomeCacheable {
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
  }`};function __veneraGetRuntimeGlobal(){return typeof globalThis=="object"&&globalThis!==null?globalThis:{}}function __veneraNormalizeAuthorityPart(c,e,i){const t=String(c==null?"":c).trim()||e;return i?t.replace(/^\/+|\/+$/g,""):t}function resolvePluginUpdateUrl(c){const e=__veneraGetRuntimeGlobal(),i=e.__VENERA_RELEASE_AUTHORITY__&&typeof e.__VENERA_RELEASE_AUTHORITY__=="object"?e.__VENERA_RELEASE_AUTHORITY__:{},t=__veneraNormalizeAuthorityPart(i.cdnOrigin,"https://cdn.jsdelivr.net",!1).replace(/\/+$/,""),n=__veneraNormalizeAuthorityPart(i.providerPath,"gh",!0),s=__veneraNormalizeAuthorityPart(i.repository,"mythic3011/venera-configs",!0),r=__veneraNormalizeAuthorityPart(i.releaseRef,"main",!1),d=__veneraNormalizeAuthorityPart(i.artifactPathPrefix,"dist/plugins",!0),a=String(c||"").replace(/^\/+/,"");if(!a)return`${t}/${n}/${s}@${r}`;const l=d?`${d}/${a}`:a,o=a.startsWith(`${d}/`)?a:l;return`${t}/${n}/${s}@${r}/${o}`}function __publicField(c,e,i){return e=typeof e!="symbol"?e+"":e,e in c?Object.defineProperty(c,e,{enumerable:!0,configurable:!0,writable:!0,value:i}):c[e]=i}
