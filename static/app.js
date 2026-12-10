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

function cardEl(p, opt) {
  const o = opt || {};
  const c = make("article", "card" + (o.mod ? " " + o.mod : ""));
  c.dataset.pid = p.id;
  c.appendChild(make("span", "tag", o.tag != null ? o.tag : p.genre));
  const head = o.title != null ? o.title : p.short_title || p.title || "无题";
  c.appendChild(make("h3", "", head));
  c.appendChild(make("div", "by", "— " + (p.author || "佚名") + (p.dynasty ? " · " + p.dynasty : "")));
  if (o.ex !== false) c.appendChild(make("div", "ex", p.excerpt || ""));
  c.onclick = () => openPoem(p.id);
  return c;
}

function leadEl(p) {
  const c = make("article", "card lib-lead");
  c.dataset.pid = p.id;
  c.appendChild(make("span", "lib-lead-no", "01"));
  const main = make("div", "lib-lead-main");
  main.appendChild(make("span", "lib-lead-kicker", "卷 首 · 读 这 一 首"));
  main.appendChild(make("span", "tag", p.genre));
  main.appendChild(make("h3", "", p.short_title || p.title || "无题"));
  main.appendChild(make("div", "by", "— " + (p.author || "佚名") + (p.dynasty ? " · " + p.dynasty : "")));
  c.appendChild(main);
  const ex = make("div", "lib-lead-ex", p.excerpt || "");
  ex.appendChild(make("span", "lib-lead-go", "读这一首 →"));
  c.appendChild(ex);
  c.onclick = () => openPoem(p.id);
  return c;
}

function libBigCard(p) {
  const c = make("article", "card lib-big");
  c.dataset.pid = p.id;
  const line =
    (p.excerpt || lines(p.content || "").slice(0, 2).join("，") || "且读一页。").trim();
  c.appendChild(make("div", "lib-big-line", line));
  c.appendChild(
    make(
      "div",
      "lib-big-by",
      "— " +
        (p.author || "佚名") +
        (p.dynasty ? " · " + p.dynasty : "") +
        (p.short_title || p.title ? " · " + (p.short_title || p.title) : "")
    )
  );
  c.appendChild(make("span", "lib-big-seal", "诗"));
  c.tabIndex = 0;
  c.onclick = () => openPoem(p.id);
  c.onkeydown = (e) => {
    if (e.key === "Enter" || e.key === " ") c.click();
  };
  return c;
}

function searchIsPinyin(v) {
  const s = (v || "").trim();
  return s.length >= 2 && /^[a-zA-Z\s]+$/.test(s);
}

function searchTextNode(text, term) {
  const frag = document.createDocumentFragment();
  text = text || "";
  term = term || "";
  if (!term || !text.includes(term)) {
    frag.appendChild(document.createTextNode(text));
    return frag;
  }
  let at = 0;
  while (at < text.length) {
    const hit = text.indexOf(term, at);
    if (hit < 0) {
      frag.appendChild(document.createTextNode(text.slice(at)));
      break;
    }
    if (hit > at) frag.appendChild(document.createTextNode(text.slice(at, hit)));
    const mark = document.createElement("mark");
    mark.textContent = term;
    frag.appendChild(mark);
    at = hit + term.length;
  }
  return frag;
}

function searchScopeNav(active) {
  const nav = make("nav", "search-scopes");
  nav.setAttribute("aria-label", "检索范围");
  [["line", "诗句"], ["title", "诗题"], ["author", "诗人"]].forEach(([key, label]) => {
    const b = make("button", "search-scope" + (key === active ? " on" : ""));
    b.type = "button";
    b.dataset.scope = key;
    b.appendChild(make("span", "search-scope-name", label));
    b.onclick = () => {
      if (state.searchScope === key) return;
      state.searchScope = key;
      state.page = 1;
      loadList(true);
    };
    nav.appendChild(b);
  });
  return nav;
}

function searchSource(p) {
  return [p.short_title || p.title || "无题", p.author || "佚名", p.dynasty || ""]
    .filter(Boolean)
    .join(" · ");
}

function searchItemEl(p, index, scope, hit) {
  const isLine = scope === "line" && p.line;
  const isAuthor = scope === "author";
  const b = make("button", "search-item " + (isLine ? "search-line" : isAuthor ? "search-author" : "search-title"));
  b.type = "button";
  b.setAttribute(
    "aria-label",
    isAuthor
      ? `读诗人 ${p.name}`
      : isLine
        ? `读这一句：${p.line}，${p.author}《${p.title}》`
        : `读《${p.title || "无题"}》，${p.author || "佚名"}`
  );

  const body = make("span", "search-body");
  if (isAuthor) {
    const main = make("span", "search-author-name");
    main.appendChild(searchTextNode(p.name || "佚名", hit));
    body.appendChild(main);
    body.appendChild(make(
      "span", "search-meta",
      [p.dynasty || "历代", Number(p.count || 0).toLocaleString() + " 首"].join(" · ")
    ));
  } else {
    const main = make("span", isLine ? "search-line-text" : "search-title-text");
    main.appendChild(searchTextNode(isLine ? p.line : (p.title || "无题"), hit));
    body.appendChild(main);
    if (isLine) {
      body.appendChild(make("span", "search-meta", searchSource(p)));
    } else {
      body.appendChild(make(
        "span", "search-meta",
        [p.author || "佚名", p.dynasty || ""].filter(Boolean).join(" · ")
      ));
      const ex = (p.excerpt || "").trim();
      if (ex && ex !== "无正文。" && ex !== "无正文") {
        body.appendChild(make("span", "search-ex", ex));
      }
    }
  }
  b.appendChild(body);
  b.appendChild(make("span", "search-go", isAuthor ? "读其诗 →" : "读 →"));
  b.onclick = () => {
    if (isAuthor) openAuthor(p.name);
    else if (isLine) openPoem(p.id, true, p.line);
    else openPoem(p.id, true);
  };
  return b;
}

function renderSearchList(data, reset) {
  const scope = data.scope || "line";
  const total = Number(data.total || 0);
  const pinyin = !!data.pinyin;
  state.total = total;
  state.page = data.page || state.page;

  el.grid.classList.add("lib-mode", "search-mode");
  el.grid.classList.toggle("lib-search", true);
  el.grid.classList.toggle("search-scope-line", scope === "line");
  if (el.listHead) {
    el.listHead.classList.remove("lib-head");
    el.listHead.classList.add("search-head");
  }
  if (reset) el.grid.innerHTML = "";

  let nav = el.grid.querySelector(".search-scopes");
  if (!pinyin && !nav) {
    nav = searchScopeNav(scope);
    el.grid.prepend(nav);
  }
  if (nav) {
    nav.querySelectorAll(".search-scope").forEach((b) => {
      const on = b.dataset.scope === scope;
      b.classList.toggle("on", on);
      if (on) b.setAttribute("aria-current", "true");
      else b.removeAttribute("aria-current");
    });
    nav.hidden = pinyin;
  }

  const start = (state.page - 1) * state.size;
  data.items.forEach((p, i) => {
    el.grid.appendChild(searchItemEl(p, start + i + 1, scope, data.hit));
  });

  el.listTitle.textContent = state.q
    ? (pinyin ? `“${state.q}” · 拼音寻得` : `“${state.q}”`)
    : "诗库";
  el.count.textContent = total
    ? pinyin
      ? `寻得 ${total.toLocaleString()} 首`
      : scope === "line"
        ? `${total.toLocaleString()} 首 · 各取一句`
        : scope === "title"
          ? `${total.toLocaleString()} 题`
          : total === 1
            ? `${Number(data.poem_total || 0).toLocaleString()} 首`
            : `${total.toLocaleString()} 人 · ${Number(data.poem_total || 0).toLocaleString()} 首`
    : "";
  el.empty.textContent = pinyin
    ? "此页未寻见。试试全拼「jingyesi」，或首字母「jys」。"
    : "卷中未见此字。换一字，或去「诗题」「诗人」里再找。";
  el.empty.hidden = total > 0;
  el.more.hidden = total <= 0 || state.page * state.size >= total;
  el.more.textContent = "再寻一页 ↓";
  if (el.aMore) el.aMore.textContent = "再寻一页 ↓";
  el.yesterday.hidden = true;
}

// v216 · 诗库书眉按体裁换一幅彩色画心：不再所有书架共用一张绿岸
const GENRE_FRONTIS = {
  唐诗: ["/scenes/frontis/tangshi.webp", "盛唐气象", "唐"],
  宋诗: ["/scenes/frontis/songshi.webp", "秋声有骨", "宋"],
  宋词: ["/scenes/frontis/songci.webp", "一窗风雪", "词"],
  元曲: ["/scenes/frontis/yuanqu.webp", "江湖夜雨", "曲"],
  诗经: ["/scenes/frontis/shijing.webp", "桃夭有声", "诗"],
  楚辞: ["/scenes/frontis/chuci.webp", "湘水寒烟", "辞"],
  清词: ["/scenes/frontis/qingci.webp", "小窗清话", "清"],
  汉诗: ["/scenes/frontis/hanshi.webp", "大风起兮", "汉"],
  全库: ["/scenes/frontis/quanku.webp", "山色有无中", "屿"],
  精选: ["/scenes/frontis/jingxuan.webp?v=247", "案头清赏", "选"],
};

function paintGenreFrontis(genre) {
  const spec = GENRE_FRONTIS[genre] || GENRE_FRONTIS["精选"];
  if (!spec) return;
  if (el.libFrontisImg) {
    el.libFrontisImg.src = spec[0];
    el.libFrontisImg.classList.toggle("fit-contain", spec[3] === "contain");
  }
  if (el.libFrontisCap) el.libFrontisCap.textContent = spec[1];
  if (el.libFrontisSeal) el.libFrontisSeal.textContent = spec[2];
}

async function loadList(reset) {
  if (state.loading && !reset) return;
  syncPageChrome();
  chipEls();
  if (state.q) {
    // 检索页不再借诗库的体裁书架和竖排书目，自己的页签已经够了。
    el.subchips.hidden = true;
    if (el.libRail) el.libRail.hidden = true;
  }
  if (reset && state.q) saveRecent(state.q);
  hideWallBtn();
  el.imageryBar.hidden = true;
  state.loading = true;
  const seq = ++state.listSeq;
  let tipTimer = null;
  if (reset) {
    state.page = 1;
    el.grid.innerHTML = "";
    resetGridModes();
    tipTimer = setTimeout(() => {
      if (seq !== state.listSeq) return;
      el.grid.appendChild(make("div", "loading-tip", "下一页，正在展开…"));
    }, 160);
  }
  const scope = state.q ? (state.searchScope || "auto") : "";
  const qs = new URLSearchParams({ q: state.q, genre: state.q ? "" : state.genre, page: state.page, size: state.size });
  if (state.q) qs.set("scope", scope);
  let data;
  try {
    data = await fetch("/api/search?" + qs.toString()).then((r) => r.json());
  } catch (e) {
    if (seq !== state.listSeq) return;
    if (tipTimer) clearTimeout(tipTimer);
    el.grid.querySelectorAll(".loading-tip").forEach((n) => n.remove());
    state.loading = false;
    el.empty.textContent = "检索暂时没有应答，稍后再试。";
    el.empty.hidden = false;
    return;
  }
  if (seq !== state.listSeq) return;
  if (tipTimer) clearTimeout(tipTimer);
  el.grid.querySelectorAll(".loading-tip").forEach((n) => n.remove());
  if (state.q) {
    renderSearchList(data, reset);
    state.loading = false;
    return;
  }
  state.total = data.total || 0;
  el.grid.classList.add("lib-mode");
  el.grid.classList.remove("search-mode");
  el.grid.classList.toggle("lib-search", false);
  if (el.listHead) {
    el.listHead.classList.remove("search-head");
    el.listHead.classList.toggle("lib-head", true);
  }
  const startIndex = el.grid.children.length;
  data.items.forEach((p, i) => {
    const c = cardEl(p, { mod: "lib-card" });
    c.dataset.no = String((state.page - 1) * state.size + i + 1).padStart(2, "0");
    c.dataset.seal = (p.title || "诗").trim().charAt(0);
    el.grid.appendChild(c);
  });
  if (
    PREVIEW_34 &&
    state.genre === "精选" &&
    data.items.length >= 12
  ) {
    const anchor = el.grid.children[startIndex + 11];
    if (anchor) anchor.replaceWith(libBigCard(data.items[11]));
  }
  el.count.textContent = state.total
    ? `存诗 ${state.total.toLocaleString()} 首`
    : "";
  el.listTitle.textContent = state.genre === "精选" || state.genre === "全库"
    ? "诗库"
    : state.genre;
  paintGenreFrontis(state.genre);
  if (state.genre === "精选") paintYesterday();
  else if (el.yesterday) el.yesterday.hidden = true;
  el.empty.textContent = "此页未寻见。换一字，或回书目间走走。";
  el.empty.hidden = true;
  el.more.hidden = state.page * state.size >= state.total;
  el.more.textContent = "再展一页 ↓";
  if (el.aMore) el.aMore.textContent = "再展一页 ↓";
  state.loading = false;
}

// ── 断简：一纸一句，不补全篇 ─────────────────────────────
function plainLen(s) {
  return (s || "").replace(/[^\u4e00-\u9fff]/g, "").length;
}

function fragSource(it) {
  return [it.dynasty, it.author, it.title && it.title !== "残句" ? it.title : ""]
    .filter(Boolean)
    .join(" · ");
}

function fragWidth(line, index) {
  const base = Math.max(210, Math.min(300, 180 + plainLen(line) * 20));
  const jitter = ((index * 53) % 37) - 18;
  return Math.max(210, Math.min(306, base + jitter));
}

function renderFragItem(it, index) {
  const b = make("button", "frag");
  b.type = "button";
  b.style.setProperty("--w", fragWidth(it.line, index) + "px");
  b.setAttribute("aria-label", `读断简：${it.line}，${it.author}`);
  b.appendChild(make("span", "frag-no", String(index).padStart(2, "0")));
  b.appendChild(make("span", "frag-line", it.line));
  b.appendChild(make("span", "frag-src", fragSource(it)));
  b.onclick = () => openFragmentSheet(it);
  return b;
}

function makeIntroArt(kind, src, seal) {
  const art = make("div", `${kind}-intro-art`);
  const img = document.createElement("img");
  img.src = src;
  img.alt = "";
  img.width = 520;
  img.height = 520;
  img.loading = "lazy";
  img.decoding = "async";
  art.appendChild(img);
  art.appendChild(make("span", `${kind}-intro-seal`, seal));
  return art;
}

async function loadFragments(reset) {
  if (state.fragmentLoading) return;
  state.fragmentLoading = true;
  syncPageChrome();
  chipEls();
  hideWallBtn();
  el.imageryBar.hidden = true;
  el.yesterday.hidden = true;
  el.empty.hidden = true;
  if (reset) {
    state.fragmentPage = 1;
    state.fragmentTotal = 0;
    el.grid.innerHTML = "";
    resetGridModes();
    el.grid.classList.add("frag-mode");
    el.listHead.classList.add("lib-head", "frag-head");
    el.listTitle.textContent = "断简";
    el.count.textContent = "正在翻纸…";
    el.listQuote.textContent = "一句未竟，半纸留白。";
    window.scrollTo(0, 0);
    el.grid.appendChild(make("div", "loading-tip", "正在翻纸…"));
  }
  const qs = new URLSearchParams({ page: state.fragmentPage, size: state.fragmentSize });
  let data;
  try {
    data = await fetch("/api/fragments?" + qs.toString()).then((r) => r.json());
  } catch (e) {
    data = { total: 0, raw_total: 1062, page: state.fragmentPage, items: [] };
  }
  if (state.mode !== "fragments") {
    state.fragmentLoading = false;
    return;
  }
  el.grid.querySelectorAll(".loading-tip").forEach((n) => n.remove());
  state.fragmentTotal = data.total || 0;
  state.fragmentRaw = data.raw_total || 1062;
  state.fragmentPage = data.page || state.fragmentPage;
  if (reset || !el.grid.querySelector(".frag-field")) {
    el.grid.innerHTML = "";
    resetGridModes();
    el.grid.classList.add("frag-mode");
    el.listHead.classList.remove("quote-head", "imagery-head", "eye-head");
    el.listHead.classList.add("lib-head", "frag-head");
    const intro = make("div", "frag-intro");
    intro.appendChild(make("span", "frag-kicker", "诗库 · 断简"));
    intro.appendChild(
      make(
        "p",
        "frag-note",
        `库中 ${state.fragmentRaw.toLocaleString()} 条残句，剔去存目、空行与无正文，余 ${state.fragmentTotal} 句。每纸只存一句，不补全篇。`
      )
    );
    intro.appendChild(makeIntroArt("frag", "/scenes/frag-scroll-color.webp", "残"));
    el.grid.appendChild(intro);
    el.grid.appendChild(make("div", "frag-field"));
  }
  const field = el.grid.querySelector(".frag-field");
  const start = (state.fragmentPage - 1) * state.fragmentSize;
  (data.items || []).forEach((it, i) => field.appendChild(renderFragItem(it, start + i + 1)));
  el.count.textContent = `${state.fragmentTotal.toLocaleString()} 简`;
  el.more.hidden = state.fragmentPage * state.fragmentSize >= state.fragmentTotal;
  el.more.textContent = "再翻一叠 ↓";
  el.empty.textContent = "这一叠翻到底了。";
  el.empty.hidden = state.fragmentTotal > 0;
  state.fragmentLoading = false;
}

function openFragmentSheet(it) {
  el.fragSheetLine.textContent = it.line;
  el.fragSheetSrc.textContent = fragSource(it);
  el.fragSheet.hidden = false;
  document.body.style.overflow = "hidden";
  requestAnimationFrame(() => el.fragSheet.classList.add("is-open"));
  el.fragSheetBack.focus({ preventScroll: true });
}

function closeFragmentSheet() {
  if (el.fragSheet.hidden) return;
  el.fragSheet.classList.remove("is-open");
  setTimeout(() => {
    if (!el.fragSheet.classList.contains("is-open")) el.fragSheet.hidden = true;
  }, 170);
  if (el.reader.hidden && el.sheet.hidden && el.authorPage.hidden &&
      (!el.pairPage || el.pairPage.hidden)) {
    document.body.style.overflow = "";
  }
}

el.fragSheet.addEventListener("click", (e) => {
  if (e.target.hasAttribute("data-frag-close")) closeFragmentSheet();
});
el.fragSheetBack.onclick = closeFragmentSheet;

// ── 字谱：按字收句，不按物收 ───────────────────────────────
const BIG_EYES = new Set(["独", "空", "寒", "断"]);

async function loadEyeIndex() {
  const previous = state.eyeChar;
  state.mode = "eyes";
  state.eyeChar = "";
  window.scrollTo(0, 0);
  syncPageChrome();
  chipEls();
  hideWallBtn();
  el.imageryBar.hidden = true;
  el.yesterday.hidden = true;
  el.empty.hidden = true;
  resetGridModes();
  el.grid.innerHTML = "";
  el.grid.classList.add("eye-index-mode");
  el.listHead.classList.remove("quote-head", "imagery-head", "frag-head");
  el.listHead.classList.add("lib-head", "eye-head");
  el.listTitle.textContent = "字谱";
  el.count.textContent = "正在翻字…";
  el.listQuote.textContent = "一字为师，半句成境。";
  el.more.hidden = true;
  el.grid.appendChild(make("div", "loading-tip", "正在翻字…"));

  const data = await loadEyeData();
  if (state.mode !== "eyes") return;
  const chars = data.chars || [];
  el.grid.querySelectorAll(".loading-tip").forEach((n) => n.remove());
  if (!chars.length) {
    el.count.textContent = "";
    el.empty.textContent = "字谱还没有落笔。";
    el.empty.hidden = false;
    return;
  }
  const totalLines = chars.reduce((n, x) => n + 1 + (x.lines || []).length, 0);
  el.count.textContent = `${chars.length} 字 · ${totalLines} 句`;

  const stage = make("section", "eye-stage");
  stage.setAttribute("aria-label", "字谱 · 一字一画");
  el.grid.appendChild(stage);
  const start = Math.max(0, chars.findIndex((x) => x.char === (previous || "空")));
  renderEyeStage(stage, chars, start);
}

function playEyeShift(stage) {
  if (!stage) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  clearTimeout(stage._eyeShiftTimer);
  stage.classList.remove("is-shifting");
  void stage.offsetWidth;
  stage.classList.add("is-shifting");
  stage._eyeShiftTimer = setTimeout(() => stage.classList.remove("is-shifting"), 520);
}

function renderEyeStage(stage, chars, index) {
  const total = chars.length;
  const idx = ((index % total) + total) % total;
  const item = chars[idx];
  if (!item) return;
  state.eyeChar = item.char;
  stage.innerHTML = "";
  stage.dataset.eye = item.char;
  stage.tabIndex = -1;

  const glyph = make("div", "eye-stage-glyph");
  const band = make("div", "eye-stage-band");
  const bandArt = document.createElement("img");
  bandArt.src = "/scenes/scene-mine-plum-bamboo-ink.webp";
  bandArt.alt = "";
  bandArt.width = 2400;
  bandArt.height = 480;
  bandArt.decoding = "async";
  band.appendChild(bandArt);
  band.appendChild(make("span", "eye-stage-band-seal", "画"));
  stage.appendChild(band);
  const far = make("div", "eye-stage-far");
  far.setAttribute("aria-hidden", "true");
  const farArt = document.createElement("img");
  farArt.src = "/scenes/scene-mountain-ink.webp";
  farArt.alt = "";
  farArt.width = 640;
  farArt.height = 257;
  farArt.decoding = "async";
  far.appendChild(farArt);
  stage.appendChild(far);
  glyph.appendChild(make("span", "eye-stage-kicker", "字谱 · 一字一画"));
  const halo = make("span", "eye-stage-halo");
  halo.setAttribute("aria-hidden", "true");
  glyph.appendChild(halo);
  const ghost = make("div", "eye-stage-ghost");
  const ghostArt = document.createElement("img");
  ghostArt.src = "/scenes/scene-plum-rouge-cut.webp";
  ghostArt.alt = "";
  ghostArt.width = 1536;
  ghostArt.height = 1536;
  ghostArt.decoding = "async";
  ghost.appendChild(ghostArt);
  glyph.appendChild(ghost);
  const charBtn = make("button", "eye-stage-char", item.char);
  charBtn.type = "button";
  charBtn.setAttribute("aria-label", `读「${item.char}」字`);
  charBtn.onclick = () => openEyeWork(item.char);
  glyph.appendChild(charBtn);
  const folio = make("span", "eye-stage-folio", `${String(idx + 1).padStart(2, "0")} / ${total}`);
  glyph.appendChild(folio);
  const seal = make("span", "eye-stage-seal", "眼");
  seal.setAttribute("aria-hidden", "true");
  glyph.appendChild(seal);
  stage.appendChild(glyph);

  const copy = make("div", "eye-stage-copy");
  const copyHead = make("div", "eye-stage-copy-head");
  copyHead.appendChild(make("span", "eye-stage-copy-kicker", "诗眼 · 一字"));
  copyHead.appendChild(make("span", "eye-stage-copy-folio", `字笺 ${String(idx + 1).padStart(2, "0")}`));
  copy.appendChild(copyHead);
  copy.appendChild(make("p", "eye-stage-gloss", item.gloss));
  copy.appendChild(make("p", "eye-stage-note", item.note));
  const quote = make("figure", "eye-stage-quote");
  quote.appendChild(make("span", "eye-stage-mark", "主句"));
  quote.appendChild(make("blockquote", "eye-stage-line", item.main.line));
  quote.appendChild(make("figcaption", "eye-stage-src", eyeSource(item.main)));
  copy.appendChild(quote);
  const acts = make("div", "eye-stage-acts");
  const open = make("button", "eye-stage-open", "读这一字 →");
  open.type = "button";
  open.onclick = () => openEyeWork(item.char);
  acts.appendChild(open);
  acts.appendChild(make("span", "eye-stage-count", `同字 ${1 + (item.lines || []).length} 句`));
  const extras = (item.lines || []).slice(0, 3);
  if (extras.length) {
    const extraBox = make("div", "eye-stage-extras");
    const extraHead = make("div", "eye-stage-extras-head");
    extraHead.appendChild(make("span", "eye-stage-extras-kicker", "同字 · 另三句"));
    extraHead.appendChild(make("span", "eye-stage-extras-note", "点到句上"));
    extraBox.appendChild(extraHead);
    extras.forEach((ln, i) => {
      const row = make("button", "eye-stage-extra");
      row.type = "button";
      row.title = `${ln.line} · ${eyeSource(ln)}`;
      row.appendChild(make("span", "eye-stage-extra-no", ["一", "二", "三"][i] || String(i + 1)));
      row.appendChild(make("span", "eye-stage-extra-line", ln.line));
      row.appendChild(make("span", "eye-stage-extra-arrow", "↗"));
      row.onclick = () => openPoem(ln.id, true);
      extraBox.appendChild(row);
    });
    copy.appendChild(extraBox);
  }
  copy.appendChild(acts);
  stage.appendChild(copy);

  const nav = make("nav", "eye-stage-nav");
  nav.setAttribute("aria-label", "字目");
  const prev = make("button", "eye-stage-prev", "← 上一字");
  prev.type = "button";
  prev.onclick = () => renderEyeStage(stage, chars, idx - 1);
  const dots = make("div", "eye-stage-dots");
  dots.setAttribute("role", "tablist");
  chars.forEach((x, i) => {
    const dot = make("button", "eye-dot" + (i === idx ? " on" : ""));
    dot.type = "button";
    dot.setAttribute("role", "tab");
    dot.setAttribute("aria-selected", i === idx ? "true" : "false");
    dot.setAttribute("aria-label", `第 ${i + 1} 字：${x.char}`);
    dot.title = `${String(i + 1).padStart(2, "0")} ${x.char}`;
    dot.onclick = () => renderEyeStage(stage, chars, i);
    dots.appendChild(dot);
  });
  const next = make("button", "eye-stage-next", "下一字 →");
  next.type = "button";
  next.onclick = () => renderEyeStage(stage, chars, idx + 1);
  nav.appendChild(prev);
  nav.appendChild(dots);
  nav.appendChild(next);
  stage.appendChild(nav);
  stage.appendChild(make("p", "eye-stage-hint", "左右翻字，或点字目。"));
  stage.onkeydown = (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    renderEyeStage(stage, chars, idx + (event.key === "ArrowLeft" ? -1 : 1));
    const active = stage.querySelector(".eye-dot.on");
    if (active) active.focus();
  };
  stage.focus({ preventScroll: true });
  playEyeShift(stage);
}

function eyeSource(it) {
  return [it.author, it.dynasty, it.title && it.title !== "残句" ? it.title : ""]
    .filter(Boolean)
    .join(" · ");
}

async function openEyeWork(char, fromRoute) {
  const data = await loadEyeData();
  const chars = data.chars || [];
  const idx = chars.findIndex((x) => x.char === char);
  if (idx < 0) {
    await loadEyeIndex();
    return;
  }
  state.mode = "eyework";
  state.eyeChar = char;
  window.scrollTo(0, 0);
  if (!fromRoute) {
    const target = "#eye=" + encodeURIComponent(char);
    if (location.hash !== target) setRouteHash(target);
  }
  renderEyeWork(chars[idx], idx, chars.length);
}

function renderEyeWork(item, idx, total) {
  syncPageChrome();
  chipEls();
  hideWallBtn();
  el.imageryBar.hidden = true;
  el.yesterday.hidden = true;
  el.empty.hidden = true;
  el.more.hidden = true;
  resetGridModes();
  el.grid.innerHTML = "";
  el.grid.classList.add("eye-work-mode");
  el.listHead.classList.remove("quote-head", "imagery-head", "frag-head");
  el.listHead.classList.add("lib-head", "eye-head");
  el.listTitle.textContent = "字谱";
  el.count.textContent = "";
  el.listQuote.textContent = "一字为师，半句成境。";

  const sheet = make("section", "eye-sheet");
  const side = make("div", "eye-glyph-side");
  side.appendChild(make("span", "eye-glyph-kicker", "诗眼 · 一字"));
  const halo = make("span", "eye-glyph-halo");
  halo.setAttribute("aria-hidden", "true");
  side.appendChild(halo);
  const glyph = make("span", "eye-sheet-glyph", item.char);
  glyph.setAttribute("aria-hidden", "true");
  side.appendChild(glyph);
  const scene = make("div", "eye-sheet-scene");
  scene.setAttribute("aria-hidden", "true");
  const moon = document.createElement("img");
  moon.className = "eye-sheet-moon";
  moon.src = "/scenes/scene-moon-full.webp";
  moon.alt = "";
  moon.width = 458;
  moon.height = 242;
  moon.decoding = "async";
  const mountain = document.createElement("img");
  mountain.className = "eye-sheet-mountain";
  mountain.src = "/scenes/scene-mountain-ink.webp";
  mountain.alt = "";
  mountain.width = 640;
  mountain.height = 257;
  mountain.decoding = "async";
  scene.appendChild(moon);
  scene.appendChild(mountain);
  side.appendChild(scene);
  const sideFoot = make("div", "eye-glyph-foot");
  sideFoot.appendChild(make("span", "", `${String(idx + 1).padStart(2, "0")} / ${total}`));
  sideFoot.appendChild(make("span", "", "字谱"));
  side.appendChild(sideFoot);
  const seal = make("span", "eye-sheet-seal", "眼");
  seal.setAttribute("aria-hidden", "true");
  side.appendChild(seal);
  sheet.appendChild(side);

  const body = make("div", "eye-sheet-body");
  body.appendChild(make("span", "eye-sheet-kicker", `字谱 · ${item.char}`));
  const h = make("h2", "eye-sheet-title", item.char);
  body.appendChild(h);
  body.appendChild(make("p", "eye-gloss", item.gloss));
  body.appendChild(make("p", "eye-note", item.note));
  const linesBox = make("div", "eye-lines");
  const all = [item.main].concat(item.lines || []);
  all.forEach((ln, i) => {
    if (!ln) return;
    const b = make("button", "eye-line" + (i === 0 ? " main" : ""));
    b.type = "button";
    if (i === 0) b.appendChild(make("span", "eye-line-mark", "主句"));
    b.appendChild(make("span", "eye-line-text", ln.line));
    b.appendChild(make("span", "eye-line-src", eyeSource(ln)));
    b.onclick = () => openPoem(ln.id, true);
    linesBox.appendChild(b);
  });
  body.appendChild(linesBox);
  const back = make("button", "eye-back", "← 回字谱");
  back.type = "button";
  back.onclick = () => openLibraryChip("字谱");
  body.appendChild(back);
  sheet.appendChild(body);
  el.grid.appendChild(sheet);
  requestAnimationFrame(() => sheet.classList.add("is-in"));
}

// ── 首页：一张书桌，不是无限列表 ─────────────────────────
function homeDayIndex() {
  return Math.floor(Date.now() / 86400000);
}
const CN_SMALL = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];
function cnSmall(n) {
  return Number.isInteger(n) && n >= 0 && n <= 10 ? CN_SMALL[n] : String(n);
}
function homeTimeAgo(ts) {
  const diff = Math.max(0, Date.now() - Number(ts || 0));
  const day = Math.floor(diff / 86400000);
  if (day <= 0) return "今天读到";
  if (day === 1) return "昨天读到";
  if (day < 30) return `${day} 天前读到`;
  return "上次读到";
}

const SEASON_INFO = {
  spring: { key: "spring", short: "新柳", motto: "宜读春山诗", seal: "春" },
  summer: { key: "summer", short: "荷风", motto: "宜读荷风诗", seal: "夏" },
  autumn: { key: "autumn", short: "霜林", motto: "宜读秋山诗", seal: "秋" },
  winter: { key: "winter", short: "山雪", motto: "宜读山雪诗", seal: "雪" },
};

function seasonNow(d = new Date()) {
  const m = d.getMonth() + 1;
  if (m >= 3 && m <= 5) return SEASON_INFO.spring;
  if (m >= 6 && m <= 8) return SEASON_INFO.summer;
  if (m >= 9 && m <= 11) return SEASON_INFO.autumn;
  return SEASON_INFO.winter;
}

function seasonForPoem(daily) {
  const text = `${(daily && daily.title) || ""}${(daily && daily.content) || ""}${
    (daily && daily.excerpt) || ""
  }`;
  if (/雪|寒|梅|冰|炉/.test(text)) return SEASON_INFO.winter;
  if (/荷|莲|蝉|暑|夏/.test(text)) return SEASON_INFO.summer;
  if (/枫|雁|菊|霜|秋/.test(text)) return SEASON_INFO.autumn;
  if (/春|柳|桃|杏|燕|莺/.test(text)) return SEASON_INFO.spring;
  return seasonNow();
}

const SEASON_SCENES = {
  spring: "/scenes/theme-season-spring.webp",
  summer: "/scenes/theme-season-summer.webp",
  autumn: "/scenes/theme-season-autumn.webp",
  winter: "/scenes/home-hanjiang-key.png",
};

const POEM_PLACES = [
  "芙蓉山", "庐山", "黄山", "泰山", "华山", "峨眉山", "敬亭山", "天门山",
  "北固山", "终南山", "黄鹤楼", "鹳雀楼", "岳阳楼", "芙蓉楼", "滕王阁",
  "枫桥", "西湖", "洞庭湖", "太湖", "长江", "黄河", "渭城", "阳关",
  "玉门关", "凉州", "长安", "洛阳", "扬州", "苏州", "杭州", "金陵",
  "姑苏", "剑门", "三峡", "白帝城", "赤壁",
];

function placeFromTitle(title) {
  const t = String(title || "");
  return POEM_PLACES.find((p) => t.includes(p)) || "";
}

function buildHomeTrail(daily, person) {
  const trail = make(
    "div",
    "hd-trail" +
      (PREVIEW_TRAIL_HEAVY ? " trail-heavy" : "") +
      (PREVIEW_KAI ? " trail-kai" : "")
  );
  const line = make("p", "hd-trail-line");
  const add = (txt) => line.appendChild(document.createTextNode(txt));
  const link = (label, onclick) => {
    const b = make("button", "hd-trail-link", label);
    b.type = "button";
    b.onclick = onclick;
    return b;
  };

  if (daily && daily.id) {
    const place = placeFromTitle(daily.title);
    if (place) {
      add("这一页写于");
      line.appendChild(link(place, () => openLandscapeMap(place)));
      add("。");
    } else {
      add("这一页，写在山与水之间。");
    }
    line.appendChild(
      link(person || "佚名", () =>
        person ? openAuthor(person) : openLibraryChip("精选")
      )
    );
    add("。若还想走，");
    const nextLabel = state.dailyPast ? "回今天" : state.wander ? "回今日" : "再翻一页";
    line.appendChild(
      link(nextLabel, async () => {
        if (state.dailyPast) {
          await loadDaily();
          return;
        }
        if (state.wander) {
          await loadWander();
          return;
        }
        const p = await fetch("/api/random").then((r) => r.json());
        if (p && p.id) paintDaily(p);
      })
    );
    add("。");
  } else {
    add("今日尚未展卷。");
    line.appendChild(link("去书目间挑一页", () => openLibraryChip("精选")));
    add("。");
  }

  trail.appendChild(line);
  trail.appendChild(make("span", "hd-trail-seal", "行"));
  return trail;
}

async function loadHome() {
  const seq = ++state.homeSeq;
  state.mode = "home";
  state.q = "";
  state.genre = "精选";
  state.page = 1;
  if (el.q) el.q.value = "";
  if (el.clear) el.clear.classList.remove("on");
  if (el.suggest) closeSuggest();
  hideWallBtn();
  el.imageryBar.hidden = true;
  resetGridModes();
  el.grid.classList.add("home-desk-mode");
  el.grid.innerHTML = "";
  el.listTitle.textContent = "";
  el.count.textContent = "";
  el.more.hidden = true;
  el.empty.hidden = true;
  if (el.yesterday) el.yesterday.hidden = true;
  paintYesterday();
  chipEls();
  el.grid.appendChild(make("div", "loading-tip", "正在铺开今天的书桌…"));

  let daily = state.daily;
  const stats = state.stats
    ? state.stats
    : await fetch("/api/stats").then((r) => r.json()).catch(() => null);
  if (!daily) {
    daily = await fetch("/api/daily").then((r) => r.json()).catch(() => null);
  }
  if (seq !== state.homeSeq) return;
  if (stats && !state.stats) state.stats = stats;

  const person = daily && daily.author ? daily.author : "";
  const season = seasonForPoem(daily);

  el.grid.innerHTML = "";
  const wrap = make("div", "home-desk season-" + season.key);

  const head = make("div", "hd-head");
  head.appendChild(make("span", "hd-kicker", "诗屿 · 卷首"));
  head.appendChild(make("h2", "hd-title", "今日，且读一页"));
  head.appendChild(
    make("p", "hd-sub", "卷未合，茶未凉。今日这一页，且慢慢读。")
  );
  const acts = make("div", "hd-acts");
  const bArchive = make("button", "ghost", "往期");
  bArchive.type = "button";
  bArchive.onclick = () => openDailyArchive();
  const bWander = make("button", "ghost", state.wander ? "回今日" : "漫游");
  bWander.type = "button";
  bWander.onclick = () => {
    if (state.wander) backToDaily();
    else loadWander();
  };
  const bDaily = make("button", "ghost", state.dailyPast ? "回今天" : "换一页");
  bDaily.type = "button";
  bDaily.onclick = async () => {
    if (state.dailyPast) {
      await loadDaily();
      return;
    }
    if (state.wander) {
      await loadWander();
      return;
    }
    const p = await fetch("/api/random").then((r) => r.json());
    if (p && p.id) paintDaily(p);
  };
  acts.appendChild(bArchive);
  acts.appendChild(bWander);
  acts.appendChild(bDaily);
  head.appendChild(acts);
  head.appendChild(make("span", "hd-folio", "卷之一"));
  wrap.appendChild(head);

  const stage = make("div", "hd-stage");
  stage.dataset.poemId = daily && daily.id ? String(daily.id) : "";
  const scene = daily && READER_SCENES[String(daily.id)];
  const artSrc =
    scene && scene.src
      ? scene.src
      : daily && daily.id
        ? SEASON_SCENES[season.key] || "/scenes/home-hanjiang-key.png"
        : "";
  const art = make("figure", "hd-art");
  const frame = make("div", "hd-art-frame" + (artSrc ? "" : " hd-art-empty"));
  if (artSrc) {
    const img = document.createElement("img");
    img.src = artSrc;
    img.alt = "";
    img.loading = "eager";
    img.decoding = "async";
    frame.appendChild(img);
    if (scene && scene.src) {
      frame.appendChild(make("span", "hd-art-index", "诗"));
    } else {
      frame.appendChild(make("span", "hd-art-index", season.seal));
      const colophon = make("div", "hd-colophon");
      colophon.appendChild(
        make("span", "hd-colophon-line", `今日 · ${season.short}`)
      );
      colophon.appendChild(make("span", "hd-colophon-sub", season.motto));
      frame.appendChild(colophon);
    }
  } else {
    frame.appendChild(make("span", "hd-art-zi", "诗"));
  }
  art.appendChild(frame);
  art.appendChild(
    make(
      "figcaption",
      "hd-art-cap",
      daily && daily.id
        ? `${daily.author || "佚名"}《${daily.title || "无题"}》`
        : "诗屿 · 卷首"
    )
  );
  stage.appendChild(art);

  const copy = make("div", "hd-copy");
  if (daily && daily.id) {
    copy.appendChild(make("span", "hd-card-k", "今日 · 且从这一首起"));
    copy.appendChild(make("div", "hd-card-title", daily.title || "无题"));
    copy.appendChild(
      make(
        "div",
        "hd-card-by",
        `${daily.author || "佚名"}${daily.dynasty ? " · " + daily.dynasty : ""}`
      )
    );
    const full = lines(daily.content || "").slice(0, 4).join("　");
    copy.appendChild(make("p", "hd-card-ex", full || daily.excerpt || "且读一页。"));
    const now = new Date();
    const dateLabel = daily.date
      ? `${Number(daily.date.slice(5, 7))}月${Number(daily.date.slice(8, 10))}日`
      : `${now.getMonth() + 1}月${now.getDate()}日`;
    const meta = make("div", "hd-copy-meta");
    meta.appendChild(make("span", "hd-copy-date", dateLabel));
    meta.appendChild(make("span", "hd-copy-folio", "卷之一"));
    copy.appendChild(meta);
    const note = make("div", "hd-read-note");
    note.appendChild(make("span", "hd-read-k", "读笺"));
    note.appendChild(
      make("p", "hd-read-p", "诗不必读完。读到会心处，便可搁下；明日再来，仍是这一页。")
    );
    copy.appendChild(note);
    copy.appendChild(make("span", "hd-card-foot", "展卷，读这一首 →"));
    stage.tabIndex = 0;
    stage.onclick = () => openPoem(daily.id, true);
    stage.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") stage.click();
    };
  } else {
    copy.appendChild(make("span", "hd-card-k", "今日 · 且从这一首起"));
    copy.appendChild(make("div", "hd-card-title", "尚未展卷"));
    copy.appendChild(make("p", "hd-card-ex", "且从今日一首起，或去书目间挑一页。"));
    copy.appendChild(make("span", "hd-card-foot", "去读今日一首 →"));
    stage.tabIndex = 0;
    stage.onclick = () => openLibraryChip("精选");
    stage.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") stage.click();
    };
  }
  stage.appendChild(copy);
  wrap.appendChild(stage);

  if (PREVIEW_34) {
    wrap.appendChild(buildHomeTrail(daily, person));
  } else {
    const notes = make("div", "hd-notes");

  const mapCard = make("article", "hd-card hd-note hd-map-card");
  mapCard.tabIndex = 0;
  mapCard.appendChild(make("span", "hd-card-k", "山河"));
  mapCard.appendChild(make("div", "hd-card-title", "诗的地图"));
  mapCard.appendChild(make("div", "hd-card-by", "十九处地名，四万次落笔"));
  mapCard.appendChild(make("p", "hd-card-ex", "从塞外、长安到江南，看诗人反复写到的地方。"));
  mapCard.appendChild(make("span", "hd-card-foot", "入图 →"));
  mapCard.onclick = () => openLandscapeMap();
  mapCard.onkeydown = (e) => {
    if (e.key === "Enter" || e.key === " ") mapCard.click();
  };

  const personCard = make("article", "hd-card hd-note hd-person");
  personCard.tabIndex = 0;
  personCard.appendChild(make("span", "hd-card-k", "故人"));
  if (person) {
    personCard.appendChild(make("div", "hd-card-title", person));
    personCard.appendChild(
      make("div", "hd-card-by", daily && daily.dynasty ? daily.dynasty : "诗人")
    );
    personCard.appendChild(make("p", "hd-card-ex", "读其诗，识其人。"));
    personCard.appendChild(make("span", "hd-card-foot", "读其一生 →"));
    personCard.onclick = () => openAuthor(person);
    personCard.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") personCard.click();
    };
  } else {
    personCard.appendChild(make("div", "hd-card-title", "诗库"));
    personCard.appendChild(make("p", "hd-card-ex", "从朝代、体裁或意象里，寻一位故人。"));
    personCard.appendChild(make("span", "hd-card-foot", "入书目 →"));
    personCard.onclick = () => openLibraryChip("精选");
  }
  notes.appendChild(mapCard);
  notes.appendChild(personCard);
  wrap.appendChild(notes);
  }

  const lib = make("div", "hd-library");
  const libCopy = make("div", "hd-library-copy");
  libCopy.appendChild(make("span", "hd-library-k", "卷末 · 再翻几页"));
  const total = state.stats && state.stats.total;
  libCopy.appendChild(
    make(
      "span",
      "hd-library-n",
      total ? "三十四万首，容我慢慢翻" : "一页一页，容我慢慢翻"
    )
  );
  lib.appendChild(libCopy);

  const links = make("div", "hd-library-links");
  ["唐诗", "宋词", "名句", "意象", "主题"].forEach((name) => {
    const b = make("button", "hd-lib-link", name);
    b.type = "button";
    b.onclick = () => openLibraryChip(name);
    links.appendChild(b);
  });
  const all = make("button", "hd-library-go", "入书目 →");
  all.type = "button";
  all.onclick = () => openLibraryChip("精选");
  links.appendChild(all);
  lib.appendChild(links);
  wrap.appendChild(lib);

  el.grid.appendChild(wrap);
}

async function loadQuotes() {
  setRouteHash("#quotes");
  hideWallBtn();
  el.imageryBar.hidden = true;
  el.grid.innerHTML = "";
  resetGridModes();
  el.grid.classList.add("quotes-mode");
  if (el.listHead) el.listHead.classList.add("quote-head");
  if (el.yesterday) el.yesterday.hidden = true;
  el.more.hidden = true;
  el.empty.hidden = true;
  el.listTitle.textContent = "千古名句";
  const [data, favs] = await Promise.all([
    fetch("/api/quotes").then((r) => r.json()),
    fetch("/api/favs").then((r) => r.json()).catch(() => ({ items: [] })),
  ]);
  const favSet = new Set(((favs && favs.items) || []).map((f) => f.line));
  el.count.textContent = `共 ${data.quotes.length} 句`;
  const list = data.quotes.slice();
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  list.forEach((q, i) => {
    const c = make("article", "quote-card");
    c.dataset.pid = q.id || "";
    c.dataset.tone = String(i % 4);
    c.dataset.no = String(i + 1).padStart(2, "0");
    c.tabIndex = 0;
    c.setAttribute("role", "button");
    c.setAttribute("aria-label", `${q.line}${q.author ? "， " + q.author : ""}`);
    c.appendChild(make("span", "quote-no", c.dataset.no));
    c.appendChild(make("span", "quote-seal", "句"));
    const body = make("div", "quote-body");
    body.appendChild(make("div", "quote-text", q.line));
    const foot = make("div", "quote-foot");
    const by = q.title ? `${q.author} · ${q.title}` : q.author;
    foot.appendChild(make("div", "quote-by", by + (q.unresolved ? " · 原诗暂缺" : "")));
    foot.appendChild(quoteActs(q, favSet));
    body.appendChild(foot);
    c.appendChild(body);
    c.onclick = async () => {
      if (q.unresolved) {
        el.count.textContent = "这句在库内暂未找到原诗，已保留原文，不再跳到同题错诗。";
        return;
      }
      if (q.id) {
        openPoem(q.id);
        return;
      }
      const qs = new URLSearchParams({ author: q.author || "", title: q.title || "", line: q.line });
      const r = await fetch("/api/quote?" + qs.toString()).then((x) => x.json());
      if (r.id) openPoem(r.id);
      else el.count.textContent = "这句暂未在库中定位到，试试搜索「" + q.line.slice(0, 4) + "」";
    };
    c.onkeydown = (e) => {
      if (e.target !== c) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        c.click();
      }
    };
    el.grid.appendChild(c);
  });
}

// 句签：十帖，每帖十句。不是名句墙，是一页可以按心事翻的纸签。
function loadMoodData() {
  if (MOODS_DATA) return Promise.resolve(MOODS_DATA);
  if (!MOODS_PROMISE) {
    MOODS_PROMISE = fetch("/api/moods", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { categories: [] }))
      .then((data) => {
        MOODS_DATA = data && Array.isArray(data.categories) ? data : { categories: [] };
        return MOODS_DATA;
      })
      .catch(() => {
        MOODS_DATA = { categories: [] };
        return MOODS_DATA;
      });
  }
  return MOODS_PROMISE;
}

function moodEsc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[ch]));
}

function moodDynSummary(cat) {
  const seen = new Map();
  (cat.lines || []).forEach((l) => {
    const d = l.dynasty || "佚";
    seen.set(d, (seen.get(d) || 0) + 1);
  });
  return [...seen.entries()].map(([d, n]) => `${d} ${n}`).join(" · ");
}

function moodByline(l, motif) {
  const bits = [];
  if (l.dynasty) bits.push(`<span class="mood-dyn">${moodEsc(l.dynasty)}</span>`);
  bits.push(`${moodEsc(l.author || "佚名")}《${moodEsc(l.title || "无题")}》`);
  if (l.tag) bits.push(`<span class="mood-tag">${moodEsc(l.tag)}</span>`);
  if (l.unresolved) bits.push(`<span class="mood-unresolved">原诗暂缺</span>`);
  const art = motif ? `<img class="mood-by-art" src="${moodEsc(motif)}" alt="" loading="lazy" />` : "";
  return art + bits.join('<span class="mood-by-dot">·</span>');
}

function moodToast(text) {
  const sheet = document.querySelector(".mood-sheet");
  if (!sheet) return;
  let t = sheet.querySelector(".mood-toast");
  if (!t) {
    t = make("div", "mood-toast");
    sheet.appendChild(t);
  }
  t.textContent = text;
  t.classList.add("on");
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove("on"), 2400);
}

async function copyMoodLine(l, btn) {
  const text = `${l.line}\n——${l.dynasty ? l.dynasty + "·" : ""}${l.author}《${l.title}》`;
  try {
    await navigator.clipboard.writeText(text);
  } catch (e) {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
  }
  if (btn) {
    const old = btn.textContent;
    btn.textContent = "已抄";
    btn.classList.add("done");
    setTimeout(() => {
      btn.textContent = old;
      btn.classList.remove("done");
    }, 1400);
  }
}

function openMoodLine(l) {
  if (l.unresolved || !l.id) {
    moodToast(`原诗暂缺：句在《${l.title || "无题"}》，未改一字。`);
    return;
  }
  openPoem(l.id);
}

function selectMood(id) {
  if (!MOODS_DATA) return;
  const cat = (MOODS_DATA.categories || []).find((c) => c.id === id);
  if (!cat) return;
  state.moodId = id;
  const byId = new Map((MOODS_DATA.categories || []).map((c) => [c.id, c]));
  document.querySelectorAll(".mood-tab").forEach((b) => {
    const on = b.dataset.mood === id;
    b.classList.toggle("on", on);
    b.setAttribute("aria-current", on ? "page" : "false");
    const c = byId.get(b.dataset.mood);
    const img = b.querySelector(".mood-tab-art");
    if (c && img) {
      const next = c.tab || (c.motifs || [])[0] || "";
      if (next) img.src = next;
    }
  });
  renderMoodSheet(MOODS_DATA, id);
}

function renderMoodShell(data) {
  el.grid.innerHTML = "";
  const shell = make("div", "mood-shell");
  const rail = make("aside", "mood-rail");
  rail.setAttribute("aria-label", "句签分类");
  const tabs = (data.categories || []).map((c) => {
    const on = c.id === state.moodId;
    const motif = (c.motifs || [])[0] || "";
    const tabArt = c.tab || motif;
    return `<button class="mood-tab${on ? " on" : ""}" type="button" data-mood="${moodEsc(c.id)}" aria-current="${on ? "page" : "false"}">
      <span class="mood-tab-no">${String(c.order || 0).padStart(2, "0")}</span>
      <span class="mood-tab-name">${moodEsc(c.name)}</span>
      <span class="mood-tab-count">${(c.lines || []).length}</span>
      <em>${moodEsc(c.sample || "")}</em>
      ${tabArt ? `<span class="mood-tab-art-wrap"><img class="mood-tab-art" src="${moodEsc(tabArt)}" alt="" /></span>` : ""}
    </button>`;
  }).join("");
  rail.innerHTML = `<div class="mood-rail-kicker">心事十帖</div>
    <p class="mood-rail-note">按心事分帖，一句一签</p>
    <div class="mood-tabs">${tabs}</div>
    <div class="mood-rail-foot"><span>共 100 句</span><span class="mood-rail-seal">句</span></div>`;
  const sheet = make("section", "mood-sheet");
  sheet.id = "moodSheet";
  shell.appendChild(rail);
  shell.appendChild(sheet);
  el.grid.appendChild(shell);
  rail.querySelectorAll(".mood-tab").forEach((b) => {
    b.onclick = () => selectMood(b.dataset.mood);
  });
  renderMoodSheet(data, state.moodId);
}

function renderMoodSheet(data, id) {
  const sheet = document.querySelector(".mood-sheet");
  if (!sheet) return;
  const cat = (data.categories || []).find((c) => c.id === id) || data.categories[0];
  if (!cat) return;
  sheet.dataset.layout = cat.layout || "band";
  sheet.dataset.mood = cat.id;
  document.body.dataset.mood = cat.id;
  const lines = (cat.lines || []).map((l, i) => {
    const lead = i === 0;
    const last = i === 9;
    const motifs = cat.motifs || [];
    const motif = motifs.length ? motifs[i % motifs.length] : "";
    return `<article class="mood-line${lead ? " is-lead" : ""}${last ? " is-last" : ""}" data-idx="${i}" tabindex="0" role="button" aria-label="${moodEsc(l.line + "，" + (l.author || "") + "《" + (l.title || "") + "》")}">
      <span class="mood-line-no">${String(i + 1).padStart(2, "0")}</span>
      <p class="mood-line-text">${moodEsc(l.line)}</p>
      <p class="mood-line-by">${moodByline(l, motif)}</p>
      ${motif && !lead && !last ? `<img class="mood-line-art" src="${moodEsc(motif)}" alt="" loading="lazy" />` : ""}
      <button class="mood-copy" type="button" title="抄下这句">抄</button>
      ${lead ? `<span class="mood-lead-seal" aria-hidden="true">${moodEsc(cat.seal)}</span>` : ""}
    </article>`;
  }).join("");
  const captionMotif = (cat.motifs || [])[0] || "";
  sheet.innerHTML = `${cat.paper ? `<span class="mood-paper-edge" aria-hidden="true">${moodEsc(cat.paper)}</span>` : ""}<header class="mood-head">
      <div class="mood-head-copy">
        <h3 class="mood-name">${moodEsc(cat.name)}<span class="mood-name-mark">${moodEsc(cat.seal)}</span></h3>
        <p class="mood-intro">${moodEsc(cat.intro)}</p>
        <div class="mood-meta"><span>${(cat.lines || []).length} 句</span><span class="mood-meta-dot"></span><span>${moodDynSummary(cat)}</span></div>
      </div>
      <figure class="mood-art">
        <div class="mood-art-frame"><img src="${moodEsc(cat.image)}" alt="" loading="lazy" decoding="async" /></div>
        <figcaption>${captionMotif ? `<span class="mood-caption-art"><img src="${moodEsc(captionMotif)}" alt="" loading="lazy" /></span>` : ""}<span>画心 · ${moodEsc(cat.imageCaption || cat.name)}</span><span class="mood-seal">${moodEsc(cat.seal)}</span></figcaption>
      </figure>
      <span class="mood-glyph" aria-hidden="true">${moodEsc(cat.seal)}</span>
    </header>
    <div class="mood-lines">${lines}</div>
    <footer class="mood-sheet-foot">${cat.paper ? `<span class="mood-foot-paper">纸 · ${moodEsc(cat.paper)}</span>` : ""}<span class="mood-foot-rule"></span><span>句从诗里来，未改一字</span><span class="mood-foot-seal">${moodEsc(cat.seal)}</span></footer>`;
  sheet.querySelectorAll(".mood-line").forEach((card) => {
    const l = cat.lines[Number(card.dataset.idx)];
    card.onclick = (e) => {
      if (e.target.closest(".mood-copy")) return;
      openMoodLine(l);
    };
    card.onkeydown = (e) => {
      if (e.target !== card) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openMoodLine(l);
      }
    };
    const btn = card.querySelector(".mood-copy");
    if (btn) {
      btn.onclick = (e) => {
        e.stopPropagation();
        copyMoodLine(l, btn);
      };
    }
  });
}

async function loadMoods() {
  setRouteHash("#moods");
  hideWallBtn();
  el.imageryBar.hidden = true;
  el.grid.innerHTML = "";
  resetGridModes();
  el.grid.classList.add("moods-mode");
  if (el.listHead) el.listHead.classList.add("mood-head");
  if (el.yesterday) el.yesterday.hidden = true;
  el.more.hidden = true;
  el.empty.hidden = true;
  el.listTitle.textContent = "句签";
  el.count.textContent = "十帖 · 一百句";
  if (el.listQuote) el.listQuote.textContent = "按心事分帖，一句一签。";
  const data = await loadMoodData();
  if (!data.categories || !data.categories.length) {
    el.empty.hidden = false;
    el.empty.textContent = "句签还没有装订好。";
    return;
  }
  if (!state.moodId || !data.categories.some((c) => c.id === state.moodId)) {
    state.moodId = data.categories[0].id;
  }
  renderMoodShell(data);
}

// 名句的“半幅”：只借原诗已经定稿的诗境画；没有就留纸纹，不再按字面借小图标。
function quotePaintingFor(q) {
  if (!q || q.id == null) return null;
  const direct = READER_SCENES[String(q.id)];
  if (!direct || !direct.src) return null;
  return { ...direct, title: "诗境画心" };
}

// 给二级页借一张已定稿的诗境画：只认 pinned id，不再猜字面。
function firstSceneForItems(items) {
  for (const p of items || []) {
    if (!p || p.id == null) continue;
    const s = READER_SCENES[String(p.id)];
    if (s && s.src) return s;
  }
  return null;
}

// 名句卡右上角的两个小按钮：做成卡片 / 喜欢
function quoteActs(q, favSet) {
  const acts = make("div", "quote-acts");
  acts.appendChild(cardBtn({ title: q.title, author: q.author }, q.line));

  let pid = q.id || 0;
  const on = favSet.has(q.line);
  const fb = make("button", "fav-btn" + (on ? " on" : ""), on ? "♥" : "♡");
  fb.type = "button";
  fb.dataset.line = q.line;
  fb.title = on ? "取消喜欢" : "喜欢这句";
  fb.onclick = async (ev) => {
    ev.stopPropagation();
    if (fb.dataset.busy) return;
    fb.dataset.busy = "1";
    try {
      if (!pid) {
        if (q.unresolved) {
          el.count.textContent = "这句在库内暂未找到原诗，暂时不能收藏到具体诗页。";
          return;
        }
        const qs = new URLSearchParams({ author: q.author || "", title: q.title || "", line: q.line });
        const r = await fetch("/api/quote?" + qs.toString()).then((x) => x.json());
        pid = r.id || 0;
      }
      if (!pid) {
        el.count.textContent = "这句暂未在库中定位到，试试搜索「" + q.line.slice(0, 4) + "」";
        return;
      }
      const isOn = fb.classList.contains("on");
      const res = await fetch(isOn ? "/api/fav/remove" : "/api/fav", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ poem_id: pid, line: q.line }),
      });
      if (!res.ok) throw new Error("fail");
      fb.classList.toggle("on", !isOn);
      fb.textContent = isOn ? "♡" : "♥";
      fb.title = isOn ? "喜欢这句" : "取消喜欢";
      if (isOn) state.favLines.delete(q.line);
      else state.favLines.add(q.line);
      state.favTotal = Math.max(0, state.favTotal + (isOn ? -1 : 1));
      chipEls();
    } catch (e) {
      el.count.textContent = "这次没收藏成功，再点一下试试";
    } finally {
      delete fb.dataset.busy;
    }
  };
  acts.appendChild(fb);
  return acts;
}

// ── 意象索引 ───────────────────────────────────────────
const imageryState = { word: "", page: 1, size: 30, total: 0, words: null };

const IMG_ORDER = ["天象", "山水", "草木", "动物", "器物", "时令", "情思"];

// 七类意象各八枚：每类有自己的小景，不再所有分类共用同一排十二图
const IMG_SCENES = {
  天象: [
    ["风", "/scenes/scene-wind-card.webp"],
    ["云", "/scenes/scene-cloud-card.webp"],
    ["日", "/scenes/scene-sun-card.webp"],
    ["月", "/scenes/scene-moon-card.webp"],
    ["雨", "/scenes/scene-rain-card.webp"],
    ["雪", "/scenes/scene-snow-card.webp"],
    ["霜", "/scenes/scene-frost-card.webp"],
    ["星", "/scenes/scene-star-card.webp"],
  ],
  山水: [
    ["山", "/scenes/scene-mountain-card.webp"],
    ["水", "/scenes/scene-water-card.webp"],
    ["江", "/scenes/scene-river-card.webp"],
    ["石", "/scenes/scene-rock-card.webp"],
    ["海", "/scenes/scene-sea-card.webp"],
    ["溪", "/scenes/scene-stream-card.webp"],
    ["湖", "/scenes/scene-lake-card.webp"],
    ["舟", "/scenes/scene-boat-card.webp"],
  ],
  草木: [
    ["花", "/scenes/scene-flower-card.webp"],
    ["草", "/scenes/scene-grass-card.webp"],
    ["竹", "/scenes/scene-bamboo-card.webp"],
    ["松", "/scenes/scene-pine-card.webp"],
    ["梅", "/scenes/scene-plum-card.webp"],
    ["柳", "/scenes/scene-willow-card.webp"],
    ["桃", "/scenes/scene-peach-card.webp"],
    ["兰", "/scenes/scene-orchid-card.webp"],
  ],
  动物: [
    ["马", "/scenes/scene-horse-card.webp"],
    ["鱼", "/scenes/scene-fish-card.webp"],
    ["鹤", "/scenes/scene-crane-card.webp"],
    ["燕", "/scenes/scene-swallow-card.webp"],
    ["雁", "/scenes/scene-geese-card.webp"],
    ["猿", "/scenes/scene-ape-card.webp"],
    ["鸥", "/scenes/scene-gull-card.webp"],
    ["蝶", "/scenes/scene-butterfly-card.webp"],
  ],
  器物: [
    ["酒", "/scenes/scene-wine-card.webp"],
    ["书", "/scenes/scene-book-card.webp"],
    ["楼", "/scenes/scene-tower-card.webp"],
    ["窗", "/scenes/scene-window-card.webp"],
    ["灯", "/scenes/scene-lantern-card.webp"],
    ["鼓", "/scenes/scene-drum-card.webp"],
    ["钟", "/scenes/scene-bell-card.webp"],
    ["帘", "/scenes/scene-curtain-card.webp"],
  ],
  时令: [
    ["春", "/scenes/scene-spring-card.webp"],
    ["秋", "/scenes/scene-autumn-card.webp"],
    ["夜", "/scenes/scene-night-card.webp"],
    ["暮", "/scenes/scene-dusk-card.webp"],
    ["晓", "/scenes/scene-dawn-card.webp"],
    ["昏", "/scenes/scene-dim-card.webp"],
    ["晨", "/scenes/scene-morning-card.webp"],
    ["夏", "/scenes/scene-summer-card.webp"],
  ],
  情思: [
    ["归", "/scenes/scene-return-card.webp"],
    ["老", "/scenes/scene-old-card.webp"],
    ["梦", "/scenes/scene-dream-card.webp"],
    ["思", "/scenes/scene-longing-card.webp"],
    ["愁", "/scenes/scene-sorrow-card.webp"],
    ["醉", "/scenes/scene-drunk-card.webp"],
    ["别", "/scenes/scene-parting-card.webp"],
    ["孤", "/scenes/scene-lonely-card.webp"],
  ],
};

// v216 · 七类意象各有一枚低饱和色：石青、黛青、胭脂、赭石、藤黄、秋香、藕紫
const IMG_TONE = {
  天象: ["#5C7786", "158deg"],
  山水: ["#5F7480", "170deg"],
  草木: ["#9B5D4F", "-8deg"],
  动物: ["#8D6A43", "-2deg"],
  器物: ["#A17E45", "-2deg"],
  时令: ["#9E6C4D", "-2deg"],
  情思: ["#806672", "255deg"],
};

// 天象不穿着一色：日取赭、月取金、雪取青，风仍是风
const IMG_WORD_TONE = {
  风: ["#5C7786", "168deg"],
  云: ["#66757F", "205deg"],
  日: ["#A17443", "-14deg"],
  月: ["#9C8657", "-8deg"],
  雨: ["#5C7888", "196deg"],
  雪: ["#6A7F8A", "202deg"],
  霜: ["#6D7E82", "180deg"],
  星: ["#9C7B45", "-4deg"],
};

function toneForWord(word) {
  if (IMG_WORD_TONE[word]) return IMG_WORD_TONE[word];
  const cat = imageryToneFor(word);
  return IMG_TONE[cat] || IMG_TONE["情思"];
}

function imageryToneFor(word) {
  for (const cat of IMG_ORDER) {
    if ((IMG_SCENES[cat] || []).some(([k]) => k === word)) return cat;
  }
  return "情思";
}

function imagerySceneForWord(word) {
  for (const group of Object.values(IMG_SCENES)) {
    const hit = group.find(([k]) => k === word);
    if (hit) return hit[1];
  }
  return "";
}

function paintImageryFrontis(word) {
  const tone = toneForWord(word);
  const scene = imagerySceneForWord(word);
  if (el.imageryFrontis) {
    el.imageryFrontis.style.setProperty("--img-tone", tone[0]);
    el.imageryFrontis.style.setProperty("--img-hue", tone[1]);
  }
  if (el.imageryFrontisImg && scene) el.imageryFrontisImg.src = scene;
  if (el.imageryFrontisCap) el.imageryFrontisCap.textContent = word || "山水有清音";
  if (el.imageryFrontisSeal) el.imageryFrontisSeal.textContent = word ? "象" : "屿";
}

function fmtN(n) {
  n = Number(n) || 0;
  if (n >= 10000) return (n / 10000).toFixed(1).replace(/\.0$/, "") + "万";
  return n.toLocaleString();
}

function renderImageryBar(current) {
  el.imageryBar.innerHTML = "";
  const words = imageryState.words || [];
  if (!words.length) return;
  const byG = new Map();
  words.forEach((w) => {
    const g = w.g || "其他";
    if (!byG.has(g)) byG.set(g, []);
    byG.get(g).push(w);
  });
  const groups = [...byG.keys()].sort((a, b) => {
    const ia = IMG_ORDER.indexOf(a);
    const ib = IMG_ORDER.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });

  const cur = current || imageryState.word;
  let curG = groups[0];
  for (const g of groups) if (byG.get(g).some((x) => x.word === cur)) curG = g;
  if (imageryState.tab && byG.has(imageryState.tab)) curG = imageryState.tab;

  const tabs = make("div", "img-tabs");
  groups.forEach((g) => {
    const b = make("button", "img-tab" + (g === curG ? " on" : ""), g);
    b.type = "button";
    b.onclick = (e) => {
      e.stopPropagation();
      imageryState.tab = g;
      const first = (IMG_SCENES[g] || [])[0] || [];
      if (first[0] && first[0] !== cur) {
        loadImagery(first[0]);
        return;
      }
      renderImageryBar(cur);
    };
    tabs.appendChild(b);
  });
  el.imageryBar.appendChild(tabs);

  const scenes = IMG_SCENES[curG] || [];
  if (scenes.length) {
    const sceneRow = make("div", "img-scene-row");
    const sceneHead = make("div", "img-scene-k");
    sceneHead.appendChild(make("span", "", `${curG} · ${scenes.length === 8 ? "八枚意象" : scenes.length + " 枚意象"}`));
    sceneHead.appendChild(make("span", "img-scene-hint", "点一枚 · 翻一类诗"));
    sceneRow.appendChild(sceneHead);
    const sceneCounts = new Map((imageryState.words || []).map((w) => [w.word, w.n]));
    scenes.forEach(([word, src]) => {
      const b = make("button", "img-scene" + (word === cur ? " on" : ""));
      b.type = "button";
      b.title = word;
      const tone = toneForWord(word);
      b.style.setProperty("--img-tone", tone[0]);
      b.style.setProperty("--img-hue", tone[1]);
      const img = document.createElement("img");
      img.src = src + "?v=2";
      img.alt = word;
      img.loading = "lazy";
      b.appendChild(img);
      const txt = make("span", "img-scene-txt");
      txt.appendChild(make("b", "", word));
      if (sceneCounts.get(word) != null) {
        txt.appendChild(make("small", "", fmtN(sceneCounts.get(word)) + "句"));
      }
      b.appendChild(txt);
      b.onclick = () => loadImagery(word);
      sceneRow.appendChild(b);
    });
    el.imageryBar.appendChild(sceneRow);
  }

  const box = make("div", "img-words");
  (byG.get(curG) || []).forEach((w) => {
    const b = make("button", "imagery-chip" + (w.word === cur ? " on" : ""), w.word);
    b.type = "button";
    b.appendChild(make("span", "n", fmtN(w.n)));
    b.onclick = () => loadImagery(w.word);
    box.appendChild(b);
  });
  el.imageryBar.appendChild(box);
}

// 意象句里把关键词挑出来，给一层朱，扫一眼就知道该看哪儿
function kwLine(text, w) {
  const box = document.createElement("div");
  box.className = "quote-text";
  if (!w || !text) {
    box.textContent = text || "";
    return box;
  }
  let i = 0;
  while (i < text.length) {
    const j = text.indexOf(w, i);
    if (j < 0) {
      box.appendChild(document.createTextNode(text.slice(i)));
      break;
    }
    if (j > i) box.appendChild(document.createTextNode(text.slice(i, j)));
    const em = document.createElement("em");
    em.className = "kw";
    em.textContent = w;
    box.appendChild(em);
    i = j + w.length;
  }
  return box;
}

function imageryScenePool(word) {
  for (const group of Object.values(IMG_SCENES)) {
    if (group.some((x) => x[0] === word)) return group.map((x) => x[1]);
  }
  return [];
}

function imageryCard(it, idx) {
  const w = imageryState.word || "";
  const c = make("article", "quote-card fav-card imagery-card");
  c.dataset.idx = idx;
  const tone = toneForWord(w);
  c.dataset.imgTone = String(IMG_ORDER.indexOf(imageryToneFor(w)));
  c.style.setProperty("--img-tone", tone[0]);
  c.style.setProperty("--img-hue", tone[1]);
  c.appendChild(make("span", "imagery-no", String(idx + 1).padStart(2, "0")));
  const body = make("div", "quote-body");
  body.appendChild(kwLine(it.text, w));
  const foot = make("div", "quote-foot");
  foot.appendChild(
    make("div", "quote-by", `${it.author || "佚名"}${it.genre ? " · " + it.genre : ""}　《${it.title || "无题"}》`)
  );
  body.appendChild(foot);
  c.appendChild(body);
  c.onclick = () => openPoem(it.poem_id, true);
  return c;
}

async function loadImagery(word, append) {
  state.mode = "imagery";
  hideWallBtn();
  resetGridModes();
  el.grid.classList.add("fav-mode");
  el.grid.classList.add("imagery-mode");
  if (el.listHead) el.listHead.classList.add("imagery-head");
  if (el.listQuote) el.listQuote.textContent = "一字入句，风物各别。点一句，回到原诗。";
  el.imageryBar.hidden = false;
  el.empty.hidden = true;

  if (!imageryState.words) {
    const d = await fetch("/api/imagery").then((r) => r.json());
    imageryState.words = d.words || [];
  }
  const w = word || imageryState.word || (imageryState.words[0] || {}).word || "";
  if (!w) {
    el.listTitle.textContent = "意象";
    el.count.textContent = "";
    el.grid.innerHTML = "";
    el.more.hidden = true;
    el.empty.textContent = "意象索引还没建好，稍后再试。";
    el.empty.hidden = false;
    return;
  }

  imageryState.word = w;
  if (!append) {
    imageryState.page = 1;
    imageryState.tab = null;
    el.grid.innerHTML = "";
    el.count.textContent = "";
    el.grid.appendChild(make("div", "loading-tip", "正在翻检「" + w + "」…"));
  }
  renderImageryBar(w);
  chipEls();

  const qs = new URLSearchParams({ w, page: imageryState.page, size: imageryState.size });
  const data = await fetch("/api/imagery?" + qs.toString()).then((r) => r.json());
  el.grid.querySelectorAll(".loading-tip").forEach((n) => n.remove());
  imageryState.total = data.total || 0;

  (data.items || []).forEach((it, i) => {
    const idx = (imageryState.page - 1) * imageryState.size + i;
    el.grid.appendChild(imageryCard(it, idx));
  });
  el.listTitle.textContent = `含「${w}」的诗句`;
  paintImageryFrontis(w);

  if (!(data.items || []).length) {
    el.empty.textContent = `「${w}」这个词还没翻到合适的句子，换个意象看看。`;
    el.empty.hidden = false;
    el.count.textContent = "";
    el.more.hidden = true;
    return;
  }

  const real = data.real_total || imageryState.total;
  el.count.textContent =
    real > imageryState.total
      ? `共 ${Number(real).toLocaleString()} 句 · 可翻前 ${Number(imageryState.total).toLocaleString()} 句`
      : `共 ${Number(real).toLocaleString()} 句`;
  el.more.hidden = !(data.items && data.items.length) || imageryState.page * imageryState.size >= imageryState.total;
  setRouteHash("#imagery=" + encodeURIComponent(w));
}

// ── 词牌 ─────────────────────────────────────────────
const cipaiState = { name: "", page: 1, size: 36, total: 0 };

// ── 主题 ─────────────────────────────────────────────
// ── 主题：四时书签 ─────────────────────────────────
// 四季不再是四张图，而是四个书签；点开就是一季一卷。
let SEASON_BUNDLE = null;
let SEASON_BUNDLE_REQ = null;

async function ensureSeasonBundle() {
  if (SEASON_BUNDLE) return SEASON_BUNDLE;
  if (!SEASON_BUNDLE_REQ) {
    SEASON_BUNDLE_REQ = Promise.all([
      fetch("/api/seasons").then((r) => r.json()),
      fetch("/api/theme").then((r) => r.json()).catch(() => ({ items: [] })),
    ])
      .then(([seasons, themes]) => {
        SEASON_BUNDLE = { seasons, themes };
        return SEASON_BUNDLE;
      })
      .catch((err) => {
        SEASON_BUNDLE_REQ = null;
        throw err;
      });
  }
  return SEASON_BUNDLE_REQ;
}

function loadThemeList() {
  return loadSeason("", true);
}

async function loadSeason(name, route, scroll) {
  const seq = ++viewSeq;
  hideWallBtn();
  state.mode = "season";
  state.genre = "主题";
  state.loading = true;
  el.imageryBar.hidden = true;
  resetGridModes();
  el.grid.classList.add("season-mode");
  el.grid.innerHTML = "";
  el.empty.hidden = true;
  el.more.hidden = true;
  el.listTitle.textContent = "四时";
  el.count.textContent = "";
  chipEls();
  el.grid.appendChild(make("div", "loading-tip", "正在展开四时…"));

  let bundle;
  try {
    bundle = await ensureSeasonBundle();
  } catch (_) {
    el.grid.querySelectorAll(".loading-tip").forEach((n) => n.remove());
    el.grid.appendChild(make("div", "empty", "四时暂时没有展开，稍后再试。"));
    state.loading = false;
    return;
  }
  if (seq !== viewSeq) return;

  el.grid.querySelectorAll(".loading-tip").forEach((n) => n.remove());
  const items = (bundle.seasons && bundle.seasons.items) || [];
  const target =
    items.find((s) => s.name === name) ||
    items.find((s) => s.name === (bundle.seasons && bundle.seasons.now)) ||
    items[0];
  if (!target) {
    el.grid.appendChild(make("div", "empty", "四时暂时没有展开，稍后再试。"));
    state.loading = false;
    return;
  }

  state.loading = false;
  state.seasonName = target.name;
  el.count.textContent = "四季 · 二十四节气 · 八个节令";
  el.grid.appendChild(seasonPage(bundle.seasons, target, bundle.themes));

  if (route) {
    const hash = "#season=" + encodeURIComponent(target.name);
    if (location.hash !== hash) {
      history.pushState(null, "", hash);
      lastRoutedHash = hash;
    }
  }
  if (scroll) window.scrollTo({ top: 0, behavior: "smooth" });
  return target.name;
}

function seasonPage(data, season, themeData) {
  const page = make("div", "season-page");
  page.dataset.season = season.name;

  const shell = make("div", "season-shell");
  const rail = make("nav", "season-rail");
  rail.setAttribute("aria-label", "四时");
  (data.items || []).forEach((s) => {
    const b = make("button", "season-tab" + (s.name === season.name ? " on" : ""));
    b.type = "button";
    b.setAttribute("aria-pressed", s.name === season.name ? "true" : "false");
    b.appendChild(make("span", "season-tab-k", s.name));
    b.appendChild(make("span", "season-tab-note", s.note));
    if (s.current) b.appendChild(make("span", "season-tab-now", "此刻"));
    b.onclick = () => {
      if (s.name !== season.name) loadSeason(s.name, true, true);
    };
    rail.appendChild(b);
  });
  shell.appendChild(rail);

  const paper = make("article", "season-paper");
  paper.dataset.season = season.name;
  paper.appendChild(seasonHero(data, season));
  paper.appendChild(seasonPoems(season));
  paper.appendChild(seasonTerms(season));
  paper.appendChild(seasonFestivals(season));
  paper.appendChild(seasonPhenology(season));
  paper.appendChild(seasonColors(season));
  paper.appendChild(seasonFooter());
  paper.appendChild(seasonMore(themeData));
  shell.appendChild(paper);
  page.appendChild(shell);
  return page;
}

function seasonHero(data, season) {
  const idx = Math.max(0, (data.items || []).findIndex((s) => s.name === season.name));
  const head = make("header", "season-head");
  const copy = make("div", "season-copy");

  const kicker = make("div", "season-kicker-row");
  kicker.appendChild(make("span", "season-kicker", "诗屿 · 主题 · 四时"));
  kicker.appendChild(make("span", "season-issue", `${season.name}卷 · 0${idx + 1}`));
  copy.appendChild(kicker);

  const title = make("h3", "season-title");
  title.appendChild(make("span", "season-title-main", season.name));
  title.appendChild(make("span", "season-title-sep", "·"));
  title.appendChild(make("span", "season-title-note", season.note));
  copy.appendChild(title);
  copy.appendChild(make("p", "season-lead", season.lead));
  copy.appendChild(make("p", "season-intro", season.intro));

  const meta = make("div", "season-meta");
  meta.appendChild(make("span", "season-meta-item", `${(season.terms || []).length} 个节气`));
  meta.appendChild(make("span", "season-meta-item", `${(season.festivals || []).length} 个节令`));
  meta.appendChild(make("span", "season-meta-item", `${(season.poems || []).length} 首选诗`));
  if (season.current) meta.appendChild(make("span", "season-current", "此刻"));
  copy.appendChild(meta);
  if (season.sprig) {
    const sprig = make("span", "season-sprig");
    const si = document.createElement("img");
    si.src = season.sprig;
    si.alt = "";
    si.loading = "lazy";
    si.decoding = "async";
    sprig.appendChild(si);
    copy.appendChild(sprig);
  }

  const cover = make("figure", "season-cover");
  const frame = make("div", "season-cover-frame");
  const img = document.createElement("img");
  const winterHero = season.name === "冬";
  const heroSrc = winterHero ? "/scenes/345149.webp" : season.image;
  const heroCap = winterHero ? "雪寺寒旗" : season.caption;
  img.src = heroSrc;
  img.alt = `四时 · ${season.name} · ${heroCap}`;
  img.loading = "eager";
  frame.appendChild(img);
  cover.appendChild(frame);
  const cap = make("figcaption", "season-cover-cap");
  cap.appendChild(make("b", "", `四时 · ${season.name}`));
  cap.appendChild(make("span", "", `${heroCap} · ${season.note}`));
  cover.appendChild(cap);

  head.appendChild(copy);
  head.appendChild(cover);
  return head;
}

function seasonSection(title, note) {
  const sec = make("section", "season-section");
  const head = make("div", "season-section-head");
  head.appendChild(make("h4", "season-section-title", title));
  if (note) head.appendChild(make("span", "season-section-note", note));
  sec.appendChild(head);
  return sec;
}

function seasonPoems(season) {
  const sec = seasonSection("本季诗选", "先读这一季的六首");
  const grid = make("div", "season-poems");
  const poems = season.poems || [];
  if (!poems.length) {
    sec.appendChild(make("p", "season-empty", "这一季的诗还在路上。"));
    return sec;
  }
  poems.forEach((p) => {
    const scene = p.scene;
    const card = make("button", "season-poem" + (scene ? " has-scene" : " no-scene"));
    card.type = "button";
    if (scene) {
      const frame = make("span", "season-poem-img");
      const img = document.createElement("img");
      img.src = scene;
      img.alt = p.scene_alt || "";
      img.loading = "lazy";
      frame.appendChild(img);
      card.appendChild(frame);
    } else {
      card.appendChild(make("span", "season-poem-mark", season.name));
    }

    const body = make("span", "season-poem-body");
    const top = make("span", "season-poem-top");
    top.appendChild(make("b", "season-poem-title", p.short_title || p.title || "无题"));
    top.appendChild(make("span", "season-poem-by", p.author || "佚名"));
    body.appendChild(top);
    body.appendChild(make("span", "season-poem-line", p.line || p.excerpt || ""));
    card.appendChild(body);
    card.onclick = () => { state.seasonReturn = state.mode === "season"; openPoem(p.id); };
    grid.appendChild(card);
  });
  sec.appendChild(grid);
  return sec;
}

function seasonTerms(season) {
  const sec = seasonSection("六节气", "只取这一季的六个");
  const grid = make("div", "season-terms");
  (season.terms || []).forEach((t) => {
    const b = make("button", "season-term" + (t.now ? " now" : ""));
    b.type = "button";
    b.appendChild(make("span", "season-term-name", t.name));
    b.appendChild(make("span", "season-term-md", t.md));
    b.appendChild(make("span", "season-term-n", `${Number(t.n || 0).toLocaleString()} 首`));
    if (t.festival) b.appendChild(make("span", "season-term-fest", "节"));
    if (t.now) b.appendChild(make("span", "season-term-now", "今"));
    b.onclick = () => {
      loadSolar(t.name);
      window.scrollTo({ top: 0, behavior: "smooth" });
    };
    grid.appendChild(b);
  });
  sec.appendChild(grid);
  return sec;
}

function seasonFestivals(season) {
  const termFest = (season.terms || []).find((t) => t.festival);
  const note = termFest
    ? `${termFest.name}在节气里标了「节」`
    : "只列这一季的节令";
  const sec = seasonSection("该季节令", note);
  const festivals = season.festivals || [];
  if (!festivals.length) {
    sec.appendChild(make("p", "season-empty", "这一季没有单独列出的节令。"));
    return sec;
  }
  const grid = make("div", "season-fests");
  festivals.forEach((f) => {
    const b = make("button", "season-fest");
    b.type = "button";
    b.appendChild(make("span", "season-fest-name", f.name));
    b.appendChild(make("span", "season-fest-md", f.md || ""));
    b.appendChild(make("span", "season-fest-note", f.note || ""));
    b.appendChild(make("span", "season-fest-n", `${Number(f.n || 0).toLocaleString()} 首`));
    b.onclick = () => {
      loadFestival(f.name);
      window.scrollTo({ top: 0, behavior: "smooth" });
    };
    grid.appendChild(b);
  });
  if (festivals.length === 1 && termFest) {
    const aside = make("div", "season-fest-aside");
    aside.appendChild(make("b", "", `${termFest.name} · 节气兼节令`));
    aside.appendChild(make("span", "", "已经放在上面的六节气里，不再重复占一格。"));
    grid.appendChild(aside);
  }
  sec.appendChild(grid);
  return sec;
}

function seasonPhenology(season) {
  const sec = seasonSection("当令物候", "点一个词，翻这一季的句子");
  const wrap = make("div", "season-words");
  (season.phenology || []).forEach((word) => {
    const b = make("button", "season-word", word);
    b.type = "button";
    b.onclick = () => searchTerm(word);
    wrap.appendChild(b);
  });
  if (!wrap.children.length) {
    sec.appendChild(make("p", "season-empty", "这一季的物候还没收齐。"));
  } else {
    sec.appendChild(wrap);
  }
  return sec;
}

function seasonColors(season) {
  const sec = seasonSection("一季之色", "从这一季的诗里抽三色");
  const grid = make("div", "season-colors");
  (season.colors || []).forEach((c) => {
    const b = make("button", "season-color");
    b.type = "button";
    b.style.setProperty("--c", c.hex);
    b.appendChild(make("span", "season-color-chip"));
    b.appendChild(make("span", "season-color-name", c.name));
    b.appendChild(make("span", "season-color-line", c.line || ""));
    b.onclick = () => {
      if (c.poem_id) { state.seasonReturn = state.mode === "season"; openPoem(c.poem_id); }
      else searchTerm(c.name);
    };
    grid.appendChild(b);
  });
  sec.appendChild(grid);
  return sec;
}

function seasonFooter() {
  const foot = make("div", "season-foot");
  const note = make("div", "season-foot-note");
  note.appendChild(make("b", "", "四时 · 二十四节气"));
  note.appendChild(make("span", "", "八个节令，收在岁时里"));
  const acts = make("div", "season-foot-acts");
  const solar = make("button", "season-link", "全部二十四节气 →");
  solar.type = "button";
  solar.onclick = () => openSolarSection("terms");
  const fest = make("button", "season-link", "全部节令 →");
  fest.type = "button";
  fest.onclick = () => openSolarSection("fest");
  acts.appendChild(solar);
  acts.appendChild(fest);
  foot.appendChild(note);
  foot.appendChild(acts);
  return foot;
}

async function openSolarSection(which) {
  await loadSolarList();
  if (which === "fest") {
    requestAnimationFrame(() => {
      const n = el.grid.querySelector(".fest-block");
      if (n) n.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }
}

function searchTerm(word) {
  state.q = word;
  el.q.value = word;
  el.clear.classList.add("on");
  state.mode = "list";
  closeSuggest();
  setRouteHash("");
  loadList(true);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function seasonMore(themeData) {
  const sec = make("section", "season-more");
  const head = make("div", "season-more-head");
  head.appendChild(make("h4", "season-more-title", "题材与看法"));
  head.appendChild(make("p", "season-more-note", "四季之外，另开几扇门。"));
  sec.appendChild(head);

  const themes = (themeData && themeData.items) || [];
  if (themes.length) {
    const grid = make("div", "season-themes");
    themes.forEach((it) => {
      const b = make("button", "season-theme");
      b.type = "button";
      b.appendChild(make("span", "season-theme-name", it.name));
      b.appendChild(make("span", "season-theme-n", `${Number(it.n || 0).toLocaleString()} 首`));
      b.onclick = () => {
        loadTheme(it.name);
        window.scrollTo({ top: 0, behavior: "smooth" });
      };
      grid.appendChild(b);
    });
    sec.appendChild(grid);
  }

  const hubs = make("div", "season-hubs");
  [
    ["诗人并称", "李杜、苏辛、唐宋八大家", () => loadPairList()],
    ["诗里的颜色", "青红白黄紫黑蓝", () => loadColorList()],
    ["构图随情", "窗 · 岸 · 山 · 庭", () => loadCompositionList()],
    ["诗与时代", "从初唐到清，一条线", () => loadEraList()],
  ].forEach(([k, d, fn]) => {
    const b = make("button", "hub-card");
    b.type = "button";
    b.appendChild(make("span", "hub-k", k));
    b.appendChild(make("span", "hub-d", d));
    b.onclick = () => {
      fn();
      window.scrollTo({ top: 0, behavior: "smooth" });
    };
    hubs.appendChild(b);
  });
  sec.appendChild(hubs);
  return sec;
}


function openTitleSearch(title) {
  el.q.value = title;
  el.clear.classList.add("on");
  state.q = title;
  state.mode = "list";
  setRouteHash("");
  closeSuggest();
  loadList(true);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

const COMP_STYLES = [
  {
    key: "窗", title: "问刘十九", author: "白居易", meta: "近 · 暖 · 等人",
    line: "晚来天欲雪，能饮一杯无", rule: "窗框压边，灯低、雪远；人不在，留一个空位。",
    src: "/scenes/panel-window.jpg",
  },
  {
    key: "岸", title: "枫桥夜泊", author: "张继", meta: "远 · 寒 · 旅愁",
    line: "月落乌啼霜满天，江枫渔火对愁眠", rule: "岸线低斜，舟小靠下，月高、寺远；空江要大。",
    src: "/scenes/panel-shore.jpg",
  },
  {
    key: "山", title: "望岳", author: "杜甫", meta: "高 · 雄 · 志气",
    line: "会当凌绝顶，一览众山小", rule: "山占三分之二，人如豆；云断山腰，天光在后。",
    src: "/scenes/panel-mountain.jpg",
  },
  {
    key: "庭", title: "春晓", author: "孟浩然", meta: "深 · 静 · 惜春",
    line: "夜来风雨声，花落知多少", rule: "檐角做框，花树近，落花在地；雨刚停。",
    src: "/scenes/panel-courtyard.jpg",
  },
];

function loadCompositionList() {
  hideWallBtn();
  state.mode = "composition";
  state.genre = "构图";
  state.loading = false;
  el.imageryBar.hidden = true;
  resetGridModes();
  el.grid.classList.add("comp-mode");
  el.grid.innerHTML = "";
  el.empty.hidden = true;
  el.more.hidden = true;
  el.listTitle.textContent = "构图随情";
  el.count.textContent = "四式 · 窗 岸 山 庭";
  chipEls();
  el.grid.appendChild(
    make("p", "comp-note", "同一组山、月、舟、雁，位置、大小、留白一变，情绪就变了。四式并排，点画读原诗。")
  );

  COMP_STYLES.forEach((it) => {
    const fig = make("figure", "comp-item");
    const frame = make("button", "comp-frame");
    frame.type = "button";
    const img = document.createElement("img");
    img.src = it.src;
    img.alt = `${it.key} · ${it.title}`;
    img.loading = "lazy";
    frame.appendChild(img);
    frame.onclick = () => openTitleSearch(it.title);
    fig.appendChild(frame);

    const cap = make("figcaption", "comp-cap");
    const top = make("div", "comp-cap-top");
    const name = make("b");
    name.appendChild(make("i", "", it.key));
    name.appendChild(document.createTextNode(` ${it.title} · ${it.author}`));
    top.appendChild(name);
    top.appendChild(make("span", "", it.meta));
    cap.appendChild(top);
    cap.appendChild(make("div", "comp-poem", it.line));
    cap.appendChild(make("div", "comp-rule", it.rule));
    fig.appendChild(cap);
    el.grid.appendChild(fig);
  });
  setRouteHash("#composition");
}

function themeHub() {
  const hub = make("div", "hub-row");
  const solar = make("button", "hub-card");
  solar.type = "button";
  solar.appendChild(make("span", "hub-k", "岁时节令"));
  solar.appendChild(make("span", "hub-d", "八个节日，二十四个节气"));
  solar.onclick = () => loadSolarList();
  hub.appendChild(solar);
  const pairs = make("button", "hub-card");
  pairs.type = "button";
  pairs.appendChild(make("span", "hub-k", "诗人并称"));
  pairs.appendChild(make("span", "hub-d", "李杜、苏辛、唐宋八大家，并排着看"));
  pairs.onclick = () => loadPairList();
  hub.appendChild(pairs);
  const colors = make("button", "hub-card");
  colors.type = "button";
  colors.appendChild(make("span", "hub-k", "诗里的颜色"));
  colors.appendChild(make("span", "hub-d", "青红白黄紫黑蓝，按颜色找句子"));
  colors.onclick = () => loadColorList();
  hub.appendChild(colors);
  const comp = make("button", "hub-card");
  comp.type = "button";
  comp.appendChild(make("span", "hub-k", "构图随情"));
  comp.appendChild(make("span", "hub-d", "窗 · 岸 · 山 · 庭，四种留白"));
  comp.onclick = () => loadCompositionList();
  hub.appendChild(comp);
  const eras = make("button", "hub-card");
  eras.type = "button";
  eras.appendChild(make("span", "hub-k", "诗与时代"));
  eras.appendChild(make("span", "hub-d", "从初唐到清，一条线看诗怎么变"));
  eras.onclick = () => loadEraList();
  hub.appendChild(eras);
  return hub;
}

// ── 诗里的颜色 ──────────────────────────────────────
const COLOR_HEX = {
  青: "#5F7A6A",
  红: "#B4553F",
  白: "#C4BBAB",
  黄: "#B99A34",
  紫: "#7A5C7E",
  黑: "#2E2A26",
  蓝: "#4A6B8A",
};
async function loadColorList() {
  hideWallBtn();
  state.mode = "colors";
  state.genre = "颜色";
  state.loading = true;
  el.imageryBar.hidden = true;
  resetGridModes();
  el.grid.classList.add("color-mode");
  el.grid.innerHTML = "";
  el.empty.hidden = true;
  el.more.hidden = true;
  el.listTitle.textContent = "诗里的颜色";
  el.count.textContent = "";
  chipEls();
  el.grid.appendChild(themeHub());
  el.grid.appendChild(make("div", "loading-tip", "正在辨色…"));

  let d;
  try {
    d = await fetch("/api/color").then((r) => r.json());
  } catch (_) {
    el.grid.querySelectorAll(".loading-tip").forEach((n) => n.remove());
    return;
  }
  el.grid.querySelectorAll(".loading-tip").forEach((n) => n.remove());
  const sum = (d.items || []).reduce((a, b) => a + (b.n || 0), 0);
  el.count.textContent = `${d.items.length} 色 · ${Number(sum).toLocaleString()} 句`;
  state.loading = false;

  (d.items || []).forEach((it, i) => {
    const c = make("button", "color-card");
    c.type = "button";
    c.dataset.color = it.name || "";
    c.style.setProperty("--c", it.hex || "#888");
    c.setAttribute("aria-label", `${it.name || "一色"}，${Number(it.n || 0).toLocaleString()} 句，色笺`);
    const top = make("div", "cc-top");
    top.appendChild(make("span", "cc-index", String(i + 1).padStart(2, "0")));
    top.appendChild(make("span", "cc-name", it.name));
    top.appendChild(make("span", "cc-n", `${Number(it.n).toLocaleString()} 句`));
    c.appendChild(top);
    if (it.sample) c.appendChild(make("div", "cc-sample", it.sample));
    c.onclick = () => loadColor(it.name);
    el.grid.appendChild(c);
  });
  setRouteHash("#color");
}

async function loadColor(name) {
  hideWallBtn();
  state.mode = "colorwork";
  state.genre = "颜色";
  state.loading = true;
  el.imageryBar.hidden = true;
  resetGridModes();
  el.grid.classList.add("colorline-mode");
  el.grid.style.setProperty("--c", COLOR_HEX[name] || "#8A7A66");
  el.grid.innerHTML = "";
  el.empty.hidden = true;
  el.more.hidden = true;
  el.listTitle.textContent = name;
  el.count.textContent = "";
  chipEls();
  el.grid.appendChild(make("div", "loading-tip", "正在挑句…"));

  const d = await fetch(
    "/api/color_list?name=" + encodeURIComponent(name) + "&size=96"
  ).then((r) => r.json());
  el.grid.innerHTML = "";
  state.total = d.total || 0;
  (d.items || []).forEach((it) => {
    const b = make("article", "line-card");
    b.dataset.pid = it.id;
    b.dataset.color = name;
    b.tabIndex = 0;
    b.appendChild(make("span", "lc-mark", name));
    b.appendChild(make("div", "lc-text", it.line || ""));
    b.appendChild(
      make("div", "lc-by",
        `${it.author || "佚名"}${it.dynasty ? " · " + it.dynasty : ""}　《${it.title || "无题"}》`)
    );
    b.onclick = () => openPoem(it.id);
    b.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        b.click();
      }
    };
    el.grid.appendChild(b);
  });
  el.count.textContent = state.total ? `共 ${Number(state.total).toLocaleString()} 句` : "这一色，诗人写得少";
  if (!state.total) el.grid.appendChild(make("div", "empty", "摘句里没留下这个颜色。"));
  state.loading = false;
  setRouteHash("#color=" + encodeURIComponent(name));
}

// ── 诗与时代：一条时间轴 ────────────────────────────
const ERA_ART = {
  初唐: "/scenes/era/01.webp?v=232",
  盛唐: "/scenes/era/02.webp?v=232",
  中唐: "/scenes/era/03.webp?v=232",
  晚唐: "/scenes/era/04.webp?v=232",
  北宋: "/scenes/era/05.webp?v=232",
  南宋: "/scenes/era/06.webp?v=232",
  元: "/scenes/era/07.webp?v=232",
  清: "/scenes/era/08.webp?v=232",
};
const ERA_GROUPS = [
  { label: "唐", years: "618—907", count: "四段", note: "从四杰到李商隐", names: ["初唐", "盛唐", "中唐", "晚唐"] },
  { label: "宋", years: "960—1279", count: "两段", note: "从汴京到临安", names: ["北宋", "南宋"] },
  { label: "元", years: "1271—1368", count: "一段", note: "曲兴诗未绝", names: ["元"] },
  { label: "清", years: "1644—1911", count: "一段", note: "词学中兴", names: ["清"] },
];
const FESTIVAL_ART = {
  春节: "/scenes/festivals/spring.webp?v=232",
  元宵: "/scenes/festivals/lantern.webp?v=232",
  清明: "/scenes/festivals/qingming.webp?v=232",
  端午: "/scenes/festivals/duanwu.webp?v=232",
  七夕: "/scenes/festivals/qixi.webp?v=232",
  中秋: "/scenes/festivals/moon.webp?v=232",
  重阳: "/scenes/festivals/chongyang.webp?v=232",
  除夕: "/scenes/festivals/chuxi.webp?v=232",
};

async function loadEraList() {
  hideWallBtn();
  state.mode = "eras";
  state.genre = "时代";
  state.loading = true;
  el.imageryBar.hidden = true;
  resetGridModes();
  el.grid.classList.add("era-mode");
  el.grid.innerHTML = "";
  el.empty.hidden = true;
  el.more.hidden = true;
  el.listTitle.textContent = "诗与时代";
  el.count.textContent = "";
  if (el.listHead) el.listHead.classList.add("eras-head");
  chipEls();
  if (el.listQuote) el.listQuote.textContent = "八段各取一景，从初唐走到清。";
  el.grid.appendChild(make("div", "loading-tip", "正在排年表…"));

  let d;
  try {
    d = await fetch("/api/eras").then((r) => r.json());
  } catch (_) {
    el.grid.querySelectorAll(".loading-tip").forEach((n) => n.remove());
    return;
  }
  el.grid.innerHTML = "";
  const items = d.items || [];
  const sum = items.reduce((a, b) => a + (b.n || 0), 0);
  el.count.textContent = `${items.length} 段 · ${sum} 句`;

  const renderEraRow = (parent, it) => {
    const row = make("div", "era-item");
    row.setAttribute("aria-label", `读${it.name || ""}时代`);

    const art = make("span", "era-art");
    const img = document.createElement("img");
    img.src = ERA_ART[it.name] || "/scenes/scene-mountain-ink.webp?v=232";
    img.alt = `${it.name || ""}${it.note ? " · " + it.note : ""}`;
    img.loading = "lazy";
    img.decoding = "async";
    img.width = 720;
    img.height = 480;
    art.appendChild(img);
    row.appendChild(art);

    const body = make("span", "era-body");
    body.appendChild(make("span", "era-years", it.years || ""));
    const name = document.createElement("a");
    name.className = "era-name";
    name.href = "#era=" + encodeURIComponent(it.name || "");
    name.textContent = it.name || "";
    name.addEventListener("click", (e) => e.stopPropagation());
    body.appendChild(name);
    body.appendChild(make("span", "era-note", it.note || ""));
    body.appendChild(
      make("span", "era-meta", `${it.poets} 位诗人 · ${Number(it.n || 0).toLocaleString()} 句`)
    );
    row.appendChild(body);

    const tops = make("span", "era-top");
    const names = it.top || [];
    if (names.length) {
      tops.appendChild(make("span", "era-top-label", "代表诗人"));
      const topGrid = make("span", "era-top-grid");
      names.forEach((nm) => {
        const link = document.createElement("a");
        link.className = "era-topn";
        link.href = "#author=" + encodeURIComponent(nm);
        link.textContent = nm;
        link.title = `读${nm}诗人页`;
        link.addEventListener("click", (e) => e.stopPropagation());
        topGrid.appendChild(link);
      });
      tops.appendChild(topGrid);
    }
    row.appendChild(tops);
    row.addEventListener("click", (e) => {
      if (e.target.closest("a")) return;
      loadEra(it.name);
    });
    parent.appendChild(row);
  };

  const byName = new Map(items.map((it) => [it.name, it]));
  ERA_GROUPS.forEach((g) => {
    const groupItems = g.names.map((n) => byName.get(n)).filter(Boolean);
    if (!groupItems.length) return;
    const group = make("section", "era-group");
    const head = make("div", "era-group-head");
    const title = make("div", "era-group-title");
    const line = make("div", "era-group-line");
    line.appendChild(make("span", "era-group-name", g.label));
    line.appendChild(make("span", "era-group-years", g.years));
    title.appendChild(line);
    if (g.note) title.appendChild(make("div", "era-group-note", g.note));
    head.appendChild(title);
    head.appendChild(make("span", "era-group-count", g.count));
    group.appendChild(head);
    const body = make("div", "era-group-body");
    groupItems.forEach((it) => renderEraRow(body, it));
    group.appendChild(body);
    el.grid.appendChild(group);
  });
  state.loading = false;
  setRouteHash("#era");
}

async function loadEra(name) {
  hideWallBtn();
  state.mode = "erawork";
  state.genre = "时代";
  state.loading = true;
  el.imageryBar.hidden = true;
  resetGridModes();
  el.grid.classList.add("erawork-mode");
  el.grid.innerHTML = "";
  el.empty.hidden = true;
  el.more.hidden = true;
  el.listTitle.textContent = "诗与时代";
  el.count.textContent = "";
  chipEls();
  el.grid.appendChild(make("div", "loading-tip", "正在翻这一朝…"));

  const d = await fetch("/api/era?name=" + encodeURIComponent(name)).then((r) => r.json());
  el.grid.innerHTML = "";
  if (d.error) {
    el.grid.appendChild(make("div", "empty", "这一段没有收到诗。"));
    state.loading = false;
    return;
  }
  if (el.listHead) el.listHead.classList.add("cipai-head");
  const eraArt = ERA_FRONTIS[name] || ["/scenes/scene-mountain-ink.webp", "一代诗风"];
  showFrontisArt(eraArt[0], eraArt[1], "代");
  const head = make("div", "era-head");
  const top = make("div", "eh-top");
  top.appendChild(make("span", "eh-name", d.name || ""));
  top.appendChild(make("span", "eh-years", d.years || ""));
  head.appendChild(top);
  if (d.note) head.appendChild(make("div", "eh-note", d.note));
  const chips = make("div", "eh-chips");
  (d.poets || []).forEach((p) => {
    const c = make("button", "eh-chip");
    c.type = "button";
    c.textContent = p.name;
    c.onclick = (ev) => { ev.stopPropagation(); openAuthor(p.name); };
    chips.appendChild(c);
  });
  head.appendChild(chips);
  el.grid.appendChild(head);

  (d.items || []).forEach((it) => {
    const b = make("article", "line-card");
    b.dataset.pid = it.id;
    b.appendChild(make("div", "lc-text", it.line || ""));
    b.appendChild(
      make("div", "lc-by",
        `${it.author || "佚名"}${it.dynasty ? " · " + it.dynasty : ""}　《${it.title || "无题"}》`)
    );
    b.onclick = () => openPoem(it.id);
    el.grid.appendChild(b);
  });
  el.count.textContent = d.total ? `共 ${Number(d.total).toLocaleString()} 句` : "这一段收得少";
  state.loading = false;
  setRouteHash("#era=" + encodeURIComponent(name));
}

async function loadSolarList(fromRoute) {
  const seq = ++viewSeq;
  hideWallBtn();
  state.mode = "solar";
  state.genre = "节令";
  state.loading = true;
  el.imageryBar.hidden = true;
  resetGridModes();
  el.grid.classList.add("solar-mode");
  if (el.listHead) el.listHead.classList.add("solar-head");
  el.grid.innerHTML = "";
  el.empty.hidden = true;
  el.more.hidden = true;
  el.listTitle.textContent = "岁时节令";
  el.count.textContent = "";
  chipEls();
  el.grid.appendChild(themeHub());
  el.grid.appendChild(make("div", "loading-tip", "正在按时令归拢…"));

  let f, d;
  try {
    const res = await Promise.all([
      fetch("/api/festivals").then((r) => r.json()),
      fetch("/api/solar").then((r) => r.json()),
    ]);
    f = res[0];
    d = res[1];
  } catch (_) {
    el.grid.querySelectorAll(".loading-tip").forEach((n) => n.remove());
    return;
  }
  if (seq !== viewSeq) return;
  el.grid.querySelectorAll(".loading-tip").forEach((n) => n.remove());
  const sumF = (f.items || []).reduce((a, b) => a + (b.n || 0), 0);
  const sumS = (d.items || []).reduce((a, b) => a + (b.n || 0), 0);
  el.count.textContent =
    `8 个节日 · 24 个节气 · ${Number(sumF + sumS).toLocaleString()} 首`;
  state.loading = false;

  // 节日在上，四列，一卡一句
  const fblock = make("div", "fest-block");
  fblock.appendChild(make("div", "season-k", "节日"));
  const fgrid = make("div", "fest-grid");
  (f.items || []).forEach((it) => {
    const c = make("button", "fest-card");
    c.type = "button";
    const art = make("span", "fest-art");
    if (FESTIVAL_ART[it.name]) {
      const img = document.createElement("img");
      img.src = FESTIVAL_ART[it.name];
      img.alt = "";
      img.loading = "lazy";
      img.decoding = "async";
      art.appendChild(img);
    }
    c.appendChild(art);
    const body = make("span", "fest-body");
    body.appendChild(make("span", "fest-name", it.name));
    body.appendChild(make("span", "fest-md", it.md || ""));
    body.appendChild(make("span", "fest-note", it.note || ""));
    body.appendChild(make("span", "fest-n", `${Number(it.n).toLocaleString()} 首`));
    c.appendChild(body);
    c.onclick = () => loadFestival(it.name);
    fgrid.appendChild(c);
  });
  fblock.appendChild(fgrid);
  el.grid.appendChild(fblock);

  // 节气在下，六列
  const sblock = make("div", "season-k", "二十四节气");
  el.grid.appendChild(sblock);
  (d.items || []).forEach((it) => {
    const c = make("button", "cipai-card" + (it.name === d.now ? " is-now" : ""));
    c.type = "button";
    c.appendChild(make("div", "cipai-name", it.name));
    c.appendChild(make("div", "cipai-n", `${it.md}　${Number(it.n).toLocaleString()} 首`));
    c.onclick = () => loadSolar(it.name);
    el.grid.appendChild(c);
  });
  if (!fromRoute) setRouteHash("#solar");
}

async function loadFestival(name, fromRoute) {
  const seq = ++viewSeq;
  hideWallBtn();
  state.mode = "solarwork";
  state.genre = "节日";
  state.loading = true;
  el.imageryBar.hidden = true;
  resetGridModes();
  el.grid.innerHTML = "";
  el.empty.hidden = true;
  el.more.hidden = true;
  el.listTitle.textContent = name;
  el.count.textContent = "";
  chipEls();
  if (el.listHead) el.listHead.classList.add("cipai-head");
  const fest = FESTIVAL_FRONTIS[name] || ["spring", name];
  showSeasonFrontis(fest[0], fest[1], "节");
  el.grid.appendChild(make("div", "loading-tip", "正在挑…"));

  const d = await fetch(
    "/api/festival_list?name=" + encodeURIComponent(name) + "&size=96"
  ).then((r) => r.json());
  if (seq !== viewSeq) return;
  el.grid.innerHTML = "";
  state.total = d.total || 0;
  (d.items || []).forEach((p) => el.grid.appendChild(cardEl(p)));
  el.count.textContent = state.total ? `共 ${Number(state.total).toLocaleString()} 首` : "这个节日，诗人写得少";
  if (!state.total) {
    el.grid.appendChild(make("div", "empty", "标题里没留下这个节日的句子。"));
  }
  state.loading = false;
  if (!fromRoute) setRouteHash("#fest=" + encodeURIComponent(name));
}

async function loadSolar(name, fromRoute) {
  const seq = ++viewSeq;
  hideWallBtn();
  state.mode = "solarwork";
  state.genre = "节气";
  state.loading = true;
  el.imageryBar.hidden = true;
  resetGridModes();
  el.grid.innerHTML = "";
  el.empty.hidden = true;
  el.more.hidden = true;
  el.listTitle.textContent = name;
  el.count.textContent = "";
  chipEls();
  if (el.listHead) el.listHead.classList.add("cipai-head");
  const season = solarSeason(name);
  showSeasonFrontis(season, SOLAR_FRONTIS_NOTE[name] || ("四时 · " + SEASON_WORD[season]), "时");
  el.grid.appendChild(make("div", "loading-tip", "正在挑…"));

  const d = await fetch(
    "/api/solar_list?name=" + encodeURIComponent(name) + "&size=96"
  ).then((r) => r.json());
  if (seq !== viewSeq) return;
  el.grid.innerHTML = "";
  state.total = d.total || 0;
  (d.items || []).forEach((p) => el.grid.appendChild(cardEl(p)));
  el.count.textContent = state.total ? `共 ${Number(state.total).toLocaleString()} 首` : "这一节气，诗人写得少";
  if (!state.total) {
    el.grid.appendChild(make("div", "empty", "标题里没留下这个节气的句子。"));
  }
  state.loading = false;
  if (!fromRoute) setRouteHash("#solar=" + encodeURIComponent(name));
}

async function loadPairList() {
  hideWallBtn();
  state.mode = "pairs";
  state.genre = "并称";
  state.loading = true;
  el.imageryBar.hidden = true;
  resetGridModes();
  el.grid.classList.add("pairs-mode");
  el.grid.innerHTML = "";
  el.empty.hidden = true;
  el.more.hidden = true;
  el.listTitle.textContent = "诗人并称";
  el.count.textContent = "";
  chipEls();
  if (el.listHead) el.listHead.classList.add("pair-head");
  if (el.pairFrontis) {
    el.pairFrontisImg.src = "/mountains2-alpha.png";
    el.pairFrontis.hidden = false;
  }
  el.grid.appendChild(themeHub());
  el.grid.appendChild(make("div", "loading-tip", "正在点数…"));

  let d;
  try {
    d = await fetch("/api/pairs").then((r) => r.json());
  } catch (_) {
    el.grid.querySelectorAll(".loading-tip").forEach((n) => n.remove());
    return;
  }
  el.grid.querySelectorAll(".loading-tip").forEach((n) => n.remove());
  el.count.textContent = `${d.items.length} 组`;
  state.loading = false;

  (d.items || []).forEach((it) => {
    const c = make("button", "cipai-card pair-card");
    c.type = "button";
    c.appendChild(make("div", "pair-card-name", it.name));
    c.appendChild(make("div", "pair-card-mem", (it.members || []).join(" · ")));
    c.appendChild(make("div", "cipai-n", `${it.era} · ${it.note}`));
    c.onclick = () => openPair(it.name);
    el.grid.appendChild(c);
  });
  setRouteHash("#pairs");
}

async function loadTheme(name, fromRoute) {
  const seq = ++viewSeq;
  hideWallBtn();
  state.mode = "themework";
  state.genre = "主题";
  state.loading = true;
  el.imageryBar.hidden = true;
  resetGridModes();
  el.grid.innerHTML = "";
  el.empty.hidden = true;
  el.more.hidden = true;
  el.listTitle.textContent = name;
  el.count.textContent = "";
  chipEls();
  el.grid.appendChild(make("div", "loading-tip", "正在挑…"));

  const d = await fetch(
    "/api/theme_list?name=" + encodeURIComponent(name) + "&size=96"
  ).then((r) => r.json());
  if (seq !== viewSeq) return;
  el.grid.innerHTML = "";
  state.total = d.total || 0;
  (d.items || []).forEach((p) => el.grid.appendChild(cardEl(p)));
  el.count.textContent = `共 ${Number(state.total).toLocaleString()} 首`;
  state.loading = false;
  if (!fromRoute) setRouteHash("#theme=" + encodeURIComponent(name));
}

async function loadCipaiList() {
  hideWallBtn();
  state.mode = "cipai";
  state.genre = "宋词";
  state.loading = true;
  el.imageryBar.hidden = true;
  resetGridModes();
  el.grid.classList.add("cipai-mode");
  el.grid.innerHTML = "";
  el.empty.hidden = true;
  el.more.hidden = true;
  el.listTitle.textContent = "词牌";
  el.count.textContent = "";
  chipEls();
  if (el.listHead) el.listHead.classList.add("cipai-head");
  if (el.cipaiFrontis) {
    el.cipaiFrontis.classList.add("is-alpha");
    el.cipaiFrontisImg.src = "/scenes/frontis/songci.webp?v=247";
    el.cipaiFrontisCap.textContent = "一窗风雪";
    if (el.cipaiFrontisSeal) el.cipaiFrontisSeal.textContent = "词";
    el.cipaiFrontis.hidden = false;
  }
  el.grid.appendChild(make("div", "loading-tip", "正在数词牌…"));

  const d = await fetch("/api/cipai").then((r) => r.json());
  el.grid.innerHTML = "";
  el.grid.querySelectorAll(".loading-tip").forEach((n) => n.remove());
  el.count.textContent = `${d.items.length} 个词牌 · ${Number(d.total).toLocaleString()} 首`;
  state.loading = false;

  d.items.forEach((it) => {
    const c = make("button", "cipai-card");
    c.type = "button";
    c.appendChild(make("div", "cipai-name", it.name));
    c.appendChild(make("div", "cipai-n", `${Number(it.n).toLocaleString()} 首`));
    c.onclick = () => loadCipai(it.name);
    el.grid.appendChild(c);
  });

  const rest = (d.all_total || 0) - (d.total || 0);
  if (rest > 0) {
    const c = make("button", "cipai-card is-rest");
    c.type = "button";
    c.appendChild(make("div", "cipai-name", "其他"));
    c.appendChild(make("div", "cipai-n", `${Number(rest).toLocaleString()} 首`));
    c.onclick = () => {
      state.mode = "list";
      state.genre = "宋词";
      state.page = 1;
      chipEls();
      loadList(true);
    };
    el.grid.appendChild(c);
  }

  setRouteHash("#cipai");
}

async function loadCipai(name, page, append) {
  state.mode = "cipaiwork";
  page = page || 1;
  hideWallBtn();
  el.imageryBar.hidden = true;
  resetGridModes();
  el.grid.classList.add("cipai-work-mode");
  if (el.listHead) el.listHead.classList.add("cipai-head");
  el.empty.hidden = true;
  chipEls();

  if (!append) {
    cipaiState.page = 1;
    el.grid.innerHTML = "";
    if (el.cipaiFrontis) {
      el.cipaiFrontis.hidden = true;
      el.cipaiFrontis.classList.remove("is-alpha");
    }
    el.grid.appendChild(make("div", "loading-tip", `正在翻检「${name}」…`));
  }
  cipaiState.name = name;
  cipaiState.page = page;

  const qs = new URLSearchParams({ name, page, size: cipaiState.size });
  const d = await fetch("/api/cipai?" + qs.toString()).then((r) => r.json());
  el.grid.querySelectorAll(".loading-tip").forEach((n) => n.remove());

  cipaiState.total = d.total || 0;
  if (!append) {
    await ensureReaderScenes();
    const scene = firstSceneForItems(d.items);
    if (scene) {
      el.cipaiFrontisImg.src = scene.src;
      el.cipaiFrontisCap.textContent = "一曲新词";
    } else {
      el.cipaiFrontisImg.src = "/scenes/panel-window.jpg";
      el.cipaiFrontisCap.textContent = "一窗风雪";
    }
    if (el.cipaiFrontisSeal) el.cipaiFrontisSeal.textContent = "词";
    el.cipaiFrontis.hidden = false;
  }
  (d.items || []).forEach((p, i) => {
    const no = (page - 1) * cipaiState.size + i + 1;
    const line = (p.excerpt || "").replace(/[。！？，、；：]+$/, "");
    el.grid.appendChild(
      cardEl(p, {
        mod: "cipai-work",
        tag: `第 ${no} 首`,
        title: line || p.title,
        ex: false,
      })
    );
  });

  el.listTitle.textContent = `词牌「${name}」`;
  el.count.textContent = `共 ${Number(cipaiState.total).toLocaleString()} 首`;
  el.more.hidden = !(d.items && d.items.length) || page * cipaiState.size >= cipaiState.total;

  if (!cipaiState.total) {
    el.empty.textContent = "这个字下暂时没有翻到作品。";
    el.empty.hidden = false;
  }
  setRouteHash("#cipai=" + encodeURIComponent(name));
}

// ── 诗的地图 ───────────────────────────────────────────
// 十九处坐标按经纬度折算成百分比落在画布上（经 95–122°，纬 22.5–42°）。
// 底子是一张淡墨水卷：山在 HTML 层贴、水在 SVG 里画、塔船墙是生成的水墨素材，
// 地名点用 HTML 按钮叠在最上面，这样文字不会被 SVG 拉伸吃掉。
const PLACE_POS = {
  塞外: [10, 44],
  幽燕: [67, 22],
  长安: [45, 71],
  洛阳: [58, 60],
  巴蜀: [24, 80],
  三峡: [42, 82],
  襄阳: [55, 75],
  潇湘: [68, 86],
  金陵: [80, 67],
  齐鲁: [76, 38],
  江南: [84, 76],
  岭南: [76, 92],
  凉州: [22, 48],
  太原: [56, 33],
  汴京: [64, 53],
  桃源: [50, 84],
  江州: [64, 76],
  淮南: [74, 60],
  桂林: [52, 92],
};
// 地点页的小舆图：从诗地图同一张底子上裁出的十九块，跟着地名走。
const PLACE_SLUG = {
  塞外: "saiwai", 幽燕: "youyan", 长安: "changan", 洛阳: "luoyang",
  巴蜀: "bashu", 三峡: "sanxia", 襄阳: "xiangyang", 潇湘: "xiaoxiang",
  金陵: "jinling", 齐鲁: "qilu", 江南: "jiangnan", 岭南: "lingnan",
  凉州: "liangzhou", 太原: "taiyuan", 汴京: "bianjing", 桃源: "taoyuan",
  江州: "jiangzhou", 淮南: "huainan", 桂林: "guilin",
};
// 云电脑样稿 16 的写意舆图坐标：不按经纬，只按画面里十九处的方向。
// 十二处主点保留地名，七处次点只留墨点；鼠标悬停仍会出题注。
const LABEL_POS = {
  塞外: "left",
  幽燕: "top",
  长安: "bottom",
  洛阳: "top",
  巴蜀: "bottom",
  三峡: "left",
  襄阳: "left",
  潇湘: "left",
  金陵: "top",
  齐鲁: "left",
  江南: "left",
  岭南: "top",
};
const MINOR_PLACES = new Set(["凉州", "太原", "汴京", "桃源", "江州", "淮南", "桂林"]);

const MAP_SVG = `
<svg class="map-ink" viewBox="0 0 1000 520" preserveAspectRatio="none" aria-hidden="true">
  <defs>
    <filter id="inkWet" x="-25%" y="-60%" width="150%" height="220%">
      <feTurbulence type="fractalNoise" baseFrequency="0.013" numOctaves="3" seed="7" result="t"/>
      <feDisplacementMap in="SourceGraphic" in2="t" scale="7" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="2.4"/>
    </filter>
    <filter id="inkDry" x="-25%" y="-150%" width="150%" height="400%">
      <feTurbulence type="fractalNoise" baseFrequency="0.008 0.03" numOctaves="3" seed="3" result="warp"/>
      <feDisplacementMap in="SourceGraphic" in2="warp" scale="11" xChannelSelector="R" yChannelSelector="G" result="disp"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.006 0.26" numOctaves="2" seed="21" result="gr"/>
      <feColorMatrix in="gr" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  2.0 0 0 0 -0.42" result="a"/>
      <feComposite in="disp" in2="a" operator="in"/>
    </filter>
    <filter id="inkFine" x="-50%" y="-90%" width="200%" height="280%">
      <feTurbulence type="fractalNoise" baseFrequency="0.055" numOctaves="2" seed="19" result="t"/>
      <feDisplacementMap in="SourceGraphic" in2="t" scale="2.2" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
    <filter id="wash" x="-45%" y="-45%" width="190%" height="190%">
      <feTurbulence type="fractalNoise" baseFrequency="0.005" numOctaves="4" seed="12" result="t"/>
      <feDisplacementMap in="SourceGraphic" in2="t" scale="52" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feGaussianBlur in="d" stdDeviation="5"/>
    </filter>
    <filter id="mist" x="-40%" y="-120%" width="180%" height="340%">
      <feGaussianBlur stdDeviation="13"/>
    </filter>

    <radialGradient id="greenBlob"><stop offset="0" stop-color="#4F7361" stop-opacity=".22"/><stop offset=".6" stop-color="#4F7361" stop-opacity=".08"/><stop offset="1" stop-color="#4F7361" stop-opacity="0"/></radialGradient>
    <radialGradient id="warmBlob"><stop offset="0" stop-color="#9A7B4E" stop-opacity=".18"/><stop offset=".6" stop-color="#9A7B4E" stop-opacity=".06"/><stop offset="1" stop-color="#9A7B4E" stop-opacity="0"/></radialGradient>
    <linearGradient id="edgeGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#FFFFFF" stop-opacity="0"/>
      <stop offset=".045" stop-color="#FFFFFF" stop-opacity="1"/>
      <stop offset=".955" stop-color="#FFFFFF" stop-opacity="1"/>
      <stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/>
    </linearGradient>
    <mask id="edgeFade"><rect x="-40" y="-60" width="1100" height="560" fill="url(#edgeGrad)"/></mask>
  </defs>

  <g transform="matrix(1 0 0 1.2629 0 -0.83)">
    <ellipse cx="150" cy="60"  rx="300" ry="120" fill="url(#warmBlob)" filter="url(#wash)"/>
    <ellipse cx="880" cy="300" rx="260" ry="150" fill="url(#greenBlob)" filter="url(#wash)"/>
    <ellipse cx="640" cy="410" rx="250" ry="90"  fill="url(#greenBlob)" filter="url(#wash)" opacity=".7"/>

    <!-- 黄河：河西上折、河套东流 -->
    <g class="river" mask="url(#edgeFade)">
      <g filter="url(#mist)" opacity=".2">
        <path d="M 10,128 C 96,148 176,126 256,134 C 336,142 396,154 476,156 C 556,158 616,154 696,152 C 776,150 846,126 916,114 C 952,108 972,110 1000,114" fill="none" stroke="#6E8A7B" stroke-width="26"/>
      </g>
      <path d="M 10,128 C 96,148 176,126 256,134 C 336,142 396,154 476,156 C 556,158 616,154 696,152 C 776,150 846,126 916,114 C 952,108 972,110 1000,114" fill="none" stroke="#4A5F52" stroke-opacity=".14" stroke-width="12" filter="url(#inkWet)"/>
      <path d="M 10,128 C 96,148 176,126 256,134 C 336,142 396,154 476,156 C 556,158 616,154 696,152 C 776,150 846,126 916,114 C 952,108 972,110 1000,114" fill="none" stroke="#33443A" stroke-opacity=".78" stroke-width="6.2" filter="url(#inkDry)"/>
      <path d="M 12,134 C 98,154 178,132 258,140 C 338,148 398,160 478,162 C 558,164 618,160 698,158 C 778,156 848,132 918,120 C 954,114 974,116 1000,120" fill="none" stroke="#3E5044" stroke-opacity=".18" stroke-width="2.4" filter="url(#inkDry)"/>
    </g>

    <!-- 长江 -->
    <g class="river" mask="url(#edgeFade)">
      <g filter="url(#mist)" opacity=".2">
        <path d="M 10,298 C 96,308 176,280 276,278 C 376,276 436,290 536,286 C 636,282 716,262 806,254 C 876,248 936,242 1000,236" fill="none" stroke="#6E8A7B" stroke-width="26"/>
      </g>
      <path d="M 10,298 C 96,308 176,280 276,278 C 376,276 436,290 536,286 C 636,282 716,262 806,254 C 876,248 936,242 1000,236" fill="none" stroke="#4A5F52" stroke-opacity=".14" stroke-width="12" filter="url(#inkWet)"/>
      <path d="M 10,298 C 96,308 176,280 276,278 C 376,276 436,290 536,286 C 636,282 716,262 806,254 C 876,248 936,242 1000,236" fill="none" stroke="#33443A" stroke-opacity=".78" stroke-width="6.2" filter="url(#inkDry)"/>
      <path d="M 12,304 C 98,314 178,286 278,284 C 378,282 438,296 538,292 C 638,288 718,268 808,260 C 878,254 938,248 1000,242" fill="none" stroke="#3E5044" stroke-opacity=".18" stroke-width="2.4" filter="url(#inkDry)"/>
    </g>

    <text x="40" y="122" font-size="8.5" fill="#8C9A90" fill-opacity=".8" stroke="#FDF9F0" stroke-width="2.6" stroke-opacity=".85" paint-order="stroke" letter-spacing="4" font-family="serif">黄河</text>
    <text x="38" y="276" font-size="8.5" fill="#8C9A90" fill-opacity=".8" stroke="#FDF9F0" stroke-width="2.6" stroke-opacity=".85" paint-order="stroke" letter-spacing="4" font-family="serif">长江</text>

    <!-- 四条支流：渭、汉、淮、岷 -->
    <g filter="url(#inkFine)" fill="none" stroke="#3E5044" stroke-opacity=".12" stroke-width="1.2" stroke-linecap="round">
      <path d="M 420,238 C 448,230 474,214 496,190"/>
      <path d="M 516,268 C 548,273 578,269 604,258"/>
      <path d="M 786,208 C 810,216 832,222 856,224"/>
      <path d="M 306,266 C 330,276 356,284 380,288"/>
    </g>

    <!-- 远帆 -->
    <g transform="translate(722,256)" filter="url(#inkFine)" fill="none" stroke="#2E3A33" stroke-linecap="round">
      <path d="M -9,0 C -6,3.4 6,3.4 9,0" stroke-opacity=".20" stroke-width="1.1"/>
      <path d="M 0,0 L 0,-14" stroke-opacity=".18" stroke-width=".9"/>
      <path d="M 1,-13 C 5.5,-10 6.5,-5 5,-1" stroke-opacity=".14" stroke-width=".9"/>
      <path d="M -12,6 C -4,8 4,8 12,5" stroke-opacity=".07" stroke-width=".9"/>
    </g>

    <!-- 东南海 -->
    <g filter="url(#inkFine)" fill="none" stroke="#3E5044" stroke-linecap="round">
      <g stroke-opacity=".11" stroke-width="1.1">
        <path d="M 838,368 q 8,4 16,0 q 8,-4 16,0"/>
        <path d="M 872,380 q 8,4 16,0 q 8,-4 16,0"/>
        <path d="M 906,368 q 8,4 16,0 q 8,-4 16,0"/>
        <path d="M 838,398 q 8,4 16,0 q 8,-4 16,0"/>
        <path d="M 872,410 q 8,4 16,0 q 8,-4 16,0"/>
        <path d="M 902,396 q 8,4 16,0 q 8,-4 16,0"/>
        <path d="M 936,386 q 8,4 16,0 q 8,-4 16,0"/>
        <path d="M 862,428 q 8,4 16,0 q 8,-4 16,0"/>
        <path d="M 928,414 q 8,4 16,0 q 8,-4 16,0"/>
      </g>
      <g stroke-opacity=".07" stroke-width="1">
        <path d="M 890,446 q 9,4 18,0 q 9,-4 18,0"/>
        <path d="M 946,440 q 9,4 18,0 q 9,-4 18,0"/>
      </g>
    </g>

    <!-- 飞白墨点 -->
    <g fill="#2E3A33">
      <circle cx="166" cy="220" r="2.2" opacity=".14"/>
      <circle cx="232" cy="258" r="1.2" opacity=".10"/>
      <circle cx="464" cy="318" r="1.8" opacity=".10"/>
      <circle cx="906" cy="326" r="2"   opacity=".10"/>
      <circle cx="700" cy="402" r="1.5" opacity=".09"/>
      <circle cx="348" cy="176" r="1.3" opacity=".10"/>
      <circle cx="830" cy="210" r="1.7" opacity=".09"/>
      <circle cx="126" cy="330" r="1.1" opacity=".08"/>
    </g>
  </g>
</svg>`;

// 雁阵单独一层，动起来只重绘这几只鸟，不带着整幅山水一起算
// 外面再套一层做浅景深：鼠标在画上移动时，鸟比山走得快一点
const MAP_GEESE = `
<div class="map-geese-shift" aria-hidden="true">
<svg class="map-geese-layer" viewBox="0 0 1000 520" preserveAspectRatio="none" aria-hidden="true">
  <g class="map-geese">
    <g transform="translate(0,124)">
      <path d="M 0,0 q 3.4,-3 6.8,0 q 3.4,-3 6.8,0"/>
      <path d="M -15,5 q 3.1,-2.7 6.2,0 q 3.1,-2.7 6.2,0"/>
      <path d="M 15,5 q 3.1,-2.7 6.2,0 q 3.1,-2.7 6.2,0"/>
      <path d="M -31,10 q 2.9,-2.5 5.8,0 q 2.9,-2.5 5.8,0"/>
      <path d="M 31,10 q 2.9,-2.5 5.8,0 q 2.9,-2.5 5.8,0"/>
    </g>
  </g>
</svg>
</div>`;

// 云电脑样稿 16 的河面：黄河、长江各三遍墨带，只做毛边，不描主路径。
const MAP_SVG_INK = `
<svg class="map-ink" viewBox="0 0 1096 620" preserveAspectRatio="none" aria-hidden="true">
  <defs>
    <filter id="inkEdge" x="-20%" y="-20%" width="140%" height="140%">
      <feTurbulence type="fractalNoise" baseFrequency="0.028 0.075" numOctaves="2" seed="8" result="noise"/>
      <feDisplacementMap in="SourceGraphic" in2="noise" scale="6" xChannelSelector="R" yChannelSelector="G"/>
      <feGaussianBlur stdDeviation=".35"/>
    </filter>
    <path id="huang" d="M44 318C126 300 188 266 254 274C320 282 350 320 406 328C464 336 506 316 554 324C608 333 644 354 702 348C760 342 804 318 864 328C918 336 972 350 1050 352"/>
    <path id="yangtze" d="M168 494C236 468 292 486 350 500C408 514 446 498 502 502C558 506 596 520 650 510C704 500 748 482 804 492C860 502 902 488 956 478C1002 470 1038 480 1078 474"/>
  </defs>
  <g fill="none" stroke-linecap="round" filter="url(#inkEdge)">
    <use href="#huang" stroke="#8F6245" stroke-width="22" opacity=".12"/>
    <use href="#huang" stroke="#8F6245" stroke-width="15" opacity=".055"/>
    <use href="#huang" stroke="#8F6245" stroke-width="10" opacity=".20"/>
    <use href="#huang" stroke="#8F6245" stroke-width="5.2" opacity=".36"/>

    <use href="#yangtze" stroke="#5E7C7A" stroke-width="20" opacity=".11"/>
    <use href="#yangtze" stroke="#5E7C7A" stroke-width="14" opacity=".05"/>
    <use href="#yangtze" stroke="#5E7C7A" stroke-width="9" opacity=".18"/>
    <use href="#yangtze" stroke="#5E7C7A" stroke-width="4.8" opacity=".34"/>
  </g>
</svg>`;

// 墨块景物：云电脑样稿 16 的山、舟、雁、塔、墙、竹、柳、钟。
// 全部是 PNG，不再在这张地图上手画 SVG 小景，也不加网格/山脊/海岸线。
const MAP_SCENE = `
<div class="map-mountains" aria-hidden="true">
  <img class="map-mtn mtn1" src="mountains2-alpha.png" alt="">
  <img class="map-mtn mtn2" src="map-mtn.png" alt="">
  <img class="map-mtn mtn3" src="map-mtn.png" alt="">
  <img class="map-mtn mtn4" src="map-mtn.png" alt="">
  <img class="map-mtn mtn5" src="map-mtn.png" alt="">
  <img class="map-mtn mtn6" src="mountains-alpha.png" alt="">
  <img class="map-mtn mtn7" src="map-mtn.png" alt="">
  <img class="map-mtn mtn8" src="map-mtn.png" alt="">
</div>
<img class="map-boat" src="map-boat.png" alt="">
<img class="map-tower" src="tower.png" alt="">
<img class="map-wall" src="wall.png" alt="">
<img class="map-yi map-bamboo" src="map-bamboo.png" alt="">
<img class="map-yi map-willow" src="map-willow.png" alt="">
<img class="map-yi map-bell" src="map-bell.png" alt="">
<img class="map-geese-img" src="map-geese.png" alt="">
`;

// 米点山水：在云山带上撒一层细墨点，让山有层次
function sprinkleMist(svg) {
  if (!svg) return;
  const root = svg.querySelector("g");
  if (!root) return;
  const NS = "http://www.w3.org/2000/svg";
  const g = document.createElementNS(NS, "g");
  g.setAttribute("filter", "url(#inkFine)");
  g.setAttribute("fill", "#2E3A33");
  const zones = [
    [196, 112, 240, 58, 74, 0.062], [628, 98, 262, 52, 74, 0.056], [884, 120, 196, 56, 52, 0.05],
    [452, 229, 150, 34, 46, 0.056], [846, 379, 150, 30, 42, 0.05], [286, 301, 120, 36, 34, 0.046],
    [700, 340, 150, 40, 26, 0.038],
  ];
  let seed = 20261130;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff), seed / 0x7fffffff);
  zones.forEach(([cx, cy, rx, ry, n, op]) => {
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2;
      const r = Math.sqrt(rnd());
      const c = document.createElementNS(NS, "circle");
      c.setAttribute("cx", (cx + Math.cos(a) * rx * r).toFixed(1));
      c.setAttribute("cy", (cy + Math.sin(a) * ry * r).toFixed(1));
      c.setAttribute("r", (0.7 + rnd() * 1.6).toFixed(2));
      c.setAttribute("opacity", (op * (1 - r * 0.6)).toFixed(3));
      g.appendChild(c);
    }
  });
  root.appendChild(g);
}

function placeLevel(n) {
  return n >= 3000 ? 1 : n >= 1000 ? 2 : 3;
}

async function loadMap() {
  hideWallBtn();
  state.mode = "map";
  state.q = "";
  el.q.value = "";
  el.clear.classList.remove("on");
  el.imageryBar.hidden = true;
  resetGridModes();
  el.grid.classList.add("map-mode");
  el.grid.innerHTML = "";
  el.empty.hidden = true;
  el.more.hidden = true;
  el.listTitle.textContent = "";
  el.count.textContent = "";
  chipEls();
  el.grid.appendChild(make("div", "loading-tip", "正在化墨…"));

  const d = await fetch("/api/place").then((r) => r.json());
  const trail = readInkTrail();
  const trailIds = trail.map((x) => x.id).filter(Boolean);
  const readData = trailIds.length
    ? await fetch("/api/read_places?ids=" + encodeURIComponent(trailIds.join(",")))
        .then((r) => r.json())
        .catch(() => ({ items: [] }))
    : { items: [] };
  el.grid.innerHTML = "";
  if (d.pending) {
    el.grid.appendChild(make("div", "loading-tip", "地图还在晕染，过一会儿再来看。"));
    return;
  }

  const items = d.items || [];
  const focusItem = mapFocusPlace ? items.find((x) => x.name === mapFocusPlace) : null;
  const focusLabel = mapFocusLabel;
  mapFocusPlace = "";
  mapFocusLabel = "";
  const hit = items.reduce((s, x) => s + x.n, 0);
  let lastPlace = "";
  let foot = [];
  try {
    lastPlace = localStorage.getItem("shiyu.place") || "";
    foot = JSON.parse(localStorage.getItem("shiyu.foot") || "[]");
  } catch (_) {
    foot = [];
  }
  const wrap = make("div", "map-wrap");
  wrap.insertAdjacentHTML(
    "beforeend",
    '<span class="map-cn tl" style="left:16px;top:16px"></span>' +
      '<span class="map-cn tr" style="right:16px;top:16px"></span>' +
      '<span class="map-cn bl" style="left:16px;bottom:16px"></span>' +
      '<span class="map-cn br" style="right:16px;bottom:16px"></span>'
  );
  const head = make("div", "map-head");
  head.appendChild(make("div", "map-title", "诗的地图"));
  const mapSub = make(
    "div",
    "map-sub",
    `${items.length} 处诗人反复写到的地方 · ${Number(hit).toLocaleString()} 次落笔`
  );
  if (focusItem && focusLabel) {
    const where = focusLabel === focusItem.name ? focusLabel : `${focusLabel} · ${focusItem.name}`;
    mapSub.appendChild(make("span", "map-focus-note", ` · ${where}`));
  }
  head.appendChild(mapSub);
  wrap.appendChild(head);

  const stage = make("div", "map-stage");
  stage.innerHTML = MAP_SVG_INK;
  // 墨块山、舟、雁、洛阳塔、江南墙柳：全部贴着纸面，不画结构线。
  stage.insertAdjacentHTML("beforeend", MAP_SCENE);
  let i = 0;
  items.forEach((it) => {
    const pos = PLACE_POS[it.name];
    if (!pos) return;
    const lp = LABEL_POS[it.name];
    const minor = MINOR_PLACES.has(it.name);
    const b = make(
      "button",
      "map-pt lv" + placeLevel(it.n) + (minor ? " is-minor" : " is-major label-" + lp)
    );
    b.type = "button";
    b.style.left = pos[0] + "%";
    b.style.top = pos[1] + "%";
    b.style.animationDelay = (0.055 + 0.045 * i++).toFixed(2) + "s";
    b.appendChild(make("span", "map-dot"));
    const lab = make("span", "map-label");
    const nameEl = make("span", "map-pt-name", it.name);
    // 写得最多的三处，名字边上一枚小朱印；只做视觉落款，不增加点击面积
    if (it.n >= 3000) {
      const seal = make("span", "map-name-seal", it.name.slice(-1));
      seal.setAttribute("aria-hidden", "true");
      nameEl.appendChild(seal);
    }
    lab.appendChild(nameEl);
    lab.appendChild(make("span", "map-pt-n", Number(it.n).toLocaleString() + " 首"));
    b.appendChild(lab);
    b.dataset.line = it.line || "";
    b.dataset.voices = (it.voices || []).join("|");
    b.dataset.dyn = JSON.stringify(it.dyn || {});
    b.dataset.key = it.name;
    b.title = `${it.name} · ${Number(it.n).toLocaleString()} 首`;
    if (focusItem && it.name === focusItem.name) b.classList.add("focus-on");
    if (it.name === lastPlace) b.classList.add("warm");
    if (foot.indexOf(it.name) >= 0) b.classList.add("foot");
    // 先让墨点洇开一小圈，再走
    b.onclick = () => {
      if (roadOn) {
        roadPick(it.name, b);
        return;
      }
      if (b.classList.contains("tapping")) return;
      b.classList.add("tapping");
      try {
        localStorage.setItem("shiyu.place", it.name);
        const f = JSON.parse(localStorage.getItem("shiyu.foot") || "[]");
        if (f.indexOf(it.name) < 0) {
          f.push(it.name);
          localStorage.setItem("shiyu.foot", JSON.stringify(f));
        }
      } catch (_) {}
      setTimeout(() => loadPlace(it.name), 250);
    };
    stage.appendChild(b);
  });
  // 读迹入舆图：读过的诗按地点落一枚极小的朱印，悬停才出诗题。
  const readPlaces = new Map((readData.items || []).map((x) => [Number(x.id), x.places || []]));
  const readLayer = make("div", "map-read-layer");
  const readBuckets = {};
  const routePoints = [];
  let readCount = 0;
  trail.forEach((it) => {
    const places = readPlaces.get(Number(it.id)) || [];
    const place = places.find((name) => PLACE_POS[name]);
    if (!place) return;
    const pos = PLACE_POS[place];
    if (!routePoints.length || routePoints[routePoints.length - 1].place !== place) {
      routePoints.push({ place, pos });
    }
    const n = (readBuckets[place] = (readBuckets[place] || 0) + 1);
    const a = n * 2.39996;
    const radius = 8 + (n % 3) * 3;
    const s = make("button", "map-read-seal");
    s.type = "button";
    s.style.left = pos[0] + "%";
    s.style.top = pos[1] + "%";
    s.style.setProperty("--read-x", Math.cos(a) * radius + "px");
    s.style.setProperty("--read-y", Math.sin(a) * radius + "px");
    s.dataset.place = place;
    s.dataset.title = `${it.title || "无题"}${it.author ? " · " + it.author : ""}`;
    s.title = `《${it.title || "无题"}》${it.author ? " · " + it.author : ""}`;
    s.setAttribute("aria-label", `读《${it.title || "无题"}》，${place}`);
    s.onclick = (e) => {
      e.stopPropagation();
      openPoem(it.id, true);
    };
    readLayer.appendChild(s);
    readCount++;
  });
  // 读迹落墨：不再画线。按先后在每个地点落一滴墨，墨散后朱印才钤下。
  const route = routePoints.slice().reverse();
  const reduceMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const readSeals = Array.from(readLayer.querySelectorAll(".map-read-seal"));
  const routeSeals = route.map((p, seq) => ({
    seq,
    seals: readSeals.filter((s) => s.dataset.place === p.place),
  }));
  let dropLayer = null;
  let playInkTrail = null;
  let dropTimer = 0;

  // 墨未散尽前，朱印不出现；先让纸面空着，等墨气退去。
  if (!reduceMotion) {
    routeSeals.forEach(({ seals }) => {
      seals.forEach((seal) => seal.classList.add("is-seal-pending"));
    });
  }

  if (route.length && !reduceMotion) {
    dropLayer = make("div", "map-ink-trail-layer");
    playInkTrail = () => {
      if (!dropLayer) return;
      clearTimeout(dropTimer);
      // 重看时，先让上一轮的朱印退回纸里。
      routeSeals.forEach(({ seals }) => {
        seals.forEach((seal) => {
          seal.classList.remove("is-seal-in");
          seal.classList.add("is-seal-pending");
        });
      });
      dropLayer.innerHTML = "";
      stage.classList.remove("is-dropping");
      // 重看时先清掉上一轮，再让第一滴从纸面重新落下。
      void dropLayer.offsetWidth;
      route.forEach((p, seq) => {
        const wash = make("span", "map-ink-wash");
        wash.style.left = p.pos[0] + "%";
        wash.style.top = p.pos[1] + "%";
        wash.style.setProperty("--drop-delay", (seq * 0.55).toFixed(2) + "s");
        wash.style.setProperty("--drop-rot", ((seq * 37) % 80 - 40) + "deg");
        wash.style.setProperty("--drop-scale", (0.94 + (seq % 3) * 0.08).toFixed(2));
        wash.setAttribute("aria-hidden", "true");
        dropLayer.appendChild(wash);
      });
      stage.classList.add("is-dropping");
      // 墨快散尽时，才把这一处的朱印按下去；印比墨多留一会儿。
      routeSeals.forEach(({ seq, seals }) => {
        seals.forEach((seal) => {
          seal.style.setProperty("--seal-delay", (seq * 0.55 + 1.62).toFixed(2) + "s");
        });
      });
      void readLayer.offsetWidth;
      routeSeals.forEach(({ seals }) => {
        seals.forEach((seal) => {
          seal.classList.remove("is-seal-pending");
          seal.classList.add("is-seal-in");
          seal.addEventListener(
            "animationend",
            () => seal.classList.remove("is-seal-in"),
            { once: true }
          );
        });
      });
      const total = 550 * (route.length - 1) + 1800 + 520;
      dropTimer = setTimeout(() => {
        if (!dropLayer) return;
        dropLayer.innerHTML = "";
        stage.classList.remove("is-dropping");
      }, total);
    };
    stage.appendChild(dropLayer);
  }

  stage.appendChild(readLayer);
  if (readCount) {
    const legend = make("div", "map-read-legend");
    legend.appendChild(make("span", "map-read-legend-k", "读迹"));
    legend.appendChild(make("span", "map-read-legend-n", `${readCount} 枚朱印`));
    if (playInkTrail) {
      const dropB = make("button", "map-read-drop-b", "重看行迹");
      dropB.type = "button";
      dropB.title = "重看读迹落墨";
      dropB.onclick = (e) => {
        e.stopPropagation();
        playInkTrail();
      };
      legend.appendChild(dropB);
    }
    stage.appendChild(legend);
  }
  if (playInkTrail) setTimeout(playInkTrail, 700);
  // 上次看过的那处留一点余温，过一会儿再归位
  if (lastPlace) {
    setTimeout(() => {
      stage.querySelectorAll(".map-pt.warm").forEach((n) => n.classList.remove("warm"));
    }, 2800);
  }

  // 唐 / 宋：同一张画，换一个朝代，墨点按那一朝的数量重排大小
  const dynBar = make("div", "map-dyn");
  const dynKinds = ["全", "唐", "宋"];
  const dynPts = Array.from(stage.querySelectorAll(".map-pt"));
  const applyDyn = (k) => {
    dynPts.forEach((n) => {
      const it = items.find((x) => x.name === n.dataset.key);
      if (!it) return;
      const v = k === "全" ? Number(it.n) : Number((it.dyn || {})[k] || 0);
      n.classList.remove("lv1", "lv2", "lv3");
      n.classList.add("lv" + placeLevel(v));
      n.classList.toggle("dyn-off", k !== "全" && !v);
      const num = n.querySelector(".map-pt-n");
      if (num) num.textContent = Number(v).toLocaleString() + " 首";
    });
  };
  const dynBtns = dynKinds.map((k) => {
    const x = make("button", "map-dyn-b" + (k === "全" ? " on" : ""), k);
    x.type = "button";
    x.onclick = () => {
      dynBtns.forEach((y) => y.classList.toggle("on", y === x));
      applyDyn(k);
    };
    dynBar.appendChild(x);
    return x;
  });
  head.appendChild(dynBar);

  // 诗路：依次点两处，看谁两地都写过
  let roadOn = false;
  let roadFrom = null;
  const roadB = make("button", "map-dyn-b map-road-b", "诗路");
  roadB.type = "button";
  roadB.title = "点两处，看谁两地都写过";
  roadB.onclick = () => {
    if (roadOn) exitRoad();
    else enterRoad();
  };
  dynBar.appendChild(roadB);

  const readB = make("button", "map-dyn-b map-read-b" + (readCount ? " on" : ""), "读迹");
  readB.type = "button";
  readB.title = readCount ? "收放我的读迹朱印" : "还没有读迹";
  readB.disabled = !readCount;
  readB.onclick = () => {
    readB.classList.toggle("on");
    readLayer.classList.toggle("is-off", !readB.classList.contains("on"));
  };
  dynBar.appendChild(readB);

  function enterRoad() {
    roadOn = true;
    roadB.classList.add("on");
    stage.classList.add("roading");
    clearTimeout(capTimer);
    clearTimeout(voiceTimer);
    caption.classList.add("on");
    caption.classList.remove("voices");
    captionT.textContent = "依次点两处";
    captionV.textContent = "";
  }

  function exitRoad() {
    roadOn = false;
    roadFrom = null;
    roadB.classList.remove("on");
    stage.classList.remove("roading");
    stage.querySelectorAll(".map-pt.from").forEach((n) => n.classList.remove("from"));
    const svg = stage.querySelector(".road-svg");
    if (svg) svg.remove();
    const p = wrap.querySelector(".road-panel");
    if (p) p.remove();
    caption.classList.remove("on", "voices");
    captionT.textContent = "停在某一处，看它写过什么";
    captionV.textContent = "";
  }

  function drawRoad(a, b) {
    const old = stage.querySelector(".road-svg");
    if (old) old.remove();
    const sr = stage.getBoundingClientRect();
    if (!sr.width || !sr.height) return;
    // 端点落在墨点上，不是整块按钮（文字会让中心偏下）
    const pa = (a.querySelector(".map-dot") || a).getBoundingClientRect();
    const pb = (b.querySelector(".map-dot") || b).getBoundingClientRect();
    const px = (r) => (((r.left + r.width / 2 - sr.left) / sr.width) * 100).toFixed(2);
    const py = (r) => (((r.top + r.height / 2 - sr.top) / sr.height) * 100).toFixed(2);
    const x1 = px(pa);
    const y1 = py(pa);
    const x2 = px(pb);
    const y2 = py(pb);
    const mx = ((+x1 + +x2) / 2).toFixed(2);
    const lift = Math.min(8.5, Math.abs(+x2 - +x1) * 0.11 + 2.2);
    const cy = Math.max(1.5, Math.min(+y1, +y2) - lift).toFixed(2);
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "road-svg");
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("preserveAspectRatio", "none");
    svg.innerHTML =
      `<path d="M${x1} ${y1} Q${mx} ${cy} ${x2} ${y2}" fill="none" stroke="#B4694F" stroke-width="1" ` +
      `stroke-dasharray="3 3.5" stroke-linecap="round" vector-effect="non-scaling-stroke" opacity=".5"/>` +
      `<circle cx="${x1}" cy="${y1}" r="1.15" fill="#B4694F" opacity=".62"/>` +
      `<circle cx="${x2}" cy="${y2}" r="1.15" fill="#B4694F" opacity=".62"/>`;
    stage.appendChild(svg);
  }

  function roadPick(name, btn) {
    if (!roadFrom) {
      roadFrom = { name, btn };
      btn.classList.add("from");
      captionT.textContent = name + " · 再点一处";
      return;
    }
    if (roadFrom.name === name) {
      roadFrom.btn.classList.remove("from");
      roadFrom = null;
      captionT.textContent = "依次点两处";
      const svg = stage.querySelector(".road-svg");
      if (svg) svg.remove();
      const old = wrap.querySelector(".road-panel");
      if (old) old.remove();
      return;
    }
    const a = roadFrom;
    drawRoad(a.btn, btn);
    captionT.textContent = a.name + " — " + name + "，找一找";
    fetch("/api/road?a=" + encodeURIComponent(a.name) + "&b=" + encodeURIComponent(name))
      .then((r) => r.json())
      .then((d) => {
        captionT.textContent = a.name + " — " + name;
        renderRoad(d);
      })
      .catch(() => {
        captionT.textContent = "这一条没找着";
      });
  }

  function renderRoad(d) {
    const old = wrap.querySelector(".road-panel");
    if (old) old.remove();
    const p = make("div", "road-panel");
    if (!d || !d.total) {
      p.appendChild(make("div", "road-empty", "这两处，竟没有人同时写过。"));
      wrap.appendChild(p);
      return;
    }
    p.appendChild(make("div", "road-k", `${d.a} — ${d.b} · ${d.total} 位诗人，两地都写过`));
    const box = make("div", "road-list");
    (d.items || []).forEach((it) => {
      const b = make("button", "road-a");
      b.type = "button";
      b.innerHTML = `<b>${it.author}</b><span>${it.a} / ${it.b}</span>`;
      b.title = `${it.author}：${d.a} ${it.a} 首 · ${d.b} ${it.b} 首`;
      b.onclick = () => {
        exitRoad();
        openAuthor(it.author);
      };
      box.appendChild(b);
    });
    p.appendChild(box);
    wrap.appendChild(p);
  }

  // 标题行右端那行题注
  const caption = make("div", "map-caption");
  const captionT = make("span", "map-caption-t", "停在某一处，看它写过什么");
  const captionV = make("span", "map-caption-v", "");
  caption.appendChild(captionT);
  caption.appendChild(captionV);
  head.appendChild(caption);

  let capTimer = 0;
  let voiceTimer = 0;

  // 鼠标落在某一点上时，其余各点淡下去，先看清这一处
  stage.addEventListener("mouseover", (e) => {
    if (roadOn) return;
    const b = e.target.closest(".map-pt");
    if (!b) return;
    stage.classList.add("focusing");
    clearTimeout(capTimer);
    clearTimeout(voiceTimer);
    const nm = b.dataset.key || b.querySelector(".map-pt-name").textContent;
    const ln = b.dataset.line;
    captionT.textContent = ln ? `${nm} · ${ln}` : nm;
    caption.classList.add("on");
    caption.classList.remove("voices");
    captionV.textContent = "";
    // 多停一会儿，才告诉你是哪几个人写的
    const vs = (b.dataset.voices || "").split("|").filter(Boolean);
    if (vs.length) {
      voiceTimer = setTimeout(() => {
        captionV.textContent = vs.join("、");
        caption.classList.add("voices");
      }, 780);
    }
  });
  stage.addEventListener("mouseout", (e) => {
    if (roadOn) return;
    if (!e.target.closest(".map-pt")) return;
    clearTimeout(voiceTimer);
    stage.classList.remove("focusing");
    // 留一口气，让那句诗读完再走
    capTimer = setTimeout(() => {
      captionT.textContent = "停在某一处，看它写过什么";
      captionV.textContent = "";
      caption.classList.remove("on", "voices");
    }, 2200);
  });

  // 浅景深：鼠标在画上走，山往反方向轻轻挪，鸟跟得稍快一点
  let rafId = 0;
  stage.addEventListener("mousemove", (e) => {
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      const r = stage.getBoundingClientRect();
      stage.style.setProperty("--mx", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
      stage.style.setProperty("--my", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
    });
  });
  stage.addEventListener("mouseleave", () => {
    stage.style.setProperty("--mx", 0);
    stage.style.setProperty("--my", 0);
  });

  // 今日一签：每天换一处，写在左上那片天上
  const now = new Date();
  const seed = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
  const daily = items[seed % items.length];
  if (daily) {
    const d = make("button", "map-daily");
    d.type = "button";
    d.innerHTML = `<span class="map-daily-k">今日</span><span class="map-daily-n">${daily.name}</span>`;
    d.title = `今天不妨去 ${daily.name} 看看`;
    d.onclick = () => loadPlace(daily.name);
    stage.appendChild(d);
  }

  stage.appendChild(make("div", "map-seal", "诗屿"));
  stage.appendChild(make("div", "map-colophon", "山河入卷"));
  const stageScroll = make("div", "map-scroll");
  stageScroll.appendChild(stage);
  wrap.appendChild(stageScroll);
  wrap.appendChild(make("div", "map-scroll-hint", "← 左右拖动 · 看全图 →"));

  // 七处次点平时只露墨点，名字收在卷末，像一条题名；点名字也能进那一处
  const minorItems = Array.from(MINOR_PLACES)
    .map((name) => items.find((it) => it.name === name))
    .filter(Boolean);
  if (minorItems.length) {
    const idx = make("div", "map-minor-index");
    idx.appendChild(make("span", "map-minor-k", "另七处"));
    const stripByName = new Map();
    const lightMinor = (name, on) => {
      const pt = Array.from(stage.querySelectorAll(".map-pt"))
        .find((n) => n.dataset.key === name);
      if (pt) pt.classList.toggle("minor-glow", on);
    };
    minorItems.forEach((it, k) => {
      if (k) idx.appendChild(make("span", "map-minor-sep", "·"));
      const b = make("button", "map-minor-b", it.name);
      b.type = "button";
      b.dataset.key = it.name;
      b.title = `${it.name} · ${Number(it.n).toLocaleString()} 首`;
      b.addEventListener("mouseenter", () => lightMinor(it.name, true));
      b.addEventListener("mouseleave", () => lightMinor(it.name, false));
      b.addEventListener("focus", () => lightMinor(it.name, true));
      b.addEventListener("blur", () => lightMinor(it.name, false));
      b.onclick = () => loadPlace(it.name);
      stripByName.set(it.name, b);
      idx.appendChild(b);
    });
    // 反过来：鼠标停在地图的次点（或键盘聚焦）上，卷末对应题名也浮起
    minorItems.forEach((it) => {
      const pt = Array.from(stage.querySelectorAll(".map-pt"))
        .find((n) => n.dataset.key === it.name);
      if (!pt) return;
      const lightStrip = (on) => {
        const b = stripByName.get(it.name);
        if (b) b.classList.toggle("minor-on", on);
      };
      pt.addEventListener("mouseenter", () => lightStrip(true));
      pt.addEventListener("mouseleave", () => lightStrip(false));
      pt.addEventListener("focus", () => lightStrip(true));
      pt.addEventListener("blur", () => lightStrip(false));
    });
    wrap.appendChild(idx);
  }

  const focusBtn = focusItem
    ? Array.from(stage.querySelectorAll(".map-pt")).find((n) => n.dataset.key === focusItem.name)
    : null;
  el.grid.appendChild(wrap);
  requestAnimationFrame(() => {
    if (focusBtn && stageScroll.scrollWidth > stageScroll.clientWidth + 8) {
      const left = focusBtn.offsetLeft + focusBtn.offsetWidth / 2 - stageScroll.clientWidth / 2;
      stageScroll.scrollLeft = Math.max(0, Math.min(stageScroll.scrollWidth - stageScroll.clientWidth, left));
    } else if (stageScroll.scrollWidth > stageScroll.clientWidth + 8) {
      stageScroll.scrollLeft = (stageScroll.scrollWidth - stageScroll.clientWidth) * 0.36;
    }
  });
  setRouteHash("#place");
  // 从页首进入，先看见「地图」与题名，再向下展开舆图
  window.scrollTo({ top: 0, behavior: "smooth" });
}

const placeState = { name: "", page: 1, size: 36, total: 0 };

// 一地两朝：同一个地方，唐人与宋人各写下什么
function duoEl(d) {
  const box = make("div", "duo");
  const cols = [
    ["tang", "唐人的" + d.name],
    ["song", "宋人的" + d.name],
  ];
  cols.forEach(([k, label]) => {
    const col = make("div", "duo-col");
    col.appendChild(make("div", "duo-k", label));
    const arr = d[k] || [];
    if (!arr.length) col.appendChild(make("div", "duo-empty", "这一朝没留下句子"));
    arr.forEach((p) => {
      const line = make("div", "duo-line", p.excerpt);
      line.onclick = () => openPoem(p.id);
      col.appendChild(line);
      col.appendChild(make("div", "duo-by", `${p.author}《${p.title}》`));
    });
    box.appendChild(col);
  });
  return box;
}

async function loadPlace(name, page, append) {
  state.mode = "place";
  page = page || 1;
  state.loading = true;
  hideWallBtn();
  el.imageryBar.hidden = true;
  resetGridModes();
  el.grid.classList.add("place-mode");
  if (el.listHead) el.listHead.classList.add("place-head");
  el.empty.hidden = true;
  chipEls();

  if (!append) {
    placeState.page = 1;
    el.grid.innerHTML = "";
    el.grid.appendChild(make("div", "loading-tip", `正在翻检「${name}」…`));
  }
  placeState.name = name;
  placeState.page = page;

  const qs = new URLSearchParams({ name, page, size: placeState.size });
  const wantDuo = page === 1;
  const d = await fetch("/api/place?" + qs.toString()).then((r) => r.json());
  let duo = null;
  if (wantDuo) {
    duo = await fetch("/api/place_duo?name=" + encodeURIComponent(name))
      .then((r) => r.json())
      .catch(() => null);
  }
  el.grid.querySelectorAll(".loading-tip").forEach((n) => n.remove());
  state.loading = false;

  placeState.total = d.total || 0;
  if (!append) {
    const slug = PLACE_SLUG[name];
    if (slug && el.placeFrontis) {
      el.placeFrontisImg.src = `/scenes/place-frontis/${slug}.webp?v=247`;
      el.placeFrontisCap.textContent = `${name} · 地景一隅`;
      el.placeFrontis.hidden = false;
    } else if (el.placeFrontis) {
      el.placeFrontis.hidden = true;
    }
    if (slug && el.placeHeadScroll) {
      el.placeHeadScroll.src = `/scenes/place-head/${slug}.webp?v=247`;
      el.placeHeadScroll.alt = `${name} · 页首小景`;
      el.placeHeadScroll.hidden = false;
    } else if (el.placeHeadScroll) {
      el.placeHeadScroll.hidden = true;
    }
  }
  (d.items || []).forEach((p) => el.grid.appendChild(cardEl(p)));
  if (duo && ((duo.tang || []).length || (duo.song || []).length)) {
    el.grid.insertBefore(duoEl(duo), el.grid.firstChild);
  }

  el.listTitle.textContent = name;
  el.count.textContent = `${Number(placeState.total).toLocaleString()} 首`;
  el.more.hidden = !(d.items && d.items.length) || page * placeState.size >= placeState.total;

  if (!placeState.total) {
    el.empty.textContent = "这里暂时没有翻到诗。";
    el.empty.hidden = false;
  }
  setRouteHash("#place=" + encodeURIComponent(name));
}

function ensureWallBtn() {
  let b = document.getElementById("wallBtn");
  if (!b) {
    b = make("button", "wall-btn", "摘抄墙");
    b.id = "wallBtn";
    b.type = "button";
    b.title = "把收藏的句子排成一张长图";
  }
  const target = document.querySelector(".mine-head .mine-actions") || document.querySelector(".list-head");
  if (target && b.parentElement !== target) target.appendChild(b);
  return b;
}

function hideWallBtn() {
  const b = document.getElementById("wallBtn");
  if (b) b.hidden = true;
}

// ── 我的案头：最近读 / 喜欢 / 批注 ──────────────────────
function mineHead(kicker, title, sub) {
  const head = make("div", "mine-head");
  const copy = make("div", "mine-head-copy");
  copy.appendChild(make("span", "mine-kicker", kicker));
  copy.appendChild(make("h2", "mine-title", title));
  if (sub) copy.appendChild(make("p", "mine-sub", sub));
  const actions = make("div", "mine-actions");
  const backup = make("button", "mine-backup-btn", "案头备份");
  backup.type = "button";
  backup.title = "把喜欢、批注与圈点收成一个文件，或从备份里并回来";
  backup.onclick = () => toggleDeskBackup(head, backup);
  actions.appendChild(backup);
  head.appendChild(copy);
  head.appendChild(actions);
  if (state.backupOpen) {
    state.backupOpen = false;
    setTimeout(() => toggleDeskBackup(head, backup), 40);
  }
  return head;
}

function toggleDeskBackup(head, btn) {
  const open = head.nextElementSibling;
  if (open && open.classList.contains("desk-backup-panel")) {
    open.remove();
    btn.textContent = "案头备份";
    return;
  }
  const panel = deskBackup();
  head.after(panel);
  btn.textContent = "收起备份";
}

function deskBackup() {
  const panel = make("section", "desk-backup-panel");
  const copy = make("div", "desk-backup-copy");
  copy.appendChild(make("span", "desk-backup-kicker", "案头备份"));
  copy.appendChild(
    make("span", "desk-backup-note", "喜欢、批注、圈点，收成一个小文件；批注也能单独导出成札记。换一台电脑，也能带走。")
  );
  panel.appendChild(copy);

  const acts = make("div", "desk-backup-acts");
  const out = make("button", "desk-backup-btn", "导出备份");
  out.type = "button";
  const notesOut = make("button", "desk-backup-btn", "导出札记");
  notesOut.type = "button";
  const into = make("button", "desk-backup-btn", "导入");
  into.type = "button";
  const file = document.createElement("input");
  file.type = "file";
  file.accept = ".json,application/json";
  file.hidden = true;
  acts.appendChild(out);
  acts.appendChild(notesOut);
  acts.appendChild(into);
  acts.appendChild(file);
  panel.appendChild(acts);

  const status = make("span", "desk-backup-status", "");
  status.setAttribute("aria-live", "polite");
  panel.appendChild(status);
  if (state.backupMsg) {
    status.textContent = state.backupMsg;
    state.backupMsg = "";
  }

  out.onclick = () => exportDeskBackup(status, out);
  notesOut.onclick = () => exportDeskNotes(status, notesOut);
  into.onclick = () => file.click();
  file.onchange = () => {
    const f = file.files && file.files[0];
    file.value = "";
    if (f) importDeskBackup(f, status, into);
  };
  return panel;
}

async function exportDeskBackup(status, btn) {
  btn.disabled = true;
  status.textContent = "正在收……";
  try {
    const r = await fetch("/api/fav/export");
    const data = await r.json();
    if (!r.ok || !data || !Array.isArray(data.favorites)) throw new Error("export failed");
    const now = new Date();
    const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `诗屿案头-${date}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    const notes = data.favorites.filter((f) => String(f.note || "").trim()).length;
    status.textContent = `已收好：${data.favorites.length} 句喜欢，其中 ${notes} 条批注；${(data.dots || []).length} 个圈点。`;
  } catch (e) {
    status.textContent = "这次没有收成，稍后再试。";
  } finally {
    btn.disabled = false;
  }
}

async function exportDeskNotes(status, btn) {
  btn.disabled = true;
  status.textContent = "正在收札记……";
  try {
    const r = await fetch("/api/fav/export");
    const data = await r.json();
    if (!r.ok || !data || !Array.isArray(data.favorites)) throw new Error("export failed");
    const notes = data.favorites.filter((f) => String(f.note || "").trim());
    if (!notes.length) {
      status.textContent = "案头还没有批注。先在诗句旁写一句，再回来收。";
      return;
    }
    const now = new Date();
    const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const out = [
      "# 诗屿 · 札记",
      "",
      `导出：${date}`,
      `共 ${notes.length} 条批注`,
      "",
    ];
    notes.forEach((f, i) => {
      const who = [f.author || "佚名", f.dynasty].filter(Boolean).join(" · ");
      out.push(`## ${i + 1}. ${f.title || "无题"}`);
      out.push("");
      out.push(`*${who}*`);
      out.push("");
      out.push(`> ${String(f.line || "").trim()}`);
      out.push("");
      out.push(String(f.note || "").trim());
      out.push("");
    });
    const blob = new Blob([out.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `诗屿札记-${date}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    status.textContent = `已收好 ${notes.length} 条批注，Markdown 可直接打开或打印。`;
  } catch (e) {
    status.textContent = "这次没有收成，稍后再试。";
  } finally {
    btn.disabled = false;
  }
}

async function importDeskBackup(file, status, btn) {
  if (file.size > 8 * 1024 * 1024) {
    status.textContent = "备份文件太大了，先确认是不是诗屿导出的那一个。";
    return;
  }
  btn.disabled = true;
  status.textContent = "正在读……";
  try {
    const text = await file.text();
    const data = JSON.parse(text);
    const r = await fetch("/api/fav/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) throw new Error(j.error || "import failed");
    const bits = [];
    if (j.favorites_added) bits.push(`新收 ${j.favorites_added} 句`);
    if (j.favorites_updated) bits.push(`补批注 ${j.favorites_updated} 条`);
    if (j.dots_added) bits.push(`补圈点 ${j.dots_added} 个`);
    state.backupMsg = bits.length
      ? `已并回案头：${bits.join("，")}。`
      : "这份备份里的句子，案头都已经有了。";
    state.backupOpen = true;
    if (state.mode === "mine") {
      if (state.mineTab === "favs" || state.mineTab === "notes") loadFavs(state.mineTab);
      else if (state.mineTab === "dots") loadDots();
      else loadMineRecent();
    }
  } catch (e) {
    status.textContent = "这个文件没有读出来。请选诗屿导出的 JSON 备份。";
  } finally {
    btn.disabled = false;
  }
}

function inkTrailPoints(items) {
  const n = items.length;
  if (!n) return [];
  const span = n <= 4 ? (n - 1) * 190 : 840;
  const left = n <= 4 ? 210 - (n - 1) * 30 : 80;
  const right = left + span;
  const step = n > 1 ? (right - left) / (n - 1) : 0;
  return items.map((it, i) => {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const x = n === 1 ? left : left + step * i;
    const y = inkBranchY(t);
    return { x, y, it, i, t };
  });
}
function inkBranchY(t) {
  return 86 + 12 * Math.sin(t * 2.9 + 0.4) - 7 * t + 5 * Math.sin(t * 5.3);
}
function inkBranchPoints(points) {
  if (!points.length) return [];
  const first = points[0];
  const last = points[points.length - 1];
  const left = first.x - 44;
  const right = last.x + 44;
  if (points.length === 1) {
    return [left, left + 22, left + 44, left + 66, left + 88].map((x, i) => ({
      x,
      y: inkBranchY(0.5) + (i - 2) * 1.6,
    }));
  }
  const out = [];
  const count = 5;
  for (let i = 0; i < count; i++) {
    const t = -0.08 + (1.16 * i) / (count - 1);
    out.push({ x: left + (right - left) * ((t + 0.08) / 1.16), y: inkBranchY(t) });
  }
  return out;
}
function smoothInkPath(points) {
  if (!points.length) return "";
  if (points.length === 1) {
    const p = points[0];
    return `M ${(p.x - 44).toFixed(1)},${(p.y + 11).toFixed(1)} Q ${(p.x - 18).toFixed(1)},${(p.y - 3).toFixed(1)} ${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  }
  let d = `M ${points[0].x.toFixed(1)},${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] || points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] || p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
  }
  return d;
}
function inkCurveChain(pts) {
  let d = "";
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
  }
  return d;
}
function inkRibbonPath(points) {
  if (points.length < 2) return "";
  const lead = { x: points[0].x - 38, y: points[0].y + 8 };
  const tail = { x: points[points.length - 1].x + 38, y: points[points.length - 1].y - 6 };
  const pts = [lead].concat(points, [tail]);
  const upper = [];
  const lower = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const prev = pts[i - 1] || p;
    const next = pts[i + 1] || p;
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const edge = Math.min(i, pts.length - 1 - i);
    const taper = edge === 0 ? 0.35 : edge === 1 ? 0.62 : 1;
    const w = (0.9 + 2.55 * (0.45 + 0.55 * Math.sin(i * 1.55 + 0.6))) * taper;
    upper.push({ x: p.x + nx * w, y: p.y + ny * w });
    lower.push({ x: p.x - nx * w, y: p.y - ny * w });
  }
  const d =
    `M ${upper[0].x.toFixed(1)},${upper[0].y.toFixed(1)}` +
    inkCurveChain(upper) +
    ` L ${lower[lower.length - 1].x.toFixed(1)},${lower[lower.length - 1].y.toFixed(1)}` +
    inkCurveChain(lower.slice().reverse()) +
    " Z";
  return d;
}
function inkBranchRibbonPath(points) {
  if (points.length < 2) return "";
  const lead = { x: points[0].x - 26, y: points[0].y + 7 };
  const tail = { x: points[points.length - 1].x + 30, y: points[points.length - 1].y - 4 };
  const pts = [lead].concat(points, [tail]);
  const upper = [];
  const lower = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const prev = pts[i - 1] || p;
    const next = pts[i + 1] || p;
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const edge = Math.min(i, pts.length - 1 - i);
    const taper = edge === 0 ? 0.38 : edge === 1 ? 0.7 : 1;
    const t = i / (pts.length - 1);
    const w = (3.2 + 2.4 * (1 - t) + 0.8 * Math.sin(i * 1.3 + 0.4)) * taper;
    upper.push({ x: p.x + nx * w, y: p.y + ny * w });
    lower.push({ x: p.x - nx * w, y: p.y - ny * w });
  }
  return (
    `M ${upper[0].x.toFixed(1)},${upper[0].y.toFixed(1)}` +
    inkCurveChain(upper) +
    ` L ${lower[lower.length - 1].x.toFixed(1)},${lower[lower.length - 1].y.toFixed(1)}` +
    inkCurveChain(lower.slice().reverse()) +
    " Z"
  );
}
function svgEl(tag, attrs) {
  const n = document.createElementNS("http://www.w3.org/2000/svg", tag);
  Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, v));
  return n;
}
function inkSeason() {
  const edge = document.getElementById("pageEdge");
  return edge && edge.dataset.season ? edge.dataset.season : "winter";
}
function inkNormalAt(points, i) {
  const p = points[i] || points[0];
  const a = points[i - 1] || p;
  const b = points[i + 1] || p;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  return { x: -dy / len, y: dx / len };
}
function inkBindRead(g, it) {
  const title = svgEl("title", {});
  title.textContent = `${it.title || "无题"}${it.author ? " · " + it.author : ""}`;
  g.insertBefore(title, g.firstChild);
  g.addEventListener("click", () => openPoem(it.id, true));
  g.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openPoem(it.id, true);
    }
  });
}
function inkBlossom(x, y, latest, idx, it) {
  const g = svgEl("g", {
    class: "ink-branch-read ink-blossom" + (latest ? " is-latest" : ""),
    tabindex: "0",
    role: "button",
    "aria-label": `读《${it.title || "无题"}》`,
  });
  const s = latest ? 1.24 : 1;
  const rot = ((idx * 37) % 62) - 31;
  const inner = svgEl("g", { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(2)})` });
  for (let k = 0; k < 5; k++) {
    inner.appendChild(
      svgEl("ellipse", {
        class: "ink-blossom-petal",
        cx: "0",
        cy: "-5.4",
        rx: "3.4",
        ry: "5.6",
        transform: `rotate(${k * 72 + rot})`,
      })
    );
  }
  inner.appendChild(svgEl("circle", { class: "ink-blossom-center", cx: "0", cy: "0", r: latest ? 1.9 : 1.4 }));
  for (let k = 0; k < 5; k++) {
    const a = ((k * 72 + rot + 36) * Math.PI) / 180;
    const tx = Math.cos(a) * 5.2;
    const ty = Math.sin(a) * 5.2;
    inner.appendChild(
      svgEl("line", {
        class: "ink-stamen",
        x1: (Math.cos(a) * 1.1).toFixed(1),
        y1: (Math.sin(a) * 1.1).toFixed(1),
        x2: tx.toFixed(1),
        y2: ty.toFixed(1),
      })
    );
    inner.appendChild(svgEl("circle", { class: "ink-stamen-dot", cx: tx.toFixed(1), cy: ty.toFixed(1), r: "0.48" }));
  }
  g.appendChild(inner);
  inkBindRead(g, it);
  return g;
}
function inkLeafShape(kind) {
  if (kind === "maple") {
    return "M0,0 L3,-4 L6,-2 L8,-7 L10,-2 L14,-4 L12,1 L15,4 L9,4 L8,8 L5,4 L2,8 L1,4 L-3,2 Z";
  }
  if (kind === "willow") {
    return "M0,0 Q6,-2.2 13,0 Q6,2.2 0,0 Z";
  }
  return "M0,0 Q9,-4.5 22,-1 Q12,3.2 0,0 Z";
}
function inkLeaf(x, y, angle, latest, kind, it) {
  const g = svgEl("g", {
    class: `ink-branch-read ink-leaf-node leaf-${kind}` + (latest ? " is-latest" : ""),
    tabindex: "0",
    role: "button",
    "aria-label": `读《${it.title || "无题"}》`,
  });
  const s = (kind === "maple" ? 0.86 : 1) * (latest ? 1.16 : 1);
  const inner = svgEl("g", {
    transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle.toFixed(1)}) scale(${s.toFixed(2)})`,
  });
  inner.appendChild(svgEl("path", { class: "ink-leaf-shape", d: inkLeafShape(kind) }));
  if (kind === "bamboo") {
    inner.appendChild(svgEl("path", { class: "ink-leaf-vein", d: "M2,0 Q10,-0.6 20,-0.8" }));
  } else if (kind === "maple") {
    inner.appendChild(svgEl("path", { class: "ink-leaf-vein", d: "M0,0 L8,1 M6,1 L3,-3 M6,1 L9,-1" }));
  } else {
    inner.appendChild(svgEl("path", { class: "ink-leaf-vein", d: "M1,0 Q6,0 12,0" }));
  }
  g.appendChild(inner);
  inkBindRead(g, it);
  return g;
}
function inkStaticLeaf(x, y, angle, kind, scale) {
  const g = svgEl("g", {
    transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle.toFixed(1)}) scale(${(scale || 1).toFixed(2)})`,
  });
  g.appendChild(svgEl("path", { class: "ink-static-leaf", d: inkLeafShape(kind) }));
  return g;
}
function inkTwig(x1, y1, x2, y2, bend) {
  const cx = (x1 + x2) / 2 + (bend || 0);
  const cy = (y1 + y2) / 2 - 4;
  return svgEl("path", {
    class: "ink-branch-twig",
    d: `M ${x1.toFixed(1)},${y1.toFixed(1)} Q ${cx.toFixed(1)},${cy.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`,
  });
}
function inkWillowTendril(x, y) {
  const g = svgEl("g", { class: "ink-willow-tendril" });
  g.appendChild(
    svgEl("path", {
      class: "ink-branch-twig",
      d: `M ${x.toFixed(1)},${y.toFixed(1)} C ${(x + 4).toFixed(1)},${(y + 9).toFixed(1)} ${(x - 5).toFixed(1)},${(y + 20).toFixed(1)} ${(x + 1).toFixed(1)},${(y + 32).toFixed(1)}`,
    })
  );
  g.appendChild(inkStaticLeaf(x + 1, y + 32, 78, "willow", 0.9));
  g.appendChild(inkStaticLeaf(x + 2, y + 21, 98, "willow", 0.9));
  return g;
}
function inkBambooSprig() {
  const g = svgEl("g", { class: "ink-bamboo-sprig" });
  g.appendChild(
    svgEl("path", {
      class: "ink-branch-twig",
      d: "M 46,162 Q 34,98 51,26",
    })
  );
  g.appendChild(
    svgEl("path", {
      class: "ink-branch-twig",
      d: "M 57,162 Q 46,114 63,52",
    })
  );
  g.appendChild(inkStaticLeaf(51, 27, -56, "bamboo", 1.28));
  g.appendChild(inkStaticLeaf(56, 42, -30, "bamboo", 1.2));
  g.appendChild(inkStaticLeaf(48, 68, 8, "bamboo", 1.15));
  g.appendChild(inkStaticLeaf(63, 54, 24, "bamboo", 1.18));
  g.appendChild(inkStaticLeaf(58, 92, -8, "bamboo", 1.05));
  return g;
}
function inkSeal(x, y) {
  const g = svgEl("g", { class: "ink-scroll-seal", transform: `rotate(-2 ${x.toFixed(1)} ${y.toFixed(1)})` });
  g.appendChild(svgEl("rect", { x: x.toFixed(1), y: y.toFixed(1), width: "15", height: "15" }));
  const t = svgEl("text", { x: (x + 7.5).toFixed(1), y: (y + 11).toFixed(1), "text-anchor": "middle" });
  t.textContent = "读";
  g.appendChild(t);
  return g;
}
const INK_SEASON_ART = {
  spring: {
    src: "scenes/scene-mine-spring-ink.webp",
    title: "纸上生春",
    note: "读得越多，柳色越深",
  },
  summer: {
    src: "scenes/scene-mine-summer-ink.webp",
    title: "纸上生凉",
    note: "读得越多，荷气越远",
  },
  autumn: {
    src: "scenes/scene-mine-autumn-ink.webp",
    title: "纸上生秋",
    note: "读得越多，秋声越密",
  },
  winter: {
    src: "scenes/scene-mine-plum-bamboo-ink.webp",
    title: "纸上成枝",
    note: "读得越多，枝上花越满",
  },
};
// 每季 24 个落点，从左到右跟着画心走；读迹按先后落在枝上，不另画圆点。
const INK_SCENE_POINTS = {
  winter: [
    [4, 52], [7, 38], [11, 50], [15, 35], [19, 45], [23, 32], [27, 43], [31, 29],
    [35, 40], [39, 27], [43, 37], [47, 24], [51, 33], [55, 22], [78, 24], [82, 38],
    [86, 19], [89, 34], [92, 48], [95, 28], [80, 58], [85, 66], [90, 72], [95, 78],
  ],
  spring: [
    [4, 55], [7, 42], [11, 52], [15, 38], [19, 48], [23, 34], [27, 45], [31, 31],
    [35, 43], [39, 29], [43, 40], [47, 27], [51, 36], [55, 25], [78, 25], [82, 40],
    [86, 20], [89, 36], [92, 52], [95, 30], [80, 60], [85, 68], [90, 76], [95, 82],
  ],
  summer: [
    [6, 48], [10, 33], [15, 52], [20, 38], [25, 56], [30, 44], [35, 60], [40, 46],
    [45, 58], [50, 42], [55, 54], [60, 40], [65, 50], [70, 44], [76, 28], [80, 42],
    [84, 22], [88, 38], [91, 54], [94, 30], [78, 64], [84, 72], [90, 78], [95, 84],
  ],
  autumn: [
    [4, 58], [7, 45], [11, 54], [15, 40], [19, 50], [23, 35], [27, 46], [31, 32],
    [35, 44], [39, 30], [43, 42], [47, 28], [51, 38], [55, 26], [64, 54], [69, 44],
    [74, 58], [79, 48], [84, 62], [89, 50], [93, 66], [70, 70], [81, 76], [92, 80],
  ],
};
function inkScenePoint(season, i) {
  const pts = INK_SCENE_POINTS[season] || INK_SCENE_POINTS.winter;
  return pts[i] || pts[pts.length - 1];
}
function renderInkScroll() {
  const all = readInkTrail();
  if (!all.length) return null;
  const items = all.slice(0, 24).reverse();
  const season = inkSeason() || "winter";
  const meta = INK_SEASON_ART[season] || INK_SEASON_ART.winter;
  const box = make("section", "ink-scroll");
  const head = make("div", "ink-scroll-head");
  head.appendChild(make("span", "ink-scroll-k", "读迹"));
  head.appendChild(make("span", "ink-scroll-title", meta.title));
  head.appendChild(make("span", "ink-scroll-day", DAYPART_LABELS[daypartNow()] || "昼"));
  head.appendChild(make("span", "ink-scroll-n", `${all.length} 首`));
  head.appendChild(make("span", "ink-scroll-note", meta.note));
  box.appendChild(head);

  const scene = make("div", "ink-scroll-scene");
  scene.dataset.season = season;
  const grow = Math.min(1, 0.18 + 0.82 * (all.length / 24));
  scene.style.setProperty("--grow", grow.toFixed(3));
  scene.title = `最近读：${(items[items.length - 1].it || items[items.length - 1]).title || "无题"}`;
  scene.setAttribute("role", "button");
  scene.tabIndex = 0;
  scene.setAttribute("aria-label", "打开最近读的一首");
  scene.addEventListener("click", () => {
    const latest = items[items.length - 1];
    openPoem((latest.it || latest).id, true);
  });
  scene.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      const latest = items[items.length - 1];
      openPoem((latest.it || latest).id, true);
    }
  });

  const art = make("div", "ink-scene-art");
  const artImg = document.createElement("img");
  artImg.src = meta.src;
  artImg.alt = "";
  artImg.setAttribute("aria-hidden", "true");
  art.appendChild(artImg);
  scene.appendChild(art);

  // 枝上花叶各有其主：按钮不可见，只借画心里的花位，悬停才露出诗题。
  items.forEach((it, i) => {
    const poem = it.it || it;
    const pt = inkScenePoint(season, i);
    const b = make("button", "ink-scene-node");
    b.type = "button";
    b.tabIndex = -1;
    b.style.left = pt[0] + "%";
    b.style.top = pt[1] + "%";
    if (pt[0] < 16) b.classList.add("is-left");
    else if (pt[0] > 84) b.classList.add("is-right");
    if (pt[1] < 22) b.classList.add("is-top");
    const excerpt = String(poem.excerpt || "").trim();
    const firstLine = (excerpt.split(/\n+/)[0] || "").trim();
    b.dataset.title = firstLine
      ? `《${poem.title || "无题"}》\n${firstLine}`
      : `《${poem.title || "无题"}》`;
    b.title = `${poem.title || "无题"}${poem.author ? " · " + poem.author : ""}`;
    b.setAttribute("aria-label", `读《${poem.title || "无题"}》${firstLine ? "：" + firstLine : ""}`);
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      openPoem(poem.id, true, firstLine);
    });
    scene.appendChild(b);
  });

  if (season === "winter" && all.length < 20) {
    const moon = make("div", "ink-scene-moon");
    const moonImg = document.createElement("img");
    moonImg.src = "scenes/scene-moon.png";
    moonImg.alt = "";
    moonImg.setAttribute("aria-hidden", "true");
    moon.appendChild(moonImg);
    scene.appendChild(moon);
  }
  if (all.length >= 6 && all.length < 20) {
    const bamboo = make("div", "ink-scene-bamboo" + (season === "autumn" ? " is-grass" : ""));
    const bambooImg = document.createElement("img");
    bambooImg.src = season === "autumn" ? "scenes/scene-grass-card.webp" : "scenes/scene-bamboo.png";
    bambooImg.alt = "";
    bambooImg.setAttribute("aria-hidden", "true");
    bamboo.appendChild(bambooImg);
    scene.appendChild(bamboo);
  }

  const seal = make("div", "ink-scene-seal");
  seal.textContent = "读";
  scene.appendChild(seal);
  box.appendChild(scene);
  return box;
}
function refreshMineInk() {
  if (state.mode !== "mine") return;
  const old = el.grid.querySelector(".ink-scroll");
  if (!old) return;
  const next = renderInkScroll();
  if (next) old.replaceWith(next);
  else old.remove();
}
function bindDeskOpen(node, it) {
  node.tabIndex = 0;
  node.setAttribute("role", "button");
  node.setAttribute("aria-label", `打开《${it.title || "无题"}》`);
  node.onclick = () => openPoem(it.id, true);
  node.onkeydown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      node.click();
    }
  };
}

function deskBookmark(it, i) {
  const el = make("article", "desk-thing desk-bookmark");
  el.appendChild(make("span", "bm-kicker", i === 0 ? "在读" : "又读"));
  el.appendChild(make("div", "bm-title", it.title || "无题"));
  el.appendChild(
    make("div", "bm-by", `${it.author || "佚名"}${it.dynasty ? " · " + it.dynasty : ""}`)
  );
  const ex = String(it.excerpt || "").trim().split(/\n+/)[0];
  if (ex) el.appendChild(make("div", "bm-ex", ex));
  el.appendChild(make("span", "bm-foot", `第 ${String(i + 1).padStart(2, "0")} 页`));
  bindDeskOpen(el, it);
  return el;
}

function deskPressedFlower(it, i) {
  const el = make("article", "desk-thing desk-pressed");
  el.appendChild(make("span", "press-kicker", "压花"));
  const art = make("div", "press-art");
  const img = document.createElement("img");
  img.src = "scenes/scene-plum-card.webp";
  img.alt = "";
  img.setAttribute("aria-hidden", "true");
  img.loading = "lazy";
  art.appendChild(img);
  el.appendChild(art);
  const cap = make("div", "press-caption");
  cap.appendChild(make("span", "press-title", it.title || "无题"));
  cap.appendChild(
    make("span", "press-by", `${it.author || "佚名"}${it.dynasty ? " · " + it.dynasty : ""}`)
  );
  el.appendChild(cap);
  bindDeskOpen(el, it);
  return el;
}

function deskUnfinishedLetter(it, i) {
  const el = make("article", "desk-thing desk-letter");
  const head = make("div", "letter-head");
  head.appendChild(make("span", "letter-kicker", "未写完的笺"));
  head.appendChild(make("span", "letter-n", `${String(i + 1).padStart(2, "0")} / 笺`));
  el.appendChild(head);
  el.appendChild(make("div", "letter-title", it.title || "无题"));
  const line = String(it.excerpt || "").trim().split(/\n+/)[0];
  el.appendChild(make("p", "letter-line", line || "这一页，停在未落笔处。"));
  const rest = make("div", "letter-rest");
  rest.appendChild(make("span", "letter-stroke"));
  rest.appendChild(make("span", "letter-more", "此处未竟"));
  el.appendChild(rest);
  const sign = make("div", "letter-sign");
  sign.appendChild(make("span", "", `${it.author || "佚名"}${it.dynasty ? " · " + it.dynasty : ""}`));
  sign.appendChild(make("span", "letter-time", homeTimeAgo(it.ts)));
  el.appendChild(sign);
  bindDeskOpen(el, it);
  return el;
}

function loadMineRecent() {
  setRouteHash("#mine");
  state.mode = "mine";
  state.mineTab = "recent";
  state.q = "";
  el.q.value = "";
  el.clear.classList.remove("on");
  hideWallBtn();
  el.imageryBar.hidden = true;
  el.grid.innerHTML = "";
  resetGridModes();
  el.grid.classList.add("mine-mode");
  el.more.hidden = true;
  el.empty.hidden = true;
  el.listTitle.textContent = "";
  el.count.textContent = "";
  let items = readRecentPoems();
  if (!items.length) items = readInkTrail().slice(0, 12);
  chipEls();

  el.grid.appendChild(
    mineHead("我的 · 案头", "最近读", "读过的诗，依次搁成书签、压花与未写完的笺。")
  );
  const ink = renderInkScroll();
  if (ink) el.grid.appendChild(ink);
  if (!items.length) {
    const empty = make("div", "mine-empty");
    const copy = make("div", "mine-empty-copy");
    copy.appendChild(make("p", "", "案头尚空。"));
    copy.appendChild(make("p", "mine-empty-sub", "且从今日一首起，先搁一页在案头。"));
    const go = make("button", "mine-empty-go", "今日一首，先读这一页 →");
    go.type = "button";
    go.onclick = () => {
      const p = state.daily;
      if (p && p.id) openPoem(p.id, true);
      else loadHome();
    };
    copy.appendChild(go);
    empty.appendChild(copy);
    const prop = make("div", "desk-pressed mine-empty-press");
    prop.setAttribute("aria-hidden", "true");
    prop.appendChild(make("span", "press-kicker", "案头 · 清供"));
    const art = make("div", "press-art");
    const img = document.createElement("img");
    img.src = "scenes/scene-plum-card.webp";
    img.alt = "";
    img.setAttribute("aria-hidden", "true");
    img.loading = "lazy";
    art.appendChild(img);
    prop.appendChild(art);
    const cap = make("div", "press-caption");
    cap.appendChild(make("span", "press-title", "待读"));
    cap.appendChild(make("span", "press-by", "先搁一枝"));
    prop.appendChild(cap);
    prop.appendChild(make("span", "mine-empty-press-seal", "清"));
    empty.appendChild(prop);
    el.grid.appendChild(empty);
    return;
  }

  const desk = make("div", "desk-things");
  desk.appendChild(deskBookmark(items[0], 0));
  if (items[1]) desk.appendChild(deskPressedFlower(items[1], 1));
  if (items[2]) desk.appendChild(deskUnfinishedLetter(items[2], 2));
  el.grid.appendChild(desk);

  const rest = items.slice(3);
  if (rest.length) {
    const ledger = make("div", "desk-ledger");
    const head = make("div", "desk-ledger-head");
    head.appendChild(make("span", "desk-ledger-k", "还翻过"));
    head.appendChild(make("span", "desk-ledger-n", `${rest.length} 页`));
    ledger.appendChild(head);
    const rows = make("div", "desk-ledger-list");
    rest.forEach((it, i) => {
      const row = make("button", "desk-ledger-row");
      row.type = "button";
      row.appendChild(make("span", "dl-num", String(i + 4).padStart(2, "0")));
      row.appendChild(make("span", "dl-title", it.title || "无题"));
      row.appendChild(
        make("span", "dl-by", `${it.author || "佚名"}${it.dynasty ? " · " + it.dynasty : ""}`)
      );
      row.appendChild(make("span", "dl-time", homeTimeAgo(it.ts)));
      row.onclick = () => openPoem(it.id, true);
      rows.appendChild(row);
    });
    ledger.appendChild(rows);
    el.grid.appendChild(ledger);
  }
}

// ── 我的喜欢：收藏的句子 ────────────────────────────────
async function loadFavs(tab) {
  tab = tab === "notes" ? "notes" : "favs";
  setRouteHash(tab === "notes" ? "#mine=notes" : "#mine=favs");
  state.mode = "mine";
  state.mineTab = tab;
  state.q = "";
  el.q.value = "";
  el.clear.classList.remove("on");
  el.imageryBar.hidden = true;
  el.grid.innerHTML = "";
  resetGridModes();
  el.grid.classList.add("fav-mode");
  el.grid.classList.toggle("notes-mode", tab === "notes");
  el.more.hidden = true;
  el.empty.hidden = true;
  el.listTitle.textContent = "";
  el.count.textContent = "";
  chipEls();

  const data = await fetch("/api/favs").then((r) => r.json());
  let items = data.items || [];
  if (tab === "notes") items = items.filter((f) => (f.note || "").trim());
  state.favTotal = data.total || (data.items || []).length;
  chipEls();

  el.grid.appendChild(
    tab === "notes"
      ? mineHead("我的 · 批注", "写在句子旁边", "喜欢过的句子里，留下过字的那几句。")
      : mineHead("我的 · 喜欢", "收在案头的句子", "读诗时点句尾的 ♡，句子便留在案头。")
  );

  const wb = ensureWallBtn();
  wb.hidden = tab === "notes" || !items.length;
  wb.onclick = () => {
    if (window.openExcerptWall) window.openExcerptWall(data.items || []);
  };

  if (!items.length) {
    el.empty.textContent = tab === "notes"
      ? "还没有批注。在喜欢的句子上点“写一句”，就能留下自己的话。"
      : "还没有喜欢的句子。读诗时把鼠标移到某一句上，点句尾的 ♡ 就能收进来。";
    el.empty.hidden = false;
    return;
  }

  items.forEach((f) => {
    const c = make("article", "quote-card fav-card");
    if (f.note) c.classList.add("has-note");
    c.appendChild(make("div", "quote-text", f.line));
    c.appendChild(
      make("div", "quote-by", `${f.author || "佚名"}${f.dynasty ? " · " + f.dynasty : ""}　《${f.title || "无题"}》`)
    );

    const noteEl = make("div", "fav-note", f.note || "");
    noteEl.hidden = !f.note;
    c.appendChild(noteEl);

    const editor = make("div", "fav-editor");
    editor.hidden = true;
    const ta = document.createElement("textarea");
    ta.className = "fav-note-ta";
    ta.maxLength = 400;
    ta.placeholder = "写一句自己的话。比如：这句让我想起高三那年的雨。";
    ta.value = f.note || "";
    const act = make("div", "fav-editor-act");
    const okBtn = make("button", "fav-save", "保存");
    okBtn.type = "button";
    const noBtn = make("button", "fav-cancel", "取消");
    noBtn.type = "button";
    act.appendChild(noBtn);
    act.appendChild(okBtn);
    editor.appendChild(ta);
    editor.appendChild(act);
    c.appendChild(editor);

    const acts = make("div", "fav-acts");
    const noteBtn = make("button", "fav-note-btn", f.note ? "改批注" : "写一句");
    noteBtn.type = "button";
    const cardBtn2 = make("button", "fav-card-btn", "做成卡片");
    cardBtn2.type = "button";

    const commit = async () => {
      const v = ta.value.trim();
      const r = await fetch("/api/fav/note", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ poem_id: f.poem_id, line: f.line, note: v }),
      });
      const j = await r.json().catch(() => ({}));
      if (j && j.ok) {
        f.note = v;
        noteEl.textContent = v;
        noteEl.hidden = !v;
        noteBtn.textContent = v ? "改批注" : "写一句";
        c.classList.toggle("has-note", !!v);
        editor.hidden = true;
      }
    };

    noteBtn.onclick = (ev) => {
      ev.stopPropagation();
      editor.hidden = false;
      noteBtn.textContent = "收起";
      setTimeout(() => ta.focus(), 30);
    };
    okBtn.onclick = (ev) => {
      ev.stopPropagation();
      commit();
    };
    noBtn.onclick = (ev) => {
      ev.stopPropagation();
      ta.value = f.note || "";
      editor.hidden = true;
      noteBtn.textContent = f.note ? "改批注" : "写一句";
    };
    ta.onclick = (ev) => ev.stopPropagation();
    ta.onkeydown = (ev) => {
      ev.stopPropagation();
      if (ev.key === "Enter" && (ev.ctrlKey || ev.metaKey)) commit();
      if (ev.key === "Escape") {
        ta.value = f.note || "";
        editor.hidden = true;
        noteBtn.textContent = f.note ? "改批注" : "写一句";
      }
    };
    cardBtn2.onclick = (ev) => {
      ev.stopPropagation();
      if (window.openPoemCard) {
        window.openPoemCard({ text: f.line, title: f.title, author: f.author, note: f.note || "" });
      }
    };

    acts.appendChild(noteBtn);
    acts.appendChild(cardBtn2);
    c.appendChild(acts);

    const del = make("button", "fav-del", "×");
    del.type = "button";
    del.title = "取消喜欢";
    del.onclick = async (ev) => {
      ev.stopPropagation();
      await fetch("/api/fav/remove", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ poem_id: f.poem_id, line: f.line }),
      });
      state.favLines.delete(f.line);
      state.favTotal = Math.max(0, state.favTotal - 1);
      loadFavs(tab);
    };
    c.appendChild(del);
    c.onclick = () => openPoem(f.poem_id, true);
    el.grid.appendChild(c);
  });
}

function section(title, node) {
  const wrap = make("section", "sec");
  wrap.appendChild(make("h4", "sec-title", title));
  wrap.appendChild(node);
  return wrap;
}

// ── 我的圈点：只落朱点，不写批注 ─────────────────────
async function loadDots() {
  setRouteHash("#mine=dots");
  state.mode = "mine";
  state.mineTab = "dots";
  state.q = "";
  el.q.value = "";
  el.clear.classList.remove("on");
  el.imageryBar.hidden = true;
  el.grid.innerHTML = "";
  resetGridModes();
  el.grid.classList.add("fav-mode", "dots-mode");
  el.more.hidden = true;
  el.empty.hidden = true;
  el.listTitle.textContent = "";
  el.count.textContent = "";
  hideWallBtn();
  chipEls();

  const data = await fetch("/api/dots").then((r) => r.json()).catch(() => ({ items: [] }));
  const items = data.items || [];
  el.grid.appendChild(
    mineHead("我的 · 圈点", "读过，就留一点", "不写批注，只在句子旁边落一枚朱点。")
  );
  if (!items.length) {
    el.empty.textContent = "还没有圈点。读诗时把鼠标移到某一句上，点句尾的小朱点，就能留在这里。";
    el.empty.classList.add("dots-empty");
    el.empty.hidden = false;
    return;
  }
  items.forEach((f) => {
    const c = make("article", "quote-card fav-card dot-card");
    c.tabIndex = 0;
    c.appendChild(make("span", "dot-card-mark"));
    c.appendChild(make("div", "quote-text", f.line));
    c.appendChild(
      make("div", "quote-by", `${f.author || "佚名"}${f.dynasty ? " · " + f.dynasty : ""}　《${f.title || "无题"}》`)
    );
    const date = (f.created_at || "").slice(0, 10);
    if (date) c.appendChild(make("span", "dot-date", date));
    const acts = make("div", "dot-acts");
    const rm = make("button", "dot-remove", "收去朱点");
    rm.type = "button";
    rm.onclick = async (ev) => {
      ev.stopPropagation();
      await fetch("/api/dot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ poem_id: f.poem_id, line: f.line, on: false }),
      });
      state.favDots.delete(f.line);
      loadDots();
    };
    acts.appendChild(rm);
    c.appendChild(acts);
    c.onclick = () => openPoem(f.poem_id, true, f.line);
    c.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        c.click();
      }
    };
    el.grid.appendChild(c);
  });
}

// 字号：正文在 17–29px 之间调，记在本机
const SIZES = [17, 19, 21, 23, 26, 29];
let sizeIdx = (() => {
  const v = parseInt(localStorage.getItem("shiyu.size") || "2", 10);
  return Number.isNaN(v) ? 2 : Math.min(SIZES.length - 1, Math.max(0, v));
})();
function applySize() {
  document.documentElement.style.setProperty("--poem-size", SIZES[sizeIdx] + "px");
  localStorage.setItem("shiyu.size", String(sizeIdx));
}
function bumpSize(d) {
  const next = Math.min(SIZES.length - 1, Math.max(0, sizeIdx + d));
  if (next === sizeIdx) return;
  sizeIdx = next;
  applySize();
}

// 字体：宋 → 楷 → 仿宋，只换正文与赏析，记在本机
const FONTS = ["serif", "kai", "fang"];
const FONT_LABEL = { serif: "宋", kai: "楷", fang: "仿" };
const DEFAULT_READ_FONT = PREVIEW_TYPE_KAI ? "kai" : "serif";
function applyFont(name) {
  const cur = FONTS.includes(name) ? name : "serif";
  const r = document.getElementById("reader");
  const b = document.getElementById("fontBtn");
  if (r) {
    r.classList.toggle("font-serif", cur === "serif");
    r.classList.toggle("font-kai", cur === "kai");
    r.classList.toggle("font-fang", cur === "fang");
  }
  if (b) b.textContent = FONT_LABEL[cur];
  return cur;
}
function cycleFont() {
  const cur = localStorage.getItem("shiyu.font") || DEFAULT_READ_FONT;
  const next = FONTS[(FONTS.indexOf(cur) + 1) % FONTS.length] || "serif";
  localStorage.setItem("shiyu.font", next);
  applyFont(next);
}
applyFont(localStorage.getItem("shiyu.font") || DEFAULT_READ_FONT);
applySize();

// ── 弹层：只有标题、作者、正文 ─────────────────────────────
function cardBtn(p, line) {
  const b = make("button", "card-btn");
  b.type = "button";
  b.title = "做成卡片";
  b.innerHTML =
    '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25">' +
    '<rect x="2.2" y="3" width="11.6" height="10" rx="1.6"/>' +
    '<path d="M4.4 10.8l2.3-2.5 1.7 1.8 1.5-1.6 1.9 2.4" stroke-linecap="round" stroke-linejoin="round"/>' +
    "</svg>";
  b.onclick = (ev) => {
    ev.stopPropagation();
    if (window.openPoemCard) {
      window.openPoemCard({ text: line, title: p.title, author: p.author });
    }
  };
  return b;
}

function favBtn(p, line) {
  const on = state.favLines.has(line);
  const b = make("button", "fav-btn" + (on ? " on" : ""), on ? "♥" : "♡");
  b.type = "button";
  b.dataset.line = line;
  b.title = on ? "取消喜欢" : "喜欢这句";
  b.onclick = (ev) => {
    ev.stopPropagation();
    toggleFav(p.id, line);
  };
  return b;
}

async function toggleFav(poemId, line) {  const on = state.favLines.has(line);
  const url = on ? "/api/fav/remove" : "/api/fav";
  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ poem_id: poemId, line }),
    });
    if (!r.ok) throw new Error("save failed");
    if (on) state.favLines.delete(line);
    else state.favLines.add(line);
    state.favTotal = Math.max(0, state.favTotal + (on ? -1 : 1));
    document.querySelectorAll(".fav-btn").forEach((b) => {
      if (b.dataset.line !== line) return;
      const nowOn = state.favLines.has(line);
      b.textContent = nowOn ? "♥" : "♡";
      b.title = nowOn ? "取消喜欢" : "喜欢这句";
      b.classList.toggle("on", nowOn);
    });
    chipEls();
  } catch (e) {
    /* 失败时保持原状，不弹错 */
  }
}

// ── 生僻字读音：只挂在右侧栏，正文一个字都不动 ──────────
const annot = { pid: 0, map: new Map() };

async function loadAnnot(p) {
  if (!p || annot.pid === p.id) return;
  try {
    const r = await fetch("/api/annotate?text=" + encodeURIComponent(p.content || "")).then((x) => x.json());
    if (state.current !== p) return; // 已经翻到别的诗了
    annot.pid = p.id;
    annot.map = new Map(Object.entries(r.map || {}));
    renderAnnot(p);
  } catch (e) {}
}

function renderAnnot(p) {
  el.rSections.querySelectorAll(".phon-sec").forEach((n) => n.remove());
  if (!p || annot.pid !== p.id || !annot.map.size) return;
  const list = make("div", "phonetics");
  const seen = new Set();
  lines(p.content).forEach((line) => {
    Array.from(line).forEach((ch) => {
      const py = annot.map.get(ch);
      if (!py || seen.has(ch)) return;
      seen.add(ch);
      const pair = make("span", "py-item");
      pair.appendChild(make("b", "", ch));
      pair.appendChild(make("i", "", py));
      list.appendChild(pair);
    });
  });
  const sec = section("字音", list);
  sec.classList.add("phon-sec");
  el.rSections.insertBefore(sec, el.rSections.firstChild);
}

function noteMarginEl(line, note) {
  const b = make(
    "button",
    "poem-margin" + (note ? " has-text" : ""),
    note ? "批 · " + note : ""
  );
  b.type = "button";
  b.dataset.line = line;
  b.title = note ? "展开批注" : "";
  b.setAttribute("aria-expanded", "false");
  b.hidden = !note;
  b.onclick = (ev) => {
    ev.stopPropagation();
    if (!b.classList.contains("has-text")) return;
    const open = b.classList.toggle("open");
    b.setAttribute("aria-expanded", open ? "true" : "false");
    b.title = open ? "收起批注" : "展开批注";
  };
  return b;
}
function setRowMargin(row, line, note) {
  let m = row.querySelector(".poem-margin");
  if (!m) {
    m = noteMarginEl(line, note || "");
    const before = row.querySelector(".poem-note-btn") || row.querySelector(".fav-btn");
    row.insertBefore(m, before || null);
  }
  m.textContent = note ? "批 · " + note : "";
  m.hidden = !note;
  m.classList.toggle("has-text", !!note);
  m.classList.remove("open");
  m.setAttribute("aria-expanded", "false");
  row.classList.toggle("has-margin", !!note);
  return m;
}
function inkNote(row, line, note) {
  if (!row) return null;
  const m = setRowMargin(row, line, note);
  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  row.classList.remove("is-note-inking");
  if (m) m.classList.remove("is-note-reveal");
  if (!note || reduced) return m;
  void row.offsetWidth;
  row.classList.add("is-note-inking");
  if (m) {
    void m.offsetWidth;
    m.classList.add("is-note-reveal");
  }
  clearTimeout(row._noteInkTimer);
  row._noteInkTimer = setTimeout(() => {
    row.classList.remove("is-note-inking");
    if (m) m.classList.remove("is-note-reveal");
  }, 520);
  return m;
}
function openPoemNoteEditor(row, p, line) {
  const old = row.querySelector(".poem-note-editor");
  if (old) {
    old.remove();
    return;
  }
  const editor = make("span", "poem-note-editor");
  const ta = document.createElement("textarea");
  ta.className = "poem-note-ta";
  ta.maxLength = 400;
  ta.rows = 2;
  ta.placeholder = "批一句，留在页边。";
  ta.value = state.favNotes.get(line) || "";
  const act = make("span", "poem-note-act");
  const ok = make("button", "poem-note-save", "落墨");
  ok.type = "button";
  const cancel = make("button", "poem-note-cancel", "暂不");
  cancel.type = "button";
  act.appendChild(cancel);
  act.appendChild(ok);
  editor.appendChild(ta);
  editor.appendChild(act);
  row.appendChild(editor);
  ta.focus();
  cancel.onclick = (ev) => {
    ev.stopPropagation();
    editor.remove();
  };
  ok.onclick = async (ev) => {
    ev.stopPropagation();
    const v = ta.value.trim();
    if (!state.favLines.has(line)) {
      try {
        await fetch("/api/fav", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ poem_id: p.id, line }),
        });
        state.favLines.add(line);
      } catch (e) {}
    }
    try {
      const r = await fetch("/api/fav/note", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ poem_id: p.id, line, note: v }),
      });
      if (!r.ok) throw new Error("save failed");
      if (v) state.favNotes.set(line, v);
      else state.favNotes.delete(line);
      inkNote(row, line, v);
      editor.remove();
    } catch (e) {}
  };
}
function setRowDot(row, line, on) {
  if (!row) return;
  const b = row.querySelector(".poem-dot-btn");
  if (!b) return;
  b.classList.toggle("on", !!on);
  b.setAttribute("aria-pressed", on ? "true" : "false");
  b.title = on ? "去掉朱点" : "在此落一点朱";
}
async function toggleDot(p, line) {
  const on = !state.favDots.has(line);
  try {
    const r = await fetch("/api/dot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ poem_id: p.id, line, on }),
    });
    if (!r.ok) throw new Error("dot failed");
    if (on) state.favDots.add(line);
    else state.favDots.delete(line);
    document.querySelectorAll(".poem-line").forEach((row) => {
      if ((row.dataset.line || "") === line) setRowDot(row, line, on);
    });
  } catch (e) {}
}
function dotBtn(p, line) {
  const on = state.favDots.has(line);
  const b = make("button", "poem-dot-btn" + (on ? " on" : ""));
  b.type = "button";
  b.dataset.line = line;
  b.setAttribute("aria-pressed", on ? "true" : "false");
  b.setAttribute("aria-label", on ? "去掉朱点" : "落一点朱");
  b.title = on ? "去掉朱点" : "在此落一点朱";
  b.onclick = (ev) => {
    ev.stopPropagation();
    toggleDot(p, line);
  };
  return b;
}
function paintBody(container, p) {
  container.innerHTML = "";
  const famous = (p.famous || []).map((f) => norm(f.line)).filter(Boolean);
  lines(p.content).forEach((line) => {
    const row = make("span", "poem-line");
    row.dataset.line = line;
    row.appendChild(make("span", "line-text", line));
    if (famous.some((f) => f === norm(line) || norm(line).includes(f))) row.classList.add("famous");
    const note = state.favNotes.get(line) || "";
    const margin = noteMarginEl(line, note);
    margin.hidden = !note;
    if (note) row.classList.add("has-margin");
    row.appendChild(margin);
    row.appendChild(cardBtn(p, line));
    row.appendChild(favBtn(p, line));
    const nb = make("button", "poem-note-btn", "批");
    nb.type = "button";
    nb.title = note ? "改批注" : "写一句批注";
    nb.onclick = (ev) => {
      ev.stopPropagation();
      openPoemNoteEditor(row, p, line);
    };
    row.appendChild(nb);
    row.appendChild(dotBtn(p, line));
    container.appendChild(row);
  });
}

// 底本与通行本用字不同时的提示条（每次新建，弹层和详情页各用一份）
function diffBanner(p) {
  const diff = (p.famous || []).filter((f) => f.in_body === false);
  if (!diff.length) return null;
  const banner = make("div", "famous-banner");
  banner.appendChild(make("span", "seal", "名句"));
  const box = make("div", "famous-body");
  box.appendChild(make("div", "famous-caption", "本库底本用字与通行本略异，通行本作："));
  diff.forEach((f) => box.appendChild(make("div", "famous-line", f.line)));
  banner.appendChild(box);
  return banner;
}

function renderSheet(p) {
  const sg = p.genre || "";
  const sd = p.dynasty || "";
  el.sheetKicker.textContent = sd && sg.indexOf(sd) < 0 ? `${sg} · ${sd}` : sg;
  el.sheetTitle.textContent = p.title || "无题";
  el.sheetAuthor.textContent = `${p.author || "佚名"}${p.dynasty ? " · " + p.dynasty : ""}`;

  paintBody(el.sheetBody, p);

  el.sheetBrief.innerHTML = "";
  const banner = diffBanner(p);
  if (banner) el.sheetBrief.appendChild(banner);

  const hasDetail =
    (p.note && p.note.length) || (p.trans && p.trans.length) || p.shang || p.author_bio;
  el.sheetBrief.appendChild(
    make(
      "div",
      "sheet-hint",
      hasDetail ? "注释、译文、赏析与诗人小传在「详细内容」里" : "这一篇暂未收录注释与赏析"
    )
  );
}

// ── 详情页：整页阅读，含注释 / 小传 / 译文 / 赏析 ─────────────
function buildDetailSections(p) {
  const frag = document.createDocumentFragment();

  const banner = diffBanner(p);
  if (banner) frag.appendChild(banner);

  if (p.note && p.note.length) {
    const ol = make("ol", "note-list");
    p.note.forEach((n) => ol.appendChild(make("li", "", n)));
    frag.appendChild(section("注释", ol));
  }

  // 作者小传紧跟注释
  const bio = make("div", "bio");
  const head = make("div", "bio-head");
  head.appendChild(make("div", "bio-name", p.author || "佚名"));
  head.appendChild(make("div", "bio-sub", `${p.dynasty || ""}${p.dynasty ? " · " : ""}收录 ${p.author_count} 首`));
  bio.appendChild(head);
  bio.appendChild(make("p", p.author_bio ? "bio-text" : "bio-text empty", p.author_bio || p.author_note));
  if (p.author && p.author !== "佚名") {
    const more = make("button", "bio-more", `诗人主页 · 全部 ${Number(p.author_count || 0).toLocaleString()} 首 →`);
    more.type = "button";
    more.onclick = (ev) => {
      ev.stopPropagation();
      openAuthor(p.author);
    };
    bio.appendChild(more);
  }
  frag.appendChild(section("诗人小传", bio));

  if (p.trans && p.trans.length) {
    const box = make("div", "trans-box");
    p.trans.forEach((t) => box.appendChild(make("p", "", t)));
    frag.appendChild(section("译文", box));
  }

  if (p.shang) {
    frag.appendChild(section("赏析", make("p", "shang", p.shang)));
  }

  if (!(p.note && p.note.length) && !(p.trans && p.trans.length) && !p.shang) {
    frag.appendChild(
      section("注释", make("p", "shang empty-note", "这一篇暂未收录注释、译文与赏析，正文与小传仍可正常阅读。"))
    );
  }

  return frag;
}

// 左栏底部：标签
function buildMeta(p) {
  const frag = document.createDocumentFragment();
  if ((p.tags && p.tags.length) || p.fmt || p.cipai) {
    const row = make("div", "tag-row");
    if (p.fmt) row.appendChild(make("span", "tag-chip fmt", p.fmt));
    (p.tags || []).forEach((t) => row.appendChild(make("span", "tag-chip", t)));
    if (p.cipai) {
      const b = make("button", "tag-chip cipai-chip", `词牌 · ${p.cipai} →`);
      b.type = "button";
      b.onclick = (e) => {
        e.stopPropagation();
        closeSheet();
        loadCipai(p.cipai);
      };
      row.appendChild(b);
    }
    frag.appendChild(row);
  }
  return frag;
}

function setFocus(v, keepScroll) {
  el.reader.classList.toggle("focus", v);
  el.focusBtn.textContent = v ? "退出" : "专注";
  if (v && !keepScroll) el.readerScroll.scrollTop = 0;
}

// 书脊：长诗读到哪，右边那点朱就走到哪
function syncSpine() {
  const s = el.readerScroll;
  if (!el.spine || !s) return;
  const max = s.scrollHeight - s.clientHeight;
  if (max < 80) {
    el.spine.hidden = true;
    return;
  }
  el.spine.hidden = false;
  const r = Math.min(1, Math.max(0, s.scrollTop / max));
  el.spineDot.style.top = (r * 100).toFixed(2) + "%";
}
let spineTick = false;
el.readerScroll.addEventListener("scroll", () => {
  if (spineTick) return;
  spineTick = true;
  requestAnimationFrame(() => {
    spineTick = false;
    syncSpine();
    if (state.current && !el.reader.hidden) {
      try {
        localStorage.setItem("shiyu.pos." + state.current.id, String(el.readerScroll.scrollTop));
      } catch (e) {}
      queueSaveResume();
    }
  });
}, { passive: true });

function readReaderPos(id) {
  try {
    return Math.max(0, parseInt(localStorage.getItem("shiyu.pos." + id) || "0", 10) || 0);
  } catch (e) {
    return 0;
  }
}

// 顶栏通栏之后，滚动时才出现底边与一点投影，静止时仍是一片纸
const topbarEl = document.getElementById("topbar");
if (topbarEl) {
  const syncBar = () => topbarEl.classList.toggle("scrolled", window.scrollY > 6);
  window.addEventListener("scroll", syncBar, { passive: true });
  syncBar();
}

function renderReaderScene(p) {
  if (!el.rScene) return;
  const scene = readerPaintingFor(p);
  const lead = el.rScene.closest(".reader-lead");
  el.rScene.innerHTML = "";
  el.rScene.hidden = !scene;
  el.rScene.classList.toggle("on", !!scene);
  el.rScene.classList.toggle("is-borrowed", !!(scene && scene.borrowed));
  const readerHead = el.rScene.closest(".reader-head");
  if (readerHead) readerHead.classList.toggle("has-direct-scene", !!scene && !scene.borrowed);
  el.rScene.dataset.scene = (scene && scene.word) || "";
  if (lead) lead.classList.toggle("has-scene", !!scene);
  if (!scene) {
    return;
  }
  const img = document.createElement("img");
  img.src = scene.src;
  img.alt = scene.alt || `${p.title || "诗"} · 诗境`;
  img.width = scene.borrowed ? 320 : 1472;
  img.height = scene.borrowed ? 320 : 700;
  img.loading = "eager";
  img.decoding = "async";
  el.rScene.appendChild(img);
}

// 诗题旁的小画：有专属诗境就用专属，没有就从题、摘句、前六句里借一枚意象。
const READER_PAINTING_WORDS = [
  "梅", "竹", "柳", "荷", "菊", "桃", "兰", "松", "月", "雪", "雨",
  "舟", "雁", "鹤", "灯", "窗", "江", "海", "溪", "湖", "山", "花",
  "草", "风", "云", "夜", "暮", "晓", "春", "秋", "思", "别", "孤",
  "归", "酒", "书", "楼", "梦", "马", "鱼",
];
function paintingWordSrc(word) {
  for (const group of Object.values(IMG_SCENES)) {
    const hit = group.find((x) => x[0] === word);
    if (hit) return hit[1];
  }
  return "";
}
function readerPaintingFor(p) {
  if (!p || p.id == null) return null;
  const direct = READER_SCENES[String(p.id)];
  if (direct && direct.src) {
    return { ...direct, title: "诗境画心" };
  }
  const title = String(p.title || "");
  const excerpt = String(p.excerpt || "");
  const body = lines(p.content || "").slice(0, 6).join("");
  const parts = [title, excerpt, body];
  for (const word of READER_PAINTING_WORDS) {
    if (!parts.some((part) => part && part.includes(word))) continue;
    const src = word === "雪" ? "/scenes/theme-season-winter.webp" : paintingWordSrc(word);
    if (!src) continue;
    return {
      src,
      alt: `${title || "诗"} · ${word}`,
      borrowed: true,
      word,
      title: `诗境画心 · ${word}`,
    };
  }
  const seasonal = {
    spring: "/scenes/scene-spring-card.webp",
    summer: "/scenes/scene-summer-card.webp",
    autumn: "/scenes/scene-autumn-card.webp",
    winter: "/scenes/theme-season-winter.webp",
  };
  return {
    src: seasonal[seasonNow()] || seasonal.winter,
    alt: `${title || "诗"} · 时令小景`,
    borrowed: true,
    word: "时令",
    title: "诗境画心 · 时令",
  };
}

// ── v186 阅读页：诗眼 / 物候小谱 / 纸上的天气 ──────────────
// 只点有把握的诗眼；没有把握的篇目宁可不点，不硬凑。
const POEM_EYES = {
  "32698": { char: "疑", gloss: "前路似断，脚步还没停。" },
  "45455": { char: "惜", gloss: "泉眼舍不得，把细流收着。" },
  "312139": { char: "疑", gloss: "月光太亮，亮到错认成霜。" },
  "345143": { char: "独", gloss: "天地退开，只剩这一竿。" },
  "311949": { char: "觉", gloss: "睡到日上，才听见鸟。" },
  "312189": { char: "穷", gloss: "把目光推到千里尽头。" },
  "310467": { char: "挂", gloss: "飞流被写成一幅白练。" },
  "345182": { char: "还", gloss: "赦书到了，千里忽然变短。" },
  "345140": { char: "愁", gloss: "不睡，也不说，只对渔火。" },
  "180942": { char: "绿", gloss: "春风走过，岸就醒了。" },
  "194584": { char: "横", gloss: "换个角度，山就换了形状。" },
  "193772": { char: "比", gloss: "把湖光借给一个人。" },
  "194757": { char: "知", gloss: "水还没暖，鸭子先知道。" },
  "42707": { char: "空", gloss: "放下万事，仍有一件放不下。" },
  "180758": { char: "暗", gloss: "看不见的香，替梅花说话。" },
  "345262": { char: "犹", gloss: "国势已斜，歌声还没停。" },
  "345258": { char: "认", gloss: "从一块断铁里认出一个朝代。" },
  "311841": { char: "涨", gloss: "雨下久了，池子替人涨满。" },
  "311853": { char: "灰", gloss: "燃尽自己，才算把话说尽。" },
  "345193": { char: "惘", gloss: "当时不懂，后来才慢慢疼。" },
  "298334": { char: "改", gloss: "山河还在，镜里的人换了。" },
  "329933": { char: "误", gloss: "走错路，却撞见一池好景。" },
  "315391": { char: "蓦", gloss: "一回头，灯下那人还在。" },
  "315703": { char: "醉", gloss: "灯下还把剑看了一遍。" },
  "333287": { char: "愿", gloss: "隔一千里，共一轮月。" },
  "340912": { char: "断", gloss: "路没断，人心在风里断了一截。" },
  "311962": { char: "空", gloss: "山把声音都收走了。" },
  "307852": { char: "直", gloss: "一缕烟把天地分开。" },
  "345149": { char: "忽", gloss: "冷到极处，忽然开出一树春。" },
  "345178": { char: "空", gloss: "楼还在，人已经不在了。" },
  "345175": { char: "钟", gloss: "天地的好，都聚到一座山上。" },
  "312036": { char: "深", gloss: "草木太盛，反而让人心惊。" },
  "312046": { char: "悲", gloss: "走了很远，仍没有归处。" },
  "344443": { char: "求", gloss: "睡不着的时候，还在一遍遍想。" },
  "344571": { char: "宛", gloss: "明明看见，走近又不见了。" },
};

const SPECIMEN_WORDS = [
  { word: "梅", src: "/scenes/scene-plum-card.webp", note: "岁寒之友，宋人案头一枝。" },
  { word: "竹", src: "/scenes/scene-bamboo-card.webp", note: "虚心有节，风过成韵。" },
  { word: "柳", src: "/scenes/scene-willow-card.webp", note: "折柳赠别，汉唐旧俗。" },
  { word: "荷", src: "/scenes/scene-lotus.png", note: "出淤泥而不染，六月花神。" },
  { word: "桃", src: "/scenes/scene-peach-card.webp", note: "桃之夭夭，春信最先。" },
  { word: "兰", src: "/scenes/scene-orchid-card.webp", note: "空谷幽香，不以无人不芳。" },
  { word: "松", src: "/scenes/scene-pine-card.webp", note: "岁寒后凋，山中之君子。" },
  { word: "鹤", src: "/scenes/scene-crane-card.webp", note: "松间一唳，云外孤飞。" },
  { word: "雁", src: "/scenes/scene-geese-card.webp", note: "春秋两度，替人传书。" },
  { word: "灯", src: "/scenes/scene-lantern-card.webp", note: "夜雨孤檠，照见未归人。" },
  { word: "钟声", src: "/scenes/scene-bell-card.webp", note: "山寺钟声，敲在暮色里。" },
  { word: "酒", src: "/scenes/scene-wine-card.webp", note: "一盏之中，有送别也有重逢。" },
  { word: "舟", src: "/scenes/scene-boat-card.webp", note: "一叶所系，多是归与别。" },
  { word: "帘", src: "/scenes/scene-curtain-card.webp", note: "隔开风雨，也隔开一重心事。" },
  { word: "窗", src: "/scenes/scene-window-card.webp", note: "一窗之内，是读书人的天地。" },
  { word: "马", src: "/scenes/scene-horse-card.webp", note: "古道西风，一骑绝尘。" },
  { word: "鱼", src: "/scenes/scene-fish-card.webp", note: "江湖之乐，庄子已知。" },
  { word: "蝶", src: "/scenes/scene-butterfly-card.webp", note: "庄周梦里，不知谁是自己。" },
  { word: "燕", src: "/scenes/scene-swallow-card.webp", note: "旧巢新燕，认得去年人家。" },
];

function readerPlainText(p) {
  const excerpt = Array.isArray(p.excerpt) ? p.excerpt.join("") : p.excerpt;
  return [p.title, excerpt, p.content]
    .map((part) => {
      if (Array.isArray(part)) return part.join("");
      return String(part || "");
    })
    .join("\n");
}

// 光只看诗句本身，免得词牌名（如「剔银灯」）替诗点灯。
function readerLightText(p) {
  const excerpt = Array.isArray(p.excerpt) ? p.excerpt.join("") : p.excerpt;
  return [excerpt, p.content]
    .map((part) => {
      if (Array.isArray(part)) return part.join("");
      return String(part || "");
    })
    .join("\n");
}

function poemEyeFor(p) {
  return POEM_EYES[String(p && p.id)] || null;
}

function ensureEyeNote() {
  if (!el.rEyeNote) return null;
  if (el.rEyeNote.dataset.ready) return el.rEyeNote;
  el.rEyeNote.innerHTML = "";
  const kicker = make("span", "eye-note-kicker", "诗眼");
  const char = make("span", "eye-note-char");
  const gloss = make("span", "eye-note-gloss");
  el.rEyeNote.appendChild(kicker);
  el.rEyeNote.appendChild(document.createTextNode("\u00a0"));
  el.rEyeNote.appendChild(char);
  el.rEyeNote.appendChild(document.createTextNode("\u00a0"));
  el.rEyeNote.appendChild(gloss);
  el.rEyeNote.dataset.ready = "1";
  return el.rEyeNote;
}

function hideEyeNote(immediate) {
  const note = el.rEyeNote;
  if (!note) return;
  note.classList.remove("on");
  const eye = note._eye;
  if (eye) eye.setAttribute("aria-expanded", "false");
  if (immediate) {
    note.hidden = true;
    return;
  }
  setTimeout(() => {
    if (!note.classList.contains("on") && document.activeElement !== note._eye) note.hidden = true;
  }, 160);
}

function placeEyeNote(eye) {
  const note = el.rEyeNote;
  const paper = el.reader && el.reader.querySelector(".reader-paper");
  if (!note || !paper) return;
  const er = eye.getBoundingClientRect();
  const pr = paper.getBoundingClientRect();
  const rightMargin = window.innerWidth - pr.right;
  const vertical = rightMargin >= 78;
  note.classList.toggle("is-vertical", vertical);
  note.classList.toggle("is-horizontal", !vertical);
  if (vertical) {
    note.style.left = `${Math.round(pr.right + 28)}px`;
    note.style.top = `${Math.round(Math.max(96, Math.min(er.top - 8, window.innerHeight - 330)))}px`;
    note.style.bottom = "auto";
  } else {
    const width = Math.min(300, window.innerWidth - 36);
    const anchor = el.rSpecimen && !el.rSpecimen.hidden ? el.rSpecimen : el.rMeta;
    const ar = anchor ? anchor.getBoundingClientRect() : null;
    const anchorBottom = ar ? ar.bottom : (er.bottom + 18);
    note.style.left = `${Math.round(Math.max(18, Math.min(pr.left + 26, window.innerWidth - width - 18)))}px`;
    note.style.top = `${Math.round(Math.min(window.innerHeight - 58, anchorBottom + 14))}px`;
    note.style.bottom = "auto";
  }
}

function showEyeNote(eye, data) {
  const note = ensureEyeNote();
  if (!note || !data) return;
  note._eye = eye;
  note.querySelector(".eye-note-char").textContent = data.char;
  note.querySelector(".eye-note-gloss").textContent = data.gloss;
  note.hidden = false;
  note.classList.remove("on");
  eye.setAttribute("aria-expanded", "true");
  requestAnimationFrame(() => {
    if (note.hidden || note._eye !== eye) return;
    placeEyeNote(eye);
    note.classList.add("on");
  });
}

function bindPoemEye(eye, data) {
  const show = () => showEyeNote(eye, data);
  const hide = () => {
    if (document.activeElement === eye) return;
    hideEyeNote();
  };
  eye.addEventListener("mouseenter", show);
  eye.addEventListener("focus", show);
  eye.addEventListener("mouseleave", hide);
  eye.addEventListener("blur", () => hideEyeNote());
  eye.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      hideEyeNote(true);
      eye.blur();
    }
  });
  eye.addEventListener("pointerup", (event) => {
    if (event.pointerType !== "touch") return;
    event.preventDefault();
    show();
  });
}

function applyPoemEye(p) {
  hideEyeNote(true);
  if (!el.rBody) return;
  const data = poemEyeFor(p);
  if (!data) return;
  const target = Array.from(el.rBody.querySelectorAll(".line-text"))
    .find((node) => (node.textContent || "").includes(data.char));
  if (!target) return;
  const text = target.textContent || "";
  const at = text.indexOf(data.char);
  if (at < 0) return;
  const before = text.slice(0, at);
  const after = text.slice(at + data.char.length);
  const frag = document.createDocumentFragment();
  if (before) frag.appendChild(document.createTextNode(before));
  const eye = make("span", "poem-eye", data.char);
  eye.tabIndex = 0;
  eye.setAttribute("role", "button");
  eye.setAttribute("aria-expanded", "false");
  eye.setAttribute("aria-label", `诗眼：${data.char}。${data.gloss}`);
  frag.appendChild(eye);
  if (after) frag.appendChild(document.createTextNode(after));
  target.replaceChildren(frag);
  bindPoemEye(eye, data);
}

function readerSpecimenFor(p) {
  const text = readerPlainText(p);
  return SPECIMEN_WORDS.find((item) => text.includes(item.word)) || null;
}

function renderReaderSpecimen(p) {
  if (!el.rSpecimen) return;
  const item = readerSpecimenFor(p);
  el.rSpecimen.innerHTML = "";
  el.rSpecimen.hidden = !item;
  if (!item) return;
  const art = make("span", "specimen-art");
  const img = document.createElement("img");
  img.src = item.src;
  img.alt = `${p.title || "诗"} · ${item.word}`;
  img.loading = "lazy";
  img.decoding = "async";
  art.appendChild(img);
  const copy = make("div", "specimen-copy");
  copy.appendChild(make("span", "specimen-kicker", `物候 · ${item.word}`));
  copy.appendChild(make("p", "specimen-note", item.note));
  el.rSpecimen.appendChild(art);
  el.rSpecimen.appendChild(copy);
}

function readerWeatherFor(p) {
  const text = readerPlainText(p);
  if (/雪|霜天|霜满|寒霜|霜华|霜风|霜叶/.test(text)) {
    return { kind: "snow", label: /霜/.test(text) && !/雪/.test(text) ? "霜" : "雪" };
  }
  if (/雨/.test(text)) {
    let label = "雨";
    if (/夜雨/.test(text)) label = "夜雨";
    else if (/细雨|小雨|微雨/.test(text)) label = "细雨";
    return { kind: "rain", label };
  }
  if (/风/.test(text)) {
    let label = "风";
    if (/西风|秋风/.test(text)) label = "西风";
    else if (/东风/.test(text)) label = "东风";
    else if (/春风/.test(text)) label = "春风";
    return { kind: "wind", label };
  }
  return null;
}

function renderReaderWeather(p) {
  if (!el.rWeather) return;
  const item = readerWeatherFor(p);
  el.rWeather.hidden = true;
  el.rWeather.removeAttribute("data-weather");
  if (el.rWeatherNote) {
    el.rWeatherNote.hidden = true;
    el.rWeatherNote.textContent = "";
  }
  if (!item) return;
  el.rWeather.dataset.weather = item.kind;
  void el.rWeather.offsetWidth;
  el.rWeather.hidden = false;
  if (el.rWeatherNote) {
    el.rWeatherNote.textContent = item.label;
    el.rWeatherNote.hidden = false;
  }
}

// 纸上的光：一首诗只留一种光。天气在时，光让位。
// 灯最具体，暮次之，月最宽；同一首里同时出现时，取更近的那一种。
function readerLightFor(p) {
  if (readerWeatherFor(p)) return null;
  const text = readerLightText(p);
  if (/灯|烛|渔火|银釭|红烛|孤灯|寒灯|灯火|灯花|挑灯|剪烛|炉火|火炉/.test(text)) {
    return { kind: "lamp" };
  }
  if (/夕阳|斜阳|落日|残阳|日暮|暮色|黄昏|晚照|斜晖|余晖|落照|夕照|晚霞|暮云|日斜|斜日/.test(text)) {
    return { kind: "dusk" };
  }
  if (/明月|月光|月明|月华|月轮|月影|月色|月照|月出|月落|月下|对月|望月|江月|山月|湖月|秋月|春月|新月|残月|冷月|孤月|夜月|片月|半月|月/.test(text) &&
      !/岁月|月氏|月支|月日|月令|月钱/.test(text)) {
    return { kind: "moon" };
  }
  return null;
}

function renderReaderLight(p) {
  if (!el.rLight) return;
  const item = readerLightFor(p);
  el.rLight.hidden = true;
  el.rLight.removeAttribute("data-light");
  if (!item) return;
  el.rLight.dataset.light = item.kind;
  void el.rLight.offsetWidth;
  el.rLight.hidden = false;
}

if (el.readerScroll) {
  el.readerScroll.addEventListener("scroll", () => hideEyeNote(), { passive: true });
}
window.addEventListener("resize", () => hideEyeNote(), { passive: true });


// ── 一诗一路：读一首诗，只摊开它的一条路 ────────────────
let routeSheetEl = null;
let routeSheetLastFocus = null;

function ensureRouteSheet() {
  if (routeSheetEl) return routeSheetEl;
  const root = make("div", "route-sheet");
  root.hidden = true;
  root.setAttribute("aria-hidden", "true");
  const scrim = make("div", "route-sheet-scrim");
  scrim.onclick = () => closeRouteSheet();
  const panel = make("div", "route-sheet-panel");
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-modal", "true");
  panel.setAttribute("aria-label", "一诗一路");
  const close = make("button", "route-sheet-close", "×");
  close.type = "button";
  close.setAttribute("aria-label", "收起诗路");
  close.onclick = () => closeRouteSheet();
  const inner = make("div", "route-sheet-inner");
  panel.appendChild(close);
  panel.appendChild(inner);
  root.appendChild(scrim);
  root.appendChild(panel);
  document.body.appendChild(root);
  routeSheetEl = root;
  return root;
}

function closeRouteSheet() {
  if (!routeSheetEl || routeSheetEl.hidden) return;
  routeSheetEl.classList.remove("in");
  routeSheetEl.hidden = true;
  routeSheetEl.setAttribute("aria-hidden", "true");
  if (routeSheetLastFocus && document.contains(routeSheetLastFocus)) {
    routeSheetLastFocus.focus({ preventScroll: true });
  }
  routeSheetLastFocus = null;
}

// 把几站连成一条不僵直的线：Catmull-Rom 转三次贝塞尔
function travelCurve(stops) {
  const pts = stops.map((s) => [Number(s.x) || 0, Number(s.y) || 0]);
  if (!pts.length) return "";
  if (pts.length === 1) return `M${pts[0][0]} ${pts[0][1]}`;
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const tension = 0.78;
    const c1 = [p1[0] + ((p2[0] - p0[0]) / 6) * tension, p1[1] + ((p2[1] - p0[1]) / 6) * tension];
    const c2 = [p2[0] - ((p3[0] - p1[0]) / 6) * tension, p2[1] - ((p3[1] - p1[1]) / 6) * tension];
    d += ` C${c1[0].toFixed(2)} ${c1[1].toFixed(2)} ${c2[0].toFixed(2)} ${c2[1].toFixed(2)} ${p2[0]} ${p2[1]}`;
  }
  return d;
}

function renderPoemRouteMap(box, route) {
  const stops = (route.stops || []).filter(
    (s) => Number.isFinite(Number(s.x)) && Number.isFinite(Number(s.y))
  );
  if (!stops.length) return;
  const map = make("div", "travel-map route-map");
  map.innerHTML = MAP_SVG_INK + MAP_SCENE;
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "travel-route route-route is-in");
  svg.setAttribute("viewBox", "0 0 100 100");
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("aria-hidden", "true");
  const d = travelCurve(stops);
  svg.innerHTML =
    `<path class="travel-route-halo" d="${d}"></path>` +
    `<path class="travel-route-line" d="${d}"></path>`;
  map.appendChild(svg);
  const compact = stops.length >= 4;
  stops.forEach((stop, i) => {
    const side = ["left", "right", "top", "bottom"].includes(stop.label) ? stop.label : "right";
    const marker = make("button", `travel-stop route-stop label-${side}${compact ? " route-stop-num" : ""}`);
    marker.type = "button";
    marker.style.left = `${Number(stop.x)}%`;
    marker.style.top = `${Number(stop.y)}%`;
    marker.style.setProperty("--i", i);
    marker.title = stop.line || stop.place;
    marker.appendChild(make("span", "travel-stop-dot"));
    const label = make("span", "travel-stop-label");
    if (compact) {
      label.appendChild(make("span", "route-stop-index", String(i + 1).padStart(2, "0")));
    } else {
      label.appendChild(make("span", "route-stop-place", stop.place));
    }
    marker.appendChild(label);
    map.appendChild(marker);
  });
  box.appendChild(map);
}

function openRouteSheet(p) {
  const route = p && POEM_ROUTES[String(p.id)];
  if (!route) return;
  const root = ensureRouteSheet();
  routeSheetLastFocus = document.activeElement;
  const inner = root.querySelector(".route-sheet-inner");
  inner.innerHTML = "";

  const head = make("div", "route-head");
  head.appendChild(make("span", "route-kicker", `一诗一路 · ${route.author || p.author || ""}`));
  head.appendChild(make("h2", "route-title", route.title || p.title || "无题"));
  if (route.note) head.appendChild(make("p", "route-note", route.note));
  inner.appendChild(head);

  const mapBox = make("div", "route-map-box");
  renderPoemRouteMap(mapBox, route);
  inner.appendChild(mapBox);

  const list = make("div", "route-stops");
  (route.stops || []).forEach((stop, i) => {
    const row = make("div", "route-stop-row");
    row.appendChild(make("span", "route-stop-i", String(i + 1).padStart(2, "0")));
    const copy = make("div", "route-stop-copy");
    copy.appendChild(make("div", "route-stop-name", stop.place));
    if (stop.line) copy.appendChild(make("div", "route-stop-line", stop.line));
    if (stop.event) copy.appendChild(make("div", "route-stop-event", stop.event));
    row.appendChild(copy);
    list.appendChild(row);
  });
  inner.appendChild(list);

  root.hidden = false;
  root.setAttribute("aria-hidden", "false");
  root.classList.remove("in");
  requestAnimationFrame(() => root.classList.add("in"));
  const close = root.querySelector(".route-sheet-close");
  if (close) close.focus({ preventScroll: true });
}

function bindRouteBtn(p) {
  if (!el.routeBtn) return;
  const route = p && POEM_ROUTES[String(p.id)];
  el.routeBtn.hidden = !route;
  if (!route) return;
  el.routeBtn.onclick = () => openRouteSheet(p);
}

function playPoemInk(container, delay) {
  if (!container) return;
  const rows = Array.from(container.querySelectorAll(".poem-line"));
  if (!rows.length) return;
  const wait = Math.max(0, Number(delay) || 0);
  clearTimeout(container._inkTimer);
  container.classList.remove("is-inking");
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    rows.forEach((row) => row.style.removeProperty("--ink-delay"));
    return;
  }
  // 每行 35ms 错峰；长诗延迟封顶；翻页时整段晚 wait 起笔，总时长仍约 495ms。
  const cap = Math.max(0, 235 - wait);
  rows.forEach((row, i) => {
    row.style.setProperty("--ink-delay", (Math.min(i * 35, cap) + wait) + "ms");
  });
  void container.offsetWidth;
  container.classList.add("is-inking");
  container._inkTimer = setTimeout(() => {
    container.classList.remove("is-inking");
    rows.forEach((row) => row.style.removeProperty("--ink-delay"));
  }, 520);
}

function playPagePush(dir) {
  if (!dir) return;
  const paper = el.reader && el.reader.querySelector(".reader-paper");
  if (!paper) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  clearTimeout(paper._pushTimer);
  paper.classList.remove("is-page-push");
  paper.style.setProperty("--push-x", dir > 0 ? "-3px" : "3px");
  void paper.offsetWidth;
  paper.classList.add("is-page-push");
  paper._pushTimer = setTimeout(() => {
    paper.classList.remove("is-page-push");
    paper.style.removeProperty("--push-x");
  }, 300);
}

function openReader(p, anchorLine, pushDir, resume) {
  state.current = p;
  remember(p);
  const g = p.genre || "";
  const d = p.dynasty || "";
  el.rKicker.textContent = d && g.indexOf(d) < 0 ? `${g} · ${d}` : g;
  el.rTitle.textContent = p.title || "无题";
  el.rAuthor.textContent = `${p.author || "佚名"}${p.dynasty ? " · " + p.dynasty : ""}`;
  el.readerCrumb.textContent = `${p.author || "佚名"}　·　${p.title || "无题"}`;
  // 左栏右缘的淡色竖排小字：整段标题，不再取单字
  const tail = (p.title || "诗").trim().split(/[\s·、，,]+/).filter(Boolean).pop() || "诗";
  el.rMark.textContent = tail.slice(0, 6);
  paintBody(el.rBody, p);
  applyPoemEye(p);
  applyPoemBranch(p);
  renderReaderScene(p);
  bindRouteBtn(p);
  el.rMeta.innerHTML = "";
  el.rMeta.appendChild(buildMeta(p));
  renderReaderSpecimen(p);
  renderReaderWeather(p);
  renderReaderLight(p);
  el.rSections.innerHTML = "";
  el.rSections.appendChild(buildDetailSections(p));
  loadAnnot(p);
  renderMore(p);

  el.reader.hidden = false;
  document.body.style.overflow = "hidden";
  const resumeData = readResume(p.id);
  const savedPos = resumeData && Number.isFinite(Number(resumeData.pos))
    ? Math.max(0, Math.round(Number(resumeData.pos)))
    : readReaderPos(p.id);
  const resumeLine = resume ? (anchorLine || (resumeData && resumeData.line) || "") : anchorLine;
  el.readerScroll.scrollTop = 0;
  requestAnimationFrame(() => {
    el.reader.classList.add("in");
    if (resume) setFocus(!!(resumeData && resumeData.focus), true);
    playPagePush(pushDir);
    playPoemInk(el.rBody, pushDir ? 60 : 0);
    if (!resumeLine && savedPos > 0) el.readerScroll.scrollTop = savedPos;
    requestAnimationFrame(() => {
      syncSpine();
      if (resumeLine) scrollReaderToLine(resumeLine, !!resume);
    });
  });
}

function scrollReaderToLine(line, markResume) {
  const target = norm(line);
  if (!target || !el.rBody) return;
  const rows = Array.from(el.rBody.querySelectorAll(".poem-line"));
  const textOf = (row) => norm((row.querySelector(".line-text") || {}).textContent || "");
  let hit = rows.find((row) => textOf(row) === target);
  if (!hit) {
    hit = rows.find((row) => {
      const t = textOf(row);
      return t && (t.includes(target) || target.includes(t));
    });
  }
  if (!hit) {
    // 底本与读迹摘句常有一两个字不同（黄河 / 黄砂），按字面重合取最近一行。
    let best = null;
    let bestScore = 0;
    rows.forEach((row) => {
      const t = textOf(row);
      if (!t) return;
      const score = Array.from(target).filter((ch) => t.includes(ch)).length /
        Math.max(target.length, t.length);
      if (score > bestScore) {
        bestScore = score;
        best = row;
      }
    });
    if (best && bestScore >= 0.58) hit = best;
  }
  if (!hit) return;
  const oldTag = hit.querySelector(".resume-tag");
  if (oldTag) oldTag.remove();
  if (markResume) {
    const tag = make("span", "resume-tag", "读到");
    const text = hit.querySelector(".line-text");
    if (text) text.after(tag);
    else hit.appendChild(tag);
  }
  hit.classList.add("is-read-here");
  const rr = hit.getBoundingClientRect();
  const sr = el.readerScroll.getBoundingClientRect();
  const top = el.readerScroll.scrollTop + rr.top - sr.top - sr.height / 2 + rr.height / 2;
  el.readerScroll.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  clearTimeout(hit._readHereTimer);
  hit._readHereTimer = setTimeout(() => {
    hit.classList.remove("is-read-here");
    const tag = hit.querySelector(".resume-tag");
    if (tag) tag.remove();
  }, 2600);
}

function closeReader() {
  saveResume(state.current);
  hideEyeNote(true);
  if (el.rLight) el.rLight.hidden = true;
  closeRouteSheet();
  setFocus(false);
  clearPoemBranch();
  if (el.spine) el.spine.hidden = true;
  el.reader.classList.remove("in");
  el.reader.hidden = true;
  if (el.sheet.hidden && el.authorPage.hidden) document.body.style.overflow = "";
}

// ── 诗人主页 ────────────────────────────────────────────
// 小传里多数写着「字×× / 号××」，落款直接从这里取；没有小传的名家兜底。
const POET_ALIAS = {
  李白: "字太白", 杜甫: "字子美", 白居易: "字乐天", 王维: "字摩诘",
  孟浩然: "字浩然", 苏轼: "字子瞻", 李清照: "号易安居士", 辛弃疾: "字幼安",
  陆游: "字务观", 李商隐: "字义山", 杜牧: "字牧之", 刘禹锡: "字梦得",
  柳宗元: "字子厚", 韩愈: "字退之", 欧阳修: "字永叔", 王安石: "字介甫",
  范仲淹: "字希文", 晏殊: "字同叔", 柳永: "字耆卿", 秦观: "字少游",
  周邦彦: "字美成", 姜夔: "字尧章", 元稹: "字微之", 高适: "字达夫",
  王昌龄: "字少伯", 李贺: "字长吉", 温庭筠: "字飞卿", 韦庄: "字端己",
  李煜: "字重光", 纳兰性德: "字容若", 曹操: "字孟德", 曹植: "字子建",
  陶渊明: "字元亮", 谢灵运: "字灵运", 鲍照: "字明远", 庾信: "字子山",
  屈原: "字原", 宋玉: "字子渊", 王勃: "字子安", 贺知章: "字季真",
  王之涣: "字季凌", 孟郊: "字东野", 贾岛: "字浪仙", 元好问: "字裕之",
};

function poetAliasOf(name, bio) {
  if (POET_ALIAS[name]) return POET_ALIAS[name];
  const text = bio || "";
  const zi = text.match(/字\s*([\u4e00-\u9fa5]{1,2})\s*[，。；、,;：:\s]/);
  if (zi) return "字" + zi[1];
  const hao = text.match(/号\s*([\u4e00-\u9fa5]{1,4})\s*[，。；、,;：:\s]/);
  if (hao) return "号" + hao[1];
  return "";
}

function poetYearsOf(life, bio, name) {
  if (!Array.isArray(life)) life = [];
  const items = [];
  life.forEach((row) => {
    if (row == null) return;
    let raw = "";
    let note = "";
    if (Array.isArray(row)) {
      if (!row.length) return;
      raw = String(row[0] == null ? "" : row[0]).trim();
      note = String(row[1] == null ? "" : row[1]);
    } else {
      raw = String(row).trim();
    }
    const m = raw.match(/\d{1,4}/);
    if (!m) return;
    if (/(不详|未详|无考|不詳|未詳|無考)/.test(raw + note)) return;
    let y = Number(m[0]);
    if (!y || y >= 2200) return;
    if (/(公元前|前)/.test(raw) || Number(raw) < 0) y = -y;
    const approx = /[约約]/.test(raw) || /(约|約|前后|前後|左右|大约|大約)/.test(note);
    items.push({ y, approx });
  });
  // 小传兜底只认「姓名后紧跟括号」的明确生卒区间。
  // 不能从整段叙述里取第一个区间：严羽的「1192～1197」是生年范围，
  // 元好问的「1119—1125」是宣和年号，不是生卒年。
  if (items.length < 2 && name) {
    const text = String(bio || "");
    const rangeSrc = "([约約]?)\\s*((?:公元前|前)?\\s*\\d{3,4})\\s*年?\\s*([？?]?)\\s*[—–\\-－−~～至]+\\s*([约約]?)\\s*((?:公元前|前)?\\s*\\d{3,4})\\s*年?\\s*([？?]?)";
    const n = String(name || "").trim();
    if (n.length >= 2) {
      const escaped = n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const range = text.match(new RegExp(escaped + "\\s*[（(]\\s*" + rangeSrc + "\\s*[）)]"));
      if (range) {
        const parse = (prefix, value, question) => {
          const rawYear = value.replace(/\s/g, "");
          const year = Number((rawYear.match(/\d{1,4}/) || [0])[0]);
          const bc = /公元前|前/.test(rawYear);
          return { y: bc ? -year : year, approx: /[约約]/.test(prefix) || /[？?]/.test(question) };
        };
        const a = parse(range[1], range[2], range[3]);
        const b = parse(range[4], range[5], range[6]);
        if (a.y && b.y && a.y < b.y && b.y - a.y <= 150) items.splice(0, items.length, a, b);
      }
    }
  }
  if (!items.length) return "生卒年不详";
  const fmt = (it) => `${it.approx ? "约" : ""}${it.y < 0 ? "前" + Math.abs(it.y) : it.y}`;
  if (items.length === 1) return fmt(items[0]);
  return `${fmt(items[0])}—${fmt(items[items.length - 1])}`;
}

function poetSealText(name, alias) {
  // 朱印里放两字：有字号就取字号的头两字（太白、子美、易安、容若），
  // 没有就取姓名的末两字；两字印比单字更像名章。
  const raw = (name || "").trim();
  // 总集、选集、佚名、作者/整理者与「作品」类条目不是一个人，不盖名章。
  if (!raw || /[□�]/.test(raw) || raw.startsWith("《")) return "";
  if (/(無名|无名|佚名|不詳|不详|未詳|未详|無考|无考|缺名|闕名|阙名|失姓|失名|失撰|知錄|知录|某名公|崇寧名賢|崇宁名贤|歌辭|歌辞|總集|总集|選集|选集|殘題|残題|残题|殘句|残句|衆詩人|众诗人|作品|作者|輯錄|辑录|整理|編輯|编辑|主編|主编|鬼)/.test(raw)) return "";
  // 合署名（道鏡　善導、賀知章、源乾曜）没有单一人名可刻；
  // 名字里仍有未定字（趙與{𥫗/？/心}）也不猜字，宁可留白。
  if (/[、，,　]/.test(raw)) return "";
  if (/[{｛][^{}｝]*[}｝]|[?？]/.test(raw)) return "";
  // 去掉库内用来区分重名的尾号（王炎2、曹菘〖1〗）和不确定字的括号；
  // 但保留方括号里的异文（耿[湋] → 耿湋）。
  const cleanName = raw
    .replace(/[〖【\[][0-9０-９]+[〗】\]]$/g, "")
    .replace(/[0-9０-９]+$/g, "")
    .replace(/[{｛][^{}｝]*[}｝]/g, "")
    .replace(/[\[\]【】〖〗]/g, "")
    .replace(/[？?]/g, "")
    .trim();
  if (!cleanName) return "";
  const sealFixes = { "鮑氏君[徽]微": "君徽", "軒轅集": "軒轅" };
  if (sealFixes[raw]) return sealFixes[raw];
  // 帝王条目常写成「太宗皇帝李世民」「明皇帝」：有本名就用本名，
  // 只有庙号没有本名的（太宗皇帝、明皇帝）不刻「皇帝」二字。
  let nameForSeal = cleanName;
  const emperor = nameForSeal.match(/^.{1,4}?皇帝(.+)$/);
  if (emperor) {
    const personal = emperor[1].trim();
    if (personal) nameForSeal = personal;
    else return "";
  } else if (/皇帝$/.test(nameForSeal)) {
    return "";
  }
  nameForSeal = nameForSeal.replace(/^(?:女學士|女学士)/, "");
  const wife = nameForSeal.match(/妻(.+)$/);
  if (wife) {
    const spouse = wife[1].trim();
    if (spouse.length >= 2) return spouse.slice(0, 2);
  }
  const a = (alias || "").replace(/^[字号]/, "");
  if (a.length >= 2) return a.slice(0, 2);
  const base = nameForSeal.split(/[《（(【\[、，,　]/)[0].trim();
  const clean = base.replace(/[氏子]$/g, "");
  const source = clean.length >= 2 ? clean : base;
  if (source.length <= 1) return source || "诗";
  // 两到四字取末两字（清照、性德、弃疾）；五字以上或带「夫人 / 居士」的
  // 长名取头两字（花蕊、东坡），免得把后缀刻进印里。
  if (source.length >= 5 || /(夫人|居士|先生|山人|道人)/.test(source)) {
    return source.slice(0, 2);
  }
  return source.slice(-2);
}

const authorState = { name: "", page: 1, size: 40, total: 0, allTotal: 0, genre: "", seq: 0 };

function renderNet(net) {
  const box = el.aNet;
  if (!box) return;
  box.innerHTML = "";
  if (!net || net.pending) {
    box.hidden = false;
    box.appendChild(make("div", "net-head", "他与谁往来"));
    box.appendChild(make("div", "net-pending", "交游数据正在整理，回头再看看。"));
    return;
  }
  const out = net.out || [];
  const inn = net.in || [];
  if (!out.length && !inn.length) {
    box.hidden = false;
    box.appendChild(make("div", "net-head", "他与谁往来"));
    box.appendChild(make("div", "net-empty", "暂无交游记载"));
    return;
  }
  box.hidden = false;
  box.appendChild(make("div", "net-head", "他与谁往来"));

  const rowOf = (label, list, total) => {
    if (!list.length) return;
    const row = make("div", "net-row");
    row.appendChild(make("span", "net-label", label));
    list.forEach((x) => {
      const b = make("button", "net-tag");
      b.type = "button";
      b.appendChild(document.createTextNode(x.name));
      if (x.n > 1) b.appendChild(make("span", "net-cnt", String(x.n)));
      b.title = `${x.rel}《${x.title}》`;
      b.onclick = () => openAuthor(x.name);
      row.appendChild(b);
    });
    if (total > list.length) row.appendChild(make("span", "net-more", `共 ${total} 人`));
    box.appendChild(row);
  };
  rowOf("写给", out, net.out_total);
  rowOf("收到", inn, net.in_total);
}

function renderAuthorFilter(data) {
  const box = el.aFilter;
  if (!box) return;
  box.innerHTML = "";
  const genres = data.genres || [];
  if (genres.length < 2) {
    box.hidden = true;
    return;
  }
  box.hidden = false;
  const active = data.genre || "全部";
  const items = [{ name: "全部", count: data.all_total || data.total }].concat(genres);
  items.forEach((g) => {
    const b = make("button", "chip" + (g.name === active ? " on" : ""),
      `${g.name} ${Number(g.count || 0).toLocaleString()}`);
    b.type = "button";
    b.dataset.genre = g.name === "全部" ? "" : g.name;
    b.onclick = () => loadAuthorGenre(b.dataset.genre);
    box.appendChild(b);
  });
}

function markAuthorGenre(genre) {
  if (!el.aFilter) return;
  [...el.aFilter.querySelectorAll(".chip")].forEach((b) => {
    b.classList.toggle("on", (b.dataset.genre || "") === (genre || ""));
  });
}

async function loadAuthorGenre(genre) {
  if (!authorState.name) return;
  const seq = ++authorState.seq;
  authorState.genre = genre;
  markAuthorGenre(genre);
  authorState.page = 1;
  el.aWorks.innerHTML = "";
  el.aMore.hidden = true;
  el.aWorksTitle.textContent = genre ? `${genre} · …` : "全部作品 · …";
  const qs = new URLSearchParams({
    name: authorState.name, page: 1, size: authorState.size, genre,
  });
  const data = await fetch("/api/author?" + qs.toString()).then((r) => r.json());
  if (seq !== authorState.seq || data.error) return;
  renderAuthor(data, false);
}

const AUTHOR_ART_PICK = {
  李白: 345182,   // 早发白帝城
  杜甫: 345175,   // 望岳
  王维: 311962,   // 山居秋暝
  苏轼: 333287,   // 水调歌头
  白居易: 312006, // 长恨歌
};
// 没有定稿诗境画的诗人，也给一幅通用的纸上小景；不冒充某一首的配图。
const AUTHOR_FALLBACK_ART = [
  "/scenes/author-fallback/shore.webp",
  "/scenes/author-fallback/moon.webp",
  "/scenes/author-fallback/mountain.webp",
  "/scenes/author-fallback/window.webp",
  "/scenes/author-fallback/boat.webp",
  "/scenes/author-fallback/frontier.webp",
];
function authorFallbackArt(name) {
  let h = 0;
  for (const ch of String(name || "")) h = (h + ch.codePointAt(0)) % AUTHOR_FALLBACK_ART.length;
  return AUTHOR_FALLBACK_ART[h];
}

// 节日与节气详情：用四时画卷的一角作页首，不另造题字。
const SEASON_FRONTIS_ART = {
  spring: "/scenes/theme-season-spring.webp",
  summer: "/scenes/theme-season-summer.webp",
  autumn: "/scenes/theme-season-autumn.webp",
  winter: "/scenes/theme-season-winter.webp",
};
const SEASON_WORD = { spring: "春", summer: "夏", autumn: "秋", winter: "冬" };
const FESTIVAL_FRONTIS = {
  春节: ["spring", "岁首春回"],
  元宵: ["spring", "上元春信"],
  清明: ["spring", "春山踏青"],
  端午: ["summer", "夏水龙舟"],
  七夕: ["autumn", "秋河星渡"],
  中秋: ["autumn", "秋山月满"],
  重阳: ["autumn", "秋山登高"],
  除夕: ["winter", "冬雪守岁"],
};
const SOLAR_TERMS = [
  "立春", "雨水", "惊蛰", "春分", "清明", "谷雨",
  "立夏", "小满", "芒种", "夏至", "小暑", "大暑",
  "立秋", "处暑", "白露", "秋分", "寒露", "霜降",
  "立冬", "小雪", "大雪", "冬至", "小寒", "大寒",
];
const SOLAR_FRONTIS_NOTE = {
  立春: "东风解冻", 雨水: "草木萌动", 惊蛰: "桃始华", 春分: "玄鸟至",
  清明: "桐始华", 谷雨: "萍始生", 立夏: "蝼蝈鸣", 小满: "苦菜秀",
  芒种: "螳螂生", 夏至: "鹿角解", 小暑: "温风至", 大暑: "萤火照夜",
  立秋: "凉风至", 处暑: "鹰乃祭鸟", 白露: "鸿雁来", 秋分: "雷始收声",
  寒露: "鸿雁来宾", 霜降: "豺乃祭兽", 立冬: "水始冰", 小雪: "虹藏不见",
  大雪: "鹖鴠不鸣", 冬至: "蚯蚓结", 小寒: "雁北乡", 大寒: "鸡始乳",
};
const ERA_FRONTIS = {
  初唐: ["/scenes/312065.webp", "四杰破齐"],
  盛唐: ["/scenes/345182.webp", "气象万千"],
  中唐: ["/scenes/312006.webp", "元和体变"],
  晚唐: ["/scenes/theme-season-autumn.webp", "夕阳向晚"],
  北宋: ["/scenes/333287.webp", "以文为诗"],
  南宋: ["/scenes/345149.webp", "山河半壁"],
  元: ["/scenes/scene-mountain-ink.webp", "曲代诗兴"],
  清: ["/scenes/panel-shore-ink.webp", "词学中兴"],
};
function solarSeason(name) {
  const i = SOLAR_TERMS.indexOf(String(name || ""));
  return ["spring", "summer", "autumn", "winter"][Math.floor(i / 6)] || "spring";
}
function showFrontisArt(src, cap, seal) {
  if (!el.cipaiFrontis) return;
  el.cipaiFrontis.classList.remove("is-alpha");
  el.cipaiFrontisImg.src = src;
  el.cipaiFrontisCap.textContent = cap || "四时";
  if (el.cipaiFrontisSeal) el.cipaiFrontisSeal.textContent = seal || "时";
  el.cipaiFrontis.hidden = false;
}
function showSeasonFrontis(season, cap, seal) {
  showFrontisArt(
    SEASON_FRONTIS_ART[season] || SEASON_FRONTIS_ART.spring,
    cap || ("四时 · " + (SEASON_WORD[season] || "春")),
    seal || "时"
  );
}
function authorArtScene(name, items) {
  const preferred = AUTHOR_ART_PICK[name];
  if (preferred && READER_SCENES[String(preferred)]) {
    return READER_SCENES[String(preferred)];
  }
  return firstSceneForItems(items);
}

function playLifeLine(container) {
  if (!container) return;
  const list = container.querySelector(".life-list");
  const items = Array.from(container.querySelectorAll(".life-item"));
  if (!list || !items.length) return;
  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  clearTimeout(container._lifeTimer);
  list.classList.remove("is-life");
  items.forEach((it) => it.classList.remove("is-life"));
  if (reduced) return;
  items.forEach((it, i) => {
    const step = Math.min(i * 55, 330);
    it.style.setProperty("--life-delay", (step + 120) + "ms");
    it.style.setProperty("--life-text-delay", (step + 60) + "ms");
  });
  void list.offsetWidth;
  list.classList.add("is-life");
  items.forEach((it) => it.classList.add("is-life"));
  container._lifeTimer = setTimeout(() => {
    list.classList.remove("is-life");
    items.forEach((it) => {
      it.classList.remove("is-life");
      it.style.removeProperty("--life-delay");
      it.style.removeProperty("--life-text-delay");
    });
  }, 900);
}

function renderAuthor(data, append) {
  authorState.total = data.total;
  authorState.allTotal = data.all_total || data.total;
  authorState.genre = data.genre || "";
  const poetName = data.name || "";
  const alias = poetAliasOf(poetName, data.bio);
  const dynasty = data.dynasty || "";
  const sealText = poetSealText(poetName, alias);
  const years = sealText ? poetYearsOf(data.life, data.bio, poetName) : "";
  el.aName.textContent = poetName;
  el.aName.classList.toggle("is-long", poetName.length >= 4);
  el.aName.classList.toggle("is-xlong", poetName.length >= 5);
  el.aSeal.textContent = sealText;
  el.aSeal.classList.toggle("is-two", el.aSeal.textContent.length > 1);
  el.aSigAlias.textContent = alias;
  el.aSigAlias.hidden = !alias;
  el.aSigDyn.textContent = dynasty;
  el.aSigDyn.hidden = !dynasty;
  el.aSigYears.textContent = years;
  el.aSigYears.hidden = !years;
  el.aSigDot.hidden = !(alias && dynasty);
  el.aSigDot2.hidden = !(years && (alias || dynasty));
  el.aSigMeta.hidden = !(alias || dynasty || years);
  el.aSub.textContent = `收录 ${Number(authorState.allTotal).toLocaleString()} 首`;
  el.authorCrumb.textContent = `${poetName}　·　${dynasty || "佚名"}`;
  el.aMark.textContent = "";
  el.aBio.textContent = data.bio || "暂无小传，这位诗人的生平资料尚未收录。";

  if (el.aArt) {
    const artScene = authorArtScene(poetName, data.items);
    const artSrc = poetName.length <= 3
      ? (artScene && artScene.src) || authorFallbackArt(poetName)
      : "";
    if (artSrc) {
      el.aArtImg.src = artSrc;
      el.aArt.hidden = false;
      el.aArt.setAttribute("aria-hidden", "false");
    } else {
      el.aArt.hidden = true;
      el.aArtImg.removeAttribute("src");
    }
  }

  el.aLife.innerHTML = "";
  const life = data.life || [];
  el.aLife.hidden = !life.length;
  if (life.length) {
    el.aLife.appendChild(make("div", "life-k", "一生"));
    const list = make("div", "life-list");
    life.forEach((row) => {
      const it = make("div", "life-item");
      it.appendChild(make("span", "life-y", String(row[0])));
      it.appendChild(make("span", "life-t", row[1] || ""));
      list.appendChild(it);
    });
    el.aLife.appendChild(list);
    if (!append) playLifeLine(el.aLife);
  }

  el.aPairs.innerHTML = "";
  const pairs = data.pairs || [];
  el.aPairs.hidden = !pairs.length;
  if (pairs.length) {
    el.aPairs.appendChild(make("span", "pair-k", "并称"));
    pairs.forEach((p) => {
      const c = make("button", "pair-chip", p.name);
      if ((p.with || []).length) c.title = "与 " + p.with.join("、") + " 并称";
      c.onclick = () => openPair(p.name);
      el.aPairs.appendChild(c);
    });
  }

  el.aEra.innerHTML = "";
  const eraPals = data.same_era || [];
  el.aEra.hidden = !eraPals.length;
  if (eraPals.length) {
    el.aEra.appendChild(make("span", "pair-k", "同时代"));
    eraPals.forEach((n) => {
      const c = make("button", "pair-chip", n);
      c.onclick = () => openAuthor(n);
      el.aEra.appendChild(c);
    });
  }

  el.aFamous.innerHTML = "";
  if (data.famous && data.famous.length) {
    el.aFamous.appendChild(make("div", "author-famous-title", "千古名句"));
    data.famous.forEach((l) => el.aFamous.appendChild(make("div", "author-famous-line", l)));
  }

  if (!append && !data.genre) renderNet(data.network);

  if (!append) renderAuthorFilter(data);
  const gname = data.genre || "";
  el.aWorksTitle.textContent = gname
    ? `${gname} · ${Number(data.total).toLocaleString()}`
    : (data.all_total
      ? `全部作品 · ${Number(data.all_total).toLocaleString()}`
      : "全部作品");

  if (!append) el.aWorks.innerHTML = "";
  if (!(data.items || []).length) {
    el.aWorks.appendChild(make("div", "empty",
      gname ? "这一体裁下还没有收录作品。" : "这位诗人名下还没有收录作品。"));
  }
  (data.items || []).forEach((p) => {
    const it = make("article", "work-item");
    it.dataset.pid = p.id;
    const head = make("div", "work-head");
    head.appendChild(make("div", "work-title", p.short_title || p.title || "无题"));
    if (p.genre) head.appendChild(make("span", "work-genre", p.genre));
    it.appendChild(head);
    if (p.excerpt) it.appendChild(make("div", "work-excerpt", p.excerpt));
    it.onclick = () => openPoem(p.id);
    el.aWorks.appendChild(it);
  });

  el.aMore.hidden = data.page * data.size >= data.total;
  el.aMore.textContent = "再翻一页 ↓";
}

async function openAuthor(name) {
  const seq = ++authorState.seq;
  authorState.name = name;
  authorState.page = 1;
  authorState.total = 0;
  authorState.allTotal = 0;
  authorState.genre = "";

  if (!el.reader.hidden) closeReader();
  el.authorPage.hidden = false;
  el.authorPage.classList.remove("behind");
  requestAnimationFrame(() => el.authorPage.classList.add("in"));
  el.authorScroll.scrollTop = 0;

  el.aName.textContent = name;
  el.aName.classList.remove("is-long", "is-xlong");
  el.aSeal.textContent = poetSealText(name, "");
  el.aSeal.classList.toggle("is-two", el.aSeal.textContent.length > 1);
  el.aSigMeta.hidden = true;
  el.aSigAlias.textContent = "";
  el.aSigDyn.textContent = "";
  el.aSigYears.textContent = "";
  el.aSigDot2.hidden = true;
  el.aSub.textContent = "正在收录…";
  el.aBio.textContent = "正在翻检这位诗人的作品…";
  el.aWorks.innerHTML = "";
  el.aFilter.innerHTML = "";
  el.aFilter.hidden = true;
  el.aMore.hidden = true;
  if (el.aArt) {
    el.aArt.hidden = true;
    el.aArtImg.removeAttribute("src");
  }
  el.authorCrumb.textContent = name;

  await ensureReaderScenes();
  if (seq !== authorState.seq) return;

  const qs = new URLSearchParams({ name, page: 1, size: authorState.size, genre: "" });
  const data = await fetch("/api/author?" + qs.toString()).then((r) => r.json());
  if (seq !== authorState.seq) return;
  if (data.error) {
    el.aBio.textContent = "没翻到这位诗人，可能是作者名的写法不同。";
    el.aSub.textContent = "";
    el.aSeal.textContent = "";
    el.aSeal.classList.remove("is-two");
    el.aSigMeta.hidden = true;
    el.aSigYears.textContent = "";
    el.aSigDot2.hidden = true;
    el.aWorksTitle.textContent = "全部作品";
    el.aFilter.hidden = true;
    el.aWorks.innerHTML = "";
    if (el.aArt) el.aArt.hidden = true;
    el.aWorks.appendChild(make("div", "empty", "换个简繁写法再试，或从诗句里的署名点进来。"));
    return;
  }
  renderAuthor(data, false);
  history.replaceState(null, "", "#author=" + encodeURIComponent(name));
}

function closeAuthor() {
  el.authorPage.classList.remove("in");
  el.authorPage.hidden = true;
  if (location.hash.startsWith("#author=")) {
    history.replaceState(null, "", location.pathname + location.search);
  }
}

// ── 并称：几个人并排立着，各看各的几首 ──────────────────
async function openPair(name) {
  if (!el.pairPage) return;
  if (!el.reader.hidden) closeReader();
  if (!el.authorPage.hidden) closeAuthor();
  el.pairPage.hidden = false;
  el.pairPage.classList.remove("in");
  requestAnimationFrame(() => el.pairPage.classList.add("in"));
  el.pairScroll.scrollTop = 0;
  el.pairName.textContent = name;
  el.pairEra.textContent = "并称";
  el.pairNote.textContent = "";
  el.pairCrumb.textContent = name;
  el.pairCols.innerHTML = '<div class="empty">正在并置…</div>';
  let d;
  try {
    d = await fetch("/api/pair?name=" + encodeURIComponent(name)).then((r) => r.json());
  } catch (_) {
    el.pairCols.innerHTML = '<div class="empty">没连上，再试一次。</div>';
    return;
  }
  if (d.error) {
    el.pairCols.innerHTML = '<div class="empty">没找到这一组。</div>';
    return;
  }
  el.pairEra.textContent = (d.era ? d.era + " · " : "") + "并称";
  el.pairNote.textContent = d.note || "";
  el.pairCols.innerHTML = "";
  await ensureReaderScenes().catch(() => {});
  const frag = document.createDocumentFragment();
  el.pairCols.classList.toggle("pair-cols-many", (d.members || []).length > 3);
  (d.members || []).forEach((m) => {
    const col = make("div", "pair-col");
    const head = make("div", "pair-col-head");
    const ident = make("div", "pair-ident");
    const nm = make("div", "pc-name", m.name);
    nm.onclick = () => openAuthor(m.name);
    ident.appendChild(nm);
    ident.appendChild(
      make("div", "pc-sub",
        `${m.dynasty || ""}${m.dynasty ? " · " : ""}收录 ${Number(m.total || 0).toLocaleString()} 首`)
    );
    head.appendChild(ident);
    const scene = authorArtScene(m.name || "", m.items);
    const art = make("figure", "pair-art");
    art.setAttribute("aria-hidden", "true");
    art.appendChild(make("span", "pair-art-cap", "诗心"));
    const frame = make("span", "pair-art-frame");
    const img = document.createElement("img");
    img.alt = "";
    img.loading = "lazy";
    img.decoding = "async";
    img.src = (scene && scene.src) || authorFallbackArt(m.name || "");
    frame.appendChild(img);
    frame.appendChild(make("span", "pair-art-seal", "诗"));
    art.appendChild(frame);
    head.appendChild(art);
    col.appendChild(head);
    if (m.bio) col.appendChild(make("p", "pc-bio", m.bio));
    (m.items || []).forEach((p) => {
      const it = make("div", "pc-item");
      it.appendChild(make("div", "pc-title", p.short_title || p.title || "无题"));
      if (p.excerpt) it.appendChild(make("div", "pc-ex", p.excerpt));
      it.onclick = () => openPoem(p.id);
      col.appendChild(it);
    });
    if (!(m.items || []).length) col.appendChild(make("div", "empty", "这一位名下还没收录作品。"));
    frag.appendChild(col);
  });
  el.pairCols.appendChild(frag);
  history.replaceState(null, "", "#pair=" + encodeURIComponent(name));
}

function closePair() {
  if (!el.pairPage) return;
  el.pairPage.classList.remove("in");
  el.pairPage.hidden = true;
  if (location.hash.startsWith("#pair=")) {
    history.replaceState(null, "", location.pathname + location.search);
  }
}

// ── 详情页里的「接着读」：同作者名篇 + 上下首 ───────────────
const nav = { ids: [], scope: null };
let readerPushDir = 0;

function readIds(scope) {
  if (!scope) return [];
  return Array.from(scope.querySelectorAll("[data-pid]"))
    .map((n) => parseInt(n.dataset.pid, 10))
    .filter((x) => x > 0);
}

function activeScope() {
  return !el.authorPage.hidden && !el.authorPage.classList.contains("behind") ? el.aWorks : el.grid;
}

function openPoem(id, detail, anchorLine, resume) {
  nav.scope = activeScope();
  nav.ids = readIds(nav.scope);
  loadPoem(id, detail, anchorLine, resume);
}

function loadPoem(id, detail, anchorLine, resume) {
  if (state.current && String(state.current.id) !== String(id) && !el.reader.hidden) {
    saveResume(state.current);
  }
  const pushDir = readerPushDir;
  readerPushDir = 0;
  // 从山河图/地点页/诗人页打开诗时记住来处，读页关掉后能原路回去。
  if (!location.hash.startsWith("#p=")) state.sheetBack = location.hash;
  const targetHash = "#p=" + id + (detail ? "&d=1" : "");
  // 用 pushState 而不是 location.hash：后者会再触发一次 hashchange，
  // 把花上读句带下来的 anchor 冲掉。
  if (location.hash !== targetHash) history.pushState(null, "", targetHash);
  lastRoutedHash = targetHash;
  if (!el.authorPage.hidden) el.authorPage.classList.add("behind");
  Promise.all([
    fetch("/api/poem?id=" + id).then((r) => r.json()),
    fetch("/api/favs?poem_id=" + id)
      .then((r) => r.json())
      .catch(() => ({ lines: [], notes: {}, dots: [] })),
  ]).then(([p, fav]) => {
    state.current = p;
    // 深链或「接着读」进来的诗不在当前列表里时，退到同作者名篇，
    // 至少让 ←/→ 还能翻，而不是原地不动。
    if (!readIds(nav.scope).includes(p.id)) {
      nav.ids = [p.id]
        .concat((p.more || []).map((m) => m.id))
        .filter((x, i, a) => x > 0 && a.indexOf(x) === i);
      nav.scope = null;
    }
    pushRecentPoem(p);
    applyPoemBranch(p);
    state.favLines = new Set(fav.lines || []);
    state.favNotes = new Map(Object.entries(fav.notes || {}));
    state.favDots = new Set(fav.dots || []);
    renderSheet(p);
    el.sheet.hidden = false;
    el.sheet.querySelector(".sheet-panel").scrollTop = 0;
    document.body.style.overflow = "hidden";
    if (detail) openReader(p, anchorLine, pushDir, resume);
  });
}

async function loadMoreForNav() {
  if (nav.scope === el.aWorks) {
    if (el.aMore.hidden) return false;
    await el.aMore.onclick();
    return true;
  }
  if (state.mode !== "list" && state.mode !== "imagery") return false;
  if (el.more.hidden) return false;
  await el.more.onclick();
  return true;
}

async function navTo(dir) {
  if (!state.current) return;
  const id = state.current.id;
  let ids = nav.scope ? readIds(nav.scope) : nav.ids.slice();
  let i = ids.indexOf(id);
  if (i < 0) return;
  let j = i + dir;
  if (nav.scope && j >= ids.length && dir > 0) {
    if (await loadMoreForNav()) {
      ids = readIds(nav.scope);
      i = ids.indexOf(id);
      j = i + dir;
    }
  }
  if (j < 0 || j >= ids.length) return;
  readerPushDir = dir;
  loadPoem(ids[j], true);
}

function renderMore(p) {
  el.rMore.innerHTML = "";
  const list = p.more || [];
  const named = p.author && p.author !== "佚名";
  if (!list.length && !named) {
    el.rMore.hidden = true;
    return;
  }
  el.rMore.hidden = false;

  const head = make("div", "read-on-head");
  head.appendChild(make("span", "read-on-kicker", "接着读"));
  if (named) {
    const all = make("button", "read-on-all", "全部作品 →");
    all.type = "button";
    all.onclick = () => openAuthor(p.author);
    head.appendChild(all);
  }
  el.rMore.appendChild(head);

  if (list.length) {
    const grid = make("div", "read-on-grid");
    list.forEach((m) => {
      const b = make("button", "more-card");
      b.type = "button";
      b.appendChild(make("span", "more-title", m.title || "无题"));
      if (m.genre) b.appendChild(make("span", "more-tag", m.genre));
      if (m.excerpt) b.appendChild(make("span", "more-ex", m.excerpt));
      b.onclick = () => loadPoem(m.id, true);
      grid.appendChild(b);
    });
    el.rMore.appendChild(grid);
  }

  const ids = readIds(nav.scope);
  const idx = ids.indexOf(p.id);
  const canMore = nav.scope === el.aWorks ? !el.aMore.hidden : !el.more.hidden;
  const bar = make("div", "read-nav");
  const prev = make("button", "nav-btn", "← 上一首");
  const next = make("button", "nav-btn", "下一首 →");
  prev.type = next.type = "button";
  prev.disabled = idx <= 0;
  next.disabled = idx < 0 || (idx >= ids.length - 1 && !canMore);
  prev.onclick = () => navTo(-1);
  next.onclick = () => navTo(1);
  bar.appendChild(prev);
  bar.appendChild(make("span", "nav-pos", idx >= 0 ? `${idx + 1} / ${ids.length}` : "单篇阅读"));
  bar.appendChild(next);
  el.rMore.appendChild(bar);

  // 地名与同题不是主角，等正文先落定再去取，别跟正文字体抢首屏
  const kick = window.requestIdleCallback || ((f) => setTimeout(f, 90));
  kick(() => loadPoemExtras(p));
}

// 正文下面补两块：诗里走过的地方、同题的别人怎么写
async function loadPoemExtras(p) {
  const id = p.id;
  const [pl, st, si] = await Promise.all([
    fetch("/api/poem_places?poem_id=" + id).then((r) => r.json()).catch(() => ({ items: [] })),
    fetch("/api/same_title?poem_id=" + id).then((r) => r.json()).catch(() => ({ items: [] })),
    fetch("/api/same_imagery?poem_id=" + id).then((r) => r.json()).catch(() => ({ items: [] })),
  ]);
  if (!state.current || state.current.id !== id) return;

  el.rMore.querySelectorAll(".poem-road, .same-block").forEach((n) => n.remove());

  if (pl.items && pl.items.length) {
    const road = make("div", "poem-road");
    road.appendChild(make("span", "poem-road-k", "诗里的地方"));
    pl.items.forEach((it, i) => {
      if (i) road.appendChild(make("span", "poem-road-sep", "→"));
      const b = make("button", "poem-road-p", it.name);
      b.type = "button";
      b.onclick = () => {
        closeReader();
        loadPlace(it.name);
      };
      road.appendChild(b);
    });
    el.rMore.insertBefore(road, el.rMore.firstChild);
  }

  if (st.items && st.items.length) {
    const box = make("div", "same-block");
    const head = make("div", "read-on-head");
    head.appendChild(make("span", "read-on-kicker", "同题"));
    box.appendChild(head);
    const grid = make("div", "read-on-grid");
    st.items.forEach((it) => {
      const b = make("button", "more-card");
      b.type = "button";
      b.appendChild(
        make("span", "more-title", it.author + (it.dynasty ? " · " + it.dynasty : ""))
      );
      if (it.excerpt) b.appendChild(make("span", "more-ex", it.excerpt));
      b.onclick = () => loadPoem(it.id, true);
      grid.appendChild(b);
    });
    box.appendChild(grid);
    el.rMore.appendChild(box);
  }

  if (si.items && si.items.length) {
    const box = make("div", "same-block imag-block");
    const head = make("div", "read-on-head");
    head.appendChild(make("span", "read-on-kicker", "同一意象"));
    if (si.words && si.words.length) {
      head.appendChild(make("span", "imag-words", si.words.map((w) => w.word).join(" · ")));
    }
    box.appendChild(head);
    const grid = make("div", "read-on-grid");
    si.items.forEach((it) => {
      const b = make("button", "more-card");
      b.type = "button";
      b.appendChild(
        make("span", "more-title", it.author + (it.dynasty ? " · " + it.dynasty : ""))
      );
      if (it.line) b.appendChild(make("span", "more-ex", it.line));
      b.onclick = () => loadPoem(it.id, true);
      grid.appendChild(b);
    });
    box.appendChild(grid);
    el.rMore.appendChild(box);
  }
}

function closeSheet(keepHash) {
  closeReader();
  el.sheet.hidden = true;
  el.authorPage.classList.remove("behind");
  document.body.style.overflow = "";
  if (!keepHash && location.hash.startsWith("#p=")) {
    // 回打开诗之前的那一页：山河图、地点页、四时页、诗人页都原路返回。
    const back = state.sheetBack
      || (state.mode === "map"
        ? "#place"
        : state.mode === "place" && placeState.name
          ? "#place=" + encodeURIComponent(placeState.name)
          : state.mode === "season" && state.seasonName
            ? "#season=" + encodeURIComponent(state.seasonName)
            : location.pathname + location.search);
    state.sheetBack = "";
    history.replaceState(null, "", back);
    lastRoutedHash = null;
    routeFromHash();
    setTimeout(setFolio, 260);
  }
}

el.sheet.addEventListener("click", (e) => {
  if (e.target.hasAttribute("data-close")) closeSheet();
});
document.addEventListener("keydown", (e) => {
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
  // 桌面快捷键：F 专注，Esc 退出；⌘/Ctrl+K 唤出命令面板
  if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && (e.key === "k" || e.key === "K")) {
    e.preventDefault();
    toggleCmdk();
    return;
  }
  if (!typing && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && e.key === "?") {
    e.preventDefault();
    toggleHelp();
    return;
  }
  if (!typing && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey &&
      (e.key === "f" || e.key === "F") && !el.reader.hidden && !cmdkOpen) {
    e.preventDefault();
    setFocus(!el.reader.classList.contains("focus"));
    return;
  }
  if (e.key === "Escape") {
    if (closeDeskLayer()) return;
    if (!el.fragSheet.hidden) {
      closeFragmentSheet();
      return;
    }
    if (routeSheetEl && !routeSheetEl.hidden) {
      closeRouteSheet();
      return;
    }
    if (!el.dailyArchive.hidden) closeDailyArchive();
    else if (!el.reader.hidden) {
      if (el.reader.classList.contains("focus")) { setFocus(false); return; }
      closeReader();
    }
    else if (!el.sheet.hidden) closeSheet();
    else if (!el.pairPage.hidden) closePair();
    else if (!el.authorPage.hidden) closeAuthor();
  }
  if (e.key === "/" && document.activeElement !== el.q && !cmdkOpen) {
    e.preventDefault();
    el.q.focus();
  }
  // 详情页里 ← → 顺着读
  if (!el.reader.hidden && !cmdkOpen && !/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      navTo(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      navTo(1);
    }
  }
});

// 进详情页：整页打开这首诗的注释 / 小传 / 译文 / 赏析
el.detailBtn.onclick = () => {
  if (!state.current) return;
  openReader(state.current);
  history.replaceState(null, "", "#p=" + state.current.id + "&d=1");
};
el.readerBack.onclick = () => {
  const eyeBack = state.sheetBack && state.sheetBack.startsWith("#eye=") ? state.sheetBack : "";
  closeReader();
  if (eyeBack) {
    state.sheetBack = "";
    history.replaceState(null, "", eyeBack);
    lastRoutedHash = "";
    routeFromHash();
    return;
  }
  if (state.current) history.replaceState(null, "", "#p=" + state.current.id);
};
el.readerClose.onclick = () => {
  closeReader();
  closeSheet();
};
el.fontMinus.onclick = () => bumpSize(-1);
el.fontPlus.onclick = () => bumpSize(1);
document.getElementById("fontBtn").onclick = cycleFont;
el.focusBtn.onclick = () => {
  setFocus(!el.reader.classList.contains("focus"));
  saveResume(state.current);
};
el.fhMinus.onclick = () => bumpSize(-1);
el.fhPlus.onclick = () => bumpSize(1);
el.fhExit.onclick = () => setFocus(false);
el.authorBack.onclick = () => closeAuthor();
el.authorClose.onclick = () => closeAuthor();
el.pairBack.onclick = () => closePair();
el.pairClose.onclick = () => closePair();
el.aMore.onclick = async () => {
  if (!authorState.name) return;
  if (el.aMore.textContent === "加载中…") return;
  const seq = ++authorState.seq;
  authorState.page += 1;
  el.aMore.textContent = "加载中…";
  const qs = new URLSearchParams({
    name: authorState.name, page: authorState.page, size: authorState.size, genre: authorState.genre,
  });
  const data = await fetch("/api/author?" + qs.toString()).then((r) => r.json());
  if (seq !== authorState.seq) return;
  if (data.error) {
    authorState.page -= 1;
    el.aMore.textContent = "没有更多了";
    el.aMore.hidden = true;
    return;
  }
  renderAuthor(data, true);
};

el.copyBtn.onclick = async () => {
  const p = state.current;
  if (!p) return;
  const text = `《${p.title}》\n${p.author}${p.dynasty ? "（" + p.dynasty + "）" : ""}\n\n${lines(p.content).join("\n")}`;
  const done = () => {
    el.copyBtn.textContent = "已复制 ✓";
    setTimeout(() => (el.copyBtn.textContent = "复制全文"), 1500);
  };
  try {
    await navigator.clipboard.writeText(text);
    done();
  } catch (e) {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
    done();
  }
};

el.authorBtn.onclick = () => {
  if (!state.current) return;
  openAuthor(state.current.author);
};

// ── 搜索联想 ────────────────────────────────────────────
let timer = null;
let sugTimer = null;

// 最近搜过的词，只记在本机
const RECENT_KEY = "shiyu.recent";
let recentList = [];
try {
  const raw = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
  if (Array.isArray(raw)) recentList = raw.filter((x) => typeof x === "string" && x.trim()).slice(0, 8);
} catch (e) {
  recentList = [];
}

function saveRecent(q) {
  q = (q || "").trim();
  if (!q) return;
  recentList = [q].concat(recentList.filter((x) => x !== q)).slice(0, 8);
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(recentList));
  } catch (e) {}
}

function renderRecent() {
  state.sugItems = recentList.map((q) => ({ type: "recent", q }));
  state.sugIdx = -1;
  el.suggest.innerHTML = "";
  if (!state.sugItems.length) {
    el.suggest.hidden = true;
    return;
  }
  const frag = document.createDocumentFragment();
  frag.appendChild(make("div", "sug-head", "最近搜过"));
  state.sugItems.forEach((it, i) => {
    const row = make("button", "sug-item is-recent");
    row.type = "button";
    row.appendChild(make("span", "sug-name", it.q));
    row.addEventListener("mousedown", (ev) => {
      ev.preventDefault();
      pickSuggest(i);
    });
    frag.appendChild(row);
  });
  const foot = make("div", "sug-foot is-right");
  const clr = make("button", "sug-clear", "清除记录");
  clr.type = "button";
  clr.addEventListener("mousedown", (ev) => {
    ev.preventDefault();
    recentList = [];
    try {
      localStorage.removeItem(RECENT_KEY);
    } catch (e) {}
    closeSuggest();
  });
  foot.appendChild(clr);
  frag.appendChild(foot);
  el.suggest.classList.add("recent-mode");
  el.suggest.appendChild(frag);
  el.suggest.hidden = false;
}

function closeSuggest() {
  state.sugSeq += 1; // 作废还在飞的联想请求，避免下拉在搜索后重新弹出来
  el.suggest.hidden = true;
  el.suggest.classList.remove("recent-mode");
  el.suggest.innerHTML = "";
  state.sugItems = [];
  state.sugIdx = -1;
}

function renderSuggest(data) {
  const items = (data && data.items) || [];
  state.sugItems = items;
  state.sugIdx = -1;
  el.suggest.classList.remove("recent-mode");
  el.suggest.innerHTML = "";
  if (!items.length) {
    el.suggest.hidden = true;
    return;
  }
  const frag = document.createDocumentFragment();
  items.forEach((it, i) => {
    const kinds = it.type === "author" ? " is-author" : it.type === "line" ? " is-line" : "";
    const row = make("button", "sug-item" + kinds);
    row.type = "button";
    if (it.type === "author") {
      row.appendChild(make("span", "sug-name", it.name));
      row.appendChild(make("span", "sug-tag", "诗人 · " + Number(it.count || 0).toLocaleString() + " 首"));
    } else if (it.type === "line") {
      row.appendChild(make("span", "sug-kind", "句"));
      row.appendChild(make("span", "sug-name", it.line || ""));
      row.appendChild(make("span", "sug-meta", [it.title, it.author].filter(Boolean).join(" · ")));
    } else {
      row.appendChild(make("span", "sug-name", it.title || "无题"));
      row.appendChild(make("span", "sug-meta", (it.author || "佚名") + (it.genre ? " · " + it.genre : "")));
    }
    row.addEventListener("mousedown", (ev) => {
      ev.preventDefault();
      pickSuggest(i);
    });
    frag.appendChild(row);
  });
  const foot = make("div", "sug-foot");
  foot.appendChild(make("span", "", "↑↓ 选择"));
  foot.appendChild(make("span", "", "Enter 搜全文"));
  foot.appendChild(make("span", "", "Esc 收起"));
  frag.appendChild(foot);
  el.suggest.appendChild(frag);
  el.suggest.hidden = false;
}

function markSuggest() {
  const rows = el.suggest.querySelectorAll(".sug-item");
  rows.forEach((r, i) => r.classList.toggle("on", i === state.sugIdx));
  const cur = rows[state.sugIdx];
  if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: "nearest" });
}

function pickSuggest(i) {
  const it = state.sugItems[i];
  if (!it) return;
  if (it.type === "recent") {
    closeSuggest();
    clearTimeout(timer);
    clearTimeout(sugTimer);
    el.q.value = it.q;
    el.clear.classList.add("on");
    state.q = it.q;
    state.mode = "list";
    state.searchScope = "auto";
    setRouteHash("#library");
    el.q.blur();
    loadList(true);
    return;
  }
  closeSuggest();
  clearTimeout(timer);
  el.q.blur();
  if (it.type === "author") openAuthor(it.name);
  else if (it.type === "line") openPoem(it.id, true, it.line);
  else openPoem(it.id, true);
}

async function askSuggest(v) {
  if (!v) return closeSuggest();
  const my = ++state.sugSeq;
  try {
    const data = await fetch("/api/suggest?q=" + encodeURIComponent(v)).then((r) => r.json());
    if (my !== state.sugSeq) return; // 已被回车或更新的输入作废
    if (el.q.value.trim() !== v) return; // 输入已经变了，丢弃过期结果
    renderSuggest(data);
  } catch (e) {
    closeSuggest();
  }
}

el.q.addEventListener("focus", () => {
  if (el.q.value.trim()) return;
  if (!recentList.length) return;
  renderRecent();
});

el.q.addEventListener("input", () => {
  const v = el.q.value.trim();
  el.clear.classList.toggle("on", !!el.q.value);
  clearTimeout(timer);
  clearTimeout(sugTimer);
  if (!v) closeSuggest();
  else sugTimer = setTimeout(() => askSuggest(v), 130);
  timer = setTimeout(() => {
    // 联想还开着就先不自动搜，避免把下拉顶掉；按 Enter 可强制搜全文
    if (!el.suggest.hidden && state.sugItems.length) return;
    state.q = v;
    state.mode = "list";
    state.searchScope = "auto";
    setRouteHash("#library");
    closeSuggest();
    loadList(true);
  }, 600);
});
el.q.addEventListener("keydown", (e) => {
  const open = !el.suggest.hidden && state.sugItems.length > 0;
  if (open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
    e.preventDefault();
    const n = state.sugItems.length;
    let i = state.sugIdx;
    if (e.key === "ArrowDown") i = i < 0 ? 0 : (i + 1) % n;
    else i = i < 0 ? n - 1 : (i - 1 + n) % n;
    state.sugIdx = i;
    markSuggest();
    return;
  }
  if (open && e.key === "Escape") {
    e.preventDefault();
    closeSuggest();
    return;
  }
  if (e.key === "Enter") {
    if (open && state.sugIdx >= 0) {
      e.preventDefault();
      pickSuggest(state.sugIdx);
      return;
    }
    clearTimeout(timer);
    clearTimeout(sugTimer);
    state.q = el.q.value.trim();
    state.mode = "list";
    state.searchScope = "auto";
    setRouteHash("#library");
    closeSuggest();
    loadList(true);
  }
});

document.addEventListener("mousedown", (e) => {
  if (el.suggest.hidden) return;
  if (el.searchWrap && el.searchWrap.contains(e.target)) return;
  closeSuggest();
});
el.clear.onclick = () => {
  el.q.value = "";
  el.clear.classList.remove("on");
  state.q = "";
  state.searchScope = "auto";
  closeSuggest();
  setRouteHash("#library");
  loadList(true);
};
el.more.onclick = async () => {
  if (state.mode === "fragments") {
    if (state.fragmentPage * state.fragmentSize >= state.fragmentTotal) return;
    state.fragmentPage += 1;
    await loadFragments(false);
    return;
  }
  if (state.mode === "imagery") {
    imageryState.page += 1;
    await loadImagery(imageryState.word, true);
    return;
  }
  if (state.mode === "cipaiwork") {
    await loadCipai(cipaiState.name, cipaiState.page + 1, true);
    return;
  }
  if (state.mode === "place") {
    await loadPlace(placeState.name, placeState.page + 1, true);
    return;
  }
  state.page += 1;
  await loadList(false);
};
el.dailyBtn.onclick = async () => {
  if (state.dailyPast) {
    await loadDaily();
    return;
  }
  if (state.wander) {
    await loadWander();
    return;
  }
  const p = await fetch("/api/random").then((r) => r.json());
  if (p && p.id) paintDaily(p);
};

el.dailyArchiveBtn.onclick = () => openDailyArchive();
el.dailyArchive.addEventListener("click", (e) => {
  if (e.target.hasAttribute("data-da-close")) closeDailyArchive();
});
el.daPrev.onclick = () => {
  let y = archiveState.year || new Date().getFullYear();
  let m = archiveState.month || new Date().getMonth() + 1;
  if (m === 1) { y -= 1; m = 12; } else { m -= 1; }
  loadDailyMonth(y, m);
};
el.daNext.onclick = () => {
  let y = archiveState.year || new Date().getFullYear();
  let m = archiveState.month || new Date().getMonth() + 1;
  if (m === 12) { y += 1; m = 1; } else { m += 1; }
  loadDailyMonth(y, m);
};
el.daToday.onclick = () => {
  closeDailyArchive();
  loadDaily();
};

el.wanderBtn.onclick = () => {
  if (state.wander) backToDaily();
  else loadWander();
};

chipEls();
syncDaypart();
setInterval(syncDaypart, 60000);
initPageEdge();
wirePageEdgeHover();
loadStats();
loadDaily();
loadFavTotal();

const initQ = new URLSearchParams(location.search).get("q");
if (initQ) {
  state.q = initQ.trim();
  el.q.value = state.q;
  el.clear.classList.add("on");
}

const initHash = location.hash;
if (initHash) {
  routeFromHash();
} else if (initQ) {
  state.mode = "list";
  loadList(true);
} else {
  loadHome();
}
setTimeout(setFolio, 260);
setTimeout(queueToTopSync, 320);

// 同一个页面里改 hash / 浏览器前进后退时，按 hash 重放页面；
// 内部点击仍走原来的 replaceState，所以不会影响已有跳转。
function clearRouteSearch() {
  state.q = "";
  el.q.value = "";
  el.clear.classList.remove("on");
  closeSuggest();
}

function hideRouteOverlays(keep) {
  // 路由切换时把上一个页面的弹层一并收掉；keepHash 防止 closeSheet 反向改写当前 hash。
  if (el.dailyArchive && !el.dailyArchive.hidden && keep !== "daily") closeDailyArchive();
  if (el.fragSheet && !el.fragSheet.hidden && keep !== "frag") closeFragmentSheet();
  if (!el.sheet.hidden && keep !== "sheet") closeSheet(true);
  if (!el.reader.hidden && keep !== "reader") closeReader();
  if (el.authorPage && !el.authorPage.hidden && keep !== "author") {
    el.authorPage.classList.remove("in");
    el.authorPage.hidden = true;
  }
  if (el.pairPage && !el.pairPage.hidden && keep !== "pair") {
    el.pairPage.classList.remove("in");
    el.pairPage.hidden = true;
  }
  if (el.reader.hidden && el.sheet.hidden && el.authorPage && el.authorPage.hidden &&
      (!el.pairPage || el.pairPage.hidden)) {
    document.body.style.overflow = "";
  }
}

async function routeFromHash() {
  const hash = location.hash;
  if (hash === lastRoutedHash) return;
  lastRoutedHash = hash;
  const fromSeason = state.seasonReturn && state.mode === "season";
  state.seasonReturn = false;
  if (!hash) {
    hideRouteOverlays();
    state.mode = "home";
    state.genre = "精选";
    state.q = "";
    el.q.value = "";
    el.clear.classList.remove("on");
    await loadHome();
    return;
  }
  if (hash.startsWith("#p=")) {
    hideRouteOverlays("reader");
    const parts = hash.slice(3).split("&");
    if (!fromSeason) await loadHome();
    openPoem(parseInt(parts[0], 10) || 0, parts.indexOf("d=1") >= 0);
    return;
  }
  if (hash.startsWith("#author=")) {
    hideRouteOverlays("author");
    await loadHome();
    openAuthor(decodeURIComponent(hash.slice(8)));
    return;
  }
  if (hash.startsWith("#pair=")) {
    hideRouteOverlays("pair");
    await loadHome();
    openPair(decodeURIComponent(hash.slice(6)));
    return;
  }
  hideRouteOverlays();
  clearRouteSearch();
  document.body.classList.add("inner");
  // 行旅已撤，旧书签直接落到诗地图。
  if (hash === "#travels") {
    history.replaceState(null, "", location.pathname + location.search + "#place");
    await loadMap();
    return;
  }
  if (hash === "#library") {
    state.mode = "list";
    state.genre = state.genre || "精选";
    await loadList(true);
  } else if (hash === "#fragments") {
    state.mode = "fragments";
    await loadFragments(true);
  } else if (hash === "#eyes") {
    state.mode = "eyes";
    await loadEyeIndex();
  } else if (hash.startsWith("#eye=")) {
    await openEyeWork(decodeURIComponent(hash.slice(5)), true);
  } else if (hash === "#quotes") {
    state.mode = "quotes";
    chipEls();
    loadQuotes();
  } else if (hash === "#moods") {
    state.mode = "moods";
    chipEls();
    loadMoods();
  } else if (hash === "#theme") {
    loadThemeList();
  } else if (hash.startsWith("#season=")) {
    loadSeason(decodeURIComponent(hash.slice(8)), false);
  } else if (hash === "#composition") {
    loadCompositionList();
  } else if (hash.startsWith("#theme=")) {
    loadTheme(decodeURIComponent(hash.slice(7)), true);
  } else if (hash === "#favs") {
    loadFavs("favs");
  } else if (hash === "#mine") {
    loadMineRecent();
  } else if (hash.startsWith("#mine=")) {
    const tab = hash.slice(6);
    if (tab === "notes") loadFavs("notes");
    else if (tab === "favs") loadFavs("favs");
    else if (tab === "dots") loadDots();
    else loadMineRecent();
  } else if (hash.startsWith("#imagery")) {
    loadImagery(hash.indexOf("=") > 0 ? decodeURIComponent(hash.slice(hash.indexOf("=") + 1)) : "");
  } else if (hash.startsWith("#cipai")) {
    const c = hash.indexOf("=") > 0 ? decodeURIComponent(hash.slice(hash.indexOf("=") + 1)) : "";
    if (c) loadCipai(c);
    else loadCipaiList();
  } else if (hash.startsWith("#place")) {
    const pl = hash.indexOf("=") > 0 ? decodeURIComponent(hash.slice(hash.indexOf("=") + 1)) : "";
    if (pl) loadPlace(pl);
    else loadMap();
  } else if (hash === "#solar") {
    loadSolarList(true);
  } else if (hash.startsWith("#fest=")) {
    loadFestival(decodeURIComponent(hash.slice(6)), true);
  } else if (hash.startsWith("#solar=")) {
    loadSolar(decodeURIComponent(hash.slice(7)), true);
  } else if (hash === "#pairs") {
    loadPairList();
  } else if (hash === "#color") {
    loadColorList();
  } else if (hash.startsWith("#color=")) {
    loadColor(decodeURIComponent(hash.slice(7)));
  } else if (hash === "#era") {
    loadEraList();
  } else if (hash.startsWith("#era=")) {
    loadEra(decodeURIComponent(hash.slice(5)));
  } else {
    await loadHome();
  }
  queueToTopSync();
}

window.addEventListener("hashchange", () => {
  routeFromHash();
  setTimeout(setFolio, 260);
});
window.addEventListener("popstate", () => { routeFromHash(); setTimeout(setFolio, 260); });










/* v245 桌面层：命令面板、标题栏菜单、贴靠、快捷键与失焦态 */
let cmdkOpen = false;
let cmdkIndex = -1;
let cmdkItems = [];
let cmdkPrevOverflow = "";
let cmdkReturnFocus = null;
let winMenuOpen = false;
let helpOpen = false;
let helpPrevOverflow = "";
let helpReturnFocus = null;
let aboutOpen = false;
let aboutPrevOverflow = "";
let aboutReturnFocus = null;
let deskToastTimer = 0;

function deskEl(id) { return document.getElementById(id); }

function getChromeApi() {
  return window.pywebview && window.pywebview.api ? window.pywebview.api : null;
}

function showDeskToast(text) {
  const box = deskEl("deskToast");
  if (!box) return;
  box.textContent = text;
  box.hidden = false;
  clearTimeout(deskToastTimer);
  deskToastTimer = setTimeout(() => { box.hidden = true; }, 1500);
}

function goHomeCommand() {
  closeCmdk();
  closeWinMenu();
  closeHelp();
  closeAbout();
  hideRouteOverlays();
  state.mode = "home";
  state.genre = "精选";
  state.q = "";
  el.q.value = "";
  el.clear.classList.remove("on");
  setRouteHash("");
  lastRoutedHash = "";
  loadHome();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function goLibraryCommand() {
  closeCmdk();
  closeWinMenu();
  closeHelp();
  closeAbout();
  hideRouteOverlays();
  openLibraryChip("精选");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function goMapCommand() {
  closeCmdk();
  closeWinMenu();
  closeHelp();
  closeAbout();
  hideRouteOverlays();
  openLandscapeMap();
}

function goMineCommand() {
  closeCmdk();
  closeWinMenu();
  closeHelp();
  closeAbout();
  hideRouteOverlays();
  openMineTab("recent");
}

function goIndexCommand(name) {
  closeCmdk();
  closeWinMenu();
  closeHelp();
  closeAbout();
  hideRouteOverlays();
  openLibraryChip(name);
}

function goSearchCommand(term) {
  closeCmdk();
  closeWinMenu();
  closeHelp();
  closeAbout();
  hideRouteOverlays();
  if (term) searchTerm(term);
  else {
    el.q.focus();
    el.q.select();
  }
}

function quitDeskApp() {
  const api = getChromeApi();
  if (api && api.close) api.close();
  else showDeskToast("请从桌面版退出诗屿");
}

const DESK_CMDS = [
  { id: "home", group: "去往", mark: "卷", label: "展卷", hint: "回到今日首页", run: goHomeCommand },
  { id: "library", group: "去往", mark: "书", label: "访书", hint: "进入诗库，按朝代和体裁翻", run: goLibraryCommand },
  { id: "map", group: "去往", mark: "游", label: "卧游", hint: "打开诗地图", run: goMapCommand },
  { id: "mine", group: "去往", mark: "案", label: "伏案", hint: "回到我的案头", run: goMineCommand },
  { id: "theme", group: "索引", mark: "题", label: "主题", hint: "四时、节气与并称", run: () => goIndexCommand("主题") },
  { id: "quotes", group: "索引", mark: "句", label: "名句", hint: "一页一句，翻到灯下", run: () => goIndexCommand("名句") },
  { id: "moods", group: "索引", mark: "象", label: "意象", hint: "月、雪、舟、灯这些词", run: () => goIndexCommand("意象") },
  { id: "fragments", group: "索引", mark: "断", label: "断简", hint: "一句未竟，半纸留白", run: () => goIndexCommand("断简") },
  { id: "eyes", group: "索引", mark: "字", label: "字谱", hint: "从一个字走进一首诗", run: () => goIndexCommand("字谱") },
  { id: "cipai", group: "索引", mark: "词", label: "词牌", hint: "按词牌看宋词", run: () => goIndexCommand("宋词") },
  { id: "help", group: "工具", mark: "？", label: "键盘快捷键", hint: "看看还有哪些快路", keys: ["?"], run: openHelp },
  { id: "about", group: "工具", mark: "屿", label: "关于诗屿", hint: "版本与这座小岛", run: openAbout },
  { id: "quit", group: "工具", mark: "关", label: "退出诗屿", hint: "合上桌面上的这一页", keys: ["Alt", "F4"], run: quitDeskApp },
];

function fuzzyScore(text, q) {
  if (!q) return 1;
  const hay = String(text || "").toLowerCase();
  const needle = q.toLowerCase();
  const hit = hay.indexOf(needle);
  if (hit >= 0) return 120 - Math.min(hit, 60);
  let at = 0;
  for (const ch of needle) {
    at = hay.indexOf(ch, at);
    if (at < 0) return -1;
    at += 1;
  }
  return 40;
}

function openCmdk() {
  closeWinMenu();
  closeHelp(false);
  closeAbout(false);
  if (cmdkOpen) return;
  const box = deskEl("cmdk");
  const input = deskEl("cmdkInput");
  if (!box || !input) return;
  cmdkOpen = true;
  cmdkReturnFocus = document.activeElement;
  cmdkPrevOverflow = document.body.style.overflow;
  document.body.style.overflow = "hidden";
  box.hidden = false;
  input.value = "";
  input.setAttribute("aria-expanded", "true");
  renderCmdk();
  try { input.focus({ preventScroll: true }); } catch (_) {}
  requestAnimationFrame(() => {
    try { input.focus({ preventScroll: true }); } catch (_) {}
  });
  setTimeout(() => {
    if (cmdkOpen) {
      try { input.focus({ preventScroll: true }); } catch (_) {}
    }
  }, 60);
}

function closeCmdk(restoreFocus = true) {
  const box = deskEl("cmdk");
  const input = deskEl("cmdkInput");
  if (!box || !cmdkOpen) return;
  cmdkOpen = false;
  box.hidden = true;
  if (input) {
    input.setAttribute("aria-expanded", "false");
    input.blur();
  }
  if (cmdkPrevOverflow !== undefined) document.body.style.overflow = cmdkPrevOverflow;
  if (restoreFocus && cmdkReturnFocus && cmdkReturnFocus.focus) {
    const target = cmdkReturnFocus;
    cmdkReturnFocus = null;
    setTimeout(() => { try { target.focus({ preventScroll: true }); } catch (_) {} }, 0);
  } else {
    cmdkReturnFocus = null;
  }
}

function toggleCmdk() {
  if (cmdkOpen) closeCmdk();
  else openCmdk();
}

function renderCmdk() {
  const body = deskEl("cmdkBody");
  const input = deskEl("cmdkInput");
  if (!body || !input) return;
  const q = input.value.trim();
  const list = [];
  if (q) {
    list.push({
      id: "search",
      group: "检索",
      mark: "寻",
      label: `搜「${q}」`,
      hint: "在诗 · 人 · 句里找",
      score: 1,
      run: () => goSearchCommand(q),
    });
  }
  DESK_CMDS.forEach((cmd) => {
    const score = fuzzyScore(`${cmd.label} ${cmd.hint} ${cmd.id}`, q);
    if (score >= 0) list.push({ ...cmd, score });
  });
  list.sort((a, b) => (b.score || 0) - (a.score || 0));
  const groups = ["去往", "索引", "工具", "检索"];
  const picked = list.slice(0, 16).sort((a, b) => {
    const ga = groups.indexOf(a.group);
    const gb = groups.indexOf(b.group);
    return ga === gb ? (b.score || 0) - (a.score || 0) : ga - gb;
  });

  body.innerHTML = "";
  cmdkItems = [];
  cmdkIndex = -1;
  if (!picked.length) {
    const empty = document.createElement("div");
    empty.className = "cmdk-empty";
    empty.textContent = "此页未寻见。换一个字，或回书目间走走。";
    body.appendChild(empty);
    return;
  }
  let group = "";
  picked.forEach((cmd) => {
    if (cmd.group !== group) {
      group = cmd.group;
      const head = document.createElement("div");
      head.className = "cmdk-group";
      head.textContent = group;
      body.appendChild(head);
    }
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cmdk-item";
    btn.setAttribute("role", "option");
    btn.dataset.index = String(cmdkItems.length);
    const mark = document.createElement("span");
    mark.className = "cmdk-mark";
    mark.textContent = cmd.mark || "·";
    const copy = document.createElement("span");
    copy.className = "cmdk-copy";
    const label = document.createElement("span");
    label.className = "cmdk-label";
    label.textContent = cmd.label;
    const hint = document.createElement("span");
    hint.className = "cmdk-hint";
    hint.textContent = cmd.hint || "";
    copy.append(label, hint);
    btn.append(mark, copy);
    if (cmd.keys && cmd.keys.length) {
      const keys = document.createElement("span");
      keys.className = "cmdk-keys";
      cmd.keys.forEach((k) => {
        const kk = document.createElement("kbd");
        kk.textContent = k;
        keys.appendChild(kk);
      });
      btn.appendChild(keys);
    }
    btn.addEventListener("mousemove", () => selectCmdk(Number(btn.dataset.index)));
    btn.addEventListener("click", () => runCmdk(cmd));
    body.appendChild(btn);
    cmdkItems.push({ cmd, node: btn });
  });
  selectCmdk(0);
}

function selectCmdk(index) {
  if (!cmdkItems.length) return;
  cmdkIndex = (index + cmdkItems.length) % cmdkItems.length;
  cmdkItems.forEach((item, i) => {
    const on = i === cmdkIndex;
    item.node.classList.toggle("on", on);
    item.node.setAttribute("aria-selected", on ? "true" : "false");
  });
  const node = cmdkItems[cmdkIndex].node;
  if (node && node.scrollIntoView) node.scrollIntoView({ block: "nearest" });
}

function runCmdk(cmd) {
  if (!cmd || !cmd.run) return;
  const fn = cmd.run;
  closeCmdk(false);
  fn();
}

function openHelp() {
  closeCmdk(false);
  closeWinMenu();
  closeAbout(false);
  if (helpOpen) return;
  const box = deskEl("helpSheet");
  if (!box) return;
  helpOpen = true;
  helpReturnFocus = document.activeElement;
  helpPrevOverflow = document.body.style.overflow;
  document.body.style.overflow = "hidden";
  box.hidden = false;
  const close = box.querySelector(".desk-close");
  if (close) close.focus();
}

function closeHelp(restoreFocus = true) {
  const box = deskEl("helpSheet");
  if (!box || !helpOpen) return;
  helpOpen = false;
  box.hidden = true;
  document.body.style.overflow = helpPrevOverflow;
  if (restoreFocus && helpReturnFocus && helpReturnFocus.focus) {
    const target = helpReturnFocus;
    helpReturnFocus = null;
    setTimeout(() => { try { target.focus({ preventScroll: true }); } catch (_) {} }, 0);
  } else {
    helpReturnFocus = null;
  }
}

function toggleHelp() {
  if (helpOpen) closeHelp();
  else openHelp();
}

function openAbout() {
  closeCmdk(false);
  closeWinMenu();
  closeHelp(false);
  if (aboutOpen) return;
  const box = deskEl("aboutSheet");
  if (!box) return;
  aboutOpen = true;
  aboutReturnFocus = document.activeElement;
  aboutPrevOverflow = document.body.style.overflow;
  document.body.style.overflow = "hidden";
  box.hidden = false;
  const close = box.querySelector(".desk-close");
  if (close) close.focus();
}

function closeAbout(restoreFocus = true) {
  const box = deskEl("aboutSheet");
  if (!box || !aboutOpen) return;
  aboutOpen = false;
  box.hidden = true;
  document.body.style.overflow = aboutPrevOverflow;
  if (restoreFocus && aboutReturnFocus && aboutReturnFocus.focus) {
    const target = aboutReturnFocus;
    aboutReturnFocus = null;
    setTimeout(() => { try { target.focus({ preventScroll: true }); } catch (_) {} }, 0);
  } else {
    aboutReturnFocus = null;
  }
}

function closeDeskLayer() {
  if (winMenuOpen) { closeWinMenu(); return true; }
  if (cmdkOpen) { closeCmdk(); return true; }
  if (helpOpen) { closeHelp(); return true; }
  if (aboutOpen) { closeAbout(); return true; }
  return false;
}

function placeWinMenu(x, y) {
  const menu = deskEl("winMenu");
  if (!menu) return;
  const pad = 8;
  const w = 224;
  const h = 198;
  menu.style.left = Math.min(Math.max(pad, x), innerWidth - w - pad) + "px";
  menu.style.top = Math.min(Math.max(pad + 34, y), innerHeight - h - pad) + "px";
}

function openWinMenu(x, y) {
  const menu = deskEl("winMenu");
  const btn = deskEl("winMenuBtn");
  if (!menu) return;
  closeCmdk(false);
  closeHelp(false);
  closeAbout(false);
  menu.hidden = false;
  winMenuOpen = true;
  if (btn) btn.setAttribute("aria-expanded", "true");
  if (Number.isFinite(x) && Number.isFinite(y)) placeWinMenu(x, y);
  else if (btn) {
    const r = btn.getBoundingClientRect();
    placeWinMenu(r.left, r.bottom + 5);
  }
}

function closeWinMenu() {
  const menu = deskEl("winMenu");
  const btn = deskEl("winMenuBtn");
  if (!menu) return;
  menu.hidden = true;
  winMenuOpen = false;
  if (btn) btn.setAttribute("aria-expanded", "false");
}

function toggleWinMenu() {
  if (winMenuOpen) closeWinMenu();
  else openWinMenu();
}

(function initDesktopExperience() {
  const root = document.documentElement;
  const isDesktop = !!root.dataset.desktop;
  const syncActive = () => { root.dataset.windowActive = document.hasFocus() ? "1" : "0"; };
  syncActive();
  window.addEventListener("focus", syncActive);
  window.addEventListener("blur", syncActive);

  // 命令面板：输入、方向键、回车、Esc
  const cmdk = deskEl("cmdk");
  const cmdkInput = deskEl("cmdkInput");
  if (cmdk && cmdkInput) {
    cmdk.addEventListener("click", (e) => {
      if (e.target.hasAttribute("data-cmdk-close")) closeCmdk();
    });
    cmdkInput.addEventListener("input", renderCmdk);
    cmdkInput.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        e.stopPropagation();
        selectCmdk(cmdkIndex + 1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        e.stopPropagation();
        selectCmdk(cmdkIndex - 1);
      } else if (e.key === "Enter") {
        e.preventDefault();
        e.stopPropagation();
        if (cmdkItems[cmdkIndex]) runCmdk(cmdkItems[cmdkIndex].cmd);
      } else if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        closeCmdk();
      }
    });
  }

  if (cmdk) {
    cmdk.querySelectorAll("[data-cmdk-close]").forEach((n) => {
      n.addEventListener("click", closeCmdk);
    });
  }

  // 快捷键与关于：共用纸色弹层
  const helpSheet = deskEl("helpSheet");
  if (helpSheet) {
    helpSheet.querySelectorAll("[data-help-close]").forEach((n) => n.addEventListener("click", closeHelp));
  }
  const aboutSheet = deskEl("aboutSheet");
  if (aboutSheet) {
    aboutSheet.querySelectorAll("[data-about-close]").forEach((n) => n.addEventListener("click", closeAbout));
  }

  if (!isDesktop) return;

  // 标题栏菜单
  const menuBtn = deskEl("winMenuBtn");
  const menu = deskEl("winMenu");
  if (menuBtn && menu) {
    menuBtn.addEventListener("mousedown", (e) => e.stopPropagation());
    menuBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      toggleWinMenu();
    });
    menu.addEventListener("click", (e) => {
      const item = e.target.closest("[data-win-menu]");
      if (!item) return;
      const action = item.dataset.winMenu;
      closeWinMenu();
      if (action === "cmdk") openCmdk();
      else if (action === "help") openHelp();
      else if (action === "about") openAbout();
      else if (action === "quit") quitDeskApp();
    });
    document.addEventListener("pointerdown", (e) => {
      if (!winMenuOpen) return;
      if (menu.contains(e.target) || menuBtn.contains(e.target)) return;
      closeWinMenu();
    });
  }

  // 右键标题栏也像桌面应用一样，弹出同一份菜单
  const bar = deskEl("winbar");
  if (bar) {
    bar.addEventListener("contextmenu", (e) => {
      if (e.target.closest(".winbar-controls")) return;
      e.preventDefault();
      openWinMenu(e.clientX, e.clientY);
    });
  }

  // 窗口 API 就绪后，接管拖动、缩放、三键和贴靠
  let booted = false;
  const boot = () => {
    if (booted) return;
    const api = getChromeApi();
    if (!api) return;
    booted = true;
    const maxBtn = deskEl("winMax");
    const minBtn = deskEl("winMin");
    const closeBtn = deskEl("winClose");
    const snapMenu = deskEl("winSnapMenu");
    const snapAnchor = deskEl("winSnapAnchor");
    if (!maxBtn || !bar) return;

    const applyMax = (v) => {
      if (typeof v === "boolean") root.dataset.maximized = v ? "1" : "0";
      const on = root.dataset.maximized === "1";
      maxBtn.title = on ? "还原" : "最大化";
      maxBtn.setAttribute("aria-label", maxBtn.title);
    };
    new MutationObserver(() => applyMax()).observe(root, { attributes: true, attributeFilter: ["data-maximized"] });
    applyMax();
    if (api.is_maximized) api.is_maximized().then(applyMax).catch(() => {});

    bar.addEventListener("mousedown", (e) => {
      if (e.button !== 0 || e.target.closest(".winbar-controls, #winMenuBtn")) return;
      e.preventDefault();
      api.start_drag();
    });
    bar.addEventListener("dblclick", (e) => {
      if (e.target.closest(".winbar-controls, #winMenuBtn")) return;
      api.toggle_max().then(applyMax).catch(() => {});
    });
    if (minBtn) minBtn.addEventListener("click", () => api.minimize());
    if (closeBtn) closeBtn.addEventListener("click", () => api.close());

    let snapShowTimer = 0;
    let snapHideTimer = 0;
    const closeSnap = () => {
      clearTimeout(snapShowTimer);
      clearTimeout(snapHideTimer);
      if (snapMenu) snapMenu.hidden = true;
      maxBtn.setAttribute("aria-expanded", "false");
    };
    const showSnapNow = () => {
      if (!snapMenu || !api.snap) return;
      clearTimeout(snapShowTimer);
      clearTimeout(snapHideTimer);
      snapMenu.hidden = false;
      maxBtn.setAttribute("aria-expanded", "true");
    };
    const queueSnap = () => {
      if (!snapMenu || !api.snap) return;
      clearTimeout(snapShowTimer);
      clearTimeout(snapHideTimer);
      snapShowTimer = setTimeout(showSnapNow, 320);
    };
    const queueCloseSnap = () => {
      clearTimeout(snapShowTimer);
      clearTimeout(snapHideTimer);
      snapHideTimer = setTimeout(closeSnap, 220);
    };
    if (snapAnchor && snapMenu) {
      snapAnchor.addEventListener("mouseenter", queueSnap);
      snapAnchor.addEventListener("mouseleave", queueCloseSnap);
      snapMenu.addEventListener("mouseenter", () => {
        clearTimeout(snapHideTimer);
      });
      snapMenu.addEventListener("mouseleave", queueCloseSnap);
      snapMenu.querySelectorAll("[data-snap]").forEach((b) => {
        b.addEventListener("click", () => {
          const zone = b.dataset.snap;
          const label = { left: "左半屏", right: "右半屏", top: "上半屏", bottom: "下半屏" }[zone] || "贴靠";
          closeSnap();
          api.snap(zone).then((ok) => {
            if (!ok) return;
            showDeskToast("已贴靠 · " + label);
            setTimeout(() => { if (api.is_maximized) api.is_maximized().then(applyMax).catch(() => {}); }, 120);
          }).catch(() => {});
        });
      });
      maxBtn.addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          showSnapNow();
        }
      });
    }
    maxBtn.addEventListener("click", () => {
      closeSnap();
      api.toggle_max().then(applyMax).catch(() => {});
    });

    document.querySelectorAll(".win-resize").forEach((el) => {
      el.addEventListener("mousedown", (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        api.start_resize(el.dataset.edge);
      });
    });
  };
  if (getChromeApi()) boot();
  else window.addEventListener("pywebviewready", boot, { once: true });
})();



