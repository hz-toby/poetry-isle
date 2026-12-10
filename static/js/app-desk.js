/* 诗屿 · app-desk（由 static/app.js 拆分，按 index.html 顺序加载） */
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

/* 应用内手动检查更新：只在用户点按钮时访问 GitHub，不做后台轮询。 */
let appInfo = { version: "", tag: "", releases: "" };
let updateUrl = "";

function versionNumber(tag) {
  const m = String(tag || "").match(/v?(\d+)/i);
  return m ? parseInt(m[1], 10) : 0;
}

async function fetchAppInfo() {
  try {
    const r = await fetch("/api/version", { cache: "no-store" });
    if (r.ok) {
      const data = await r.json();
      if (data && data.tag) appInfo = data;
    }
  } catch (_) {}
  return appInfo;
}

async function initAppVersion() {
  await fetchAppInfo();
  const tag = appInfo.tag || "v248";
  document.querySelectorAll("[data-app-version]").forEach((node) => {
    node.textContent = tag;
  });
}

function openExternalUrl(url) {
  const api = getChromeApi();
  if (api && typeof api.open_external === "function") {
    api.open_external(url);
    return;
  }
  window.open(url, "_blank", "noopener,noreferrer");
}

async function checkForUpdates() {
  const btn = deskEl("aboutCheckUpdate");
  const status = deskEl("aboutUpdateStatus");
  if (!btn || !status) return;
  if (updateUrl) {
    openExternalUrl(updateUrl);
    return;
  }
  btn.disabled = true;
  btn.textContent = "正在查看…";
  status.dataset.state = "checking";
  status.textContent = "正在连接 GitHub Release…";
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    if (!appInfo.tag) await initAppVersion();
    const r = await fetch("https://api.github.com/repos/hz-toby/poetry-isle/releases/latest", {
      cache: "no-store",
      headers: { Accept: "application/vnd.github+json" },
      signal: ctrl.signal,
    });
    if (!r.ok) throw new Error("HTTP " + r.status);
    const latest = await r.json();
    const latestTag = String(latest.tag_name || "");
    const latestNum = versionNumber(latestTag);
    const currentNum = versionNumber(appInfo.tag);
    if (latestNum > currentNum) {
      updateUrl = latest.html_url || (appInfo.releases || "https://github.com/hz-toby/poetry-isle/releases/latest");
      status.dataset.state = "new";
      status.textContent = "有新版本 " + latestTag + "，可打开下载页";
      btn.textContent = "打开下载页";
    } else if (latestNum && latestNum < currentNum) {
      status.dataset.state = "ok";
      status.textContent = "当前 " + appInfo.tag + "，线上 " + latestTag;
      btn.textContent = "再查一次";
    } else {
      status.dataset.state = "ok";
      status.textContent = "已是最新版本 " + (appInfo.tag || latestTag);
      btn.textContent = "再查一次";
    }
  } catch (_) {
    status.dataset.state = "error";
    status.textContent = "暂时连不上 GitHub，稍后再试";
    btn.textContent = "重试";
  } finally {
    clearTimeout(timer);
    btn.disabled = false;
  }
}

const aboutCheckBtn = deskEl("aboutCheckUpdate");
if (aboutCheckBtn) aboutCheckBtn.addEventListener("click", checkForUpdates);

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



