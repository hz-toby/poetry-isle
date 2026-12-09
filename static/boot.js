(function () {
  "use strict";

  var boot = document.getElementById("boot");
  if (!boot) return;

  var body = document.body;
  var done = false;
  var fallbackTimer = 0;
  body.classList.add("booting");

  function finish() {
    if (done) return;
    done = true;
    clearTimeout(fallbackTimer);
    boot.classList.add("is-out");
    body.classList.remove("booting");
    window.removeEventListener("keydown", onKey, true);
    setTimeout(function () {
      if (boot.parentNode) boot.parentNode.removeChild(boot);
    }, 980);
  }

  function onKey(e) {
    if (e.key === "Tab" || e.metaKey || e.ctrlKey || e.altKey) return;
    finish();
  }

  boot.addEventListener("click", finish);
  window.addEventListener("keydown", onKey, true);

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) {
    setTimeout(finish, 380);
    return;
  }

  var start = performance.now();
  var min = 2800;
  var max = 4400;

  function pageReady() {
    var hero = document.getElementById("heroPoem");
    return !hero || (hero.textContent || "").indexOf("正在翻页") < 0;
  }

  function tick() {
    if (done) return;
    var t = performance.now() - start;
    if (t >= max || (t >= min && pageReady())) {
      finish();
      return;
    }
    setTimeout(tick, 120);
  }

  tick();
  fallbackTimer = setTimeout(finish, 9000);
})();
