/* 诗屿 · app-atlas（由 static/app.js 拆分，按 index.html 顺序加载） */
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
  <img class="map-mtn mtn1" src="mountains2-alpha.webp" alt="">
  <img class="map-mtn mtn2" src="map-mtn.png" alt="">
  <img class="map-mtn mtn3" src="map-mtn.png" alt="">
  <img class="map-mtn mtn4" src="map-mtn.png" alt="">
  <img class="map-mtn mtn5" src="map-mtn.png" alt="">
  <img class="map-mtn mtn6" src="mountains-alpha.webp" alt="">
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
