/* 诗屿 · app-library（由 static/app.js 拆分，按 index.html 顺序加载） */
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
