/* 诗屿 · app-search（由 static/app.js 拆分，按 index.html 顺序加载） */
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

