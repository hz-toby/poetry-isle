/* 诗屿 · app-home（由 static/app.js 拆分，按 index.html 顺序加载） */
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
  winter: "/scenes/home-hanjiang-key.webp",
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
        ? SEASON_SCENES[season.key] || "/scenes/home-hanjiang-key.webp"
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
