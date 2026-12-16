class Komiic extends ComicSource{constructor(){super(...arguments),__publicField(this,"name","Komiic"),__publicField(this,"key","Komiic"),__publicField(this,"version","1.0.3"),__publicField(this,"minAppVersion","1.0.0"),__publicField(this,"url",resolvePluginUpdateUrl("komiic.js")),__publicField(this,"account",{login:async(e,a)=>{let t=await Network.post("https://komiic.com/api/login",this.headers,{email:e,password:a});if(t.status===200)return this.saveData("token",JSON.parse(t.body).token),"ok";throw"Failed to login"},logout:()=>{this.deleteData("token")},registerWebsite:"https://komiic.com/register"}),__publicField(this,"explore",[{title:"Komiic",type:"multiPageComicList",load:async e=>await this.queryComics({operationName:"recentUpdate",variables:{pagination:{limit:20,offset:(e-1)*20,orderBy:"DATE_UPDATED",status:"",asc:!0}},query:`query recentUpdate($pagination: Pagination!) {
  recentUpdate(pagination: $pagination) {
    id
    title
    status
    year
    imageUrl
    authors {
      id
      name
      __typename
    }
    categories {
      id
      name
      __typename
    }
    dateUpdated
    monthViews
    views
    favoriteCount
    lastBookUpdate
    lastChapterUpdate
    __typename
  }
}`})}]),__publicField(this,"category",{title:"Komiic",enableRankingPage:!0,parts:[{name:"主题",type:"fixed",categories:["全部","愛情","神鬼","校園","搞笑","生活","懸疑","冒險","職場","魔幻","後宮","魔法","格鬥","宅男","勵志","耽美","科幻","百合","治癒","萌系","熱血","競技","推理","雜誌","偵探","偽娘","美食","恐怖","四格","社會","歷史","戰爭","舞蹈","武俠","機戰","音樂","體育","黑道"],itemType:"category",categoryParams:["0","1","3","4","5","6","7","8","10","11","2","12","13","14","15","16","17","18","19","20","21","22","23","24","25","26","27","9","28","31","32","33","34","35","36","37","40","42"]}]}),__publicField(this,"categoryComics",{load:async(e,a,t,o)=>{let i={pagination:{limit:30,offset:(o-1)*30,orderBy:t[0],asc:!1,status:t[1]}};return a!=="0"?i.categoryId=[a]:i.categoryId=[],await this.queryComics({operationName:"comicByCategories",variables:i,query:`query comicByCategories($categoryId: [ID!]!, $pagination: Pagination!) {
                  comicByCategories(categoryId: $categoryId, pagination: $pagination) {
                      id
                      title
                      status
                      year
                      imageUrl
                      authors { id name __typename }
                      categories { id name __typename }
                      dateUpdated
                      monthViews
                      views
                      favoriteCount
                      lastBookUpdate
                      lastChapterUpdate
                      __typename
                  }
              }`})},optionList:[{options:["DATE_UPDATED-更新","VIEWS-觀看數","FAVORITE_COUNT-喜愛數"],notShowWhen:null,showWhen:null},{options:["-全部","ONGOING-連載中","END-完結"],notShowWhen:null,showWhen:null}],ranking:{options:["MONTH_VIEWS-月","VIEWS-綜合"],load:async(e,a)=>this.queryComics({operationName:"hotComics",variables:{pagination:{limit:20,offset:(a-1)*20,orderBy:e,status:"",asc:!0}},query:`query hotComics($pagination: Pagination!) {
  hotComics(pagination: $pagination) {
    id
    title
    status
    year
    imageUrl
    authors {
      id
      name
      __typename
    }
    categories {
      id
      name
      __typename
    }
    dateUpdated
    monthViews
    views
    favoriteCount
    lastBookUpdate
    lastChapterUpdate
    __typename
  }
}`})}}),__publicField(this,"search",{load:async(e,a,t)=>({comics:(await this.queryJson({operationName:"searchComicAndAuthorQuery",variables:{keyword:e},query:`query searchComicAndAuthorQuery($keyword: String!) {
  searchComicsAndAuthors(keyword: $keyword) {
    comics {
      id
      title
      status
      year
      imageUrl
      authors {
        id
        name
        __typename
      }
      categories {
        id
        name
        __typename
      }
      dateUpdated
      monthViews
      views
      favoriteCount
      lastBookUpdate
      lastChapterUpdate
      __typename
    }
    authors {
      id
      name
      chName
      enName
      wikiLink
      comicCount
      views
      __typename
    }
    __typename
  }
}`})).data.searchComicsAndAuthors.comics.map(o=>mapKomiicComic(o,!1)),maxPage:1}),optionList:[]}),__publicField(this,"favorites",{multiFolder:!0,addOrDelFavorite:async(e,a,t)=>{let o={};return t?o={operationName:"addComicToFolder",variables:{comicId:e,folderId:a},query:`mutation addComicToFolder($comicId: ID!, $folderId: ID!) {
  addComicToFolder(comicId: $comicId, folderId: $folderId)
}`}:o={operationName:"removeComicToFolder",variables:{comicId:e,folderId:a},query:`mutation removeComicToFolder($comicId: ID!, $folderId: ID!) {
  removeComicToFolder(comicId: $comicId, folderId: $folderId)
}`},await this.queryJson(o),"ok"},loadFolders:async e=>{let a=await this.queryJson({operationName:"myFolder",variables:{},query:`query myFolder {
  folders {
    id
    key
    name
    views
    comicCount
    dateCreated
    dateUpdated
    __typename
  }
}`}),t={};a.data.folders.forEach(i=>{t[i.id]=i.name});let o=null;return e&&(o=(await this.queryJson({operationName:"comicInAccountFolders",variables:{comicId:e},query:`query comicInAccountFolders($comicId: ID!) {
  comicInAccountFolders(comicId: $comicId)
}`})).data.comicInAccountFolders),{folders:t,favorited:o}},addFolder:async e=>{let a=await this.queryJson({operationName:"createFolder",variables:{name:e},query:`mutation createFolder($name: String!) {
  createFolder(name: $name) {
    id
    key
    name
    account {
      id
      nickname
      __typename
    }
    comicCount
    views
    dateCreated
    dateUpdated
    __typename
  }
}`});return"ok"},deleteFolder:async e=>{let a=await this.queryJson({operationName:"removeFolder",variables:{folderId:e},query:`mutation removeFolder($folderId: ID!) {
  removeFolder(folderId: $folderId)
}`});return"ok"},loadComics:async(e,a)=>{let t=(await this.queryJson({operationName:"folderComicIds",variables:{folderId:a,pagination:{limit:30,offset:(e-1)*30,orderBy:"DATE_UPDATED",status:"",asc:!0}},query:`query folderComicIds($folderId: ID!, $pagination: Pagination!) {
  folderComicIds(folderId: $folderId, pagination: $pagination) {
    folderId
    key
    comicIds
    __typename
  }
}`})).data.folderComicIds.comicIds;return t.length==0?{comics:[],maxPage:1}:this.queryComics({operationName:"comicByIds",variables:{comicIds:t},query:`query comicByIds($comicIds: [ID]!) {
  comicByIds(comicIds: $comicIds) {
    id
    title
    status
    year
    imageUrl
    authors {
      id
      name
      __typename
    }
    categories {
      id
      name
      __typename
    }
    dateUpdated
    monthViews
    views
    favoriteCount
    lastBookUpdate
    lastChapterUpdate
    __typename
  }
}`})}}),__publicField(this,"comic",{loadInfo:async e=>{let a=(await this.queryJson({operationName:"recommendComicById",variables:{comicId:e},query:`query recommendComicById($comicId: ID!) {
  recommendComicById(comicId: $comicId)
}`})).data.recommendComicById;a.push(e);let t=async()=>this.loadData("token")?(await this.queryJson({operationName:"comicInAccountFolders",variables:{comicId:e},query:`query comicInAccountFolders($comicId: ID!) {
  comicInAccountFolders(comicId: $comicId)
}`})).data.comicInAccountFolders.length!==0:!1,o=async()=>{let c=(await this.queryJson({operationName:"chapterByComicId",variables:{comicId:e},query:`query chapterByComicId($comicId: ID!) {
  chaptersByComicId(comicId: $comicId) {
    id
    serial
    type
    dateCreated
    dateUpdated
    size
    __typename
  }
}`})).data.chaptersByComicId,d=[],l=[];c.forEach(n=>{n.type==="book"?d.push(n):l.push(n)});let m=new Map;return d.forEach(n=>{let p="卷"+n.serial;m.set(n.id,p)}),l.forEach(n=>{let p=n.serial;m.set(n.id,p)}),m},i=await Promise.all([this.queryComics({operationName:"comicByIds",variables:{comicIds:a},query:`query comicByIds($comicIds: [ID]!) {
  comicByIds(comicIds: $comicIds) {
    id
    title
    status
    year
    imageUrl
    authors {
      id
      name
      __typename
    }
    categories {
      id
      name
      __typename
    }
    dateUpdated
    monthViews
    views
    favoriteCount
    lastBookUpdate
    lastChapterUpdate
    __typename
  }
}`}),o.call()]),s=i[0].comics.pop();return{title:s.title,cover:s.cover,tags:{作者:[s.subTitle],标签:s.tags},chapters:i[1],recommend:i[0].comics,updateTime:s.updateTime}},loadEp:async(e,a)=>({images:(await this.queryJson({operationName:"imagesByChapterId",variables:{chapterId:a},query:`query imagesByChapterId($chapterId: ID!) {
  imagesByChapterId(chapterId: $chapterId) {
    id
    kid
    height
    width
    __typename
  }
}`})).data.imagesByChapterId.map(t=>`https://komiic.com/api/image/${t.kid}`)}),onImageLoad:(e,a,t)=>({headers:{"user-agent":"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",referer:`https://komiic.com/comic/${a}/chapter/${t}/images/all`}}),loadComments:async(e,a,t,o)=>{let i=o?"messageChan":"getMessagesByComicId";return{comments:(await(o?this.queryJson({operationName:"messageChan",variables:{messageId:o},query:`query messageChan($messageId: ID!) {
  messageChan(messageId: $messageId) {
    id
    comicId
    account {
      id
      nickname
      profileText
      profileTextColor
      profileBackgroundColor
      profileImageUrl
      __typename
    }
    message
    replyTo {
      id
      __typename
    }
    upCount
    downCount
    dateUpdated
    dateCreated
    __typename
  }
}`}):this.queryJson({operationName:"getMessagesByComicId",variables:{comicId:e,pagination:{limit:100,offset:(t-1)*100,orderBy:"DATE_UPDATED",asc:!0}},query:`query getMessagesByComicId($comicId: ID!, $pagination: Pagination!) {
  getMessagesByComicId(comicId: $comicId, pagination: $pagination) {
    id
    comicId
    account {
      id
      nickname
      profileText
      profileTextColor
      profileBackgroundColor
      profileImageUrl
      __typename
    }
    message
    replyTo {
      id
      message
      account {
        id
        nickname
        profileText
        profileTextColor
        profileBackgroundColor
        profileImageUrl
        __typename
      }
      __typename
    }
    upCount
    downCount
    dateUpdated
    dateCreated
    __typename
  }
}`}))).data[i].map(s=>({userName:s.account.nickname,avatar:s.account.profileImageUrl,content:s.message,time:s.dateUpdated,replyCount:0,id:s.id})),maxPage:null}},sendComment:async(e,a,t,o)=>{o||(o="0");let i=await this.queryJson({operationName:"addMessageToComic",variables:{comicId:e,message:t,replyToId:o},query:`mutation addMessageToComic($comicId: ID!, $replyToId: ID!, $message: String!) {
  addMessageToComic(message: $message, comicId: $comicId, replyToId: $replyToId) {
    id
    message
    comicId
    account {
      id
      nickname
      __typename
    }
    replyTo {
      id
      message
      account {
        id
        nickname
        profileText
        profileTextColor
        profileBackgroundColor
        profileImageUrl
        __typename
      }
      __typename
    }
    dateCreated
    dateUpdated
    __typename
  }
}`});return"ok"}})}get headers(){let e=this.loadData("token"),a={Referer:"https://komiic.com/","User-Agent":"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36","Content-Type":"application/json"};return e&&(a.Authorization=`Bearer ${e}`),a}async queryJson(e){let a=await Network.post("https://komiic.com/api/query",this.headers,e);if(a.status!==200)throw`Invalid Status Code ${a.status}`;let t=JSON.parse(a.body);if(t.errors!=null){const o=t.errors[0].message.toString();if(o.indexOf("token is expired")>=0||o.indexOf("no token")>=0){const i=this.loadData("account");return await this.account.login(i[0],i[1]),await this.queryJson(e)}throw t.errors[0].message}return t}async queryComics(e){let a=e.operationName;return{comics:(await this.queryJson(e)).data[a].map(t=>mapKomiicComic(t,!0)),maxPage:null}}}function getKomiicTimeDifference(r){const e=new Date-r,a=1e3*60*60,t=a*24;return e<a?"剛剛更新":e<t?`${Math.floor(e/a)}小時前更新`:`${Math.floor(e/t)}天前更新`}function mapKomiicComic(r,e){const a=r.authors.length?r.authors[0].name:"",t=new Date(r.dateUpdated),o={id:r.id,title:r.title,subTitle:a,cover:r.imageUrl,tags:r.categories.map(i=>i.name),description:getKomiicTimeDifference(t)};return e&&(o.updateTime=`${t.getFullYear()}-${t.getMonth()+1}-${t.getDate()}`),o}function __veneraGetRuntimeGlobal(){return typeof globalThis=="object"&&globalThis!==null?globalThis:{}}function __veneraNormalizeAuthorityPart(r,e,a){const t=String(r==null?"":r).trim()||e;return a?t.replace(/^\/+|\/+$/g,""):t}function resolvePluginUpdateUrl(r){const e=__veneraGetRuntimeGlobal(),a=e.__VENERA_RELEASE_AUTHORITY__&&typeof e.__VENERA_RELEASE_AUTHORITY__=="object"?e.__VENERA_RELEASE_AUTHORITY__:{},t=__veneraNormalizeAuthorityPart(a.cdnOrigin,"https://cdn.jsdelivr.net",!1).replace(/\/+$/,""),o=__veneraNormalizeAuthorityPart(a.providerPath,"gh",!0),i=__veneraNormalizeAuthorityPart(a.repository,"mythic3011/venera-configs",!0),s=__veneraNormalizeAuthorityPart(a.releaseRef,"main",!1),c=__veneraNormalizeAuthorityPart(a.artifactPathPrefix,"dist/plugins",!0),d=String(r||"").replace(/^\/+/,"");if(!d)return`${t}/${o}/${i}@${s}`;const l=c?`${c}/${d}`:d,m=d.startsWith(`${c}/`)?d:l;return`${t}/${o}/${i}@${s}/${m}`}function __publicField(r,e,a){return e=typeof e!="symbol"?e+"":e,e in r?Object.defineProperty(r,e,{enumerable:!0,configurable:!0,writable:!0,value:a}):r[e]=a}
