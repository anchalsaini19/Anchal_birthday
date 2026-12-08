/*
 * Animated Dual-Character Birthday Wish ASCII Scene
 * Built on https://github.com/aiwithaarzoo/animated-ASCII-portrait (MIT License)
 * Code-driven dual-actor ASCII compilation, articulated walk kinematics,
 * bouquet offer choreography, floating petal/heart sparks, and section-7 scroll/HUD bridge.
 */
(() => {
  "use strict";

  const RAMP = "  .:-~=+*?!7%8@0";
  const BG_RAMP = " .,:;~-";
  const SCRAMBLE = "!<>-_\\/[]{}=+*^?#%@$&01";
  const FONT = "'Courier New', ui-monospace, Menlo, monospace";
  const CHAR_ASPECT = 0.6;
  const ANCHAL_REVEAL = 2.6;
  const WALK_START = 0.35;
  const WALK_DURATION = 4.2;
  const OFFER_START = 4.45;
  const OFFER_DURATION = 1.45;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const canvas = document.getElementById("portrait");
  const ctx = canvas.getContext("2d");

  const anchalSettings = window.PORTRAIT_SETTINGS || {};
  const boySettings = window.BOY_SETTINGS || {};

  let theme = "dark";
  try { theme = localStorage.getItem("ascii-theme") || "dark"; } catch {}

  let anchalImg = null;
  let boyImg = null;
  let anchal = null;
  let boy = null;

  let stage = { x: 0, y: 0, w: 0, h: 0 };
  let bg = { cols: 0, rows: 0, w: 0, h: 0, skip: null };
  let mouseRadius = 180;
  let grain = null;
  let startTime = performance.now();
  let debug = false;
  let isEmbedded = window.self !== window.top;
  let sectionActive = !isEmbedded;
  let hasPlayedReveal = false;
  let rafId = 0;

  const mouse = { x: 0, y: 0, sx: 0, sy: 0, active: false, presence: 0 };
  const ripples = [];
  const dust = Array.from({ length: 85 }, () => ({
    x: Math.random(),
    y: Math.random(),
    s: 0.22 + Math.random() * 0.78,
    p: Math.random() * 6.283,
  }));

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const smooth = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const easeOut = (x) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
  const hash = (a, b, c = 0) => {
    const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const pointInPoly = (x, y, poly) => {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  };

  const wishSparks = Array.from({ length: 34 }, (_, idx) => ({
    seed: hash(idx + 1, 17, 3),
    phase: hash(idx + 3, 29, 5),
    speed: 0.24 + hash(idx + 7, 11, 9) * 0.28,
    ch: ["♥", "*", "+", "✦", "."][idx % 5],
    isHeart: idx % 5 === 0,
    ampX: 0.45 + hash(idx, 53, 2) * 1.35,
  }));

  // ~10-second gentle shower of tiny faceted crystal red & white hearts falling from the top edge
  const HEART_SHOWER_END = 10.5;
  const CRYSTAL_COUNT = 128;
  const crystalHearts = Array.from({ length: CRYSTAL_COUNT }, (_, idx) => {
    const r0 = hash(idx + 1, 19, 41);
    const r1 = hash(idx + 2, 73, 13);
    const r2 = hash(idx + 5, 37, 89);
    const r3 = hash(idx + 9, 61, 23);
    const r4 = hash(idx + 11, 97, 7);
    const delay = (idx / CRYSTAL_COUNT) * 7.4 + r1 * 0.3;
    const dur = 2.85 + r2 * 1.45;
    // Tiny core radii (~2.3px - 4.7px -> ~4.6px - 9.4px wide crystal hearts)
    const sizeTier = r3 < 0.48 ? (2.3 + r4 * 1.0) : (r3 < 0.86 ? (3.3 + r4 * 1.0) : (4.2 + r4 * 0.7));
    return {
      uX: 0.02 + ((idx * 0.6180339887 + r0 * 0.14) % 0.96),
      delay,
      dur,
      coreR: sizeTier,
      kind: (idx % 2 === 0 ? 0 : 2) + (r0 > 0.5 ? 1 : 0), // balanced 0,1 = crystal red, 2,3 = crystal white
      swayAmp: 6 + r1 * 18,
      swayFreq: 0.9 + r2 * 1.4,
      driftX: (r0 - 0.5) * 16,
      rotFreq: (r3 - 0.5) * 2.2,
      rotAmp: 0.16 + r4 * 0.28,
      shimmerFreq: 2.1 + r1 * 2.6,
      phase: r2 * 6.283,
      sparkleBias: r4,
    };
  });

  const crystalSprites = { dark: null, light: null };
  function buildCrystalSprite(kind, dark) {
    const size = 96;
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const g = c.getContext("2d");
    const cx = size * 0.5, cy = size * 0.52, r = size * 0.23;

    const heartPath = () => {
      g.beginPath();
      g.moveTo(0, r * 0.92);
      g.bezierCurveTo(-r * 1.38, r * 0.08, -r * 1.28, -r * 1.06, 0, -r * 0.36);
      g.bezierCurveTo(r * 1.28, -r * 1.06, r * 1.38, r * 0.08, 0, r * 0.92);
      g.closePath();
    };

    const isRed = kind < 2;
    const aura = g.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 2.15);
    if (isRed) {
      aura.addColorStop(0, kind === 0 ? "rgba(255, 42, 82, 0.42)" : "rgba(255, 82, 118, 0.36)");
      aura.addColorStop(0.55, "rgba(244, 63, 94, 0.12)");
      aura.addColorStop(1, "rgba(244, 63, 94, 0)");
    } else {
      aura.addColorStop(0, dark ? "rgba(255, 255, 255, 0.48)" : "rgba(148, 163, 184, 0.28)");
      aura.addColorStop(0.55, dark ? "rgba(224, 242, 254, 0.14)" : "rgba(203, 213, 225, 0.10)");
      aura.addColorStop(1, "rgba(255, 255, 255, 0)");
    }
    g.fillStyle = aura;
    g.fillRect(0, 0, size, size);

    g.save();
    g.translate(cx, cy);
    heartPath();

    // Translucent crystal gem body gradient
    const body = g.createLinearGradient(-r, -r, r, r);
    if (kind === 0) {
      body.addColorStop(0, "rgba(255, 168, 186, 0.98)");
      body.addColorStop(0.40, "rgba(255, 42, 82, 0.94)");
      body.addColorStop(1, "rgba(185, 22, 62, 0.95)");
    } else if (kind === 1) {
      body.addColorStop(0, "rgba(255, 198, 214, 0.98)");
      body.addColorStop(0.42, "rgba(255, 58, 98, 0.92)");
      body.addColorStop(1, "rgba(205, 26, 68, 0.94)");
    } else if (kind === 2) {
      body.addColorStop(0, "rgba(255, 255, 255, 0.98)");
      body.addColorStop(0.5, dark ? "rgba(232, 244, 255, 0.88)" : "rgba(241, 245, 249, 0.94)");
      body.addColorStop(1, dark ? "rgba(186, 214, 248, 0.82)" : "rgba(148, 163, 184, 0.86)");
    } else {
      body.addColorStop(0, "rgba(255, 255, 255, 0.98)");
      body.addColorStop(0.5, dark ? "rgba(255, 245, 248, 0.90)" : "rgba(248, 250, 252, 0.95)");
      body.addColorStop(1, dark ? "rgba(226, 232, 240, 0.84)" : "rgba(180, 190, 204, 0.88)");
    }
    g.fillStyle = body;
    g.fill();

    // Internal cut-crystal facets
    g.save();
    heartPath();
    g.clip();

    // Bright upper-left kite specular facet
    g.fillStyle = isRed ? "rgba(255, 232, 238, 0.72)" : "rgba(255, 255, 255, 0.92)";
    g.beginPath();
    g.moveTo(-r * 0.95, -r * 0.65);
    g.lineTo(-r * 0.15, -r * 0.82);
    g.lineTo(0, -r * 0.08);
    g.lineTo(-r * 0.78, r * 0.05);
    g.closePath();
    g.fill();

    // Prismatic diagonal refraction plane
    g.fillStyle = isRed ? "rgba(255, 255, 255, 0.28)" : (dark ? "rgba(191, 219, 254, 0.45)" : "rgba(148, 163, 184, 0.35)");
    g.beginPath();
    g.moveTo(0, -r * 0.36);
    g.lineTo(r * 0.95, -r * 0.48);
    g.lineTo(0, r * 0.92);
    g.lineTo(-r * 0.24, r * 0.10);
    g.closePath();
    g.fill();

    // Crisp internal facet hairline ridges
    g.strokeStyle = isRed ? "rgba(255, 218, 228, 0.55)" : (dark ? "rgba(255, 255, 255, 0.75)" : "rgba(100, 116, 139, 0.45)");
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(-r * 0.65, -r * 0.45);
    g.lineTo(0, -r * 0.05);
    g.lineTo(r * 0.68, -r * 0.42);
    g.moveTo(0, -r * 0.05);
    g.lineTo(0, r * 0.92);
    g.stroke();
    g.restore();

    // Glass outer rim stroke
    heartPath();
    g.strokeStyle = isRed
      ? "rgba(255, 215, 225, 0.85)"
      : (dark ? "rgba(255, 255, 255, 0.94)" : "rgba(100, 116, 139, 0.72)");
    g.lineWidth = 2.0;
    g.stroke();

    // Pinpoint specular sparkle dot on top-left lobe
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.arc(-r * 0.44, -r * 0.42, r * 0.13, 0, Math.PI * 2);
    g.fill();
    g.restore();
    return c;
  }

  function getCrystalSprites(dark) {
    const key = dark ? "dark" : "light";
    if (!crystalSprites[key]) {
      crystalSprites[key] = [0, 1, 2, 3].map((k) => buildCrystalSprite(k, dark));
    }
    return crystalSprites[key];
  }

  function compileActor(spec) {
    const {
      key, img, actorSettings, portraitH, charSize,
      offsetX, offsetY, startDelay, revealSpan, lumFloor, isBoy
    } = spec;

    const imgAspect = img.width / img.height;
    const face = actorSettings.face || { x: 0.5, y: 0.35, w: 0.22, h: 0.28 };
    const rows = clamp(Math.round(portraitH / charSize), 56, 172);
    const cols = Math.round((rows * imgAspect) / CHAR_ASPECT);
    const cellH = portraitH / rows;
    const cellW = cellH * CHAR_ASPECT;

    const off = document.createElement("canvas");
    off.width = cols;
    off.height = rows;
    const octx = off.getContext("2d", { willReadFrequently: true });
    octx.imageSmoothingQuality = "high";
    octx.drawImage(img, 0, 0, cols, rows);
    const px = octx.getImageData(0, 0, cols, rows).data;

    const lumAt = (c, r) => {
      const j = (clamp(r, 0, rows - 1) * cols + clamp(c, 0, cols - 1)) * 4;
      return (0.299 * px[j] + 0.587 * px[j + 1] + 0.114 * px[j + 2]) / 255;
    };
    const localMean = (c, r) => {
      let sum = 0, n = 0;
      for (let y = r - 2; y <= r + 2; y++) {
        for (let x = c - 4; x <= c + 4; x++) { sum += lumAt(x, y); n++; }
      }
      return sum / n;
    };
    const isBackdrop = (c, r) => {
      const j = (r * cols + c) * 4;
      if (px[j + 3] < 108) return true;
      const sat = Math.max(px[j], px[j + 1], px[j + 2]) - Math.min(px[j], px[j + 1], px[j + 2]);
      return !isBoy && lumAt(c, r) > 0.85 && sat < 26;
    };

    const bgMask = new Uint8Array(cols * rows);
    const stack = [];
    for (let c = 0; c < cols; c++) stack.push(c, 0, c, rows - 1);
    for (let r = 0; r < rows; r++) stack.push(0, r, cols - 1, r);
    while (stack.length) {
      const r = stack.pop(), c = stack.pop();
      if (c < 0 || r < 0 || c >= cols || r >= rows || bgMask[r * cols + c] || !isBackdrop(c, r)) continue;
      bgMask[r * cols + c] = 1;
      stack.push(c + 1, r, c - 1, r, c, r + 1, c, r - 1);
    }
    const bgAt = (c, r) => (c < 0 || r < 0 || c >= cols || r >= rows ? r < rows : bgMask[r * cols + c]);

    const fcx = face.x * cols;
    const fcy = face.y * rows;
    const cells = [];
    const grid = Array.from({ length: rows }, () => new Array(cols).fill(null));
    const bq = actorSettings.bouquet || null;
    const hipY = actorSettings.hipY || 0.56;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = (r * cols + c) * 4;
        if (bgAt(c, r) || bgAt(c - 1, r) || bgAt(c + 1, r) || bgAt(c, r - 1) || bgAt(c, r + 1)) continue;
        const R = px[i], G = px[i + 1], B = px[i + 2], A = px[i + 3] / 255;
        const nx = c / cols;
        const ny = r / rows;
        const base = lumAt(c, r);
        const detail = base - localMean(c, r);
        const lum = clamp(Math.max(lumFloor || 0, base) + detail * 2.1, 0, 1);

        const cell = { c, r, nx, ny, R, G, B, lum, imgAlpha: A };
        const fd = Math.hypot((c - fcx) / (face.w * cols), (r - fcy) / (face.h * rows));
        const onBody = (actorSettings.body || []).some((poly) => pointInPoly(nx, ny, poly));
        cell.hair = fd > 1 && lum < 0.34 && !onBody
          ? clamp((fd - 1) * 1.4, 0, 1) * smooth(fcy - face.h * rows, rows * (isBoy ? 0.24 : 0.72), r)
          : 0;
        cell.body = ny;
        cell.delay = startDelay + clamp(fd / 3.2, 0, 1) * revealSpan + hash(c, r) * 0.45;
        cell.seed = hash(r, c, isBoy ? 19 : 7);

        if (cell.hair) {
          const strand = Math.floor((c + Math.sin(r * 0.08) * 2.5) / 1.5);
          cell.sPhase = hash(strand, 1) * 6.283;
          cell.sSpeed = 0.6 + hash(strand, 2) * 0.8;
          cell.strand = strand;
          cell.windSide = isBoy
            ? smooth(face.x + 0.08, face.x - 0.2, nx)
            : smooth(face.x - 0.05, face.x + 0.3, nx);
        }

        if (isBoy) {
          if (bq) {
            const bx = smooth(bq.x0 - 0.03, bq.x0 + 0.05, nx) * smooth(bq.x1 + 0.04, bq.x1 - 0.02, nx);
            const by = smooth(bq.y0 - 0.03, bq.y0 + 0.04, ny) * smooth(bq.y1 + 0.04, bq.y1 - 0.03, ny);
            cell.bouquetW = bx * by;
          } else {
            cell.bouquetW = 0;
          }
          cell.hipW = smooth(hipY - 0.02, hipY + 0.11, ny);
          const splitX = 0.46 - (ny - 0.65) * 0.15;
          cell.legSign = Math.tanh((nx - splitX) / 0.038);
          cell.isRedRose = R > G * 1.42 && R > B * 1.42 && R > 55;
        }

        cells.push(cell);
        grid[r][c] = cell;
      }
    }

    // Contrast normalization over non-empty cells
    const sorted = cells.map((k) => k.lum).sort((a, b) => a - b);
    const lo = sorted[Math.floor(sorted.length * 0.03)] || 0;
    const hi = sorted[Math.floor(sorted.length * 0.97)] || 1;
    for (const k of cells) {
      const norm = clamp((k.lum - lo) / (hi - lo || 1), 0, 1);
      k.lum = isBoy ? Math.max(lumFloor || 0, Math.pow(norm, 0.84)) : norm;
    }

    const FEATHER = Math.max(2, Math.round((isBoy ? 12 : 20) / cellH));
    const dist = new Float32Array(cols * rows).fill(FEATHER);
    const queue = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        if (bgMask[i]) { dist[i] = 0; queue.push(i); }
        else {
          const edge = Math.min(c + 1, cols - c, r + 1, rows - r);
          if (edge < FEATHER) { dist[i] = edge; queue.push(i); }
        }
      }
    }
    for (let q = 0; q < queue.length; q++) {
      const i = queue[q], c = i % cols, r = (i / cols) | 0, d = dist[i] + 1;
      if (d >= FEATHER) continue;
      for (const j of [c > 0 ? i - 1 : -1, c < cols - 1 ? i + 1 : -1, r > 0 ? i - cols : -1, r < rows - 1 ? i + cols : -1]) {
        if (j >= 0 && dist[j] > d) { dist[j] = d; queue.push(j); }
      }
    }

    for (const k of cells) {
      const jitter = (hash(k.c, k.r, 13) - 0.5) * 1.4;
      const f = smooth(0, FEATHER, dist[k.r * cols + k.c] + jitter) * (k.imgAlpha !== undefined ? k.imgAlpha : 1);
      k.fade = isBoy ? Math.max(f * 0.92, k.imgAlpha > 0.7 ? 0.62 : f) : f;
      if (k.hair) {
        const loose = f < 0.9;
        const active = hash(k.strand, 4) > 0.72 || (loose && hash(k.strand, 5) > 0.35);
        k.sAmp = active ? (0.65 + hash(k.strand, 3) * 0.9) * (0.3 + 0.7 * k.windSide) : 0.1;
      }
    }

    const actor = {
      key, img, settings: actorSettings, cols, rows, cellW, cellH,
      widthPx: cols * cellW, heightPx: rows * cellH,
      offsetX, offsetY, cells, grid, eyes: [],
      wind: actorSettings.wind || { x: 1, y: 0 },
      face, isBoy, bgMask,
      gaze: { x: isBoy ? 0.35 : -0.7, y: 0 },
    };

    addFlyaways(actor);
    themeActor(actor);
    buildEyes(actor);
    return actor;
  }

  function addFlyaways(actor) {
    const { img, cols, rows, grid, cells, settings: actorSettings, isBoy } = actor;
    const SUB = 4, w = cols * SUB, h = rows * SUB;
    const hi = document.createElement("canvas");
    hi.width = w; hi.height = h;
    const hctx = hi.getContext("2d", { willReadFrequently: true });
    hctx.drawImage(img, 0, 0, w, h);
    const d = hctx.getImageData(0, 0, w, h).data;
    const dark = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) {
      const j = i * 4;
      if (d[j + 3] < 128) continue;
      if ((0.299 * d[j] + 0.587 * d[j + 1] + 0.114 * d[j + 2]) / 255 < 0.78) dark[i] = 1;
    }
    const face = actorSettings.face || { x: 0.5 };
    const maxHairRow = isBoy ? Math.floor(rows * 0.21) : rows;

    for (let r = 0; r < maxHairRow; r++) {
      for (let c = 0; c < cols; c++) {
        if (grid[r][c]) continue;
        let touching = false;
        for (let y = r - 1; y <= r + 1 && !touching; y++) {
          for (let x = c - 1; x <= c + 1; x++) if (grid[y]?.[x]) { touching = true; break; }
        }
        if (touching) continue;
        let n = 0, R = 0, G = 0, B = 0;
        for (let y = r * SUB; y < (r + 1) * SUB; y++) {
          for (let x = c * SUB; x < (c + 1) * SUB; x++) {
            const i = y * w + x;
            if (dark[i]) { n++; R += d[i * 4]; G += d[i * 4 + 1]; B += d[i * 4 + 2]; }
          }
        }
        const cover = n / (SUB * SUB);
        if (cover < 0.06 || cover > 0.55) continue;
        let m = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
        for (let y = (r - 1) * SUB; y < (r + 2) * SUB; y++) {
          for (let x = (c - 1) * SUB; x < (c + 2) * SUB; x++) {
            if (x < 0 || y < 0 || x >= w || y >= h || !dark[y * w + x]) continue;
            const X = x * CHAR_ASPECT, Y = y;
            m++; sx += X; sy += Y; sxx += X * X; syy += Y * Y; sxy += X * Y;
          }
        }
        const mx = sx / m, my = sy / m;
        const cxx = sxx / m - mx * mx, cyy = syy / m - my * my, cxy = sxy / m - mx * my;
        const angle = 0.5 * Math.atan2(2 * cxy, cxx - cyy);
        const spread = Math.sqrt((cxx - cyy) ** 2 + 4 * cxy * cxy) / (cxx + cyy + 1e-6);
        let ch = "~";
        if (spread > 0.35) {
          const a = ((angle % Math.PI) + Math.PI) % Math.PI;
          ch = a < Math.PI / 8 || a > (7 * Math.PI) / 8 ? "-" : a < (3 * Math.PI) / 8 ? "\\" : a < (5 * Math.PI) / 8 ? "|" : "/";
        }
        const strand = Math.floor((c + Math.sin(r * 0.08) * 2.5) / 1.5);
        cells.push({
          c, r, nx: c / cols, ny: r / rows,
          R: R / n, G: G / n, B: B / n, lum: 0.3, wisp: ch,
          fade: clamp(cover * 2.2, 0.25, 0.85),
          hair: 1, strand, body: r / rows,
          bouquetW: 0, hipW: 0, legSign: 0, isRedRose: false,
          sPhase: hash(strand, 1) * 6.283, sSpeed: 0.6 + hash(strand, 2) * 0.8,
          sAmp: (0.7 + hash(strand, 3) * 0.8) * (0.4 + 0.6 * smooth(face.x - 0.05, face.x + 0.3, c / cols)),
          delay: (isBoy ? WALK_START + 0.3 : 0.35 + ANCHAL_REVEAL - 1.1) + hash(c, r) * 0.45,
          seed: hash(r, c, 7),
        });
      }
    }
  }

  function themeActor(actor) {
    if (!actor) return;
    for (const cell of actor.cells) {
      const { lum, R, G, B, isRedRose } = cell;
      const n = clamp(((theme === "dark" ? lum : 1 - lum) - 0.04) / 0.92, 0, 1);
      const rawInk = (0.2 + 0.8 * Math.pow(n, 0.85)) * (0.45 + 0.55 * cell.fade);
      const ink = isRedRose ? Math.max(rawInk, 0.56) : rawInk;
      cell.ink = ink;
      cell.ch = cell.wisp || RAMP[clamp(Math.round(ink * (RAMP.length - 1)), 0, RAMP.length - 1)];

      const grey = (R + G + B) / 3;
      const sat = isRedRose ? 1.52 : 1.25;
      let r = grey + (R - grey) * sat;
      let g = grey + (G - grey) * sat;
      let b = grey + (B - grey) * sat;
      const m = Math.max(r, g, b, 1);
      const tone = Math.pow(ink, 1.05);
      const roseLift = isRedRose && theme === "dark" ? 48 : 0;
      const value = theme === "dark" ? 68 + roseLift + tone * 187 : 125 - tone * 115;
      r = clamp((r / m) * value, 0, 255) | 0;
      g = clamp((g / m) * value, 0, 255) | 0;
      b = clamp((b / m) * value, 0, 255) | 0;
      cell.color = `rgb(${r},${g},${b})`;
    }
  }

  function applyTheme() {
    document.body.dataset.theme = theme;
    themeActor(anchal);
    themeActor(boy);

    grain = document.createElement("canvas");
    grain.width = grain.height = 160;
    const g = grain.getContext("2d");
    const img = g.createImageData(160, 160);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.random() * 255;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    grain = ctx.createPattern(grain, "repeat");
  }

  function buildEyes(actor) {
    const { cols, rows, grid, settings: actorSettings } = actor;
    actor.eyes = (actorSettings.eyes || []).map((e) => {
      const cx = e.x * cols, cy = e.y * rows, rx = (e.w * cols) / 2, ry = Math.max((e.h * rows) / 2, 1.4);
      const list = [];
      for (let r = Math.floor(cy - ry); r <= Math.ceil(cy + ry); r++) {
        for (let c = Math.floor(cx - rx); c <= Math.ceil(cx + rx); c++) {
          const cell = grid[r] && grid[r][c];
          if (!cell) continue;
          const u = (c - cx) / rx, v = (r - cy) / ry;
          if (u * u + v * v <= 1) { cell.eye = { u, v }; list.push(cell); }
        }
      }
      const lid = grid[Math.round(cy - ry - 1.5)]?.[Math.round(cx)] || list[0];
      for (const cell of list) cell.eye.lid = lid;
      return { cells: list, cx, cy, rx, ry };
    });
  }

  function build() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = window.innerWidth, H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    stage = { x: 0, y: 0, w: W, h: H };
    if (!anchalImg) return;

    const isDesktop = W >= H;
    const baseCharSize = isDesktop
      ? clamp(Math.round((H / 145) * 10) / 10, 4.8, 6.6)
      : clamp(Math.round((W / 80) * 10) / 10, 4.1, 5.2);

    // Layout Anchal centered as the primary hero centerpiece
    const aAspect = anchalImg.width / anchalImg.height;
    const aFace = anchalSettings.face || { x: 0.535, y: 0.381 };
    const aH = isDesktop
      ? H * 0.96
      : Math.min(H * 0.77, (W * 1.20) / aAspect);
    const aW = aH * aAspect;
    const aCenterX = isDesktop ? W * 0.50 : W * 0.555;
    const aOffX = aCenterX - aFace.x * aW;
    const aOffY = isDesktop
      ? H * 0.045
      : Math.max(H * 0.14, (H - aH) * 0.64);

    anchal = compileActor({
      key: "anchal",
      img: anchalImg,
      actorSettings: anchalSettings,
      portraitH: aH,
      charSize: baseCharSize,
      offsetX: aOffX,
      offsetY: aOffY,
      startDelay: 0.15,
      revealSpan: ANCHAL_REVEAL - 1.05,
      lumFloor: 0,
      isBoy: false,
    });

    // Layout Boy as an even smaller miniature animated character further back on the left with clean gap
    if (boyImg) {
      const bAspect = boyImg.width / boyImg.height;
      const bH = isDesktop ? H * 0.255 : Math.round(H * 0.205);
      const bW = bH * bAspect;
      const bCharSize = isDesktop
        ? clamp(Math.round((bH / 64) * 10) / 10, 2.9, 3.8)
        : clamp(Math.round((bH / 58) * 10) / 10, 2.7, 3.4);
      const bSettledX = isDesktop
        ? Math.max(36, aOffX - bW * 1.48)
        : Math.round(W * 0.015);
      const bOffY = isDesktop
        ? H * 0.65
        : Math.round(H * 0.66);

      boy = compileActor({
        key: "boy",
        img: boyImg,
        actorSettings: boySettings,
        portraitH: bH,
        charSize: bCharSize,
        offsetX: bSettledX,
        offsetY: bOffY,
        startDelay: WALK_START + 0.05,
        revealSpan: 0.85,
        lumFloor: 0.15,
        isBoy: true,
      });
    } else {
      boy = null;
    }

    // Build shared ambient ASCII backdrop skipping Anchal's static body cells
    bg.h = Math.max(9.5, anchal.cellH * 2);
    bg.w = bg.h * CHAR_ASPECT;
    bg.cols = Math.ceil(stage.w / bg.w);
    bg.rows = Math.ceil(stage.h / bg.h);
    bg.skip = new Uint8Array(bg.cols * bg.rows);
    for (let r = 0; r < bg.rows; r++) {
      for (let c = 0; c < bg.cols; c++) {
        const pxX = stage.x + (c + 0.5) * bg.w;
        const pxY = stage.y + (r + 0.5) * bg.h;
        const ac = Math.floor((pxX - anchal.offsetX) / anchal.cellW);
        const ar = Math.floor((pxY - anchal.offsetY) / anchal.cellH);
        if (anchal.grid[ar] && anchal.grid[ar][ac]) bg.skip[r * bg.cols + c] = 1;
      }
    }

    mouseRadius = Math.max(100, stage.h * 0.18);
    applyTheme();
    renderFrame(performance.now());
  }

  function blinkAmount(t, shift = 0) {
    const period = 4.2;
    const ts = t + shift;
    const n = Math.floor(ts / period);
    const local = ts - n * period - hash(n, 3) * 1.5;
    const one = (x) => (x > 0 && x < 0.22 ? Math.sin((x / 0.22) * Math.PI) : 0);
    return Math.max(one(local), hash(n, 9) > 0.7 ? one(local - 0.3) : 0);
  }

  function renderActor(actor, t, motion, dark, worldState) {
    if (!actor) return;
    const {
      cols, rows, cellW, cellH, offsetY, cells, grid, eyes, wind, face, isBoy
    } = actor;
    const {
      mx, my, R, pres, rippleWorld, zoom,
      walkProgress, walkEase, stridePhase, strideEnv, offer, breathe
    } = worldState;

    const chestX = (isBoy ? actor.offsetX : actor.offsetX) + cols * cellW * (isBoy ? 0.48 : 0.5);
    const startShiftX = isBoy ? -(actor.offsetX + actor.widthPx * 0.92) : 0;
    const actorOffX = actor.offsetX + (isBoy ? startShiftX * (1 - walkEase) : 0);
    const walkBobY = isBoy ? -Math.abs(Math.sin(stridePhase)) * cellH * 1.55 * strideEnv * motion : 0;
    const nod = isBoy ? Math.sin(smooth(4.7, 5.7, t) * Math.PI) * 0.9 + offer * 0.55 : 0;

    // Gaze logic: centered Anchal warmly greets viewer first, then looks down-left at approaching miniature boy
    const eyeMidX = actorOffX + (eyes.length ? eyes.reduce((s, e) => s + e.cx, 0) / eyes.length : face.x * cols) * cellW;
    const eyeMidY = offsetY + (eyes.length ? eyes[0].cy : face.y * rows) * cellH;
    let idleX, idleY;
    if (isBoy) {
      idleX = 0.65 + Math.sin(t * 0.45) * 0.14;
      idleY = -0.35 + Math.sin(t * 0.35) * 0.12;
    } else {
      const glance = smooth(2.2, 4.4, t);
      idleX = -0.70 * glance + Math.sin(t * 0.5) * 0.18;
      idleY = 0.42 * glance + Math.sin(t * 0.32) * 0.14;
    }
    const targetX = idleX + (clamp((mx - eyeMidX) / 280, -1, 1) - idleX) * pres;
    const targetY = idleY + (clamp((my - eyeMidY) / 280, -1, 1) - idleY) * pres;
    actor.gaze.x += (targetX - actor.gaze.x) * 0.08;
    actor.gaze.y += (targetY - actor.gaze.y) * 0.08;
    const blink = blinkAmount(t, isBoy ? 1.6 : 0);

    ctx.font = `900 ${cellH * (isBoy ? 1.26 : 1.18)}px ${FONT}`;
    ctx.textBaseline = "top";
    let lastStyle = "";
    const glowing = [];

    for (const cell of cells) {
      const p = (t - cell.delay) / 0.65;
      if (p <= 0) continue;

      let ch = cell.ch;
      let color = cell.color;
      let alpha = cell.fade;
      if (p < 1) {
        alpha *= p;
        ch = SCRAMBLE[Math.floor(t * 30 + cell.seed * 100) % SCRAMBLE.length];
      }

      let x = actorOffX + cell.c * cellW;
      let y = offsetY + walkBobY + cell.r * cellH;
      let glow = 0;

      if (isBoy) {
        // Upper body subtle walk forward lean + warm nod toward Anchal
        const upperW = smooth(0.56, 0.04, cell.ny);
        x += (upperW * (strideEnv * 1.8 + nod * 1.4)) * cellW * motion;
        y += smooth(0.24, 0.04, cell.ny) * nod * 0.7 * cellH * motion;

        // Articulated leg/sneaker walking stride kinematics
        if (cell.hipW > 0.01 && strideEnv > 0.004) {
          const swing = Math.sin(stridePhase) * cell.legSign;
          const lift = Math.max(0, Math.cos(stridePhase + (cell.legSign < 0 ? Math.PI : 0)));
          x += swing * cell.hipW * cellW * 4.7 * strideEnv * motion;
          y -= lift * cell.hipW * cellH * 2.1 * strideEnv * motion;
        }

        // Rose bouquet carry bob while walking -> gentle outstretched presentation offer
        if (cell.bouquetW > 0.01) {
          const walkCarry = -Math.cos(stridePhase * 2) * 0.45 * cellH * strideEnv * motion;
          const offerLiftY = (-1.35 * offer - Math.sin(t * 2.1) * 0.28 * offer) * cellH * motion;
          x += cell.bouquetW * (2.35 * offer + Math.sin(t * 1.6) * 0.25 * offer) * cellW * motion;
          y += cell.bouquetW * (walkCarry + offerLiftY);
          if (cell.isRedRose && offer > 0.2) {
            glow = Math.max(glow, offer * (0.28 + 0.14 * Math.sin(t * 3.0 + cell.seed * 6.2)));
          }
        }

        const torsoBreathe = smooth(0.22, 0.56, cell.ny) * smooth(0.75, 0.45, cell.ny);
        y -= breathe * 1.8 * torsoBreathe;
      } else {
        // Anchal natural chest breathe + subtle joyful turn
        const lower = smooth(0.42, 1, cell.body);
        y -= breathe * 2.8 * lower;
        x += (x - chestX) * 0.006 * breathe * lower + Math.sin(t * 0.55) * 1.3 * lower * motion;
      }

      if (cell.hair) {
        const w = cell.hair * motion * cell.sAmp;
        const sp = cell.sSpeed, ph = cell.sPhase;
        const gust = Math.pow(0.5 + 0.5 * Math.sin(t * sp + ph - cell.r * 0.09), 2);
        const flutter = Math.sin(t * sp * 3.1 + cell.r * 0.35 + ph * 2) * 0.25;
        x += (wind.x * gust * 2.2 + flutter) * w * cellW;
        y += (wind.y * gust * 2.2) * w * cellH * 0.6;
      }

      if (cell.eye && p >= 1) {
        const src = grid[cell.r - Math.round(actor.gaze.y)]?.[cell.c - Math.round(actor.gaze.x * 2)];
        if (src && src.eye && Math.abs(cell.eye.u) < 0.85) { ch = src.ch; color = src.color; }
        const lidLine = -1 + 2.2 * blink;
        if (cell.eye.v < lidLine - 0.35) { ch = cell.eye.lid.ch; color = cell.eye.lid.color; }
        else if (cell.eye.v < lidLine + 0.35 && blink > 0.05) { ch = "-"; color = dark ? "#2a2a2a" : "#111"; }
      }

      if (pres > 0.01) {
        const dx = x - mx, dy = y - my, d2 = dx * dx + dy * dy;
        if (d2 < R * R) {
          const d = Math.sqrt(d2) || 1;
          const f = Math.pow(1 - d2 / (R * R), 2) * pres;
          const wave = Math.sin(d * 0.09 - t * 6);
          const push = wave * f * 4.5 * motion;
          x += (dx / d) * push;
          y += (dy / d) * push;
          glow = Math.max(glow, wave * f * 0.6);
        }
      }

      for (const rp of rippleWorld) {
        const radius = rp.age * 420;
        const rdx = x - rp.x, rdy = y - rp.y, rd = Math.hypot(rdx, rdy);
        const band = 1 - Math.abs(rd - radius) / 50;
        if (band > 0) {
          const k = band * band * (1 - rp.age / 2.5);
          x += (rdx / (rd || 1)) * k * 10;
          y += (rdy / (rd || 1)) * k * 10;
          glow = Math.max(glow, k);
        }
      }

      if (p >= 1 && hash(cell.c, cell.r, Math.floor(t * 4)) > 0.996) glow = Math.max(glow, 0.6);

      if (!isBoy && worldState.boyBox) {
        const bb = worldState.boyBox;
        const bd = Math.hypot((x - bb.cx) / (bb.rx * 1.12), (y - bb.cy) / (bb.ry * 1.06));
        if (bd < 1.25) alpha *= smooth(0.62, 1.25, bd);
        if (alpha < 0.03) continue;
      }

      if (ch === " ") continue;
      if (color + alpha !== lastStyle) {
        ctx.fillStyle = color;
        ctx.globalAlpha = alpha;
        lastStyle = color + alpha;
      }
      ctx.fillText(ch, x, y);
      if (glow > 0.03) glowing.push(ch, x, y, glow * cell.fade, cell.isRedRose ? 1 : 0);
    }

    for (let i = 0; i < glowing.length; i += 5) {
      ctx.fillStyle = glowing[i + 4] ? (dark ? "#ff3b5c" : "#b91c1c") : (dark ? "#ffffff" : "#000000");
      ctx.globalAlpha = Math.min(1, glowing[i + 3] * 0.82);
      ctx.fillText(glowing[i], glowing[i + 1], glowing[i + 2]);
    }
    ctx.globalAlpha = 1;

    if (debug) {
      ctx.globalAlpha = 0.35;
      ctx.drawImage(actor.img, actorOffX, offsetY, cols * cellW, rows * cellH);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = isBoy ? "#ff4d6d" : "lime";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(actorOffX + face.x * cols * cellW, offsetY + face.y * rows * cellH, face.w * cols * cellW, face.h * rows * cellH, 0, 0, 6.29);
      for (const e of eyes) {
        ctx.moveTo(actorOffX + (e.cx + e.rx) * cellW, offsetY + e.cy * cellH);
        ctx.ellipse(actorOffX + e.cx * cellW, offsetY + e.cy * cellH, e.rx * cellW, e.ry * cellH, 0, 0, 6.29);
      }
      ctx.stroke();
    }
  }

  function drawWishParticles(t, walkEase, offer, motion, dark) {
    if (!boy || !anchal) return;
    const emitGate = smooth(2.6, 4.9, t);
    if (emitGate <= 0.01) return;

    const startShiftX = -(boy.offsetX + boy.widthPx * 0.92);
    const curBoyX = boy.offsetX + startShiftX * (1 - walkEase);
    const originX = curBoyX + boy.widthPx * 0.86 + offer * boy.cellW * 2.2;
    const originY = boy.offsetY + boy.heightPx * 0.28;
    const targetX = anchal.offsetX + anchal.widthPx * 0.44;
    const targetY = anchal.offsetY + anchal.heightPx * 0.40;

    const fontPx = clamp(Math.round(anchal.cellH * 1.95), 9, 13);
    ctx.font = `900 ${fontPx}px ${FONT}`;
    ctx.textBaseline = "middle";

    for (const sp of wishSparks) {
      const life = (t * sp.speed + sp.phase) % 1;
      const alpha = Math.sin(life * Math.PI) * emitGate * (sp.isHeart ? 0.95 : 0.72);
      if (alpha <= 0.03) continue;

      const x = originX + (targetX - originX) * smooth(0, 1, life) * 0.92 +
        Math.sin(t * 1.9 + sp.seed * 6.28) * 12 * sp.ampX * motion;
      const y = originY + (targetY - originY) * life * 0.82 -
        Math.sin(life * Math.PI) * 26;

      ctx.globalAlpha = alpha;
      ctx.fillStyle = sp.isHeart
        ? (dark ? "#ff3b5c" : "#c81e3a")
        : (sp.seed > 0.55 ? (dark ? "#ff9eab" : "#be123c") : (dark ? "#fff1dc" : "#44403c"));
      ctx.fillText(sp.ch, x, y);
    }
    ctx.globalAlpha = 1;
  }

  function drawWishBanner(t, W, H, motion, dark) {
    const isDesktop = W >= H;
    const reveal = smooth(0.05, 1.45, t);
    if (reveal <= 0.01) return;

    const title = "HAPPY BIRTHDAY";
    const fontSize = isDesktop
      ? clamp(Math.round(W * 0.023), 22, 32)
      : clamp(Math.round(W * 0.057), 20, 25);
    const cx = isDesktop ? W * 0.545 : W * 0.5;
    const cy = isDesktop ? Math.max(38, H * 0.050) : 78;

    let rendered = "";
    const charsShown = Math.floor(reveal * title.length * 1.12);
    for (let i = 0; i < title.length; i++) {
      if (title[i] === " ") {
        rendered += " ";
      } else if (i < charsShown) {
        rendered += title[i];
      } else if (i === charsShown && reveal < 0.98) {
        rendered += SCRAMBLE[Math.floor(t * 28 + i * 7) % SCRAMBLE.length];
      } else {
        rendered += " ";
      }
    }

    ctx.save();
    ctx.font = `900 ${fontSize}px ${FONT}`;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";

    const fullText = title + "   ";
    const fullW = ctx.measureText(fullText).width + fontSize * 0.95;
    const tx = cx - fullW * 0.5;

    ctx.globalAlpha = Math.min(1, reveal * 1.15);
    if (dark) {
      ctx.shadowColor = "rgba(255, 255, 255, 0.72)";
      ctx.shadowBlur = 12;
    }
    ctx.fillStyle = dark ? "#ffffff" : "#18181b";
    ctx.fillText(rendered, tx, cy);
    if (dark) {
      ctx.shadowBlur = 0;
      ctx.fillText(rendered, tx, cy);
    }

    // Beating crimson ruby heart beside title (drawn with clean vector curves + soft bloom)
    const heartFade = smooth(0.55, 1.35, t);
    if (heartFade > 0.01) {
      const beatCycle = (t * 1.15) % 1;
      const pulse = 1 + (Math.exp(-Math.pow((beatCycle - 0.14) * 14, 2)) * 0.16 +
        Math.exp(-Math.pow((beatCycle - 0.34) * 14, 2)) * 0.10) * motion;
      const hx = tx + ctx.measureText(title).width + fontSize * 0.82;
      const hy = cy;
      const hs = (fontSize * 0.48) * pulse;

      ctx.translate(hx, hy);
      ctx.globalAlpha = heartFade;
      ctx.shadowColor = dark ? "rgba(255, 42, 74, 0.85)" : "rgba(185, 28, 28, 0.35)";
      ctx.shadowBlur = dark ? 14 : 6;
      ctx.fillStyle = dark ? "#ff2442" : "#dc2626";
      ctx.beginPath();
      ctx.moveTo(0, hs * 0.85);
      ctx.bezierCurveTo(-hs * 1.35, hs * 0.05, -hs * 1.25, -hs * 1.05, 0, -hs * 0.35);
      ctx.bezierCurveTo(hs * 1.25, -hs * 1.05, hs * 1.35, hs * 0.05, 0, hs * 0.85);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawCrystalHearts(t, W, H, motion, dark) {
    if (t > HEART_SHOWER_END) return;
    const masterEnv = smooth(0.04, 0.55, t) * (1 - smooth(9.4, HEART_SHOWER_END, t));
    if (masterEnv <= 0.01) return;

    const sprites = getCrystalSprites(dark);
    const count = W < 640 ? 84 : CRYSTAL_COUNT;
    const sizeScale = clamp(W / 1280, 0.82, 1.05);
    const startY = -16;
    const travelH = H + 34;

    ctx.save();
    for (let i = 0; i < count; i++) {
      const h = crystalHearts[i];
      const elapsed = t - h.delay;
      if (elapsed <= 0 || elapsed >= h.dur) continue;

      const p = elapsed / h.dur;
      const y = startY + p * travelH;
      const x = h.uX * W + Math.sin(t * h.swayFreq + h.phase) * h.swayAmp * motion + h.driftX * elapsed * motion;
      if (x < -20 || x > W + 20) continue;

      const rot = Math.sin(t * h.rotFreq + h.phase) * h.rotAmp * motion;
      const shimmer = 0.68 + 0.32 * Math.abs(Math.cos(t * h.shimmerFreq + h.phase));
      const edgeFade = smooth(0, 0.08, p) * (1 - smooth(0.86, 1, p));
      const alpha = masterEnv * edgeFade * (0.72 + 0.28 * shimmer);
      if (alpha <= 0.02) continue;

      const drawBox = h.coreR * 4.35 * sizeScale;
      const sp = sprites[h.kind];

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.scale(shimmer, 1);
      ctx.drawImage(sp, -drawBox * 0.5, -drawBox * 0.5, drawBox, drawBox);

      // Brief crisp crystal glint cross when facet catches light
      const glint = Math.cos(t * h.shimmerFreq * 1.3 + h.phase * 2.1);
      if (glint > 0.92 && h.sparkleBias > 0.35) {
        const gAlpha = ((glint - 0.92) / 0.08) * alpha * 0.9;
        const gSize = h.coreR * 1.05 * sizeScale;
        ctx.scale(1 / shimmer, 1);
        ctx.globalAlpha = gAlpha;
        ctx.strokeStyle = dark ? "#ffffff" : (h.kind < 2 ? "#ffe4e6" : "#ffffff");
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(-gSize, 0);
        ctx.lineTo(gSize, 0);
        ctx.moveTo(0, -gSize);
        ctx.lineTo(0, gSize);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function renderFrame(now) {
    const W = window.innerWidth, H = window.innerHeight;
    const t = Math.max(0, (now - startTime) / 1000);
    const motion = reduceMotion ? 0.2 : 1;
    const dark = theme === "dark";
    const S = stage;

    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.beginPath();
    ctx.rect(S.x, S.y, S.w, S.h);
    ctx.clip();
    ctx.fillStyle = dark ? "#050506" : "#f2f2f2";
    ctx.fillRect(S.x, S.y, S.w, S.h);
    if (!anchal) { ctx.restore(); return; }

    mouse.sx += (mouse.x - mouse.sx) * 0.14;
    mouse.sy += (mouse.y - mouse.sy) * 0.14;
    mouse.presence += ((mouse.active ? 1 : 0) - mouse.presence) * 0.06;

    drawBackdrop(t, motion, dark);

    // Gentle whole-stage camera push & drift (keeps walking boy + Anchal completely framed)
    const intro = easeOut(t / (ANCHAL_REVEAL + 1.6));
    const camCenterX = S.x + S.w * 0.5;
    const camCenterY = S.y + S.h * 0.48;
    const zoom = (1 + (1 - intro) * 0.11 * motion) *
      (1 + motion * 0.025 * smooth(WALK_START + WALK_DURATION, WALK_START + WALK_DURATION + 4, t) * (0.5 - 0.5 * Math.cos(t * 0.14)));
    const driftX = Math.sin(t * 0.21) * 4 * motion;
    const driftY = Math.cos(t * 0.17) * 3 * motion;
    const breathe = Math.sin(t * 1.25) * motion;

    ctx.save();
    ctx.translate(camCenterX + driftX, camCenterY + driftY);
    ctx.scale(zoom, zoom);
    ctx.translate(-camCenterX, -camCenterY);

    const toWorld = (sx, sy) => [(sx - camCenterX - driftX) / zoom + camCenterX, (sy - camCenterY - driftY) / zoom + camCenterY];
    const [mx, my] = toWorld(mouse.sx, mouse.sy);
    const R = mouseRadius / zoom, pres = mouse.presence;

    if (pres > 0.01) {
      const spot = ctx.createRadialGradient(mx, my, 0, mx, my, R * 1.3);
      spot.addColorStop(0, dark ? `rgba(255,255,255,${0.12 * pres})` : `rgba(255,255,255,${0.5 * pres})`);
      spot.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = spot;
      ctx.fillRect(mx - R * 1.3, my - R * 1.3, R * 2.6, R * 2.6);
    }

    for (let i = ripples.length - 1; i >= 0; i--) if (t - ripples[i].t > 2.5) ripples.splice(i, 1);
    const rippleWorld = ripples.map((rp) => { const [x, y] = toWorld(rp.x, rp.y); return { x, y, age: t - rp.t }; });

    const walkProgress = clamp((t - WALK_START) / WALK_DURATION, 0, 1);
    const walkEase = 0.42 * walkProgress + 0.58 * smooth(0, 1, walkProgress);
    const strideEnv = walkProgress >= 1 ? 0 : Math.sin(walkProgress * Math.PI);
    const stridePhase = walkProgress * Math.PI * 9.5;
    const offer = smooth(OFFER_START, OFFER_START + OFFER_DURATION, t);

    let boyBox = null;
    if (boy && t > WALK_START + 0.05) {
      const startShiftX = -(boy.offsetX + boy.widthPx * 0.92);
      const curBoyX = boy.offsetX + startShiftX * (1 - walkEase);
      boyBox = {
        cx: curBoyX + boy.widthPx * 0.52,
        cy: boy.offsetY + boy.heightPx * 0.52,
        rx: boy.widthPx * 0.48,
        ry: boy.heightPx * 0.52,
      };
    }

    const worldState = {
      mx, my, R, pres, rippleWorld, zoom,
      walkProgress, walkEase, stridePhase, strideEnv, offer, breathe, boyBox,
    };

    // Draw Anchal first, then arriving boy & rose bouquet so outstretched petals never tuck harshly behind her shadow
    renderActor(anchal, t, motion, dark, worldState);
    if (boy) renderActor(boy, t, motion, dark, worldState);
    drawWishParticles(t, walkEase, offer, motion, dark);
    drawWishBanner(t, W, H, motion, dark);

    ctx.restore();

    if (dark) drawBloom(W, H);
    drawLens(t, dark);
    drawCrystalHearts(t, W, H, motion, dark);
    ctx.restore();
  }

  function frame(now) {
    if (!sectionActive) { rafId = 0; return; }
    renderFrame(now);
    rafId = requestAnimationFrame(frame);
  }

  function ensureRunning() {
    if (sectionActive && !rafId) {
      rafId = requestAnimationFrame(frame);
    }
  }

  function drawBackdrop(t, motion, dark) {
    const S = stage;
    ctx.font = `${bg.h * 0.95}px ${FONT}`;
    ctx.textBaseline = "top";
    ctx.fillStyle = dark ? "rgb(200,200,200)" : "rgb(90,90,90)";
    const tm = t * motion;
    const fade = smooth(0, 1.5, t);
    for (let r = 0; r < bg.rows; r++) {
      for (let c = 0; c < bg.cols; c++) {
        if (bg.skip[r * bg.cols + c]) continue;
        const n = Math.sin(c * 0.09 + tm * 0.35) + Math.sin(r * 0.15 - tm * 0.25 + c * 0.03) +
          Math.sin((c + r) * 0.05 + tm * 0.2);
        const v = (n + 3) / 6;
        const u = c / bg.cols, w = r / bg.rows;
        const beam = Math.exp(-Math.pow((u - 0.15 - w * 0.55) * 4.2, 2)) * (1 - w * 0.5);
        const level = v * (0.35 + beam * 0.9);
        if (level < 0.26) continue;
        ctx.globalAlpha = fade * clamp((level - 0.26) * (dark ? 0.9 : 0.6), 0, 0.45);
        ctx.fillText(BG_RAMP[clamp(Math.floor(level * BG_RAMP.length), 1, BG_RAMP.length - 1)], S.x + c * bg.w, S.y + r * bg.h);
      }
    }
    ctx.globalAlpha = 1;

    ctx.fillStyle = dark ? "rgba(255,255,255,0.35)" : "rgba(0,0,0,0.2)";
    for (const d of dust) {
      const x = S.x + ((d.x + t * 0.004 * d.s) % 1) * S.w;
      const y = S.y + ((d.y - t * 0.006 * d.s + 1) % 1) * S.h + Math.sin(t * 0.5 + d.p) * 8;
      ctx.fillRect(x, y, d.s * 1.8, d.s * 1.8);
    }
  }

  const bloom = document.createElement("canvas");
  const bctx = bloom.getContext("2d");
  function drawBloom(W, H) {
    const bw = Math.ceil(W / 3), bh = Math.ceil(H / 3);
    if (bloom.width !== bw || bloom.height !== bh) { bloom.width = bw; bloom.height = bh; }
    bctx.drawImage(canvas, 0, 0, bloom.width, bloom.height);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = (window.devicePixelRatio || 1) > 1 ? 0.72 : 0.45;
    ctx.filter = "blur(4px)";
    ctx.drawImage(bloom, 0, 0, W, H);
    ctx.restore();
  }

  function drawLens(t, dark) {
    const S = stage, cx = S.x + S.w / 2, cy = S.y + S.h / 2;
    const r0 = Math.min(S.w, S.h) * 0.45;
    const r1 = Math.max(r0 + 40, Math.hypot(S.w / 2, S.h / 2) * 1.08);
    const vig = ctx.createRadialGradient(cx, cy, r0, cx, cy, r1);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, dark ? "rgba(0,0,0,0.58)" : "rgba(0,0,0,0.20)");
    ctx.fillStyle = vig;
    ctx.fillRect(S.x, S.y, S.w, S.h);

    if (grain) {
      ctx.save();
      ctx.globalAlpha = dark ? 0.05 : 0.06;
      ctx.globalCompositeOperation = "overlay";
      ctx.translate(Math.random() * 160, Math.random() * 160);
      ctx.fillStyle = grain;
      ctx.fillRect(S.x - 160, S.y - 160, S.w + 160, S.h + 160);
      ctx.restore();
    }

    const fadeIn = 1 - smooth(0, 0.85, t);
    if (fadeIn > 0) {
      ctx.fillStyle = `rgba(5,5,6,${fadeIn})`;
      ctx.fillRect(S.x, S.y, S.w, S.h);
    }
  }

  function loadImages(aSrc, bSrc) {
    const loadOne = (src) => new Promise((res) => {
      if (!src) return res(null);
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = () => res(null);
      im.src = src;
    });
    Promise.all([loadOne(aSrc), loadOne(bSrc)]).then(([a, b]) => {
      anchalImg = a;
      boyImg = b;
      if (isEmbedded && window.frameElement) {
        try {
          const br = window.frameElement.getBoundingClientRect();
          if (br.top < window.innerHeight && br.bottom > 0) sectionActive = true;
        } catch {}
      }
      startTime = performance.now();
      build();
      ensureRunning();
    });
  }

  const setMouse = (x, y) => {
    if (!mouse.active && mouse.presence < 0.05) { mouse.sx = x; mouse.sy = y; }
    mouse.x = x; mouse.y = y; mouse.active = true;
  };
  window.addEventListener("pointermove", (e) => setMouse(e.clientX, e.clientY));
  document.addEventListener("pointerleave", () => { mouse.active = false; });
  window.addEventListener("blur", () => { mouse.active = false; });
  window.addEventListener("pointerdown", (e) => {
    if (e.target.closest && e.target.closest(".ascii-btn")) return;
    setMouse(e.clientX, e.clientY);
    ripples.push({ x: e.clientX, y: e.clientY, t: (performance.now() - startTime) / 1000 });
  });

  // Forward wheel & vertical swipes to parent snap-scroll section handler
  let touchStartY = null, touchStartX = null;
  window.addEventListener("wheel", (e) => {
    if (isEmbedded && Math.abs(e.deltaY) > 25) {
      window.parent.postMessage({ type: "ASCII_PORTRAIT_NAV", dir: e.deltaY > 0 ? "down" : "up" }, "*");
    }
  }, { passive: true });
  window.addEventListener("touchstart", (e) => {
    if (e.touches.length === 1) {
      touchStartY = e.touches[0].clientY;
      touchStartX = e.touches[0].clientX;
    }
  }, { passive: true });
  window.addEventListener("touchend", (e) => {
    if (!isEmbedded || touchStartY === null || touchStartX === null) return;
    const dy = e.changedTouches[0].clientY - touchStartY;
    const dx = e.changedTouches[0].clientX - touchStartX;
    touchStartY = null; touchStartX = null;
    if (Math.abs(dy) > 48 && Math.abs(dy) > 1.3 * Math.abs(dx)) {
      window.parent.postMessage({ type: "ASCII_PORTRAIT_NAV", dir: dy < 0 ? "down" : "up" }, "*");
    }
  }, { passive: true });

  window.addEventListener("message", (evt) => {
    const d = evt && evt.data;
    if (!d || typeof d !== "object") return;
    if (d.type === "ASCII_PORTRAIT_ACTIVE") {
      sectionActive = !!d.active;
      if (sectionActive) {
        if (d.replay || !hasPlayedReveal) {
          startTime = performance.now();
          hasPlayedReveal = true;
        }
        ensureRunning();
      }
    } else if (d.type === "ASCII_PORTRAIT_REPLAY") {
      sectionActive = true;
      startTime = performance.now();
      hasPlayedReveal = true;
      ensureRunning();
    }
  });

  const replayBtn = document.getElementById("replayBtn");
  const themeBtn = document.getElementById("themeBtn");
  if (replayBtn) {
    replayBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      sectionActive = true;
      startTime = performance.now();
      hasPlayedReveal = true;
      ensureRunning();
    });
  }
  if (themeBtn) {
    themeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      theme = theme === "dark" ? "paper" : "dark";
      try { localStorage.setItem("ascii-theme", theme); } catch {}
      applyTheme();
      if (!sectionActive) renderFrame(performance.now());
    });
  }

  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (k === "t") {
      theme = theme === "dark" ? "paper" : "dark";
      try { localStorage.setItem("ascii-theme", theme); } catch {}
      applyTheme();
    }
    if (k === "s" && canvas.width > 0) {
      const a = document.createElement("a");
      a.download = "anchal-birthday-ascii.png";
      a.href = canvas.toDataURL("image/png");
      a.click();
    }
    if (k === "r") { startTime = performance.now(); ensureRunning(); }
    if (k === "d") debug = !debug;
  });

  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(build, 150);
  });

  build();
  if (window.PORTRAIT_SRC) loadImages(window.PORTRAIT_SRC, window.BOY_SRC);
  if (sectionActive) ensureRunning();
})();
