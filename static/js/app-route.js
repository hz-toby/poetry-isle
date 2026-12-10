/* 诗屿 · app-route（由 static/app.js 拆分，按 index.html 顺序加载） */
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










