'use strict';
/* Процедурная пиксельная графика в духе DOS-игр 90-х: «Imperialism: Русская Америка» (Аляска, 1799–1930).
   Холодная палитра VGA (~32 цвета), свет сверху-слева, всё рисуется кодом без внешних картинок.
   Любой спрайт можно потом подменить PNG-файлом: положите загруженную Image в ART.IMG[имя] — ART.get отдаст её. */
const ART = (() => {
  const C = new Map();
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; };
  const R = (x, X, Y, w, h, c) => { x.fillStyle = c; x.fillRect(X, Y, w, h); };
  const P = (x, X, Y, c) => { x.fillStyle = c; x.fillRect(X | 0, Y | 0, 1, 1); };
  function rng(seed) { let s = Math.imul(seed | 0, 2654435761) >>> 0 || 7; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function hash(a, b, c = 0) { let n = Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 2246822519) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); n ^= n >>> 16; return (n >>> 0) / 4294967296; }
  function dith(x, X, Y, w, h, c, ph = 0) { x.fillStyle = c; for (let j = 0; j < h; j++) for (let i = (j + ph) & 1; i < w; i += 2) x.fillRect(X + i, Y + j, 1, 1); }
  function dith4(x, X, Y, w, h, c, ph = 0) { x.fillStyle = c; for (let j = 0; j < h; j += 2) for (let i = (((j >> 1) + ph) & 1) * 2; i < w; i += 4) x.fillRect(X + i, Y + j, 1, 1); }
  function ell(x, cx, cy, rx, ry, c) { x.fillStyle = c; for (let j = -ry; j <= ry; j++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - j * j / ((ry + .5) * (ry + .5))))); x.fillRect(cx - w, cy + j, w * 2 + 1, 1); } }
  function line(x, x0, y0, x1, y1, c, w = 1) { x.fillStyle = c; x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0; const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx - dy; const o = (w - 1) >> 1; for (let k = 0; k < 2000; k++) { x.fillRect(x0 - o, y0 - o, w, w); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 > -dy) { e -= dy; x0 += sx; } if (e2 < dx) { e += dx; y0 += sy; } } }
  function sh(hex, f) { const n = parseInt(hex.slice(1), 16); const m = v => Math.max(0, Math.min(255, Math.round(v * f))); return '#' + (16777216 + (m(n >> 16) << 16) + (m(n >> 8 & 255) << 8) + m(n & 255)).toString(16).slice(1); }
  function outline(src, col = '#000') { const [c, x] = cv(src.width, src.height); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) x.drawImage(src, dx, dy); x.globalCompositeOperation = 'source-in'; R(x, 0, 0, c.width, c.height, col); x.globalCompositeOperation = 'source-over'; x.drawImage(src, 0, 0); return c; }
  function memo(k, f) { if (C.has(k)) return C.get(k); const v = f(); C.set(k, v); return v; }

  /* ---------- реестр замены картинок ----------
     ART.IMG[name] = загруженная Image (например, PNG из папки art/) → ART.get(name) вернёт её; иначе — процедурный рисунок. */
  const IMG = {};
  function get(name, fb) { const im = IMG[name]; if (im && im.complete !== false && (im.naturalWidth || im.width)) return im; return memo('@' + name, fb); }

  /* ---------- палитра (~32 цвета VGA, холодная) ---------- */
  const K = {
    sea0: '#0e1a2a', sea1: '#1a3050', sea2: '#284868', sea3: '#4a6a88',          // море: от чёрно-синего до стального
    sh0: '#2c5888', sh1: '#3a6aa8', sh2: '#6a96d0',                               // мелководье, реки, блик
    fo0: '#0e2418', fo1: '#1a3a24', fo2: '#2e5a36', mead: '#6a8a3a',               // ель, тсуга, луг
    st0: '#3a4048', st1: '#5a626e', st2: '#8a929e', st3: '#b4bcc6', snow: '#f2f6fa', snowB: '#c4d6e6', // камень и снег
    wd0: '#3a2618', wd1: '#5e3e24', wd2: '#8a6038', wd3: '#b48a58',                // дерево и кожа
    sk: ['#f0c8a0', '#d8a478', '#b07a50', '#7a5034'], hair: '#2a1e18', grey: '#a8a8a8', // люди
    red: '#a02828', navy: '#1e2e5a', gold: '#d8a830', win: '#f8d860', good: '#40a040', bad: '#d83a2a', // акценты
    moss: '#4a5a3a', mud: '#6a6a4a', tun: '#6e6a4c'
  };
  const SMOKE = ['#e0e4e8', '#c0c6cc', '#9aa0a6'];

  /* ---------- местность 16x16 ---------- */
  const WP = (x, X, Y, c) => P(x, ((X % 16) + 16) % 16, ((Y % 16) + 16) % 16, c);          // пиксель с переносом: текстура без швов
  const WR = (x, X, Y, w, c) => { for (let i = 0; i < w; i++) WP(x, X + i, Y, c); };
  const speck = (x, r, n, cols) => { for (let i = 0; i < n; i++) P(x, r() * 16, r() * 16, cols[(r() * cols.length) | 0]); };
  const SPR = ['#2e5a36', '#24482c', '#112a1a', '#4a7a4a'];      // ель дождевого леса: свет, середина, тень, макушка
  const TSPR = ['#3e6640', '#2e5034', '#18321f', '#5e8452'];     // ель тайги
  /* ель-конус ярусами, как в Civ1: левый бок освещён, правый в тени */
  function spruce(x, cx, by, h, k = .42, cols = SPR) {
    const [lt, md, dk, tip] = cols, top = by - h;
    for (let j = 0; j < h - 1; j++) {
      let hw = Math.round(j * k); if (j > 2 && j % 2 === 1) hw = Math.max(1, hw - 1);
      const y = top + j;
      if (hw) { R(x, cx - hw, y, hw, 1, lt); R(x, cx + 1, y, hw, 1, dk); }
      P(x, cx, y, j < 2 ? tip : md);
      if (hw > 1 && j % 2 === 0) { P(x, cx - hw, y, md); P(x, cx + hw, y, sh(dk, .75)); }
    }
    P(x, cx, by - 1, '#3a2618');
  }
  function peak(x, r, cx, top, h, sn) {
    for (let j = 0; j < h; j++) { const w = Math.round(j * .85), y = top + j; R(x, cx - w, y, w + 1, 1, '#929aa6'); R(x, cx + 1, y, w, 1, '#565e6a'); if (w > 1) { P(x, cx - w, y, '#a8b0ba'); P(x, cx + w, y, '#3e444e'); } }
    for (let j = 3; j < h - 1; j += 2) { const w = Math.round(j * .85); P(x, cx - 1 - (r() * w | 0), top + j, '#747c88'); P(x, cx + 2 + (r() * Math.max(1, w - 2) | 0), top + j, '#464e5a'); }
    for (let j = 0; j < sn; j++) { const w = Math.round(j * .85), y = top + j; R(x, cx - w, y, w + 1, 1, K.snow); R(x, cx + 1, y, w, 1, K.snowB); }
    const w0 = Math.round(sn * .85);
    for (let i = -w0; i <= w0; i++) if (r() < .55) { const d = 1 + (r() * 2 | 0); R(x, cx + i, top + sn, 1, d, i <= 0 ? K.snow : K.snowB); }
  }
  function floe(x, cx, cy, rx, ry) {
    ell(x, cx + 1, cy + 1, rx, ry, '#0c1826'); ell(x, cx, cy, rx, ry, '#a8c2d8'); ell(x, cx - 1, cy - 1, Math.max(0, rx - 1), Math.max(0, ry - 1), '#e2ecf4');
    P(x, cx - rx + 1, cy - ry + (ry > 1 ? 1 : 0), '#ffffff'); P(x, cx - rx + 2, cy - ry + (ry > 1 ? 1 : 0), '#ffffff');
  }
  function mound(x, cx, cy, rx, ry, c) { ell(x, cx + 1, cy + 1, rx, ry, sh(c, .62)); ell(x, cx, cy, rx, ry, c); ell(x, cx - 1, cy - 1, Math.max(1, rx - 2), Math.max(0, ry - 1), sh(c, 1.18)); P(x, cx - 2, cy - ry, sh(c, 1.32)); P(x, cx - 1, cy - ry, sh(c, 1.32)); }
  const FOREST = [
    [[4, 8, 8], [11, 9, 8], [2, 16, 7], [8, 16, 8], [13, 15, 6]],
    [[3, 9, 8], [9, 7, 7], [13, 9, 6], [5, 16, 8], [11, 16, 8]],
    [[6, 8, 8], [12, 8, 7], [3, 15, 7], [9, 16, 8], [13, 16, 6]],
    [[3, 7, 7], [8, 9, 8], [13, 8, 7], [5, 16, 7], [11, 15, 8]]
  ];
  const TP = {
    ocean(x, r, v) {
      R(x, 0, 0, 16, 16, '#1a3050'); dith4(x, 0, 0, 16, 16, '#1e3658', v & 1);
      for (let i = 0; i < 5; i++) { const X = r() * 16 | 0, Y = r() * 16 | 0, w = 2 + (r() * 3 | 0); WR(x, X, Y, w, '#284868'); if (r() < .5) WR(x, X + 1, Y - 1, Math.max(1, w - 2), '#3a5a7c'); }
    },
    shallow(x, r, v) {
      R(x, 0, 0, 16, 16, '#2c5888'); dith4(x, 0, 0, 16, 16, '#3a6aa8', v & 1); dith4(x, 0, 1, 16, 15, '#325f96', (v + 1) & 1);
      for (let i = 0; i < 4; i++) { const X = r() * 16 | 0, Y = r() * 16 | 0; WR(x, X, Y, 3, '#4a7ab8'); }
      for (let i = 0; i < 2; i++) WP(x, r() * 16 | 0, r() * 16 | 0, '#6a96d0');
    },
    ice(x, r, v) {
      R(x, 0, 0, 16, 16, '#162a40'); dith4(x, 0, 0, 16, 16, '#1c3450', v & 1);
      const L = [[[5, 4, 4, 2], [11, 10, 3, 2], [4, 12, 2, 1]], [[10, 4, 4, 2], [4, 9, 3, 2], [11, 13, 2, 1]], [[7, 6, 5, 3], [3, 13, 2, 1], [13, 13, 1, 1]], [[4, 4, 3, 2], [11, 6, 3, 1], [7, 12, 4, 2]]][v];
      for (const [a, b, rx, ry] of L) floe(x, a + (r() * 2 | 0) - 1 + (a < 4 ? 1 : 0), b, rx, ry);
      for (let i = 0; i < 3; i++) { const X = 1 + (r() * 14 | 0), Y = 1 + (r() * 14 | 0); P(x, X, Y, '#c8d8e6'); }
      for (let i = 0; i < 3; i++) WR(x, r() * 16 | 0, r() * 16 | 0, 2, '#24405e');
    },
    tundra(x, r) {
      R(x, 0, 0, 16, 16, '#6e6a4c'); speck(x, r, 56, ['#625e42', '#7a7654', '#5a583e', '#767250']);
      for (let i = 0; i < 2; i++) { const X = r() * 16 | 0, Y = r() * 16 | 0; WR(x, X, Y, 4, '#605c42'); WP(x, X + 4, Y + 1, '#605c42'); }
      for (let i = 0; i < 7; i++) WP(x, r() * 16 | 0, r() * 16 | 0, r() < .5 ? '#a09c70' : '#b4ae84');
      for (let i = 0; i < 3; i++) { const X = 1 + (r() * 13 | 0), Y = 1 + (r() * 13 | 0); P(x, X, Y, '#8a5434'); P(x, X + 1, Y, '#6e4028'); if (r() < .6) P(x, X, Y + 1, '#5a3a24'); }
      if (r() < .7) { const X = 2 + (r() * 11 | 0), Y = 2 + (r() * 11 | 0); P(x, X, Y, '#a8aeb4'); P(x, X + 1, Y, '#7a8086'); P(x, X, Y + 1, '#6a6e72'); P(x, X + 1, Y + 1, '#4e524a'); }
    },
    meadow(x, r) {
      R(x, 0, 0, 16, 16, '#64843a'); speck(x, r, 50, ['#5a7834', '#729242', '#58702e', '#6e8c3e']);
      for (let i = 0; i < 7; i++) { const X = r() * 16 | 0, Y = r() * 16 | 0; WP(x, X, Y, '#86a64c'); WP(x, X, Y + 1, '#4e6a2c'); }
      for (let i = 0, n = r() * 3 | 0; i < n; i++) { const X = 1 + (r() * 14 | 0), Y = 2 + (r() * 12 | 0); P(x, X, Y - 1, '#d87aa8'); P(x, X, Y, '#b8487a'); P(x, X, Y + 1, '#3e5a28'); }
      if (r() < .5) { const X = 1 + (r() * 14 | 0), Y = 1 + (r() * 14 | 0); P(x, X, Y, '#e8d870'); }
    },
    forest(x, r, v) {
      R(x, 0, 0, 16, 16, '#12281a'); dith4(x, 0, 0, 16, 16, '#183222', v & 1); speck(x, r, 12, ['#0c2014', '#1e3a26']);
      for (const [a, b, h] of FOREST[v]) spruce(x, a + (r() < .3 ? (a > 4 && a < 12 ? (r() < .5 ? -1 : 1) : 0) : 0), b, h);
    },
    taiga(x, r, v) {
      R(x, 0, 0, 16, 16, '#52603e'); speck(x, r, 44, ['#485636', '#5e6c46', '#56643f', '#4c5a3a']);
      for (let i = 0; i < 6; i++) { const X = r() * 16 | 0, Y = r() * 16 | 0; WP(x, X, Y, '#a8ac84'); WP(x, X + 1, Y, '#8e9470'); }
      const L = [[[4, 9, 9], [11, 14, 10], [13, 6, 6]], [[10, 8, 9], [4, 15, 9]], [[3, 7, 7], [8, 13, 10], [13, 15, 7]], [[6, 10, 10], [12, 7, 7], [12, 16, 6]]][v];
      for (const [a, b, h] of L) spruce(x, a, b, h, .3, TSPR);
      if (v === 1) { R(x, 13, 6, 1, 6, '#7a7468'); P(x, 12, 8, '#7a7468'); P(x, 14, 7, '#7a7468'); P(x, 13, 12, '#3a2618'); }
    },
    marsh(x, r, v) {
      R(x, 0, 0, 16, 16, '#4c5a3a'); speck(x, r, 40, ['#44523a', '#56643e', '#5c6440', '#465238']);
      const PU = [[[2, 3, 5], [9, 7, 4], [4, 12, 4]], [[8, 2, 5], [2, 8, 4], [10, 12, 5]], [[4, 5, 6], [11, 10, 3], [2, 13, 3]], [[1, 2, 3], [7, 6, 5], [9, 13, 4]]][v];
      for (const [a, b, w] of PU) { R(x, a, b, w, 1, '#284a70'); R(x, a, b + 1, w, 1, '#3a6aa8'); R(x, a + 1, b + 2, w - 2, 1, '#3a6aa8'); P(x, a + w - 2, b + 1, '#6a96d0'); P(x, a - 1, b + 1, '#3e4a30'); }
      for (let i = 0; i < 6; i++) { const X = r() * 15 | 0, Y = 1 + (r() * 14 | 0); P(x, X, Y, '#8a9a50'); P(x, X + 1, Y, '#6e7e42'); P(x, X, Y + 1, '#5a6a38'); P(x, X + 1, Y + 1, '#36422a'); P(x, X, Y - 1, '#a4ac60'); }
      for (let i = 0; i < 4; i++) { const X = r() * 16 | 0, Y = 1 + (r() * 14 | 0); P(x, X, Y, '#f0f0e4'); P(x, X, Y + 1, '#6a7a44'); }
    },
    hills(x, r, v) {
      R(x, 0, 0, 16, 16, '#5c6a3c'); speck(x, r, 40, ['#52603a', '#667444', '#58663a']);
      const L = [[[5, 10, 5, 3], [11, 5, 4, 3]], [[10, 10, 5, 3], [4, 5, 4, 2]], [[4, 11, 4, 3], [11, 8, 4, 3], [5, 4, 3, 2]], [[8, 7, 6, 3], [12, 13, 3, 2]]][v];
      for (const [a, b, rx, ry] of L) mound(x, a, b, rx, ry, '#72824a');
      if (r() < .6) { const X = 1 + (r() * 13 | 0), Y = 12 + (r() * 3 | 0); P(x, X, Y, '#9aa2a8'); P(x, X + 1, Y, '#6a7076'); }
      for (let i = 0; i < 6; i++) P(x, r() * 16, r() * 16, '#8a9a5a');
    },
    mountains(x, r, v) {
      R(x, 0, 0, 16, 16, '#4c5248'); speck(x, r, 30, ['#444a42', '#565c50', '#3e443c']);
      const L = [[[11, 4, 11, 3], [5, 2, 13, 4]], [[5, 4, 11, 3], [11, 1, 14, 5]], [[12, 6, 9, 3], [6, 1, 14, 5]], [[4, 5, 10, 3], [10, 2, 13, 4]]][v];
      for (const [a, b, h, s] of L) peak(x, r, a, b, h, s);
      R(x, 0, 15, 16, 1, '#3e443c');
    },
    glacier(x, r, v) {
      R(x, 0, 0, 16, 16, '#c4d6e6'); dith4(x, 0, 0, 16, 16, '#d6e4ef', v & 1);
      for (let k = 0; k < 3; k++) { const Y = 2 + k * 5 + (r() * 2 | 0), ph = r() * 6; for (let i = 0; i < 16; i++) WP(x, i, Y + Math.round(Math.sin(i / 2.6 + ph) * .8), '#eaf2f8'); }
      for (let k = 0; k < 4; k++) { const X = 1 + (r() * 11 | 0), Y = 1 + (r() * 13 | 0), w = 2 + (r() * 3 | 0), d = r() < .5 ? 1 : 0; for (let i = 0; i < w; i++) { const yy = Y + (d && i > w / 2 ? 1 : 0); P(x, X + i, yy - 1, '#f6fafd'); P(x, X + i, yy, '#4e6e90'); P(x, X + i, yy + 1, '#8eaac6'); } }
      for (let i = 0; i < 5; i++) WP(x, r() * 16 | 0, r() * 16 | 0, '#a8bed2');
    },
    volcano(x, r, v) {
      R(x, 0, 0, 16, 16, '#4a4846'); speck(x, r, 34, ['#403e3c', '#545250', '#3a3836']);
      const cx = 7 + (v & 1), top = 5;
      for (let j = 0; j < 11; j++) { const w = 2 + Math.round(j * .55), y = top + j; R(x, cx - w, y, w + 1, 1, '#8a8480'); R(x, cx + 1, y, w, 1, '#4e4846'); P(x, cx - w, y, '#a29c96'); }
      for (let j = 0; j < 5; j++) { const w = 2 + Math.round(j * .55), y = top + j; R(x, cx - w, y, w + 1, 1, K.snow); R(x, cx + 1, y, w, 1, K.snowB); }
      for (const i of [-3, -1, 2, 4]) R(x, cx + i, top + 5, 1, 1 + (r() * 3 | 0), i < 1 ? '#dfe6ee' : '#aabccc');
      for (const i of [-2, 1, 3]) R(x, cx + i, top + 2, 1, 3, i < 1 ? '#b8c0c8' : '#8a96a4');
      R(x, cx - 1, top, 3, 1, '#2a2624'); P(x, cx, top, '#6a2a1a');
      const sx = cx + 1 + (v >> 1);
      for (const [a, b, c] of [[0, -1, 0], [1, -2, 0], [2, -3, 1], [3, -3, 1], [4, -4, 2], [2, -4, 0]]) P(x, sx + a, top + b, SMOKE[c]);
      if (v & 2) { P(x, sx + 5, top - 5, SMOKE[1]); P(x, sx + 4, top - 5, SMOKE[0]); }
    }
  };
  const TERK = ['ocean', 'tundra', 'meadow', 'forest', 'taiga', 'marsh', 'hills', 'mountains', 'glacier', 'volcano'];
  const tiles = {};
  function buildTiles() { let s = 1; for (const k in TP) { const seed = s++; tiles[k] = [0, 1, 2, 3].map(v => get(`tile_${k}_${v}`, () => { const [c, x] = cv(16, 16); TP[k](x, rng(seed * 97 + v * 13 + 5), v); return c; })); } }

  /* ---------- реки поверх суши ----------
     mask: N=1, E=2, S=4, W=8 — соседи-реки; +16 — устье (русло веером к морю). v 0..3 — вариант изгиба.
     sea (необязательно, 0..3 = N/E/S/W) — сторона моря для устья: там русло расходится веером. Если не задано:
     при одном притоке море напротив него; при двух и более (game.js кладёт в маску и сторону моря) — лиман без веера. */
  const RD = [[7.5, -0.5, 0, 1], [15.5, 7.5, -1, 0], [7.5, 15.5, 0, -1], [-0.5, 7.5, 1, 0]];
  function river(mask, v = 0, sea) {
    v &= 3; mask &= 31;
    return get(`river_${mask}_${v}` + (sea !== undefined ? '_' + sea : ''), () => {
      const [c, x] = cv(16, 16);
      const dirs = [0, 1, 2, 3].filter(d => mask & (1 << d)), mouth = !!(mask & 16);
      if (!dirs.length && !mouth) return c;
      let sd = -1;
      if (mouth) {
        if (sea !== undefined) sd = sea & 3;
        else if (dirs.length === 1) sd = (dirs[0] + 2) & 3;          // один приток: море напротив
        else if (!dirs.length) sd = [2, 1, 3, 0][v];
        // приток и море оба в маске (так считает game.js), а сторона моря не задана — рисуем лиман без веера: стык не рвётся
      }
      const OFF = [[0, 0], [-1, 1], [1, -1], [1, 1]];
      const cx = 7.5 + OFF[v][0] * 1.1, cy = 7.5 + OFF[v][1] * 1.1;
      const S = [];   // отсчёты русла: [x, y, радиус, рукав, t]
      // рукав от середины края к центру: вход строго поперёк края (стык с соседом без излома), дальше петля
      const arm = (d, r0, r1, kind) => {
        const [ex, ey, dx, dy] = RD[d], px = -dy, py = dx;
        const A = [1.7, -1.3, 1.1, -1.9][(v + d) & 3] * (kind === 'm' ? .35 : 1), B = [.8, -1, -.7, 1.1][(v * 3 + d) & 3] * (kind === 'm' ? .3 : 1);
        const c1x = ex + dx * 5, c1y = ey + dy * 5, c2x = (cx + c1x) / 2, c2y = (cy + c1y) / 2;
        for (let t = 0; t <= 1.0001; t += .025) {
          const q = 1 - t, s = Math.sin(Math.PI * t), w = A * s * s + B * s * s * Math.cos(Math.PI * t) * 1.5;
          const bx = q * q * q * ex + 3 * q * q * t * c1x + 3 * q * t * t * c2x + t * t * t * cx + px * w;
          const by = q * q * q * ey + 3 * q * q * t * c1y + 3 * q * t * t * c2y + t * t * t * cy + py * w;
          S.push([bx, by, r0 + (r1 - r0) * t + .3 * s * Math.sin(t * 9 + v * 2 + d), kind, t]);
        }
      };
      const src = dirs.length === 1 && !mouth, est = mouth && sd < 0;
      for (const d of dirs) if (d !== sd) arm(d, 1.05, src ? .55 : est ? 1.7 : 1.4, est ? 'm' : 'r');
      if (sd >= 0) arm(sd, 3.7, 1.3, 'm');
      S.push([cx, cy, src ? 1.45 : est ? 2.3 : 1.4, src ? 'p' : est ? 'm' : 'r', 1]);
      const F = new Float32Array(324).fill(99), KD = [], TT = new Float32Array(324);
      for (let j = -1; j < 17; j++) for (let i = -1; i < 17; i++) {
        let m = 99, kd = '', tt = 0;
        for (const [sx, sy, r, k, t] of S) { const d = Math.hypot(i - sx, j - sy) - r; if (d < m) { m = d; kd = k; tt = t; } }
        const n = (j + 1) * 18 + i + 1; F[n] = m; KD[n] = kd; TT[n] = tt;
      }
      const f = (i, j) => F[(j + 1) * 18 + i + 1];
      const isW = (i, j) => f(i, j) < 0;
      for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
        const m = f(i, j), h = hash(i + mask * 16, j + v * 16, 77);
        if (m >= 0) {                                    // берег: мягкий дизеринг, тень на верхне-левом склоне, свет на нижне-правом
          if (m > 1.7) continue;
          const lit = (f(i + 1, j) - f(i - 1, j)) + (f(i, j + 1) - f(i, j - 1)) < 0 ? 0 : 1;   // вода ниже-правее → это теневой берег
          const cov = m < .8 ? .62 : .22;
          if (h > cov) continue;
          if (lit) P(x, i, j, m < .8 ? (h < .3 ? '#7e7a58' : '#6e6c4e') : '#76724f');
          else P(x, i, j, m < .8 ? (h < .3 ? '#465538' : '#525e3e') : '#58603f');
          continue;
        }
        const kd = KD[(j + 1) * 18 + i + 1], tt = TT[(j + 1) * 18 + i + 1];
        if (kd === 'm' && m < -.9 && m > -2.6 && tt < .55 && hash(i, j, mask) < .7) {   // песчаные косы в устье
          P(x, i, j, (i + j) & 1 ? '#8a8a68' : '#7a7a5c'); if (!isW(i - 1, j - 1) || hash(i, j, 3) < .4) P(x, i, j, '#a8a482'); continue;
        }
        let col = '#3a6aa8';
        if (!isW(i, j - 1) || !isW(i - 1, j)) col = '#2e5a92';
        else if (!isW(i, j + 1) || !isW(i + 1, j)) col = '#4474b2';
        else if (m < -.75 && h < .2) col = '#6a96d0';
        else if (kd === 'm' && m < -1.4 && h < .35) col = '#4a7ab8';
        P(x, i, j, col);
      }
      if (src) { const px = Math.round(cx), py = Math.round(cy); P(x, px - 1, py - 1, '#2e5a92'); P(x, px, py, '#6a96d0'); P(x, px - 1, py, '#a8c4e0'); }
      return c;
    });
  }

  /* ---------- фигурки отрядов 14x14 ---------- */
  const FIG = {
    artel: { sk: K.sk[0], coat: '#6e4c30', pants: '#3a3430', hat: 'fur', hc: '#4a3426', trim: '#c8b490', beard: '#5a3a1e', w: 'axe', long: 1, belt: '#2a1e14' },
    exp: { sk: K.sk[0], coat: '#1e2e5a', pants: '#d8d4c4', hat: 'bicorne', w: 'glass', ep: 1 },
    gar: { sk: K.sk[0], coat: '#2a4a2a', pants: '#d0ccbc', hat: 'shako', w: 'musket', belt: '#e8e4d8', cuff: '#a02828' },
    line: { sk: K.sk[1], coat: '#2c4a2c', pants: '#2a2c30', hat: 'cap', hc: '#2c3e2c', band: '#a02828', w: 'rifle', belt: '#1a1410' },
    tolm: { sk: K.sk[2], coat: '#4a3a2a', pants: '#3a3430', under: '#c8bc98', hat: 'cap', hc: '#1e2e5a', band: '#1e2e5a', w: 'paper' },
    war: { sk: K.sk[2], coat: '#9a7040', armor: 1, pants: '#5e3e24', hat: 'helmet', cloak: '#1e2e4a', cloakB: '#a02828', w: 'spear' },
    prosp: { sk: K.sk[1], coat: '#a03a2a', check: '#6a1e18', pants: '#34445e', hat: 'wide', hc: '#7a6444', beard: '#6a4a2a', w: 'pick', pan: 1 },
    red: { sk: K.sk[0], coat: '#3a3a36', pants: '#2a2a2a', hat: 'kepka', hc: '#2e2e2e', band: '#d82020', w: 'rifle', arm: '#d82020', belt: '#5e3e24' },
    white: { sk: K.sk[0], coat: '#7a7458', pants: '#34343a', hat: 'cap', hc: '#7a7458', band: '#1e2e5a', cock: 1, ep: 1, w: 'sabre', belt: '#5e3e24' },
    baid: { kayak: 1 }
  };
  function hat(x, s, ox, oy) {
    const B = '#181818', hc = s.hc || B;
    switch (s.hat) {
      case 'fur': R(x, ox + 4, oy + 1, 5, 2, hc); R(x, ox + 5, oy, 3, 1, sh(hc, 1.2)); P(x, ox + 4, oy + 3, hc); P(x, ox + 8, oy + 3, sh(hc, .8)); R(x, ox + 4, oy + 2, 5, 1, s.trim || sh(hc, 1.5)); break;
      case 'shako': R(x, ox + 5, oy - 1, 3, 3, B); P(x, ox + 6, oy, K.gold); P(x, ox + 6, oy - 1, '#e8e4d8'); P(x, ox + 8, oy + 1, B); break;
      case 'cap': R(x, ox + 4, oy, 5, 1, hc); R(x, ox + 5, oy + 1, 3, 1, s.band || hc); P(x, ox + 8, oy + 1, B); if (s.cock) P(x, ox + 6, oy + 1, K.gold); break;
      case 'kepka': R(x, ox + 5, oy, 3, 1, hc); R(x, ox + 4, oy + 1, 4, 1, hc); P(x, ox + 8, oy + 1, sh(hc, .6)); if (s.band) R(x, ox + 5, oy + 1, 3, 1, s.band); break;
      case 'bicorne': R(x, ox + 3, oy + 1, 7, 1, B); R(x, ox + 4, oy, 5, 1, B); P(x, ox + 6, oy, K.gold); break;
      case 'wide': R(x, ox + 3, oy + 1, 7, 1, hc); R(x, ox + 5, oy, 3, 1, hc); P(x, ox + 5, oy + 1, sh(hc, .6)); P(x, ox + 6, oy + 1, sh(hc, .6)); P(x, ox + 7, oy + 1, sh(hc, .6)); break;
      case 'helmet': R(x, ox + 5, oy - 1, 3, 1, '#6a4a2a'); R(x, ox + 4, oy, 5, 2, '#7a5634'); R(x, ox + 4, oy + 1, 5, 1, '#1a1a1a'); P(x, ox + 6, oy, '#a02828'); R(x, ox + 5, oy + 4, 3, 1, '#7a5634'); break;
      case 'bent': R(x, ox + 5, oy + 1, 3, 1, '#d8c8a0'); P(x, ox + 8, oy + 2, '#d8c8a0'); P(x, ox + 9, oy + 2, '#c8b48a'); P(x, ox + 6, oy + 1, '#a02828'); break;
    }
  }
  function weapon(x, s, ox, oy) {
    const w = s.w;
    if (w === 'musket') { R(x, ox + 10, oy + 1, 1, 9, '#6a4420'); R(x, ox + 10, oy - 1, 1, 2, '#d0d4d8'); }
    if (w === 'rifle') { R(x, ox + 10, oy + 2, 1, 8, '#4a3418'); R(x, ox + 10, oy, 1, 2, '#b0b4b8'); }
    if (w === 'spear') { R(x, ox + 10, oy, 1, 12, '#7a5a2a'); R(x, ox + 10, oy - 1, 1, 2, '#c8c8c0'); }
    if (w === 'axe') { R(x, ox + 10, oy + 3, 1, 7, '#8a6038'); R(x, ox + 11, oy + 3, 1, 2, '#c0c6cc'); P(x, ox + 11, oy + 5, '#8a9096'); }
    if (w === 'sabre') { R(x, ox + 10, oy + 6, 1, 5, '#d0d4d8'); P(x, ox + 10, oy + 5, K.gold); P(x, ox + 9, oy + 5, K.gold); }
    if (w === 'paper') { R(x, ox + 1, oy + 6, 2, 3, '#f0ead8'); P(x, ox + 1, oy + 7, '#8a7a5a'); }
    if (w === 'glass') { R(x, ox + 8, oy + 3, 4, 1, K.gold); P(x, ox + 11, oy + 2, '#f0d878'); P(x, ox + 8, oy + 4, s.coat); P(x, ox + 9, oy + 4, s.coat); }
    if (w === 'pick') { line(x, ox + 9, oy + 9, ox + 11, oy + 2, '#8a6038'); line(x, ox + 9, oy + 1, ox + 12, oy + 3, '#8a9096'); P(x, ox + 9, oy + 1, '#c0c6cc'); }
  }
  function person(x, s, ox = 1, oy = 1) {
    const D = '#1a1410', co = s.coat, cd = sh(co, .7), cl = sh(co, 1.25);
    if (s.cloak) { R(x, ox + 2, oy + 5, 2, 6, s.cloak); R(x, ox + 2, oy + 10, 2, 1, s.cloakB); P(x, ox + 2, oy + 5, s.cloakB); R(x, ox + 3, oy + 4, 6, 1, s.cloak); }
    R(x, ox + 4, oy + 9, 2, 2, s.pants); R(x, ox + 7, oy + 9, 2, 2, sh(s.pants, .78)); R(x, ox + 4, oy + 11, 2, 1, D); R(x, ox + 7, oy + 11, 2, 1, D);
    R(x, ox + 4, oy + 5, 5, 4, co); R(x, ox + 8, oy + 5, 1, 4, cd); P(x, ox + 4, oy + 5, cl);
    if (s.long) { R(x, ox + 4, oy + 9, 5, 1, co); P(x, ox + 8, oy + 9, cd); }
    if (s.under) { R(x, ox + 4, oy + 9, 5, 1, s.under); P(x, ox + 6, oy + 5, s.under); P(x, ox + 6, oy + 6, s.under); }
    if (s.check) for (let j = 5; j < 9; j++) for (let i = 4; i < 8; i++) if ((i + j) % 2 === 0) P(x, ox + i, oy + j, s.check);
    if (s.armor) { for (let i = 4; i < 9; i += 2) R(x, ox + i, oy + 5, 1, 4, '#5e3e24'); R(x, ox + 4, oy + 5, 5, 1, '#c09058'); }
    if (s.belt) R(x, ox + 4, oy + 8, 5, 1, s.belt);
    if (s.ep) { P(x, ox + 4, oy + 5, K.gold); P(x, ox + 8, oy + 5, K.gold); }
    R(x, ox + 3, oy + 5, 1, 3, s.cuff ? co : co); R(x, ox + 9, oy + 5, 1, 3, cd); P(x, ox + 3, oy + 8, s.sk); P(x, ox + 9, oy + 8, s.sk);
    if (s.cuff) { P(x, ox + 3, oy + 7, s.cuff); P(x, ox + 9, oy + 7, s.cuff); }
    if (s.arm) P(x, ox + 3, oy + 6, s.arm);
    R(x, ox + 5, oy + 2, 3, 3, s.sk); P(x, ox + 7, oy + 3, '#201010'); P(x, ox + 7, oy + 4, sh(s.sk, .8)); P(x, ox + 5, oy + 2, sh(s.sk, 1.08));
    if (s.beard) { R(x, ox + 5, oy + 4, 3, 1, s.beard); P(x, ox + 6, oy + 5, s.beard); }
    if (s.pan) { R(x, ox + 1, oy + 8, 3, 1, '#8a9096'); P(x, ox + 1, oy + 7, '#b8c0c6'); P(x, ox + 2, oy + 8, '#d8a830'); }
    hat(x, s, ox, oy); weapon(x, s, ox, oy);
  }
  function kayak(x) {
    R(x, 1, 9, 12, 1, '#d8c8a0'); R(x, 0, 10, 13, 1, '#b8a478'); R(x, 1, 11, 11, 1, '#7a6a4c');
    P(x, 13, 9, '#d8c8a0'); P(x, 12, 8, '#d8c8a0'); P(x, 13, 11, '#b8a478'); P(x, 0, 9, '#b8a478');
    for (const [X, ph] of [[4, 0], [9, 1]]) {
      R(x, X - 1, 6, 3, 3, '#a89c80'); P(x, X + 1, 6, '#8a7e66'); P(x, X + 1, 7, '#8a7e66'); R(x, X - 1, 9, 3, 1, '#3a2a1a');
      R(x, X - 1, 4, 3, 2, K.sk[2]); P(x, X + 1, 5, '#5a3a24'); R(x, X - 1, 3, 3, 1, '#e0d0a8'); P(x, X + 2, 4, '#e0d0a8'); P(x, X, 3, '#a02828');
      if (ph) { line(x, X - 3, 4, X + 3, 9, '#8a6038'); R(x, X - 4, 3, 2, 2, '#b48a58'); P(x, X + 3, 9, '#b48a58'); }
      else { line(x, X - 3, 9, X + 3, 4, '#8a6038'); R(x, X + 3, 3, 2, 2, '#b48a58'); P(x, X - 3, 9, '#b48a58'); }
    }
  }
  function fig(t, coat) {
    const mk = () => {
      const s = Object.assign({}, FIG[t] || FIG.artel); if (coat) s.coat = coat;
      const [c, x] = cv(14, 14);
      if (s.kayak) { kayak(x); const o = outline(c, '#000'), ox = o.getContext('2d'); R(ox, 1, 13, 3, 1, '#6a96d0'); R(ox, 9, 13, 4, 1, '#6a96d0'); P(ox, 6, 13, '#a8c4e0'); return o; }
      person(x, s); return outline(c, '#000');
    };
    return coat ? memo('f' + t + coat, mk) : get('fig_' + t, mk);
  }
  function counter(t, col, coat) {
    return memo('c' + t + col + (coat || ''), () => {
      const [c, x] = cv(16, 16);
      R(x, 2, 2, 14, 14, 'rgba(0,0,0,.5)');
      R(x, 1, 1, 14, 14, col); R(x, 1, 1, 14, 1, sh(col, 1.3)); R(x, 1, 1, 1, 14, sh(col, 1.3)); R(x, 1, 14, 14, 1, sh(col, .55)); R(x, 14, 1, 1, 14, sh(col, .55));
      x.drawImage(fig(t, coat), 1, 1);
      return c;
    });
  }

  /* ---------- суда 16x16 (нос вправо) ---------- */
  function sqsail(x, m, y, w, h) { const l = m - (w >> 1); R(x, l, y, w, h, '#ece6d4'); R(x, l + w - 1, y, 1, h, '#c4bca6'); R(x, l, y + h - 1, w, 1, '#d4ccb6'); P(x, l, y, '#fffaee'); }
  function gaff(x, m, y, h, wmax, c = '#e8e2d0') { for (let j = 0; j < h; j++) { const w = Math.min(wmax, 1 + Math.round(j * wmax / h)); R(x, m - w, y + j, w, 1, j % 3 === 2 ? sh(c, .88) : c); } }
  const SHIPS = {
    sloop(x, f) {
      R(x, 2, 11, 12, 1, '#b48a58'); R(x, 2, 12, 12, 1, '#6a4a2a'); R(x, 3, 13, 10, 1, '#4a321e'); R(x, 13, 11, 2, 1, '#b48a58'); P(x, 14, 10, '#8a6038'); P(x, 13, 12, '#6a4a2a');
      R(x, 7, 1, 1, 11, '#4a3020'); gaff(x, 7, 3, 8, 5); for (let j = 0; j < 6; j++) R(x, 8, 4 + j, 1 + (j >> 1), 1, j % 2 ? '#d8d2c0' : '#e8e2d0');
      line(x, 13, 10, 15, 9, '#4a3020'); R(x, 8, 1, 3, 2, f);
    },
    brig(x, f) {
      R(x, 1, 11, 14, 1, '#c89a40'); R(x, 1, 12, 14, 1, '#4a3020'); R(x, 2, 13, 11, 1, '#2e1e14'); P(x, 15, 10, '#4a3020'); line(x, 14, 10, 15, 8, '#4a3020');
      for (const m of [5, 10]) { R(x, m, 1, 1, 10, '#3a2618'); sqsail(x, m, 7, 6, 3); sqsail(x, m, 4, 5, 3); sqsail(x, m, 2, 3, 2); }
      R(x, 11, 0, 3, 2, f);
    },
    krug(x, f) {
      R(x, 0, 10, 15, 1, '#2a2420'); R(x, 0, 11, 15, 1, '#d8d0b8'); for (let i = 1; i < 14; i += 2) P(x, i, 11, '#1a1410'); R(x, 0, 12, 15, 1, '#2a2420'); R(x, 1, 13, 12, 1, '#1a1410'); P(x, 15, 9, '#2a2420'); P(x, 0, 9, '#2a2420'); P(x, 1, 9, '#2a2420');
      for (const [m, t] of [[3, 3], [8, 1], [12, 3]]) { R(x, m, t, 1, 10 - t, '#2a1c12'); sqsail(x, m, 7, 5, 3); sqsail(x, m, Math.max(t + 1, 4), 4, 3); if (t < 3) sqsail(x, m, 2, 3, 2); }
      line(x, 14, 9, 15, 7, '#2a1c12'); R(x, 9, 0, 3, 1, f); P(x, 12, 0, f); R(x, 0, 7, 2, 2, f);
    },
    steam(x, f) {
      R(x, 1, 11, 14, 1, '#2a2a2e'); R(x, 1, 12, 14, 1, '#1e1e22'); R(x, 2, 13, 11, 1, '#7a2a20'); P(x, 15, 10, '#2a2a2e');
      R(x, 3, 9, 9, 2, '#c8bca0'); R(x, 3, 9, 9, 1, '#e0d6bc'); for (let i = 4; i < 11; i += 2) P(x, i, 10, '#3a3a42');
      ell(x, 7, 11, 2, 2, '#4a4038'); P(x, 7, 11, '#8a7a5a'); P(x, 6, 10, '#6a5a48'); P(x, 8, 12, '#6a5a48'); R(x, 5, 9, 5, 1, '#5a4a3a');
      R(x, 8, 3, 2, 6, '#1a1a1a'); R(x, 8, 4, 2, 1, '#a02828'); P(x, 8, 3, '#3a3a3a');
      R(x, 13, 2, 1, 9, '#3a2618'); for (let j = 0; j < 4; j++) R(x, 12 - (j >> 1), 4 + j, 1 + (j >> 1), 1, '#e0dac8'); R(x, 14, 2, 2, 2, f);
    },
    cruiser(x, f) {
      R(x, 0, 10, 15, 1, '#22262c'); R(x, 0, 11, 15, 1, '#e8e4d8'); for (let i = 2; i < 14; i += 2) P(x, i, 11, '#141618'); R(x, 0, 12, 15, 1, '#22262c'); R(x, 1, 13, 12, 1, '#141618'); P(x, 15, 9, '#22262c');
      line(x, 14, 9, 15, 7, '#2a1c12');
      for (const m of [5, 10]) { R(x, m, 2, 1, 8, '#2a1c12'); sqsail(x, m, 7, 5, 2); sqsail(x, m, 4, 5, 3); sqsail(x, m, 2, 3, 2); }
      R(x, 11, 0, 5, 1, f); R(x, 11, 1, 3, 1, f); P(x, 0, 9, f);
    },
    boston(x, f) {
      R(x, 1, 11, 14, 1, '#e0dccc'); R(x, 1, 12, 14, 1, '#2a4232'); R(x, 2, 13, 11, 1, '#1a2a20'); P(x, 15, 10, '#2a4232');
      line(x, 5, 11, 6, 2, '#3a2618'); line(x, 10, 11, 11, 1, '#3a2618');
      gaff(x, 5, 4, 7, 4); gaff(x, 10, 3, 8, 4); for (let j = 0; j < 6; j++) R(x, 12, 4 + j, 1 + (j >> 1), 1, '#e0dac8');
      line(x, 14, 10, 15, 9, '#3a2618'); R(x, 12, 0, 3, 2, f);
    },
    hbcs(x, f) {
      R(x, 1, 11, 14, 1, '#c8b890'); R(x, 1, 12, 14, 1, '#2e2a26'); R(x, 2, 13, 11, 1, '#1e1a16'); P(x, 15, 10, '#2e2a26'); line(x, 14, 10, 15, 8, '#3a2618');
      R(x, 10, 1, 1, 10, '#3a2618'); sqsail(x, 10, 7, 6, 3); sqsail(x, 10, 4, 5, 3); sqsail(x, 10, 2, 3, 2);
      R(x, 5, 2, 1, 9, '#3a2618'); gaff(x, 5, 3, 8, 4); R(x, 0, 7, 3, 2, '#b02020'); P(x, 0, 7, '#f0f0f0'); R(x, 6, 1, 3, 2, f);
    },
    jpn(x, f) {
      R(x, 2, 11, 12, 1, '#b8905a'); R(x, 2, 12, 11, 1, '#8a6a40'); R(x, 4, 13, 8, 1, '#6a4e2e'); R(x, 1, 9, 2, 2, '#8a6a40'); P(x, 1, 8, '#a8804c'); P(x, 2, 8, '#a8804c'); P(x, 14, 10, '#a8804c'); P(x, 15, 9, '#8a6a40'); P(x, 13, 11, '#a8804c');
      R(x, 8, 1, 1, 10, '#3a2618'); R(x, 4, 2, 9, 7, '#ece4cc'); for (let i = 5; i < 13; i += 2) R(x, i, 2, 1, 7, '#c8bea4'); R(x, 4, 2, 9, 1, '#5a4430'); R(x, 4, 8, 9, 1, '#d0c6aa');
      R(x, 9, 0, 3, 1, f); P(x, 9, 1, f);
    },
    usc(x, f) {
      R(x, 0, 10, 15, 2, '#d8dce0'); R(x, 0, 10, 15, 1, '#f0f2f4'); R(x, 1, 12, 14, 1, '#3a3a40'); R(x, 2, 13, 11, 1, '#7a2a20'); P(x, 15, 12, '#3a3a40'); P(x, 15, 11, '#b0b4b8');
      R(x, 4, 8, 8, 2, '#c8a868'); R(x, 4, 8, 8, 1, '#e0c488'); for (let i = 5; i < 11; i += 2) P(x, i, 9, '#6a5a3a');
      for (const m of [6, 9]) { R(x, m, 4, 2, 4, '#c8a060'); R(x, m, 4, 2, 1, '#1a1a1a'); P(x, m + 1, 5, '#9a7a40'); }
      for (const m of [3, 12]) { R(x, m, 2, 1, 8, '#4a4a50'); R(x, m - 1, 4, 3, 1, '#4a4a50'); }
      R(x, 13, 1, 3, 2, f); R(x, 1, 9, 2, 1, '#4a4a50');
    }
  };
  function ship(kind, col) {
    return memo('s' + kind + col, () => {
      const [c, x] = cv(16, 16);
      (SHIPS[kind] || SHIPS.sloop)(x, col || '#f0f0f0');
      const o = outline(c, 'rgba(0,0,20,.6)');
      if (kind === 'steam') { const ox = o.getContext('2d'); for (const [a, b, k] of [[7, 2, 1], [6, 1, 0], [5, 1, 1], [4, 0, 0], [3, 0, 2]]) P(ox, a, b, SMOKE[k]); }
      if (kind === 'usc') { const ox = o.getContext('2d'); P(ox, 6, 3, SMOKE[1]); P(ox, 5, 2, SMOKE[2]); }
      return o;
    });
  }

  /* ---------- поселения на карте 16x16 ---------- */
  const LOG = '#8a5e34', ROOF = '#6e6052';
  function cabin(x, X, Y, w, o = {}) {      // сруб: крыша 2 ряда + стена 3 ряда, Y — конёк
    const rf = o.roof || ROOF, wl = o.wall || LOG;
    R(x, X, Y, w, 1, sh(rf, 1.25)); R(x, X, Y + 1, w, 1, rf); P(x, X + w - 1, Y, sh(rf, .85)); P(x, X + w - 1, Y + 1, sh(rf, .7));
    R(x, X, Y + 2, w, 3, wl); R(x, X, Y + 3, w, 1, sh(wl, .8)); R(x, X + w - 1, Y + 2, 1, 3, sh(wl, .72)); P(x, X, Y + 2, sh(wl, 1.2));
    if (o.door !== false) { P(x, X + 1, Y + 3, '#2a1a10'); P(x, X + 1, Y + 4, '#2a1a10'); }
    if (w > 3) P(x, X + w - 2, Y + 3, o.dark ? '#2a2018' : K.win);
    if (o.chim) { P(x, X + w - 2, Y - 1, '#5a4a40'); }
  }
  function tent(x, X, Y, c = '#ddd2b6') { for (let j = 0; j < 4; j++) { R(x, X + 2 - j, Y + j, j + 1, 1, c); R(x, X + 3, Y + j, j, 1, sh(c, .74)); } P(x, X + 2, Y + 3, '#3a2a1a'); P(x, X + 2, Y - 1, '#5e3e24'); }
  function palis(x, X, Y, w, h) {
    for (let i = 0; i < w; i++) P(x, X + i, Y, i & 1 ? '#6e4a2c' : '#9a7048');
    R(x, X, Y, 1, h, '#8a6038'); R(x, X + w - 1, Y, 1, h, '#5e4028');
    for (let i = 0; i < w; i++) { P(x, X + i, Y + h - 2, i & 1 ? '#8a6038' : '#b48a58'); P(x, X + i, Y + h - 1, '#5e4028'); if (!(i & 1)) P(x, X + i, Y + h - 3, '#a07a4a'); }
  }
  function blockh(x, X, Y) { R(x, X + 1, Y, 4, 1, '#7a6a5a'); R(x, X, Y + 1, 6, 1, '#5e5246'); R(x, X, Y + 2, 6, 2, LOG); R(x, X, Y + 3, 6, 1, sh(LOG, .8)); R(x, X + 5, Y + 2, 1, 2, '#5e4028'); R(x, X + 1, Y + 4, 4, 3, '#7a5230'); R(x, X + 1, Y + 5, 4, 1, '#62421e'); P(x, X + 2, Y + 2, '#1a1410'); P(x, X + 3, Y + 5, '#1a1410'); }
  function flagp(x, X, Y, h, col, kind) {
    R(x, X, Y, 1, h, '#2a1e14');
    if (kind === 'us') { R(x, X + 1, Y, 4, 3, '#e8e8e8'); P(x, X + 3, Y, '#c02020'); P(x, X + 4, Y, '#c02020'); R(x, X + 1, Y + 2, 4, 1, '#c02020'); R(x, X + 1, Y, 2, 2, '#283c9c'); }
    else if (kind === 'br') { R(x, X + 1, Y, 4, 3, '#b02020'); R(x, X + 1, Y, 2, 2, '#283c9c'); P(x, X + 1, Y, '#f0f0f0'); P(x, X + 2, Y + 1, '#f0f0f0'); }
    else if (kind === 'rac') { R(x, X + 1, Y, 4, 1, '#f0f0f0'); R(x, X + 1, Y + 1, 4, 1, '#2848a8'); R(x, X + 1, Y + 2, 4, 1, '#c82020'); }
    else { R(x, X + 1, Y, 4, 2, col); P(x, X + 1, Y + 2, col); P(x, X + 2, Y + 2, sh(col, .75)); }
  }
  const smokes = [];   // дым рисуется после обводки
  function smoke(X, Y, n = 3) { smokes.push([X, Y, n]); }
  function drawSmoke(x) { for (const [X, Y, n] of smokes) for (let k = 0; k < n; k++) { P(x, X + (k & 1), Y - k, SMOKE[Math.min(2, k >> 1)]); if (k === 1) P(x, X - 1, Y - k, SMOKE[2]); } smokes.length = 0; }
  function sod(x, cx, cy, rx, ry, st) {   // травяной холм-землянка; st: 0 жилой, 1 брошенный
    const c = st ? '#7a7448' : '#6a7e42';
    ell(x, cx + 1, cy + 1, rx, ry, st ? '#4a4630' : '#3a4a2a'); ell(x, cx, cy, rx, ry, c); ell(x, cx - 1, cy - 1, Math.max(1, rx - 2), Math.max(0, ry - 1), sh(c, 1.2));
    for (let i = -rx + 1; i < rx; i += 2) P(x, cx + i, cy - ry, st ? '#a89c68' : '#a8a860');
    if (st) { R(x, cx - 1, cy, 3, 1, '#3a3220'); P(x, cx, cy - 1, '#4a4028'); P(x, cx + 1, cy + 1, '#5a5038'); }
    else { P(x, cx, cy - 1, '#1a1410'); }
  }
  function rack(x, X, Y, w, cols) { R(x, X, Y, 1, 4, '#5e3e24'); R(x, X + w - 1, Y, 1, 4, '#4a3020'); R(x, X, Y, w, 1, '#8a6038'); if (cols) for (let i = X + 1; i < X + w - 1; i++) { P(x, i, Y + 1, cols[i % cols.length]); if (i & 1) P(x, i, Y + 2, sh(cols[i % cols.length], .8)); } }
  function canoe(x, X, Y, w, c = '#3a2a20') { R(x, X + 1, Y, w - 2, 1, sh(c, 1.4)); R(x, X, Y + 1, w, 1, c); P(x, X, Y, c); P(x, X + w - 1, Y, '#a02828'); P(x, X + w - 1, Y - 1, c); P(x, X, Y - 1, '#1a1a1a'); }
  function kay(x, X, Y, w) { R(x, X, Y, w, 1, '#c8b490'); P(x, X + (w >> 1), Y, '#3a2a1a'); P(x, X + w - 1, Y - 1, '#c8b490'); R(x, X + 1, Y + 1, w - 2, 1, '#8a7a58'); }
  function plankHouse(x, X, Y, w, st) {
    R(x, X - 1, Y, w + 2, 1, '#8a7c68'); R(x, X - 1, Y + 1, w + 2, 1, '#6e6052'); R(x, X, Y + 2, w, 1, '#5a4e42');
    for (let i = X; i < X + w; i += 2) P(x, i, Y + 1, '#5a4e42');
    R(x, X, Y + 3, w, 4, '#8a6a4a'); for (let i = X + 1; i < X + w; i += 2) R(x, i, Y + 3, 1, 4, '#76583c'); R(x, X + w - 1, Y + 3, 1, 4, '#5e4630');
    if (st === 2) { R(x, X + 2, Y, 3, 2, '#2a1e16'); P(x, X + 3, Y + 1, '#6e6052'); R(x, X + w - 3, Y + 4, 2, 2, '#3a2a1e'); }
    else { const m = X + (w >> 1); R(x, X + 1, Y + 3, w - 2, 1, '#a02828'); P(x, m - 2, Y + 4, '#1a1a1a'); P(x, m + 1, Y + 4, '#1a1a1a'); P(x, m - 2, Y + 3, '#1a1a1a'); P(x, m + 1, Y + 3, '#1a1a1a'); R(x, m - 1, Y + 5, 2, 2, '#1a1410'); P(x, m - 1, Y + 4, '#a02828'); }
  }
  const SETT = {
    cap(x, f, s) {
      if (s <= 0) {
        tent(x, 1, 8); tent(x, 5, 10, '#cfc4a8'); cabin(x, 9, 7, 5, { chim: 1 }); smoke(12, 5);
        R(x, 2, 14, 6, 1, '#5e3e24'); P(x, 1, 13, '#7a5634'); P(x, 8, 13, '#7a5634'); flagp(x, 13, 1, 7, f); P(x, 7, 14, '#c86a2a'); smoke(7, 13, 2);
      } else if (s === 1) {
        palis(x, 1, 5, 14, 10); cabin(x, 4, 7, 6, { chim: 1 }); smoke(8, 5); blockh(x, 9, 3); flagp(x, 12, 0, 4, f); P(x, 3, 13, '#3a2a1a');
      } else {
        const big = s >= 3;
        ell(x, 3, 8, 3, 5, '#5a626e'); ell(x, 2, 7, 2, 4, '#8a929e'); P(x, 4, 11, '#3a4048'); P(x, 5, 9, '#3a4048');
        R(x, 1, 2, 5, 1, '#3e6a56'); R(x, 0, 3, 7, 1, '#2e5444'); R(x, 0, 4, 7, 3, big ? '#d0b060' : '#c8a050'); R(x, 6, 4, 1, 3, '#9a7a3a'); for (let i = 1; i < 6; i += 2) P(x, i, 5, K.win);
        R(x, 3, 1, 1, 1, '#f8e070'); flagp(x, 5, 0, 2, f, 'rac');
        R(x, 11, 5, 3, 4, '#d8cca8'); R(x, 13, 5, 1, 4, '#a89c7c'); ell(x, 12, 3, 1, 1, '#2e5a44'); P(x, 12, 1, K.gold); P(x, 12, 2, '#3e7a5a'); R(x, 10, 8, 5, 1, '#2e5444'); P(x, 12, 7, '#2a1a10');
        if (big) {
          for (const [X, Y] of [[7, 9], [11, 10]]) { R(x, X, Y, 4, 1, '#5a6270'); R(x, X, Y + 1, 4, 3, '#b0a488'); R(x, X + 3, Y + 1, 1, 3, '#8a8068'); P(x, X + 1, Y + 2, K.win); }
          R(x, 1, 14, 14, 1, '#8a6038'); for (const X of [2, 6, 10, 14]) P(x, X, 15, '#3a2618');
          R(x, 3, 12, 6, 1, '#1e1e22'); R(x, 4, 11, 4, 1, '#c8bca0'); R(x, 6, 9, 1, 2, '#1a1a1a'); smoke(6, 8, 3);
        } else {
          cabin(x, 7, 9, 4, { chim: 1 }); cabin(x, 2, 11, 4); cabin(x, 11, 10, 4); smoke(9, 8, 2);
        }
      }
    },
    kon(x, f) { cabin(x, 1, 8, 5, { chim: 1 }); smoke(4, 6); R(x, 7, 9, 7, 1, '#7a6a5a'); R(x, 7, 10, 7, 1, '#5e5246'); R(x, 7, 11, 7, 3, '#7a5634'); R(x, 7, 12, 7, 1, '#62421e'); R(x, 9, 12, 2, 2, '#2a1a10'); R(x, 13, 11, 1, 3, '#5e4028'); cabin(x, 3, 3, 4); flagp(x, 12, 2, 7, f); },
    red(x, f) { palis(x, 1, 4, 14, 11); blockh(x, 2, 2); cabin(x, 8, 7, 5, { chim: 1 }); smoke(11, 5); flagp(x, 4, 0, 3, f); P(x, 8, 14, '#3a2a1a'); },
    odn(x, f) { cabin(x, 3, 7, 7, { chim: 1 }); smoke(8, 5); flagp(x, 12, 2, 10, f); for (let i = 0; i < 3; i++) { P(x, 3 + i, 13, '#b48a58'); P(x, 3 + i, 14, '#8a6038'); } P(x, 4, 12, '#b48a58'); },
    art(x) {
      tent(x, 1, 3); tent(x, 6, 2, '#cfc4a8'); rack(x, 10, 2, 5, ['#c85a3a', '#e0884a']); rack(x, 1, 9, 6, ['#c85a3a', '#e8a050', '#c85a3a']);
      R(x, 9, 9, 4, 4, '#5e3e24'); R(x, 10, 10, 2, 2, '#a8805a'); P(x, 10, 10, '#c8a070');
      kay(x, 3, 14, 7); kay(x, 9, 15, 6); smoke(4, 2, 2);
    },
    ruin(x) {
      for (let i = 1; i < 15; i += 2) { P(x, i, 4, '#2a1e16'); P(x, i, 13, '#2a1e16'); P(x, i + 1, 14, '#1a1410'); }
      R(x, 1, 4, 1, 10, '#2a1e16'); R(x, 14, 4, 1, 10, '#1a1410');
      ell(x, 7, 9, 4, 2, '#6a6a66'); dith(x, 3, 7, 9, 5, '#8a8a86');
      line(x, 4, 8, 10, 11, '#1a1410'); line(x, 5, 11, 11, 8, '#2a1e16'); line(x, 3, 10, 7, 10, '#3a2a1e'); P(x, 8, 9, '#c85a2a'); P(x, 6, 10, '#8a3a1a');
      R(x, 10, 5, 3, 2, '#2a1e16'); smoke(8, 8, 4);
    },
    ulag(x, f, s) {
      const H = [[4, 5, 3, 2], [11, 6, 3, 2], [6, 11, 4, 2], [12, 12, 3, 2]];
      const dead = s >= 2 ? [1, 3] : s === 1 ? [3] : [];
      H.forEach(([a, b, rx, ry], i) => { sod(x, a, b, rx, ry, dead.includes(i) ? 1 : 0); if (!dead.includes(i) && (s === 0 || i === 0 || (s === 1 && i < 2))) smoke(a, b - 2, s === 0 ? 3 : 2); });
      if (s === 0) { kay(x, 1, 14, 6); P(x, 9, 9, '#b07a50'); }
    },
    barab(x, f, s) {
      const H = [[3, 4], [10, 3], [5, 10], [11, 10]];
      const dead = s >= 2 ? [1, 2] : s === 1 ? [1] : [];
      H.forEach(([a, b], i) => {
        const d = dead.includes(i);
        ell(x, a + 3, b + 3, 3, 2, d ? '#4a4630' : '#3a4a2a'); R(x, a, b, 6, 3, d ? '#7a7448' : '#7a8a48'); R(x, a + 1, b - 1, 4, 1, d ? '#9a9060' : '#98a45c'); R(x, a, b, 6, 1, d ? '#8a8458' : '#8e9c52'); P(x, a + 5, b + 1, d ? '#5a5638' : '#5a6a3a');
        R(x, a + 1, b + 2, 3, 2, d ? '#3a2a1e' : '#6e4a2c'); P(x, a + 2, b + 3, '#1a1410'); P(x, a + 2, b + 2, d ? '#3a2a1e' : '#1a1410');
        if (d) { P(x, a + 3, b, '#3a3220'); P(x, a + 4, b + 1, '#3a3220'); } else if (s === 0 || i === 0) smoke(a + 4, b - 2, s === 0 ? 3 : 2);
      });
      if (s < 2) rack(x, 1, 13, 5, ['#c85a3a', '#e0884a']);
    },
    plank(x, f, s) {
      plankHouse(x, 2, 2, 11, s >= 2 ? 2 : 0); smoke(7, 1, s === 0 ? 4 : 2);
      if (s === 0) { plankHouse(x, 9, 9, 6, 0); smoke(12, 8, 2); } else { R(x, 9, 10, 6, 1, '#5a4e42'); R(x, 10, 11, 4, 3, '#4a3a2a'); P(x, 11, 11, '#2a1e16'); P(x, 13, 12, '#2a1e16'); }
      if (s < 2) canoe(x, 1, 13, 8); else canoe(x, 2, 14, 5, '#4a3a30');
    },
    winter(x, f, s) {
      const H = [[5, 6], [11, 11]];
      H.forEach(([a, b], i) => {
        const d = (s >= 2 && i === 1) || (s === 1 && i === 1 && false);
        ell(x, a + 1, b + 1, 4, 2, '#3a3020'); ell(x, a, b, 4, 2, d ? '#6a5a40' : '#7a6848'); R(x, a - 2, b - 1, 5, 2, d ? '#4a3a28' : LOG); R(x, a - 2, b, 5, 1, '#62421e'); P(x, a - 3, b - 1, '#b48a58'); P(x, a + 3, b - 1, '#b48a58');
        if (!d) { P(x, a, b - 1, '#1a1410'); if (s === 0 || i === 0) smoke(a, b - 3, s === 0 ? 3 : 2); } else { R(x, a - 1, b - 1, 3, 1, '#2a1e16'); }
      });
      R(x, 12, 1, 4, 3, '#7a5634'); R(x, 11, 1, 5, 1, '#5e5246'); R(x, 12, 4, 1, 4, '#4a3020'); R(x, 15, 4, 1, 4, '#4a3020');
      if (s < 2) rack(x, 1, 11, 5, ['#c85a3a', '#d87a48']); else R(x, 1, 13, 4, 1, '#4a3020');
    },
    qasgi(x, f, s) {
      ell(x, 8, 7, 5, 3, '#3a4a2a'); ell(x, 7, 6, 5, 3, s >= 2 ? '#7a7448' : '#72823e'); ell(x, 6, 5, 3, 1, s >= 2 ? '#8a8458' : '#8e9c52'); P(x, 7, 4, '#1a1410');
      ell(x, 9, 10, 2, 1, s >= 2 ? '#6a6440' : '#62722c'); R(x, 9, 11, 2, 1, '#1a1410'); P(x, 10, 10, '#4a5a2a');
      if (s >= 1) { sod(x, 13, 13, 2, 1, 1); } else { sod(x, 13, 13, 2, 1, 0); smoke(13, 11, 2); }
      smoke(7, 2, s === 0 ? 4 : s === 1 ? 3 : 2);
      R(x, 1, 13, 1, 2, '#5e3e24'); R(x, 7, 13, 1, 2, '#5e3e24'); kay(x, 0, 12, 9); if (s === 0) kay(x, 2, 15, 8);
    },
    inup(x, f, s) {
      ell(x, 6, 7, 5, 3, '#3a4a2a'); ell(x, 5, 6, 5, 3, s >= 2 ? '#787246' : '#6e7448'); ell(x, 4, 5, 3, 1, s >= 2 ? '#8a8458' : '#868c58'); P(x, 5, 5, '#e8dcb0'); P(x, 6, 5, '#c8bc90');
      R(x, 6, 8, 2, 2, '#1a1410'); P(x, 5, 8, '#e8e4d8');
      line(x, 11, 14, 12, 6, '#e8e4d8'); line(x, 15, 14, 14, 6, '#d0ccc0'); P(x, 13, 5, '#e8e4d8'); P(x, 12, 5, '#e8e4d8');
      for (let i = 0; i < 3; i++) { P(x, 1 + i * 2, 13, '#e0dcd0'); P(x, 1 + i * 2, 12, '#c8c4b8'); }
      if (s < 2) rack(x, 8, 10, 5, ['#6a2a24', '#8a3a2a']); else { R(x, 8, 11, 1, 3, '#4a3020'); }
      if (s === 0) { sod(x, 3, 13, 2, 1, 0); smoke(5, 3, 3); } else if (s === 1) { sod(x, 3, 13, 2, 1, 1); smoke(5, 3, 2); } else { sod(x, 3, 13, 2, 1, 1); smoke(5, 3, 1); }
    },
    hbc(x) {
      for (let i = 0; i < 12; i++) P(x, 3 + i, 5, i & 1 ? '#8a7a68' : '#b8a890'); R(x, 3, 5, 1, 9, '#a89880'); R(x, 14, 5, 1, 9, '#6a5a4a');
      for (let i = 0; i < 12; i++) { P(x, 3 + i, 12, i & 1 ? '#a89880' : '#c8b8a0'); P(x, 3 + i, 13, '#6a5a4a'); }
      R(x, 0, 9, 5, 5, '#c8b8a0'); R(x, 4, 9, 1, 5, '#8a7a68'); R(x, 0, 8, 5, 1, '#5e5246'); P(x, 1, 7, '#5e5246'); R(x, 2, 6, 1, 2, '#5e5246'); P(x, 2, 11, '#1a1410');
      cabin(x, 6, 6, 6, { wall: '#9a7a5a', roof: '#5e5a54', chim: 1 }); smoke(10, 4); flagp(x, 12, 0, 6, null, 'br');
    },
    us(x) {
      for (const [X, Y, c] of [[1, 3, '#d8d8d0'], [9, 5, '#c8c4b8']]) { R(x, X, Y, 6, 2, '#4a4a50'); R(x, X, Y + 2, 6, 4, c); for (let j = Y + 3; j < Y + 6; j += 2) R(x, X, j, 6, 1, sh(c, .85)); R(x, X + 5, Y + 2, 1, 4, sh(c, .7)); P(x, X + 1, Y + 3, K.win); P(x, X + 4, Y + 3, K.win); P(x, X + 2, Y + 5, '#2a2a2a'); }
      R(x, 3, 10, 6, 5, '#9a7a5a'); R(x, 3, 9, 6, 1, '#7a5a3a'); R(x, 4, 10, 4, 1, '#e8e0c8'); R(x, 4, 12, 2, 3, '#2a1a10'); R(x, 7, 12, 1, 2, K.win); R(x, 8, 10, 1, 5, '#6a4a2a');
      flagp(x, 12, 0, 12, null, 'us');
    }
  };
  function sett(kind, col, stage = 0) {
    return memo('st' + kind + col + '|' + stage, () => {
      const [c, x] = cv(16, 16);
      smokes.length = 0;
      (SETT[kind] || SETT.odn)(x, col || '#f0f0f0', stage | 0);
      const o = outline(c, 'rgba(8,10,14,.55)');
      drawSmoke(o.getContext('2d'));
      return o;
    });
  }

  /* ---------- товары 12x12 ---------- */
  const GOODFN = {
    otter(x) { R(x, 3, 2, 6, 8, '#4a3224'); R(x, 2, 4, 8, 4, '#4a3224'); R(x, 4, 1, 4, 1, '#5a4030'); R(x, 5, 10, 2, 1, '#3a261a'); for (let i = 0; i < 9; i++) P(x, 3 + (i * 5) % 6, 2 + (i * 3) % 8, '#a89a8a'); R(x, 4, 2, 4, 1, '#c8bcae'); P(x, 5, 1, '#d8ccbe'); P(x, 6, 1, '#d8ccbe'); R(x, 8, 3, 1, 7, '#2e2018'); P(x, 2, 4, '#6a5040'); P(x, 9, 7, '#2e2018'); },
    seal(x) { for (let j = 0; j < 3; j++) { R(x, 2, 3 + j * 2, 8, 2, j % 2 ? '#3a2a22' : '#4a362a'); P(x, 2, 3 + j * 2, '#6a5040'); } R(x, 2, 9, 8, 1, '#2a1e18'); R(x, 5, 2, 1, 8, '#c8b490'); R(x, 2, 5, 8, 1, '#c8b490'); P(x, 4, 2, '#8a7a5a'); R(x, 9, 3, 1, 6, '#2a1e18'); },
    fur(x) { line(x, 1, 9, 9, 2, '#c86a2a', 2); P(x, 10, 1, '#f0ece0'); P(x, 9, 1, '#f0ece0'); P(x, 10, 2, '#e8e0d0'); line(x, 2, 9, 9, 3, '#e08a40'); ell(x, 5, 8, 3, 2, '#6a4a2a'); P(x, 4, 7, '#8a6a40'); P(x, 3, 8, '#8a6a40'); R(x, 2, 10, 7, 1, '#3a2618'); },
    ivory(x) { for (let i = 0; i < 9; i++) { const y = 10 - i + Math.round(Math.sin(i / 2.8) * 1.2); R(x, 1 + i, y, 2, 2, i > 6 ? '#e8e0c8' : '#f4eedc'); P(x, 2 + i, y + 1, '#c8c0a8'); } P(x, 1, 11, '#a89c84'); },
    bell(x) { R(x, 5, 1, 2, 1, '#8a6420'); R(x, 4, 2, 4, 1, '#b8862a'); R(x, 3, 3, 6, 4, '#b8862a'); R(x, 2, 7, 8, 2, '#b8862a'); R(x, 1, 9, 10, 1, '#9a6e20'); R(x, 4, 3, 1, 5, '#e8c060'); P(x, 3, 7, '#e8c060'); R(x, 8, 3, 1, 5, '#8a6420'); R(x, 9, 7, 1, 2, '#8a6420'); P(x, 6, 10, '#5a4a3a'); R(x, 3, 8, 6, 1, '#d8a040'); },
    ice(x) { R(x, 2, 4, 6, 6, '#a8c4dc'); R(x, 8, 3, 2, 6, '#7a9ab8'); R(x, 3, 2, 7, 2, '#e4eef6'); P(x, 2, 3, '#e4eef6'); P(x, 9, 9, '#5a7a98'); R(x, 2, 10, 6, 1, '#6a8aa8'); P(x, 3, 5, '#ffffff'); P(x, 4, 5, '#d8e8f4'); P(x, 5, 7, '#c8dcec'); line(x, 4, 8, 6, 6, '#8aaac4'); },
    coal(x) { for (const [a, b, r] of [[3, 8, 2], [7, 8, 2], [5, 5, 2], [9, 9, 1], [2, 10, 1]]) { ell(x, a, b, r, r, '#1e1e22'); P(x, a - 1, b - 1, '#5a6070'); P(x, a, b - r, '#3a3e48'); } R(x, 1, 10, 10, 1, '#141416'); },
    saltfish(x) { R(x, 3, 3, 6, 8, '#8a5a2a'); R(x, 2, 4, 8, 6, '#8a5a2a'); R(x, 8, 3, 2, 8, '#6a4220'); R(x, 2, 5, 8, 1, '#3a2a1a'); R(x, 2, 9, 8, 1, '#3a2a1a'); R(x, 4, 2, 4, 1, '#b48a58'); P(x, 3, 4, '#a87444'); R(x, 4, 0, 1, 3, '#a8b0b8'); P(x, 3, 0, '#c8d0d8'); P(x, 5, 0, '#c8d0d8'); P(x, 6, 2, '#e8e8e8'); },
    cans(x) { for (const [X, Y] of [[1, 4], [6, 4], [4, 1]]) { R(x, X, Y + 1, 5, 5, '#a8b0b8'); R(x, X, Y, 5, 1, '#d0d6dc'); R(x, X, Y + 2, 5, 3, '#b83a2a'); R(x, X + 4, Y + 1, 1, 5, '#7a8088'); P(x, X + 1, Y + 3, '#e8c060'); P(x, X + 2, Y + 3, '#e8c060'); } },
    gold(x) { ell(x, 5, 7, 4, 3, '#8a6038'); R(x, 4, 3, 3, 2, '#8a6038'); R(x, 3, 4, 5, 1, '#5e3e24'); P(x, 3, 6, '#b48a58'); P(x, 4, 5, '#b48a58'); for (const [a, b] of [[8, 9], [10, 8], [9, 10], [10, 10]]) { P(x, a, b, '#d8a830'); } P(x, 8, 8, '#f8e070'); P(x, 10, 7, '#f8e070'); R(x, 2, 10, 7, 1, '#3a2618'); },
    timber(x) { for (let j = 0; j < 4; j++) { R(x, 1 + (j & 1), 3 + j * 2, 9, 2, j % 2 ? '#b48a58' : '#c89a68'); R(x, 1 + (j & 1), 4 + j * 2, 9, 1, '#8a6038'); R(x, 9 + (j & 1), 3 + j * 2, 1, 2, '#e0c088'); } R(x, 5, 2, 1, 9, '#5e3e24'); },
    bread(x) { ell(x, 4, 8, 3, 2, '#b8783a'); ell(x, 3, 7, 2, 1, '#d89a58'); P(x, 3, 8, '#8a5426'); P(x, 5, 7, '#8a5426'); R(x, 7, 3, 4, 7, '#e8e0c8'); R(x, 8, 2, 2, 1, '#c8c0a8'); R(x, 10, 3, 1, 7, '#b8b098'); R(x, 7, 6, 3, 1, '#8a7a5a'); R(x, 7, 10, 4, 1, '#a89c80'); },
    tea(x) { R(x, 1, 6, 6, 4, '#4a2e1a'); R(x, 1, 6, 6, 1, '#6a4428'); for (let i = 2; i < 6; i += 2) P(x, i, 8, '#2e1a0e'); R(x, 6, 7, 1, 3, '#2e1a0e'); for (let j = 0; j < 6; j++) R(x, 9 - (j >> 1), 2 + j, 1 + (j >> 1) * 2 - (j >> 2), 1, '#f4f4f0'); R(x, 7, 8, 5, 2, '#2848a8'); P(x, 9, 2, '#ffffff'); R(x, 10, 5, 1, 2, '#c8ccd0'); },
    goods(x) { R(x, 1, 3, 7, 5, '#b83a2a'); for (let i = 2; i < 8; i += 2) R(x, i, 3, 1, 5, '#d85a3a'); ell(x, 7, 5, 1, 2, '#8a2a1e'); R(x, 1, 7, 7, 1, '#7a2418'); R(x, 4, 8, 7, 3, '#7a5a2a'); line(x, 4, 9, 10, 9, '#5a3e1a'); R(x, 6, 8, 1, 3, '#c8a050'); P(x, 10, 8, '#9a7a3a'); },
    iron(x) { for (let j = 0; j < 3; j++) { R(x, 1 + j, 8 - j * 2, 9, 2, '#5a6270'); R(x, 1 + j, 8 - j * 2, 9, 1, '#8a929e'); P(x, 9 + j, 9 - j * 2, '#3a4048'); } R(x, 1, 10, 9, 1, '#2a2e34'); },
    tools(x) { line(x, 2, 10, 8, 2, '#8a6038'); R(x, 7, 1, 3, 2, '#9aa2ac'); P(x, 9, 3, '#6a727c'); line(x, 2, 3, 10, 9, '#c8ccd0'); line(x, 3, 3, 10, 8, '#8a929e'); R(x, 1, 2, 2, 2, '#6a4428'); for (let i = 4; i < 10; i += 2) P(x, i, 6 + ((i - 4) >> 1) + 1, '#5a626e'); },
    log(x) { for (const [a, b] of [[3, 8], [8, 8], [5.5, 4]]) { const X = Math.round(a), Y = b; ell(x, X, Y, 2, 2, '#8a6038'); ell(x, X, Y, 1, 1, '#c89a60'); P(x, X, Y, '#8a6038'); P(x, X - 1, Y - 2, '#b48a58'); } R(x, 1, 10, 10, 1, '#4a3020'); },
    board(x) { for (let j = 0; j < 3; j++) { line(x, 1, 9 - j * 3 + 2, 10, 2 - j * 0 + 6 - j * 3, '#c89a68', 2); line(x, 1, 10 - j * 3 + 2, 10, 9 - j * 3, '#8a6038'); } },
    brick(x) { for (let j = 0; j < 3; j++) for (let i = 0; i < 3 - (j === 2 ? 1 : 0); i++) { const X = 1 + i * 3 + (j & 1) + (j === 2 ? 1 : 0), Y = 8 - j * 2; R(x, X, Y, 3, 2, '#a04a32'); P(x, X, Y, '#c86a4a'); P(x, X + 2, Y + 1, '#6a2a1a'); } R(x, 1, 10, 10, 1, '#3a2a20'); },
    food(x) { R(x, 1, 1, 10, 1, '#5e3e24'); for (const X of [2, 6]) { R(x, X, 2, 3, 7, '#c85a3a'); R(x, X + 1, 2, 1, 7, '#e8a070'); P(x, X, 9, '#8a3a24'); P(x, X + 2, 9, '#8a3a24'); P(x, X + 1, 10, '#6a2a1a'); } R(x, 10, 2, 1, 4, '#8a6a40'); },
    fresh(x) { ell(x, 3, 8, 2, 2, '#9a7040'); P(x, 2, 7, '#b88a58'); P(x, 4, 9, '#6a4a28'); ell(x, 7, 7, 2, 2, '#e8e0e8'); R(x, 6, 4, 2, 2, '#4a8a3a'); P(x, 7, 9, '#a85a9a'); P(x, 8, 8, '#c88ab8'); for (const [a, b, c] of [[9, 9, '#c82838'], [10, 10, '#c82838'], [10, 8, '#3a4aa8'], [9, 10, '#3a4aa8']]) P(x, a, b, c); R(x, 1, 10, 10, 1, '#3a2a1a'); }
  };
  function good(g) { return get('good_' + g, () => { const [c, x] = cv(12, 12); (GOODFN[g] || GOODFN.goods)(x); return outline(c, 'rgba(0,0,0,.6)'); }); }

  /* ---------- город: клетки сетки 16x16 (без рамок, текстура с переносом — стыкуются без швов) ---------- */
  const CELLF = {
    W: (x, r, v) => {      // море у города
      R(x, 0, 0, 16, 16, '#1e3a5e'); dith4(x, 0, 0, 16, 16, '#24446a', v & 1);
      for (let i = 0; i < 5; i++) { const X = r() * 16 | 0, Y = r() * 16 | 0, w = 2 + (r() * 3 | 0); WR(x, X, Y, w, '#2e5478'); if (r() < .5) WR(x, X + 1, Y - 1, Math.max(1, w - 2), '#46688a'); }
    },
    K: (x, r, v) => {      // ручей / озеро
      R(x, 0, 0, 16, 16, '#2c5888'); dith4(x, 0, 0, 16, 16, '#3a6aa8', v & 1); dith4(x, 0, 1, 16, 15, '#325f96', (v + 1) & 1);
      for (let i = 0; i < 4; i++) WR(x, r() * 16 | 0, r() * 16 | 0, 3, '#4a7ab8');
      for (let i = 0; i < 2; i++) WP(x, r() * 16 | 0, r() * 16 | 0, '#6a96d0');
    },
    B: (x, r) => {         // берег, галька
      R(x, 0, 0, 16, 16, '#6e6a5e'); speck(x, r, 40, ['#625e54', '#7a766a', '#5a564c']);
      for (let i = 0; i < 13; i++) { const X = r() * 16 | 0, Y = r() * 16 | 0, c = ['#9a948a', '#8a8478', '#a8a296', '#7a7468', '#8e8a80'][r() * 5 | 0]; WP(x, X, Y, sh(c, 1.15)); WP(x, X + 1, Y, c); WP(x, X, Y + 1, c); WP(x, X + 1, Y + 1, sh(c, .72)); }
      for (let i = 0; i < 3; i++) { const X = r() * 16 | 0, Y = r() * 16 | 0; WP(x, X, Y, '#4a5230'); WP(x, X + 1, Y + 1, '#3e4628'); }
      for (let i = 0; i < 4; i++) WP(x, r() * 16 | 0, r() * 16 | 0, '#c4beb0');
    },
    L: (x, r) => {         // луг / земля
      R(x, 0, 0, 16, 16, '#5e7638'); speck(x, r, 50, ['#56702f', '#688440', '#526a2c', '#647c3a']);
      for (let i = 0; i < 6; i++) { const X = r() * 16 | 0, Y = r() * 16 | 0; WP(x, X, Y, '#7e9a48'); WP(x, X, Y + 1, '#48602a'); }
      for (let i = 0; i < 4; i++) { const X = r() * 16 | 0, Y = r() * 16 | 0; WP(x, X, Y, '#6a6040'); WP(x, X + 1, Y, '#5e5638'); }
      if (r() < .6) { const X = 1 + (r() * 14 | 0), Y = 2 + (r() * 12 | 0); P(x, X, Y - 1, '#d87aa8'); P(x, X, Y, '#b8487a'); P(x, X, Y + 1, '#3e5a28'); }
    },
    F: (x, r, v) => TP.forest(x, r, v),
    M: (x, r, v) => TP.marsh(x, r, v),
    R: (x, r, v) => {      // скала Кекур
      R(x, 0, 0, 16, 16, '#545c66'); speck(x, r, 40, ['#4c545e', '#5e6670', '#48505a']);
      const L = [[[4, 4, 3, 2], [11, 7, 3, 3], [5, 12, 4, 2]], [[10, 3, 4, 2], [4, 9, 3, 3], [12, 13, 3, 2]], [[7, 5, 5, 3], [3, 13, 2, 2], [12, 12, 3, 2]], [[4, 3, 3, 2], [12, 5, 3, 2], [8, 11, 5, 3]]][v];
      for (const [a, b, rx, ry] of L) { ell(x, a + 1, b + 1, rx, ry, '#3a4048'); ell(x, a, b, rx, ry, '#6a727e'); ell(x, a - 1, b - 1, Math.max(1, rx - 1), Math.max(0, ry - 1), '#808894'); P(x, a - rx + 1, b - ry + 1, '#a8b0ba'); P(x, a - rx + 2, b - ry, '#a8b0ba'); }
      for (let i = 0; i < 3; i++) { const X = 1 + (r() * 13 | 0), Y = 1 + (r() * 13 | 0); P(x, X, Y, '#30363e'); P(x, X + 1, Y + 1, '#30363e'); P(x, X + 1, Y + 2, '#3a4048'); }
      for (let i = 0; i < 5; i++) { const X = r() * 16 | 0, Y = r() * 16 | 0; WP(x, X, Y, '#4a5a3a'); WP(x, X + 1, Y, '#5a6a40'); }
      if (v === 2) spruce(x, 12, 9, 6, .38, TSPR);
    },
    S: (x, r, v) => {      // склон: уступы-террасы штрихом
      R(x, 0, 0, 16, 16, '#5a6c36'); speck(x, r, 40, ['#52642f', '#647640', '#56682f']);
      for (let k = 0; k < 3; k++) {
        const Y0 = 2 + k * 5 + (v & 1);
        for (let i = 0; i < 16; i++) { const y = Y0 + Math.round(Math.sin((i + k * 5 + v * 3) / 16 * Math.PI * 2) * .8); WP(x, i, y, '#7a8c48'); WP(x, i, y + 1, '#3e4a26'); if ((i + k) & 1) WP(x, i, y + 2, '#6a5a3a'); else if (hash(i, k, v) < .4) WP(x, i, y + 2, '#4a5a2c'); }
      }
      for (let i = 0; i < 3; i++) { const X = r() * 16 | 0, Y = r() * 16 | 0; WP(x, X, Y, '#8a8a80'); WP(x, X + 1, Y, '#5e5e58'); }
    },
    T: (x, r, v) => {      // земля колошенского селения за палисадом
      R(x, 0, 0, 16, 16, '#5e5842'); speck(x, r, 40, ['#565038', '#686248', '#5a6a3a', '#4e4a36']);
      for (let i = 0; i < 5; i++) { const X = r() * 16 | 0, Y = r() * 16 | 0; WP(x, X, Y, '#6a7a40'); WP(x, X, Y + 1, '#4a5a30'); }
      if (v === 0) { R(x, 3, 4, 12, 8, 'rgba(8,10,14,.3)'); plankHouse(x, 3, 3, 10, 0); P(x, 8, 2, SMOKE[1]); P(x, 9, 1, SMOKE[0]); P(x, 9, 0, SMOKE[2]); }
      else if (v === 1) { R(x, 3, 7, 10, 8, 'rgba(8,10,14,.3)'); plankHouse(x, 3, 6, 8, 0); canoe(x, 2, 14, 10); }
      else if (v === 2) {
        R(x, 2, 2, 1, 5, '#5e3e24'); R(x, 9, 2, 1, 5, '#4a3020'); R(x, 2, 2, 8, 1, '#8a6038'); for (let i = 3; i < 9; i++) { P(x, i, 3, i & 1 ? '#c85a3a' : '#e0884a'); if (i & 1) P(x, i, 4, '#a84a30'); }
        for (const [a, b] of [[9, 10], [11, 9], [13, 10], [13, 12], [11, 13], [9, 12]]) { P(x, a, b, '#8a8478'); }
        P(x, 11, 11, '#e86a20'); P(x, 11, 10, '#f8c040'); P(x, 12, 11, '#c84a1a'); P(x, 10, 11, '#f8a040');
        for (const [a, b, c] of [[11, 8, 0], [12, 7, 1], [12, 6, 1], [13, 5, 2]]) P(x, a, b, SMOKE[c]);
      } else {
        canoe(x, 2, 6, 12); R(x, 3, 8, 1, 2, '#4a3020'); R(x, 11, 8, 1, 2, '#4a3020');
        R(x, 10, 11, 4, 3, '#6a4a2a'); for (let j = 11; j < 14; j++) { P(x, 10, j, '#c89a60'); P(x, 12, j, '#c89a60'); }
      }
    },
    X: (x, r, v) => {      // не открыто: старая карта-бумага, штрих и надпись
      R(x, 0, 0, 16, 16, '#d8c8a0'); speck(x, r, 34, ['#cfbe94', '#e2d4ae', '#c8b68a']);
      for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) if (((i + j) & 3) === 0 && hash(i, j, v + 9) < .5) P(x, i, j, '#bca67a');
      const ink = '#6a5034', Y = 6 + (v & 1) * 3, n = v & 2 ? 9 : 12;
      for (let i = 0; i < n; i++) { const X = 2 + i; if (hash(X, Y, v) < .22) continue; P(x, X, Y, ink); if (hash(X, Y, 3) < .35) P(x, X, Y - 1, ink); if (hash(X, Y, 5) < .15) { P(x, X, Y - 2, ink); } if (hash(X, Y, 7) < .12) P(x, X, Y + 1, ink); }
      if (v === 3) { P(x, 4, 13, '#8a6a48'); P(x, 5, 12, '#8a6a48'); P(x, 6, 13, '#8a6a48'); P(x, 7, 12, '#8a6a48'); }
    },
    C: (x, r, v) => {      // вырубка: пни, щепа
      R(x, 0, 0, 16, 16, '#64703a'); speck(x, r, 44, ['#5a6634', '#6e7a42', '#6a6040', '#5e6a36']);
      for (let i = 0; i < 6; i++) WP(x, r() * 16 | 0, r() * 16 | 0, r() < .5 ? '#b4986a' : '#c8ae80');
      const L = [[[4, 4], [11, 8], [6, 12]], [[10, 3], [3, 9], [12, 13]], [[5, 5], [12, 4], [9, 11]], [[3, 3], [9, 7], [13, 12], [4, 12]]][v];
      for (const [X, Y] of L) { P(x, X - 2, Y + 1, '#4a3020'); P(x, X + 2, Y + 1, '#3a2618'); R(x, X - 1, Y, 3, 2, '#6a4628'); R(x, X - 1, Y - 1, 3, 1, '#c8a070'); P(x, X, Y - 1, '#a07a4a'); P(x, X + 1, Y, '#4a3020'); P(x, X + 1, Y + 1, '#3a2618'); }
      if (v === 1) { R(x, 6, 6, 6, 1, '#8a6038'); R(x, 6, 7, 6, 1, '#5e3e24'); P(x, 12, 6, '#c89a60'); P(x, 12, 7, '#a07040'); }
      if (v === 2) { for (const [a, b] of [[2, 11], [3, 10], [4, 11], [3, 12]]) P(x, a, b, '#5e4a30'); }
    }
  };
  function cell(k, i = 0) {
    const v = i & 3;
    return get(`cell_${k}_${v}`, () => { const [c, x] = cv(16, 16); (CELLF[k] || CELLF.L)(x, rng(String(k).charCodeAt(0) * 131 + v * 17 + 3), v); return c; });
  }

  /* ---------- город: здания ----------
     ART.bld(t, state=0, lvl=1) → холст (w*16)×(h*16) по таблице BSZ, фон прозрачный (видна клетка под зданием).
     state: 0 работает (жёлтые окна, дым), 1 стоит без работников (окна заколочены крестом, дыма нет), 2 гниёт (латки, провал крыши). */
  const BSZ = {
    izba: [1, 1], banya: [1, 1], church: [1, 1], sklad: [1, 1], pristan: [1, 1], ryb: [1, 1], ogorod: [1, 1], lesop: [1, 1],
    kuzn: [1, 1], lavka: [1, 1], blok: [1, 1], skot: [2, 1], shkola: [1, 1], kazarma: [2, 1], verf: [2, 2], kirp: [1, 1],
    batar: [1, 1], liteyn: [2, 1], lazaret: [1, 1], kontora: [2, 1], solovar: [1, 1], pozhar: [1, 1], observ: [1, 1], klub: [2, 1],
    bibl: [1, 1], sud: [1, 1], lednik: [2, 1], ugol: [2, 1], konserv: [2, 2], telegraf: [1, 1], elektro: [2, 1], radio: [1, 1],
    nardom: [2, 1], chainaya: [1, 1], pashnya: [2, 2], dom: [2, 2]
  };
  const LVL = { izba: 5, church: 3, lazaret: 3 };
  let ST = 0;                                   // состояние текущего рисуемого здания
  const SHD = 'rgba(8,14,22,.32)', BOARD = '#dcc08a', TRIM = '#e8e0c8';
  function fade(c) { const n = parseInt(c.slice(1), 16), a = [n >> 16, n >> 8 & 255, n & 255], m = (a[0] + a[1] + a[2]) / 3; return '#' + a.map(q => Math.round((q + m) / 2 * .88).toString(16).padStart(2, '0')).join(''); }
  function yard(x, X, Y, w, h, c = '#6a5e44') {            // утоптанная земля под домом, края в дизеринг
    R(x, X + 1, Y + 1, w - 2, h - 2, c); dith(x, X, Y, w, h, c);
    for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const q = hash(X + i, Y + j, 5); if (q < .08) P(x, X + i, Y + j, sh(c, 1.18)); else if (q < .14) P(x, X + i, Y + j, sh(c, .84)); }
  }
  function water(x, X, Y, w, h, s = 1) {
    R(x, X, Y, w, h, '#1e3a5e'); dith4(x, X, Y, w, h, '#24446a', s & 1);
    for (let i = 0; i < w * h / 40; i++) { const a = X + (hash(i, s, 1) * (w - 3) | 0), b = Y + (hash(i, s, 2) * h | 0); R(x, a, b, 3, 1, '#2e5478'); if (i & 1) P(x, a + 1, b - 1 < Y ? b : b - 1, '#46688a'); }
  }
  function walls(x, X, Y, w, h, kind = 'log', col) {
    const d = ST === 2;
    if (kind === 'log') {
      const a = d ? '#8a8070' : '#a8743e', b = d ? '#625a4c' : '#7e5228', e = d ? '#a89e8a' : '#c89a60';
      for (let j = 0; j < h; j++) { R(x, X, Y + j, w, 1, j & 1 ? b : a); if (!(j & 1)) { P(x, X - 1, Y + j, e); P(x, X + w, Y + j, sh(e, .7)); } }
      R(x, X + w - 1, Y, 1, h, sh(b, .8));
    } else if (kind === 'plank') {                                   // тёс стоймя, некрашеный
      const a = d ? '#7a7466' : '#8e6c48';
      R(x, X, Y, w, h, a); for (let i = X + 1; i < X + w; i += 2) R(x, i, Y, 1, h, sh(a, .84)); R(x, X + w - 1, Y, 1, h, sh(a, .7));
    } else if (kind === 'paint') {                                   // крашеная обшивка внахлёст
      const a = d ? fade(col) : col;
      R(x, X, Y, w, h, a); for (let j = Y + 1; j < Y + h; j += 2) R(x, X, j, w, 1, sh(a, .88)); R(x, X + w - 1, Y, 1, h, sh(a, .74)); P(x, X, Y, sh(a, 1.12));
      if (d) for (let k = 0; k < w * h / 14; k++) P(x, X + (hash(k, X, Y) * w | 0), Y + (hash(Y, k, X) * h | 0), '#7a6e5c');
    } else if (kind === 'stone') {                                   // серо-жёлтый тёсаный камень
      const a = col || '#b8ac8c', m = sh(a, .76);
      R(x, X, Y, w, h, a);
      for (let j = 0; j < h; j++) { if (j % 3 === 2) R(x, X, Y + j, w, 1, m); else for (let i = (j / 3 | 0) % 2 * 2; i < w; i += 4) P(x, X + i, Y + j, m); }
      R(x, X + w - 1, Y, 1, h, sh(a, .7)); R(x, X, Y, w, 1, sh(a, 1.1));
      if (d) { line(x, X + 2, Y + 1, X + 4, Y + h - 2, '#4a4438'); for (let k = 0; k < w; k += 3) P(x, X + k, Y + h - 1, '#5a6a38'); }
    } else if (kind === 'brick') {
      const a = col || (d ? '#7a4a3a' : '#9a4a32'), m = sh(a, .7);
      R(x, X, Y, w, h, a);
      for (let j = 0; j < h; j++) { if (j & 1) R(x, X, Y + j, w, 1, m); else for (let i = (j >> 1) % 2 * 2; i < w; i += 4) P(x, X + i, Y + j, m); }
      R(x, X + w - 1, Y, 1, h, sh(a, .68));
      if (d) for (let k = 0; k < 4; k++) P(x, X + (hash(k, X) * w | 0), Y + (hash(X, k) * h | 0), '#5a6a38');
    }
    R(x, X, Y, w, 1, 'rgba(10,6,2,.28)');                         // тень под свесом
  }
  function roof(x, X, Y, w, h, rc, kind = 'g') {
    rc = ST === 2 ? fade(rc) : rc;
    if (kind === 'e') {                                               // щипец к зрителю: конёк вдоль взгляда
      const m = X + (w >> 1), lt = sh(rc, 1.18), dk = sh(rc, .8);
      for (let j = 0; j < h; j++) { R(x, X - 1, Y + j, m - X + 1, 1, lt); R(x, m, Y + j, X + w - m + 1, 1, dk); P(x, m - 1, Y + j, sh(rc, 1.34)); if (j % 2) { P(x, X, Y + j, rc); P(x, X + w - 1, Y + j, sh(dk, .85)); } }
      return m;
    }
    for (let j = 0; j < h; j++) {
      const ins = kind === 'h' && j === 0 ? 1 : 0, xs = X - 1 + ins, ww = w + 2 - ins * 2;
      const c = j === 0 ? sh(rc, 1.12) : j === 1 ? sh(rc, 1.3) : j === h - 1 ? sh(rc, .62) : rc;
      R(x, xs, Y + j, ww, 1, c);
      if (j > 1 && j < h - 1) for (let i = xs + 1; i < xs + ww - 1; i += 2) P(x, i, Y + j, sh(rc, .88));
      P(x, xs + ww - 1, Y + j, sh(c, .76));
      if (kind === 'h' && j > 0 && j < h - 1) { P(x, X - 1, Y + j, sh(rc, 1.22)); P(x, X + w, Y + j, sh(rc, .66)); }
    }
  }
  function gable(x, X, Y, w, g, rc) {                                // треугольник фронтона под щипцовой крышей
    rc = ST === 2 ? fade(rc) : rc;
    const m = X + (w >> 1), lt = sh(rc, 1.18), dk = sh(rc, .8);
    for (let j = 0; j < g; j++) {
      const a = m - 1 - j, b = m + j;
      if (a > X - 1) R(x, X - 1, Y + j, a - X + 1, 1, lt);
      if (b < X + w) R(x, b + 1, Y + j, X + w - b, 1, dk);
      if (a >= X - 1) P(x, a, Y + j, '#d0b080'); if (b <= X + w) P(x, b, Y + j, '#8a6a48');
    }
  }
  function win(x, X, Y, w = 2, h = 2, trim) {
    if (trim) { const t = ST === 2 ? fade(trim) : trim; R(x, X, Y - 1, w, 1, t); R(x, X, Y + h, w, 1, sh(t, .82)); }
    if (ST === 0) {
      R(x, X, Y, w, h, K.win); P(x, X + w - 1, Y + h - 1, '#d8a830');
      if (w >= 3) R(x, X + (w >> 1), Y, 1, h, '#5a4026'); if (h >= 3) R(x, X, Y + (h >> 1), w, 1, '#5a4026');
    } else if (ST === 1) {
      R(x, X, Y, w, h, '#241e1a');                                  // заколочено крестом
      if (w >= 3 && h >= 3) { line(x, X, Y, X + w - 1, Y + h - 1, BOARD); line(x, X + w - 1, Y, X, Y + h - 1, BOARD); }
      else { line(x, X, Y, X + w - 1, Y + h - 1, BOARD); P(x, X - 1, Y - 1, BOARD); P(x, X + w, Y - 1, BOARD); P(x, X - 1, Y + h, BOARD); P(x, X + w, Y + h, BOARD); }
    } else {
      R(x, X, Y, w, h, '#16120e'); P(x, X, Y, '#5a6a7a'); line(x, X - 1, Y + h - 1, X + w, Y, '#7a6e5a');
    }
  }
  function doorw(x, X, Y, h = 3, w = 2) {
    if (ST === 2) { R(x, X, Y, w, h, '#140e0a'); R(x, X - 1, Y + 1, 1, h - 1, '#6e6658'); return; }
    R(x, X, Y, w, h, '#4a3020'); P(x, X, Y, '#6a4830'); P(x, X + w - 1, Y + (h >> 1), K.gold);
    if (ST === 1) R(x, X - 1, Y + (h >> 1), w + 2, 1, BOARD);
  }
  function chimney(x, X, Y, h = 2, n = 4) {
    if (ST === 2) { P(x, X, Y + h - 1, '#6a4a3a'); return; }
    R(x, X, Y, 1, h, '#8a4a3a'); P(x, X, Y, '#5a3a30');
    if (ST === 0) smoke(X, Y - 1, n);
  }
  function rot(x, X, Y, w, h) {                                      // провал крыши, латки, бурьян
    if (ST !== 2) return;
    const hx = X + 1 + ((w * 7 + Y * 3) % Math.max(1, w - 4)), hy = Y + Math.max(1, (h >> 1) - 1);
    R(x, hx, hy, 3, 2, '#1a120c'); P(x, hx + 3, hy, '#1a120c'); P(x, hx + 1, hy + 2 < Y + h ? hy + 2 : hy + 1, '#1a120c');
    P(x, hx + 1, hy, '#7a6040'); P(x, hx + 2, hy + 1, '#7a6040');
    R(x, X + w - 4, Y + h - 2, 2, 1, '#a89470'); R(x, X + 1, Y + 1, 2, 1, '#6e7a4a'); P(x, X + w - 2, Y + 1, '#6e7a4a');
  }
  function weeds(x, X, Y, w) { if (ST === 2) for (let i = 0; i < w; i++) if (hash(X + i, Y, 9) < .45) { P(x, X + i, Y, '#5a6a38'); if (hash(i, Y, 3) < .4) P(x, X + i, Y - 1, '#6e7e44'); } }
  /* дом: o = { X, Y, w, rh, wh, wall, wc, rc, ridge g|e|h, wins:[dx], wy, ww, whh, trim, door, dh, dw, chim:[dx], base, sw } */
  function house(x, o) {
    const { X, Y, w, rh = 4, wh = 5, wall = 'log', wc, rc = '#7a6a54', ridge = 'g', wins = [], wy = 1, ww = 2, whh = 2, trim, door = -1, dh = 3, dw = 2, chim = [], base = 1 } = o;
    const wt = Y + rh, bot = wt + wh;
    R(x, X + w, Y + 1, o.sw || 2, bot - Y + base - 1, SHD); R(x, X + 1, bot + base, w + (o.sw || 2) - 1, 1, SHD);
    walls(x, X, wt, w, wh, wall, wc);
    if (base) R(x, X, bot, w, 1, wall === 'stone' || wall === 'brick' ? '#5a5650' : ST === 2 ? '#3e3a34' : '#4a3a2a');
    if (ridge === 'e') { roof(x, X, Y, w, rh, rc, 'e'); gable(x, X, wt, w, Math.min(w >> 1, wh - 1), rc); }
    else roof(x, X, Y, w, rh, rc, ridge);
    for (const d of wins) win(x, X + d, wt + wy, ww, whh, trim);
    if (door >= 0) doorw(x, X + door, bot - dh, dh, dw);
    for (const d of chim) chimney(x, X + d, Y - 1);
    if (ridge !== 'e') rot(x, X, Y, w, rh); else if (ST === 2) { R(x, X + 1, Y + 1, 2, 2, '#1a120c'); P(x, X + 1, Y + 1, '#7a6040'); }
    weeds(x, X, bot, w);
    return wt;
  }
  function woodpile(x, X, Y, h = 4) { R(x, X, Y, 2, h, ST === 2 ? '#5a5246' : '#6a4a2a'); for (let j = 0; j < h; j++) P(x, X + (j & 1), Y + j, ST === 2 ? '#8a8270' : '#c89a60'); R(x, X + 2, Y + 1, 1, h, SHD); }
  function crate(x, X, Y) { R(x, X, Y, 3, 3, '#a07a4a'); P(x, X, Y, '#c89a60'); R(x, X + 2, Y, 1, 3, '#6a4a2a'); P(x, X + 1, Y + 1, '#6a4a2a'); R(x, X + 3, Y + 1, 1, 3, SHD); }
  function barrel(x, X, Y, c = '#7a5230') { R(x, X, Y, 2, 3, c); R(x, X, Y + 1, 2, 1, '#3a2a1a'); P(x, X, Y, sh(c, 1.35)); P(x, X + 1, Y + 2, sh(c, .7)); R(x, X + 2, Y + 1, 1, 2, SHD); }
  function onion(x, cx, Y, col) { P(x, cx, Y, K.gold); R(x, cx - 1, Y + 1, 3, 1, col); R(x, cx - 2, Y + 2, 5, 2, col); P(x, cx - 2, Y + 2, sh(col, 1.4)); P(x, cx - 1, Y + 1, sh(col, 1.4)); R(x, cx + 1, Y + 2, 2, 2, sh(col, .7)); R(x, cx - 1, Y + 4, 3, 1, sh(col, .8)); }
  function cross(x, cx, Y) { R(x, cx, Y, 1, 4, K.gold); R(x, cx - 1, Y + 1, 3, 1, K.gold); P(x, cx + 1, Y + 3, '#a07820'); }
  function gate(x, X, Y, w, h) {
    if (ST === 0) { R(x, X, Y, w, h, '#1e140c'); ell(x, X + (w >> 1), Y + h - 2, 1, 1, '#c8b890'); R(x, X - 1, Y, 1, h, '#8a6038'); R(x, X + w, Y, 1, h, '#6a4628'); }
    else if (ST === 1) { R(x, X, Y, w, h, '#6e4a2a'); R(x, X + (w >> 1), Y, 1, h, '#4a3018'); line(x, X, Y + h - 1, X + w - 1, Y, '#4a3018'); R(x, X - 1, Y + (h >> 1), w + 2, 1, BOARD); }
    else { R(x, X, Y, w, h, '#140e0a'); R(x, X, Y, w >> 1, h, '#5a5246'); line(x, X, Y + h - 1, X + (w >> 1) - 1, Y, '#3e3a34'); }
  }
  function cow(x, X, Y, c1, c2) { R(x, X, Y, 5, 3, c1); P(x, X + 1, Y, c2); P(x, X + 3, Y + 1, c2); P(x, X + 2, Y + 2, c2); R(x, X + 5, Y - 1, 2, 2, c1); P(x, X + 6, Y, '#1a1410'); P(x, X + 5, Y - 2, '#e8e0c8'); P(x, X + 6, Y - 2, '#e8e0c8'); P(x, X, Y + 3, '#2a2018'); P(x, X + 4, Y + 3, '#2a2018'); P(x, X - 1, Y + 1, c1); R(x, X + 1, Y + 3, 4, 1, SHD); }
  function fence(x, X, Y, w, h) {
    const c = ST === 2 ? '#7a7262' : '#9a7a52', d = ST === 2 ? '#4e4a40' : '#5e4428';
    for (let i = 0; i < w; i++) { if (ST === 2 && hash(X + i, Y, 4) < .3) continue; P(x, X + i, Y, c); P(x, X + i, Y + h - 1, c); }
    for (let j = 0; j < h; j++) { if (ST === 2 && hash(X, Y + j, 6) < .3) continue; P(x, X, Y + j, c); P(x, X + w - 1, Y + j, d); }
    for (let i = 0; i < w; i += 4) { P(x, X + i, Y, d); P(x, X + i, Y + h - 1, d); }
  }
  function smk(x, X, Y, n, dark) {          // дым сразу (для зданий без обводки)
    const S = dark ? ['#6a6a6e', '#8a8a8e', '#aaaaae'] : SMOKE;
    for (let k = 0; k < n; k++) { const dx = (k >> 1) + (k > 4 ? 1 : 0); P(x, X + dx, Y - k, S[Math.min(2, k >> 1)]); if (k === 2 || k === 4) P(x, X + dx - 1, Y - k, S[2]); }
  }
  function portico(x, X, Y, w, h, n = 4) {                         // фронтон и колонны (собрание, суд, больница)
    const wc = ST === 2 ? '#a8a294' : '#ece6d4', sd = sh(wc, .76), ph = Math.max(1, Math.min(3, w >> 2)), m = X + w / 2;
    R(x, X + w, Y + 1, 1, h, SHD);
    for (let j = 0; j < ph; j++) { const hw = Math.round((j + 1) * (w / 2) / ph); R(x, Math.round(m - hw), Y + j, hw * 2, 1, wc); P(x, Math.round(m + hw) - 1, Y + j, sd); }
    R(x, X, Y + ph, w, 1, sd);
    R(x, X + 1, Y + ph + 1, w - 2, h - ph - 1, ST === 0 ? '#7a5c3c' : '#3a302a');
    if (ST === 0) R(x, Math.round(m) - 1, Y + h - 3, 2, 3, K.win);
    for (let k = 0; k < n; k++) { const cx = X + Math.round(k * (w - 1) / (n - 1)); R(x, cx, Y + ph + 1, 1, h - ph - 1, wc); if (ST === 2 && k === 1) R(x, cx, Y + ph + 1, 1, 2, '#3a302a'); }
    R(x, X - 1, Y + h, w + 2, 1, sh(wc, .82));
    return Y + ph;
  }
  const BF = {
    izba(x, l) {
      if (l <= 1) { yard(x, 1, 7, 14, 9); house(x, { X: 3, Y: 4, w: 9, rh: 4, wh: 5, rc: '#7a6a54', wins: [5], door: 1, dh: 3, chim: [6] }); woodpile(x, 13, 9); }
      else if (l === 2) { yard(x, 0, 7, 16, 9); house(x, { X: 6, Y: 3, w: 9, rh: 4, wh: 6, rc: '#7a6a54', wins: [1, 5], trim: TRIM, chim: [6] }); house(x, { X: 1, Y: 6, w: 5, rh: 3, wh: 4, wall: 'plank', rc: '#6e6052', door: 2, dh: 3, sw: 1 }); }
      else if (l === 3) { yard(x, 0, 8, 16, 8); house(x, { X: 1, Y: 5, w: 14, rh: 4, wh: 6, wall: 'paint', wc: '#b89a5a', rc: '#6e6052', wins: [1, 4, 10], trim: TRIM, door: 7, dh: 3, chim: [12] }); house(x, { X: 5, Y: 1, w: 6, rh: 3, wh: 3, wall: 'paint', wc: '#c4a868', rc: '#7a6a54', ridge: 'e', wins: [2], whh: 1, base: 0, sw: 1 }); }
      else if (l === 4) { yard(x, 0, 8, 16, 8, '#7a7260'); const wt = house(x, { X: 1, Y: 1, w: 14, rh: 4, wh: 10, wall: 'stone', wc: '#bcae8a', rc: '#3e6a56', ridge: 'h', wins: [1, 4, 9, 12], trim: '#e8e0cc', door: 6, dh: 3, chim: [2, 11] }); R(x, 1, wt + 4, 14, 1, '#d8ccaa'); for (const d of [1, 4, 9, 12]) win(x, 1 + d, wt + 6, 2, 2, '#e8e0cc'); }
      else { yard(x, 0, 7, 16, 9, '#5e5848'); const wt = house(x, { X: 0, Y: 2, w: 16, rh: 4, wh: 9, wall: 'plank', rc: '#4a4440', wins: [1, 4, 10, 13], door: 7, dh: 3, chim: [3, 12] }); R(x, 0, wt + 4, 16, 1, '#5a4a38'); for (const d of [1, 4, 10, 13]) win(x, d, wt + 5, 2, 2); }
    },
    banya(x) {
      yard(x, 2, 8, 13, 8); house(x, { X: 4, Y: 5, w: 8, rh: 3, wh: 6, rc: '#5e5446', ridge: 'e', door: 3, dh: 3 }); woodpile(x, 13, 9);
      R(x, 2, 12, 2, 2, '#8a6a40'); P(x, 2, 12, '#6a96d0'); P(x, 3, 12, '#a8c4e0');
      if (ST === 0) { smoke(8, 4, 6); smoke(6, 5, 3); }
    },
    church(x, l) {
      const dm = ST === 2 ? '#5a6058' : '#3e6a56';
      if (l <= 1) { yard(x, 3, 9, 11, 7); house(x, { X: 5, Y: 7, w: 7, rh: 3, wh: 5, rc: '#5e5446', ridge: 'e', door: 2, dh: 3 }); cross(x, 8, 0); onion(x, 8, 3, dm); }
      else if (l === 2) {
        yard(x, 0, 10, 16, 6); house(x, { X: 1, Y: 9, w: 15, rh: 3, wh: 3, rc: '#5e5446', wins: [2, 11], whh: 1, door: 6, dh: 3, dw: 3 });
        walls(x, 5, 9, 7, 2, 'log'); R(x, 12, 9, 1, 2, SHD);
        const rc = ST === 2 ? fade('#6e6052') : '#6e6052';
        for (let j = 0; j < 5; j++) { const y = 4 + j; R(x, 8 - j, y, j, 1, sh(rc, j % 2 ? 1.12 : 1.22)); R(x, 8, y, j + 1, 1, sh(rc, j % 2 ? .72 : .8)); P(x, 8, y, sh(rc, 1.35)); }
        R(x, 4, 8, 9, 1, sh(rc, .6));
        if (ST === 2) { P(x, 9, 6, '#1a120c'); P(x, 10, 7, '#1a120c'); P(x, 9, 7, '#7a6040'); }
        R(x, 7, 3, 3, 1, dm); P(x, 7, 3, sh(dm, 1.4)); P(x, 8, 0, K.gold); R(x, 7, 1, 3, 1, K.gold); P(x, 8, 2, K.gold);
      } else {
        const wc = '#d4ccb4';
        yard(x, 0, 9, 16, 7, '#6a6250');
        house(x, { X: 6, Y: 7, w: 10, rh: 3, wh: 5, wall: 'paint', wc, rc: '#2e5a48', ridge: 'h', wins: [1, 4, 7], whh: 2, sw: 1 });
        walls(x, 9, 5, 4, 3, 'paint', wc); onion(x, 11, 1, dm); P(x, 11, 0, K.gold);
        walls(x, 1, 7, 5, 8, 'paint', wc); R(x, 1, 15, 5, 1, '#5a5650'); doorw(x, 2, 12, 3);
        R(x, 2, 7, 3, 2, '#2a2620'); P(x, ST === 2 ? 2 : 3, 8, ST === 2 ? '#6a5a30' : K.gold);
        const sp = ST === 2 ? fade('#2e5a48') : '#2e5a48';
        for (let j = 0; j < 5; j++) { const hw = j >> 1, y = 2 + j; R(x, 3 - hw, y, hw + 1, 1, sh(sp, 1.3)); R(x, 4, y, hw, 1, sh(sp, .75)); }
        R(x, 0, 6, 7, 1, sh(sp, .7)); P(x, 3, 0, K.gold); R(x, 2, 1, 3, 1, K.gold);
        if (ST === 2) { P(x, 10, 8, '#1a120c'); P(x, 11, 8, '#1a120c'); P(x, 4, 4, '#1a120c'); }
      }
    },
    sklad(x) {
      yard(x, 0, 7, 16, 9); const wt = house(x, { X: 1, Y: 3, w: 14, rh: 5, wh: 6, rc: '#5e5446' });
      gate(x, 6, wt + 2, 4, 4); if (ST < 2) { R(x, 4, 4, 2, 1, '#2a2018'); P(x, 5, 4, '#4a3a2a'); }
      if (ST === 0) { crate(x, 11, 12); barrel(x, 2, 12); P(x, 13, 11, '#c8b890'); } else if (ST === 1) crate(x, 12, 12);
    },
    pristan(x) {
      water(x, 0, 0, 16, 16, 7);
      const pl = ST === 2 ? '#7a7262' : '#9a7a52', pd = ST === 2 ? '#4e4a40' : '#6a5034';
      R(x, 12, 1, 1, 8, 'rgba(6,12,20,.45)'); R(x, 6, 0, 6, 9, pl); for (let j = 1; j < 9; j += 2) R(x, 6, j, 6, 1, pd); R(x, 6, 0, 1, 9, sh(pl, 1.15));
      R(x, 2, 13, 14, 1, 'rgba(6,12,20,.45)'); R(x, 1, 8, 14, 4, pl); for (let i = 2; i < 15; i += 2) R(x, i, 8, 1, 4, pd); R(x, 1, 12, 14, 1, '#3a2a1a');
      for (const X of [1, 5, 10, 14]) { if (ST === 2 && X === 10) continue; R(x, X, 13, 1, 2, '#2a1e14'); P(x, X, 15, '#2e5478'); }
      P(x, 2, 9, '#2a2a2a'); P(x, 14, 9, '#2a2a2a');
      if (ST === 0) {
        R(x, 2, 2, 3, 5, '#6a4a2a'); P(x, 3, 1, '#6a4a2a'); P(x, 3, 7, '#4a3020'); R(x, 3, 3, 1, 3, '#a07040'); P(x, 3, 4, '#4a3020'); R(x, 5, 3, 1, 4, 'rgba(6,12,20,.4)'); line(x, 4, 2, 6, 3, '#c8b890');
        crate(x, 11, 8); barrel(x, 8, 9); P(x, 4, 9, '#c8b890');
      } else if (ST === 1) crate(x, 11, 8);
      else { R(x, 7, 3, 3, 1, '#1e3a5e'); R(x, 8, 6, 2, 1, '#1e3a5e'); R(x, 3, 9, 2, 2, '#1e3a5e'); R(x, 12, 10, 2, 2, '#24446a'); }
    },
    ryb(x) {
      yard(x, 0, 1, 16, 15, '#6a6450');
      const rk = (X, Y, w) => {
        if (ST === 2) { R(x, X, Y + 2, 1, 4, '#4e4a40'); line(x, X, Y + 2, X + w - 1, Y + 5, '#6e6658'); R(x, X + w - 1, Y + 5, 1, 1, '#4e4a40'); return; }
        R(x, X + 1, Y + 6, w, 1, SHD); R(x, X, Y, 1, 6, '#5e3e24'); R(x, X + w - 1, Y, 1, 6, '#4a3020'); R(x, X, Y, w, 1, '#8a6038');
        if (ST === 0) for (let i = X + 1; i < X + w - 1; i++) { const c = i & 1 ? '#c85a3a' : '#e0884a'; P(x, i, Y + 1, c); P(x, i, Y + 2, sh(c, .82)); if (i % 3 === 0) P(x, i, Y + 3, sh(c, .7)); }
      };
      rk(1, 1, 7); rk(8, 3, 7);
      const hc = ST === 2 ? '#5a5246' : '#5e4a36';
      ell(x, 6, 12, 4, 1, hc); R(x, 3, 12, 7, 1, sh(hc, .65)); R(x, 4, 11, 4, 1, sh(hc, 1.3)); R(x, 4, 14, 7, 1, SHD);
      barrel(x, 12, 11, ST === 2 ? '#5e5648' : '#7a5230'); if (ST === 0) { P(x, 12, 10, '#d8dce0'); P(x, 13, 10, '#a8b0b8'); P(x, 14, 13, '#c85a3a'); }
    },
    ogorod(x) {
      R(x, 1, 1, 14, 14, ST === 2 ? '#5a5a3a' : '#5a4630');
      for (let j = 3; j < 14; j += 3) {
        R(x, 2, j + 1, 12, 1, ST === 2 ? '#4e5030' : '#3e3020');
        for (let i = 2; i < 14; i += 2) {
          if (ST === 0) { P(x, i, j, '#4e8236'); P(x, i + 1, j, '#3a6a2a'); P(x, i, j - 1, '#6aa046'); if (hash(i, j) < .2) P(x, i + 1, j - 1, '#e0d8f0'); }
          else if (ST === 1) { if (hash(i, j, 1) < .45) P(x, i, j, '#6a7a3a'); }
          else { P(x, i, j, '#6a7a40'); P(x, i + 1, j - 1, '#5a6a38'); if (hash(i, j, 2) < .5) P(x, i, j - 1, '#8a8a50'); }
        }
      }
      fence(x, 0, 0, 16, 16);
      if (ST === 0) { R(x, 13, 2, 1, 4, '#5e3e24'); R(x, 12, 3, 3, 1, '#8a3a2a'); P(x, 13, 2, '#d8c8a0'); P(x, 13, 1, '#5e4a30'); }
    },
    lesop(x) {
      yard(x, 0, 3, 16, 13, '#7a6a4c');
      if (ST !== 2) { dith(x, 1, 12, 7, 3, '#d8c088'); P(x, 4, 13, '#e8d098'); }
      R(x, 4, 7, 8, 5, 'rgba(12,8,4,.5)'); R(x, 3, 6, 1, 7, '#5e4028'); R(x, 12, 6, 1, 7, '#4a3020'); R(x, 13, 7, 1, 6, SHD);
      roof(x, 3, 3, 10, 4, '#6e6052'); rot(x, 3, 3, 10, 4);
      R(x, 6, 7, 4, 1, '#6a4a2a'); R(x, 7, 7, 1, 5, ST === 0 ? '#d8e0e8' : '#8a929e'); R(x, 9, 7, 1, 5, '#6a4a2a');
      R(x, 4, 10, 8, 2, ST === 2 ? '#6e6658' : '#8a6038'); P(x, 4, 10, ST === 2 ? '#9a9282' : '#c89a60'); P(x, 4, 11, '#a07040');
      for (let j = 0; j < 3; j++) for (let i = 0; i < 3 - (j === 2 ? 1 : 0); i++) { const X = 10 + i * 2 + (j === 2 ? 1 : 0), Y = 14 - j * 2; R(x, X, Y, 2, 2, ST === 2 ? '#6e6658' : '#7a5230'); P(x, X, Y, ST === 2 ? '#9a9282' : '#c89a60'); }
      R(x, 0, 12, 3, 3, ST === 2 ? '#8a8272' : '#c8a070'); R(x, 0, 13, 3, 1, '#9a7a50'); R(x, 3, 13, 1, 2, SHD);
    },
    kuzn(x) {
      yard(x, 0, 8, 16, 8, '#5a5248');
      const wt = house(x, { X: 2, Y: 6, w: 10, rh: 3, wh: 5, wall: 'stone', wc: '#8a8478', rc: '#4a4440' });
      R(x, 11, 4, 1, 5, SHD); R(x, 9, 3, 2, 5, '#6a6e74'); R(x, 9, 3, 2, 1, '#4a4e54'); P(x, 9, 4, '#8a8e94');
      if (ST === 0) { smk(x, 9, 2, 5, 1); R(x, 4, wt + 1, 3, 4, '#c84a18'); R(x, 5, wt + 2, 1, 2, '#f8c040'); P(x, 4, wt + 3, '#f8a040'); dith(x, 3, wt + 5, 5, 1, '#c87a3a'); }
      else doorw(x, 4, wt + 1, 4, 3);
      R(x, 12, 12, 3, 3, ST === 2 ? '#5a4a3a' : '#6a4628'); R(x, 12, 11, 3, 1, '#4a4e56'); P(x, 15, 11, '#4a4e56'); P(x, 12, 11, '#9aa2ac'); R(x, 13, 12, 1, 1, '#3a3e46');
      if (ST === 0) { P(x, 9, wt + 3, '#f8e070'); }
    },
    lavka(x) {
      yard(x, 0, 7, 16, 9);
      const wt = house(x, { X: 1, Y: 3, w: 14, rh: 4, wh: 7, wall: 'paint', wc: '#8a4434', rc: '#5e5446', door: 10, dh: 3 });
      const sg = ST === 2 ? '#3a3a40' : '#1e2e5a';
      R(x, 2, wt + 1, 11, 2, sg); for (let i = 3; i < 12; i++) { if (hash(i, 1, 4) < .7) P(x, i, wt + 1 + (hash(i, 2) < .5 ? 1 : 0), ST === 2 ? '#8a7a50' : K.gold); }
      win(x, 2, wt + 3, 6, 3);
      if (ST === 0) for (const [a, b, c] of [[3, 0, '#b83a2a'], [5, 0, '#2848a8'], [6, 0, '#e8e0c8'], [3, 2, '#d8a830'], [6, 2, '#8a5a2a'], [7, 2, '#c8c8c0']]) P(x, a, wt + 3 + b, c);
      R(x, 9, wt + 7, 5, 1, '#8a7a5e');
    },
    blok(x) {
      yard(x, 2, 10, 12, 6);
      R(x, 12, 7, 1, 8, SHD); R(x, 6, 14, 6, 1, SHD);
      walls(x, 5, 9, 6, 5, 'log'); R(x, 5, 14, 6, 1, '#4a3a2a');
      walls(x, 4, 6, 8, 3, 'log'); R(x, 4, 9, 8, 1, 'rgba(10,6,2,.45)');
      for (const [a, b] of [[6, 7], [9, 7], [7, 11], [9, 11]]) P(x, a, b, '#140e0a');
      if (ST === 0) P(x, 6, 12, K.win);
      const rc = ST === 2 ? fade('#6e6052') : '#6e6052';
      for (let j = 0; j < 4; j++) { const hw = j === 3 ? 5 : j + 1, y = 2 + j; R(x, 8 - hw, y, hw, 1, sh(rc, 1.2)); R(x, 8, y, hw, 1, sh(rc, .76)); }
      R(x, 3, 5, 10, 1, sh(rc, .6));
      if (ST === 2) { R(x, 9, 3, 2, 2, '#1a120c'); P(x, 9, 4, '#7a6040'); }
      if (ST === 0) flagp(x, 8, 0, 3, null, 'rac'); else if (ST === 1) R(x, 8, 0, 1, 3, '#2a1e14');
    },
    skot(x) {
      yard(x, 0, 6, 14, 10);
      const wt = house(x, { X: 1, Y: 4, w: 11, rh: 4, wh: 6, rc: '#6e6052' }); gate(x, 4, wt + 2, 4, 4);
      R(x, 14, 5, 17, 10, ST === 2 ? '#5e6040' : '#6a5a3a'); dith(x, 14, 5, 17, 10, '#5e7638', 1);
      fence(x, 13, 4, 19, 11);
      ell(x, 28, 8, 2, 2, ST === 2 ? '#6a6450' : '#c8a850'); P(x, 27, 7, ST === 2 ? '#7a7460' : '#e8d070'); P(x, 29, 9, '#8a7030');
      if (ST === 0) { cow(x, 16, 8, '#2a2420', '#e8e4d8'); cow(x, 21, 11, '#8a5a30', '#e8e0c8'); }
    },
    shkola(x) {
      yard(x, 0, 7, 16, 9);
      const wt = house(x, { X: 1, Y: 4, w: 14, rh: 4, wh: 6, wall: 'paint', wc: '#a89a70', rc: '#5a6a62', wins: [1, 11], whh: 3, trim: TRIM, door: 6, dh: 3 });
      R(x, 6, wt + 1, 4, 1, ST === 2 ? '#3a3a34' : '#2a3a2a'); P(x, 7, wt + 1, '#e8e8e0');
      R(x, 6, 1, 4, 3, ST === 2 ? fade('#d8d0bc') : '#d8d0bc'); R(x, 9, 1, 1, 3, '#a8a090'); R(x, 7, 2, 2, 1, '#2a2620'); if (ST < 2) P(x, 7, 2, K.gold); R(x, 5, 0, 6, 1, '#4a5a52');
    },
    kazarma(x) {
      yard(x, 0, 7, 32, 9);
      const W6 = [1, 4, 7, 15, 18, 21];
      const wt = house(x, { X: 1, Y: 2, w: 24, rh: 4, wh: 9, wall: 'paint', wc: '#c8a050', rc: '#8a3a2a', ridge: 'h', wins: W6, trim: '#ece4cc', door: 11, dh: 3, chim: [5, 18] });
      R(x, 1, wt + 3, 24, 1, '#e0d0a8'); for (const d of W6) win(x, 1 + d, wt + 5, 2, 2, '#ece4cc');
      R(x, 30, 9, 1, 6, SHD); R(x, 27, 9, 3, 6, '#e8e4d8'); for (let j = 9; j < 15; j += 2) R(x, 27, j, 3, 1, '#1a1a1a'); R(x, 26, 8, 5, 1, '#3a3a3a'); R(x, 28, 11, 1, 3, '#2a2620');
      if (ST === 0) { P(x, 28, 11, K.sk[0]); P(x, 28, 12, '#2a4a2a'); }
      if (ST < 2) flagp(x, 26, 0, 8, null, 'rac');
    },
    verf(x) {
      yard(x, 0, 0, 32, 23, '#6a6450');
      water(x, 0, 23, 32, 9, 5); dith(x, 0, 23, 32, 1, '#9ab8c8');
      house(x, { X: 1, Y: 1, w: 10, rh: 3, wh: 4, wall: 'plank', rc: '#6e6052', door: 3, dh: 3, dw: 3, sw: 1 });
      for (let j = 0; j < 4; j++) { R(x, 19 + (j & 1), 1 + j * 2, 11, 2, ST === 2 ? '#8a8272' : '#c8a070'); R(x, 19 + (j & 1), 2 + j * 2, 11, 1, ST === 2 ? '#6a6458' : '#9a7a50'); }
      for (const X of [8, 23]) { R(x, X, 18, 1, 14, ST === 2 ? '#4e4a40' : '#5e4428'); if (ST === 2) R(x, X, 26, 1, 2, '#1e3a5e'); }
      if (ST === 0) { R(x, 3, 9, 1, 12, '#6a4a2a'); R(x, 28, 9, 1, 12, '#5e4028'); R(x, 3, 10, 26, 1, '#8a6a40'); }
      for (let i = 6; i < 27; i += 4) R(x, i, 19, 2, 2, '#4a3020');
      const rib = ST === 2 ? '#7a7262' : '#8a6038';
      for (let i = 4; i <= 27; i++) {
        const bow = i > 22 ? i - 22 : 0, stern = i < 6 ? 6 - i : 0, top = 11 + (bow > 2 ? 0 : 1) - (bow > 3 ? 1 : 0), bot = 18 - Math.round(bow * 1.3) - stern;
        if (bot < top) continue;
        if (ST === 0) { for (let j = top; j <= bot; j++) { if (j < top + 2) { if (!(i & 1)) P(x, i, j, rib); } else P(x, i, j, j & 1 ? '#8a6038' : '#a87a48'); } }
        else if (!(i & 1) || i === 4 || i === 27) { const t0 = ST === 2 ? top + 1 + (hash(i, 3) * 3 | 0) : top; if (ST === 2 && hash(i, 7) < .3) continue; R(x, i, t0, 1, bot - t0 + 1, rib); }
        P(x, i, bot + 1, '#4a3020');
      }
      R(x, 4, 11, 24, 1, ST === 2 ? '#5a5246' : '#5e4028'); R(x, 28, 8, 1, 4, ST === 2 ? '#5a5246' : '#5e4028');
      if (ST === 0) { R(x, 14, 1, 1, 10, '#4a3020'); line(x, 14, 1, 20, 4, '#4a3020'); R(x, 20, 4, 1, 3, '#2a2a2a'); }
    },
    kirp(x) {
      yard(x, 0, 4, 16, 12, '#7a5e44');
      R(x, 2, 8, 6, 5, 'rgba(12,8,4,.4)'); R(x, 1, 7, 1, 6, '#5e4028'); R(x, 7, 7, 1, 6, '#4a3020');
      roof(x, 1, 4, 7, 3, '#6e6052'); rot(x, 1, 4, 7, 3);
      for (let j = 8; j < 13; j += 2) for (let i = 2; i < 7; i += 2) { if (ST === 2 && hash(i, j) < .5) continue; P(x, i, j, ST === 2 ? '#6a5a4a' : '#b8704a'); P(x, i + 1, j, ST === 2 ? '#5a4a3a' : '#9a5a3a'); }
      const kc = ST === 2 ? '#6a4a3a' : '#9a4a32';
      ell(x, 12, 10, 3, 3, sh(kc, .7)); ell(x, 11, 9, 3, 3, kc); ell(x, 10, 8, 1, 1, sh(kc, 1.3));
      for (let j = 6; j < 13; j++) for (let i = 8; i < 15; i++) if (((i + (j >> 1) * 2) & 3) === 0 && (j & 1) && (i - 11) ** 2 + (j - 9) ** 2 <= 9) P(x, i, j, sh(kc, .76));
      R(x, 10, 10, 3, 2, ST === 0 ? '#f8a040' : '#1a120c'); if (ST === 0) P(x, 11, 11, '#f8e070');
      R(x, 11, 5, 1, 2, '#5a3a30'); if (ST === 0) smoke(11, 4, 5);
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { R(x, 2 + i * 3 + j, 13 - j * 2, 3, 2, '#a04a32'); P(x, 2 + i * 3 + j, 13 - j * 2, '#c86a4a'); P(x, 4 + i * 3 + j, 14 - j * 2, '#6a2a1a'); }
    },
    batar(x) {
      yard(x, 0, 2, 16, 14, '#5a626e');
      for (const [a, b] of [[8, 14], [13, 4], [10, 9]]) { ell(x, a, b, 2, 1, '#6e7682'); P(x, a - 1, b - 1, '#a8b0ba'); }
      const pc = ST === 2 ? '#6a6a48' : '#6e7a44';
      R(x, 4, 3, 1, 12, 'rgba(8,10,14,.35)'); R(x, 0, 2, 4, 13, pc); R(x, 0, 2, 4, 1, sh(pc, 1.25)); R(x, 0, 2, 1, 13, sh(pc, 1.15)); R(x, 3, 2, 1, 13, '#4a3a2a');
      for (let j = 3; j < 15; j += 2) P(x, 3, j, '#6a5236');
      const cn = (Y, down) => {
        R(x, 0, Y - 1, 4, 3, '#3a3020');
        if (down) { line(x, 5, Y + 3, 10, Y + 5, '#2a2c30'); P(x, 5, Y + 3, '#0e1012'); R(x, 7, Y + 1, 3, 1, '#5a4a3a'); P(x, 9, Y + 2, '#3a2a1e'); return; }
        R(x, 1, Y, 8, 2, '#2a2c30'); R(x, 2, Y, 6, 1, '#646a74'); P(x, 0, Y, '#0e1012'); P(x, 0, Y + 1, '#0e1012'); P(x, 9, Y, '#2a2c30');
        R(x, 5, Y + 2, 5, 2, ST === 2 ? '#5a4a3a' : '#6a4a2a'); P(x, 6, Y + 3, '#2a1e14'); P(x, 9, Y + 3, '#2a1e14'); R(x, 6, Y + 4, 5, 1, 'rgba(8,10,14,.35)');
      };
      cn(4, 0); cn(10, ST === 2);
      for (const [a, b] of [[11, 13], [13, 13], [12, 12]]) { P(x, a, b, '#1a1c20'); P(x, a + 1, b, '#2a2c30'); } P(x, 12, 12, '#6a707a');
      if (ST < 2) { R(x, 14, 2, 1, 8, '#2a1e14'); R(x, 10, 2, 4, 3, '#f0f0f0'); P(x, 10, 2, '#2848a8'); P(x, 13, 2, '#2848a8'); P(x, 11, 3, '#2848a8'); P(x, 12, 3, '#2848a8'); P(x, 10, 4, '#2848a8'); P(x, 13, 4, '#2848a8'); }
      else R(x, 14, 6, 1, 4, '#2a1e14');
    },
    liteyn(x) {
      yard(x, 0, 7, 32, 9, '#5a5248');
      const wt = house(x, { X: 1, Y: 4, w: 19, rh: 4, wh: 7, wall: 'brick', rc: '#4a4440', wins: [2, 15], whh: 3 });
      R(x, 8, wt + 3, 5, 4, ST === 0 ? '#c84a18' : '#1a120c'); if (ST === 0) { R(x, 9, wt + 4, 3, 3, '#f8a040'); P(x, 10, wt + 5, '#f8e070'); dith(x, 7, wt + 7, 7, 1, '#c87a3a'); } else if (ST === 1) R(x, 7, wt + 4, 7, 1, BOARD);
      const bc = ST === 2 ? '#7a4a3a' : '#9a4a32';
      R(x, 24, 2, 1, 12, SHD); R(x, 21, 1, 3, 13, bc); R(x, 21, 1, 3, 1, '#3a2a24'); R(x, 23, 2, 1, 12, sh(bc, .75)); for (let j = 3; j < 14; j += 2) P(x, 22, j, sh(bc, .7)); R(x, 21, 14, 3, 1, '#5a5650');
      if (ST === 0) smk(x, 22, 0, 4, 1);
      R(x, 25, 4, 1, 10, '#5e4028'); R(x, 31, 4, 1, 10, '#4a3020'); R(x, 25, 4, 7, 1, '#8a6038');
      if (ST < 2) { R(x, 27, 5, 3, 1, '#8a6420'); R(x, 27, 6, 3, 3, '#b8862a'); R(x, 26, 9, 5, 1, '#b8862a'); R(x, 26, 10, 5, 1, '#8a6420'); P(x, 27, 6, '#e8c060'); P(x, 27, 7, '#e8c060'); P(x, 26, 9, '#e8c060'); R(x, 29, 6, 1, 3, '#8a6420'); P(x, 28, 11, '#5a4a3a'); }
      else { R(x, 26, 12, 5, 2, '#6a5a30'); P(x, 26, 12, '#8a7a50'); P(x, 31, 13, '#4a4030'); }
    },
    lazaret(x, l) {
      if (l <= 1) { yard(x, 0, 7, 16, 9); const wt = house(x, { X: 2, Y: 4, w: 12, rh: 4, wh: 6, rc: '#6e6052', wins: [1, 9], trim: TRIM, door: 5, dh: 3, chim: [9] }); R(x, 6, wt + 1, 4, 1, ST === 2 ? '#8a8676' : '#e8e4d8'); P(x, 7, wt + 1, '#3a6aa8'); P(x, 8, wt + 1, '#3a6aa8'); }
      else if (l === 2) { yard(x, 0, 7, 16, 9); const wt = house(x, { X: 1, Y: 2, w: 14, rh: 4, wh: 9, wall: 'paint', wc: '#d8d4c4', rc: '#5a7a8a', wins: [1, 4, 8, 11], trim: '#f4f0e4', door: 6, dh: 3, chim: [2, 11] }); R(x, 1, wt + 4, 14, 1, '#b8b4a4'); for (const d of [1, 11]) win(x, 1 + d, wt + 6, 2, 2, '#f4f0e4'); }
      else { yard(x, 0, 7, 16, 9, '#7a7260'); const wt = house(x, { X: 0, Y: 2, w: 16, rh: 4, wh: 9, wall: 'stone', wc: '#c8bca0', rc: '#3e6a56', ridge: 'h', wins: [1, 4, 10, 13], trim: '#ece4d0', chim: [2, 13] }); R(x, 0, wt + 3, 16, 1, '#ddd2b6'); for (const d of [1, 13]) win(x, d, wt + 5, 2, 2, '#ece4d0'); portico(x, 5, wt + 3, 6, 5, 3); }
    },
    kontora(x) {
      yard(x, 0, 7, 32, 9);
      const wt = house(x, { X: 1, Y: 2, w: 24, rh: 4, wh: 9, wall: 'paint', wc: '#d0a858', rc: '#3e6a56', ridge: 'h', wins: [1, 4, 7, 15, 18, 21], trim: '#f0e8d4', chim: [3, 20] });
      R(x, 1, wt + 3, 24, 1, '#e8d8b0'); for (const d of [1, 4, 18, 21]) win(x, 1 + d, wt + 5, 2, 2, '#f0e8d4');
      portico(x, 10, wt + 3, 6, 6, 2);
      if (ST < 2) flagp(x, 27, 1, 13, null, 'rac'); else R(x, 27, 6, 1, 8, '#2a1e14');
    },
    solovar(x) {
      yard(x, 0, 5, 16, 11, '#6a6450');
      house(x, { X: 1, Y: 5, w: 9, rh: 3, wh: 5, wall: 'plank', rc: '#4a4440', door: 2, dh: 3 });
      if (ST === 0) { smoke(3, 4, 5); smoke(7, 4, 4); }
      for (const [a, b] of [[11, 9], [14, 9], [11, 6], [14, 6]]) P(x, a, b, '#7a7468');
      R(x, 15, 7, 1, 3, SHD); R(x, 11, 7, 4, 2, '#4a4e56'); R(x, 12, 7, 2, 1, ST === 2 ? '#3a3e46' : '#c8d4dc');
      if (ST === 0) { P(x, 12, 7, '#f8fafc'); P(x, 12, 9, '#e86a20'); P(x, 13, 9, '#f8c040'); smoke(13, 6, 3); }
      const bc = ST === 2 ? '#5e5648' : '#7a5230';
      barrel(x, 10, 12, bc); barrel(x, 13, 12, bc); if (ST < 2) barrel(x, 11, 10, bc);
      if (ST === 0) { P(x, 13, 11, '#c85a3a'); P(x, 14, 11, '#e0884a'); }
    },
    pozhar(x) {
      yard(x, 0, 7, 16, 9);
      const wt = house(x, { X: 1, Y: 5, w: 9, rh: 3, wh: 5, wall: 'plank', rc: '#6e6052' });
      const dc = ST === 2 ? '#5a3a30' : '#8a2a22';
      R(x, 2, wt + 1, 6, 4, dc); R(x, 5, wt + 1, 1, 4, sh(dc, .6)); line(x, 2, wt + 4, 4, wt + 1, sh(dc, .6)); line(x, 6, wt + 1, 7, wt + 4, sh(dc, .6));
      if (ST === 1) R(x, 1, wt + 2, 8, 1, BOARD); else if (ST === 2) R(x, 2, wt + 1, 3, 4, '#140e0a');
      const tc = ST === 2 ? '#6e6658' : '#8a6a48';
      R(x, 14, 4, 1, 11, SHD); R(x, 11, 4, 3, 11, tc); R(x, 13, 4, 1, 11, sh(tc, .72)); for (let j = 6; j < 15; j += 3) R(x, 11, j, 3, 1, sh(tc, .8)); R(x, 11, 14, 3, 1, '#4a3a2a');
      R(x, 10, 3, 5, 1, '#5e4028'); P(x, 10, 2, '#5e4028'); P(x, 14, 2, '#4a3020');
      R(x, 11, 1, 1, 2, '#5e4028'); R(x, 13, 1, 1, 2, '#4a3020'); R(x, 10, 0, 5, 1, ST === 2 ? fade('#6e6052') : '#6e6052');
      if (ST < 2) P(x, 12, 1, K.gold); if (ST === 0) P(x, 12, 2, K.sk[0]);
      if (ST < 2) { R(x, 2, 13, 4, 2, '#a02828'); R(x, 2, 13, 4, 1, '#c84a3a'); P(x, 2, 15, '#2a1e14'); P(x, 5, 15, '#2a1e14'); line(x, 6, 14, 8, 15, '#5e4028'); }
    },
    observ(x) {
      yard(x, 1, 8, 14, 8, '#6a6458');
      house(x, { X: 2, Y: 8, w: 9, rh: 2, wh: 5, wall: 'stone', wc: '#c8c0a8', rc: '#5a626e', door: 3, dh: 3 });
      const dc = ST === 2 ? '#7a7e84' : '#a8b0b8';
      for (let j = 0; j < 4; j++) { const hw = [2, 3, 4, 4][j]; R(x, 6 - hw, 5 + j, hw * 2 + 1, 1, dc); P(x, 6 - hw, 5 + j, sh(dc, 1.25)); R(x, 7, 5 + j, hw, 1, sh(dc, .78)); }
      R(x, 6, 5, 1, 4, ST === 1 ? '#5a626e' : '#1a1e24'); if (ST === 0) { P(x, 6, 4, '#d8a830'); P(x, 7, 3, '#d8a830'); }
      if (ST === 2) { P(x, 4, 6, '#1a1e24'); P(x, 5, 7, '#1a1e24'); P(x, 4, 7, '#1a1e24'); }
      R(x, 14, 3, 1, 10, SHD); R(x, 13, 2, 1, 11, '#3a2a1a'); if (ST < 2) { R(x, 12, 2, 3, 1, '#c8ccd0'); P(x, 12, 1, '#8a929e'); P(x, 14, 1, '#8a929e'); P(x, 15, 2, '#c8ccd0'); }
    },
    klub(x) {
      yard(x, 0, 7, 32, 9);
      house(x, { X: 1, Y: 2, w: 30, rh: 4, wh: 9, wall: 'paint', wc: '#d8b868', rc: '#5a6a5a', ridge: 'h', wins: [1, 5, 9, 19, 23, 27], whh: 5, trim: '#f4ecd8', chim: [3, 26] });
      portico(x, 11, 4, 10, 11, 4);
    },
    bibl(x) {
      yard(x, 0, 7, 16, 9);
      const wt = house(x, { X: 1, Y: 3, w: 14, rh: 4, wh: 8, wall: 'stone', wc: '#a8a08a', rc: '#5e4a3e', ridge: 'h', wins: [1, 4, 9, 12], whh: 4, trim: '#e8e0cc', door: 6, dh: 3 });
      R(x, 7, wt + 1, 3, 2, ST === 2 ? '#a8a294' : '#f0ead8'); R(x, 8, wt + 1, 1, 2, '#8a7a5a'); R(x, 7, wt + 3, 3, 1, '#8a3a2a');
    },
    sud(x) {
      yard(x, 0, 7, 16, 9);
      const wt = house(x, { X: 1, Y: 4, w: 14, rh: 3, wh: 8, wall: 'paint', wc: '#9aa4ac', rc: '#4a5a6a', ridge: 'h', wins: [1, 11], whh: 4, trim: '#e8e8e0' });
      portico(x, 4, wt - 1, 8, 9, 3);
      const g = ST === 2 ? '#8a7a50' : K.gold; P(x, 8, wt - 1, g); P(x, 7, wt, g); P(x, 9, wt, g); P(x, 8, wt, g);
    },
    lednik(x) {
      yard(x, 0, 5, 32, 11, '#6a6450');
      const sc = ST === 2 ? '#6a6a44' : '#4e6430';
      ell(x, 12, 9, 10, 4, '#3a4a26'); ell(x, 11, 8, 10, 4, sc); ell(x, 10, 7, 7, 2, sh(sc, 1.22)); for (let i = 3; i < 20; i += 2) P(x, i, 5 + ((i >> 1) & 1), sh(sc, 1.4));
      R(x, 6, 10, 10, 3, ST === 2 ? '#6e6658' : '#7a6a52'); for (let i = 7; i < 16; i += 2) R(x, i, 10, 1, 3, sh(ST === 2 ? '#6e6658' : '#7a6a52', .8)); doorw(x, 10, 10, 3, 2);
      if (ST === 2) { R(x, 13, 6, 4, 2, '#2a2018'); P(x, 14, 6, '#6a5a3a'); }
      ell(x, 3, 13, 3, 2, ST === 2 ? '#8a7a5a' : '#c8a868'); P(x, 2, 12, '#e0c488'); P(x, 3, 12, '#e0c488'); P(x, 5, 14, '#9a7a48');
      const ice = (X, Y) => { R(x, X + 1, Y + 1, 3, 3, SHD); R(x, X, Y, 3, 3, '#a8c8e0'); R(x, X, Y, 3, 1, '#e4f0f8'); R(x, X + 2, Y + 1, 1, 2, '#7a9ab8'); P(x, X, Y + 1, '#d0e2f0'); };
      if (ST === 0) for (const [a, b] of [[22, 11], [25, 11], [28, 11], [23, 8], [26, 8], [25, 5]]) ice(a, b);
      else if (ST === 1) ice(24, 11);
      else { ell(x, 25, 13, 4, 1, '#3a6aa8'); P(x, 23, 13, '#6a96d0'); P(x, 26, 12, '#6a96d0'); }
      if (ST < 2) { R(x, 21, 14, 9, 1, '#6a4a2a'); P(x, 20, 13, '#6a4a2a'); P(x, 30, 14, '#4a3020'); }
    },
    ugol(x) {
      yard(x, 0, 3, 32, 13, '#4a4640');
      const tc = ST === 2 ? '#6e6658' : '#6a4a2a';
      if (ST === 2) { line(x, 4, 14, 9, 5, tc); line(x, 13, 14, 15, 10, tc); line(x, 6, 12, 12, 12, tc); for (const [a, b] of [[17, 12], [18, 11], [19, 12], [18, 13]]) P(x, a, b, '#3a3a3a'); }
      else {
        line(x, 5, 14, 9, 3, tc); line(x, 13, 14, 9, 3, sh(tc, .8)); line(x, 6, 11, 12, 11, tc); line(x, 7, 7, 11, 7, tc); line(x, 6, 11, 11, 7, sh(tc, .8));
        for (const [a, b] of [[8, 0], [9, 0], [10, 0], [7, 1], [11, 1], [7, 2], [11, 2], [7, 3], [11, 3], [8, 4], [10, 4], [9, 2]]) P(x, a, b, '#3a3a3a'); P(x, 8, 0, '#8a929e'); P(x, 9, 1, '#5a5a5a'); P(x, 9, 3, '#5a5a5a');
        line(x, 11, 2, 16, 6, '#2a2a2a');
      }
      R(x, 7, 13, 5, 2, '#141210');
      house(x, { X: 16, Y: 5, w: 8, rh: 3, wh: 5, wall: 'plank', rc: '#4a4440', door: 2, dh: 3, chim: [6] });
      R(x, 0, 14, 32, 1, '#6a6058'); for (let i = 1; i < 32; i += 3) P(x, i, 15, '#4a3a2a');
      const cart = (X, full) => { R(x, X + 1, 14, 5, 1, SHD); R(x, X, 11, 5, 3, '#5a5048'); R(x, X, 11, 5, 1, '#7a7068'); if (full) { R(x, X + 1, 10, 3, 1, '#1a1a1e'); P(x, X + 1, 10, '#4a5060'); } P(x, X, 14, '#1a1a1a'); P(x, X + 4, 14, '#1a1a1a'); };
      if (ST < 2) { cart(25, ST === 0); cart(0, ST === 0); }
      ell(x, 29, 7, 2, 2, '#1e1e22'); P(x, 28, 6, '#4a5060'); P(x, 27, 7, '#3a3e48'); P(x, 29, 5, '#3a3e48');
    },
    konserv(x) {
      yard(x, 0, 0, 32, 24, '#6a6450');
      water(x, 0, 24, 32, 8, 9); dith(x, 0, 24, 32, 1, '#9ab8c8');
      const bc = ST === 2 ? '#7a4a3a' : '#9a4a32';
      R(x, 20, 4, 1, 8, SHD); R(x, 18, 3, 2, 9, bc); R(x, 18, 3, 2, 1, '#3a2a24'); R(x, 19, 4, 1, 8, sh(bc, .75));
      if (ST === 0) smk(x, 18, 2, 5, 1);
      house(x, { X: 1, Y: 8, w: 20, rh: 5, wh: 7, wall: 'plank', rc: '#5a5a58', wins: [2, 6, 13, 17], door: 9, dh: 4, dw: 3 });
      house(x, { X: 22, Y: 11, w: 9, rh: 4, wh: 6, wall: 'plank', rc: '#6e6052', wins: [2], door: 5, dh: 3 });
      R(x, 4, 9, 8, 2, ST === 2 ? '#5a5a50' : '#e8e0c8'); for (let i = 5; i < 11; i += 2) P(x, i, 9 + (i & 2 ? 1 : 0), ST === 2 ? '#3a3a34' : '#a02828');
      const pl = ST === 2 ? '#7a7262' : '#9a7a52';
      R(x, 12, 23, 1, 9, 'rgba(6,12,20,.45)'); R(x, 6, 21, 6, 11, pl); for (let j = 22; j < 32; j += 2) R(x, 6, j, 6, 1, ST === 2 ? '#4e4a40' : '#6a5034');
      if (ST === 2) { R(x, 7, 26, 3, 1, '#1e3a5e'); R(x, 8, 29, 3, 2, '#1e3a5e'); }
      if (ST === 0) { R(x, 15, 27, 8, 2, '#3a4a5a'); R(x, 16, 26, 6, 1, '#8a6a48'); R(x, 14, 27, 1, 1, '#3a4a5a'); R(x, 16, 29, 7, 1, 'rgba(6,12,20,.45)'); R(x, 18, 21, 1, 5, '#3a2618'); P(x, 19, 21, '#a02828'); }
      if (ST < 2) { crate(x, 13, 21); crate(x, 16, 21); barrel(x, 27, 21); if (ST === 0) crate(x, 14, 18); }
    },
    telegraf(x) {
      yard(x, 0, 8, 16, 8);
      house(x, { X: 1, Y: 7, w: 9, rh: 3, wh: 5, wall: 'paint', wc: '#8a8a6a', rc: '#4a5058', wins: [5], door: 1, dh: 3 });
      const pc = '#5e4428', wc = 'rgba(20,20,24,.85)';
      if (ST === 2) { line(x, 12, 14, 14, 3, pc); R(x, 13, 3, 3, 1, '#6a4a2a'); line(x, 0, 2, 5, 6, wc); line(x, 15, 4, 15, 9, wc); }
      else {
        R(x, 13, 2, 1, 13, SHD); R(x, 12, 1, 1, 14, pc); R(x, 10, 2, 5, 1, '#6a4a2a'); R(x, 10, 4, 5, 1, '#6a4a2a');
        for (const [a, b] of [[10, 1], [14, 1], [10, 3], [14, 3]]) P(x, a, b, '#e8e8e0');
        line(x, 0, 2, 5, 3, wc); line(x, 5, 3, 10, 1, wc); line(x, 0, 4, 5, 5, wc); line(x, 5, 5, 10, 3, wc); P(x, 15, 2, wc); P(x, 15, 4, wc); line(x, 10, 3, 8, 6, wc);
      }
    },
    elektro(x) {
      yard(x, 0, 7, 32, 9, '#5a5248');
      const wt = house(x, { X: 1, Y: 4, w: 20, rh: 4, wh: 7, wall: 'brick', rc: '#4a4a50', wins: [2, 7, 12, 16], whh: 4 });
      for (const d of [2, 7, 12, 16]) { P(x, 1 + d, wt, sh('#9a4a32', .6)); P(x, 2 + d, wt, sh('#9a4a32', .6)); }
      R(x, 8, wt - 1, 6, 1, ST === 2 ? '#5a5a50' : '#e8e0c8'); if (ST < 2) { P(x, 10, wt - 1, K.gold); P(x, 11, wt - 1, K.gold); }
      const bc = ST === 2 ? '#7a4a3a' : '#9a4a32';
      R(x, 25, 2, 1, 12, SHD); R(x, 22, 1, 3, 13, bc); R(x, 22, 1, 3, 1, '#3a2a24'); R(x, 24, 2, 1, 12, sh(bc, .75)); R(x, 22, 14, 3, 1, '#5a5650');
      if (ST === 0) smk(x, 23, 0, 4, 1);
      const wc = 'rgba(20,20,24,.85)';
      R(x, 28, 3, 1, 12, '#5e4428'); R(x, 26, 4, 5, 1, '#6a4a2a'); P(x, 26, 3, '#e8e8e0'); P(x, 30, 3, '#e8e8e0');
      if (ST < 2) { line(x, 30, 3, 31, 3, wc); line(x, 26, 3, 21, 7, wc); }
      ell(x, 28, 14, 2, 1, '#1e1e22'); P(x, 27, 13, '#4a5060');
    },
    radio(x) {
      yard(x, 0, 10, 16, 6);
      const gw = 'rgba(40,40,46,.7)';
      if (ST < 2) { line(x, 6, 3, 0, 14, gw); line(x, 6, 3, 9, 9, gw); line(x, 6, 7, 2, 15, gw); }
      if (ST === 2) { line(x, 5, 15, 10, 5, '#6a727e'); line(x, 6, 15, 11, 6, '#4a525e'); P(x, 10, 4, '#5a2a2a'); }
      else { for (let j = 1; j < 15; j++) { const hw = Math.round(j * .15); P(x, 6 - hw, j, '#8a929e'); P(x, 6 + hw, j, '#4a525e'); if (hw && j % 2 === 0) P(x, 6 + (j % 4 ? -1 : 1) * (hw > 1 ? 1 : 0), j, '#5a626e'); } P(x, 6, 0, ST === 0 ? '#ff4030' : '#6a2a2a'); if (ST === 0) { P(x, 5, 0, 'rgba(255,80,48,.4)'); P(x, 7, 0, 'rgba(255,80,48,.4)'); } }
      house(x, { X: 9, Y: 9, w: 6, rh: 2, wh: 4, wall: 'plank', rc: '#4a4a50', wins: [3], door: 0, dh: 3, sw: 1 });
      if (ST < 2) line(x, 6, 1, 15, 3, 'rgba(30,30,34,.8)');
    },
    nardom(x) {
      yard(x, 0, 7, 32, 9);
      house(x, { X: 1, Y: 4, w: 30, rh: 4, wh: 7, wall: 'paint', wc: '#8a9a78', rc: '#5e5446', wins: [1, 5, 9, 19, 23, 27], whh: 3, trim: '#ece4cc' });
      house(x, { X: 11, Y: 1, w: 10, rh: 3, wh: 11, wall: 'paint', wc: '#9aaa86', rc: '#5e5446', ridge: 'e', door: 4, dh: 4, sw: 1 });
      R(x, 11, 9, 10, 2, ST === 2 ? '#6a4a44' : '#a82828'); for (let i = 12; i < 20; i++) if (hash(i, 9, 2) < .65) P(x, i, 9 + (i & 1), ST === 2 ? '#a8a094' : '#f0e8d8');
      for (const X of [4, 26]) { R(x, X, 12, 2, 2, ST === 2 ? '#8a8270' : '#e8dcc0'); P(x, X, 12, ST === 2 ? '#6a5a4a' : '#a82828'); }
      if (ST < 2) { R(x, 15, 0, 1, 2, '#2a1e14'); R(x, 16, 0, 2, 1, '#c82020'); }
    },
    chainaya(x) {
      yard(x, 0, 7, 16, 9);
      const wt = house(x, { X: 1, Y: 4, w: 12, rh: 4, wh: 6, wall: 'paint', wc: '#4e6a52', rc: '#6e6052', wins: [1, 9], trim: '#e8dcc0', door: 5, dh: 2, chim: [10] });
      const g = ST === 2 ? '#8a7a50' : '#d8a830';
      R(x, 4, wt, 6, 3, ST === 2 ? '#3a3632' : '#2a2420'); R(x, 6, wt, 2, 1, g); R(x, 5, wt + 1, 4, 1, g); P(x, 5, wt + 1, '#f0d070'); R(x, 6, wt + 2, 2, 1, sh(g, .8)); P(x, 9, wt + 1, g);
      if (ST < 2) { R(x, 13, 13, 3, 1, '#8a6038'); P(x, 13, 14, '#5e4028'); P(x, 15, 14, '#5e4028'); P(x, 14, 12, g); P(x, 14, 11, '#a07820'); }
      if (ST === 0) { P(x, 14, 10, SMOKE[0]); P(x, 15, 9, SMOKE[1]); }
    },
    pashnya(x) {
      R(x, 1, 1, 30, 30, ST === 2 ? '#5a5a38' : '#5e4e32');
      for (let j = 3; j < 30; j += 3) for (let i = 2; i < 30; i++) {
        const q = hash(i, j, 7);
        if (ST === 0) { P(x, i, j, q < .5 ? '#c8a848' : '#d8b858'); P(x, i, j - 1, q < .3 ? '#e8d070' : '#b89838'); P(x, i, j + 1, '#8a6e2e'); }
        else if (ST === 1) { if (q < .6) P(x, i, j, '#a89a6a'); P(x, i, j + 1, '#6a5a3a'); }
        else { P(x, i, j, q < .5 ? '#5a7038' : '#7a7a4a'); if (q < .4) P(x, i, j - 1, '#6a8040'); }
      }
      if (ST === 1) for (const [a, b] of [[6, 8], [14, 14], [22, 9], [9, 22], [24, 23]]) { R(x, a + 1, b + 1, 2, 3, SHD); R(x, a, b, 2, 3, '#c8a848'); P(x, a, b - 1, '#e0c060'); P(x, a + 1, b - 1, '#d8b858'); P(x, a, b + 1, '#6a4a2a'); P(x, a + 1, b + 1, '#6a4a2a'); }
      fence(x, 0, 0, 32, 32);
    },
    dom(x) {
      const rk = (cx, cy, rx, ry) => { ell(x, cx + 1, cy + 1, rx, ry, '#3a4048'); ell(x, cx, cy, rx, ry, '#5e6670'); ell(x, cx - 1, cy - 1, Math.max(1, rx - 2), Math.max(0, ry - 1), '#7a828e'); P(x, cx - rx + 1, cy - ry + 1, '#a8b0ba'); };
      R(x, 2, 17, 28, 15, '#545c66');
      for (const a of [[5, 26, 5, 4], [16, 28, 6, 3], [26, 26, 5, 4], [8, 19, 5, 3], [24, 19, 5, 3], [2, 30, 3, 2], [30, 30, 2, 2], [16, 21, 4, 2]]) rk(...a);
      for (let i = 0; i < 18; i++) { const X = 2 + (hash(i, 1, 9) * 28 | 0), Y = 18 + (hash(i, 2, 9) * 13 | 0); P(x, X, Y, '#4a5a3a'); P(x, X + 1, Y, '#5a6a40'); }
      spruce(x, 2, 32, 9); spruce(x, 29, 32, 8);
      for (let k = 0; k < 6; k++) { R(x, 10 + k, 31 - k * 2, 3, 1, '#8a6a48'); P(x, 12 + k, 31 - k * 2, '#5e4428'); R(x, 10 + k, 32 - k * 2, 3, 1, 'rgba(8,10,14,.4)'); }
      const W6 = [2, 6, 10, 13, 17, 21];
      const wt = house(x, { X: 4, Y: 6, w: 24, rh: 5, wh: 9, wall: 'log', rc: '#5e6a5a', ridge: 'h', wins: W6, trim: '#e8e0c8', door: 11, dh: 3, chim: [4, 20] });
      R(x, 4, wt + 4, 24, 1, '#5e4028'); for (const d of [2, 6, 17, 21]) win(x, 4 + d, wt + 6, 2, 2, '#e8e0c8');
      R(x, 18, 4, 1, 5, SHD); R(x, 14, 3, 4, 5, '#d8d0bc'); R(x, 17, 3, 1, 5, '#a8a090');
      R(x, 13, 2, 6, 1, '#3a3a3a'); R(x, 14, 0, 4, 2, ST === 0 ? K.win : '#2a3038'); P(x, 15, 0, ST === 0 ? '#fffbe0' : '#4a5058'); P(x, 16, 1, ST === 0 ? '#e8b840' : '#1a2028');
      if (ST === 0) { P(x, 13, 0, 'rgba(248,216,96,.5)'); P(x, 18, 0, 'rgba(248,216,96,.5)'); P(x, 12, 1, 'rgba(248,216,96,.3)'); P(x, 19, 1, 'rgba(248,216,96,.3)'); }
      if (ST < 2) flagp(x, 26, 0, 7, null, 'rac');
    }
  };
  function bld(t, st = 0, lvl = 1) {
    st = Math.max(0, Math.min(2, st | 0));
    const f = BF[t] ? t : 'sklad', [w, h] = BSZ[f] || [1, 1];
    const l = LVL[f] ? Math.max(1, Math.min(LVL[f], lvl | 0 || 1)) : 1;
    return get(`bld_${f}_${st}_${l}`, () => {
      const [c, x] = cv(w * 16, h * 16);
      ST = st; smokes.length = 0;
      BF[f](x, l, w * 16, h * 16);
      drawSmoke(x); ST = 0;
      return c;
    });
  }

  /* ---------- жители на улицах 8x12, 4 кадра ходьбы (лицом вправо; flip — влево) ---------- */
  const WK = {
    prom: { sk: K.sk[1], coat: '#6e4c30', pants: '#3a3430', hat: 'fur', hc: '#4a3426', beard: '#5a3a1e', tool: 'axe', long: 1, belt: '#2a1e14' },
    master: { sk: K.sk[0], coat: '#4a4a56', pants: '#3a3430', hat: 'kartuz', hc: '#22222a', apron: '#8a7a5a', beard: '#6a4a2a' },
    creole: { sk: K.sk[2], coat: '#2e3a5a', pants: '#3a3430', hat: 'cap', hc: '#1e2e5a', band: '#1e2e5a', under: '#c8bc98' },
    official: { sk: K.sk[0], coat: '#2a4a3a', pants: '#2a2a30', hat: 'cap', hc: '#2a4a3a', band: '#a02828', btn: K.gold },
    worker: { sk: K.sk[1], coat: '#4a4a48', pants: '#2e3440', hat: 'kepka', hc: '#2e2e2e', tool: 'pick' },
    priest: { sk: K.sk[0], coat: '#1a1a1e', robe: 1, hat: 'kamil', hc: '#16161a', beard: '#8a7a6a', cross: K.gold },
    native: { sk: K.sk[2], coat: '#b8a878', pants: '#5e3e24', hat: 'bent', trim: '#a02828' },
    soldier: { sk: K.sk[0], coat: '#2a4a2a', pants: '#d0ccbc', hat: 'shako', tool: 'musket', cross: '#e8e4d8' },
    woman: { sk: K.sk[0], coat: '#8a3a3a', robe: 1, hat: 'scarf', hc: '#d8b048', apron: '#e8e0c8' }
  };
  function walker(kind, frame = 0, flip = 0) {
    frame &= 3;
    return memo('wk' + kind + frame + (flip ? 'f' : ''), () => {
      const s = WK[kind] || WK.prom, [c, x] = cv(8, 12), co = s.coat, cd = sh(co, .72), B = '#1a1410';
      // ноги
      const near = s.pants, far = sh(s.pants || co, .7);
      if (s.robe) {
        const fp = frame & 1 ? [[2, 11], [5, 11]] : [[3, 11], [4, 11]]; for (const [a, b] of fp) P(x, a, b, B);
      } else if (frame & 1) {
        const fwd = frame === 1 ? near : far, back = frame === 1 ? far : near;
        P(x, 3, 9, back); P(x, 2, 10, back); P(x, 1, 11, B); P(x, 2, 11, B);
        P(x, 4, 9, fwd); P(x, 5, 10, fwd); P(x, 5, 11, B); P(x, 6, 11, B);
      } else { R(x, 3, 9, 1, 2, far); R(x, 4, 9, 1, 2, near); P(x, 3, 11, B); P(x, 4, 11, B); P(x, 5, 11, B); }
      // туловище
      R(x, 2, 5, 4, 4, co); R(x, 5, 5, 1, 4, cd); P(x, 2, 5, sh(co, 1.2));
      if (s.robe) { R(x, 2, 9, 4, 2, co); P(x, 1, 10, co); P(x, 6, 10, cd); R(x, 5, 9, 1, 2, cd); }
      if (s.long) { R(x, 2, 9, 4, 1, co); P(x, 5, 9, cd); }
      if (s.under) R(x, 2, 9, 4, 1, s.under);
      if (s.apron) { R(x, 3, 6, 3, s.robe ? 5 : 3, s.apron); P(x, 5, 6, sh(s.apron, .8)); }
      if (s.belt) R(x, 2, 8, 4, 1, s.belt);
      if (s.trim) { R(x, 2, 8, 4, 1, s.trim); P(x, 3, 8, sh(co, .9)); }
      if (s.btn) { P(x, 4, 6, s.btn); P(x, 4, 8, s.btn); P(x, 2, 5, s.btn); }
      if (s.cross && s.robe) { P(x, 3, 6, s.cross); P(x, 3, 7, s.cross); P(x, 2, 6, s.cross); P(x, 4, 6, s.cross); }
      else if (s.cross) { P(x, 2, 5, s.cross); P(x, 3, 6, s.cross); P(x, 4, 7, s.cross); P(x, 5, 8, s.cross); }
      // рука, качается
      const ac = sh(co, .86);
      if (frame === 1) { P(x, 4, 5, ac); P(x, 5, 6, ac); P(x, 6, 7, s.sk); }
      else if (frame === 3) { P(x, 3, 5, ac); P(x, 2, 6, ac); P(x, 1, 7, s.sk); }
      else { R(x, 4, 5, 1, 3, ac); P(x, 4, 8, s.sk); }
      // голова
      R(x, 3, 2, 3, 3, s.sk); P(x, 5, 3, '#201010'); P(x, 3, 4, sh(s.sk, .82)); P(x, 6, 3, s.sk);
      if (s.beard) { R(x, 4, 4, 2, 1, s.beard); P(x, 5, 5, s.beard); P(x, 3, 3, s.beard); }
      const hc = s.hc || B;
      switch (s.hat) {
        case 'fur': R(x, 2, 1, 4, 2, hc); R(x, 3, 0, 3, 1, sh(hc, 1.25)); P(x, 2, 3, hc); R(x, 2, 2, 4, 1, sh(hc, 1.5)); break;
        case 'kartuz': R(x, 3, 0, 3, 2, hc); P(x, 3, 0, sh(hc, 1.5)); R(x, 5, 2, 2, 1, '#0e0e12'); P(x, 2, 1, hc); break;
        case 'cap': R(x, 2, 1, 5, 1, hc); R(x, 3, 0, 3, 1, sh(hc, 1.15)); R(x, 3, 2, 3, 1, s.band || hc); P(x, 6, 2, '#0e0e12'); if (s.btn) P(x, 4, 2, K.gold); break;
        case 'kepka': R(x, 3, 0, 3, 1, hc); R(x, 2, 1, 4, 1, hc); R(x, 5, 2, 2, 1, sh(hc, .6)); P(x, 2, 2, '#2a1e18'); break;
        case 'kamil': R(x, 3, 0, 3, 2, hc); P(x, 3, 0, sh(hc, 2)); R(x, 2, 2, 1, 3, '#6a5a4a'); break;
        case 'bent': R(x, 3, 1, 2, 1, '#d8c8a0'); R(x, 4, 2, 4, 1, '#d8c8a0'); P(x, 7, 2, '#b8a478'); P(x, 4, 1, '#a02828'); P(x, 3, 0, '#e8dcb8'); P(x, 2, 2, '#1a1410'); P(x, 2, 3, '#1a1410'); break;
        case 'shako': R(x, 3, 0, 3, 2, '#181818'); P(x, 4, 0, '#e8e4d8'); P(x, 4, 1, K.gold); R(x, 5, 2, 2, 1, '#181818'); break;
        case 'scarf': R(x, 2, 1, 4, 2, hc); R(x, 3, 0, 3, 1, hc); P(x, 2, 3, hc); P(x, 2, 4, sh(hc, .8)); P(x, 5, 1, sh(hc, 1.2)); P(x, 4, 5, sh(hc, .8)); break;
      }
      // инструмент за плечом
      if (s.tool === 'axe') { line(x, 2, 8, 1, 3, '#8a6038'); R(x, 0, 2, 2, 2, '#a8b0b8'); P(x, 0, 3, '#6a7078'); }
      if (s.tool === 'pick') { line(x, 2, 8, 1, 3, '#8a6038'); P(x, 0, 4, '#8a929e'); P(x, 0, 3, '#a8b0b8'); P(x, 1, 2, '#a8b0b8'); P(x, 2, 2, '#8a929e'); }
      if (s.tool === 'musket') { R(x, 1, 1, 1, 8, '#6a4420'); P(x, 1, 0, '#d0d4d8'); P(x, 1, 1, '#9aa0a6'); }
      let o = outline(c, 'rgba(14,12,10,.62)');
      if (flip) { const [f2, fx] = cv(8, 12); fx.translate(8, 0); fx.scale(-1, 1); fx.drawImage(o, 0, 0); o = f2; }
      return o;
    });
  }
  const WALKERS = Object.keys(WK);

  /* ---------- текстуры для CSS (64x64, бесшовные) ---------- */
  function tex(kind) {
    return memo('tx' + kind, () => {
      const [c, x] = cv(64, 64); const r = rng(kind.length * 31 + 5), T = Math.PI * 2 / 64;
      const hx = (b, v, k = [1, .86, .72]) => '#' + b.map((q, i) => Math.max(0, Math.min(255, Math.round(q + v * k[i]))).toString(16).padStart(2, '0')).join('');
      if (kind === 'wood' || kind === 'dark') {                 // серо-коричневые доски с волокном и сучками
        const base = kind === 'wood' ? [98, 82, 66] : [58, 48, 40], am = kind === 'wood' ? 9 : 6;
        for (let y = 0; y < 64; y++) { const v = Math.sin(y * T * 9 + Math.sin(y * T * 2) * 2.4) * am + (r() - .5) * 5; R(x, 0, y, 64, 1, hx(base, v)); }
        const dk = hx(base, -24), lt = hx(base, 16);
        for (let i = 0; i < 46; i++) { const y = r() * 64 | 0, x0 = r() * 64 | 0, l = 5 + (r() * 14 | 0); R(x, x0, y, l, 1, dk); if (x0 + l > 64) R(x, 0, y, x0 + l - 64, 1, dk); }
        for (let i = 0; i < 24; i++) { const y = r() * 64 | 0, x0 = r() * 64 | 0, l = 3 + (r() * 9 | 0); R(x, x0, y, l, 1, lt); if (x0 + l > 64) R(x, 0, y, x0 + l - 64, 1, lt); }
        for (const y of [15, 31, 47, 63]) { R(x, 0, y, 64, 1, hx(base, -34)); R(x, 0, (y + 1) & 63, 64, 1, hx(base, 8)); }
        for (const [a, b] of [[40, 22], [12, 52]]) { ell(x, a, b, 3, 1, hx(base, -30)); P(x, a, b, hx(base, -40)); }
        for (const [a, b] of [[6, 7], [50, 39]]) { P(x, a, b, '#2a2a2a'); P(x, a + 1, b, hx(base, 14)); }
      } else if (kind === 'parch') {                               // холодная бумага
        R(x, 0, 0, 64, 64, '#e2d8bc');
        for (let i = 0; i < 300; i++) P(x, r() * 64, r() * 64, r() < .5 ? '#d8cca8' : '#ece4cc');
        for (let i = 0; i < 26; i++) { const y = r() * 64 | 0, x0 = r() * 64 | 0, l = 3 + (r() * 8 | 0); R(x, x0, y, l, 1, '#d4c8a2'); if (x0 + l > 64) R(x, 0, y, x0 + l - 64, 1, '#d4c8a2'); }
        for (let i = 0; i < 5; i++) P(x, r() * 64, r() * 64, '#c4b48a');
      } else if (kind === 'blue') {                                // флотское сукно
        R(x, 0, 0, 64, 64, '#1e2e5a'); dith4(x, 0, 0, 64, 64, '#26386a');
        for (let y = 0; y < 64; y += 2) for (let i = (y >> 1) & 3; i < 64; i += 4) P(x, i, y + 1, '#1a2850');
      }
      return c.toDataURL();
    });
  }

  /* ---------- сцены ---------- */
  function bands(x, X, Y, w, h, cols) {
    const n = cols.length, bh = h / n;
    for (let i = 0; i < n; i++) { R(x, X, Y + Math.round(i * bh), w, Math.ceil(bh) + 1, cols[i]); if (i) { dith(x, X, Y + Math.round(i * bh) - 2, w, 2, cols[i]); dith(x, X, Y + Math.round(i * bh), w, 2, cols[i - 1], 1); } }
  }
  function ridge(x, X0, X1, base, hf, body, lit, snow, snowLit, sl) {   // горная гряда; hf(X) — высота, свет слева
    for (let X = X0; X < X1; X++) {
      const h = hf(X); if (h <= 0) continue; const top = Math.round(base - h), up = hf(X + 1) >= h;
      R(x, X, top, 1, Math.ceil(base - top) + 1, up ? lit : body);
      if (snow && h > sl) { const sn = Math.min(Math.round((h - sl) * .6) + 1, Math.round(h)); R(x, X, top, 1, sn, up ? snowLit : snow); if ((X & 1) && sn > 2) P(x, X, top + sn, up ? snowLit : snow); }
    }
  }
  function sil(x, cx, by, h, c, lit) {                               // силуэт ели
    for (let j = 0; j < h; j++) { const hw = Math.round(j * .38) - (j > 2 && j % 3 === 0 ? 1 : 0); R(x, cx - hw, by - h + j, hw * 2 + 1, 1, c); if (lit && hw > 0) P(x, cx - hw, by - h + j, lit); }
  }
  function titleBg(g, W, H) {
    const hy = Math.round(H * .62);
    bands(g, 0, 0, W, hy, ['#0c1226', '#111832', '#18203e', '#20284a', '#2c3054', '#3c385e', '#523e64', '#6c4866', '#8a5668', '#a8686a', '#bc7c6e']);
    for (let i = 0; i < 70; i++) { const X = hash(i, 1, 3) * W | 0, Y = hash(i, 2, 3) * hy * .5 | 0; P(g, X, Y, hash(i, 3, 3) < .3 ? '#ffffff' : '#8a96c0'); }
    // дальний хребет
    ridge(g, 0, W, hy, X => H * .13 + Math.sin(X / 23) * H * .03 + Math.sin(X / 9.7) * H * .012 + Math.max(0, Math.sin(X / 61 + 1)) * H * .08, '#2a3250', '#343c5c', '#8e9ab8', '#c4cee2', H * .15);
    // вулкан Эджкомб: снеговая линия по столбцам — языки снега в лощинах
    const vx = Math.round(W * .27), vh = Math.round(H * .3), bw = W * .19, vt = hy - vh;
    const snl = X => .42 + .08 * Math.sin(X * .37) + .06 * Math.sin(X * 1.13 + 1) + (hash(X >> 1, 7) < .35 ? .2 * hash(X >> 1, 8) : 0);
    for (let y = vt; y <= hy; y++) {
      const t = (y - vt) / vh, hw = Math.round(W * .012 + bw * Math.pow(t, 1.25));
      for (let X = vx - hw; X <= vx + hw; X++) {
        const lit = X <= vx, sl = snl(X), sn = t < sl;
        let c = sn ? (lit ? '#d8e0ee' : '#98a6c2') : (lit ? '#424a68' : '#2c3250');
        if (Math.abs(t - sl) < .035 && ((X + y) & 1)) c = lit ? '#8e98b4' : '#5a6684';
        else if (!sn && (X * 7 + y * 3) % 11 === 0) c = lit ? '#525a78' : '#363c5a';
        P(g, X, y, c);
      }
    }
    R(g, vx - 2, vt, 5, 1, '#6a7290'); P(g, vx, vt, '#4a5070');
    // острова у горизонта
    ridge(g, 0, Math.round(W * .5), hy, X => Math.max(0, Math.sin(X / 15 + 2) * 4 + 3 - (X > W * .2 && X < W * .35 ? 6 : 0)), '#182032', '#1e2840');
    for (let X = 4; X < W * .5; X += 5) { const h = Math.sin(X / 15 + 2) * 4 + 3 - (X > W * .2 && X < W * .35 ? 6 : 0); if (h > 2) sil(g, X, hy - Math.round(h) + 1, 4 + (hash(X, 4) * 4 | 0), '#141c2a'); }
    // лесистые горы за городом справа
    const rx0 = Math.round(W * .52), rhf = X => { const t = (X - rx0) / (W - rx0); return H * (.06 + .13 * Math.min(1, t * 1.8)) + Math.max(0, Math.sin(X / 21 + 1)) * H * .1 + Math.sin(X / 8) * H * .012; };
    ridge(g, rx0, W, hy, rhf, '#16202c', '#1c2836', '#5a6a82', '#8a9ab4', H * .24);
    for (let X = rx0 + 3; X < W; X += 4) { const h = rhf(X); if (h < H * .23) sil(g, X, Math.round(hy - h) + 3, 5 + (hash(X, 9) * 4 | 0), '#0e1620'); }
    // город: избы, собор
    const tx0 = Math.round(W * .77);
    for (let X = tx0, k = 0; X < W - 4; k++) {
      const w = 8 + (hash(k, 5) * 6 | 0), h = 5 + (hash(k, 6) * 3 | 0), y = hy - h - 1 - (hash(k, 7) * 4 | 0);
      R(g, X, y, w, h + 1, '#1e1a1c'); for (let j = 0; j < 3; j++) R(g, X - 1 + j, y - 1 - j, w + 2 - j * 2, 1, '#2a2628');
      if (hash(k, 8) < .8) R(g, X + 2, y + 2, 2, 2, K.win); if (w > 10 && hash(k, 9) < .7) R(g, X + w - 4, y + 2, 2, 2, '#d8a830');
      X += w + 2 + (hash(k, 10) * 4 | 0);
    }
    const cx = Math.round(W * .87), cy = hy - 9;
    R(g, cx - 6, cy - 6, 13, 8, '#22202a'); R(g, cx - 2, cy - 12, 5, 6, '#22202a'); ell(g, cx, cy - 15, 3, 3, '#1e2a28'); P(g, cx - 1, cy - 16, '#4a6a5e'); R(g, cx, cy - 21, 1, 4, '#d8a830'); R(g, cx - 1, cy - 20, 3, 1, '#d8a830');
    R(g, cx + 8, cy - 14, 3, 16, '#22202a'); for (let j = 0; j < 6; j++) R(g, cx + 9 - (j >> 1), cy - 20 + j, 1 + (j >> 1) * 2, 1, '#1e2a28'); P(g, cx + 9, cy - 22, '#d8a830');
    R(g, cx - 4, cy - 3, 2, 2, K.win); R(g, cx + 2, cy - 3, 2, 2, K.win);
    // Кекур: плоская макушка, крутые обрывы с уступами, ели по склонам
    const kx = Math.round(W * .66), kw = Math.max(18, Math.round(W * .065)), kt = hy - Math.round(H * .19);
    for (let X = kx - kw - 10; X < kx + kw + 12; X++) {
      const t = (X - kx) / kw, a = Math.abs(t);
      let top = a < .7 ? kt + Math.round(a * 3) : kt + 2 + Math.round((a - .7) / .55 * (hy - kt));
      top += (hash(X >> 1, 21) * 3 | 0) - 1 + (a > .7 && ((X >> 2) & 1) ? 2 : 0);
      if (top >= hy) continue;
      R(g, X, top, 1, hy - top + 1, t < -.15 ? '#3a4252' : '#262a36');
      if (t < 0 && hash(X, 22) < .5) P(g, X, top, '#5a6274');
    }
    for (let j = 0; j < 5; j++) { const y = kt + 6 + j * 5, x0 = kx - kw + 2 + j * 2; R(g, x0, y, 4 + (j & 1) * 3, 1, '#4a5262'); R(g, x0 + kw, y + 2, 5, 1, '#1c2028'); }
    for (const [ox, oy, h] of [[-kw - 5, 12, 7], [-kw + 1, 5, 6], [kw - 1, 7, 6], [kw + 5, 13, 8]]) sil(g, kx + ox, kt + oy + h, h, '#121a1e', '#22302e');
    // дом правителя: два этажа, вальмовая крыша, маяк-фонарь на коньке, флаг компании
    const hw2 = Math.max(10, Math.round(W * .032)), hx0 = kx - hw2, hy0 = kt - 11;
    R(g, hx0, hy0, hw2 * 2, 11, '#2c2422'); R(g, hx0 + hw2 * 2 - 2, hy0, 2, 11, '#201a1a');
    for (let j = 0; j < 4; j++) R(g, hx0 - 2 + j * 2, hy0 - 1 - j, hw2 * 2 + 4 - j * 4, 1, j ? '#3a3438' : '#2a2428');
    for (let i = hx0 + 2; i < kx + hw2 - 2; i += 4) { R(g, i, hy0 + 2, 2, 2, K.win); R(g, i, hy0 + 7, 2, 2, '#d8a830'); }
    R(g, kx - 2, hy0 - 9, 5, 5, '#3a3236'); R(g, kx - 3, hy0 - 10, 7, 1, '#2a2226'); R(g, kx - 3, hy0 - 4, 7, 1, '#2a2226');
    R(g, kx + hw2 + 3, hy0 - 12, 1, 12, '#2a2226'); R(g, kx + hw2 + 4, hy0 - 12, 5, 1, '#d8d8d8'); R(g, kx + hw2 + 4, hy0 - 11, 5, 1, '#3050a0'); R(g, kx + hw2 + 4, hy0 - 10, 5, 1, '#b02020');
    // ели на переднем плане слева
    for (const [a, h] of [[6, 46], [18, 38], [28, 30], [-2, 34], [38, 22]]) { const X = Math.round(a * W / 400); sil(g, X, hy + 6, Math.round(h * H / 220), '#0a1014', '#1c2a2a'); }
    R(g, 0, hy, Math.round(W * .11), 7, '#0a1014'); for (let X = Math.round(W * .11); X < W * .13; X++) R(g, X, hy, 1, Math.round(7 - (X - W * .11) / 2), '#0a1014');
    // вода
    bands(g, 0, hy + 1, W, H - hy - 1, ['#2a3050', '#242a48', '#1e2440', '#191e38', '#141830', '#10142a']);
    for (let y = hy + 2; y < H; y += 2) {                                 // отражения вулкана и гор, дизерингом
      const d = y - hy, sy = hy - d;
      if (sy < 0) break;
      const t = (sy - vt) / vh; if (t >= 0 && t <= 1) { const hw = Math.round(W * .012 + bw * Math.pow(t, 1.25)); for (let X = vx - hw + (y & 2 ? 1 : 0); X < vx + hw; X += 3) P(g, X, y, t < .5 ? '#5a6488' : '#2a3048'); }
    }
    for (let y = hy + 1; y < hy + 6; y++) R(g, 0, y, Math.round(W * .12), 1, '#0e1418');
    for (let X = kx - kw; X < W; X += 2) P(g, X, hy + 1 + ((X >> 1) & 1), '#121620');
  }
  function titleScene(x, W, H, f) {
    W = W | 0; H = H | 0; const hy = Math.round(H * .62);
    x.drawImage(memo('ttlbg' + W + 'x' + H, () => { const [c, g] = cv(W, H); titleBg(g, W, H); return c; }), 0, 0);
    // северное сияние
    for (let X = 0; X < W; X += 2) {
      const a = .5 + .5 * Math.sin(X / 31 + f / 23), b = .5 + .5 * Math.sin(X / 11 - f / 17);
      const y0 = Math.round(H * .1 + Math.sin(X / 47 + f / 40) * H * .05 + Math.sin(X / 19 - f / 30) * H * .015), L = Math.round(H * .1 * a * (.4 + .6 * b));
      for (let j = 0; j < L; j += 2) { const q = 1 - j / L; x.fillStyle = `rgba(${90 + (j * 3 | 0)},${200 - j * 2},${150 + j * 2},${(.42 * q * a).toFixed(3)})`; x.fillRect(X, y0 + j + (X & 2 ? 1 : 0), 2, 1); }
    }
    for (let i = 0; i < 6; i++) if (((f >> 2) + i * 3) % 7 === 0) P(x, hash(i, 1, 3) * W | 0, hash(i, 2, 3) * hy * .5 | 0, '#e8f0ff');
    // маяк на доме правителя
    const kx = Math.round(W * .66), kt = hy - Math.round(H * .19), ly = kt - 19, fl = .75 + .25 * Math.sin(f * .9) * Math.sin(f * .37);
    x.fillStyle = `rgba(248,216,96,${(.18 * fl).toFixed(3)})`; for (let r = 9; r > 2; r -= 3) x.fillRect(kx - r, ly - r + 1, r * 2 + 1, r * 2 - 1);
    R(x, kx - 1, ly, 3, 3, K.win); P(x, kx, ly + 1, fl > .8 ? '#ffffff' : '#fff0b0');
    for (let k = 0, y = hy + 2; y < H; k++, y += 3) { const w = 1 + (k >> 1), o = Math.round(Math.sin(f / 3 + k * 1.3) * (1 + k * .25)); if (hash(k, f >> 1) < .78) R(x, kx - (w >> 1) + o, y, w, 1, k < 4 ? K.win : '#b88a40'); }
    for (let k = 0, y = hy + 3; y < hy + 20; k++, y += 4) for (const ox of [.8, .86, .9]) { if (hash(k, ox * 100 | 0, f >> 2) < .6) R(x, Math.round(W * ox) + (k & 1), y, 2, 1, '#a88038'); }
    // рябь
    for (let i = 0; i < 46; i++) { const xx = (hash(i, 7) * W + f * (.25 + hash(i, 8) * .5)) % W, yy = hy + 4 + hash(i, 9) * (H - hy - 5), d = (yy - hy) / (H - hy); R(x, xx | 0, yy | 0, 2 + hash(i, 5) * 5 | 0, 1, d < .25 ? '#6a5272' : '#323a62'); }
    // шлюп на рейде
    const sx = Math.round(W * .45), sy = hy + Math.round(H * .08) + (((f >> 3) & 1) ? 1 : 0);
    R(x, sx - 12, sy, 24, 3, '#0e1014'); R(x, sx - 10, sy + 3, 20, 1, '#0e1014'); R(x, sx + 12, sy - 1, 3, 1, '#0e1014'); line(x, sx + 12, sy - 1, sx + 20, sy - 4, '#0e1014');
    for (const [m, h] of [[-5, 22], [4, 26]]) { R(x, sx + m, sy - h, 1, h, '#0e1014'); R(x, sx + m - 4, sy - h + 5, 9, 1, '#0e1014'); R(x, sx + m - 5, sy - h + 12, 11, 1, '#0e1014'); }
    line(x, sx - 5, sy - 22, sx + 4, sy - 26, '#0e1014'); line(x, sx + 4, sy - 26, sx + 18, sy - 3, '#14181e');
    P(x, sx + 4, sy - 27, K.win); P(x, sx - 9, sy + 1, '#d8a830');
    for (let k = 0; k < 4; k++) if (hash(k, f >> 1) < .7) R(x, sx - 10 + k * 2, sy + 5 + k * 2, 18 - k * 4, 1, '#1a1e30');
    P(x, sx + 4, sy + 9 + ((f >> 2) & 1), '#a88038');
    // байдарки
    for (let i = 0; i < 2; i++) {
      const bx = Math.round((W * (.12 + i * .2) + f * (.28 + i * .07)) % (W * .62)) + Math.round(W * .12), by = hy + Math.round(H * (.2 + i * .1));
      R(x, bx - 8, by, 17, 1, '#a8987a'); P(x, bx - 9, by - 1, '#a8987a'); P(x, bx + 9, by - 1, '#a8987a'); R(x, bx - 7, by + 1, 15, 1, '#0e1220');
      for (const o of [-4, 3]) { R(x, bx + o, by - 2, 2, 2, '#2a221a'); P(x, bx + o, by - 3, '#3a2e22'); P(x, bx + o + 1, by - 3, '#c8b890'); const ph = ((f >> 2) + i + (o > 0 ? 1 : 0)) & 1; line(x, bx + o - 3, by - (ph ? 4 : 0), bx + o + 3, by - (ph ? 0 : 4), '#4a3a28'); }
    }
    // дымки над городом
    for (const [ox, k] of [[.8, 0], [.85, 1], [.92, 2], [.7, 3]]) { const X = Math.round(W * ox), Y = hy - 10 - (k === 3 ? Math.round(H * .2) + 10 : 0); for (let j = 0; j < 6; j++) { const yy = Y - j * 2, dx = Math.round(Math.sin((f + k * 7) / 9 + j * .6) * (j * .4)) + (j >> 1); x.fillStyle = `rgba(160,160,176,${(.32 - j * .045).toFixed(3)})`; x.fillRect(X + dx, yy, 2, 2); } }
  }
  function harborBg(g, W, H) {
    const sy = Math.round(H * .62);
    bands(g, 0, 0, W, sy, ['#56667c', '#62748a', '#708298', '#8092a6', '#92a2b4', '#a6b4c2', '#b8c4cc']);
    ridge(g, 0, W, sy - 2, X => H * .2 + Math.sin(X / 21) * H * .05 + Math.sin(X / 8.3) * H * .015 + Math.max(0, Math.sin(X / 57 + 2)) * H * .1, '#6a7a90', '#7a8aa0', '#d6dee8', '#f0f4f8', H * .24);
    ridge(g, 0, W, sy, X => H * .1 + Math.sin(X / 17 + 1) * H * .03 + Math.sin(X / 7) * H * .01, '#2e4038', '#3a5044');
    for (let X = 2; X < W; X += 4) { const h = H * .1 + Math.sin(X / 17 + 1) * H * .03 + Math.sin(X / 7) * H * .01; sil(g, X, Math.round(sy - h) + 4, 5 + (hash(X, 3) * 4 | 0), '#243630', '#3e584a'); }
    bands(g, 0, sy, W, H - sy, ['#3e5874', '#34506c', '#2c4662', '#243c58', '#1e344e']);
    const qx = Math.round(W * .58);
    // пристань
    R(g, qx, sy - 4, W - qx, 4, '#8a6a48'); R(g, qx, sy - 4, W - qx, 1, '#a8885e'); for (let i = qx + 3; i < W; i += 6) R(g, i, sy - 3, 1, 3, '#6a5034');
    R(g, qx, sy, W - qx, 2, 'rgba(8,14,24,.5)');
    R(g, qx, sy, W - qx, 4, '#4a3826'); R(g, qx, sy + 1, W - qx, 1, '#6a5034'); for (let i = qx + 2; i < W; i += 10) { R(g, i, sy + 4, 2, 5, '#2a2018'); for (let y = sy + 10; y < sy + 18; y += 2) if (hash(i, y) < .6) R(g, i + (y & 2 ? 1 : 0), y, 2, 1, '#1a2c42'); }
    // склады и контора
    const B = [[.04, .17, .22, 'log'], [.24, .21, .3, 'paint'], [.48, .14, .18, 'log'], [.65, .1, .14, 'plank'], [.78, .19, .24, 'log']];
    for (const [a, bw, bh, kind] of B) {
      const X = qx + Math.round((W - qx) * a), w = Math.round((W - qx) * bw), h = Math.round(H * bh * .62), top = sy - 4 - h;
      if (X + 4 > W) continue;
      const wc = kind === 'paint' ? '#c8a050' : kind === 'plank' ? '#8a7a62' : '#8a5a34';
      R(g, X + w, top + 2, 2, h, 'rgba(10,14,24,.35)');
      R(g, X, top, w, h, wc); for (let y = top + 1; y < sy - 4; y += 2) R(g, X, y, w, 1, sh(wc, kind === 'log' ? .8 : .9)); R(g, X + w - 2, top, 2, h, sh(wc, .72));
      const rh = Math.max(4, Math.round(w * .22)); for (let j = 0; j < rh; j++) { const ins = Math.round((rh - 1 - j) * 1.1); R(g, X - 1 + ins, top - rh + j, w + 2 - ins * 2, 1, j === rh - 1 ? '#3e3a36' : j < 2 ? '#7a7068' : '#5e5650'); P(g, X + w - ins, top - rh + j, '#4a4440'); }
      if (kind === 'paint') { for (let wy = top + 4; wy < sy - 10; wy += 9) for (let wx = X + 4; wx < X + w - 5; wx += 6) { R(g, wx, wy, 2, 3, '#3a4a5a'); R(g, wx, wy - 1, 2, 1, '#ece4cc'); } }
      else { const dw = Math.max(4, Math.round(w * .3)); R(g, X + Math.round((w - dw) / 2), sy - 4 - Math.round(h * .55), dw, Math.round(h * .55), '#2a1e14'); R(g, X + Math.round((w - dw) / 2), sy - 4 - Math.round(h * .55), 1, Math.round(h * .55), '#6a4a2a'); }
      if (kind === 'log' && a < .1) { R(g, X + 2, top + 2, w - 4, 4, '#1e2e5a'); for (let i = X + 4; i < X + w - 4; i += 2) P(g, i, top + 3 + (i & 2 ? 1 : 0), K.gold); }
    }
    // кран-журавль с тюком
    const cx = qx + Math.round((W - qx) * .02); R(g, cx, sy - 44 * H / 220, 2, 40 * H / 220, '#4a3020'); line(g, cx, Math.round(sy - 44 * H / 220), cx - 24, Math.round(sy - 34 * H / 220), '#4a3020', 2);
    R(g, cx - 23, Math.round(sy - 34 * H / 220), 1, Math.round(14 * H / 220), '#c8c8c0'); R(g, cx - 26, Math.round(sy - 20 * H / 220), 7, 5, '#6a4a2a'); R(g, cx - 26, Math.round(sy - 20 * H / 220), 7, 1, '#8a6a40');
    // товары на пристани
    for (let i = 0; i < 5; i++) { const X = qx + 30 + i * 7; if (X > W - 8) break; R(g, X, sy - 10, 5, 6, i & 1 ? '#7a5230' : '#5e4a36'); R(g, X, sy - 8, 5, 1, '#3a2a1a'); P(g, X, sy - 10, '#a07040'); }
    for (let i = 0; i < 3; i++) { const X = W - 30 + i * 6; if (X < qx) continue; ell(g, X, sy - 7, 3, 2, '#4a3226'); P(g, X - 2, sy - 8, '#8a7060'); }
    // флаг компании
    const fx = W - 12; R(g, fx, sy - 50 * H / 220, 1, 46 * H / 220, '#2a1e14');
    const ft = Math.round(sy - 50 * H / 220); R(g, fx + 1, ft, 9, 2, '#f0f0f0'); R(g, fx + 1, ft + 2, 9, 2, '#2848a8'); R(g, fx + 1, ft + 4, 9, 2, '#c82020');
  }
  function harbor(x, W, H, f) {
    W = W | 0; H = H | 0; const sy = Math.round(H * .62);
    x.drawImage(memo('hbbg' + W + 'x' + H, () => { const [c, g] = cv(W, H); harborBg(g, W, H); return c; }), 0, 0);
    const r = rng(11);
    for (let i = 0; i < 5; i++) { const cx = (r() * W + f * .15 * (1 + i % 2)) % (W + 80) - 40, cy = 6 + r() * H * .22, cw = 20 + r() * 40; ell(x, cx | 0, cy | 0, cw / 2 | 0, 3, '#c4ccd4'); ell(x, (cx - 6) | 0, (cy - 2) | 0, cw / 4 | 0, 2, '#dce2e8'); dith(x, (cx - cw / 2) | 0, (cy + 2) | 0, cw | 0, 2, '#a8b4c0'); }
    for (let i = 0; i < 34; i++) { const xx = (hash(i, 7) * W + f * (.4 + hash(i, 8) * .6)) % W, yy = sy + 3 + hash(i, 9) * (H - sy - 4); R(x, xx | 0, yy | 0, 3 + hash(i, 5) * 4 | 0, 1, hash(i, 6) < .5 ? '#5a7890' : '#4a6884'); }
    for (let i = 0; i < 4; i++) {
      const gx = ((hash(i, 21) * W + f * (.8 + i * .25)) % (W + 30)) - 15 | 0, gy = Math.round(H * (.12 + hash(i, 22) * .25) + Math.sin(f / 7 + i * 2) * 4), up = ((f >> 2) + i) & 1;
      P(x, gx, gy, '#f4f6f8'); P(x, gx - 1, gy - (up ? 1 : 0), '#f4f6f8'); P(x, gx + 1, gy - (up ? 1 : 0), '#f4f6f8'); P(x, gx - 2, gy - (up ? 2 : 0) + (up ? 0 : 1), '#3a3e44'); P(x, gx + 2, gy - (up ? 2 : 0) + (up ? 0 : 1), '#3a3e44');
    }
  }
  /* ---------- портреты 40x48 ---------- */
  const POR = {
    gov_fr: { sk: '#f0c8a0', robe: '#203890', hat: 'bicorne', ep: 1, hair: '#6a4a2a', bg: '#5a7ab8' },
    gov_gb: { sk: '#f0c8a0', robe: '#b01c1c', hat: 'bicorne', ep: 1, hair: '#d8c8a0', bg: '#7a5a3a' },
    dir: { sk: '#f0c8a0', robe: '#2a2a2a', hat: 'top', cravat: 1, hair: '#8a8a8a', side: 1, bg: '#4a6a5a' },
    clerk: { sk: '#f0c8a0', robe: '#5a4a3a', hair: '#3a2a1a', glasses: 1, cravat: 1, bg: '#8a7a5a' },
    doctor: { sk: '#e8c098', robe: '#1a1a1a', hair: '#c8c8c8', beard: '#c8c8c8', cravat: 1, bg: '#5a6a7a' },
    priest: { sk: '#f0c8a0', robe: '#1a1a1a', collar: 1, hair: '#5a4a3a', bg: '#6a5a7a' },
    captain: { sk: '#e0b088', robe: '#1c2c5c', hat: 'cap', hc: '#1c2c5c', ep: 1, beard: '#5a3a1a', bg: '#3a6a9a' },
    signare: { sk: '#a8704a', robe: '#e8c040', hat: 'wrap', hc: '#c83a2a', fem: 1, bg: '#9a5a3a' },
    interp: { sk: '#6a3a1c', robe: '#3a6cc8', hat: 'kufi', hc: '#f0f0f0', bg: '#8a6a3a' },
    brak: { sk: '#5a3018', robe: '#2c4ca8', hat: 'kufi', hc: '#c8a030', gold: 1, bg: '#a87830' },
    emir: { sk: '#a8744a', robe: '#f0ece0', hat: 'veil', hc: '#283c9c', bg: '#c8a860' },
    damel: { sk: '#4a2810', robe: '#c86020', hat: 'cap', hc: '#c81c1c', gold: 1, bg: '#8a3a4a' },
    almamy: { sk: '#4a2810', robe: '#f0f0e8', hat: 'turban', hc: '#f0f0e8', beard: '#1a1a1a', bg: '#3a7a4a' },
    mansa: { sk: '#5a3018', robe: '#7a3a9a', hat: 'kufi', hc: '#e8c040', gold: 1, bg: '#c86030' },
    almamyfj: { sk: '#5a3420', robe: '#2a7a4a', hat: 'turban', hc: '#f0f0e8', beard: '#c8c8c8', bg: '#6a4a9a' },
    koya: { sk: '#4a2810', robe: '#c83a3a', hat: 'cap', hc: '#1a1a1a', stripes: '#e8e0c0', bg: '#2a8a8a' },
    umar: { sk: '#5a3018', robe: '#f0f0e8', hat: 'turban', hc: '#f0f0e8', beard: '#1a1a1a', sash: '#2a8a3a', bg: '#2a5a3a' },
    board: { sk: '#f0d0b0', robe: '#1a1a2a', hair: '#f0f0f0', side: 1, cravat: 1, bg: '#5a3a2a' },
    merchant: { sk: '#f0c8a0', robe: '#6a3a1a', hat: 'top', cravat: 1, bg: '#7a6a3a' },
    pt: { sk: '#e0b088', robe: '#2a5a3a', hat: 'bicorne', beard: '#3a2a1a', bg: '#7a8a5a' },
    us: { sk: '#6a3a1c', robe: '#2a2a3a', hat: 'top', cravat: 1, bg: '#5a5a8a' },
    worker: { sk: '#5a3018', robe: '#c8b890', hat: 'kufi', hc: '#8a6a3a', bg: '#9a7a4a' }
  };
  function portrait(k) {
    return memo('p' + k, () => {
      const s = POR[k] || POR.clerk; const [c, x] = cv(40, 48);
      R(x, 0, 0, 40, 48, s.bg); dith(x, 0, 0, 40, 14, sh(s.bg, 1.18)); R(x, 0, 0, 40, 8, sh(s.bg, 1.18)); dith(x, 0, 30, 40, 18, sh(s.bg, .8));
      const sk = s.sk, sd = sh(sk, .8), dk = sh(sk, .55);
      ell(x, 20, 47, 18, 10, s.robe); dith(x, 24, 38, 16, 10, sh(s.robe, .7));
      if (s.stripes) for (let i = 6; i < 36; i += 4) R(x, i, 39, 1, 9, s.stripes);
      if (s.ep) { R(x, 4, 37, 8, 3, '#e8c040'); R(x, 28, 37, 8, 3, '#e8c040'); for (let i = 4; i < 12; i += 2) { P(x, i, 40, '#c89820'); P(x, i + 24, 40, '#c89820'); } }
      if (s.sash) line(x, 8, 38, 30, 47, s.sash, 2);
      R(x, 16, 29, 8, 8, sd);
      if (s.collar) R(x, 18, 35, 4, 3, '#f8f8f8');
      if (s.cravat) { R(x, 16, 35, 8, 3, '#f0f0f0'); R(x, 19, 38, 2, 3, '#e0e0e0'); }
      if (s.gold) for (let i = 13; i < 28; i += 2) P(x, i, 37 + (i > 17 && i < 23 ? 1 : 0), '#e8c040');
      ell(x, 20, 20, 8, 10, sk); for (let j = 12; j < 30; j++) { const w = Math.round(8 * Math.sqrt(Math.max(0, 1 - (j - 20) * (j - 20) / 110))); R(x, 20 + w - 2, j, 2, 1, sd); }
      R(x, 11, 19, 2, 4, sk); R(x, 27, 19, 2, 4, sd);
      R(x, 15, 19, 3, 1, '#f0f0f0'); R(x, 22, 19, 3, 1, '#f0f0f0'); P(x, 16, 19, '#1a1010'); P(x, 23, 19, '#1a1010');
      R(x, 15, 17, 3, 1, dk); R(x, 22, 17, 3, 1, dk);
      R(x, 20, 20, 1, 4, sh(sk, .75)); P(x, 19, 24, sh(sk, .68)); P(x, 21, 24, sh(sk, .68));
      R(x, 18, 27, 5, 1, sh(sk, .58)); P(x, 17, 26, sh(sk, .7)); P(x, 23, 26, sh(sk, .7));
      if (s.hair) { ell(x, 20, 12, 8, 3, s.hair); if (s.side) { R(x, 11, 13, 2, 7, s.hair); R(x, 27, 13, 2, 7, s.hair); } }
      if (s.glasses) { for (const X of [14, 21]) { R(x, X, 18, 5, 1, '#8a8a8a'); R(x, X, 20, 5, 1, '#8a8a8a'); P(x, X, 19, '#8a8a8a'); P(x, X + 4, 19, '#8a8a8a'); } P(x, 19, 19, '#8a8a8a'); P(x, 20, 19, '#8a8a8a'); }
      if (s.beard) { ell(x, 20, 27, 8, 4, s.beard); R(x, 12, 21, 2, 6, s.beard); R(x, 27, 21, 2, 6, s.beard); R(x, 18, 26, 5, 1, sh(s.beard, .5)); }
      if (s.fem) { P(x, 11, 24, '#e8c040'); P(x, 28, 24, '#e8c040'); P(x, 11, 25, '#e8c040'); P(x, 28, 25, '#e8c040'); }
      const hc = s.hc || '#1a1a1a';
      switch (s.hat) {
        case 'bicorne': ell(x, 20, 8, 15, 4, '#1a1a1a'); R(x, 5, 9, 30, 3, '#1a1a1a'); R(x, 6, 12, 28, 1, '#c8a030'); ell(x, 20, 8, 2, 2, s.robe === '#b01c1c' ? '#e8e8e8' : '#c82020'); break;
        case 'top': R(x, 12, 0, 16, 11, '#1a1a1a'); R(x, 9, 10, 22, 2, '#1a1a1a'); R(x, 12, 8, 16, 1, '#5a3a2a'); R(x, 13, 1, 2, 7, '#3a3a3a'); break;
        case 'turban': ell(x, 20, 10, 11, 6, hc); R(x, 10, 9, 20, 1, sh(hc, .82)); R(x, 11, 12, 18, 1, sh(hc, .82)); R(x, 12, 6, 14, 1, sh(hc, .9)); break;
        case 'veil': ell(x, 20, 10, 11, 6, hc); R(x, 10, 9, 20, 1, sh(hc, .8)); R(x, 12, 23, 17, 9, hc); R(x, 12, 26, 17, 1, sh(hc, .8)); R(x, 12, 29, 17, 1, sh(hc, .8)); break;
        case 'kufi': R(x, 12, 5, 16, 7, hc); R(x, 13, 4, 14, 1, hc); for (let i = 13; i < 27; i += 3) { P(x, i, 7, sh(hc, .65)); P(x, i + 1, 9, sh(hc, .65)); } break;
        case 'cap': ell(x, 20, 8, 9, 4, hc); R(x, 11, 9, 18, 3, hc); R(x, 11, 11, 18, 1, sh(hc, .6)); break;
        case 'wrap': R(x, 11, 0, 18, 13, hc); for (let j = 1; j < 13; j += 3) R(x, 11, j, 18, 1, '#e8c040'); ell(x, 27, 2, 4, 3, sh(hc, 1.2)); break;
      }
      R(x, 0, 0, 40, 1, '#000'); R(x, 0, 47, 40, 1, '#000'); R(x, 0, 0, 1, 48, '#000'); R(x, 39, 0, 1, 48, '#000');
      return c;
    });
  }


  function init() { if (!tiles.ocean) buildTiles(); }
  return {
    cv, R, P, rng, hash, dith, dith4, ell, line, sh, outline, memo, get, IMG, K, init,
    tiles, TERK, river, fig, counter, ship, sett, good,
    cell, bld, BSZ, walker, WALKERS, spruce,
    portrait, POR, tex, text: null, titleScene, harbor
  };
})();

/* Чёткий пиксельный текст для канваса: рисуем шрифтом и обрезаем полупрозрачность. */
ART.text = function (s, col = '#f8f0d0', out = '#000', size = 8, bold = 0) {
  return ART.memo('t' + s + col + out + size + bold, () => {
    const f = `${bold ? 700 : 400} ${size}px Pix, monospace`;
    const [m, mx] = ART.cv(4, 4); mx.font = f; const w = Math.ceil(mx.measureText(s).width) + 4, h = size + 5;
    const [a, ax] = ART.cv(w, h); ax.font = f; ax.fillStyle = '#fff'; ax.fillText(s, 2, size + 1);
    const d = ax.getImageData(0, 0, w, h), p = d.data; for (let i = 3; i < p.length; i += 4) p[i] = p[i] > 110 ? 255 : 0; ax.putImageData(d, 0, 0);
    ax.globalCompositeOperation = 'source-in'; ax.fillStyle = col; ax.fillRect(0, 0, w, h); ax.globalCompositeOperation = 'source-over';
    return out ? ART.outline(a, out) : a;
  });
};
