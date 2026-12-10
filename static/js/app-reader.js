/* 诗屿 · app-reader（由 static/app.js 拆分，按 index.html 顺序加载） */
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
