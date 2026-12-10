/* 诗屿 · app-core（由 static/app.js 拆分，按 index.html 顺序加载） */
const state = {
  q: "", genre: "精选", page: 1, size: 24, total: 0, loading: false, current: null,
  mode: "home", favLines: new Set(), favTotal: 0, seasonReturn: false, seasonName: "",
  sugItems: [], sugIdx: -1, sugSeq: 0,
  wander: false, dailyPast: false, dailyDate: "", daily: null,
  mineTab: "recent", stats: null, homeSeq: 0,
  favNotes: new Map(),
  favDots: new Set(),
  fragmentPage: 1, fragmentSize: 24, fragmentTotal: 0, fragmentRaw: 1062,
  fragmentLoading: false, eyeChar: "", moodId: "",
  searchScope: "auto", listSeq: 0,
};
let viewSeq = 0;
let lastRoutedHash = null;
const PREVIEW_PARAMS = new URLSearchParams(location.search);
const PREVIEW_34 = PREVIEW_PARAMS.has("preview34");
const PREVIEW_TRAIL_HEAVY = PREVIEW_PARAMS.get("trail") === "heavy";
const PREVIEW_KAI = PREVIEW_PARAMS.get("font") === "kai";
const PREVIEW_TYPE_KAI = PREVIEW_PARAMS.get("type") === "kai";
if (PREVIEW_TYPE_KAI) document.body.classList.add("kaiti-led");

// 地图只有十九处大点；芙蓉山这类小地名落进它所属的潇湘，但不另造一个假点。
const PLACE_REGION = { 芙蓉山: "潇湘" };
let mapFocusPlace = "";
let mapFocusLabel = "";

const el = {
  q: document.getElementById("q"),
  clear: document.getElementById("clear"),
  suggest: document.getElementById("suggest"),
  searchWrap: document.querySelector(".search-wrap"),
  chips: document.getElementById("chips"),
  subchips: document.getElementById("subchips"),
  libRail: document.getElementById("libRail"),
  libRailList: document.getElementById("libRailList"),
  grid: document.getElementById("grid"),
  more: document.getElementById("more"),
  count: document.getElementById("count"),
  listTitle: document.getElementById("listTitle"),
  listHead: document.querySelector(".list-head"),
  placeHeadScroll: document.getElementById("placeHeadScroll"),
  libFrontisImg: document.getElementById("libFrontisImg"),
  libFrontisCap: document.getElementById("libFrontisCap"),
  libFrontisSeal: document.getElementById("libFrontisSeal"),
  imageryFrontis: document.getElementById("imageryFrontis"),
  imageryFrontisImg: document.getElementById("imageryFrontisImg"),
  imageryFrontisCap: document.getElementById("imageryFrontisCap"),
  imageryFrontisSeal: document.getElementById("imageryFrontisSeal"),
  yesterday: document.getElementById("yesterday"),
  empty: document.getElementById("empty"),
  stats: document.getElementById("stats"),
  footFolio: document.querySelector(".foot-folio"),
  pageDoor: document.getElementById("pageDoor"),
  pageFolio: document.getElementById("pageFolio"),
  pagePoem: document.getElementById("pagePoem"),
  pageEdge: document.getElementById("pageEdge"),
  pageTrail: document.getElementById("pageEdgeTrail"),
  pageTerm: document.getElementById("pageEdgeTerm"),
  pageBranch: document.querySelector(".page-edge-branch"),
  readerBranch: document.getElementById("readerBranch"),
  readerBranchTerm: document.getElementById("readerBranchTerm"),
  heroPoem: document.getElementById("heroPoem"),
  heroMeta: document.getElementById("heroMeta"),
  heroKicker: document.getElementById("heroKicker"),
  heroTags: document.getElementById("heroTags"),
  dailyArchiveBtn: document.getElementById("dailyArchiveBtn"),
  wanderBtn: document.getElementById("wanderBtn"),
  dailyBtn: document.getElementById("dailyBtn"),
  dailyArchive: document.getElementById("dailyArchive"),
  daMonth: document.getElementById("daMonth"),
  daGrid: document.getElementById("daGrid"),
  daPrev: document.getElementById("daPrev"),
  daNext: document.getElementById("daNext"),
  daToday: document.getElementById("daToday"),
  sheet: document.getElementById("sheet"),
  sheetKicker: document.getElementById("sheetKicker"),
  sheetTitle: document.getElementById("sheetTitle"),
  sheetAuthor: document.getElementById("sheetAuthor"),
  sheetBody: document.getElementById("sheetBody"),
  sheetBrief: document.getElementById("sheetBrief"),
  copyBtn: document.getElementById("copyBtn"),
  authorBtn: document.getElementById("authorBtn"),
  detailBtn: document.getElementById("detailBtn"),
  reader: document.getElementById("reader"),
  readerBack: document.getElementById("readerBack"),
  readerClose: document.getElementById("readerClose"),
  focusBtn: document.getElementById("focusBtn"),
  focusHint: document.getElementById("focusHint"),
  fhMinus: document.getElementById("fhMinus"),
  fhPlus: document.getElementById("fhPlus"),
  fhExit: document.getElementById("fhExit"),
  readerCrumb: document.getElementById("readerCrumb"),
  readerScroll: document.getElementById("readerScroll"),
  spine: document.getElementById("spine"),
  spineDot: document.getElementById("spineDot"),
  fontMinus: document.getElementById("fontMinus"),
  fontPlus: document.getElementById("fontPlus"),
  fontBtn: document.getElementById("fontBtn"),
  routeBtn: document.getElementById("routeBtn"),
  rMark: document.getElementById("rMark"),
  rKicker: document.getElementById("rKicker"),
  rTitle: document.getElementById("rTitle"),
  rAuthor: document.getElementById("rAuthor"),
  rBody: document.getElementById("rBody"),
  rScene: document.getElementById("rScene"),
  rMeta: document.getElementById("rMeta"),
  rSpecimen: document.getElementById("rSpecimen"),
  rWeather: document.getElementById("rWeather"),
  rWeatherNote: document.getElementById("rWeatherNote"),
  rLight: document.getElementById("rLight"),
  rEyeNote: document.getElementById("rEyeNote"),
  rSections: document.getElementById("rSections"),
  rMore: document.getElementById("rMore"),
  authorPage: document.getElementById("authorPage"),
  authorBack: document.getElementById("authorBack"),
  authorClose: document.getElementById("authorClose"),
  authorCrumb: document.getElementById("authorCrumb"),
  authorScroll: document.getElementById("authorScroll"),
  aMark: document.getElementById("aMark"),
  aName: document.getElementById("aName"),
  aSeal: document.getElementById("aSeal"),
  aSigMeta: document.getElementById("aSigMeta"),
  aSigAlias: document.getElementById("aSigAlias"),
  aSigDot: document.getElementById("aSigDot"),
  aSigDyn: document.getElementById("aSigDyn"),
  aSigDot2: document.getElementById("aSigDot2"),
  aSigYears: document.getElementById("aSigYears"),
  aSub: document.getElementById("aSub"),
  aBio: document.getElementById("aBio"),
  aArt: document.getElementById("aArt"),
  aArtImg: document.getElementById("aArtImg"),
  aLife: document.getElementById("aLife"),
  aFamous: document.getElementById("aFamous"),
  aWorksTitle: document.getElementById("aWorksTitle"),
  aFilter: document.getElementById("aFilter"),
  aWorks: document.getElementById("aWorks"),
  aMore: document.getElementById("aMore"),
  aNet: document.getElementById("aNet"),
  aPairs: document.getElementById("aPairs"),
  aEra: document.getElementById("aEra"),
  cipaiFrontis: document.getElementById("cipaiFrontis"),
  cipaiFrontisImg: document.getElementById("cipaiFrontisImg"),
  cipaiFrontisCap: document.getElementById("cipaiFrontisCap"),
  cipaiFrontisSeal: document.getElementById("cipaiFrontisSeal"),
  pairFrontis: document.getElementById("pairFrontis"),
  pairFrontisImg: document.getElementById("pairFrontisImg"),
  placeFrontis: document.getElementById("placeFrontis"),
  placeFrontisImg: document.getElementById("placeFrontisImg"),
  placeFrontisCap: document.getElementById("placeFrontisCap"),
  pairPage: document.getElementById("pairPage"),
  pairBack: document.getElementById("pairBack"),
  pairClose: document.getElementById("pairClose"),
  pairCrumb: document.getElementById("pairCrumb"),
  pairScroll: document.getElementById("pairScroll"),
  pairEra: document.getElementById("pairEra"),
  pairName: document.getElementById("pairName"),
  pairNote: document.getElementById("pairNote"),
  pairCols: document.getElementById("pairCols"),
  imageryBar: document.getElementById("imageryBar"),
  listQuote: document.querySelector(".list-head .list-quote"),
  fragSheet: document.getElementById("fragSheet"),
  fragSheetLine: document.getElementById("fragSheetLine"),
  fragSheetSrc: document.getElementById("fragSheetSrc"),
  fragSheetBack: document.getElementById("fragSheetBack"),
  toTop: document.getElementById("toTop"),
};

// 诗境图：按 pinned poem id 映射，不按标题猜；只放画，不配说明。
let READER_SCENES = {};
let READER_SCENES_READY = false;
let READER_SCENES_PROMISE = null;
function ensureReaderScenes() {
  if (READER_SCENES_READY) return Promise.resolve(READER_SCENES);
  if (!READER_SCENES_PROMISE) {
    READER_SCENES_PROMISE = fetch("/data/scenes.json", { cache: "no-cache" })
      .then((r) => (r.ok ? r.json() : {}))
      .then((map) => {
        READER_SCENES = map || {};
        READER_SCENES_READY = true;
        if (state.current) renderReaderScene(state.current);
        return READER_SCENES;
      })
      .catch(() => {
        READER_SCENES_READY = true;
        return READER_SCENES;
      });
  }
  return READER_SCENES_PROMISE;
}
ensureReaderScenes();

// 一诗一路：只收考据清楚、诗中地名能落到图上的几首
let POEM_ROUTES = {};
fetch("/data/poem_routes.json", { cache: "no-cache" })
  .then((r) => (r.ok ? r.json() : {}))
  .then((map) => {
    POEM_ROUTES = map || {};
    if (state.current) bindRouteBtn(state.current);
  })
  .catch(() => { POEM_ROUTES = {}; });

// 字谱：二十四字，每字一句主诗，另附同字句。
let EYE_DATA = null;
let EYE_PROMISE = null;
let MOODS_DATA = null;
let MOODS_PROMISE = null;
function loadEyeData() {
  if (EYE_DATA) return Promise.resolve(EYE_DATA);
  if (!EYE_PROMISE) {
    EYE_PROMISE = fetch("/api/eyes", { cache: "no-cache" })
      .then((r) => (r.ok ? r.json() : { chars: [] }))
      .then((data) => {
        EYE_DATA = data && Array.isArray(data.chars) ? data : { chars: [] };
        return EYE_DATA;
      })
      .catch(() => {
        EYE_DATA = { chars: [] };
        return EYE_DATA;
      });
  }
  return EYE_PROMISE;
}

const DOORS = [
  { id: "today", label: "展卷", use: "今日", seq: "第一读" },
  { id: "library", label: "访书", use: "诗库", seq: "第二读" },
  { id: "landscape", label: "卧游", use: "山河", seq: "第三读" },
  { id: "mine", label: "伏案", use: "我的", seq: "第四读" },
];
const LIBRARY_CHIPS = ["精选", "全库", "唐诗", "宋诗", "宋词", "元曲", "诗经", "楚辞", "清词", "汉诗", "名句", "意象", "主题", "断简", "字谱", "句签"];

const PUNCT = /[，。、；：？！「」『』（）《》〈〉—…·,.;:?!'"()\[\]\s]/g;
function norm(s) {
  return (s || "").replace(PUNCT, "");
}
function lines(text) {
  return (text || "").split(/\n+/).map((s) => s.trim()).filter(Boolean);
}
function make(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}

// 首页保留每日一诗大卡；频道、主题、搜索等页面把大卡收起
function syncPageChrome() {
  const home = state.mode === "home";
  document.body.classList.toggle("inner", !home);
  document.body.classList.toggle("home", home);
  document.body.classList.toggle(
    "landscape-mode",
    state.mode === "map" || state.mode === "place"
  );
  document.body.classList.toggle("library-mode", activeDoor() === "library");
  document.body.classList.toggle("fragments-page", state.mode === "fragments");
  document.body.classList.toggle("eyes-page", state.mode === "eyes");
  document.body.classList.toggle("eye-focus", state.mode === "eyework");
  document.body.classList.toggle("moods-page", state.mode === "moods");
  if (el.listQuote && !["fragments", "eyes", "eyework", "moods", "imagery", "eras"].includes(state.mode)) {
    el.listQuote.textContent = "一页一页，翻到灯下。";
  }
  hoverPoemCard = null;
  pagePoemPreview = "";
  setFolio();
}

function activeDoor() {
  if (state.mode === "home") return "today";
  if (state.mode === "mine" || state.mode === "favs") return "mine";
  if (state.mode === "map" || state.mode === "place") return "landscape";
  return "library";
}

// 每一门是一页，页脚也跟着换页次：展卷一、访书二、卧游三、伏案四。
const FOLIO = { today: "一", library: "二", landscape: "三", mine: "四" };
const PAGE_POEM = {
  today: "读书之乐乐何如",
  library: "书卷多情似故人",
  landscape: "行到水穷处",
  mine: "一纸清欢",
};
function pagePoemLine(door) {
  if (door !== "library") return PAGE_POEM[door] || PAGE_POEM.library;
  if (state.mode === "quotes") return "一语天然万古新";
  if (state.mode === "imagery") return "万物静观皆自得";
  if (state.mode === "season") return "四时佳兴与人同";
  if (state.mode === "fragments") return "断简残编，犹有清音";
  if (state.mode === "eyes" || state.mode === "eyework") return "一字为师，半句成境";
  return PAGE_POEM.library;
}
let pagePoemBase = "";
let pagePoemPreview = "";
let pagePoemTimer = 0;
let hoverPoemCard = null;
function renderPagePoem(text, soft) {
  if (!el.pagePoem) return;
  const next = text || "";
  if (el.pagePoem.textContent === next && !el.pagePoem.classList.contains("is-swapping")) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!soft || reduce) {
    clearTimeout(pagePoemTimer);
    el.pagePoem.classList.remove("is-swapping");
    el.pagePoem.textContent = next;
    return;
  }
  el.pagePoem.classList.add("is-swapping");
  clearTimeout(pagePoemTimer);
  pagePoemTimer = setTimeout(() => {
    el.pagePoem.textContent = next;
    el.pagePoem.classList.remove("is-swapping");
  }, 150);
}
function clearPagePoemPreview() {
  if (!pagePoemPreview) return;
  pagePoemPreview = "";
  renderPagePoem(pagePoemBase, true);
}
function setPagePoemPreview(text) {
  if (!text) {
    clearPagePoemPreview();
    return;
  }
  if (text === pagePoemBase || !el.pageEdge || getComputedStyle(el.pageEdge).display === "none") return;
  pagePoemPreview = text;
  renderPagePoem(text, true);
}
function renderEdgeTrail() {
  if (!el.pageTrail) return;
  const items = readInkTrail().slice(0, 7).reverse();
  el.pageTrail.innerHTML = "";
  if (!items.length) {
    el.pageTrail.hidden = true;
    return;
  }
  el.pageTrail.hidden = false;
  items.forEach((it, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "page-edge-dot" + (i === items.length - 1 ? " is-new" : "");
    b.dataset.id = it.id;
    b.title = `${it.title || "无题"}${it.author ? " · " + it.author : ""}`;
    b.setAttribute("aria-label", `读《${it.title || "无题"}》`);
    b.onclick = (ev) => {
      ev.stopPropagation();
      openPoem(it.id, true);
    };
    el.pageTrail.appendChild(b);
  });
}
function inkPhraseFromCard(card) {
  let raw = "";
  if (card.classList.contains("quote-card")) {
    const q = card.querySelector(".quote-text");
    raw = q ? q.textContent : "";
  } else if (card.classList.contains("lib-big")) {
    const q = card.querySelector(".lib-big-line");
    raw = q ? q.textContent : "";
  } else if (card.classList.contains("lib-lead")) {
    const q = card.querySelector(".lib-lead-ex");
    raw = q && q.firstChild ? q.firstChild.textContent : "";
  } else if (card.classList.contains("season-poem")) {
    const q = card.querySelector(".season-poem-line");
    raw = q ? q.textContent : "";
  } else if (card.classList.contains("hd-copy")) {
    const q = card.querySelector(".hd-card-ex");
    raw = q ? q.textContent : "";
  } else {
    const q = card.querySelector(".ex");
    raw = q ? q.textContent : "";
  }
  if (!raw) {
    const h = card.querySelector("h3");
    raw = h ? h.textContent : "";
  }
  raw = String(raw || "").replace(/\s+/g, "").replace(/[“”"「」『』]/g, "");
  let clause = raw.split(/[，。！？；、：]/)[0] || raw;
  if (clause.length > 7) {
    // 长句先去掉「君不见」这类固定起句，留一个完整的七字句；
    // 去不掉的长句宁可不换，也不把半句话挂在页边。
    const leads = ["君不见", "君不闻", "君莫笑", "君莫停", "弃我去者", "乱我心者", "请君", "莫道", "谁道", "试问", "借问"];
    let stripped = "";
    for (const lead of leads) {
      if (clause.startsWith(lead) && clause.length > lead.length) {
        stripped = clause.slice(lead.length);
        break;
      }
    }
    if (!stripped || stripped.length < 3 || stripped.length > 7) return "";
    clause = stripped;
  }
  return clause.length >= 2 ? clause : "";
}
function wirePageEdgeHover() {
  if (!window.matchMedia("(hover:hover) and (pointer:fine)").matches) return;
  document.addEventListener("mouseover", (e) => {
    if (!el.pageEdge || getComputedStyle(el.pageEdge).display === "none") return;
    const card = e.target.closest(".card[data-pid], .quote-card, .season-poem, .hd-copy");
    if (!card) return;
    if (hoverPoemCard === card) return;
    hoverPoemCard = card;
    setPagePoemPreview(inkPhraseFromCard(card));
  });
  document.addEventListener("mouseout", (e) => {
    if (!hoverPoemCard) return;
    if (e.relatedTarget && hoverPoemCard.contains(e.relatedTarget)) return;
    hoverPoemCard = null;
    clearPagePoemPreview();
  });
  document.addEventListener("focusin", (e) => {
    if (!el.pageEdge || getComputedStyle(el.pageEdge).display === "none") return;
    const card = e.target.closest(".card[data-pid], .quote-card, .season-poem, .hd-copy");
    if (!card) return;
    hoverPoemCard = card;
    setPagePoemPreview(inkPhraseFromCard(card));
  });
  document.addEventListener("focusout", (e) => {
    if (!hoverPoemCard) return;
    if (e.relatedTarget && hoverPoemCard.contains(e.relatedTarget)) return;
    hoverPoemCard = null;
    clearPagePoemPreview();
  });
}

const SEASON_TERMS = {
  spring: ["立春", "雨水", "惊蛰", "春分", "清明", "谷雨"],
  summer: ["立夏", "小满", "芒种", "夏至", "小暑", "大暑"],
  autumn: ["立秋", "处暑", "白露", "秋分", "寒露", "霜降"],
  winter: ["立冬", "小雪", "大雪", "冬至", "小寒", "大寒"],
};
function seasonOfTerm(term) {
  if (!term) return "";
  for (const [season, names] of Object.entries(SEASON_TERMS)) {
    if (names.includes(term)) return season;
  }
  return "";
}
function seasonFromMonth(date) {
  const m = (date || new Date()).getMonth() + 1;
  if (m >= 2 && m <= 4) return "spring";
  if (m >= 5 && m <= 7) return "summer";
  if (m >= 8 && m <= 10) return "autumn";
  return "winter";
}
const DAYPART_LABELS = { dawn: "晨", day: "昼", dusk: "暮", night: "夜" };
function daypartNow(date) {
  const h = (date || new Date()).getHours();
  if (h >= 5 && h < 8) return "dawn";
  if (h >= 8 && h < 17) return "day";
  if (h >= 17 && h < 20) return "dusk";
  return "night";
}
function syncDaypart() {
  const part = daypartNow();
  if (document.body.dataset.daypart !== part) document.body.dataset.daypart = part;
  document.querySelectorAll(".ink-scroll-day").forEach((el) => {
    el.textContent = DAYPART_LABELS[part] || "昼";
  });
}
let branchTimer = 0;
let currentSolarTerm = "";
let poemBranch = "";
const POEM_BRANCHES = [
  { key: "plum", label: "梅", re: /梅|疏影|暗香|一枝春/ },
  { key: "bamboo", label: "竹", re: /竹|筠|箨|潇湘竹/ },
  { key: "willow", label: "柳", re: /柳|垂丝|杨柳枝|灞桥/ },
  { key: "maple", label: "枫", re: /枫|荻|芦|苇|秋叶|霜叶/ },
  { key: "lotus", label: "荷", re: /荷|莲|藕|菡萏/ },
];
function branchFromPoem(p) {
  if (!p) return null;
  // 先看题目，再看正文前段；题目里写明的植物优先，避免正文里的一个「柳」字抢走《墨梅》。
  const title = String(p.title || "");
  const body = String(p.content || "").slice(0, 260);
  for (const b of POEM_BRANCHES) {
    if (b.re.test(title)) return b;
  }
  for (const b of POEM_BRANCHES) {
    if (b.re.test(body)) return b;
  }
  return null;
}
function syncPageEdgeBranch() {
  if (!el.pageEdge) return;
  const branch = poemBranch || "";
  if ((el.pageEdge.dataset.branch || "") !== branch) {
    el.pageEdge.classList.add("is-branch-changing");
    clearTimeout(branchTimer);
    branchTimer = setTimeout(() => {
      if (branch) el.pageEdge.dataset.branch = branch;
      else delete el.pageEdge.dataset.branch;
      el.pageEdge.classList.remove("is-branch-changing");
    }, 180);
  }
  if (el.pageTerm) el.pageTerm.textContent = branch
    ? (POEM_BRANCHES.find((b) => b.key === branch) || {}).label || currentSolarTerm
    : currentSolarTerm;
  if (el.readerBranch) el.readerBranch.dataset.branch = branch;
  if (el.readerBranchTerm) {
    const label = branch ? (POEM_BRANCHES.find((b) => b.key === branch) || {}).label || "" : "";
    el.readerBranchTerm.textContent = label;
    el.readerBranchTerm.dataset.branch = branch;
  }
}
function applyPoemBranch(p) {
  const hit = branchFromPoem(p);
  poemBranch = hit ? hit.key : "";
  syncPageEdgeBranch();
}
function clearPoemBranch() {
  if (!poemBranch && !(el.readerBranch && el.readerBranch.dataset.branch)) return;
  poemBranch = "";
  syncPageEdgeBranch();
}
function applySolarTerm(term) {
  currentSolarTerm = term || "";
  if (!el.pageEdge) return;
  if (!poemBranch && el.pageTerm) el.pageTerm.textContent = currentSolarTerm;
  const season = seasonOfTerm(term) || seasonFromMonth();
  if (el.pageEdge.dataset.season === season) {
    syncPageEdgeBranch();
    return;
  }
  el.pageEdge.classList.add("is-branch-changing");
  clearTimeout(branchTimer);
  branchTimer = setTimeout(() => {
    el.pageEdge.dataset.season = season;
    el.pageEdge.classList.remove("is-branch-changing");
    syncPageEdgeBranch();
    if (state.mode === "mine") refreshMineInk();
  }, 180);
}
function initPageEdge() {
  if (!readInkTrail().length) {
    const old = readRecentPoems();
    if (old.length) {
      try {
        localStorage.setItem(INK_TRAIL_KEY, JSON.stringify(old.slice(0, 60)));
      } catch (e) {}
    }
  }
  renderEdgeTrail();
  applySolarTerm("");
  fetch("/api/solar", { cache: "no-store" })
    .then((r) => r.json())
    .then((d) => {
      if (d && d.now) applySolarTerm(d.now);
    })
    .catch(() => {});
}
function setFolio() {
  const door = activeDoor();
  const d = DOORS.find((x) => x.id === door);
  if (el.footFolio) el.footFolio.textContent = "诗屿 · " + (FOLIO[door] || "一");
  if (el.pageDoor) el.pageDoor.textContent = d ? d.label : "诗屿";
  if (el.pageFolio) el.pageFolio.textContent = "卷" + (FOLIO[door] || "一");
  pagePoemBase = pagePoemLine(door);
  if (!pagePoemPreview) renderPagePoem(pagePoemBase, false);
}

function clearSearchField() {
  state.q = "";
  state.searchScope = "auto";
  el.q.value = "";
  el.clear.classList.remove("on");
  closeSuggest();
}

function openLibraryChip(name) {
  closeSuggest();
  clearSearchField();
  if (name === "名句") {
    state.mode = "quotes";
    chipEls();
    loadQuotes();
  } else if (name === "意象") {
    loadImagery("");
  } else if (name === "主题") {
    loadThemeList();
  } else if (name === "宋词") {
    paintGenreFrontis(name);
    loadCipaiList();
  } else if (name === "断简") {
    state.mode = "fragments";
    state.fragmentPage = 1;
    setRouteHash("#fragments");
    chipEls();
    loadFragments(true);
  } else if (name === "字谱") {
    state.mode = "eyes";
    setRouteHash("#eyes");
    chipEls();
    loadEyeIndex();
  } else if (name === "句签") {
    state.mode = "moods";
    setRouteHash("#moods");
    chipEls();
    loadMoods();
  } else {
    state.mode = "list";
    state.genre = name;
    state.page = 1;
    setRouteHash("#library");
    chipEls();
    loadList(true);
  }
}

function openLandscapeMap(place) {
  if (typeof place !== "string") place = "";
  mapFocusPlace = place ? (PLACE_REGION[place] || place) : "";
  mapFocusLabel = place;
  closeSuggest();
  clearSearchField();
  setRouteHash("#place");
  loadMap();
}

function openMineTab(tab) {
  closeSuggest();
  clearSearchField();
  if (tab === "favs" || tab === "notes") loadFavs(tab);
  else if (tab === "dots") loadDots();
  else loadMineRecent();
}

function renderSubchips(door) {
  if (!el.subchips) return;
  el.subchips.innerHTML = "";
  const items = [];
  if (door === "library") {
    LIBRARY_CHIPS.forEach((name) => {
      const active =
        name === "名句" ? state.mode === "quotes"
        : name === "意象" ? state.mode === "imagery"
        : name === "主题" ? (state.mode === "theme" || state.mode === "season" || state.mode === "themework" ||
            state.mode === "solar" || state.mode === "solarwork" || state.mode === "pairs" ||
            state.mode === "colors" || state.mode === "colorwork" ||
            state.mode === "eras" || state.mode === "erawork")
        : name === "宋词" ? (state.mode === "cipai" || state.mode === "cipaiwork")
        : name === "断简" ? state.mode === "fragments"
        : name === "字谱" ? (state.mode === "eyes" || state.mode === "eyework")
        : name === "句签" ? state.mode === "moods"
        : state.mode === "list" && !state.q && name === state.genre;
      items.push({ name, active, run: () => openLibraryChip(name) });
    });
  } else if (door === "landscape") {
    items.push({ name: "地图", active: state.mode === "map" || state.mode === "place", run: openLandscapeMap });
  } else if (door === "mine") {
    const cur = state.mode === "mine" ? state.mineTab : "recent";
    items.push({ name: "最近", active: cur === "recent", run: () => openMineTab("recent") });
    items.push({ name: "喜欢", active: cur === "favs", run: () => openMineTab("favs") });
    items.push({ name: "批注", active: cur === "notes", run: () => openMineTab("notes") });
    items.push({ name: "圈点", active: cur === "dots", run: () => openMineTab("dots") });
  }
  if (!items.length) {
    if (el.libRail) el.libRail.hidden = true;
    el.subchips.hidden = true;
    return;
  }
  if (el.libRail && el.libRailList) {
    const showRail = door === "library";
    el.libRail.hidden = !showRail;
    el.libRailList.innerHTML = "";
    if (showRail) {
      items.forEach((it) => {
        if (it.name === "唐诗" || it.name === "名句" || it.name === "断简" || it.name === "句签") {
          const sep = make("span", "lib-rail-sep");
          sep.setAttribute("aria-hidden", "true");
          el.libRailList.appendChild(sep);
        }
        const b = make("button", "lib-rail-b" + (it.active ? " on" : ""), it.name);
        b.type = "button";
        b.setAttribute("aria-current", it.active ? "page" : "false");
        b.onclick = it.run;
        el.libRailList.appendChild(b);
      });
    }
  }
  items.forEach((it) => {
    const b = make("button", "subchip" + (it.active ? " on" : ""), it.name);
    b.type = "button";
    b.onclick = it.run;
    el.subchips.appendChild(b);
  });
  el.subchips.hidden = false;
}

function chipEls() {
  el.chips.innerHTML = "";
  const door = activeDoor();
  DOORS.forEach((d) => {
    const b = make("button", "door" + (door === d.id ? " on" : ""));
    b.type = "button";
    b.appendChild(make("span", "door-read", d.label));
    b.appendChild(make("span", "door-use", d.use));
    b.setAttribute("aria-label", `${d.seq} · ${d.label}，${d.use}`);
    b.title = `${d.label} · ${d.use}`;
    b.onclick = () => {
      if (d.id === "today") {
        closeSuggest();
        clearSearchField();
        state.mode = "home";
        setRouteHash("");
        loadHome();
      } else if (d.id === "library") {
        closeSuggest();
        clearSearchField();
        state.mode = "list";
        state.genre = "精选";
        state.page = 1;
        setRouteHash("#library");
        loadList(true);
      } else if (d.id === "landscape") {
        openLandscapeMap();
      } else {
        openMineTab("recent");
      }
    };
    el.chips.appendChild(b);
  });
  renderSubchips(door);
  syncPageChrome();
  setFolio();
}

// 列表区的布局模式：切频道时一次清干净，免得列数残留
const GRID_MODES = [
  "quotes-mode", "fav-mode", "notes-mode", "cipai-mode", "cipai-work-mode", "theme-mode", "season-mode",
  "solar-mode", "pairs-mode", "color-mode", "colorline-mode",
  "era-mode", "erawork-mode", "map-mode", "place-mode",
  "comp-mode", "home-desk-mode", "mine-mode", "lib-mode", "lib-feature", "lib-search",
  "search-mode",
  "frag-mode", "eye-index-mode", "eye-work-mode", "moods-mode", "imagery-mode",
];
function resetGridModes() {
  el.grid.classList.remove.apply(el.grid.classList, GRID_MODES);
  if (el.empty) el.empty.classList.remove("dots-empty");
  if (el.listHead) el.listHead.classList.remove("lib-head", "quote-head", "imagery-head", "frag-head", "eye-head", "cipai-head", "pair-head", "place-head", "solar-head", "mood-head", "search-head", "eras-head");
}

// 频道页用自己的 hash 建一条历史，浏览器后退才能回到上一页；
// 相同 hash 不重复入栈，避免回退时来回堆。
function setRouteHash(hash) {
  const target = hash || location.pathname + location.search;
  if ((hash || "") === location.hash) return;
  history.pushState(null, "", target);
  lastRoutedHash = hash || "";
}

/* 长页回卷：只在内页、离开卷首一段后出现，不压正文 */
let toTopTick = 0;
function syncToTop() {
  const b = el.toTop;
  if (!b) return;
  const inReader = !!(el.reader && el.reader.classList.contains("in"));
  const show = document.body.classList.contains("inner") && !inReader && window.scrollY > 1200;
  b.classList.toggle("on", show);
  b.tabIndex = show ? 0 : -1;
  b.setAttribute("aria-hidden", show ? "false" : "true");
}
function queueToTopSync() {
  if (toTopTick) return;
  toTopTick = requestAnimationFrame(() => {
    toTopTick = 0;
    syncToTop();
  });
}
window.addEventListener("scroll", queueToTopSync, { passive: true });
if (el.toTop) {
  el.toTop.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

function renderStats(s) {
  if (!el.stats) return;
  // 残句是整理用的归类，不算一"体"；其余按库里实际数目走
  const kinds = (s.genres || []).filter((g) => g.name !== "残句").length || 8;
  el.stats.textContent = `${s.total.toLocaleString()} 首 · ${s.authors.toLocaleString()} 位作者 · ${kinds} 类文体`;
}

async function loadStats() {
  const r = await fetch("/api/stats").then((r) => r.json());
  state.stats = r;
  renderStats(r);
}

async function loadFavTotal() {
  try {
    const d = await fetch("/api/favs").then((r) => r.json());
    state.favTotal = d.total || 0;
    chipEls();
  } catch (e) {
    /* 忽略 */
  }
}

function ymd(d) {
  const x = d || new Date();
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
}

function cnDate(s) {
  const [y, m, d] = String(s || "").split("-");
  if (!y || !m || !d) return "";
  const now = new Date().getFullYear();
  return Number(y) === now ? `${Number(m)}月${Number(d)}日` : `${Number(y)}年${Number(m)}月${Number(d)}日`;
}

function paintDaily(p) {
  state.daily = p;
  state.wander = false;
  state.dailyPast = !!(p.date && p.date !== ymd());
  state.dailyDate = p.date || "";
  el.wanderBtn.textContent = "漫游";
  el.heroTags.hidden = true;
  el.heroTags.innerHTML = "";
  el.heroPoem.innerHTML = "";
  let kick = "每日一诗";
  if (state.dailyPast) kick += " · 往期 " + cnDate(p.date);
  if (p.term) kick += " · " + p.term;
  el.heroKicker.textContent = kick;
  el.dailyBtn.textContent = state.dailyPast ? "回今天" : "换一页";
  const all = lines(p.content);
  all.slice(0, 4).forEach((line) => {
    const s = make("span", "", line);
    if (p.famous && p.famous.some((f) => norm(f.line) && norm(line).includes(norm(f.line)))) {
      s.classList.add("glow");
    }
    el.heroPoem.appendChild(s);
  });
  if (all.length > 4) el.heroPoem.appendChild(make("span", "dots", "……"));
  const meta = `《${p.title}》 · ${p.author}${p.dynasty ? " · " + p.dynasty : ""}`;
  el.heroMeta.textContent = meta + (p.famous && p.famous.length ? "　—　千古名句" : "");
  el.heroPoem.style.cursor = "pointer";
  el.heroPoem.onclick = () => openPoem(p.id);
  el.heroMeta.onclick = () => openPoem(p.id);
  refreshHomeDesk();
}

function refreshHomeDesk() {
  if (state.mode !== "home") return;
  const stage = document.querySelector(".hd-stage");
  if (!stage) return;
  const id = state.daily && state.daily.id ? String(state.daily.id) : "";
  if (stage.dataset.poemId === id) return;
  loadHome();
}

async function loadDaily(day) {
  const qs = day ? "?date=" + encodeURIComponent(day) : "";
  const p = await fetch("/api/daily" + qs).then((r) => r.json());
  if (p && p.id) paintDaily(p);
}

/* ── 漫游：按当季挑一首，带一句语境 ── */

function paintWander(p) {
  state.daily = p;
  el.heroPoem.innerHTML = "";
  const all = lines(p.content);
  all.slice(0, 4).forEach((line) => {
    el.heroPoem.appendChild(make("span", "", line));
  });
  if (all.length > 4) el.heroPoem.appendChild(make("span", "dots", "……"));
  el.heroMeta.textContent = `《${p.title}》 · ${p.author}${p.dynasty ? " · " + p.dynasty : ""}`;
  el.heroPoem.style.cursor = "pointer";
  el.heroPoem.onclick = () => openPoem(p.id);
  el.heroMeta.onclick = () => openPoem(p.id);

  el.heroKicker.textContent = "漫游 · " + (p.season || "四时");
  el.heroTags.innerHTML = "";
  (p.mood || []).forEach((w) => el.heroTags.appendChild(make("span", "wtag", w)));
  if (p.lead) el.heroTags.appendChild(make("span", "wlead", p.lead));
  el.heroTags.hidden = false;
  state.wander = true;
  el.wanderBtn.textContent = "回今日";
  refreshHomeDesk();
}

async function loadWander() {
  const p = await fetch("/api/wander").then((r) => r.json());
  if (p && p.id) paintWander(p);
}

function backToDaily() {
  state.wander = false;
  el.wanderBtn.textContent = "漫游";
  el.heroTags.hidden = true;
  el.heroTags.innerHTML = "";
  el.heroKicker.textContent = "每日一诗";
  loadDaily();
}

/* ── 每日一诗往期：一个月一页，点哪天读哪天的 ── */
const archiveState = { year: 0, month: 0, loading: false };

async function openDailyArchive() {
  if (!el.dailyArchive) return;
  const start = state.dailyDate || ymd();
  const [y, m] = start.split("-").map(Number);
  el.dailyArchive.hidden = false;
  document.body.style.overflow = "hidden";
  requestAnimationFrame(() => el.dailyArchive.classList.add("in"));
  await loadDailyMonth(y || new Date().getFullYear(), m || new Date().getMonth() + 1);
}

function closeDailyArchive() {
  if (!el.dailyArchive) return;
  el.dailyArchive.classList.remove("in");
  el.dailyArchive.hidden = true;
  if (el.reader.hidden && el.sheet.hidden && el.authorPage.hidden &&
      (!el.pairPage || el.pairPage.hidden)) {
    document.body.style.overflow = "";
  }
}

async function loadDailyMonth(y, m) {
  if (!el.dailyArchive || archiveState.loading) return;
  archiveState.loading = true;
  el.daGrid.innerHTML = '<div class="da-loading">正在翻…</div>';
  try {
    const d = await fetch(`/api/daily_month?year=${y}&month=${m}`).then((r) => r.json());
    if (!d || d.error) {
      el.daGrid.innerHTML = '<div class="da-loading">这个月翻不到，换个月试试。</div>';
      return;
    }
    archiveState.year = d.year;
    archiveState.month = d.month;
    renderDailyMonth(d);
  } catch (_) {
    el.daGrid.innerHTML = '<div class="da-loading">没连上，再试一次。</div>';
  } finally {
    archiveState.loading = false;
  }
}

function renderDailyMonth(d) {
  el.daMonth.textContent = `${d.year}年${d.month}月`;
  const now = new Date();
  const curY = now.getFullYear();
  const curM = now.getMonth() + 1;
  el.daNext.disabled = d.year > curY || (d.year === curY && d.month >= curM);
  el.daPrev.disabled = d.year <= 1900 && d.month === 1;

  el.daGrid.innerHTML = "";
  const first = new Date(d.year, d.month - 1, 1);
  const offset = (first.getDay() + 6) % 7;
  for (let i = 0; i < offset; i++) {
    el.daGrid.appendChild(make("span", "da-blank"));
  }

  const byDate = new Map((d.days || []).map((x) => [x.date, x]));
  const total = new Date(d.year, d.month, 0).getDate();
  for (let day = 1; day <= total; day++) {
    const ds = `${d.year}-${String(d.month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const item = byDate.get(ds);
    const b = make("button", "da-day");
    b.type = "button";
    if (!item) {
      b.disabled = true;
      b.classList.add("future");
      b.appendChild(make("span", "da-num", String(day)));
      b.appendChild(make("span", "da-t", ""));
    } else {
      b.appendChild(make("span", "da-num", String(day)));
      b.appendChild(make("span", "da-t", item.title));
      b.title = `${ds} · 《${item.title}》 · ${item.author}`;
      if (ds === d.today) b.classList.add("today");
      if (ds === state.dailyDate) b.classList.add("on");
      b.onclick = () => {
        closeDailyArchive();
        loadDaily(ds);
      };
    }
    el.daGrid.appendChild(b);
  }
}

// 只留一首：上次读到哪儿。第二天在首页露一行，点它回去
function lastSeen() {
  try {
    return JSON.parse(localStorage.getItem("shiyu.last") || "null");
  } catch (e) {
    return null;
  }
}

const RECENT_POEMS_KEY = "shiyu.recentPoems";
const INK_TRAIL_KEY = "shiyu.inkTrail";
function readRecentPoems() {
  try {
    const raw = JSON.parse(localStorage.getItem(RECENT_POEMS_KEY) || "[]");
    return Array.isArray(raw) ? raw.filter((x) => x && x.id) : [];
  } catch (e) {
    return [];
  }
}
function readInkTrail() {
  try {
    const raw = JSON.parse(localStorage.getItem(INK_TRAIL_KEY) || "[]");
    return Array.isArray(raw) ? raw.filter((x) => x && x.id) : [];
  } catch (e) {
    return [];
  }
}
function pushInkTrail(p) {
  if (!p || !p.id) return;
  const item = {
    id: p.id,
    title: p.title || "无题",
    author: p.author || "佚名",
    dynasty: p.dynasty || "",
    excerpt: p.excerpt || (lines(p.content || "")[0] || ""),
    ts: Date.now(),
  };
  const list = [item].concat(readInkTrail().filter((x) => x.id !== item.id)).slice(0, 60);
  try {
    localStorage.setItem(INK_TRAIL_KEY, JSON.stringify(list));
  } catch (e) {}
  renderEdgeTrail();
  refreshMineInk();
}
function pushRecentPoem(p) {
  if (!p || !p.id) return;
  const item = {
    id: p.id,
    title: p.title || "无题",
    author: p.author || "佚名",
    dynasty: p.dynasty || "",
    excerpt: p.excerpt || (lines(p.content || "")[0] || ""),
    ts: Date.now(),
  };
  const list = [item].concat(readRecentPoems().filter((x) => x.id !== item.id)).slice(0, 12);
  try {
    localStorage.setItem(RECENT_POEMS_KEY, JSON.stringify(list));
  } catch (e) {}
  pushInkTrail(item);
}

function remember(p) {
  const prev = lastSeen();
  const same = prev && String(prev.id) === String(p.id);
  try {
    localStorage.setItem(
      "shiyu.last",
      JSON.stringify({
        id: p.id,
        title: p.title || "无题",
        author: p.author || "佚名",
        excerpt: p.excerpt || (lines(p.content || "")[0] || ""),
        line: same ? (prev.line || "") : "",
        lineIndex: same && Number.isInteger(prev.lineIndex) ? prev.lineIndex : -1,
        focus: same ? !!prev.focus : false,
        ts: Date.now(),
      })
    );
  } catch (e) {}
  pushRecentPoem(p);
}

const RESUME_KEY = "shiyu.resume.";
let resumeSaveTimer = 0;

function readResume(id) {
  try {
    const raw = JSON.parse(localStorage.getItem(RESUME_KEY + id) || "null");
    return raw && typeof raw === "object" ? raw : null;
  } catch (e) {
    return null;
  }
}

function readerLineAtCenter() {
  if (!el.rBody || !el.readerScroll) return { line: "", index: -1 };
  const rows = Array.from(el.rBody.querySelectorAll(".poem-line"))
    .filter((row) => row.offsetParent !== null);
  if (!rows.length) return { line: "", index: -1 };
  const box = el.readerScroll.getBoundingClientRect();
  const center = box.top + box.height * 0.44;
  let best = null;
  let bestDist = Infinity;
  rows.forEach((row) => {
    const r = row.getBoundingClientRect();
    if (r.bottom < box.top + 8 || r.top > box.bottom - 8) return;
    const d = Math.abs((r.top + r.bottom) / 2 - center);
    if (d < bestDist) {
      bestDist = d;
      best = row;
    }
  });
  if (!best) {
    best = rows.find((row) => row.getBoundingClientRect().bottom > box.top + 8) || rows[0];
  }
  return { line: best.dataset.line || "", index: rows.indexOf(best) };
}

function saveResume(p) {
  if (!p || !p.id || !el.reader || el.reader.hidden) return;
  const at = readerLineAtCenter();
  const data = {
    line: at.line,
    lineIndex: at.index,
    pos: Math.max(0, Math.round(el.readerScroll.scrollTop || 0)),
    focus: el.reader.classList.contains("focus"),
    ts: Date.now(),
  };
  try {
    localStorage.setItem(RESUME_KEY + p.id, JSON.stringify(data));
  } catch (e) {}
  const last = lastSeen();
  if (!last || String(last.id) !== String(p.id)) return;
  try {
    localStorage.setItem(
      "shiyu.last",
      JSON.stringify({
        id: p.id,
        title: p.title || "无题",
        author: p.author || "佚名",
        excerpt: p.excerpt || (lines(p.content || "")[0] || ""),
        line: data.line,
        lineIndex: data.lineIndex,
        focus: data.focus,
        ts: data.ts,
      })
    );
  } catch (e) {}
}

function queueSaveResume() {
  if (!state.current || !el.reader || el.reader.hidden) return;
  clearTimeout(resumeSaveTimer);
  resumeSaveTimer = setTimeout(() => saveResume(state.current), 180);
}

function paintYesterday() {
  const n = el.yesterday;
  if (!n) return;
  const last = lastSeen();
  if (!last || !last.id) {
    n.hidden = true;
    return;
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const day = new Date(last.ts || 0);
  day.setHours(0, 0, 0, 0);
  const diff = Math.round((today - day) / 86400000);
  if (diff < 0) {
    n.hidden = true;
    return;
  }
  const resume = readResume(last.id);
  const line = last.line || (resume && resume.line) || "";
  const idx = Number.isInteger(last.lineIndex)
    ? last.lineIndex
    : resume && Number.isInteger(resume.lineIndex)
      ? resume.lineIndex
      : -1;
  const label = diff === 0 ? "接着读" : diff === 1 ? "昨天读到" : diff < 30 ? diff + " 天前读到" : "上次读到";
  n.innerHTML = "";
  n.appendChild(make("span", "y-k", label + " · "));
  n.appendChild(make("span", "y-t", last.title));
  if (idx >= 0) n.appendChild(make("span", "y-i", ` · 第 ${idx + 1} 句`));
  n.hidden = false;
  n.onclick = () => openPoem(last.id, true, line, true);
}

