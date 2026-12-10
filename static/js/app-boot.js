/* 诗屿 · app-boot（由 static/app.js 拆分，按 index.html 顺序加载） */
initAppVersion();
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

