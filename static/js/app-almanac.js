/* 诗屿 · app-almanac（由 static/app.js 拆分，按 index.html 顺序加载） */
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
    el.pairFrontisImg.src = "/mountains2-alpha.webp";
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
