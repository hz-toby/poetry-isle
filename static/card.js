/* 诗句卡片：把一句诗排成 1080×1440 的图，纯 Canvas，不经过后端 */
(function () {
  const W = 1080;
  const H = 1440;
  const SERIF = '"Noto Serif SC","Source Han Serif SC","Songti SC",serif';
  const SANS = '"Noto Sans SC","Microsoft YaHei UI",sans-serif';

  const TPL = [
    { key: "paper", name: "宣纸" },
    { key: "forest", name: "墨绿" },
    { key: "plain", name: "素白" },
    { key: "night", name: "夜蓝" },
    { key: "gold", name: "烫金" },
  ];

  const KAI = '"KaiTi","STKaiti","Noto Serif SC",serif';

  function noteLines(ctx, text, maxW, size, maxLines) {
    ctx.font = "400 " + size + "px " + KAI;
    const chars = Array.from(String(text).replace(/\s+/g, " ").trim());
    const lines = [];
    let cur = "";
    let i = 0;
    while (i < chars.length) {
      const ch = chars[i];
      if (cur && ctx.measureText(cur + ch).width > maxW) {
        lines.push(cur);
        cur = "";
        if (lines.length === maxLines) {
          let t = lines[maxLines - 1];
          while (t && ctx.measureText(t + "…").width > maxW) t = t.slice(0, -1);
          lines[maxLines - 1] = t + "…";
          return lines;
        }
        continue;
      }
      cur += ch;
      i++;
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function noteRight(ctx, text, rightX, baseY, color, maxW, size, maxLines) {
    if (!text) return;
    const lines = noteLines(ctx, text, maxW, size, maxLines);
    ctx.font = "400 " + size + "px " + KAI;
    ctx.fillStyle = color;
    ctx.textAlign = "right";
    ctx.textBaseline = "alphabetic";
    const lh = size * 1.55;
    for (let i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], rightX, baseY - (lines.length - 1 - i) * lh);
    }
  }

  function noteCenter(ctx, text, cx, topY, color, maxW, size, maxLines) {
    if (!text) return;
    const lines = noteLines(ctx, text, maxW, size, maxLines);
    ctx.font = "400 " + size + "px " + KAI;
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    const lh = size * 1.55;
    lines.forEach((l, i) => ctx.fillText(l, cx, topY + i * lh));
  }

  let curKey = "paper";
  let curData = null;
  let maskEl = null;
  let canvasEl = null;

  const PUNCT_RE = /[，。、；：？！,.;:?!]+/;

  function splitCols(text) {
    const t = (text || "").trim();
    const total = t.replace(/[，。、；：？！,.;:?\s]/g, "").length;
    const per = total <= 14 ? 7 : total <= 20 ? 9 : 12;
    const segs = t.split(PUNCT_RE).map((s) => s.trim()).filter(Boolean);
    const cols = [];
    segs.forEach((s) => {
      if (s.length <= per) cols.push(s);
      else for (let i = 0; i < s.length; i += per) cols.push(s.slice(i, i + per));
    });
    return cols.length ? cols.slice(0, 5) : [t];
  }

  function fillBg(ctx, color) {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, W, H);
  }

  function grain(ctx, count, alpha, light) {
    for (let i = 0; i < count; i++) {
      const x = Math.random() * W;
      const y = Math.random() * H;
      ctx.fillStyle = light
        ? "rgba(255,255,255," + (Math.random() * alpha) + ")"
        : "rgba(90,72,54," + (Math.random() * alpha) + ")";
      ctx.fillRect(x, y, 1.4, 1.4);
    }
  }

  function seal(ctx, x, y, size, fill, text) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    const r = 4;
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + size, y, x + size, y + size, r);
    ctx.arcTo(x + size, y + size, x, y + size, r);
    ctx.arcTo(x, y + size, x, y, r);
    ctx.arcTo(x, y, x + size, y, r);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(250,246,236,.95)";
    ctx.font = "400 " + Math.round(size * 0.28) + "px " + SERIF;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text[0], x + size / 2, y + size * 0.31);
    ctx.fillText(text[1], x + size / 2, y + size * 0.69);
  }

  function drawVertical(ctx, cols, color, weight) {
    const maxLen = Math.max.apply(null, cols.map((c) => c.length));
    let size = Math.floor((H * 0.56) / (maxLen * 1.2));
    size = Math.max(46, Math.min(cols.length === 1 ? 116 : 100, size));
    const gap = size * 1.2;
    const colGap = size * 1.66;
    const totalW = (cols.length - 1) * colGap;
    const rightX = W / 2 + totalW / 2;
    const totalH = (maxLen - 1) * gap;
    const topY = (H - totalH) / 2 - H * 0.012;

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = (weight || 400) + " " + size + "px " + SERIF;
    ctx.fillStyle = color;
    for (let i = 0; i < cols.length; i++) {
      const x = rightX - i * colGap;
      for (let j = 0; j < cols[i].length; j++) {
        ctx.fillText(cols[i][j], x, topY + j * gap);
      }
    }
    return { size: size, gap: gap, topY: topY, rightX: rightX, colGap: colGap };
  }

  function credit(data) {
    const t = data.title ? "《" + data.title + "》" : "";
    return (data.author || "") + t;
  }

  function tPaper(ctx, data) {
    fillBg(ctx, "#F6F1E6");
    grain(ctx, 5200, 0.05, false);
    drawVertical(ctx, splitCols(data.text), "#2A231D", 400);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.font = "400 26px " + SERIF;
    ctx.fillStyle = "#7C6B58";
    ctx.fillText(credit(data), 96, H - 196);
    ctx.strokeStyle = "#CFC0AC";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(96, H - 168);
    ctx.lineTo(276, H - 168);
    ctx.stroke();
    seal(ctx, 96, H - 142, 78, "#B04A38", "诗屿");
    noteRight(ctx, data.note, W - 96, H - 232, "#7E6854", 700, 24, 2);
  }

  function tForest(ctx, data) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#1C4037");
    g.addColorStop(1, "#142F29");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(198,178,132,.55)";
    ctx.lineWidth = 1.4;
    ctx.strokeRect(56, 56, W - 112, H - 112);
    drawVertical(ctx, splitCols(data.text), "#F0EADB", 400);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.font = "400 25px " + SERIF;
    ctx.fillStyle = "#B4C0B6";
    ctx.fillText(credit(data), 104, H - 168);
    ctx.font = "400 17px " + SANS;
    ctx.fillStyle = "rgba(150,168,158,.75)";
    ctx.fillText("诗 屿", 104, H - 120);
    noteRight(ctx, data.note, W - 104, H - 232, "rgba(206,216,200,.92)", 700, 24, 2);
  }

  function tPlain(ctx, data) {
    fillBg(ctx, "#FBFAF8");
    const text = (data.text || "").trim();
    const maxW = W - 380;
    const FS = 62;
    ctx.font = "400 " + FS + "px " + SERIF;
    const segs = text.match(/[^，。、；：？！,.;:?!]+[，。、；：？！,.;:?!]?/g) || [text];
    const rows = [];
    let line = "";
    segs.forEach((s) => {
      if (ctx.measureText(line + s).width <= maxW) {
        line += s;
        return;
      }
      if (line) rows.push(line);
      if (ctx.measureText(s).width <= maxW) {
        line = s;
        return;
      }
      let t = "";
      Array.from(s).forEach((ch) => {
        if (ctx.measureText(t + ch).width > maxW && t) {
          rows.push(t);
          t = ch;
        } else {
          t += ch;
        }
      });
      line = t;
    });
    if (line) rows.push(line);

    const lh = FS * 1.62;
    const totalH = (rows.length - 1) * lh;
    const blockH = totalH + 132;
    const startY = 752 - blockH / 2;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#1C1A18";
    ctx.font = "400 " + FS + "px " + SERIF;
    rows.forEach((r, i) => ctx.fillText(r, W / 2, startY + i * lh));

    const lineY = startY + totalH + 74;
    ctx.strokeStyle = "#D8D2C8";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 32, lineY);
    ctx.lineTo(W / 2 + 32, lineY);
    ctx.stroke();

    ctx.font = "400 25px " + SERIF;
    ctx.fillStyle = "#6F6862";
    ctx.fillText(credit(data), W / 2, lineY + 54);

    noteCenter(ctx, data.note, W / 2, lineY + 108, "#7C7368", 760, 25, 2);

    ctx.font = "400 15px " + SANS;
    ctx.fillStyle = "#A8A29A";
    ctx.fillText("诗 屿 · POETRY ISLE", W / 2, H - 96);
  }

  function tNight(ctx, data) {
    fillBg(ctx, "#1A1F33");
    for (let i = 0; i < 120; i++) {
      const x = Math.random() * W;
      const y = Math.random() * H;
      const r = Math.random() < 0.16 ? 1.8 : 1;
      ctx.fillStyle = "rgba(210,216,236," + (0.1 + Math.random() * 0.45) + ")";
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = "rgba(104,114,148,.55)";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(58, 58, W - 116, H - 116);
    drawVertical(ctx, splitCols(data.text), "#F0F0F8", 400);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.font = "400 25px " + SERIF;
    ctx.fillStyle = "rgba(150,158,184,.95)";
    ctx.fillText(credit(data), 106, H - 150);
    noteRight(ctx, data.note, W - 106, H - 232, "rgba(182,190,214,.94)", 700, 24, 2);
  }

  function tGold(ctx, data) {
    fillBg(ctx, "#0A0908");
    grain(ctx, 2600, 0.035, true);

    ctx.strokeStyle = "rgba(201,162,39,.55)";
    ctx.lineWidth = 1.6;
    ctx.strokeRect(56, 56, W - 112, H - 112);
    ctx.strokeStyle = "rgba(201,162,39,.22)";
    ctx.lineWidth = 1;
    ctx.strokeRect(68, 68, W - 136, H - 136);

    const cols = splitCols(data.text);
    const maxLen = Math.max.apply(null, cols.map((c) => c.length));
    let size = Math.floor((H * 0.56) / (maxLen * 1.2));
    size = Math.max(46, Math.min(cols.length === 1 ? 116 : 100, size));
    const gap = size * 1.2;
    const totalH = (maxLen - 1) * gap;
    const topY = (H - totalH) / 2 - H * 0.012;
    const grad = ctx.createLinearGradient(0, topY - size, 0, topY + totalH + size);
    grad.addColorStop(0, "#F0D68F");
    grad.addColorStop(0.45, "#C9A227");
    grad.addColorStop(0.7, "#E6C97F");
    grad.addColorStop(1, "#B18B2A");
    drawVertical(ctx, cols, grad, 500);

    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.font = "400 25px " + SERIF;
    ctx.fillStyle = "rgba(198,176,120,.92)";
    ctx.fillText(credit(data), 106, H - 152);
    ctx.font = "400 16px " + SANS;
    ctx.fillStyle = "rgba(186,164,108,.92)";
    ctx.fillText("诗 屿", 106, H - 106);
    noteRight(ctx, data.note, W - 106, H - 232, "rgba(212,190,134,.94)", 700, 24, 2);
  }

  const PAINT = { paper: tPaper, forest: tForest, plain: tPlain, night: tNight, gold: tGold };

  function render(canvas, data, key) {
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, W, H);
    (PAINT[key] || tPaper)(ctx, data);
    return canvas;
  }

  function fileName(data) {
    const t = (data.title || "诗句").replace(/[\\/:*?"<>|\s]/g, "");
    const s = (data.text || "").replace(/[，。、；：？！,.;:?!\s]/g, "").slice(0, 8);
    return t + "-" + s + ".png";
  }

  function ensureUI() {
    if (maskEl) return;
    maskEl = document.createElement("div");
    maskEl.className = "card-mask";
    maskEl.innerHTML =
      '<div class="card-panel">' +
      '<div class="card-head"><span>做成卡片</span><button class="card-close" type="button" aria-label="关闭">×</button></div>' +
      '<canvas class="card-canvas" width="1080" height="1440"></canvas>' +
      '<div class="card-tpls"></div>' +
      '<button class="card-save" type="button">下载 PNG · 1080×1440</button>' +
      '<div class="card-done" hidden><span class="card-done-txt"></span><button class="card-reveal" type="button">打开文件夹</button></div>' +
      "</div>";
    document.body.appendChild(maskEl);
    canvasEl = maskEl.querySelector(".card-canvas");

    const box = maskEl.querySelector(".card-tpls");
    TPL.forEach((t) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "card-tpl" + (t.key === curKey ? " on" : "");
      b.textContent = t.name;
      b.dataset.key = t.key;
      b.onclick = () => {
        curKey = t.key;
        box.querySelectorAll(".card-tpl").forEach((x) => x.classList.toggle("on", x.dataset.key === curKey));
        render(canvasEl, curData, curKey);
      };
      box.appendChild(b);
    });

    maskEl.querySelector(".card-close").onclick = close;
    maskEl.addEventListener("click", (e) => {
      if (e.target === maskEl) close();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && maskEl.classList.contains("open")) close();
    });

    const saveBtn = maskEl.querySelector(".card-save");
    const doneBox = maskEl.querySelector(".card-done");
    const doneTxt = maskEl.querySelector(".card-done-txt");
    let lastPath = "";

    saveBtn.onclick = async () => {
      const name = fileName(curData);
      const old = saveBtn.textContent;
      saveBtn.disabled = true;
      saveBtn.textContent = "保存中…";
      try {
        const res = await fetch("/api/card/save", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: name, data: canvasEl.toDataURL("image/png") }),
        });
        const j = await res.json();
        if (!j || !j.path) throw new Error((j && j.error) || "save failed");
        lastPath = j.path;
        doneTxt.textContent = "已保存 " + j.name;
        doneTxt.title = j.path;
        doneBox.hidden = false;
      } catch (e) {
        canvasEl.toBlob((blob) => {
          if (!blob) return;
          const a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = name;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(a.href), 5000);
        }, "image/png");
        doneTxt.textContent = "已交给浏览器保存";
        doneTxt.title = "";
        doneBox.hidden = false;
      } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = old;
      }
    };

    maskEl.querySelector(".card-reveal").onclick = () => {
      if (!lastPath) return;
      fetch("/api/reveal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: lastPath }),
      }).catch(() => {});
    };
  }

  function open(data) {
    ensureUI();
    curData = data;
    maskEl.classList.add("open");
    const go = () => render(canvasEl, curData, curKey);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go);
    else go();
  }

  function close() {
    if (maskEl) maskEl.classList.remove("open");
  }

  /* ── 摘抄墙：把收藏的句子排成一张长图 ────────────────── */
  const WALL_W = 1080;

  function rrect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  const NO_START = "，。、；：？！）》」』】·…—,.;:?!)]}%";

  function wrapBy(ctx, text, font, maxW) {
    ctx.font = font;
    const chars = Array.from(String(text || ""));
    const lines = [];
    let cur = "";
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      if (!cur && lines.length && NO_START.indexOf(ch) >= 0) {
        lines[lines.length - 1] += ch;
        continue;
      }
      if (cur && ctx.measureText(cur + ch).width > maxW) {
        if (NO_START.indexOf(ch) >= 0) {
          lines.push(cur + ch);
          cur = "";
          continue;
        }
        lines.push(cur);
        cur = ch;
        continue;
      }
      cur += ch;
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function poemLines(ctx, text, font, maxW) {
    ctx.font = font;
    const segs = String(text || "").match(/[^，。、；：？！,.;:?!]+[，。、；：？！,.;:?!]*/g) || [String(text || "")];
    const out = [];
    segs.forEach((s) => {
      if (!s) return;
      if (ctx.measureText(s).width <= maxW) {
        out.push(s);
        return;
      }
      wrapBy(ctx, s, font, maxW).forEach((l) => out.push(l));
    });
    return out.length ? out : [""];
  }

  function wallCard(ctx, it, colW, pad) {
    const innerW = colW - pad * 2;
    const poem = poemLines(ctx, it.line, "400 24px " + SERIF, innerW);
    const note = it.note ? wrapBy(ctx, it.note, "400 16px " + KAI, innerW - 22) : [];
    const poemLH = 24 * 1.7;
    const noteLH = 16 * 1.66;
    let h = pad + poem.length * poemLH;
    if (note.length) h += 15 + note.length * noteLH;
    h += 15 + 19 + pad;
    return { poem: poem, note: note, poemLH: poemLH, noteLH: noteLH, h: h };
  }

  function buildWall(ctx, items) {
    const n = items.length;
    const cols = n <= 2 ? 1 : n <= 4 ? 2 : 3;
    const PAD = 66;
    const GAP = 26;
    const CARDPAD = 24;
    const HEAD = 222;
    const FOOT = 132;
    let colW = (WALL_W - PAD * 2 - GAP * (cols - 1)) / cols;
    if (cols === 1) colW = Math.min(colW, 660);

    const heights = [];
    for (let i = 0; i < cols; i++) heights.push(HEAD);
    const spots = [];
    items.forEach((it) => {
      const c = wallCard(ctx, it, colW, CARDPAD);
      let ci = 0;
      for (let k = 1; k < cols; k++) if (heights[k] < heights[ci]) ci = k;
      let x = PAD + ci * (colW + GAP);
      if (cols === 1) x = (WALL_W - colW) / 2;
      const y = heights[ci];
      heights[ci] = y + c.h + GAP;
      spots.push({ x: x, y: y, w: colW, it: it, card: c });
    });
    const H = Math.round(Math.max.apply(null, heights) - GAP + FOOT);
    return { cols: cols, colW: colW, PAD: PAD, CARDPAD: CARDPAD, HEAD: HEAD, FOOT: FOOT, spots: spots, H: H };
  }

  function drawWall(canvas, items) {
    const ctx0 = document.createElement("canvas").getContext("2d");
    const L = buildWall(ctx0, items);
    canvas.width = WALL_W;
    canvas.height = L.H;
    const ctx = canvas.getContext("2d");

    fillBg(ctx, "#F6F1E6");
    grain(ctx, 6500, 0.045, false);

    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = "#2A231D";
    ctx.font = "400 42px " + SERIF;
    ctx.fillText("诗　屿", WALL_W / 2, 62);

    ctx.font = "400 13px " + SANS;
    ctx.fillStyle = "#A0917D";
    ctx.fillText("P O E T R Y   I S L E", WALL_W / 2, 118);

    ctx.strokeStyle = "#D6C8B2";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(WALL_W / 2 - 58, 148);
    ctx.lineTo(WALL_W / 2 + 58, 148);
    ctx.stroke();

    const d = new Date();
    const stamp = d.getFullYear() + "." + (d.getMonth() + 1) + "." + d.getDate();
    ctx.font = "400 14px " + SANS;
    ctx.fillStyle = "#A0917D";
    ctx.fillText("共 " + items.length + " 句 · 摘于 " + stamp, WALL_W / 2, 166);

    L.spots.forEach((s) => {
      const c = s.card;
      ctx.fillStyle = "#FFFCF5";
      rrect(ctx, s.x, s.y, s.w, c.h, 10);
      ctx.fill();
      ctx.strokeStyle = "rgba(182,166,140,.52)";
      ctx.lineWidth = 1;
      ctx.stroke();

      const x = s.x + L.CARDPAD;
      let y = s.y + L.CARDPAD;

      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.font = "400 24px " + SERIF;
      ctx.fillStyle = "#2A231D";
      c.poem.forEach((line) => {
        ctx.fillText(line, x, y);
        y += c.poemLH;
      });

      if (c.note.length) {
        y += 15;
        ctx.strokeStyle = "rgba(75,178,217,.36)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x + 1, y + 3);
        ctx.lineTo(x + 1, y + c.note.length * c.noteLH - 8);
        ctx.stroke();
        ctx.font = "400 16px " + KAI;
        ctx.fillStyle = "#7E7163";
        c.note.forEach((line) => {
          ctx.fillText(line, x + 12, y);
          y += c.noteLH;
        });
      }

      y += 15;
      ctx.font = "400 13px " + SERIF;
      ctx.fillStyle = "#A2968A";
      ctx.textAlign = "right";
      const meta = (s.it.author || "佚名") + (s.it.title ? " ·《" + s.it.title + "》" : "");
      ctx.fillText(meta, s.x + s.w - L.CARDPAD, y + 1);
    });

    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.font = "400 13px " + SANS;
    ctx.fillStyle = "#AA9C88";
    ctx.fillText("诗屿 · 全部内容存于本机", WALL_W / 2, L.H - 78);
  }

  let wallMask = null;
  let wallCanvas = null;
  let wallItems = [];

  function ensureWallUI() {
    if (wallMask) return;
    wallMask = document.createElement("div");
    wallMask.className = "card-mask wall-mask";
    wallMask.innerHTML =
      '<div class="card-panel wall-panel">' +
      '<div class="card-head"><span>摘抄墙</span><button class="card-close" type="button" aria-label="关闭">×</button></div>' +
      '<div class="wall-scroll"><canvas class="wall-canvas"></canvas></div>' +
      '<button class="card-save wall-save" type="button">保存长图</button>' +
      '<div class="card-done" hidden><span class="card-done-txt"></span><button class="card-reveal" type="button">打开文件夹</button></div>' +
      "</div>";
    document.body.appendChild(wallMask);
    wallCanvas = wallMask.querySelector(".wall-canvas");

    wallMask.querySelector(".card-close").onclick = () => wallMask.classList.remove("open");
    wallMask.addEventListener("click", (e) => {
      if (e.target === wallMask) wallMask.classList.remove("open");
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && wallMask.classList.contains("open")) wallMask.classList.remove("open");
    });

    const saveBtn = wallMask.querySelector(".wall-save");
    const doneBox = wallMask.querySelector(".card-done");
    const doneTxt = wallMask.querySelector(".card-done-txt");
    let lastPath = "";

    saveBtn.onclick = async () => {
      const d = new Date();
      const name = "摘抄墙-" + d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate() + ".png";
      const old = saveBtn.textContent;
      saveBtn.disabled = true;
      saveBtn.textContent = "保存中…";
      try {
        const res = await fetch("/api/card/save", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: name, data: wallCanvas.toDataURL("image/png") }),
        });
        const j = await res.json();
        if (!j || !j.path) throw new Error("fail");
        lastPath = j.path;
        doneTxt.textContent = "已保存 " + j.name;
        doneTxt.title = j.path;
        doneBox.hidden = false;
      } catch (e) {
        doneTxt.textContent = "保存失败，请重试";
        doneBox.hidden = false;
      } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = old;
      }
    };

    wallMask.querySelector(".card-reveal").onclick = () => {
      if (!lastPath) return;
      fetch("/api/reveal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: lastPath }),
      }).catch(() => {});
    };
  }

  function openWall(items) {
    ensureWallUI();
    wallItems = (items || []).slice();
    wallMask.classList.add("open");
    wallMask.querySelector(".card-done").hidden = true;
    const build = () => {
      drawWall(wallCanvas, wallItems);
      const showW = 420;
      wallCanvas.style.width = showW + "px";
      wallCanvas.style.height = Math.round((showW * wallCanvas.height) / WALL_W) + "px";
    };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(build);
    else build();
  }

  window.openPoemCard = open;
  window.renderPoemCard = function (canvas, data, key) {
    return render(canvas, data, key || curKey);
  };
  window.openExcerptWall = openWall;
  window.drawExcerptWall = function (canvas, items) {
    drawWall(canvas, items || []);
    return canvas;
  };
})();
