'use strict';
/* ART2 - дополнительная процедурная пиксельная графика "Imperialism: Русская Америка" (Российско-американская компания, 1799-1930).
   Все портреты (ART.POR + ART.portrait 40×48, крупные 56×72 с настроениями, мини-лица 24×24, генератор правителей),
   фоны аудиенций, Дом правителя на Кекуре, текстуры и рамки семи эпох, стол и кабинет правителя, значки писем,
   эпилоги, карточки помощи, гравюры открытий и событий, украшения карты (роза, картуш, байдарки, дым, флаги), сургуч, пометки на полях.
   Всё рисуется кодом, без картинок. Зависит от ART (art.js): cv, P, line, ell, dith, sh, outline, memo, rng, hash.
   Статичное кэшируется через ART.memo; анимированные функции принимают номер кадра f (счётчик 16 кадров/с). Свет сверху-слева. */
const ART2 = (() => {
  const { cv, P, line, sh, outline, memo, rng, hash } = ART;
  /* обёртки с округлением: дробные координаты дали бы сглаживание */
  const R = (x, X, Y, w, h, c) => { x.fillStyle = c; x.fillRect(Math.round(X), Math.round(Y), Math.round(w), Math.round(h)); };
  const ell = (x, cx, cy, rx, ry, c) => ART.ell(x, Math.round(cx), Math.round(cy), Math.max(0, Math.round(rx)), Math.max(0, Math.round(ry)), c);
  const dith = (x, X, Y, w, h, c, ph = 0) => ART.dith(x, Math.round(X), Math.round(Y), Math.round(w), Math.round(h), c, ph);
  const dith4 = (x, X, Y, w, h, c, ph = 0) => { X = Math.round(X); Y = Math.round(Y); x.fillStyle = c; for (let j = 0; j < h; j += 2) for (let i = (((j >> 1) + ph) & 1) * 2; i < w; i += 4) x.fillRect(X + i, Y + j, 1, 1); };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const rgb = h => { const n = parseInt(h.slice(1, 7), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const hex = (r, g, b) => '#' + ((1 << 24) + (clamp(Math.round(r), 0, 255) << 16) + (clamp(Math.round(g), 0, 255) << 8) + clamp(Math.round(b), 0, 255)).toString(16).slice(1);
  const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return hex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); };
  const lum = h => { const [r, g, b] = rgb(h); return .299 * r + .587 * g + .114 * b; };
  const box = (x, X, Y, w, h, c) => { R(x, X, Y, w, 1, c); R(x, X, Y + h - 1, w, 1, c); R(x, X, Y, 1, h, c); R(x, X + w - 1, Y, 1, h, c); };
  const frame1 = (x, W, H, c = '#1a140e') => box(x, 0, 0, W, H, c);
  const RD = Math.round;
  /* мягкий ореол света: шахматные пиксели внутри эллипса */
  function glow(x, cx, cy, rx, ry, c, ph = 0) { cx = RD(cx); cy = RD(cy); for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) { const d = (i * i) / (rx * rx + .5) + (j * j) / (ry * ry + .5); if (d <= 1 && ((i + j + ph) & 1) === 0 && (d < .55 || ((i ^ j) & 2) === 0)) P(x, cx + i, cy + j, c); } }
  function bands(x, X, Y, w, h, cols) { const n = cols.length, bh = h / n; for (let i = 0; i < n; i++) { const y0 = Y + RD(i * bh), y1 = Y + RD((i + 1) * bh); R(x, X, y0, w, y1 - y0, cols[i]); if (i) dith(x, X, y0 - 1, w, 2, cols[i]); } }
  function ring(x, cx, cy, rx, ry, c) { const n = Math.max(12, RD((rx + ry) * 4)); for (let a = 0; a < n; a++) { const t = a / n * Math.PI * 2; P(x, RD(cx + Math.cos(t) * rx), RD(cy + Math.sin(t) * ry), c); } }
  function hatch(x, X, Y, w, h, c, step = 2) { for (let k = -h; k < w; k += step) for (let j = 0; j < h; j++) { const i = k + j; if (i >= 0 && i < w && (i + j) % step === 0) P(x, X + i, Y + h - 1 - j, c); } }
  function tri(x, cx, top, h, w0, w1, c) { for (let j = 0; j < h; j++) { const w = RD(w0 + (w1 - w0) * j / Math.max(1, h - 1)); R(x, cx - w, top + j, w * 2 + 1, 1, c); } }

  /* ---------- палитра севера (32 цвета, как в документе 6) ---------- */
  const K = {
    sea0: '#0e1824', sea1: '#1a2e3e', sea2: '#2a4658', sea3: '#466478', seaL: '#7a98a8', foam: '#c8d8e0',
    sp0: '#10241a', sp1: '#1a3624', sp2: '#284c32', mead: '#7a8c3a', meadL: '#9aa850',
    st0: '#2e343c', st1: '#4a525c', st2: '#6e7882', st3: '#9aa4ae', snow: '#f0f4f8', snowS: '#c4d4e4',
    log: '#b08a58', logM: '#8a6640', logD: '#64462a', tes: '#7a7064', tesD: '#544c44',
    wax: '#a81c18', waxD: '#6a1010', navy: '#1c2848', navyL: '#2e3e66', gold: '#e0b040', goldD: '#a87a20', goldL: '#f8e088',
    win: '#f8d878', winD: '#e0a040', ok: '#58b048', bad: '#d84030', brass: '#d0a040', brassD: '#8a6418', brassL: '#f0d080',
    iron: '#34363c', ironL: '#6a6e78', ink: '#2a1c10', sep: '#5a3e22', sepD: '#3a2614', sepL: '#8a6a44', paper: '#e8dcc0',
    red: '#b82820', redD: '#7a1810', white: '#ece8e0', black: '#16120e', silver: '#c8ccd0', silverD: '#8a9098', cloth: '#2c5a3a'
  };
  const SKY = ['#7e94a6', '#8ea4b4', '#a0b4c2', '#b4c4d0', '#c8d4dc'];      // пасмурный северный день
  const SKYC = ['#4a76a6', '#5c88b2', '#7a9ebe', '#9ab4ca', '#bccad4'];     // ясный холодный
  const SKYE = ['#1e2040', '#382e52', '#5a3a5a', '#84485a', '#b0665a', '#d49a6a'];  // вечер
  const SKYN = ['#080c18', '#0e1428', '#16203a', '#20304e'];               // зимняя ночь
  const SKYW = ['#5a8ed0', '#70a0d8', '#8cb6e0', '#acc8e6', '#e4dcc0'];     // Калифорния

  /* ---------- пейзаж ---------- */
  /* ель (ситкинская, ярусами): основание Y, высота h */
  function spruce(x, X, Y, h, c1 = K.sp2, c2 = K.sp0, snow = 0) {
    X = RD(X); Y = RD(Y); h = Math.max(4, RD(h));
    R(x, X, Y - 2, 1, 2, '#3a2a1a');
    for (let j = 0; j < h - 1; j++) {
      const t = j / (h - 1), tier = (j % 4) / 3, hw = Math.max(0, RD((.4 + t * h * .3) * (.7 + .3 * tier)));
      R(x, X - hw, Y - h + j, hw * 2 + 1, 1, c2); R(x, X - hw, Y - h + j, hw + 1, 1, c1);
      if (snow && j % 4 === 0 && hw > 0) { R(x, X - hw, Y - h + j, hw + 1, 1, K.snow); P(x, X + 1, Y - h + j, K.snowS); }
    }
    P(x, X, Y - h - 1, c1);
  }
  /* хребет гор: шум по x, снежные шапки выше snowY */
  function ridge(x, X0, W, baseY, amp, seed, col, snowCol, snowFrac = .45, shade) {
    const r = rng(seed), pk = []; let n = 0;
    for (let i = 0; i < 6; i++) pk.push([r() * W, .4 + r() * .6, 10 + r() * 30]);
    const hgt = i => { let v = 0; for (const [px, a, w] of pk) v = Math.max(v, a * Math.max(0, 1 - Math.abs(i - px) / (w + W * .12))); return v + Math.sin(i * .21 + seed) * .03 + Math.sin(i * .07 + seed * 2) * .05; };
    for (let i = 0; i < W; i++) {
      const v = clamp(hgt(i), 0, 1.2), top = RD(baseY - v * amp), hl = hgt(i - 1) < v;
      R(x, X0 + i, top, 1, baseY - top + 1, hl ? col : (shade || sh(col, .8)));
      if (snowCol && v > 1 - snowFrac) { const sd = RD((v - (1 - snowFrac)) * amp * .7) + 1; R(x, X0 + i, top, 1, sd, hl ? snowCol : sh(snowCol, .82)); if (hash(i, seed) < .4) P(x, X0 + i, top + sd, hl ? snowCol : sh(snowCol, .82)); }
      n++;
    }
    return n;
  }
  /* потухший вулкан (Эджкомб за Ситкинским заливом) */
  function volcano(x, cx, baseY, w, h, col = '#7a8898', snow = K.snow) {
    for (let j = 0; j < h; j++) { const t = j / h, hw = RD(w * .08 + w * .5 * Math.pow(t, 1.25)); const y = baseY - h + j; R(x, cx - hw, y, hw + 1, 1, col); R(x, cx + 1, y, hw, 1, sh(col, .8)); if (t < .38) { R(x, cx - hw, y, hw + 1, 1, snow); R(x, cx + 1, y, hw, 1, sh(snow, .84)); for (let k = 0; k < 3; k++) if (hash(j, k + 3) < .5) P(x, cx - hw + RD(hash(j, k) * hw * 2), y + 1, col); } }
    R(x, cx - RD(w * .08), baseY - h, RD(w * .16) + 1, 1, sh(snow, .9));
  }
  /* море: полосы и бегущие гребни */
  function sea(x, X, Y, w, h, f = 0, cols = [K.sea3, K.sea2, K.sea1, K.sea0], seed = 1, spd = 1) {
    bands(x, X, Y, w, h, cols);
    const n = RD(w * h / 60);
    for (let i = 0; i < n; i++) { const yy = Y + 1 + RD(hash(i, seed) * (h - 2)), d = (yy - Y) / h, xx = X + ((hash(i, seed + 1) * w + f * spd * (.3 + d * .7) * (hash(i, 9) < .5 ? 1 : -1)) % w + w) % w; R(x, xx, yy, 2 + RD(d * 4), 1, d < .3 ? K.foam : mix(K.seaL, cols[cols.length - 1], d * .6)); }
  }
  function cloud(x, X, Y, w, c = '#e8eef2', d = '#b4c0ca') { ell(x, X, Y, w, 2, c); ell(x, X - (w >> 1), Y + 1, w >> 1, 2, c); ell(x, X + (w >> 1), Y, w >> 1, 3, c); R(x, X - w, Y + 2, w * 2, 1, d); dith(x, X - w, Y + 1, w * 2, 1, d); }
  function gull(x, X, Y, f, c = '#f0f0ec') { const u = (f >> 2) & 1; X = RD(X); Y = RD(Y); P(x, X, Y, c); P(x, X - 1, Y - u, c); P(x, X + 1, Y - u, c); P(x, X - 2, Y - 1 + u, '#2a2a2a'); P(x, X + 2, Y - 1 + u, '#2a2a2a'); }
  function raven(x, X, Y, f) { const u = (f >> 2) & 1; X = RD(X); Y = RD(Y); R(x, X - 1, Y, 3, 1, '#14141a'); P(x, X - 2, Y - u, '#14141a'); P(x, X + 2, Y - u, '#14141a'); P(x, X - 3, Y - 1 + u, '#14141a'); P(x, X + 3, Y - 1 + u, '#14141a'); }
  function snowfall(x, W, H, f, n = 40, seed = 5, c = '#f0f4f8') { for (let i = 0; i < n; i++) { const X = (hash(i, seed) * W + Math.sin((f + i * 7) / 9) * 3) % W, Y = (hash(i, seed + 1) * H + f * (.4 + hash(i, seed + 2) * .5)) % H; P(x, X, Y, c); } }

  /* ---------- суда ---------- */
  /* парусник в профиль, нос вправо; s - масштаб (1 = 30 px), kind: brig | sloop | frigate */
  function shipSail(x, X, Y, s, flag = 'rac', kind = 'brig', f = 0, hull = '#2e241c') {
    X = RD(X); Y = RD(Y);
    const L = RD(30 * s), hh = Math.max(2, RD(5 * s));
    for (let j = 0; j < hh; j++) R(x, X + j + (j === 0 ? -1 : 0), Y + j, L - j * 2 + (j === 0 ? 3 : 0), 1, j === 0 ? '#b89a60' : sh(hull, 1 - j * .05));
    if (s >= .8) { R(x, X + 2, Y + 1, L - 4, 1, kind === 'frigate' ? '#d8d0b8' : sh(hull, .7)); for (let i = X + 4; i < X + L - 4; i += Math.max(3, RD(4 * s))) P(x, i, Y + 1, '#0e0a06'); }
    line(x, X + L - 1, Y, X + L + RD(7 * s), Y - RD(4 * s), '#3a2a1a');
    const masts = kind === 'sloop' ? [[.5, 24]] : kind === 'frigate' ? [[.22, 22], [.5, 27], [.76, 23]] : [[.32, 23], [.66, 26]];
    const sail = '#e4e0d4', sailD = '#b8b4a8', bil = Math.sin(f / 6) > 0 ? 1 : 0;
    for (const [mx, mh] of masts) {
      const px = X + RD(L * mx), h = RD(mh * s); R(x, px, Y - h, 1, h, '#3a2412');
      const nS = kind === 'sloop' ? 0 : 3;
      for (let k = 0; k < nS; k++) { const sw = RD((11 - k * 2.5) * s), sy = Y - h + 2 + RD(k * 6.5 * s), shh = Math.max(2, RD(5 * s)); R(x, px - (sw >> 1), sy, sw, shh, sail); R(x, px + (sw >> 1) - 1 + bil, sy, 1, shh, sailD); R(x, px - (sw >> 1), sy + shh - 1, sw, 1, sailD); }
      if (kind === 'sloop') { for (let j = 0; j < h - 3; j++) { const w = RD(j * .55); R(x, px - w - 1, Y - h + 2 + j, w + 1, 1, sail); } line(x, px, Y - h + 1, X + L + RD(6 * s), Y - RD(3 * s), sailD); for (let j = 0; j < h - 6; j++) R(x, px + 1, Y - h + 4 + j, RD(j * .35), 1, sail); }
    }
    if (kind !== 'sloop') { const px = X + L - 2; for (let j = 0; j < RD(12 * s); j++) R(x, px - RD(j * .5), Y - RD(14 * s) + j, RD(j * .5) + 1, 1, sail); }
    const fm = masts[masts.length - 1], fx = X + RD(L * (kind === 'sloop' ? .5 : masts[0][0])), fy = Y - RD(masts[0][1] * s);
    if (flag && s >= .5) flagW(x, X + 1, Y - RD(9 * s), flag, Math.max(3, RD(6 * s)), Math.max(2, RD(4 * s)), f * .4, s > 1 ? 1 : 0);
    if (flag && fm) R(x, fx, fy - 2, 1, 2, '#3a2412');
  }
  /* пароход: корпус, рубка, труба с дымом; f - кадр для дыма */
  function steamer(x, X, Y, s, flag = 'rac', f = 0, smokeOn = true) {
    X = RD(X); Y = RD(Y);
    const L = RD(34 * s), hh = Math.max(2, RD(5 * s));
    for (let j = 0; j < hh; j++) R(x, X + j, Y + j, L - j * 2 + (j === 0 ? 3 : 0), 1, j === 0 ? '#d8d0c0' : j === hh - 1 ? '#8a2a1a' : '#1e1e22');
    R(x, X + RD(L * .28), Y - RD(5 * s), RD(L * .44), RD(5 * s), '#e0d8c8'); R(x, X + RD(L * .28), Y - RD(5 * s), RD(L * .44), 1, '#f8f0e0');
    for (let i = X + RD(L * .3); i < X + RD(L * .7); i += 3) P(x, i, Y - RD(3 * s), '#3a4a5a');
    const fx = X + RD(L * .46), fw = Math.max(2, RD(3 * s)), fh = RD(10 * s);
    R(x, fx, Y - RD(5 * s) - fh, fw, fh, '#1a1a1a'); R(x, fx, Y - RD(5 * s) - fh + 1, fw, 1, '#c03020');
    R(x, X + RD(L * .2), Y - RD(16 * s), 1, RD(16 * s), '#3a2412'); R(x, X + RD(L * .78), Y - RD(14 * s), 1, RD(14 * s), '#3a2412');
    if (flag && s >= .5) flagW(x, X + 1, Y - RD(6 * s), flag, Math.max(3, RD(5 * s)), Math.max(2, RD(3 * s)), f * .4, 0);
    if (smokeOn) for (let k = 0; k < 5; k++) { const ph = ((f * .35 + k * 4) % 20) / 20, sx = fx + 1 - RD(ph * 18 * s), sy = Y - RD(5 * s) - fh - 2 - RD(ph * 9 * s); ell(x, sx, sy, Math.max(1, RD((1 + ph * 3) * s)), Math.max(1, RD((1 + ph * 2) * s)), mix('#3a3a3e', '#a8aab0', ph)); }
  }
  /* тлингитское долблёное каноэ с высоким носом, длина L */
  function canoe(x, X, Y, L, col = '#2a1a14', trim = '#a82820') {
    X = RD(X); Y = RD(Y);
    for (let i = 0; i < L; i++) { const t = i / (L - 1), e = Math.min(t, 1 - t), up = e < .12 ? RD((.12 - e) * 30) : 0; R(x, X + i, Y - up, 1, 2 + (up ? 0 : 1), col); if (up) P(x, X + i, Y - up, trim); }
    R(x, X + 3, Y, L - 6, 1, trim); R(x, X + 2, Y + 2, L - 4, 1, sh(col, .6));
  }
  /* двухлючная байдарка с гребцами в позиции X..X+L */
  function baidarkaAt(x, X, Y, L, f = 0, col = '#c8b07a', kam = '#d8c89c') {
    X = RD(X); Y = RD(Y);
    for (let i = 0; i < L; i++) { const t = i / (L - 1); const up = t > .9 ? 1 : 0; R(x, X + i, Y - up, 1, 1, i === L - 1 ? sh(col, .7) : col); }
    R(x, X + 1, Y + 1, L - 3, 1, sh(col, .55)); P(x, X + L - 1, Y - 2, sh(col, .7)); P(x, X, Y - 1, col);
    for (const k of [.35, .65]) { const px = X + RD(L * k); P(x, px, Y - 1, kam); P(x, px, Y - 2, '#8a5a3a'); P(x, px, Y - 3, '#e8dcb0'); const s = (f + RD(k * 4)) & 3; if (s < 2) { P(x, px - 1 - s, Y - 2 + s, '#6a4a2a'); P(x, px + 1 + s, Y - 2 - s, '#6a4a2a'); } else { P(x, px + 1, Y - 1, '#6a4a2a'); P(x, px - 1, Y - 3, '#6a4a2a'); } }
  }

  /* ---------- постройки ---------- */
  /* изба из брёвен: левый край X, низ Y; roof - тёс; snow - снежная шапка */
  function izba(x, X, Y, w, h, opt = {}) {
    X = RD(X); Y = RD(Y); const lg = opt.log || K.logM, rf = opt.roof || K.tes, rh = opt.rh || RD(w * .38);
    R(x, X, Y - h, w, h, lg); for (let j = Y - h + 1; j < Y; j += 2) R(x, X, j, w, 1, sh(lg, .78));
    R(x, X + w - 2, Y - h, 2, h, sh(lg, .7)); P(x, X - 1, Y - h + 1, sh(lg, .9)); P(x, X + w, Y - h + 2, sh(lg, .7));
    for (let j = 0; j < rh; j++) { const ww = RD((w + 4) * (j + 1) / rh); R(x, X + (w >> 1) - (ww >> 1), Y - h - rh + j, ww, 1, j % 2 ? sh(rf, .9) : rf); R(x, X + (w >> 1), Y - h - rh + j, ww - (ww >> 1), 1, sh(rf, .75)); }
    if (opt.snow) for (let j = 0; j < Math.min(rh, 3); j++) { const ww = RD((w + 4) * (j + 1) / rh); R(x, X + (w >> 1) - (ww >> 1), Y - h - rh + j, ww, 1, j === 2 ? K.snowS : K.snow); }
    const wn = Math.max(1, RD(w / 9));
    for (let i = 0; i < wn; i++) { const wx = X + RD((i + .5) * w / wn) - 1, wy = Y - h + RD(h * .3); R(x, wx, wy, 3, 3, opt.lit ? K.win : '#24303a'); P(x, wx + 1, wy + 1, opt.lit ? K.winD : '#3a4a58'); R(x, wx - 1, wy - 1, 5, 1, opt.trim || '#c8b080'); }
    if (opt.chim) { R(x, X + w - 6, Y - h - rh + 1, 2, 4, '#6a5a50'); }
  }
  /* деревянная церковь с луковкой и звонницей; X - центр, Y - низ, s - масштаб */
  function church(x, X, Y, s = 1, wall = '#d8c8a0', dome = '#3a7a6a', lit = false) {
    X = RD(X); Y = RD(Y); const w = RD(14 * s), h = RD(10 * s);
    R(x, X - (w >> 1), Y - h, w, h, wall); R(x, X + (w >> 1) - RD(3 * s), Y - h, RD(3 * s), h, sh(wall, .76));
    tri(x, X, Y - h - RD(4 * s), RD(4 * s), 1, (w >> 1) + 1, '#6a5a4c');
    const tw = RD(5 * s), th = RD(9 * s); R(x, X - (tw >> 1), Y - h - th, tw, th, wall); R(x, X + (tw >> 1) - 1, Y - h - th, 1, th, sh(wall, .76));
    const dy = Y - h - th - RD(3 * s); ell(x, X, dy, Math.max(1, RD(2.5 * s)), Math.max(1, RD(3 * s)), dome); P(x, X - 1, dy - 1, mix(dome, '#ffffff', .4));
    R(x, X, dy - RD(3 * s) - 3, 1, 4, K.gold); R(x, X - 1, dy - RD(3 * s) - 2, 3, 1, K.gold);
    R(x, X - 1, Y - RD(5 * s), 3, RD(5 * s), '#4a3020');
    for (const dx of [-RD(4 * s), RD(3 * s)]) R(x, X + dx, Y - h + RD(3 * s), 2, RD(3 * s), lit ? K.win : '#2a3440');
  }
  /* скала Кекур: центр cx, низ by, верх ty, полуширины по высоте */
  function kekur(x, cx, by, ty, wTop, wBot, seed = 3, col = '#5a5e5a') {
    const r = rng(seed);
    for (let y = ty; y <= by; y++) {
      const t = (y - ty) / Math.max(1, by - ty), hw = RD(wTop + (wBot - wTop) * Math.pow(t, .7)) + RD(Math.sin(y * .7 + seed) * 1.5);
      const lx = cx - hw - RD(r() * 2), rx = cx + hw + RD(r() * 2);
      R(x, lx, y, rx - lx, 1, col); R(x, cx + RD(hw * .3), y, rx - cx - RD(hw * .3), 1, sh(col, .72)); R(x, lx, y, 2, 1, mix(col, '#ffffff', .18));
      if (y % 5 === 0) R(x, lx + RD(r() * hw), y, 3 + RD(r() * 5), 1, sh(col, .6));
      if ((y + seed) % 7 === 0 && t < .8) { R(x, lx, y, 3 + RD(r() * 6), 1, K.sp1); }
    }
  }

  /* ---------- флаги ---------- */
  function flagPx(k, i, j, w, h) {
    const tri3 = ['#f4f4f0', '#2848a8', '#c82828'], b3 = Math.min(2, Math.floor(j * 3 / h));
    switch (k) {
      case 'ru': return tri3[b3];
      case 'rac': {   // триколор компании с орлом в белой полосе у древка
        if (b3 === 0 && w >= 6 && i >= 1 && i <= Math.max(2, RD(w * .3))) { const e = (i + j) & 1; return e ? '#2a2a2a' : '#c8a040'; }
        return tri3[b3];
      }
      case 'red': return (w >= 8 && i < 3 && j < 2) ? '#e8c040' : '#c81e1e';
      case 'us': { if (i < RD(w * .45) && j < RD(h * .55)) return ((i + j) & 1) && w >= 6 ? '#f0f0f0' : '#283c8c'; return j % 2 ? '#f0f0f0' : '#c02828'; }
      case 'br': { const cx = (w - 1) / 2, cy = (h - 1) / 2; if (Math.abs(i - cx) < Math.max(.6, w / 14) || Math.abs(j - cy) < Math.max(.6, h / 10)) return '#d02020'; const a = i / (w - 1), b = j / (h - 1); if (Math.min(Math.abs(a - b), Math.abs(a - 1 + b)) < 1.1 / Math.min(w, h)) return '#f0f0f0'; return '#24367c'; }
      case 'hbc': return (i < RD(w * .45) && j < RD(h * .5)) ? flagPx('br', i, j, RD(w * .45), RD(h * .5)) : '#b82020';
      case 'andr': { const a = i / (w - 1), b = j / (h - 1); return Math.min(Math.abs(a - b), Math.abs(a - 1 + b)) < 1.3 / Math.min(w, h) ? '#2848a8' : '#f4f4f0'; }
      case 'dom': { const cxx = RD(w * .36), cyy = RD(h * .5); return (Math.abs(i - cxx) < Math.max(1, w / 9) || Math.abs(j - cyy) < Math.max(1, h / 7)) ? '#2858a8' : '#f4f4f0'; }
      case 'free': return j < h / 2 ? '#f0c840' : '#1a1a1e';
      case 'corp': return (j < h * .3 || j >= h * .7) ? '#1e4a8a' : (i > w * .4 && i < w * .6 ? '#e0b040' : '#f0f0e8');
      case 'auto': return j < h / 3 ? '#2a6a8a' : j < h * 2 / 3 ? '#f0f0e8' : '#3a7a3a';
      case 'white': return tri3[b3];
      case 'esp': return (j < h / 4 || j >= h * 3 / 4) ? '#c81e1e' : '#f0c840';
      case 'mex': return ['#2a7a3a', '#f0f0e8', '#c81e1e'][Math.min(2, Math.floor(i * 3 / w))];
      case 'jp': { const d = (i - (w - 1) / 2) ** 2 + (j - (h - 1) / 2) ** 2; return d < (h * .3) ** 2 + .5 ? '#c81e1e' : '#f4f4f0'; }
      default: return k && k[0] === '#' ? k : tri3[b3];
    }
  }
  function flagW(x, X, Y, k, w, h, f, amp = 1) {
    X = RD(X); Y = RD(Y);
    for (let i = 0; i < w; i++) {
      const ph = Math.sin(i * .75 - f * .9), off = RD(amp * (ph + 1) / 2 * Math.min(1, (i + 1) / 3));
      const dk = Math.cos(i * .75 - f * .9) < -.35 && i > 1;
      for (let j = 0; j < h; j++) { const c0 = flagPx(k, i, j, w, h); P(x, X + i, Y + j + off, dk ? sh(c0, .78) : c0); }
    }
  }
  /* флаг на древке: древко в X, верх Y, высота hp */
  function flagPole(x, X, Y, hp, k, w, h, f = 0, amp = 1) { R(x, X, Y, 1, hp, '#3a2a1a'); P(x, X, Y - 1, K.gold); flagW(x, X + 1, Y, k, w, h, f, amp); }

  /* ---------- человечки 11×16 для сцен ---------- */
  /* o: sk кожа, c одежда, l ноги, hat (cap fur bic navy kerch bent spruce hood top slouch bud kepka klob), hc, robe (длиннополое),
        pose (stand walk up arm sit row), it (предмет: gun axe paddle bag flag paper fish), ic - цвет предмета */
  function man(o) {
    return memo('a2m' + JSON.stringify(o), () => {
      const [c, x] = cv(11, 16), X = 5, B = 15, sk = o.sk || SK[0], co = o.c || '#4a3a2a', lg = o.l || sh(co, .6), hc = o.hc || '#1e1a16';
      const sit = o.pose === 'sit', wk = o.pose === 'walk' ? (o.f || 0) & 1 : 0;
      if (sit) { R(x, X - 2, B - 2, 6, 2, lg); P(x, X + 3, B, '#1a1410'); }
      else if (o.robe) { R(x, X - 2, B - 5, 5, 5, co); R(x, X + 1, B - 5, 2, 5, sh(co, .78)); R(x, X - 2, B, 5, 1, sh(co, .6)); }
      else { R(x, X - 1 - wk, B - 3, 1, 3, lg); R(x, X + 1 + wk, B - 3, 1, 3, sh(lg, .82)); P(x, X - 1 - wk, B, '#1a1410'); P(x, X + 1 + wk, B, '#1a1410'); }
      const by = sit ? B - 6 : B - 7;
      R(x, X - 2, by, 5, 4, co); R(x, X + 1, by, 2, 4, sh(co, .8));
      if (o.belt) R(x, X - 2, by + 3, 5, 1, o.belt);
      if (o.trim) { P(x, X - 2, by, o.trim); P(x, X, by, o.trim); P(x, X + 2, by, o.trim); }
      const ps = o.pose;
      if (ps === 'up') { P(x, X - 3, by, co); P(x, X - 3, by - 1, co); P(x, X - 3, by - 2, sk); P(x, X + 3, by, co); P(x, X + 3, by - 1, co); P(x, X + 3, by - 2, sk); }
      else if (ps === 'arm') { P(x, X + 3, by, co); P(x, X + 3, by - 1, co); P(x, X + 3, by - 2, sk); R(x, X - 3, by, 1, 3, co); P(x, X - 3, by + 3, sk); }
      else if (ps === 'row') { R(x, X - 3, by + 1, 7, 1, co); P(x, X + 4, by + 1, sk); }
      else { R(x, X - 3, by, 1, 3, co); R(x, X + 3, by, 1, 3, sh(co, .8)); P(x, X - 3, by + 3, sk); P(x, X + 3, by + 3, sk); }
      const hy = by - 3;
      R(x, X - 1, hy, 3, 3, sk); P(x, X + 1, hy + 1, sh(sk, .78));
      if (o.beard) { R(x, X - 1, hy + 2, 3, 1, o.beard); P(x, X, hy + 3, o.beard); }
      if (o.hair) { R(x, X - 1, hy - 1, 3, 1, o.hair); P(x, X - 2, hy, o.hair); if (o.long) { P(x, X - 2, hy + 1, o.hair); P(x, X + 2, hy + 1, o.hair); P(x, X + 2, hy, o.hair); } }
      switch (o.hat) {
        case 'cap': R(x, X - 1, hy - 1, 3, 1, hc); P(x, X + 2, hy, hc); P(x, X, hy - 2, hc); break;
        case 'kepka': R(x, X - 1, hy - 1, 4, 1, hc); P(x, X, hy - 2, hc); break;
        case 'fur': R(x, X - 2, hy - 2, 5, 2, hc); P(x, X - 2, hy, hc); P(x, X + 2, hy, hc); break;
        case 'bic': R(x, X - 3, hy - 1, 7, 1, '#141414'); R(x, X - 1, hy - 2, 3, 1, '#141414'); P(x, X, hy - 2, K.gold); break;
        case 'navy': R(x, X - 2, hy - 1, 5, 1, hc); R(x, X - 1, hy - 2, 3, 1, hc); P(x, X + 2, hy, '#0e0e0e'); break;
        case 'kerch': R(x, X - 1, hy - 1, 3, 1, hc); P(x, X - 2, hy, hc); P(x, X + 2, hy, hc); P(x, X - 2, hy + 1, hc); P(x, X + 2, hy + 1, hc); break;
        case 'bent': R(x, X - 1, hy - 1, 4, 1, hc); P(x, X + 3, hy, hc); P(x, X - 1, hy - 2, '#e8e0c8'); break;
        case 'spruce': R(x, X - 3, hy - 1, 7, 1, hc); R(x, X - 1, hy - 3, 3, 2, hc); P(x, X, hy - 3, sh(hc, .7)); break;
        case 'hood': R(x, X - 2, hy - 1, 5, 1, hc); P(x, X - 2, hy, hc); P(x, X + 2, hy, hc); P(x, X - 2, hy + 1, hc); P(x, X + 2, hy + 1, hc); P(x, X - 1, hy - 1, '#d8ccb0'); break;
        case 'top': R(x, X - 2, hy - 1, 5, 1, '#141414'); R(x, X - 1, hy - 4, 3, 3, '#141414'); break;
        case 'slouch': R(x, X - 3, hy - 1, 7, 1, hc); R(x, X - 1, hy - 2, 3, 1, hc); break;
        case 'bud': R(x, X - 1, hy - 2, 3, 2, hc); P(x, X, hy - 3, hc); P(x, X, hy - 1, '#c81e1e'); break;
        case 'klob': R(x, X - 1, hy - 3, 3, 3, '#141416'); P(x, X - 2, hy, '#141416'); P(x, X + 2, hy, '#141416'); break;
      }
      const ic = o.ic || '#6a4a2a';
      if (o.it === 'gun') line(x, X + 3, by + 3, X + 3, by - 5, '#2a2a2a');
      else if (o.it === 'axe') { line(x, X + 3, by + 3, X + 3, by - 2, '#8a6a3a'); R(x, X + 3, by - 2, 2, 2, '#9aa0a8'); }
      else if (o.it === 'paddle') { line(x, X + 3, by - 4, X + 3, B - 1, '#8a6a3a'); R(x, X + 3, B - 3, 2, 3, '#b08850'); }
      else if (o.it === 'bag') R(x, X + 3, by + 1, 2, 3, ic);
      else if (o.it === 'paper') R(x, X + 3, by, 2, 3, '#f0ece0');
      else if (o.it === 'fish') { R(x, X + 3, by + 2, 1, 4, '#c87a5a'); P(x, X + 3, by + 6, '#8a4a3a'); }
      else if (o.it === 'flag') { R(x, X + 3, by - 7, 1, 11, '#3a2a1a'); R(x, X + 4, by - 7, 3, 2, ic); }
      else if (o.it === 'load') { R(x, X - 2, hy - 3, 5, 2, ic); P(x, X + 2, hy - 2, sh(ic, .75)); }
      return outline(c, o.ol || 'rgba(14,10,8,.88)');
    });
  }
  const put = (x, o, X, Y) => x.drawImage(man(o), RD(X - 5), RD(Y - 15));

  /* ================= ПОРТРЕТЫ ================= */
  /* Лексика спецификации портрета (ART.POR[k]):
     sk кожа (SK[0..3]), hair цвет, hs причёска (short part curly center long native tied bun bald recede crop),
     beard цвет, bs форма (full spade long short chin goatee), mous усы (1, 2 - моржовые), side бакенбарды (1, 2 - пышные),
     age 0..3, fw/fh полуширина/полувысота лица, nose 0..2, jaw 0..2, eye цвет радужки,
     coat одежда (navy court civil frock jacket kaftan parka kamleika birdparka blanket otter hide furparka pea shirt flannel
       tunic leather cassock dress whitecoat uniform capote creole), col основной цвет, col2 второй (жилет, кайма, отвороты), col3,
     hat (bicorne navycap peaked navcap cap kepka kerchief kamilavka skufia klobuk fur papakha kepi bentwood bentcone spruceroot
       hood headband top round bowler slouch budenovka), hc цвет убора, hc2, rings (кольца на шляпе),
     ep эполеты 0..3, ord ордена 0..3 (Анна, Владимир, Станислав), star звезда, sash лента (цвет или 'mex'), neckOrd орден на шее,
     medal ('silver' - медаль тойона, 'gold' - купеческая), cross ('silver' 'gold' 'wood' 'panagia'), beads цвет бус, dent - дентали,
     copper, watch, glasses ('round' 'pince'), pipe, cig, papers, redbow, razg, pogony, belt, tie (цвет галстука), cravat, fem, bg,
     emblem ('eagle') - вместо лица */
  const SK = ['#f0c8a0', '#d8a47c', '#b47e56', '#8e5c3c'];
  const HR = { blk: '#16120e', dkb: '#34261a', brn: '#6a4426', lbr: '#a07a4c', red: '#8a4422', gry: '#8c8a86', wht: '#dcdcd6' };
  const BGS = ['#4a5a6a', '#3a5a58', '#5a4a5a', '#6a5e48', '#3e4a3e', '#5a3e3e', '#4a4e62', '#626a5a'];
  const NAVY = '#1a2440', NAVY2 = '#141c32';
  const POR = {
    /* исторические правители */
    baranov: { sk: SK[1], hair: HR.gry, hs: 'bald', age: 3, fw: 10, fh: 10, nose: 2, jaw: 0, coat: 'frock', col: '#2a2a30', col2: '#4a3424', cravat: 1, neckOrd: 'anna', bg: '#5a4a3a' },
    hagemeister: { sk: SK[0], hair: HR.brn, hs: 'part', side: 1, age: 1, coat: 'navy', col: NAVY, ep: 1, ord: 1, hat: 'bicorne', bg: '#3e5468' },
    yanovsky: { sk: SK[0], hair: HR.dkb, hs: 'short', age: 0, fw: 8, coat: 'navy', col: NAVY, ep: 0, bg: '#4a5a6a' },
    muravyov: { sk: SK[0], hair: HR.brn, hs: 'curly', side: 1, age: 1, coat: 'navy', col: NAVY, ep: 1, ord: 1, hat: 'bicorne', bg: '#5a5a48' },
    chistyakov: { sk: SK[1], hair: HR.lbr, hs: 'part', side: 1, mous: 1, age: 1, nose: 1, coat: 'navy', col: NAVY2, ep: 1, ord: 1, bg: '#4a4e62' },
    wrangel: { sk: SK[0], hair: HR.lbr, hs: 'curly', side: 1, mous: 1, age: 1, fw: 9, nose: 1, coat: 'navy', col: NAVY, ep: 2, ord: 2, bg: '#3a5a58' },
    kupreyanov: { sk: SK[0], hair: HR.dkb, hs: 'recede', side: 1, age: 2, jaw: 1, coat: 'navy', col: NAVY, ep: 1, ord: 1, bg: '#5a4a5a' },
    etolin: { sk: SK[0], hair: HR.lbr, hs: 'recede', side: 1, age: 1, fw: 8, fh: 11, jaw: 2, nose: 1, eye: '#4a6a8a', coat: 'navy', col: NAVY, ep: 2, ord: 2, bg: '#46586a' },
    tebenkov: { sk: SK[1], hair: HR.brn, hs: 'short', mous: 1, side: 1, age: 1, coat: 'navy', col: NAVY2, ep: 1, ord: 1, hat: 'bicorne', bg: '#626a5a' },
    rosenberg: { sk: SK[0], hair: HR.dkb, hs: 'crop', mous: 1, age: 2, jaw: 1, coat: 'navy', col: NAVY2, ep: 1, ord: 1, hat: 'navycap', hc: '#141820', bg: '#4a4a52' },
    rudakov: { sk: SK[1], hair: HR.brn, hs: 'part', side: 1, age: 1, coat: 'navy', col: NAVY, ep: 1, hat: 'navycap', hc: '#141820', bg: '#5a5248' },
    voevodsky: { sk: SK[0], hair: HR.dkb, hs: 'recede', mous: 2, side: 1, age: 2, fw: 10, coat: 'navy', col: NAVY, ep: 2, ord: 2, hat: 'navycap', hc: '#141820', bg: '#3e4a3e' },
    furuhjelm: { sk: SK[0], hair: HR.red, hs: 'part', beard: HR.red, bs: 'full', age: 1, eye: '#4a6a8a', coat: 'navy', col: NAVY, ep: 1, ord: 1, hat: 'navycap', hc: '#141820', bg: '#4a5a6a' },
    maksutov: { sk: SK[0], hair: HR.blk, hs: 'part', mous: 1, side: 2, age: 0, fw: 8, coat: 'navy', col: NAVY, ep: 1, ord: 1, hat: 'navycap', hc: '#141820', bg: '#5a3e3e' },
    /* исторические лица */
    rezanov: { sk: SK[0], hair: HR.lbr, hs: 'center', age: 1, fw: 8, nose: 1, coat: 'court', col: '#1e3a2a', star: 1, sash: '#c82828', bg: '#6a5e48' },
    veniaminov: { sk: SK[1], hair: HR.dkb, hs: 'long', beard: HR.dkb, bs: 'full', age: 1, fw: 10, coat: 'cassock', col: '#24202a', hat: 'kamilavka', hc: '#4a2a5a', cross: 'gold', bg: '#4a4e62' },
    herman: { sk: SK[1], hair: HR.gry, hs: 'long', beard: HR.wht, bs: 'long', age: 3, fw: 8, coat: 'cassock', col: '#1e1c1e', hat: 'skufia', hc: '#1a1a1c', cross: 'wood', bg: '#3e4a3e' },
    kuskov: { sk: SK[1], hair: HR.brn, hs: 'center', beard: HR.brn, bs: 'full', age: 2, coat: 'kaftan', col: '#2e3a4a', col2: '#a83228', hat: 'cap', hc: '#1e2230', medal: 'gold', bg: '#626a5a' },
    zagoskin: { sk: SK[1], hair: HR.brn, hs: 'short', mous: 1, age: 0, coat: 'parka', col: '#7a6448', hat: 'navycap', hc: '#141820', bg: '#5a6a72' },
    glazunov: { sk: SK[2], hair: HR.blk, hs: 'part', age: 0, fw: 9, coat: 'creole', col: '#2a3040', hat: 'navcap', hc: '#1e2430', bg: '#3a5a58' },
    kashevarov: { sk: SK[2], hair: HR.blk, hs: 'part', side: 1, age: 1, coat: 'navy', col: NAVY, ep: 1, ord: 1, bg: '#46586a' },
    golovnin: { sk: SK[0], hair: HR.dkb, hs: 'curly', side: 1, age: 1, jaw: 1, fw: 10, coat: 'navy', col: NAVY, ep: 2, ord: 2, hat: 'bicorne', bg: '#4a4a52' },
    golovin: { sk: SK[0], hair: HR.brn, hs: 'part', mous: 1, age: 0, coat: 'navy', col: NAVY, ep: 0, hat: 'navycap', hc: '#141820', bg: '#5a5a48' },
    simpson: { sk: SK[0], hair: HR.gry, hs: 'recede', side: 1, age: 2, fw: 10, coat: 'frock', col: '#18181e', col2: '#3a3a3e', cravat: 1, hat: 'top', bg: '#5a3e3e' },
    sutter: { sk: SK[0], hair: HR.brn, hs: 'short', mous: 1, beard: HR.brn, bs: 'goatee', age: 1, coat: 'frock', col: '#2a3a5a', col2: '#c8b890', cravat: 1, hat: 'slouch', hc: '#2a241e', bg: '#7a6a48' },
    stoeckl: { sk: SK[0], hair: HR.dkb, hs: 'recede', mous: 1, side: 1, age: 2, coat: 'frock', col: '#141418', col2: '#d8d0c0', cravat: 1, star: 1, bg: '#4a4e62' },
    doroshin: { sk: SK[1], hair: HR.brn, hs: 'short', beard: HR.brn, bs: 'short', age: 0, coat: 'civil', col: '#2a3a2e', col2: '#141414', hat: 'navcap', hc: '#2a3a2e', bg: '#5a5248' },
    /* типы */
    prikaz: { sk: SK[0], hair: HR.dkb, hs: 'part', glasses: 'round', age: 1, coat: 'frock', col: '#4a3a2a', col2: '#6a5a3a', cravat: 1, bg: '#6a5e48' },
    lekar: { sk: SK[0], hair: HR.gry, hs: 'recede', beard: HR.gry, bs: 'short', glasses: 'pince', age: 2, coat: 'frock', col: '#1a1a1e', col2: '#3a3a3a', cravat: 1, bg: '#4a5a6a' },
    officer: { sk: SK[0], hair: HR.brn, hs: 'part', side: 1, age: 0, coat: 'navy', col: NAVY, ep: 0, hat: 'bicorne', bg: '#3e5468' },
    tolmach: { sk: SK[2], hair: HR.blk, hs: 'short', age: 0, coat: 'creole', col: '#4a3e30', bg: '#626a5a' },
    priest: { sk: SK[1], hair: HR.brn, hs: 'long', beard: HR.brn, bs: 'full', age: 1, coat: 'cassock', col: '#26262c', hat: 'kamilavka', hc: '#3a2a4a', cross: 'silver', bg: '#5a4a5a' },
    monk: { sk: SK[1], hair: HR.dkb, hs: 'long', beard: HR.dkb, bs: 'long', age: 1, fw: 8, coat: 'cassock', col: '#141416', hat: 'klobuk', hc: '#141416', cross: 'wood', bg: '#4a4a52' },
    merchant: { sk: SK[1], hair: HR.brn, hs: 'center', beard: HR.brn, bs: 'spade', age: 2, fw: 10, coat: 'kaftan', col: '#2a3448', col2: '#3a6a8a', hat: 'cap', hc: '#1e2230', watch: 1, medal: 'gold', bg: '#6a5e48' },
    board: { sk: SK[0], hair: HR.gry, hs: 'bald', side: 2, age: 3, fw: 10, coat: 'frock', col: '#16161c', col2: '#2a2a30', cravat: 1, star: 1, bg: '#5a3e3e' },
    minister: { sk: SK[0], hair: HR.wht, hs: 'recede', side: 1, age: 3, coat: 'court', col: '#16241c', star: 1, sash: '#c82828', ord: 2, bg: '#5a4a5a' },
    revizor: { sk: SK[0], hair: HR.dkb, hs: 'part', glasses: 'pince', side: 1, age: 1, jaw: 2, coat: 'civil', col: '#24342a', ord: 1, bg: '#5a5248' },
    captain: { sk: SK[1], hair: HR.brn, hs: 'short', beard: HR.brn, bs: 'short', age: 2, coat: 'pea', col: '#1e2436', hat: 'navycap', hc: '#1e2436', pipe: 1, bg: '#3e5468' },
    skipper: { sk: SK[1], hair: HR.red, hs: 'short', beard: HR.red, bs: 'chin', age: 1, fw: 10, jaw: 1, coat: 'pea', col: '#3a3028', hat: 'round', hc: '#2a2420', pipe: 1, eye: '#4a6a8a', bg: '#5a6a72' },
    hbcman: { sk: SK[0], hair: HR.brn, hs: 'short', side: 1, age: 1, coat: 'capote', col: '#e4e0d4', hat: 'fur', hc: '#5a3a22', bg: '#3e4a3e' },
    spanish: { sk: SK[1], hair: HR.blk, hs: 'short', side: 1, mous: 1, age: 2, coat: 'uniform', col: '#1e3466', col2: '#b82820', plas: 1, ep: 2, sash: '#b82820', hat: 'bicorne', bg: '#7a6a48' },
    mexican: { sk: SK[2], hair: HR.blk, hs: 'short', mous: 2, age: 1, coat: 'frock', col: '#2a2a2a', col2: '#e8e0d0', cravat: 1, sash: 'mex', hat: 'slouch', hc: '#1e1a16', bg: '#8a6a4a' },
    promysh: { sk: SK[1], hair: HR.dkb, hs: 'center', beard: HR.dkb, bs: 'full', age: 1, fw: 10, coat: 'parka', col: '#6a5038', hat: 'fur', hc: '#4a3422', bg: '#5a5248' },
    creole: { sk: SK[2], hair: HR.blk, hs: 'part', age: 0, coat: 'creole', col: '#2a3448', hat: 'navcap', hc: '#1e2430', bg: '#3a5a58' },
    creole_f: { sk: SK[2], hair: HR.blk, hs: 'bun', fem: 1, age: 0, fw: 8, coat: 'dress', col: '#2e3a4c', col2: '#8a3a3a', bg: '#626a5a' },
    widow: { sk: SK[0], hair: HR.brn, fem: 1, age: 2, fw: 8, coat: 'dress', col: '#1a1a1e', col2: '#2a2a2e', hat: 'kerchief', hc: '#1e1e22', bg: '#4a4a52' },
    toyon_a: { sk: SK[2], hair: HR.blk, hs: 'native', mous: 1, age: 2, fw: 10, jaw: 1, coat: 'kamleika', col: '#d4c498', hat: 'bentwood', hc: '#d8c090', medal: 'silver', bg: '#4a6272' },
    toyon_s: { sk: SK[2], hair: HR.blk, hs: 'native', age: 2, fw: 9, coat: 'birdparka', col: '#3a322c', hat: 'bentcone', hc: '#d0b888', medal: 'silver', bg: '#5a6a72' },
    tl_raven: { sk: SK[3], hair: HR.blk, hs: 'long', mous: 1, age: 2, fw: 10, jaw: 1, coat: 'blanket', col: '#1e2230', col2: '#a82820', hat: 'spruceroot', hc: '#b89860', rings: 2, beads: '#d8d0c0', bg: '#5a4a3a' },
    tl_eagle: { sk: SK[3], hair: HR.gry, hs: 'long', age: 3, fw: 9, coat: 'blanket', col: '#7a2a20', col2: '#1e2230', hat: 'spruceroot', hc: '#c0a068', rings: 3, bg: '#3e4a3e' },
    tl_young: { sk: SK[3], hair: HR.blk, hs: 'tied', age: 0, fw: 9, coat: 'otter', col: '#3a2618', beads: '#c83a2a', bg: '#3a5a58' },
    dena_elder: { sk: SK[2], hair: HR.gry, hs: 'long', age: 3, fw: 9, coat: 'hide', col: '#b8946a', dent: 1, beads: '#c83a3a', bg: '#4a5a4a' },
    atna_elder: { sk: SK[3], hair: HR.dkb, hs: 'long', age: 2, fw: 10, coat: 'hide', col: '#a88458', copper: 1, beads: '#2a6ab0', hat: 'headband', hc: '#c83a3a', bg: '#5a4a3a' },
    yupik_elder: { sk: SK[2], hair: HR.blk, hs: 'crop', age: 2, fw: 10, coat: 'furparka', col: '#8a7458', col2: '#2a2420', hat: 'hood', hc: '#6a5a48', bg: '#5a6a72' },
    koyukon_elder: { sk: SK[3], hair: HR.gry, hs: 'long', mous: 1, age: 3, coat: 'hide', col: '#c0a070', dent: 1, beads: '#2a8a6a', hat: 'fur', hc: '#4a3a2a', bg: '#4a4e62' },
    inupiat_elder: { sk: SK[3], hair: HR.gry, hs: 'bun', fem: 1, age: 3, fw: 9, coat: 'furparka', col: '#c8baa0', col2: '#3a2e26', hat: 'hood', hc: '#7a6a58', bg: '#566878' },
    eyak_elder: { sk: SK[2], hair: HR.gry, hs: 'long', age: 3, fw: 9, coat: 'blanket', col: '#34443a', col2: '#c89848', hat: 'spruceroot', hc: '#b0905a', bg: '#4a5a6a' },
    haida_elder: { sk: SK[3], hair: HR.blk, hs: 'long', mous: 1, age: 2, fw: 10, coat: 'blanket', col: '#262a36', col2: '#3a7a6a', hat: 'spruceroot', hc: '#a88a58', rings: 1, beads: '#e0d8c8', bg: '#5a4a5a' },
    pomo: { sk: SK[3], hair: HR.blk, hs: 'long', age: 1, fw: 9, coat: 'shirt', col: '#c8b898', beads: '#e8dcc0', hat: 'headband', hc: '#3a6a5a', bg: '#9a7a4a' },
    japanese: { sk: SK[1], hair: HR.blk, hs: 'crop', mous: 1, age: 1, fw: 9, coat: 'pea', col: '#1a1e2a', hat: 'navycap', hc: '#1a1e2a', hc2: '#e8e8e0', bg: '#4a5a6a' },
    consul_us: { sk: SK[0], hair: HR.brn, hs: 'part', beard: HR.brn, bs: 'goatee', mous: 1, age: 1, coat: 'frock', col: '#1e1e24', col2: '#5a4a3a', tie: '#1a1a1a', hat: 'top', bg: '#4a4e62' },
    worker: { sk: SK[1], hair: HR.brn, hs: 'short', mous: 1, age: 1, coat: 'shirt', col: '#4a5a6e', hat: 'kepka', hc: '#34343a', cig: 1, belt: '#2a2018', bg: '#5a5a5a' },
    prospector: { sk: SK[1], hair: HR.red, hs: 'short', beard: HR.red, bs: 'full', age: 1, coat: 'flannel', col: '#a83228', hat: 'slouch', hc: '#6a5a44', bg: '#7a6a4a' },
    exile: { sk: SK[0], hair: HR.dkb, hs: 'long', beard: HR.dkb, bs: 'short', glasses: 'round', age: 1, fw: 8, coat: 'jacket', col: '#3a3a36', tie: null, bg: '#4a4a52' },
    agitator: { sk: SK[0], hair: HR.brn, hs: 'curly', age: 0, fw: 8, coat: 'shirt', col: '#24242a', hat: 'kepka', hc: '#2a2a30', papers: 1, belt: '#3a2a1a', bg: '#7a4a3a' },
    deputy: { sk: SK[0], hair: HR.brn, hs: 'part', beard: HR.brn, bs: 'full', age: 2, coat: 'frock', col: '#1e1e22', col2: '#2a2a2e', tie: '#2a2a3a', bg: '#4a5a6a' },
    commissar: { sk: SK[0], hair: HR.dkb, hs: 'crop', mous: 1, glasses: 'pince', age: 1, jaw: 2, coat: 'tunic', col: '#5a5a3e', redbow: 1, belt: '#4a3018', bg: '#6a5e48' },
    redcmd: { sk: SK[1], hair: HR.brn, hs: 'short', age: 0, jaw: 1, coat: 'tunic', col: '#5a6040', razg: '#b82828', belt: '#4a3018', hat: 'budenovka', hc: '#5a6040', bg: '#7a3a34' },
    whiteoff: { sk: SK[0], hair: HR.lbr, hs: 'part', mous: 1, age: 1, coat: 'tunic', col: '#6a6a4a', pogony: 1, ord: 1, belt: '#4a3018', hat: 'peaked', hc: '#6a6a4a', hc2: '#e8e4d8', bg: '#4a5a6a' },
    peasant: { sk: SK[1], hair: HR.lbr, hs: 'center', beard: HR.lbr, bs: 'full', age: 2, fw: 10, coat: 'shirt', col: '#b8b0a0', belt: '#a83228', hat: 'cap', hc: '#2e2e3a', bg: '#626a5a' },
    doctor_f: { sk: SK[0], hair: HR.dkb, hs: 'bun', fem: 1, age: 1, fw: 8, coat: 'whitecoat', col: '#e8e8e2', col2: '#2a2a34', glasses: 'pince', bg: '#4a5a6a' },
    /* лица ведомств */
    dept_gos: { emblem: 'eagle', bg: '#a01c1c' },
    dept_board: { sk: SK[0], hair: HR.gry, hs: 'bald', side: 2, age: 3, fw: 10, coat: 'frock', col: '#16161c', col2: '#2a2a30', cravat: 1, star: 1, glasses: 'pince', bg: '#6a4a36' },
    dept_fin: { sk: SK[0], hair: HR.dkb, hs: 'recede', glasses: 'round', side: 1, age: 2, coat: 'civil', col: '#1e3428', col2: '#141414', ord: 2, star: 1, bg: '#4a6a4a' },
    dept_navy: { sk: SK[0], hair: HR.wht, hs: 'recede', side: 2, age: 3, fw: 10, coat: 'navy', col: NAVY2, ep: 3, ord: 3, star: 1, hat: 'bicorne', bg: '#2e4a6a' },
    dept_mid: { sk: SK[0], hair: HR.wht, hs: 'part', side: 1, age: 3, fw: 8, coat: 'court', col: '#141c2a', star: 1, sash: '#2848a8', bg: '#6a5e48' },
    dept_synod: { sk: SK[1], hair: HR.wht, hs: 'long', beard: HR.wht, bs: 'long', age: 3, fw: 9, coat: 'cassock', col: '#1c1a22', hat: 'klobuk', hc: '#f0f0ec', cross: 'panagia', bg: '#4a3a5a' },
    dept_gg: { sk: SK[1], hair: HR.gry, hs: 'crop', mous: 2, side: 2, age: 2, fw: 10, jaw: 1, coat: 'uniform', col: '#1e2e22', col2: '#b82820', ep: 3, sash: '#c82828', star: 1, ord: 2, bg: '#5a3e3e' },
    dept_duma: { sk: SK[0], hair: HR.brn, hs: 'part', beard: HR.brn, bs: 'full', glasses: 'pince', age: 2, coat: 'frock', col: '#1e1e22', col2: '#2a2a2e', tie: '#2a2a3a', bg: '#4a5a7a' },
    dept_vrem: { sk: SK[0], hair: HR.dkb, hs: 'crop', age: 1, fw: 8, jaw: 2, coat: 'jacket', col: '#34343c', tie: '#1a1a20', bg: '#6a6a5a' },
    dept_sov: { sk: SK[0], hair: HR.dkb, hs: 'short', mous: 1, age: 1, jaw: 1, coat: 'leather', col: '#1e1c1c', hat: 'kepka', hc: '#1e1c1c', belt: '#2a2018', bg: '#8a2a24' }
  };
  /* ---------- сгенерированные правители ---------- */
  const GKIND = ['navy', 'merch', 'civil', 'sov'];
  function govSpec(kind, seed, age, rank, orders) {
    const r = rng((seed | 0) * 7919 + GKIND.indexOf(kind) * 104729 + 17), pick = a => a[Math.floor(r() * a.length) % a.length];
    const hairs = [HR.blk, HR.dkb, HR.dkb, HR.brn, HR.brn, HR.lbr, HR.red];
    let hair = pick(hairs); if (age === 2) hair = mix(hair, '#a8a8a4', .55); if (age >= 3) hair = mix(hair, '#e4e4e0', .82);
    const s = { sk: kind === 'sov' ? pick([SK[0], SK[0], SK[1]]) : pick([SK[0], SK[0], SK[1], SK[1], SK[2]]), hair, age, fw: pick([8, 9, 9, 10]), fh: pick([10, 11, 11]), nose: pick([0, 1, 2]), jaw: pick([0, 1, 2]), bg: pick(BGS) };
    s.hs = pick(['short', 'part', 'part', 'curly', 'recede']);
    if (age >= 2 && r() < .45) s.hs = 'recede'; if (age >= 3 && r() < .4) s.hs = 'bald';
    if (r() < .25 && lum(s.sk) > 200) s.eye = pick(['#4a6a8a', '#5a7a6a']);
    const fh = r();
    if (kind === 'navy') {
      s.coat = 'navy'; s.col = pick([NAVY, NAVY2, '#1c2848']); s.ep = rank; s.ord = orders;
      if (fh < .3) s.side = 1; else if (fh < .55) { s.side = 1; s.mous = 1; } else if (fh < .75) s.mous = pick([1, 2]); else if (fh < .88) { s.beard = hair; s.bs = pick(['full', 'short']); }
      s.hat = pick(['bicorne', 'navycap', null, null]); s.hc = '#141820';
      if (rank >= 3) s.star = 1;
    } else if (kind === 'merch') {
      s.coat = pick(['kaftan', 'frock', 'frock']); s.col = pick(['#2a3448', '#2a2a30', '#3a2e24', '#24302a']); s.col2 = pick(['#4a3424', '#5a4a3a', '#3a5a7a', '#6a2a24']);
      if (s.coat === 'frock') s.cravat = 1;
      if (fh < .45) { s.beard = hair; s.bs = pick(['spade', 'full', 'full']); } else if (fh < .7) s.side = 2; else if (fh < .85) s.mous = 1;
      s.hat = pick(['cap', 'top', null]); s.hc = '#1e2230';
      if (rank >= 1) s.watch = 1; if (rank >= 2) s.medal = 'gold'; if (rank >= 3) s.star = 1; s.ord = orders;
      if (r() < .3) s.glasses = 'round';
    } else if (kind === 'civil') {
      s.coat = rank >= 3 ? 'court' : pick(['civil', 'civil', 'frock']); s.col = s.coat === 'frock' ? pick(['#1e1e24', '#2a2a30']) : pick(['#1e3428', '#1c2838', '#24342a']); s.col2 = '#2e2e34';
      if (s.coat === 'frock') s.cravat = 1; if (rank >= 2) s.star = 1; if (rank >= 3) s.sash = pick(['#c82828', '#2848a8']); s.ord = orders;
      if (fh < .3) s.side = pick([1, 2]); else if (fh < .55) { s.mous = 1; s.side = 1; } else if (fh < .75) { s.beard = hair; s.bs = pick(['full', 'short', 'goatee']); }
      if (r() < .4) s.glasses = pick(['round', 'pince']);
    } else {
      s.coat = pick(['leather', 'leather', 'tunic', 'jacket']); s.col = s.coat === 'leather' ? '#1e1c1c' : s.coat === 'tunic' ? pick(['#5a6040', '#5a5a3e']) : pick(['#34343c', '#3a3630']);
      if (s.coat === 'jacket') s.tie = null; s.belt = '#2a2018'; s.hs = pick(['short', 'crop', 'curly', 'part']); if (age >= 2 && r() < .5) s.hs = 'recede';
      if (fh < .5) s.mous = 1; else if (fh < .7) { s.beard = hair; s.bs = pick(['short', 'goatee']); }
      s.hat = pick(['kepka', 'kepka', null, 'budenovka']); s.hc = s.hat === 'budenovka' ? '#5a6040' : '#1e1c1c';
      if (r() < .3) s.glasses = pick(['round', 'pince']); s.redOrd = orders;
    }
    return s;
  }
  function govPor(kind = 'navy', seed = 0, age = 0, rank = 0, orders = 0) {
    kind = GKIND.includes(kind) ? kind : 'navy'; seed = seed | 0; age = clamp(age | 0, 0, 3); rank = clamp(rank | 0, 0, 3); orders = clamp(orders | 0, 0, 3);
    const k = `g_${kind}_${seed}_${age}_${rank}_${orders}`;
    if (!ART.POR[k]) ART.POR[k] = govSpec(kind, seed, age, rank, orders);
    return k;
  }
  /* вариант исторического (или любого) портрета с чином и орденами */
  function withRank(key, rank = 0, orders = 0) {
    rank = clamp(rank | 0, 0, 3); orders = clamp(orders | 0, 0, 3);
    const b = ART.POR[key]; if (!b) return key;
    const k = `${key}_r${rank}o${orders}`;
    if (!ART.POR[k]) {
      const s = Object.assign({}, b);
      if (s.coat === 'navy' || s.coat === 'uniform') { s.ep = rank; s.star = rank >= 3 ? 1 : b.star; }
      else if (s.coat === 'leather' || s.coat === 'tunic') s.redOrd = orders;
      else { if (rank >= 1 && !s.neckOrd) s.medal = s.medal || 'gold'; if (rank >= 2) s.star = 1; if (rank >= 3) s.sash = s.sash || '#c82828'; }
      if (!(s.coat === 'leather' || s.coat === 'tunic')) s.ord = orders;
      ART.POR[k] = s;
    }
    return k;
  }
  for (const k of ['navy', 'merch', 'civil', 'sov']) POR['gov_' + k] = govSpec(k, 3, 1, 1, 1);
  ART.POR = POR;

  /* ---------- двуглавый орёл (база 19×19) ---------- */
  function eagleBase(gold = K.gold, dark = '#5a3a08', shield = '#c82828') {
    return memo(`a2eg|${gold}|${dark}|${shield}`, () => {
      const [c, x] = cv(19, 19), cx = 9, gl = mix(gold, '#ffffff', .4), gd = sh(gold, .7);
      for (const s of [-1, 1]) {
        for (let k = 0; k < 5; k++) { line(x, cx + s * 2, 7 + k, cx + s * (9 - k), 3 + k * 2, k % 2 ? gd : gold); }
        line(x, cx + s * 2, 6, cx + s * 8, 2, gl); P(x, cx + s * 9, 3, gold);
        line(x, cx + s * 1, 8, cx + s * 3, 4, gold); line(x, cx + s * 2, 8, cx + s * 4, 4, gold);
        ell(x, cx + s * 4, 3, 1, 1, gold); P(x, cx + s * 6, 3, gd); P(x, cx + s * 5, 3, gold); P(x, cx + s * 4, 3, dark);
        R(x, cx + s * 4 - 1, 0, 3, 1, gold); P(x, cx + s * 4, 1, gd);
        line(x, cx + s * 2, 13, cx + s * 3, 15, gold);
      }
      R(x, cx - 1, 0, 3, 1, gold); P(x, cx, 1, gold); P(x, cx - 1, 1, gd); P(x, cx + 1, 1, gd);
      ell(x, cx, 10, 2, 4, gold); R(x, cx - 1, 7, 3, 1, gd);
      R(x, cx - 1, 8, 3, 4, shield); P(x, cx, 9, '#f0f0f0'); P(x, cx, 10, '#e0e0e0');
      line(x, cx, 14, cx - 2, 17, gold); line(x, cx, 14, cx, 18, gd); line(x, cx, 14, cx + 2, 17, gold);
      line(x, cx - 4, 12, cx - 6, 17, gl); P(x, cx - 4, 11, gold);
      ell(x, cx + 5, 16, 1, 1, gold); P(x, cx + 5, 14, gold); P(x, cx + 5, 15, gd);
      return outline(c, dark);
    });
  }
  function eagleAt(x, cx, cy, s = 1, gold, dark, shield) { const e = eagleBase(gold, dark, shield); x.drawImage(e, RD(cx - 10 * s + (s > 1 ? 0 : 0)), RD(cy - 10 * s), 21 * s, 21 * s); }

  /* ---------- крупный портрет 56×72 ---------- */
  const MOOD = [
    { dy: 1, br: 0, eye: 0, mo: 0, turn: 0, arms: 'fists', flush: 1 },  // ярость
    { dy: -1, br: 1, eye: 1, mo: 1, turn: 1, arms: 'cross' },             // зол, холоден
    { dy: 0, br: 2, eye: 2, mo: 2, turn: 0, arms: 'clasp' },              // спокоен
    { dy: 0, br: 3, eye: 2, mo: 3, turn: 0, arms: 'clasp' },              // доволен
    { dy: 0, br: 4, eye: 3, mo: 4, turn: 0, arms: 'open' }                // тёплое доверие
  ];
  const BROWS = [
    [[-1, -4], [0, -4], [1, -3], [2, -2], [3, -1]],
    [[-1, -2], [0, -2], [1, -2], [2, -2], [3, -1]],
    [[-1, -2], [0, -3], [1, -3], [2, -3], [3, -3]],
    [[-1, -3], [0, -4], [1, -4], [2, -4], [3, -3]],
    [[-1, -3], [0, -4], [1, -5], [2, -5], [3, -4]]
  ];
  const WIDE = { cassock: 1, blanket: 1, kamleika: 1, birdparka: 1, otter: 1, furparka: 1, capote: 1, parka: 1, hide: 1 };
  const isNative = s => ['kamleika', 'birdparka', 'blanket', 'otter', 'hide', 'furparka'].includes(s.coat) || (s.coat === 'shirt' && s.beads);
  /* силуэт торса: заливка с тенью справа, светлый край слева */
  function torso(x, base, top = 43, dk = .74) {
    const rd = sh(base, dk), rl = mix(base, '#ffffff', .14);
    for (let j = 0; j < 72 - top; j++) {
      const y = top + j, hw = Math.min(27, RD(11 + 16 * Math.sqrt(Math.min(1, j / 10)))), sx = 28 + RD(hw * .45);
      R(x, 28 - hw, y, hw * 2 + 1, 1, base); R(x, sx, y, 28 + hw - sx + 1, 1, rd); if (j & 1) P(x, sx - 1, y, rd);
      P(x, 28 - hw, y, rl); if (hw > 14) P(x, 29 - hw, y, rl);
    }
  }
  const HW = y => { const j = y - 43; return j < 0 ? 0 : Math.min(27, RD(11 + 16 * Math.sqrt(Math.min(1, j / 10)))); };
  /* V-вырез: от шеи до top+depth; inner - что под одеждой */
  function vneck(x, col, inner, depth = 13, w0 = 5, lapel = true, top = 43) {
    for (let j = 0; j < depth; j++) {
      const y = top - 2 + j, v = Math.max(0, RD(w0 - j * (w0 + .6) / depth)), lw = Math.max(1, 4 - (j >> 2));
      if (inner) R(x, 28 - v, y, v * 2 + 1, 1, inner);
      if (lapel) { R(x, 28 - v - lw, y, lw, 1, mix(col, '#ffffff', .16)); R(x, 29 + v, y, lw, 1, sh(col, .6)); }
    }
  }
  function buttons(x, X, y0, y1, c, step = 4) { for (let y = y0; y < y1; y += step) { P(x, X, y, c); P(x, X, y + 1, sh(c, .7)); } }
  function cravat(x, cx = 28, top = 41) { R(x, cx - 4, top, 9, 3, '#f4f0e4'); R(x, cx + 2, top, 3, 3, '#d8d0c0'); R(x, cx - 1, top + 3, 3, 3, '#ece6d8'); P(x, cx, top + 5, '#c8c0b0'); }
  function tieAt(x, c, cx = 28, top = 40) { R(x, cx - 3, top, 7, 2, '#f0ece4'); P(x, cx - 3, top + 2, '#f0ece4'); P(x, cx + 3, top + 2, '#d8d0c4'); if (!c) return; R(x, cx - 1, top + 1, 3, 2, c); for (let j = 3; j < 12; j++) R(x, cx - 1 + (j > 9 ? 0 : 0), top + j, 3, 1, j % 3 ? c : sh(c, 1.3)); P(x, cx, top + 12, c); }
  /* ордена: Анна, Владимир, Станислав на левой стороне груди (у зрителя справа) */
  const ORDS = [['#c82828', '#e8c040', '#c82828', K.gold], ['#1a1a1a', '#c82828', '#c82828', '#1a1a1a'], ['#c82828', '#f0f0f0', '#d83030', K.gold]];
  function orders(x, n, X = 33, Y = 47) {
    for (let i = 0; i < n; i++) {
      const [ra, rb, cc, ce] = ORDS[i], ox = X + i * 5;
      R(x, ox, Y, 4, 3, ra); R(x, ox + 1, Y, 2, 3, rb); if (i === 1) { P(x, ox + 1, Y, ra); P(x, ox + 2, Y + 2, ra); }
      R(x, ox, Y + 4, 4, 2, cc); R(x, ox + 1, Y + 3, 2, 4, cc); P(x, ox + 1, Y + 4, mix(cc, '#ffffff', .4)); P(x, ox, Y + 4, ce); P(x, ox + 3, Y + 5, ce); P(x, ox + 1, Y + 3, ce); P(x, ox + 2, Y + 6, ce);
    }
  }
  function redOrders(x, n, X = 34, Y = 47) { for (let i = 0; i < n; i++) { const ox = X + i * 5; R(x, ox, Y, 4, 4, '#c82020'); P(x, ox + 1, Y + 1, K.gold); P(x, ox + 2, Y + 2, K.gold); R(x, ox, Y + 4, 4, 1, K.gold); P(x, ox + 3, Y, '#e8e0d0'); } }
  function starAt(x, X, Y, core = '#c82828') {
    const c1 = '#e8e8ec', c2 = '#a8acb4';
    R(x, X - 3, Y, 7, 1, c1); R(x, X, Y - 3, 1, 7, c1); for (let d = 1; d <= 2; d++) { P(x, X - d, Y - d, c2); P(x, X + d, Y + d, c2); P(x, X + d, Y - d, c1); P(x, X - d, Y + d, c2); }
    R(x, X - 1, Y - 1, 3, 3, c1); P(x, X, Y, core); P(x, X - 1, Y - 1, '#ffffff');
  }
  function epaulettes(x, lvl) {
    if (lvl == null || lvl < 0) return;
    for (const [ex, d] of [[5, 1], [40, -1]]) {
      R(x, ex, 44, 11, 3, K.gold); R(x, ex, 44, 11, 1, K.goldL); R(x, d > 0 ? ex + 8 : ex, 44, 3, 3, K.goldD);
      R(x, d > 0 ? ex + 2 : ex + 3, 45, 6, 1, sh(K.gold, .85));
      if (lvl >= 3) { for (let i = ex + 1; i < ex + 10; i += 2) { P(x, i, 45, '#fff0b0'); } }
      const fl = [0, 2, 3, 4][lvl], dense = lvl >= 3;
      if (fl) for (let i = ex; i < ex + 11; i += dense ? 1 : 2) R(x, i, 47, 1, fl + (dense && i % 2 ? 0 : 0), (i % 3 === 0 && dense) ? K.goldL : i > ex + 6 ? K.goldD : '#d8a830');
      if (lvl === 2) for (const sx of [ex + 3, ex + 7]) P(x, sx, 45, '#f0f0f0');
    }
  }
  function neckMedal(x, kind, cx = 28) {
    const gold = kind === 'gold', rb = gold ? '#c82828' : '#2a5aa8', rb2 = gold ? '#e8c040' : '#e8e0d0', mc = gold ? K.gold : K.silver, md = gold ? K.goldD : K.silverD;
    for (let j = 0; j < 8; j++) { P(x, cx - 6 + RD(j * .6), 43 + j, rb); P(x, cx + 6 - RD(j * .6), 43 + j, rb); P(x, cx - 5 + RD(j * .6), 43 + j, rb2); P(x, cx + 5 - RD(j * .6), 43 + j, sh(rb2, .8)); }
    ell(x, cx, 53, 3, 3, mc); ell(x, cx + 1, 54, 2, 2, md); ell(x, cx, 53, 2, 2, mc); P(x, cx - 1, 52, '#ffffff'); P(x, cx, 53, md); P(x, cx, 49, mc);
  }
  function neckOrder(x, cx = 28) { R(x, cx - 6, 42, 13, 1, '#c82828'); P(x, cx - 6, 41, '#e8c040'); P(x, cx + 6, 41, '#e8c040'); R(x, cx - 1, 43, 3, 2, '#c82828'); R(x, cx - 2, 45, 5, 3, '#c82828'); R(x, cx - 1, 44, 3, 5, '#c82828'); P(x, cx, 46, K.gold); P(x, cx - 2, 45, K.gold); P(x, cx + 2, 47, K.gold); }
  function crossAt(x, kind, cx = 28, y = 50) {
    if (kind === 'panagia') {
      for (let j = 0; j < 8; j++) { P(x, cx - 6 + RD(j * .7), 42 + j, K.gold); P(x, cx + 6 - RD(j * .7), 42 + j, K.gold); }
      ell(x, cx, y + 3, 4, 5, K.gold); ell(x, cx, y + 3, 3, 4, '#2a4a8a'); ell(x, cx, y + 2, 2, 2, '#e8c8a0'); R(x, cx - 1, y + 4, 3, 2, '#a82828'); P(x, cx - 4, y + 3, '#c82828'); P(x, cx + 4, y + 3, '#28a848'); P(x, cx, y - 2, '#f0f0f0');
      return;
    }
    const c = kind === 'gold' ? K.gold : kind === 'wood' ? '#6a4a2a' : K.silver, d = kind === 'gold' ? K.goldD : kind === 'wood' ? '#3a2a1a' : K.silverD, ch = kind === 'wood' ? '#4a3a2a' : d;
    for (let j = 0; j < y - 42; j++) { P(x, cx - 6 + RD(j * 6 / (y - 42)), 42 + j, ch); P(x, cx + 6 - RD(j * 6 / (y - 42)), 42 + j, ch); }
    R(x, cx - 1, y, 3, 11, c); R(x, cx - 4, y + 3, 9, 3, c); R(x, cx + 1, y, 1, 11, d); R(x, cx - 4, y + 5, 9, 1, d); P(x, cx - 1, y, mix(c, '#ffffff', .5));
    if (kind !== 'wood') { R(x, cx - 2, y + 1, 5, 1, c); R(x, cx - 2, y + 8, 5, 1, c); P(x, cx, y + 4, '#e8e0d0'); }
  }

  /* одежда по видам */
  const BODY = {
    navy(x, s) {
      const c = s.col || NAVY; torso(x, c, 43, .7);
      R(x, 27, 44, 2, 28, sh(c, .62)); P(x, 26, 44, sh(c, 1.3));
      for (const bx of [23, 33]) buttons(x, bx, 47, 72, K.gold, 4);
      R(x, 21, 62, 15, 1, sh(c, .6));
      epaulettes(x, s.ep);
    },
    court(x, s) {
      const c = s.col || '#1e3a2a'; torso(x, c, 43, .7);
      for (let y = 43; y < 72; y++) { const o = (y >> 1) & 1; P(x, 26 - o, y, K.gold); P(x, 25 + o, y, K.goldD); P(x, 30 + o, y, K.gold); P(x, 31 - o, y, K.goldD); if (y % 4 === 0) { P(x, 24, y, K.gold); P(x, 32, y, K.goldD); } }
      R(x, 28, 43, 1, 29, sh(c, .6)); buttons(x, 28, 47, 72, K.goldL, 5);
      for (const [px, py] of [[12, 60], [40, 60]]) { R(x, px, py, 7, 1, K.gold); for (let i = 0; i < 7; i += 2) P(x, px + i, py + 1, K.goldD); }
      epaulettes(x, s.ep);
    },
    civil(x, s) {
      const c = s.col || '#24342a'; torso(x, c, 43, .72);
      R(x, 28, 44, 1, 28, sh(c, .6)); buttons(x, 27, 46, 72, s.metal || K.gold, 4);
      R(x, 21, 61, 4, 1, sh(c, .6)); R(x, 32, 61, 4, 1, sh(c, .6));
    },
    frock(x, s) {
      const c = s.col || '#2a2a30'; torso(x, c, 43, .72);
      vneck(x, c, s.col2 || mix(c, '#6a5a3a', .35), 16, 5);
      if (s.col2 || 1) { const v = s.col2 || mix(c, '#6a5a3a', .35); for (let y = 47; y < 56; y += 2) P(x, 28, y, K.gold); P(x, 27, 46, v); }
      R(x, 27, 57, 3, 15, sh(c, .62)); buttons(x, 25, 58, 72, sh(c, 1.5), 5);
      line(x, 12, 52, 10, 71, sh(c, .78));
      if (s.watch) { for (let i = 0; i < 9; i++) P(x, 22 + i, 52 + RD(Math.sin(i / 8 * Math.PI) * 2), K.gold); P(x, 21, 52, K.goldL); }
    },
    jacket(x, s) {
      const c = s.col || '#34343c'; torso(x, c, 43, .74);
      vneck(x, c, '#e8e4dc', 14, 4);
      R(x, 27, 55, 2, 17, sh(c, .62)); buttons(x, 26, 59, 72, '#1a1a1a', 5);
      R(x, 36, 52, 6, 1, sh(c, .6)); P(x, 38, 51, '#e8e4dc'); P(x, 39, 51, '#e8e4dc');
      line(x, 12, 52, 11, 71, sh(c, .8));
    },
    kaftan(x, s) {
      const c = s.col || '#2a3448'; torso(x, c, 43, .72);
      for (let y = 44; y < 72; y++) { const xx = 24 + RD(Math.min(1, (y - 44) / 12) * 6); P(x, xx, y, sh(c, .55)); P(x, xx + 1, y, mix(c, '#ffffff', .1)); if (y % 4 === 0 && y < 58) P(x, xx + 2, y, '#1a1a1a'); }
      R(x, 9, 66, 39, 3, s.col2 || '#a83228'); R(x, 9, 66, 39, 1, mix(s.col2 || '#a83228', '#ffffff', .25)); R(x, 40, 66, 8, 3, sh(s.col2 || '#a83228', .7));
      line(x, 15, 52, 13, 71, sh(c, .8));
      if (s.watch) { for (let i = 0; i < 8; i++) P(x, 31 + i, 60 + RD(Math.sin(i / 7 * Math.PI) * 2), K.gold); }
    },
    parka(x, s) {
      const c = s.col || '#6a5038', r = rng(77); torso(x, c, 43, .72);
      for (let k = 0; k < 40; k++) { const X = 4 + RD(r() * 48), Y = 48 + RD(r() * 24); if (Math.abs(X - 28) < HW(Y) - 1) R(x, X, Y, 1, 2, r() < .5 ? sh(c, .82) : mix(c, '#ffffff', .1)); }
      R(x, 34, 56, 6, 6, sh(c, .78)); box(x, 34, 56, 6, 6, sh(c, .6));
      R(x, 6, 64, 45, 2, '#2a2016'); R(x, 25, 63, 5, 4, '#8a8a8a'); P(x, 26, 64, '#c8c8c8'); R(x, 40, 64, 2, 7, '#3a2a1a'); P(x, 40, 70, '#c8c8c8');
      for (let i = 0; i < 4; i++) { P(x, 28, 46 + i * 3, '#2a1a10'); P(x, 27, 47 + i * 3, '#c8b080'); P(x, 29, 47 + i * 3, '#c8b080'); }
    },
    kamleika(x, s) {
      const c = s.col || '#d4c498'; torso(x, c, 43, .8);
      for (let y = 45; y < 72; y += 3) { const hw = HW(y); R(x, 28 - hw + 1, y, hw * 2 - 1, 1, sh(c, .84)); if ((y / 3) % 2 === 0) for (let i = 28 - hw + 3; i < 28 + hw - 2; i += 7) { P(x, i, y, '#a82820'); P(x, i + 1, y, '#1a1a1a'); P(x, i, y - 1, sh(c, .9)); } }
      dith4(x, 10, 50, 36, 20, mix(c, '#ffffff', .18));
      R(x, 22, 42, 13, 2, sh(c, .7)); P(x, 24, 44, '#3a2a1a'); P(x, 32, 44, '#3a2a1a'); R(x, 24, 45, 1, 4, '#a82820'); R(x, 32, 45, 1, 4, '#a82820');
    },
    birdparka(x, s) {
      const c = s.col || '#3a322c'; torso(x, c, 43, .76);
      for (let y = 47; y < 72; y += 2) { const hw = HW(y); for (let i = 28 - hw + 1 + ((y >> 1) & 1) * 2; i < 28 + hw; i += 4) { P(x, i, y, mix(c, '#c8b890', .28)); P(x, i + 1, y + 1, mix(c, '#c8b890', .14)); } }
      for (const yy of [46, 58]) { const hw = HW(yy); R(x, 28 - hw + 1, yy, hw * 2 - 1, 2, '#c8a878'); for (let i = 28 - hw + 2; i < 28 + hw - 1; i += 3) P(x, i, yy, '#a82820'); for (let i = 28 - hw + 4; i < 28 + hw - 2; i += 6) { R(x, i, yy + 2, 1, 4, '#e8dcc0'); P(x, i, yy + 6, '#a82820'); } }
      ell(x, 28, 44, 9, 3, '#8a7a64'); for (let i = 19; i < 38; i += 2) P(x, i, 46 + (i % 4 === 1 ? 1 : 0), '#6a5a48');
    },
    blanket(x, s) {
      const c = s.col || '#1e2230', b = s.col2 || '#a82820';
      torso(x, c, 43, .74);
      for (let y = 43; y < 72; y++) { const hw = HW(y), bw = y < 49 ? 6 : 0; if (bw) R(x, 28 - hw, y, hw * 2 + 1, 1, y < 45 ? mix(b, '#ffffff', .12) : b); }
      for (const ex of [22, 29]) { R(x, ex, 48, 6, 24, b); R(x, ex + 5, 48, 1, 24, sh(b, .7)); }
      R(x, 28, 50, 1, 22, '#c8b8a0'); P(x, 27, 50, '#c8b8a0');
      for (let i = 4; i < 53; i += 3) { const y = i < 28 ? 46 + (i % 2) : 46 + (i % 2); if (Math.abs(i - 28) < HW(y) - 1) P(x, i, y, '#f0ece0'); }
      for (let y = 51; y < 72; y += 3) { P(x, 24, y, '#f0ece0'); P(x, 32, y, '#f0ece0'); }
      R(x, 26, 49, 5, 3, '#8a7a64'); P(x, 28, 50, '#c8b8a0');
    },
    otter(x, s) {
      const c = s.col || '#3a2618', r = rng(31); torso(x, c, 43, .72);
      for (let k = 0; k < 140; k++) { const X = 2 + RD(r() * 52), Y = 44 + RD(r() * 27); if (Math.abs(X - 28) < HW(Y) - 1) { const l = r() < .5; P(x, X, Y, l ? mix(c, '#c8a070', .3) : sh(c, .7)); if (l) P(x, X, Y + 1, mix(c, '#c8a070', .15)); } }
      for (let y = 46; y < 72; y++) P(x, 28 + RD(Math.sin(y / 6) * 1.5), y, sh(c, .5));
      R(x, 25, 52, 7, 2, '#c8b080'); P(x, 24, 54, '#c8b080'); P(x, 32, 54, '#c8b080');
    },
    hide(x, s) {
      const c = s.col || '#b8946a'; torso(x, c, 43, .76);
      dith4(x, 6, 50, 44, 22, sh(c, .92));
      for (const ex of [8, 46]) for (let i = 0; i < 4; i++) R(x, ex + (ex > 20 ? -i * 2 : i * 2), 47, 1, 4 + (i & 1), sh(c, .78));
      if (s.dent) { for (let rw = 0; rw < 3; rw++) { const y = 44 + rw * 3, hw = 8 + rw * 2; for (let i = -hw; i <= hw; i += 2) { R(x, 28 + i, y, 1, 2, '#f0ece0'); P(x, 28 + i, y + 2, '#a8a090'); } } }
      if (s.beads) { const y = 54, hw = HW(y) - 2; for (let i = -hw; i <= hw; i++) P(x, 28 + i, y, (i & 3) === 0 ? '#f0ece0' : (i & 3) === 2 ? s.beads : sh(s.beads, .6)); for (let i = -hw + 2; i < hw; i += 4) R(x, 28 + i, 55, 1, 3, s.beads); }
      if (s.copper) { R(x, 25, 46, 7, 9, '#c87838'); R(x, 25, 46, 7, 1, '#e8a868'); R(x, 31, 46, 1, 9, '#8a4a20'); R(x, 27, 50, 3, 1, '#8a4a20'); R(x, 24, 44, 9, 1, '#5a3a1a'); }
    },
    furparka(x, s) {
      const c = s.col || '#8a7458', d = s.col2 || '#2a2420'; torso(x, c, 43, .76);
      for (let i = 4; i < 53; i += 6) for (let y = 50; y < 72; y++) if (Math.abs(i - 28) < HW(y) - 1) P(x, i, y, sh(c, .82));
      const y0 = 50; for (let i = 0; i < 56; i++) { if (Math.abs(i - 28) >= HW(y0)) continue; const k = (i >> 1) & 1; P(x, i, y0, k ? d : '#f0ece0'); P(x, i, y0 + 1, k ? '#f0ece0' : d); P(x, i, y0 + 2, k ? d : '#f0ece0'); P(x, i, y0 + 3, '#a82820'); }
      for (let y = 54; y < 72; y += 2) for (let i = 4 + ((y >> 1) & 1); i < 52; i += 3) if (Math.abs(i - 28) < HW(y) - 1) P(x, i, y, mix(c, '#ffffff', .12));
    },
    pea(x, s) {
      const c = s.col || '#1e2436'; torso(x, c, 43, .7);
      vneck(x, c, '#3a3a44', 12, 6);
      for (let j = 0; j < 9; j++) R(x, 25, 42 + j, 7, 1, j % 2 ? '#2a2a34' : '#3a3a44');
      for (const bx of [22, 34]) buttons(x, bx, 54, 72, K.brass, 5);
      R(x, 27, 54, 2, 18, sh(c, .6));
    },
    shirt(x, s) {
      const c = s.col || '#4a5a6e'; torso(x, c, 43, .78);
      R(x, 23, 42, 11, 3, c); R(x, 23, 42, 11, 1, mix(c, '#ffffff', .2));
      R(x, 32, 44, 1, 9, sh(c, .58)); for (let y = 45; y < 53; y += 3) P(x, 33, y, '#e8e4d8');
      if (!s.beads) for (const fx of [18, 38]) line(x, fx, 54, fx - 1, 71, sh(c, .84));
      if (s.belt) { R(x, 4, 66, 49, 2, s.belt); R(x, 16, 68, 1, 4, s.belt); P(x, 16, 71, mix(s.belt, '#ffffff', .3)); }
      if (s.beads) { for (let rw = 0; rw < 2; rw++) for (let i = -9 + rw; i <= 9 - rw; i++) P(x, 28 + i, 45 + rw * 2 + RD(i * i / 30), (i + rw) & 1 ? s.beads : sh(s.beads, .75)); }
    },
    flannel(x, s) {
      const c = s.col || '#a83228'; torso(x, c, 43, .76);
      for (let y = 44; y < 72; y++) { const hw = HW(y); for (let i = 28 - hw; i <= 28 + hw; i++) { if (y % 5 === 0 || i % 5 === 0) P(x, i, y, sh(c, .6)); else if ((y % 5 === 2) && (i % 5 === 2)) P(x, i, y, mix(c, '#ffffff', .15)); } }
      R(x, 25, 42, 7, 6, '#8a8a88'); R(x, 25, 42, 7, 1, '#a8a8a6');
      for (const sx of [17, 38]) { R(x, sx, 44, 3, 28, '#3a2a1a'); R(x, sx, 44, 1, 28, '#5a4a3a'); P(x, sx + 1, 58, K.brass); }
      buttons(x, 28, 49, 72, '#e8e0d0', 4);
    },
    tunic(x, s) {
      const c = s.col || '#5a6040'; torso(x, c, 43, .74);
      for (const px of [14, 33]) { R(x, px, 50, 10, 7, sh(c, .9)); R(x, px, 50, 10, 2, sh(c, .78)); P(x, px + 5, 51, K.brass); box(x, px, 50, 10, 7, sh(c, .66)); }
      buttons(x, 28, 45, 64, K.brass, 4);
      if (s.razg) for (let k = 0; k < 3; k++) { const y = 47 + k * 5; R(x, 20, y, 17, 2, s.razg); R(x, 20, y, 17, 1, mix(s.razg, '#ffffff', .2)); P(x, 21, y, '#1a1a1a'); P(x, 35, y, '#1a1a1a'); }
      if (s.belt) { R(x, 4, 65, 49, 3, s.belt); R(x, 25, 65, 6, 3, K.brass); R(x, 27, 66, 2, 1, s.belt); line(x, 41, 44, 21, 65, s.belt, 2); }
      if (s.pogony) for (const ex of [6, 40]) { R(x, ex, 44, 10, 3, K.gold); R(x, ex, 45, 10, 1, '#c8a030'); P(x, ex + (ex < 20 ? 8 : 1), 45, '#e8e8e8'); }
      if (s.redbow) { R(x, 36, 47, 5, 3, '#d02020'); P(x, 35, 46, '#d02020'); P(x, 41, 46, '#d02020'); R(x, 37, 50, 1, 3, '#b01818'); R(x, 39, 50, 1, 3, '#b01818'); }
    },
    leather(x, s) {
      const c = s.col || '#1e1c1c'; torso(x, c, 43, .8);
      for (const [hx, hy, hh] of [[12, 50, 14], [17, 47, 20], [38, 52, 10], [44, 55, 12]]) { R(x, hx, hy, 1, hh, '#4a4644'); P(x, hx + 1, hy + 2, '#3a3634'); }
      vneck(x, c, '#5a5a5e', 11, 6);
      R(x, 25, 43, 7, 6, '#3a3a3e'); R(x, 25, 43, 7, 1, '#6a6a6e');
      R(x, 28, 53, 1, 19, '#0e0c0c'); buttons(x, 30, 55, 72, '#6a6a6a', 5);
      if (s.belt) { R(x, 4, 65, 49, 3, s.belt); R(x, 26, 65, 5, 3, '#8a8a8a'); }
    },
    cassock(x, s) {
      const c = s.col || '#24242a'; torso(x, c, 43, .7);
      for (const fx of [14, 20, 36, 42]) line(x, fx, 52, fx - (fx < 28 ? 2 : -2), 71, sh(c, .7));
      R(x, 24, 42, 9, 3, sh(c, 1.5)); R(x, 24, 42, 9, 1, sh(c, 1.9));
    },
    dress(x, s) {
      const c = s.col || '#2e3a4c', sw = s.col2 || '#8a3a3a'; torso(x, c, 44, .74);
      for (let y = 44; y < 72; y++) { const hw = HW(y), w = Math.max(0, hw - 6 - RD((y - 44) * .35)); if (y < 62) { R(x, 28 - hw, y, Math.max(0, hw - w - 4), 1, sw); R(x, 28 + w + 4, y, Math.max(0, hw - w - 4) + 1, 1, sh(sw, .75)); } }
      for (let i = 0; i < 26; i++) { const y = 62 - RD(i * .1); P(x, 4 + i * 2, 62 + (i & 1), sh(sw, .6)); }
      R(x, 22, 41, 13, 3, '#f4f0e8'); for (let i = 22; i < 35; i += 2) P(x, i, 44, '#e8e4dc'); ell(x, 28, 44, 1, 1, K.gold); P(x, 28, 44, '#8a3a5a');
      buttons(x, 28, 47, 62, sh(c, 1.6), 3);
    },
    whitecoat(x, s) {
      const c = s.col || '#e8e8e2'; torso(x, c, 43, .84);
      vneck(x, c, s.col2 || '#2a2a34', 16, 5);
      R(x, 23, 41, 11, 2, '#f8f8f4'); R(x, 35, 56, 7, 1, sh(c, .78)); R(x, 37, 52, 1, 4, '#3a4a8a'); P(x, 37, 52, '#c8c8c8');
      for (let j = 0; j < 12; j++) { P(x, 22 - RD(Math.sin(j / 11 * Math.PI) * 3), 44 + j, '#3a3a3a'); }
      ell(x, 21, 57, 2, 2, '#a8a8a8');
    },
    uniform(x, s) {
      const c = s.col || '#1e2e22', f = s.col2 || '#b82820'; torso(x, c, 43, .7);
      if (s.plas) { for (let y = 44; y < 64; y++) { const w = RD(6 - (y - 44) * .12); R(x, 28 - w, y, w * 2 + 1, 1, f); } R(x, 28, 44, 1, 20, sh(f, .7)); buttons(x, 24, 46, 64, K.gold, 4); buttons(x, 32, 46, 64, K.gold, 4); }
      else { R(x, 27, 44, 2, 28, sh(c, .6)); buttons(x, 25, 46, 72, K.gold, 4); }
      R(x, 6, 66, 45, 1, sh(c, .6));
      epaulettes(x, s.ep);
    },
    capote(x, s) {
      const c = s.col || '#e4e0d4'; torso(x, c, 43, .8);
      for (const [y, col] of [[56, '#2a7a3a'], [58, '#c82828'], [60, '#e8c040'], [62, '#283c8c']]) { const hw = HW(y); R(x, 28 - hw, y, hw * 2 + 1, 2, col); R(x, 28 + RD(hw * .45), y, hw - RD(hw * .45) + 1, 2, sh(col, .75)); }
      R(x, 27, 44, 2, 28, sh(c, .7)); R(x, 4, 67, 49, 3, '#b82820'); for (let i = 5; i < 52; i += 3) P(x, i, 68, '#e8c040');
      ell(x, 28, 43, 10, 2, sh(c, .86));
    },
    creole(x, s) {
      const c = s.col || '#2a3448'; torso(x, c, 43, .72);
      vneck(x, c, '#d4c498', 18, 6);
      for (let y = 43; y < 59; y += 3) { const v = Math.max(0, RD(6 - (y - 41) * 6.6 / 18)); R(x, 28 - v, y, v * 2 + 1, 1, '#b8a87c'); }
      R(x, 23, 41, 11, 2, '#a82820'); P(x, 28, 43, '#a82820'); P(x, 27, 44, '#8a1a14');
      buttons(x, 25, 60, 72, sh(c, 1.6), 4); R(x, 27, 59, 2, 13, sh(c, .6));
    }
  };

  /* голова: лицо, глаза, брови, нос, рот, борода, морщины */
  function bpHair(x, s, cx, cy, ph) {
    const h = s.hair; if (!h) return;
    const hs = s.hs || 'short', hd = sh(h, .74), hl = mix(h, '#ffffff', .22), fw = s.fw || 9, fh = s.fh || 11, top = cy - fh;
    const covered = ['kerchief', 'hood', 'klobuk', 'kamilavka', 'skufia', 'fur', 'papakha', 'budenovka', 'top', 'round', 'bowler', 'slouch', 'cap', 'kepka', 'navycap', 'peaked', 'navcap', 'kepi', 'bicorne', 'bentwood', 'bentcone', 'spruceroot'].includes(s.hat);
    if (ph === 'back') {
      if (hs === 'long' || hs === 'native') { R(x, cx - fw - 2, cy - 6, 5, 22, h); R(x, cx + fw - 2, cy - 6, 5, 22, hd); for (let j = 0; j < 22; j += 3) { P(x, cx - fw - 1, cy - 6 + j, hl); P(x, cx + fw, cy - 5 + j, sh(h, .6)); } }
      if (hs === 'bun' && !s.hat) { ell(x, cx, top - 1, 5, 3, h); ell(x, cx - 1, top - 2, 3, 1, hl); }
      if (hs === 'tied') { R(x, cx + fw - 1, cy - 2, 3, 12, hd); ell(x, cx + fw + 1, cy - 2, 2, 2, h); P(x, cx + fw + 1, cy - 1, s.beads || '#a82820'); }
      return;
    }
    if (hs === 'bald') {
      R(x, cx - fw - 1, cy - 7, 3, 7, h); R(x, cx + fw - 1, cy - 7, 3, 7, hd); P(x, cx - fw, cy - 8, h); P(x, cx + fw, cy - 8, hd);
      dith(x, cx - fw + 1, cy - 8, 2, 3, h); dith(x, cx + fw - 2, cy - 8, 2, 3, hd);
      P(x, cx - 3, top + 1, mix(s.sk, '#ffffff', .45)); P(x, cx - 2, top + 1, mix(s.sk, '#ffffff', .3));
      return;
    }
    if (covered && hs !== 'native' && hs !== 'long' && hs !== 'bun') { R(x, cx - fw - 1, cy - 8, 3, 5, h); R(x, cx + fw - 1, cy - 8, 3, 5, hd); return; }
    const hy = hs === 'recede' ? 2 : 0;
    ell(x, cx, top + 2 + hy, fw + 1, 4 - hy, h);
    R(x, cx - fw - 1, top + 2, 3, 8 - (hs === 'crop' ? 3 : 0), h); R(x, cx + fw - 1, top + 2, 3, 8 - (hs === 'crop' ? 3 : 0), hd);
    R(x, cx + 3, top + hy, fw - 2, 4 - hy, hd);
    if (hs === 'recede') { for (const dx of [-5, 4]) { R(x, cx + dx, top + 3, 2, 2, s.sk); } }
    if (hs === 'part') { line(x, cx - 3, top, cx - 4, top + 4, sh(h, .6)); dith(x, cx - 8, top + 1, 4, 2, hl); R(x, cx - 2, top + 4, 8, 1, h); }
    else if (hs === 'curly') { for (let i = -fw - 1; i <= fw + 1; i += 2) { P(x, cx + i, top - 1 + ((i >> 1) & 1), h); P(x, cx + i, top + 1 + ((i >> 1) & 1), hl); } R(x, cx - fw - 2, top + 3, 2, 6, h); R(x, cx + fw, top + 3, 2, 6, hd); for (let j = 0; j < 6; j += 2) { P(x, cx - fw - 2, top + 3 + j, hl); } }
    else if (hs === 'center') { R(x, cx - fw, top + 2, fw * 2 + 1, 4, h); P(x, cx, top + 2, sh(h, .6)); P(x, cx, top + 3, sh(h, .6)); R(x, cx - fw - 1, top + 5, fw * 2 + 3, 2, h); R(x, cx + 2, top + 2, fw - 1, 5, hd); dith(x, cx - fw + 1, top + 2, 4, 2, hl); }
    else if (hs === 'native') { R(x, cx - fw, top + 2, fw * 2 + 1, 5, h); for (let i = -fw + 1; i < fw; i += 2) P(x, cx + i, top + 7, h); R(x, cx + 2, top + 2, fw - 1, 5, hd); dith(x, cx - fw + 2, top + 2, 4, 1, hl); }
    else if (hs === 'crop') { dith(x, cx - fw, top + 2, fw * 2 + 1, 3, h); R(x, cx - fw + 1, top + 1, fw * 2 - 1, 2, h); }
    else if (hs === 'bun' || hs === 'long') { line(x, cx, top + 1, cx, top + 3, sh(h, .55)); R(x, cx - fw - 1, top + 3, 4, 8, h); R(x, cx + fw - 2, top + 3, 4, 8, hd); dith(x, cx - fw + 1, top + 1, 4, 2, hl); }
    else dith(x, cx - 7, top, 7, 2, hl);
  }
  function bpHead(x, s, cx, cy, M, frame, turn) {
    const sk = s.sk, sd = sh(sk, .84), dk = sh(sk, .64), hl = mix(sk, '#fff4e0', .2), ml = sh(sk, .45), dkS = lum(sk) < 130;
    const lc = dkS ? mix(sk, '#b85a4c', .38) : mix(sk, '#8a2a24', .28), rid = mix(sk, '#ffe4c0', .28);
    const fw = s.fw || 9, fh = s.fh || 11, jaw = s.jaw || 0;
    R(x, cx - 5, cy + 6, 11, 11, sd); R(x, cx + 2, cy + 6, 4, 11, sh(sk, .72)); R(x, cx - 5, cy + 9, 11, 1, sh(sk, .76));
    const faceW = j => { let w = RD(fw * Math.sqrt(Math.max(0, 1 - j * j / ((fh + .5) * (fh + .5))))); if (jaw === 1 && j > 3) w = Math.max(w, fw - (j > 8 ? 3 : 1)); if (jaw === 2 && j > 4) w -= RD((j - 4) * .5); return w; };
    for (let j = -fh; j <= fh; j++) { const w = faceW(j); R(x, cx - w, cy + j, w * 2 + 1, 1, sk); }
    for (let j = -fh + 1; j <= fh; j++) { const w = faceW(j); if (w < 2) continue; R(x, cx + w - 2, cy + j, 2, 1, sd); if (j > 4) P(x, cx + w - 3, cy + j, sd); }
    R(x, cx - 4, cy + fh + 1, 9, 1, dk);
    dith(x, cx - fw + 3, cy - 8, 5, 4, hl); P(x, cx - 6, cy + 3, hl); P(x, cx - 5, cy + 4, hl);
    R(x, cx - fw - 1, cy - 2, 2, 6, sk); P(x, cx - fw - 1, cy, sd); P(x, cx - fw, cy + 1, dk);
    if (!turn || turn < 0) { R(x, cx + fw, cy - 2, 2, 6, sd); P(x, cx + fw + 1, cy, dk); }
    if (s.ear) { P(x, cx - fw - 1, cy + 4, s.ear); P(x, cx + fw + 1, cy + 4, s.ear); }
    const fx = cx + (turn || 0), ey = cy - 1, L = fx - 6, Rt = fx + 3, look = turn ? turn : 0;
    const iris = s.eye || '#2a1a12';
    const bc = s.hair && s.hs !== 'bald' ? sh(s.hair, .7) : s.beard ? sh(s.beard, .7) : (dkS ? '#140c08' : sh(sk, .42));
    if (M.flush) { dith(x, cx - 7, cy + 2, 4, 2, mix(sk, '#d03020', .35)); dith(x, cx + 4, cy + 2, 4, 2, mix(sk, '#d03020', .35)); }
    for (const ex of [L, Rt]) {
      if (frame === 1) { R(x, ex, ey, 4, 1, sd); R(x, ex, ey + 1, 4, 1, dk); continue; }
      R(x, ex, ey, 4, 2, '#ece4d8');
      const px = ex + 1 + look; R(x, px, ey, 2, 2, iris); P(x, px + 1, ey + 1, '#0e0806'); P(x, px, ey, mix(iris, '#ffffff', .45));
      R(x, ex - (ex === L ? 1 : 0), ey - 1, 5, 1, sh(sk, .5));
      if (M.eye === 1) R(x, ex, ey, 4, 1, sd);
      if (M.eye === 3) { R(x, ex, ey + 1, 4, 1, sd); P(x, ex + (ex === L ? -1 : 4), ey + 1, sd); }
      if (M.eye === 0) { P(x, ex + (ex === L ? 3 : 0), ey - 1, sd); }
    }
    const BR = BROWS[M.br], bw = s.age >= 2 || s.brow === 2 ? 2 : 1;
    if (dkS) for (const [a, b] of BR) { P(x, L + a, ey + b - 1, rid); P(x, Rt + 3 - a, ey + b - 1, rid); }
    for (const [a, b] of BR) { R(x, L + a, ey + b, 1, bw, bc); R(x, Rt + 3 - a, ey + b, 1, bw, bc); }
    if (M.br === 0) { const fc = dkS ? '#1a0e08' : dk; R(x, fx - 1, ey - 4, 1, 2, fc); R(x, fx + 1, ey - 4, 1, 2, fc); }
    if (M.br === 1) { P(x, L, ey - 3, sd); P(x, Rt + 3, ey - 3, sd); }
    if (M.br === 4) { R(x, fx - 3, ey - 6, 7, 1, sd); }
    const nz = s.nose || 0;
    dith(x, fx - 1, ey, 1, 4 + (nz === 1 ? 1 : 0), hl); R(x, fx + 1, ey + 1, 1, 4 + (nz === 1 ? 1 : 0), sd);
    const ny = ey + 5 + (nz === 1 ? 1 : 0);
    R(x, fx - 2 - (nz === 2 ? 1 : 0), ny, 5 + (nz === 2 ? 2 : 0), 1, sd); P(x, fx - 1 - (nz === 2 ? 1 : 0), ny, dk); P(x, fx + 1 + (nz === 2 ? 1 : 0), ny, dk); P(x, fx, ny - 1, hl);
    if (M.br === 0) { P(x, fx - 3, ny, sd); P(x, fx + 3, ny, sd); }
    if (s.age >= 1) { P(x, L - 1, ey + 2, sd); P(x, Rt + 4, ey + 2, sd); }
    if (s.age >= 2) { R(x, fx - 4, cy - 7, 8, 1, sd); P(x, fx - 4, ny + 1, sd); P(x, fx + 4, ny + 1, sd); }
    if (s.age >= 3) { R(x, fx - 3, cy - 5, 6, 1, sd); R(x, L, ey + 3, 3, 1, sd); R(x, Rt + 1, ey + 3, 3, 1, sd); P(x, fx - 5, ny + 2, sd); P(x, fx + 5, ny + 2, sd); P(x, fx - 5, ny + 3, sd); P(x, fx + 5, ny + 3, sd); }
    const my = cy + 7;
    if (s.beard) {
      const bd = s.beard, bdd = sh(bd, .72), bl = mix(bd, '#ffffff', .2), bs = s.bs || 'full';
      if (bs === 'full' || bs === 'spade' || bs === 'long') {
        const len = bs === 'spade' ? 9 : bs === 'long' ? 13 : 6, wid = bs === 'spade' ? fw + 1 : bs === 'long' ? fw - 2 : fw;
        ell(x, cx, cy + 8, fw, 5, bd); R(x, cx - fw, cy - 3, 2, 10, bd); R(x, cx + fw - 1, cy - 3, 2, 10, bdd);
        for (let j = 0; j < len; j++) { const w = RD(wid * (bs === 'spade' ? 1 - j * .03 : 1 - j / (len + 2))); R(x, cx - w, cy + 12 + j, w * 2 + 1, 1, j % 3 ? bd : sh(bd, .9)); R(x, cx + RD(w * .4), cy + 12 + j, w - RD(w * .4) + 1, 1, bdd); }
        dith(x, cx + 3, cy + 4, 6, 9, bdd); dith(x, cx - 6, cy + 6, 4, 4, bl);
        for (let j = 2; j < len + 8; j += 3) P(x, cx - 2 + (j % 5), cy + 8 + j, bdd);
        R(x, fx - 4, my - 1, 9, 1, bd); P(x, fx - 5, my, bd); P(x, fx + 5, my, bdd);
      } else if (bs === 'short') {
        dith(x, cx - fw + 1, cy + 2, fw * 2 - 1, 9, bd); ell(x, cx, cy + 9, fw - 2, 3, bd); R(x, cx - fw, cy - 2, 2, 8, bd); R(x, cx + fw - 1, cy - 2, 2, 8, bdd); R(x, fx - 3, my - 1, 7, 1, bd);
      } else if (bs === 'chin') {
        for (let j = 0; j < 8; j++) { const w = RD(fw * Math.sqrt(Math.max(0, 1 - (j + 4) * (j + 4) / 160))); R(x, cx - w - 1, cy + 4 + j, 3, 1, bd); R(x, cx + w - 1, cy + 4 + j, 3, 1, bdd); }
        ell(x, cx, cy + 12, 6, 3, bd); R(x, cx - fw - 1, cy - 2, 2, 7, bd); R(x, cx + fw, cy - 2, 2, 7, bdd);
      } else if (bs === 'goatee') { R(x, fx - 2, my + 2, 5, 4, bd); R(x, fx - 1, my + 6, 3, 2, bd); R(x, fx + 1, my + 2, 2, 5, bdd); }
    }
    if (s.side && !(s.beard && (s.bs === 'full' || s.bs === 'spade' || s.bs === 'long' || s.bs === 'chin'))) { const sc = s.hair || s.beard || '#3a2a1a', ln = s.side === 2 ? 11 : 8; R(x, cx - fw - 1, cy - 4, s.side === 2 ? 4 : 3, ln, sc); R(x, cx + fw - (s.side === 2 ? 2 : 1), cy - 4, s.side === 2 ? 4 : 3, ln, sh(sc, .78)); if (s.side === 2) { ell(x, cx - fw + 1, cy + 6, 3, 3, sc); ell(x, cx + fw - 1, cy + 6, 3, 3, sh(sc, .78)); } }
    const o = frame === 2;
    if (s.mous) {
      const mc = s.beard || s.hair || '#3a2a1a', big = s.mous === 2;
      R(x, fx - 3 - big, my - 1, 7 + big * 2, 1, mc); P(x, fx - 4 - big, my, mc); P(x, fx + 4 + big, my, sh(mc, .8)); if (big) { P(x, fx - 5, my + 1, mc); P(x, fx + 5, my + 1, sh(mc, .8)); R(x, fx - 3, my - 2, 7, 1, mc); }
    }
    { const mw = [3, 2, 3, 3, 4][M.mo], mt = s.mous ? my + 1 : my;
      P(x, fx, mt - 1, s.mous ? (s.beard || s.hair) : sd);
      if (o) {
        const ow = M.mo === 0 ? 3 : M.mo === 4 ? 3 : 2;
        R(x, fx - ow, mt, ow * 2 + 1, 2, '#3a1410'); R(x, fx - ow + 1, mt, ow * 2 - 1, 1, '#e8e0d4'); R(x, fx - ow, mt + 2, ow * 2 + 1, 1, lc);
        if (M.mo === 0) { P(x, fx - ow - 1, mt + 1, ml); P(x, fx + ow + 1, mt + 1, ml); }
        if (M.mo >= 3) { P(x, fx - ow - 1, mt - 1, ml); P(x, fx + ow + 1, mt - 1, ml); }
      } else if (M.mo === 0) {
        R(x, fx - 3, mt, 7, 2, '#3a1410'); R(x, fx - 2, mt, 5, 1, '#e8e0d4'); P(x, fx - 4, mt + 1, ml); P(x, fx + 4, mt + 1, ml); R(x, fx - 2, mt + 2, 5, 1, lc);
      } else if (M.mo === 4) {
        R(x, fx - 4, mt, 9, 1, ml); R(x, fx - 3, mt + 1, 7, 1, '#e8e0d4'); R(x, fx - 2, mt + 2, 5, 1, lc); P(x, fx - 5, mt - 1, ml); P(x, fx + 5, mt - 1, ml); P(x, fx - 6, mt - 1, sd); P(x, fx + 6, mt - 1, sd);
      } else {
        R(x, fx - mw, mt, mw * 2 + 1, 1, ml); if (M.mo !== 1) R(x, fx - mw + 1, mt + 1, mw * 2 - 1, 1, lc);
        if (M.mo === 1) { P(x, fx - mw - 1, mt + 1, ml); P(x, fx + mw + 1, mt + 1, ml); R(x, fx - 1, mt + 2, 3, 1, sd); }
        if (M.mo === 3) { P(x, fx - mw - 1, mt - 1, ml); P(x, fx + mw + 1, mt - 1, ml); P(x, fx - mw - 2, mt - 1, sd); }
        if (dkS && !s.beard && !s.mous) R(x, fx - mw + 1, mt - 1, mw * 2 - 1, 1, mix(sk, '#9a4a40', .25));
      }
    }
    if (s.pipe) { line(x, fx + 2, my + 1, fx + 8, my + 4, '#3a2416'); R(x, fx + 8, my + 1, 3, 4, '#5a3418'); R(x, fx + 8, my + 1, 3, 1, '#2a1a0e'); P(x, fx + 9, my + 1, frame === 1 ? '#c84a20' : '#8a2a14'); }
    if (s.cig && !o) { R(x, fx + 3, my + 1, 4, 1, '#f0ece0'); P(x, fx + 7, my + 1, frame & 1 ? '#f08030' : '#c84a20'); }
    if (s.glasses) {
      const gc = s.glasses === 'pince' ? '#c8c0a8' : '#6a6a6a';
      for (const ex of [L, Rt]) { R(x, ex - 1, ey - 1, 6, 1, gc); R(x, ex - 1, ey + 2, 6, 1, gc); P(x, ex - 1, ey, gc); P(x, ex - 1, ey + 1, gc); P(x, ex + 4, ey, gc); P(x, ex + 4, ey + 1, gc); P(x, ex, ey, '#ffffff'); }
      R(x, fx - 1, ey, 3, 1, gc);
      if (s.glasses === 'round') { R(x, L - 3, ey, 2, 1, gc); R(x, Rt + 5, ey, 2, 1, gc); } else { for (let j = 0; j < 8; j++) P(x, Rt + 5 + (j >> 2), ey + 2 + j, '#2a2a2a'); }
    }
  }
  /* головные уборы: ph 'back' - то, что за головой; 'front' - поверх */
  function bpHat(x, s, cx, cy, frame, ph) {
    const hc = s.hc || '#1a1a1a', hd = sh(hc, .72), hl = mix(hc, '#ffffff', .25), K0 = '#141414', fw = s.fw || 9, fh = s.fh || 11, top = cy - fh;
    const hat = s.hat;
    if (ph === 'back') {
      if (hat === 'kerchief') { ell(x, cx, cy - 2, fw + 3, fh + 2, hc); R(x, cx - fw - 3, cy, fw * 2 + 7, 14, hc); R(x, cx + 2, cy - 2, fw + 2, 16, hd); }
      else if (hat === 'hood') { ell(x, cx, cy - 1, fw + 7, fh + 6, s.col || '#8a7458'); ell(x, cx + 3, cy + 1, fw + 4, fh + 4, sh(s.col || '#8a7458', .8)); }
      else if (hat === 'klobuk') { R(x, cx - fw - 3, cy - 18, fw * 2 + 7, 30, hc); R(x, cx + 2, cy - 18, fw + 2, 30, hd); }
      return;
    }
    switch (hat) {
      case 'bicorne': {
        for (let j = 0; j < 10; j++) { const t = (9.5 - j) / 9.5, hw = RD(20 * Math.sqrt(Math.max(0, 1 - t * t))); R(x, cx - hw, cy - 18 + j, hw * 2 + 1, 1, K0); if (j < 8) R(x, cx + RD(hw * .5), cy - 18 + j, hw - RD(hw * .5) + 1, 1, '#0a0a0a'); }
        R(x, cx - 19, cy - 9, 39, 1, s.ep >= 3 ? K.goldL : '#c8a030'); dith(x, cx - 14, cy - 16, 10, 3, '#34343a');
        R(x, cx - 1, cy - 18, 3, 7, '#c8a030'); ell(x, cx, cy - 13, 3, 3, '#1a1a1a'); ell(x, cx, cy - 13, 2, 2, '#e08a20'); P(x, cx, cy - 13, '#1a1a1a');
        if (s.ep >= 3) for (let i = -16; i <= 16; i += 3) P(x, cx + i, cy - 10, '#f0f0f0');
        break;
      }
      case 'navycap': case 'peaked': case 'navcap': {
        const crown = hat === 'navycap' && s.hc2 ? s.hc2 : hc, band = hat === 'peaked' ? (s.hc2 || '#c82828') : hat === 'navycap' ? '#141414' : sh(hc, .8);
        ell(x, cx, cy - 15, 11, 3, crown); R(x, cx - 10, cy - 15, 21, 2, crown); R(x, cx + 4, cy - 17, 7, 4, sh(crown, .8)); dith(x, cx - 8, cy - 17, 6, 1, mix(crown, '#ffffff', .3));
        R(x, cx - 9, cy - 13, 19, 4, band); R(x, cx - 9, cy - 13, 19, 1, sh(band, 1.4)); R(x, cx + 5, cy - 13, 5, 4, sh(band, .7));
        ell(x, cx, cy - 11, 1, 1, hat === 'navcap' ? K.silver : K.gold); P(x, cx, cy - 11, hat === 'peaked' ? '#2a2a2a' : '#e08a20');
        R(x, cx - 9, cy - 9, 18, 2, '#0e0e0e'); R(x, cx - 8, cy - 9, 7, 1, '#3a3a3a'); P(x, cx - 10, cy - 9, '#0e0e0e');
        break;
      }
      case 'cap': {
        ell(x, cx + 1, cy - 15, 11, 4, hc); R(x, cx - 9, cy - 15, 20, 5, hc); R(x, cx + 4, cy - 18, 7, 8, hd); dith(x, cx - 7, cy - 18, 6, 2, hl);
        R(x, cx - 9, cy - 11, 19, 2, sh(hc, .6)); R(x, cx - 10, cy - 9, 20, 2, '#101010'); R(x, cx - 9, cy - 9, 6, 1, '#3a3a3a');
        break;
      }
      case 'kepka': {
        ell(x, cx, cy - 13, 11, 4, hc); R(x, cx - 10, cy - 13, 21, 3, hc); R(x, cx + 3, cy - 15, 8, 5, hd); P(x, cx, cy - 17, sh(hc, .6)); line(x, cx - 6, cy - 15, cx + 6, cy - 12, hd);
        R(x, cx - 10, cy - 10, 18, 2, sh(hc, .55)); R(x, cx - 9, cy - 10, 6, 1, hl); dith(x, cx - 7, cy - 16, 5, 2, hl);
        break;
      }
      case 'kerchief': {
        ell(x, cx, top + 3, fw + 2, 5, hc); R(x, cx - fw - 2, top + 3, 3, 14, hc); R(x, cx + fw, top + 3, 3, 14, hd); R(x, cx + 3, top - 1, fw, 6, hd);
        R(x, cx - fw + 1, top + 6, fw * 2 - 1, 1, sh(hc, .6)); dith(x, cx - fw + 2, top, 6, 2, hl);
        R(x, cx - 3, cy + fh + 1, 7, 3, hc); P(x, cx - 4, cy + fh + 3, hd); P(x, cx + 4, cy + fh + 3, hd); R(x, cx - 1, cy + fh + 4, 3, 2, hd);
        if (lum(hc) > 60) for (let i = -fw; i <= fw; i += 3) P(x, cx + i, top + 4, mix(hc, '#f0e0a0', .5));
        break;
      }
      case 'kamilavka': {
        for (let j = 0; j < 14; j++) { const w = 9 + RD(j * .1); R(x, cx - w, cy - 10 - j, w * 2 + 1, 1, hc); R(x, cx + 3, cy - 10 - j, w - 2, 1, hd); }
        R(x, cx - 10, cy - 24, 21, 1, hl); R(x, cx - 9, cy - 10, 19, 1, sh(hc, .55)); dith(x, cx - 8, cy - 22, 4, 10, hl);
        break;
      }
      case 'skufia': { ell(x, cx, top + 1, fw + 1, 5, hc); R(x, cx - fw - 1, top + 1, fw * 2 + 3, 4, hc); R(x, cx + 3, top - 3, fw - 1, 8, hd); dith(x, cx - 6, top - 2, 4, 2, hl); R(x, cx - fw - 1, top + 5, fw * 2 + 3, 1, sh(hc, .55)); break; }
      case 'klobuk': {
        for (let j = 0; j < 13; j++) { const w = 10; R(x, cx - w, cy - 10 - j, w * 2 + 1, 1, hc); R(x, cx + 3, cy - 10 - j, w - 2, 1, hd); }
        R(x, cx - 11, cy - 24, 23, 2, hc); R(x, cx - 11, cy - 24, 23, 1, hl);
        if (lum(hc) > 150) { R(x, cx, cy - 31, 1, 6, K.gold); R(x, cx - 2, cy - 29, 5, 1, K.gold); P(x, cx, cy - 28, '#4a8ae0'); }
        R(x, cx - 10, cy - 10, 21, 1, sh(hc, .6));
        break;
      }
      case 'fur': case 'papakha': {
        const h = hat === 'papakha' ? 14 : 9, r = rng(13);
        R(x, cx - 11, cy - 8 - h, 23, h, hc); R(x, cx + 4, cy - 8 - h, 8, h, hd);
        for (let i = -12; i <= 12; i++) { P(x, cx + i, cy - 9 - h + RD(r() * 2), hc); P(x, cx + i, cy - 7 + RD(r() * 2) - 1, i > 4 ? hd : hc); }
        for (let k = 0; k < 30; k++) P(x, cx - 11 + RD(r() * 22), cy - 8 - h + RD(r() * h), r() < .5 ? hl : sh(hc, .6));
        if (hat === 'papakha') { R(x, cx - 8, cy - 8 - h, 17, 2, s.hc2 || '#a82828'); }
        R(x, cx - 12, cy - 9, 25, 2, sh(hc, .8));
        break;
      }
      case 'kepi': { for (let j = 0; j < 10; j++) { const w = 9 - RD(j * .15); R(x, cx - w + RD(j * .3), cy - 10 - j, w * 2 + 1, 1, hc); } R(x, cx - 9, cy - 11, 19, 2, s.hc2 || '#c82828'); R(x, cx - 10, cy - 9, 18, 2, '#101010'); P(x, cx, cy - 14, K.gold); break; }
      case 'bentwood': {
        const w0 = '#d8c090', w1 = '#b89c68';
        for (let j = 0; j < 12; j++) { const w = RD(4 + j * .9); R(x, cx + 3 - w, cy - 22 + j, w * 2 + 1, 1, j % 2 ? w1 : w0); }
        ell(x, cx - 2, cy - 10, 15, 4, w0); ell(x, cx - 2, cy - 9, 14, 3, w1); R(x, cx - 16, cy - 10, 28, 1, '#a82820'); R(x, cx - 13, cy - 12, 22, 1, '#2a2a2a'); R(x, cx - 10, cy - 13, 16, 1, '#3a7a6a');
        for (let i = -12; i < 10; i += 4) P(x, cx + i, cy - 11, '#e8e0c8');
        for (const [a, b] of [[8, -26], [11, -24], [13, -21]]) line(x, cx + 6, cy - 16, cx + a, cy + b, '#e8e0c8');
        P(x, cx + 7, cy - 17, '#4a8ad8'); P(x, cx + 8, cy - 15, '#a82820'); P(x, cx + 5, cy - 18, '#f0f0f0');
        R(x, cx - 17, cy - 9, 3, 1, '#3a2a1a');
        break;
      }
      case 'bentcone': {
        for (let j = 0; j < 16; j++) { const w = RD(2 + j * .85); R(x, cx - w, cy - 25 + j, w * 2 + 1, 1, j % 3 === 2 ? '#c8a878' : hc); R(x, cx + RD(w * .4), cy - 25 + j, w - RD(w * .4) + 1, 1, sh(j % 3 === 2 ? '#c8a878' : hc, .8)); }
        R(x, cx - 14, cy - 10, 29, 2, hc); R(x, cx - 14, cy - 9, 29, 1, sh(hc, .7));
        for (const [y, col] of [[cy - 14, '#a82820'], [cy - 18, '#2a2a2a'], [cy - 12, '#3a7a6a']]) { const w = RD(2 + (y - cy + 25) * .85); R(x, cx - w, y, w * 2 + 1, 1, col); }
        for (let i = -10; i <= 10; i += 5) { P(x, cx + i, cy - 11, '#f0ece0'); P(x, cx + i, cy - 10, '#4a8ad8'); }
        line(x, cx + 3, cy - 22, cx + 8, cy - 30, '#e8e0c8'); line(x, cx + 2, cy - 22, cx + 4, cy - 31, '#e8e0c8');
        break;
      }
      case 'spruceroot': {
        const c0 = hc, c1 = sh(hc, .78);
        for (let j = 0; j < 12; j++) { const w = RD(6 + j * 1.05); for (let i = -w; i <= w; i++) P(x, cx + i, cy - 21 + j, ((i + j) & 1) ? c0 : c1); R(x, cx + RD(w * .5), cy - 21 + j, w - RD(w * .5) + 1, 1, sh(hc, .7)); }
        R(x, cx - 18, cy - 9, 37, 2, c1); R(x, cx - 18, cy - 9, 37, 1, c0);
        for (let i = -12; i <= 12; i++) { const y = cy - 14; P(x, cx + i, y, (i & 3) === 0 ? '#1a1a1a' : '#a82820'); P(x, cx + i, y - 1, (i & 3) === 2 ? '#1a1a1a' : c0); }
        for (let k = 0; k < (s.rings || 0); k++) { const y = cy - 23 - k * 3; ell(x, cx, y, 5, 1, c0); R(x, cx - 5, y, 11, 2, k % 2 ? c1 : c0); R(x, cx + 2, y, 3, 2, sh(hc, .65)); }
        R(x, cx - 6, cy - 22 - (s.rings || 0) * 3, 13, 1, c0);
        break;
      }
      case 'hood': {
        const r = rng(9), ru = hc, rd = sh(hc, .7), rl = mix(hc, '#ffffff', .3);
        for (let a = 0; a < 64; a++) { const t = a / 64 * Math.PI * 2, rr = fh + 3 + RD(r() * 2); const X = RD(cx + Math.cos(t) * (fw + 3 + RD(r() * 2))), Y = RD(cy - 1 + Math.sin(t) * rr); if (Y > cy + fh) continue; ell(x, X, Y, 1, 1, r() < .3 ? rl : r() < .5 ? rd : ru); }
        for (let a = 0; a < 40; a++) { const t = a / 40 * Math.PI * 2, X = RD(cx + Math.cos(t) * (fw + 1)), Y = RD(cy - 1 + Math.sin(t) * (fh + 1)); if (Y > cy + fh - 2) continue; P(x, X, Y, r() < .5 ? rl : ru); }
        break;
      }
      case 'headband': { R(x, cx - fw - 1, top + 5, fw * 2 + 3, 3, hc); for (let i = -fw; i <= fw; i += 3) { P(x, cx + i, top + 6, '#f0ece0'); P(x, cx + i + 1, top + 6, s.beads || K.gold); } R(x, cx + fw - 1, top + 5, 3, 3, sh(hc, .7)); break; }
      case 'top': R(x, cx - 8, cy - 26, 17, 14, K0); R(x, cx - 9, cy - 27, 19, 2, K0); R(x, cx + 4, cy - 26, 4, 13, '#0a0a0a'); R(x, cx - 8, cy - 16, 17, 3, '#3a2a1a'); R(x, cx - 12, cy - 13, 25, 2, K0); P(x, cx - 13, cy - 14, K0); P(x, cx + 13, cy - 14, K0); R(x, cx - 6, cy - 25, 2, 8, '#34343a'); break;
      case 'round': R(x, cx - 9, cy - 21, 19, 9, hc); R(x, cx + 4, cy - 21, 6, 9, hd); R(x, cx - 9, cy - 15, 19, 2, sh(hc, .5)); R(x, cx - 13, cy - 12, 27, 2, hc); R(x, cx - 13, cy - 11, 27, 1, hd); dith(x, cx - 7, cy - 20, 3, 5, hl); break;
      case 'bowler': ell(x, cx, cy - 15, 10, 6, hc); R(x, cx - 10, cy - 15, 21, 4, hc); R(x, cx + 4, cy - 20, 6, 9, hd); R(x, cx - 10, cy - 12, 21, 1, sh(hc, .5)); R(x, cx - 13, cy - 11, 27, 2, hc); dith(x, cx - 6, cy - 19, 4, 3, hl); break;
      case 'slouch': {
        R(x, cx - 9, cy - 20, 19, 9, hc); P(x, cx, cy - 20, sh(hc, .6)); R(x, cx - 1, cy - 20, 3, 2, sh(hc, .7)); R(x, cx + 4, cy - 20, 6, 9, hd); R(x, cx - 9, cy - 13, 19, 2, sh(hc, .55));
        for (let i = -16; i <= 16; i++) { const y = cy - 11 + RD(Math.abs(i) / 8) - (Math.abs(i) > 12 ? 1 : 0); R(x, cx + i, y, 1, 2, i > 6 ? hd : hc); }
        dith(x, cx - 7, cy - 19, 4, 4, hl);
        break;
      }
      case 'budenovka': {
        for (let j = 0; j < 16; j++) { const w = RD(1 + j * .62); R(x, cx - w, cy - 26 + j, w * 2 + 1, 1, hc); R(x, cx + RD(w * .4), cy - 26 + j, w - RD(w * .4) + 1, 1, hd); }
        R(x, cx, cy - 28, 1, 2, hc); R(x, cx - 10, cy - 10, 21, 2, sh(hc, .7));
        R(x, cx - 11, cy - 10, 4, 7, hd); R(x, cx + 8, cy - 10, 4, 7, sh(hd, .8));
        ell(x, cx, cy - 16, 4, 4, '#c81e1e'); P(x, cx, cy - 20, '#c81e1e'); P(x, cx - 4, cy - 17, '#c81e1e'); P(x, cx + 4, cy - 17, '#c81e1e'); P(x, cx, cy - 16, '#f0d040');
        break;
      }
    }
  }
  function bpCollar(x, s, cx) {
    const c = s.col || '#2a2a30';
    switch (s.coat) {
      case 'navy': case 'uniform': case 'court': case 'civil': {
        const cc = s.coat === 'uniform' ? (s.col2 || '#b82820') : s.coat === 'civil' && s.col2 ? s.col2 : c;
        R(x, cx - 6, 37, 13, 6, cc); R(x, cx + 3, 37, 4, 6, sh(cc, .72)); R(x, cx - 5, 36, 11, 1, '#f0ece4');
        if (s.coat === 'court' || s.ep >= 3 || s.coat === 'uniform') { R(x, cx - 6, 37, 13, 1, K.gold); for (let i = cx - 5; i <= cx + 5; i += 2) { P(x, i, 39, K.gold); P(x, i + 1, 40, K.goldD); } R(x, cx - 6, 42, 13, 1, K.gold); }
        else if (s.coat === 'navy') { R(x, cx - 6, 37, 13, 1, K.gold); P(x, cx - 5, 40, K.gold); P(x, cx + 5, 40, K.goldD); }
        else { R(x, cx - 6, 37, 13, 1, sh(cc, 1.4)); R(x, cx - 6, 39, 2, 2, K.gold); R(x, cx + 5, 39, 2, 2, K.goldD); }
        R(x, cx - 1, 41, 3, 2, '#141414');
        break;
      }
      case 'tunic': R(x, cx - 5, 38, 11, 5, c); R(x, cx + 3, 38, 3, 5, sh(c, .72)); R(x, cx - 5, 38, 11, 1, mix(c, '#ffffff', .15)); if (s.razg) { R(x, cx - 5, 40, 2, 2, s.razg); R(x, cx + 4, 40, 2, 2, s.razg); } break;
      case 'cassock': R(x, cx - 5, 37, 11, 6, c); R(x, cx + 3, 37, 3, 6, sh(c, .72)); R(x, cx - 4, 36, 9, 1, sh(c, 1.6)); break;
      case 'frock': case 'creole': if (s.cravat && s.coat === 'frock') cravat(x, cx, 39); else if (s.tie !== undefined && s.coat === 'frock') tieAt(x, s.tie, cx, 39); break;
      case 'jacket': case 'whitecoat': if (s.coat === 'jacket') tieAt(x, s.tie, cx, 39); else { R(x, cx - 4, 39, 9, 3, '#f4f0e8'); ell(x, cx, 42, 1, 1, K.gold); } break;
      case 'kaftan': R(x, cx - 5, 39, 11, 4, s.col2 || '#a83228'); R(x, cx - 5, 39, 11, 1, mix(s.col2 || '#a83228', '#ffffff', .3)); for (let i = cx - 4; i < cx + 5; i += 2) P(x, i, 41, K.gold); break;
      case 'parka': { const r = rng(5); for (let i = -12; i <= 12; i++) { const y = 41 + RD(Math.abs(i) * .25); R(x, cx + i, y, 1, 3 + RD(r() * 2), i > 4 ? '#7a6a54' : '#a8987c'); if (r() < .4) P(x, cx + i, y - 1, '#c8b89c'); } break; }
      case 'furparka': case 'hide': if (!s.hat || s.hat !== 'hood') { const r = rng(6); if (s.coat === 'furparka') for (let i = -11; i <= 11; i++) R(x, cx + i, 41 + RD(r() * 2), 1, 3, r() < .5 ? '#c8baa0' : '#8a7a68'); } break;
      case 'leather': break;
      case 'pea': R(x, cx - 6, 37, 13, 5, '#2a2a34'); for (let i = cx - 5; i < cx + 6; i += 2) R(x, i, 37, 1, 5, '#3a3a46'); break;
      case 'capote': ell(x, cx, 41, 9, 2, '#d8d4c8'); R(x, cx - 2, 41, 5, 3, '#a82828'); break;
    }
    if (s.neckOrd) neckOrder(x, cx);
    if (s.beads && s.coat !== 'shirt' && s.coat !== 'hide') { for (let i = -6; i <= 6; i++) P(x, cx + i, 43 + RD(i * i / 9), (i & 1) ? s.beads : '#f0ece0'); }
  }
  /* руки и жесты */
  function bpArms(x, s, mode, ges) {
    const c = s.coat === 'blanket' ? (s.col || '#1e2230') : (s.sleeve || s.col || '#2a2a30'), sl = sh(c, .9), sld = sh(c, .66), sk = s.sk, sd = sh(sk, .8), hl = mix(sk, '#fff4e0', .2);
    const wide = !!WIDE[s.coat];
    const cuff = s.coat === 'navy' || s.coat === 'uniform' || s.coat === 'court' ? K.gold : ['frock', 'jacket', 'civil', 'pea', 'creole'].includes(s.coat) ? '#ece6d8' : s.coat === 'kamleika' ? '#a82820' : s.coat === 'birdparka' ? '#c8a878' : s.coat === 'furparka' ? '#f0ece0' : s.coat === 'capote' ? '#283c8c' : sh(c, .78);
    const fist = (X, Y) => { R(x, X, Y, 6, 5, sk); R(x, X, Y + 2, 6, 1, sd); P(x, X + 1, Y, sd); P(x, X + 3, Y, sd); R(x, X + 5, Y, 1, 5, sd); P(x, X, Y, hl); };
    const armL = () => { for (let i = 0; i < 16; i++) { const y = 58 + RD(i * 4 / 16); R(x, 9 + i, y, 1, wide ? 9 : 7, sl); P(x, 9 + i, y - 1, sld); } R(x, 24, 61, 2, wide ? 7 : 6, cuff); };
    const armR = () => { for (let i = 0; i < 16; i++) { const y = 58 + RD(i * 4 / 16); R(x, 47 - i, y, 1, wide ? 9 : 7, sld); P(x, 47 - i, y - 1, sh(c, .5)); } R(x, 31, 61, 2, wide ? 7 : 6, sh(cuff, .82)); };
    const handL = () => { ell(x, 28, 64, 3, 2, sk); P(x, 26, 63, hl); P(x, 27, 65, sd); P(x, 29, 65, sd); };
    const handR = () => { ell(x, 31, 65, 3, 2, sd); P(x, 33, 66, sh(sk, .65)); };
    const fore = (x0, y0, x1, y1) => { line(x, x0, y0, x1, y1, sl, 7); line(x, x0 + 3, y0, x1 + 3, y1, sld); line(x, x0 - 3, y0, x1 - 3, y1, mix(c, '#ffffff', .1)); };
    const leftBusy = !!ges;
    if (mode === 'cross' && !ges) {
      R(x, 9, 47, 4, 14, sld); R(x, 44, 47, 4, 14, sld);
      R(x, 12, 59, 31, 6, sld); R(x, 12, 59, 31, 1, sh(c, .5)); R(x, 9, 59, 3, 6, cuff); R(x, 6, 59, 3, 5, sk); P(x, 6, 59, hl);
      R(x, 14, 53, 31, 6, sl); R(x, 14, 53, 31, 1, mix(c, '#ffffff', .12)); R(x, 14, 58, 31, 1, sh(c, .5)); R(x, 44, 53, 3, 6, cuff); R(x, 47, 54, 3, 5, sd); P(x, 49, 54, sh(sk, .65));
      return;
    }
    if (mode === 'fists' && !ges) {
      for (const [ax, d] of [[11, 1], [44, -1]]) { R(x, ax, 50, 1, 16, sh(c, .5)); R(x, ax + (d > 0 ? -5 : 1), 64, 5, 2, cuff); }
      fist(5, 66); fist(45, 66);
      return;
    }
    armR(); if (!leftBusy) armL();
    handR(); if (!leftBusy) handL();
    if (mode === 'open' && !ges) { P(x, 25, 63, sk); P(x, 25, 64, sk); P(x, 34, 64, sd); P(x, 34, 65, sd); }
    if (ges === 'palm') {
      fore(11, 72, 14, 55); R(x, 11, 52, 7, 3, cuff);
      R(x, 11, 47, 7, 5, sk); R(x, 11, 44, 1, 3, sk); R(x, 13, 43, 1, 4, sk); R(x, 15, 43, 1, 4, sk); R(x, 17, 45, 1, 2, sk);
      R(x, 12, 45, 1, 2, sd); R(x, 14, 44, 1, 3, sd); R(x, 16, 44, 1, 3, sd); R(x, 18, 48, 2, 2, sk); P(x, 14, 49, sd); P(x, 15, 50, sd); P(x, 11, 47, hl);
    } else if (ges === 'point') {
      fore(11, 72, 14, 56); R(x, 11, 53, 7, 3, cuff);
      R(x, 11, 48, 7, 5, sk); R(x, 11, 50, 7, 1, sd); P(x, 13, 48, sd); P(x, 15, 48, sd); R(x, 16, 42, 2, 6, sk); P(x, 17, 42, sd); R(x, 17, 43, 1, 5, sd); P(x, 11, 48, hl);
    } else if (ges === 'fist') {
      fore(11, 72, 14, 56); R(x, 11, 53, 7, 3, cuff); fist(10, 46); R(x, 10, 48, 7, 1, sd);
    } else if (ges === 'heart') {
      fore(12, 72, 28, 57); R(x, 26, 54, 3, 4, cuff);
      R(x, 29, 50, 9, 5, sk); R(x, 30, 51, 8, 1, sd); R(x, 30, 53, 8, 1, sd); R(x, 37, 50, 1, 5, sd); P(x, 29, 49, sk); P(x, 30, 49, sk); P(x, 29, 50, hl);
    }
    if (s.papers && ges !== 'heart') { R(x, 39, 54, 11, 15, '#e8e4d8'); R(x, 39, 54, 11, 1, '#f8f8f0'); for (let y = 57; y < 68; y += 2) R(x, 41, y, 7 - (y % 4 === 1 ? 3 : 0), 1, '#5a5a5a'); R(x, 41, 55, 6, 1, '#1a1a1a'); R(x, 49, 54, 1, 15, '#b8b4a8'); }
  }
  /* эмблема вместо лица (Государь - двуглавый орёл на красном) */
  function bpEmblem(x, W, H, frame) {
    R(x, 2, 2, W - 4, H - 4, '#a01c1c'); for (let j = 2; j < H - 2; j += 2) R(x, 2, j, W - 4, 1, '#941818');
    box(x, 2, 2, W - 4, H - 4, K.gold); box(x, 4, 4, W - 8, H - 8, K.goldD);
    eagleAt(x, W / 2, H / 2 - 2, 2);
    if (frame === 2) for (let i = 0; i < 6; i++) P(x, 8 + RD(hash(i, 3) * (W - 16)), 8 + RD(hash(i, 4) * (H - 16)), K.goldL);
  }
  /* крупный поясной портрет 56×72: mood 0..4 (ярость..тёплое доверие), frame 0 обычный, 1 моргание, 2 речь, 3 жест */
  function bigPortrait(por, mood = 2, frame = 0) {
    mood = clamp(mood | 0, 0, 4); frame = clamp(frame | 0, 0, 3);
    return memo(`a2bp|${por}|${mood}|${frame}`, () => {
      const s = ART.POR[por] || POR.prikaz, [c, x] = cv(56, 72);
      if (s.emblem) { bpEmblem(x, 56, 72, frame); return outline(c, '#140a06'); }
      const M = MOOD[mood];
      const ges = frame === 3 ? ['fist', 'point', 'palm', 'palm', 'heart'][mood] : null;
      const turn = ges ? 0 : M.turn, cx = 28, cy = 27 + M.dy;
      bpHat(x, s, cx, cy, frame, 'back');
      bpHair(x, s, cx, cy, 'back');
      (BODY[s.coat] || BODY.frock)(x, s);
      if (s.ord && s.coat !== 'leather') orders(x, s.ord);
      if (s.redOrd) redOrders(x, s.redOrd);
      if (s.star) starAt(x, 40, 56);
      if (s.sash) { if (s.sash === 'mex') { line(x, 10, 45, 44, 71, '#2a7a3a', 2); line(x, 11, 47, 45, 72, '#f0f0e8', 1); line(x, 12, 48, 46, 72, '#c81e1e', 2); } else { line(x, 12, 45, 44, 71, s.sash, 3); line(x, 11, 44, 43, 70, mix(s.sash, '#ffffff', .3)); line(x, 13, 47, 45, 72, sh(s.sash, .6)); } }
      if (s.medal) neckMedal(x, s.medal);
      if (s.cross) crossAt(x, s.cross, 28, s.beard && s.bs === 'long' ? 54 : 50);
      bpHead(x, s, cx, cy, M, frame, turn);
      bpHair(x, s, cx, cy, 'front');
      bpHat(x, s, cx, cy, frame, 'front');
      bpCollar(x, s, cx);
      if (s.beard && (s.bs === 'full' || s.bs === 'spade' || s.bs === 'long')) { const bd = s.beard, len = s.bs === 'spade' ? 9 : s.bs === 'long' ? 13 : 6, wid = s.bs === 'spade' ? (s.fw || 9) + 1 : s.bs === 'long' ? (s.fw || 9) - 2 : (s.fw || 9); for (let j = 0; j < len + 4; j++) { const w = RD(wid * (s.bs === 'spade' ? 1 - j * .03 : 1 - (j - 4) / (len + 2))) - (j < 4 ? 3 - j : 0); if (w <= 0) continue; const y = cy + 8 + j; if (y < 37) continue; R(x, cx - w, y, w * 2 + 1, 1, j % 3 ? bd : sh(bd, .9)); R(x, cx + RD(w * .4), y, w - RD(w * .4) + 1, 1, sh(bd, .72)); if (j % 3 === 1) P(x, cx - 1 + (j % 4), y, sh(bd, .7)); } }
      bpArms(x, s, M.arms, ges);
      if (s.pipe && frame !== 2) { const n = frame === 1 ? 3 : 2; for (let k = 0; k < n; k++) { const X = cx + 10 + k, Y = cy + 6 - k * 3; P(x, X, Y, '#d8d8d8'); P(x, X + 1, Y - 1, '#c0c0c0'); } }
      if (s.cig && frame !== 2) { P(x, cx + 9, cy + 6, '#d0d0d0'); P(x, cx + 10, cy + 4 - (frame & 1), '#c0c0c0'); }
      return outline(c, '#140a06');
    });
  }
  /* фон малого портрета: тон, светлое пятно за головой, тень внизу */
  function porBg(x, W, H, bg) {
    R(x, 0, 0, W, H, bg); glow(x, W * .5, H * .38, RD(W * .42), RD(H * .4), mix(bg, '#ffffff', .12)); ell(x, W * .5, H * .36, RD(W * .3), RD(H * .3), mix(bg, '#ffffff', .1));
    dith(x, 0, RD(H * .72), W, H - RD(H * .72), sh(bg, .8)); R(x, 0, 0, W, 1, sh(bg, 1.2));
  }
  /* малый портрет 40×48 - кадр крупного (лицо и плечи) на фоне с рамкой */
  function portrait(k) {
    return memo('a2p|' + k, () => {
      const s = ART.POR[k] || POR.prikaz, [c, x] = cv(40, 48);
      porBg(x, 40, 48, s.bg || '#5a5a5a');
      if (s.emblem) { R(x, 0, 0, 40, 48, s.bg); for (let j = 0; j < 48; j += 2) R(x, 0, j, 40, 1, sh(s.bg, .92)); box(x, 2, 2, 36, 44, K.goldD); eagleAt(x, 20, 23, 2); }
      else x.drawImage(bigPortrait(ART.POR[k] ? k : 'prikaz', 2, 0), -8, -6);
      box(x, 0, 0, 40, 48, '#000');
      return c;
    });
  }
  ART.portrait = portrait;

  /* ---------- мини-лица вожаков 24×24 ---------- */
  const MINI = {
    prom: { sk: SK[1], hair: HR.dkb, beard: HR.dkb, hat: 'fur', hc: '#4a3422', coat: '#6a5038', fur: 1, bg: '#6a5a3a' },
    flot: { sk: SK[0], hair: HR.brn, side: 1, hat: 'bicorne', coat: NAVY, ep: 1, bg: '#3a5a7a' },
    kup: { sk: SK[1], hair: HR.brn, beard: HR.brn, spade: 1, hat: 'cap', hc: '#1e2230', coat: '#2a3448', bg: '#7a6a3a' },
    duh: { sk: SK[1], hair: HR.dkb, beard: HR.dkb, spade: 1, hat: 'kamilavka', hc: '#4a2a5a', coat: '#1a1a1e', cross: 1, bg: '#5a4a6a' },
    kre: { sk: SK[2], hair: HR.blk, hat: 'navcap', hc: '#1e2a3a', coat: '#2a3448', kam: 1, bg: '#3a6a6a' },
    toy: { sk: SK[2], hair: HR.blk, hat: 'bentwood', coat: '#d4c498', medal: 1, bg: '#4a6a7a' },
    graj: { sk: SK[0], fem: 1, hat: 'kerchief', hc: '#a83a3a', coat: '#4a4a5a', bg: '#7a5a4a' },
    star: { sk: SK[1], hair: HR.red, beard: HR.red, hat: 'slouch', hc: '#6a5a44', coat: '#a83228', bg: '#8a7a5a' },
    rab: { sk: SK[1], hair: HR.brn, mous: 1, hat: 'kepka', hc: '#34343a', coat: '#4a5a6e', cig: 1, bg: '#5a5a5a' },
    per: { sk: SK[1], hair: HR.lbr, beard: HR.lbr, hat: 'cap', hc: '#2e2e3a', coat: '#b8b0a0', bg: '#6a7a4a' },
    gos: { emblem: 1, bg: '#a01c1c' },
    board: { sk: SK[0], hair: HR.gry, bald: 1, side: 1, coat: '#16161c', cravat: 1, bg: '#6a4a36' },
    fin: { sk: SK[0], hair: HR.dkb, glasses: 1, coat: '#1e3428', collarGold: 1, bg: '#4a6a4a' },
    navy: { sk: SK[0], hair: HR.wht, side: 1, hat: 'bicorne', coat: NAVY2, ep: 3, bg: '#2e4a6a' },
    mid: { sk: SK[0], hair: HR.wht, coat: '#141c2a', emb: 1, sash: '#2848a8', bg: '#6a5e48' },
    synod: { sk: SK[1], beard: HR.wht, spade: 1, hat: 'klobuk', hc: '#f0f0ec', coat: '#1c1a22', cross: 1, bg: '#4a3a5a' },
    gg: { sk: SK[1], hair: HR.gry, mous: 2, side: 1, coat: '#1e2e22', collar: '#b82820', ep: 3, bg: '#5a3e3e' },
    duma: { sk: SK[0], hair: HR.brn, beard: HR.brn, coat: '#1e1e22', cravat: 1, bg: '#4a5a7a' },
    vrem: { sk: SK[0], hair: HR.dkb, crop: 1, coat: '#34343c', tie: 1, bg: '#7a7a6a' },
    sov: { sk: SK[0], hair: HR.dkb, mous: 1, hat: 'kepka', hc: '#1e1c1c', coat: '#1e1c1c', leather: 1, bg: '#8a2a24' }
  };
  function mini(k, mood = 2) {
    mood = clamp(mood | 0, 0, 4);
    return memo(`a2mi|${k}|${mood}`, () => {
      const [c, x] = cv(24, 24), o = MINI[k] || MINI.prom;
      R(x, 0, 0, 24, 24, o.bg); dith(x, 0, 14, 24, 10, sh(o.bg, .82)); dith(x, 3, 2, 18, 8, mix(o.bg, '#ffffff', .1));
      if (o.emblem) { eagleAt(x, 12, 12, 1); box(x, 0, 0, 24, 24, '#000'); return c; }
      const sk = o.sk, sd = sh(sk, .82), dk = sh(sk, .55), hl = mix(sk, '#fff4e0', .25), cy = 11 + (mood === 0 ? 1 : 0), cx = 12;
      const co = o.coat, cd = sh(co, .72);
      if (o.hat === 'kerchief') { ell(x, cx, cy, 7, 8, o.hc); R(x, cx - 7, cy, 15, 8, o.hc); R(x, cx + 2, cy - 2, 5, 10, sh(o.hc, .72)); }
      ell(x, cx, 25, 11, 6, co); R(x, cx + 3, 19, 9, 6, cd); P(x, cx - 10, 21, mix(co, '#ffffff', .15));
      if (o.ep) { R(x, 1, 19, 5, 2, K.gold); R(x, 18, 19, 5, 2, K.gold); if (o.ep >= 3) { for (let i = 1; i < 6; i++) P(x, i, 21, K.goldD); for (let i = 18; i < 23; i++) P(x, i, 21, K.goldD); } }
      if (o.collar) { R(x, cx - 3, 18, 7, 2, o.collar); P(x, cx - 3, 18, K.gold); P(x, cx + 3, 18, K.gold); }
      if (o.collarGold || o.emb) { R(x, cx - 3, 18, 7, 2, co); R(x, cx - 3, 18, 7, 1, K.gold); if (o.emb) for (let y = 20; y < 24; y++) { P(x, cx - 2, y, K.gold); P(x, cx + 2, y, K.goldD); } }
      if (o.sash) line(x, 3, 19, 18, 24, o.sash, 2);
      if (o.cravat) { R(x, cx - 2, 18, 5, 2, '#f0ece4'); P(x, cx, 20, '#e0d8c8'); P(x, cx, 21, '#e0d8c8'); }
      if (o.tie) { R(x, cx - 2, 18, 5, 1, '#f0ece4'); R(x, cx, 19, 1, 5, '#1a1a20'); }
      if (o.kam) { R(x, cx - 2, 18, 5, 6, '#d4c498'); P(x, cx, 20, '#b8a87c'); P(x, cx, 22, '#b8a87c'); }
      if (o.fur) { for (let i = -7; i <= 7; i++) P(x, cx + i, 18 + (i & 1), '#a8987c'); }
      if (o.leather) { P(x, 6, 21, '#4a4644'); P(x, 7, 20, '#4a4644'); R(x, cx - 2, 18, 5, 2, '#3a3a3e'); }
      if (o.medal) { P(x, cx - 2, 19, '#2a5aa8'); P(x, cx + 2, 19, '#2a5aa8'); P(x, cx - 1, 20, '#2a5aa8'); P(x, cx + 1, 20, '#2a5aa8'); ell(x, cx, 22, 1, 1, K.silver); }
      R(x, cx - 2, cy + 5, 5, 3, sd); P(x, cx + 2, cy + 6, dk);
      ell(x, cx, cy, 5, 6, sk); R(x, cx + 3, cy - 4, 2, 9, sd); P(x, cx - 4, cy - 3, hl); P(x, cx - 3, cy - 4, hl);
      R(x, cx - 6, cy - 1, 1, 3, sk); R(x, cx + 6, cy - 1, 1, 3, sd);
      const hair = o.hair, hd = hair ? sh(hair, .74) : null;
      if (hair && !o.bald && !['kerchief', 'kamilavka', 'klobuk', 'fur'].includes(o.hat)) { R(x, cx - 5, cy - 6, 11, 2, hair); R(x, cx - 6, cy - 5, 2, 4, hair); R(x, cx + 5, cy - 5, 2, 4, hd); R(x, cx + 2, cy - 6, 4, 2, hd); if (o.crop) { R(x, cx - 5, cy - 6, 11, 1, hair); dith(x, cx - 4, cy - 5, 9, 1, hair); } }
      if (o.bald) { R(x, cx - 6, cy - 3, 2, 4, hair); R(x, cx + 5, cy - 3, 2, 4, hd); P(x, cx - 2, cy - 5, mix(sk, '#ffffff', .4)); }
      if (o.side) { R(x, cx - 6, cy - 2, 2, 5, hair); R(x, cx + 5, cy - 2, 2, 5, hd); }
      const ey = cy, bc = hair ? sh(hair, .7) : (o.beard ? sh(o.beard, .7) : dk);
      const eyes = (ex) => {
        if (mood === 4) { P(x, ex, ey, '#1a1010'); P(x, ex + 1, ey - 1, '#1a1010'); P(x, ex + 2, ey, '#1a1010'); return; }
        R(x, ex, ey, 2, 1, '#ece4d8'); P(x, ex + 1, ey, '#1a1010'); if (mood === 0) { R(x, ex, ey + 1, 2, 1, '#ece4d8'); P(x, ex + 1, ey + 1, '#1a1010'); } if (mood === 1) P(x, ex, ey, sd);
      };
      eyes(cx - 4); eyes(cx + 2);
      const B = [[[-1, -3], [0, -2], [1, -1]], [[-1, -2], [0, -2], [1, -1]], [[-1, -2], [0, -2], [1, -2]], [[-1, -2], [0, -3], [1, -3]], [[-1, -3], [0, -4], [1, -3]]][mood];
      for (const [a, b] of B) { P(x, cx - 3 + a, ey + b, bc); P(x, cx + 3 - a, ey + b, bc); }
      if (mood === 0) { P(x, cx, ey - 3, dk); dith(x, cx - 5, ey + 2, 3, 1, mix(sk, '#d03020', .45)); dith(x, cx + 3, ey + 2, 3, 1, mix(sk, '#d03020', .45)); }
      P(x, cx, ey + 1, sd); P(x, cx, ey + 2, sd); P(x, cx + 1, ey + 2, dk);
      if (o.beard) { const bd = o.beard; ell(x, cx, cy + 5, 5, 3, bd); R(x, cx - 5, cy + 1, 1, 4, bd); R(x, cx + 5, cy + 1, 1, 4, sh(bd, .78)); if (o.spade) R(x, cx - 3, cy + 8, 7, 3, bd); R(x, cx + 2, cy + 4, 3, 4, sh(bd, .78)); }
      if (o.mous) { R(x, cx - 2, ey + 3, 5, 1, hair || '#3a2a1a'); if (o.mous === 2) { P(x, cx - 3, ey + 4, hair); P(x, cx + 3, ey + 4, hair); } }
      const my = ey + 4 + (o.mous ? 1 : 0), ml = '#3a1410', lp = mix(sk, '#8a2a24', .35);
      if (mood === 0) { R(x, cx - 2, my, 5, 2, ml); R(x, cx - 1, my, 3, 1, '#f0e8e0'); P(x, cx - 3, my + 1, dk); P(x, cx + 3, my + 1, dk); }
      else if (mood === 1) { R(x, cx - 1, my, 3, 1, ml); P(x, cx - 2, my + 1, ml); P(x, cx + 2, my + 1, ml); }
      else if (mood === 2) { R(x, cx - 1, my, 3, 1, ml); P(x, cx, my + 1, lp); }
      else if (mood === 3) { R(x, cx - 1, my + 1, 3, 1, ml); P(x, cx - 2, my, ml); P(x, cx + 2, my, ml); }
      else { R(x, cx - 2, my, 5, 1, ml); R(x, cx - 1, my + 1, 3, 1, '#f0e8e0'); P(x, cx - 3, my - 1, ml); P(x, cx + 3, my - 1, ml); P(x, cx - 4, my - 1, sd); P(x, cx + 4, my - 1, sd); }
      if (o.cig) { R(x, cx + 3, my, 3, 1, '#f0ece0'); P(x, cx + 6, my, '#e07030'); }
      if (o.glasses) { for (const ex of [cx - 5, cx + 1]) { box(x, ex, ey - 1, 4, 3, '#7a7a7a'); } P(x, cx, ey, '#7a7a7a'); P(x, cx - 4, ey, '#1a1010'); P(x, cx + 2, ey, '#1a1010'); }
      if (o.cross) { R(x, cx, 19, 1, 5, K.gold); R(x, cx - 1, 20, 3, 1, K.gold); }
      const hc = o.hc || '#1a1a1a', hd2 = sh(hc, .72);
      switch (o.hat) {
        case 'fur': R(x, cx - 7, cy - 10, 15, 6, hc); R(x, cx + 3, cy - 10, 5, 6, hd2); for (let i = -7; i <= 7; i += 2) { P(x, cx + i, cy - 11, hc); P(x, cx + i + 1, cy - 4, sh(hc, .6)); } dith(x, cx - 6, cy - 9, 5, 3, mix(hc, '#ffffff', .2)); break;
        case 'bicorne': for (let j = 0; j < 5; j++) { const w = RD(10 * Math.sqrt(1 - ((4.5 - j) / 4.5) ** 2)); R(x, cx - w, cy - 10 + j, w * 2 + 1, 1, '#141414'); } R(x, cx - 10, cy - 5, 21, 1, '#c8a030'); P(x, cx, cy - 8, '#e08a20'); if (o.ep >= 3) { for (let i = -8; i <= 8; i += 3) P(x, cx + i, cy - 6, '#f0f0f0'); } break;
        case 'cap': R(x, cx - 6, cy - 10, 13, 4, hc); R(x, cx + 2, cy - 10, 5, 4, hd2); R(x, cx - 6, cy - 6, 13, 1, sh(hc, .5)); R(x, cx - 6, cy - 5, 10, 1, '#0e0e0e'); break;
        case 'navcap': ell(x, cx, cy - 8, 7, 2, hc); R(x, cx - 6, cy - 7, 13, 2, '#101010'); P(x, cx, cy - 7, K.silver); R(x, cx - 6, cy - 5, 10, 1, '#0e0e0e'); break;
        case 'kepka': ell(x, cx, cy - 7, 7, 3, hc); R(x, cx - 7, cy - 6, 12, 1, sh(hc, .5)); R(x, cx - 7, cy - 5, 8, 1, mix(hc, '#ffffff', .2)); break;
        case 'slouch': R(x, cx - 5, cy - 11, 11, 5, hc); R(x, cx + 2, cy - 11, 4, 5, hd2); R(x, cx - 9, cy - 6, 19, 2, hc); R(x, cx + 3, cy - 6, 7, 2, hd2); P(x, cx, cy - 11, sh(hc, .6)); break;
        case 'kamilavka': R(x, cx - 6, cy - 13, 13, 8, hc); R(x, cx + 2, cy - 13, 5, 8, hd2); R(x, cx - 6, cy - 13, 13, 1, mix(hc, '#ffffff', .3)); break;
        case 'klobuk': R(x, cx - 7, cy - 13, 15, 8, hc); R(x, cx - 8, cy - 6, 3, 10, hc); R(x, cx + 6, cy - 6, 3, 10, hd2); R(x, cx + 2, cy - 13, 5, 8, hd2); R(x, cx, cy - 16, 1, 3, K.gold); P(x, cx - 1, cy - 15, K.gold); P(x, cx + 1, cy - 15, K.gold); break;
        case 'kerchief': R(x, cx - 6, cy - 7, 13, 4, o.hc); R(x, cx + 2, cy - 7, 5, 4, sh(o.hc, .72)); R(x, cx - 2, cy + 6, 5, 2, o.hc); for (let i = -5; i <= 5; i += 3) P(x, cx + i, cy - 5, '#f0d080'); break;
        case 'bentwood': {
          for (let j = 0; j < 5; j++) R(x, cx - 1 + 0, cy - 13 + j, 3 + j * 2, 1, j % 2 ? '#b89c68' : '#d8c090');
          ell(x, cx - 1, cy - 6, 9, 2, '#d8c090'); R(x, cx - 10, cy - 6, 18, 1, '#a82820'); R(x, cx - 8, cy - 7, 14, 1, '#2a2a2a');
          line(x, cx + 4, cy - 10, cx + 8, cy - 15, '#f0ead8'); line(x, cx + 4, cy - 10, cx + 6, cy - 16, '#f0ead8'); P(x, cx + 4, cy - 11, '#4a8ad8');
          break;
        }
      }
      box(x, 0, 0, 24, 24, '#000');
      return c;
    });
  }
  /* ---------- значок отношений 7×7: личико (форма читается без цвета) ---------- */
  const RELC = ['#d83a2a', '#e88a2a', '#c8c0a0', '#5ab84a', '#e8c040'];
  const RELF = [
    ['.......', '.#...#.', '..#.#..', '.......', '..###..', '.#...#.', '.......'],
    ['.......', '.......', '.##.##.', '.......', '....##.', '.###...', '.......'],
    ['.......', '.......', '.#...#.', '.......', '.......', '.#####.', '.......'],
    ['.......', '.......', '.#...#.', '.......', '.#...#.', '..###..', '.......'],
    ['.......', '.#...#.', '#.#.#.#', '.......', '.#####.', '.#...#.', '..###..']
  ];
  function relIcon(lvl) {
    lvl = clamp(lvl | 0, 0, 4);
    return memo('a2ri' + lvl, () => {
      const [c, x] = cv(7, 7), col = RELC[lvl], ink = '#1a1008';
      R(x, 1, 0, 5, 7, col); R(x, 0, 1, 7, 5, col); P(x, 1, 1, mix(col, '#ffffff', .4));
      RELF[lvl].forEach((row, j) => { for (let i = 0; i < 7; i++) if (row[i] === '#') P(x, i, j, ink); });
      return c;
    });
  }

  /* ================= ОБЩИЕ ПРИЁМЫ СЦЕН ================= */
  const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  /* упорядоченный дизеринг Байера: пиксель ставится, где fn(i, j) (0..1) выше порога */
  function bayer(x, X, Y, w, h, c, fn) { X = RD(X); Y = RD(Y); x.fillStyle = c; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const v = fn(i, j); if (v > 0 && v * 16 > B4[((X + i) & 3) + ((Y + j) & 3) * 4] + .5) x.fillRect(X + i, Y + j, 1, 1); } }
  /* затемнение углов (свет из середины) */
  function vign(x, W, H, c = '#0a0806', k = .55, cy = .45) { bayer(x, 0, 0, W, H, c, (i, j) => { const dx = Math.abs(i / W - .5) * 2, dy = Math.abs(j / H - cy) * 2; return (Math.max(dx * dx, dy * dy * .8) - .45) * k * 2.2; }); }
  /* заливка многоугольника построчно, без сглаживания */
  function poly(x, pts, c) {
    let y0 = Infinity, y1 = -Infinity; for (const p of pts) { if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
    x.fillStyle = c;
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) {
      const yc = y + .5, xs = [];
      for (let i = 0, n = pts.length; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) xs.push(a[0] + (yc - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) { const a = RD(xs[k]), b = RD(xs[k + 1]); if (b > a) x.fillRect(a, y, b - a, 1); }
    }
  }
  function clip(x, X, Y, w, h, fn) { x.save(); x.beginPath(); x.rect(RD(X), RD(Y), RD(w), RD(h)); x.clip(); fn(); x.restore(); }
  /* бревенчатая стена: венцы высотой lh, конопатка мхом */
  function logWall(x, X, Y, w, h, c = K.logM, lh = 5, seed = 1) {
    for (let y = Y, k = 0; y < Y + h; y += lh, k++) {
      const hh = Math.min(lh, Y + h - y);
      R(x, X, y, w, hh, c); R(x, X, y, w, 1, mix(c, '#ffffff', .16));
      if (hh > 3) R(x, X, y + hh - 2, w, 1, sh(c, .82));
      if (hh > 2) R(x, X, y + hh - 1, w, 1, sh(c, .58));
      for (let i = 0; i < w; i += 2) if (hash(i + X, y, seed) < .1) P(x, X + i, y + hh - 1, '#6a6a3a');
      for (let i = 0; i < w / 50; i++) { const kx = X + RD(hash(k, i, seed) * w); P(x, kx, y + (hh >> 1), sh(c, .66)); P(x, kx + 1, y + (hh >> 1), sh(c, .74)); }
    }
  }
  /* вертикальные доски */
  function boards(x, X, Y, w, h, c, bw = 6, seed = 2) {
    R(x, X, Y, w, h, c);
    for (let i = 0; i < w; i += bw) { const v = (hash(i, seed) - .5) * .16; R(x, X + i + 1, Y, bw - 1, h, sh(c, 1 + v)); R(x, X + i, Y, 1, h, sh(c, .64)); R(x, X + i + 1, Y, 1, h, mix(c, '#ffffff', .08)); }
    for (let n = 0; n < w * h / 40; n++) { const gx = X + RD(hash(n, seed, 3) * w), gy = Y + RD(hash(n, seed, 4) * h); R(x, gx, gy, 1, 2 + RD(hash(n, seed, 5) * 5), sh(c, .84)); }
  }
  /* пол в перспективе: доски сходятся к середине */
  function floorP(x, W, y0, H, c, n = 14, cx = W / 2) {
    for (let y = y0; y < H; y++) { const t = (y - y0) / Math.max(1, H - y0); R(x, 0, y, W, 1, sh(c, .74 + t * .34)); }
    for (let k = -n; k <= n; k++) line(x, cx + k * W / n * .5, y0, cx + k * W / n * 1.05, H, sh(c, .62));
    for (let y = y0 + 3, s = 3; y < H; s += 1, y += s) for (let i = 0; i < W; i += 9) if (hash(i, y) < .35) R(x, i, y, 4 + RD(hash(i, y, 2) * 6), 1, sh(c, .7));
    R(x, 0, y0, W, 1, sh(c, .5));
  }
  /* пламя очага; f - кадр */
  function fire(x, cx, by, w, h, f) {
    const fr = (f >> 1) & 7;
    for (let i = -w; i <= w; i++) {
      const t = 1 - Math.abs(i) / (w + 1), fh = RD(h * t * (.5 + .5 * hash(i + 31, fr, 3)));
      for (let j = 0; j < fh; j++) { const u = j / Math.max(1, fh); P(x, cx + i, by - j, u > .78 ? '#b83018' : u > .45 ? '#f08a20' : (Math.abs(i) < w * .45 ? '#fff4b0' : '#f8c840')); }
    }
    if (hash(fr, 77) < .5) P(x, cx + RD((hash(fr, 78) - .5) * w * 2), by - h - 1 - (fr & 1), '#f8c840');
  }
  /* дым вверх */
  function smokeUp(x, cx, by, h, f, c = '#9a9aa0', n = 6, drift = .25) {
    for (let k = 0; k < n; k++) {
      const t = ((f * .7 + k * h / n) % h) / h, y = by - RD(t * h), X = cx + RD(Math.sin(t * 6 + k) * 2 + t * h * drift), r = 1 + RD(t * 3);
      if (t < .55) ell(x, X, y, r, Math.max(1, r - 1), c); else dith(x, X - r, y - r + 1, r * 2 + 1, Math.max(1, r * 2 - 1), c, k & 1);
    }
  }
  /* огонёк свечи или лампы */
  function flame(x, X, Y, f, big = 0) {
    const k = (f >> 1) & 3, lean = k === 1 ? -1 : k === 3 ? 1 : 0;
    glow(x, X, Y - 1, 4 + big * 2, 3 + big * 2, 'rgba(255,220,140,.35)', k & 1);
    P(x, X, Y, '#f8c040'); P(x, X + lean, Y - 1, '#fff4c0'); if (k !== 2 || big) P(x, X + lean, Y - 2, '#f8e080'); if (big) { P(x, X - 1, Y, '#f08020'); P(x, X + 1, Y, '#f08020'); P(x, X, Y - 3 + (k & 1), '#f8c040'); }
  }
  /* книги на полке */
  function books(x, X, Y, w, h, seed = 1, cols = ['#6a2a1a', '#2a3a5a', '#3a4a2a', '#7a5a2a', '#4a2a3a', '#2a2a2a', '#8a6a3a']) {
    for (let i = 0; i < w;) { const bw = 2 + RD(hash(i, seed) * 2), bh = h - RD(hash(i, seed, 1) * 3), c = cols[RD(hash(i, seed, 2) * (cols.length - 1))]; if (i + bw > w) break; R(x, X + i, Y + h - bh, bw, bh, c); P(x, X + i, Y + h - bh + 1, K.gold); R(x, X + i + bw - 1, Y + h - bh, 1, bh, sh(c, .7)); i += bw; }
  }
  /* позолоченная рама */
  function gilt(x, X, Y, w, h, c = K.gold) { box(x, X, Y, w, h, sh(c, .62)); box(x, X + 1, Y + 1, w - 2, h - 2, c); R(x, X + 1, Y + 1, w - 2, 1, mix(c, '#ffffff', .4)); box(x, X + 2, Y + 2, w - 4, h - 4, sh(c, .7)); }
  /* настенные часы: корпус (основа) и маятник (кадр) */
  function clockCase(x, cx, Y, c = '#5a3418') { R(x, cx - 5, Y, 11, 26, c); R(x, cx + 4, Y, 2, 26, sh(c, .7)); R(x, cx - 4, Y - 2, 9, 2, sh(c, 1.2)); ell(x, cx, Y + 6, 4, 4, '#f0e8d0'); ring(x, cx, Y + 6, 4, 4, '#3a2a1a'); P(x, cx, Y + 3, '#1a1a1a'); line(x, cx, Y + 6, cx, Y + 3, '#1a1a1a'); line(x, cx, Y + 6, cx + 2, Y + 7, '#1a1a1a'); R(x, cx - 3, Y + 12, 7, 12, '#2a1c10'); }
  function clockPend(x, cx, Y, f) { const a = Math.sin(f * Math.PI / 8) * .38; R(x, cx - 3, Y + 12, 7, 12, '#2a1c10'); line(x, cx, Y + 12, cx + RD(Math.sin(a) * 9), Y + 21, K.brassD); ell(x, cx + RD(Math.sin(a) * 9), Y + 21, 1, 1, K.brass); P(x, cx + RD(Math.sin(a) * 9) - 1, Y + 20, K.brassL); }
  /* контур Аляски (доли ширины/высоты; панхандл справа) */
  const AK = [[.33, .04], [.5, .1], [.725, .13], [.725, .63], [.79, .7], [.86, .77], [.92, .87], [1, .95], [1, .9], [.95, .81], [.9, .74], [.82, .67], [.76, .62], [.725, .6],
    [.62, .64], [.53, .7], [.5, .66], [.46, .72], [.375, .8], [.25, .92], [.16, .96], [.225, .86], [.31, .76], [.2, .74], [.14, .64], [.125, .53], [.225, .43], [.18, .38],
    [.05, .36], [.1, .31], [.175, .28], [.09, .19]];
  function mapAk(x, X, Y, w, h, land = '#c8b888', ink = '#5a3e22', dots = true) {
    const pts = AK.map(([u, v]) => [X + u * w, Y + v * h]);
    poly(x, pts, land);
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; line(x, a[0], a[1], b[0], b[1], ink); }
    ell(x, X + .41 * w, Y + .8 * h, Math.max(1, RD(w * .025)), Math.max(0, RD(h * .02)), land); P(x, X + .41 * w, Y + .8 * h, ink);
    if (dots) for (let k = 0; k < 5; k++) P(x, X + (.12 - k * .03) * w, Y + (.97 + k * .008) * h, ink);
  }

  /* ================= ФОНЫ АУДИЕНЦИЙ ================= */
  const ABG = {};
  /* каюта шхуны: кормовые окна, качка, фонарь */
  ABG.cabin = {
    base(x, W, H) {
      const fy = RD(H * .8), cx = W >> 1;
      boards(x, 0, 0, W, fy, '#5a3a20', 7, 11);
      R(x, 0, 0, W, 8, '#2e1e10'); for (let i = 4; i < W; i += 38) { R(x, i, 0, 9, 13, '#4a301a'); R(x, i, 0, 9, 1, '#6a4a2a'); R(x, i, 12, 9, 1, '#20140a'); R(x, i + 8, 0, 1, 13, '#2a1a0c'); }
      R(x, 0, 8, W, 2, '#20140a');
      const wy = 22, wh = 36, ww = 30, gap = 6, x0 = cx - RD((ww * 3 + gap * 2) / 2);
      R(x, x0 - 5, wy - 5, ww * 3 + gap * 2 + 10, wh + 10, '#3a2412'); R(x, x0 - 5, wy - 5, ww * 3 + gap * 2 + 10, 1, '#6a4a2a');
      for (let k = 0; k < 3; k++) { const X = x0 + k * (ww + gap); R(x, X - 2, wy - 2, ww + 4, wh + 4, '#d8c8a0'); R(x, X - 2, wy + wh + 1, ww + 4, 1, '#a89870'); }
      R(x, x0 - 7, wy + wh + 5, ww * 3 + gap * 2 + 14, 4, '#7a5432'); R(x, x0 - 7, wy + wh + 5, ww * 3 + gap * 2 + 14, 1, '#a07a4a');
      // слева: койка с одеялом, барометр
      R(x, 0, 62, 62, 4, '#7a5432'); R(x, 0, 66, 62, 24, '#3a2414'); R(x, 0, 56, 58, 7, '#6a7a8a'); dith(x, 0, 56, 58, 7, '#4a5a6a'); R(x, 0, 56, 58, 1, '#8a9aaa'); R(x, 44, 53, 14, 5, '#e8e0d0'); R(x, 44, 57, 14, 1, '#b8b0a0');
      R(x, 62, 52, 3, 40, '#4a301a');
      ell(x, 30, 32, 6, 6, '#6a4a2a'); ell(x, 30, 32, 4, 4, '#f0e8d0'); ring(x, 30, 32, 4, 4, K.brass); line(x, 30, 32, 32, 29, '#1a1a1a'); R(x, 29, 38, 3, 8, '#6a4a2a');
      // справа: стол со штурманской картой, секстан, бутыль; рундук
      R(x, 238, 70, 82, 4, '#8a5a32'); R(x, 238, 70, 82, 1, '#b08050'); R(x, 242, 74, 3, 18, '#4a2a14'); R(x, 312, 74, 3, 18, '#4a2a14');
      R(x, 246, 66, 40, 5, '#e8dcb8'); mapAk(x, 248, 66, 34, 5, '#c8b888', '#7a5a3a', false); R(x, 290, 62, 3, 8, '#2a4a2a'); P(x, 291, 61, '#a08a5a');
      line(x, 298, 69, 304, 64, K.brass); line(x, 304, 64, 310, 69, K.brass); line(x, 300, 67, 308, 67, K.brassD);
      R(x, 250, 96, 46, 14, '#6a4420'); R(x, 250, 96, 46, 2, '#8a6030'); R(x, 250, 101, 46, 1, '#3a2010'); R(x, 270, 99, 5, 4, K.brass);
      for (let i = 0; i < 4; i++) ell(x, 222, 104 - i * 2, 8 - i, 2, i & 1 ? '#a08a5a' : '#c8b07a');
      // подзорная труба на стене
      R(x, 252, 30, 40, 3, K.brassD); R(x, 252, 30, 40, 1, K.brassL); R(x, 286, 29, 6, 5, K.brass); R(x, 262, 33, 1, 3, '#3a2a1a'); R(x, 282, 33, 1, 3, '#3a2a1a');
      floorP(x, W, fy, H, '#6a4a2a', 12);
      vign(x, W, H, '#140c06', .42);
    },
    anim(x, W, H, f) {
      const cx = W >> 1, wy = 22, wh = 36, ww = 30, gap = 6, x0 = cx - RD((ww * 3 + gap * 2) / 2), roll = Math.sin(f / 14) * 2.5;
      for (let k = 0; k < 3; k++) {
        const X = x0 + k * (ww + gap);
        clip(x, X, wy, ww, wh, () => {
          bands(x, X, wy, ww, wh, SKY);
          cloud(x, X + 10 + ((f >> 3) + k * 13) % 40 - 10, wy + 6, 5);
          const hz = wy + 15 + RD(roll + (k - 1) * roll * .3);
          sea(x, X, hz, ww, wh, f, [K.sea3, K.sea2, K.sea1, K.sea0], 7 + k, 1);
          if (k === 2) volcano(x, X + 18, hz, 22, 8, '#6a7a8a');
        });
        R(x, X + (ww >> 1), wy, 1, wh, '#d8c8a0'); R(x, X, wy + (wh >> 1), ww, 1, '#d8c8a0');
      }
      // качающийся фонарь
      const a = Math.sin(f / 14) * .25, lx = 88 + RD(Math.sin(a) * 18), ly = 10 + RD(Math.cos(a) * 18);
      R(x, 78, 30, 20, 8, '#5a3a20'); line(x, 88, 10, lx, ly, '#2a2a2a');
      R(x, lx - 3, ly, 7, 9, '#2a2a2a'); R(x, lx - 2, ly + 1, 5, 7, '#f8d878'); P(x, lx, ly + 4, '#ffffff'); R(x, lx - 3, ly + 9, 7, 1, '#1a1a1a');
      glow(x, lx, ly + 4, 12, 9, '#f8d880', f & 1);
    }
  };
  /* казарма: нары, пирамида ружей, печь */
  ABG.barracks = {
    base(x, W, H) {
      const fy = RD(H * .78);
      logWall(x, 0, 0, W, fy, '#8a6440', 6, 3);
      R(x, 0, 0, W, 4, '#3a2614'); R(x, 0, 4, W, 1, '#24160a');
      // нары в два яруса
      for (const yy of [50, 80]) { R(x, 0, yy, 92, 4, '#9a7448'); R(x, 0, yy, 92, 1, '#c8a070'); R(x, 0, yy + 4, 92, 2, '#4a3018'); R(x, 0, yy - 7, 88, 7, '#6a6e64'); dith(x, 0, yy - 7, 88, 7, '#585c54', yy & 1); R(x, 70, yy - 9, 16, 4, '#e8e0cc'); R(x, 4, yy - 8, 22, 3, '#a8885a'); dith(x, 4, yy - 8, 22, 3, '#c8a870'); }
      for (const px of [2, 46, 90]) { R(x, px, 36, 3, fy - 36, '#6a4a2a'); R(x, px, 36, 1, fy - 36, '#8a6a40'); }
      R(x, 8, 86, 6, 6, '#2a1a10'); R(x, 16, 87, 6, 5, '#2a1a10');
      // окно
      R(x, 112, 22, 38, 32, '#5a3a20'); R(x, 112, 22, 38, 2, '#a07a4a'); R(x, 110, 54, 42, 3, '#a07a4a');
      // пирамида ружей
      R(x, 170, 70, 40, 4, '#5a3a20'); R(x, 170, 34, 40, 3, '#5a3a20');
      for (let i = 0; i < 5; i++) { const gx = 174 + i * 8; R(x, gx, 30, 1, 40, '#3a3a40'); R(x, gx - 1, 50, 3, 20, '#6a4220'); R(x, gx - 1, 66, 3, 4, '#4a2a10'); P(x, gx, 29, '#c8ccd0'); P(x, gx, 27, '#c8ccd0'); P(x, gx, 28, '#9aa0a8'); P(x, gx + 1, 50, K.brass); }
      // шинели на колышках
      for (let i = 0; i < 3; i++) { const cx = 222 + i * 14; P(x, cx, 30, '#2a1a10'); R(x, cx - 4, 31, 9, 26, i === 1 ? '#3a4a3a' : '#5a5e60'); R(x, cx + 2, 31, 3, 26, '#3a3e40'); R(x, cx - 1, 31, 3, 4, '#2a2a2a'); P(x, cx, 38, K.brass); P(x, cx, 44, K.brass); }
      R(x, 218, 24, 10, 4, '#1a2440'); R(x, 217, 27, 12, 1, '#0e0e14'); P(x, 222, 25, K.gold);
      // русская печь
      R(x, 262, 28, 58, 66, '#d8d0c0'); R(x, 262, 28, 58, 2, '#f0ece0'); R(x, 262, 28, 2, 66, '#e8e0d4'); dith(x, 290, 30, 30, 62, '#c0b8a8');
      for (let j = 34; j < 92; j += 7) for (let i = 264 + ((j >> 2) & 4); i < 318; i += 11) R(x, i, j, 5, 1, '#c8c0b0');
      R(x, 272, 66, 32, 24, '#1a100a'); R(x, 270, 64, 36, 3, '#b8b0a0'); R(x, 268, 90, 40, 4, '#a8a090');
      R(x, 284, 8, 12, 20, '#c8c0b0'); R(x, 284, 8, 2, 20, '#e0d8cc'); R(x, 282, 6, 16, 3, '#a8a090');
      R(x, 276, 58, 12, 6, '#2a2a2a'); R(x, 275, 57, 14, 1, '#4a4a4a');
      // красный угол
      R(x, 98, 6, 12, 14, K.goldD); R(x, 99, 7, 10, 12, '#5a3a1a'); ell(x, 104, 11, 2, 2, '#d8b080'); R(x, 101, 14, 6, 4, '#8a2a1a'); P(x, 104, 9, K.goldL);
      floorP(x, W, fy, H, '#7a5634', 12);
      vign(x, W, H, '#140c06', .32);
    },
    anim(x, W, H, f) {
      clip(x, 114, 24, 34, 30, () => {
        bands(x, 114, 24, 34, 30, SKYN.concat(['#2a3a58']));
        for (let i = 0; i < 4; i++) spruce(x, 116 + i * 9, 54, 12 + (i & 1) * 5, '#1a2a2a', '#0e1a1a', 1);
        R(x, 114, 50, 34, 4, K.snowS);
        for (let i = 0; i < 12; i++) P(x, 114 + ((hash(i, 3) * 34 + Math.sin((f + i * 5) / 8) * 2 + 34) % 34), 24 + (hash(i, 4) * 30 + f * .5) % 30, '#f0f4f8');
      });
      R(x, 130, 24, 2, 30, '#5a3a20'); R(x, 114, 38, 34, 2, '#5a3a20');
      R(x, 272, 66, 32, 24, '#1a100a'); fire(x, 288, 88, 10, 14, f); glow(x, 288, 80, 22, 14, 'rgba(255,170,60,.35)', f & 1);
      flame(x, 104, 21, f);
    }
  };
  /* кабинет правителя на Кекуре: окно на гавань, карта, изразцовая печь */
  ABG.office = {
    base(x, W, H) {
      const fy = RD(H * .78);
      R(x, 0, 0, W, fy, '#7e8c78'); for (let i = 0; i < W; i += 8) { R(x, i, 0, 3, fy, '#86947f'); for (let j = 6 + (i & 8); j < fy; j += 16) { P(x, i + 1, j, '#9aa890'); P(x, i, j + 1, '#6e7c68'); P(x, i + 2, j + 1, '#6e7c68'); } }
      R(x, 0, 0, W, 6, '#d8ccb0'); R(x, 0, 6, W, 1, '#8a7e64'); for (let i = 0; i < W; i += 4) P(x, i, 4, '#a89c80');
      R(x, 0, fy - 14, W, 14, '#5a3a22'); R(x, 0, fy - 14, W, 1, '#8a6040'); for (let i = 6; i < W; i += 26) box(x, i, fy - 11, 20, 8, '#4a2e1a');
      // окно на гавань с занавесями
      R(x, 64, 12, 78, 64, '#f0ece0'); R(x, 62, 76, 82, 4, '#d8d0c0'); R(x, 62, 76, 82, 1, '#ffffff');
      for (const [cx, d] of [[60, 1], [146, -1]]) { R(x, cx - 6, 8, 12, 74, '#7a2a20'); for (let i = 0; i < 12; i += 3) R(x, cx - 6 + i, 8, 1, 74, '#5a1a14'); R(x, cx - 6 + (d > 0 ? 0 : 9), 8, 3, 74, '#9a3a2a'); R(x, cx - 7, 44, 14, 3, K.gold); }
      R(x, 52, 6, 104, 3, K.brassD); R(x, 52, 6, 104, 1, K.brassL);
      // карта Аляски
      R(x, 224, 14, 70, 46, '#e8dcb8'); box(x, 224, 14, 70, 46, '#7a5a3a'); dith(x, 225, 15, 68, 44, '#dccca0');
      mapAk(x, 230, 18, 60, 38, '#c8bc8a', '#5a3e22');
      for (let i = 0; i < 9; i++) P(x, 226 + i * 8, 58, '#a89060');
      for (const [px, py] of [[264, 46], [244, 50], [286, 50]]) { P(x, px, py, '#c82020'); P(x, px, py - 1, '#f04040'); }
      // часы
      clockCase(x, 190, 18);
      // изразцовая печь
      R(x, 296, 6, 24, 86, '#ece6d8'); R(x, 296, 6, 1, 86, '#c8c0b0');
      for (let j = 10; j < 90; j += 8) for (let i = 298; i < 320; i += 8) { box(x, i, j, 8, 8, '#c8d0d8'); P(x, i + 4, j + 4, '#3a5a9a'); P(x, i + 3, j + 4, '#6a8ac0'); P(x, i + 5, j + 4, '#6a8ac0'); P(x, i + 4, j + 3, '#6a8ac0'); P(x, i + 4, j + 5, '#6a8ac0'); }
      R(x, 294, 4, 26, 3, '#d8d0c0'); R(x, 294, 46, 26, 2, '#d8d0c0');
      // письменный стол с сукном
      R(x, 4, 84, 92, 5, '#5a3418'); R(x, 6, 82, 88, 3, '#2c5a3a'); R(x, 6, 82, 88, 1, '#3a7a4a'); R(x, 8, 89, 84, 20, '#4a2a14'); R(x, 10, 92, 36, 8, '#3a2010'); R(x, 52, 92, 36, 8, '#3a2010'); P(x, 28, 96, K.brass); P(x, 70, 96, K.brass);
      R(x, 14, 79, 18, 4, '#f0ece0'); R(x, 16, 78, 16, 1, '#e0d8c8'); R(x, 44, 78, 6, 5, '#1a1a1a'); P(x, 46, 77, '#3a3a3a'); line(x, 48, 77, 54, 70, '#f0f0e8'); P(x, 54, 70, '#d0d0c8');
      R(x, 74, 76, 4, 7, '#f0e8d0'); R(x, 72, 82, 8, 1, K.brass);
      // ковёр
      floorP(x, W, fy, H, '#5a3a22', 14);
      poly(x, [[110, fy + 4], [210, fy + 4], [238, H], [82, H]], '#7a2420'); poly(x, [[116, fy + 7], [204, fy + 7], [228, H], [92, H]], '#9a3428'); dith(x, 100, fy + 10, 120, H - fy - 10, '#7a2420');
    },
    anim(x, W, H, f) {
      clip(x, 66, 14, 74, 60, () => {
        bands(x, 66, 14, 74, 60, SKY);
        cloud(x, 66 + (40 + (f >> 2)) % 90 - 8, 20, 7);
        ridge(x, 66, 74, 40, 12, 4, '#5a6a7a', K.snowS, .5);
        volcano(x, 84, 40, 34, 13, '#7a8898');
        sea(x, 66, 40, 74, 34, f, [K.sea3, K.sea2, K.sea2, K.sea1], 3, .6);
        ell(x, 122, 44, 10, 2, K.sp1); for (let i = 0; i < 6; i++) spruce(x, 114 + i * 3, 44, 4 + (i & 1), K.sp2, K.sp0);
        shipSail(x, 92, 58, .5, 'rac', 'brig', f);
        gull(x, 66 + (f * 1.3) % 80, 26 + RD(Math.sin(f / 6) * 2), f); gull(x, 66 + (f * .9 + 40) % 80, 32, f + 3);
      });
      R(x, 102, 14, 2, 60, '#f0ece0'); R(x, 66, 43, 74, 2, '#f0ece0'); R(x, 84, 14, 1, 60, '#e0dccc'); R(x, 121, 14, 1, 60, '#e0dccc');
      clockPend(x, 190, 18, f);
      flame(x, 76, 75, f);
    }
  };
  /* дом клана тлингитов: очаг посредине, настилы ступенями, резные столбы, расписная перегородка (обобщённый узор) */
  function tlPost(x, X, Y, h) {
    R(x, X, Y, 12, h, '#8a5a38'); R(x, X + 9, Y, 3, h, '#6a4028'); R(x, X, Y, 1, h, '#a87a50');
    for (let k = 0, y = Y + 2; y < Y + h - 14; k++, y += 18) {
      ell(x, X + 6, y + 6, 5, 6, k & 1 ? '#7a4a30' : '#946440'); R(x, X + 1, y + 5, 10, 1, '#5a3420');
      for (const s of [-1, 1]) { ell(x, X + 6 + s * 3, y + 4, 1, 1, '#16120e'); P(x, X + 6 + s * 3, y + 4, '#e8e0d0'); }
      R(x, X + 4, y + 8, 5, 2, k & 1 ? '#16120e' : '#a82820'); R(x, X + 5, y + 7, 3, 1, '#6a3a20');
      R(x, X + 1, y + 13, 10, 2, '#a82820'); R(x, X + 2, y + 15, 8, 1, '#16120e');
    }
  }
  function tlScreen(x, X, Y, w, h) {
    R(x, X, Y, w, h, '#c8a878'); dith(x, X, Y, w, h, '#b8986a'); box(x, X, Y, w, h, '#6a4028');
    const cx = X + (w >> 1), ey = Y + RD(h * .32);
    for (const s of [-1, 1]) {
      const ox = cx + s * RD(w * .2);
      ell(x, ox, ey, RD(w * .12), RD(h * .13), '#16120e'); ell(x, ox, ey, RD(w * .07), RD(h * .07), '#c8a878'); ell(x, ox, ey, RD(w * .035), RD(h * .04), '#16120e');
      ell(x, cx + s * RD(w * .39), ey + RD(h * .3), RD(w * .07), RD(h * .14), '#a82820'); ell(x, cx + s * RD(w * .39), ey + RD(h * .3), RD(w * .035), RD(h * .07), '#c8a878');
      R(x, cx + s * RD(w * .3) - 2, Y + RD(h * .62), 5, RD(h * .3), '#16120e');
    }
    ell(x, cx, Y + RD(h * .62), RD(w * .14), RD(h * .1), '#a82820'); ell(x, cx, Y + RD(h * .6), RD(w * .08), RD(h * .05), '#c8a878');
    R(x, cx - 1, Y + 2, 3, RD(h * .18), '#a82820');
    ell(x, cx, Y + RD(h * .88), RD(w * .1), 3, '#16120e'); R(x, cx - 2, Y + h - 6, 5, 6, '#1a0e08');
  }
  ABG.clanhouse = {
    base(x, W, H) {
      const cx = W >> 1;
      boards(x, 0, 0, W, H, '#4a3020', 8, 21);
      R(x, 0, 0, W, 10, '#24160c'); for (let i = 0; i < W; i += 44) R(x, i, 0, 6, 10, '#3a2414');
      R(x, cx - 22, 0, 44, 7, '#8a96a2'); R(x, cx - 22, 7, 44, 2, '#1a1008');
      bayer(x, cx - 50, 9, 100, 70, '#a89878', (i, j) => { const u = Math.abs(i - 50) / (22 + j * .4); return u < 1 ? (.38 - j / 200) * (1 - u * u) : 0; });
      tlScreen(x, cx - 38, 14, 76, 50);
      // настилы ступенями
      for (const [yy, hh, c] of [[64, 6, '#7a5236'], [80, 6, '#6a4630']]) { R(x, 0, yy, W, hh, c); R(x, 0, yy, W, 1, mix(c, '#ffffff', .2)); for (let i = 0; i < W; i += 23) R(x, i, yy + 1, 1, hh - 1, sh(c, .7)); R(x, 0, yy + hh, W, 1, '#1a0e08'); }
      R(x, 0, 70, W, 10, '#3a2618'); R(x, 0, 86, W, H - 86, '#2a1a10'); dith(x, 0, 86, W, H - 86, '#3a2416');
      tlPost(x, cx - 66, 10, 70); tlPost(x, cx + 54, 10, 70);
      // ящики гнутого дерева, корзины, одеяла
      for (const [bx, by, bw, bh] of [[14, 52, 18, 12], [36, 55, 14, 9], [262, 52, 18, 12], [284, 56, 12, 8]]) {
        R(x, bx, by, bw, bh, '#8a6036'); R(x, bx, by, bw, 1, '#b08a58'); R(x, bx + bw - 2, by, 2, bh, '#5a3a20'); R(x, bx + 2, by + 3, bw - 5, 1, '#16120e'); R(x, bx + 3, by + 5, bw - 7, 1, '#a82820'); R(x, bx, by - 2, bw, 2, '#6a4628');
      }
      for (const [bx, by] of [[62, 72], [236, 72], [100, 56]]) { R(x, bx, by, 10, 8, '#b89a60'); for (let j = 1; j < 8; j += 2) R(x, bx, by + j, 10, 1, '#9a7a48'); R(x, bx, by + 3, 10, 2, '#5a3a20'); P(x, bx + 3, by + 3, '#c8b070'); P(x, bx + 7, by + 3, '#c8b070'); }
      for (const [bx, by, c] of [[0, 76, '#1c2440'], [282, 76, '#1c2440'], [204, 58, '#8a1c18']]) { R(x, bx, by, 38, 4, c); R(x, bx, by, 38, 1, '#a82820'); for (let i = 2; i < 38; i += 4) P(x, bx + i, by + 2, '#f0ece0'); }
      // очаг: камни
      for (let i = -20; i <= 20; i += 4) ell(x, cx + i, 108 + RD(Math.abs(i) * .15), 2, 1, i & 4 ? '#5a5650' : '#6e6a62');
      R(x, cx - 18, 100, 36, 6, '#1a0e08');
      for (const [a, b] of [[-14, 102], [14, 102], [-6, 104], [8, 104]]) line(x, cx + a, b, cx - a * .2, b - 4, '#3a2418');
      vign(x, W, H, '#080604', .8, .7);
    },
    anim(x, W, H, f) {
      const cx = W >> 1;
      smokeUp(x, cx + 2, 92, 82, f, '#6a6460', 8, .02);
      fire(x, cx, 103, 9, 12, f);
      glow(x, cx, 96, 40, 18, (f >> 2) & 1 ? 'rgba(255,150,50,.25)' : 'rgba(255,170,70,.2)', f & 1);
      for (const px of [cx - 66, cx + 54]) if ((f >> 1) % 5) { P(x, px + 2 + ((f >> 2) & 3), 76, '#e8a050'); P(x, px + 9 - ((f >> 3) & 1), 60, '#c88040'); }
    }
  };
  /* алеутская барабора: свет из дымового отверстия, травяные циновки, жирник */
  function mat(x, X, Y, w, h, c = '#b8a868') { R(x, X, Y, w, h, c); for (let j = 0; j < h; j++) for (let i = (j & 1); i < w; i += 3) P(x, X + i, Y + j, sh(c, .82)); for (let j = 3; j < h; j += 7) { R(x, X, Y + j, w, 1, '#6a3a2a'); if (j + 1 < h) for (let i = 1; i < w; i += 4) P(x, X + i, Y + j + 1, '#2a4a5a'); } }
  ABG.barabara = {
    base(x, W, H) {
      const hx = 196;
      R(x, 0, 0, W, H, '#4a3a28'); dith(x, 0, 0, W, H, '#56442e');
      for (let i = 0; i < 600; i++) P(x, hash(i, 81) * W, hash(i, 82) * H, hash(i, 83) < .5 ? '#3a2c1e' : '#6a5638');
      // кровля: плавник, дёрн
      R(x, 0, 0, W, 14, '#3a3a22'); dith(x, 0, 0, W, 14, '#4a5a2a'); for (let i = 0; i < W; i += 4) P(x, i + (i & 2), 13, '#6a7a3a');
      for (let i = -4; i < W; i += 30) { line(x, i, 14, i + 20, 0, '#7a6a50'); line(x, i + 1, 14, i + 21, 0, '#5a4a36'); }
      R(x, 0, 14, W, 3, '#8a7a5a'); R(x, 0, 17, W, 1, '#3a2c1c');
      R(x, hx - 12, 0, 24, 12, '#c8d4dc'); R(x, hx - 12, 0, 24, 3, '#e0e8ec'); box(x, hx - 13, 0, 26, 13, '#5a4a36');
      bayer(x, 60, 12, 160, H - 12, '#d8c8a0', (i, j) => { const c0 = hx - 60 - j * .55; const u = Math.abs(i - c0) / (12 + j * .18); return u < 1 ? (.42 - j / 260) * (1 - u) : 0; });
      // столбы-плавник
      for (const px of [40, 128, 268]) { R(x, px, 17, 5, 80, '#8a7a5e'); R(x, px + 3, 17, 2, 80, '#6a5a44'); for (let j = 22; j < 96; j += 9) P(x, px + 1, j, '#a8987a'); }
      // циновки и спальные места с занавесками из травы
      mat(x, 0, 24, 38, 46); mat(x, 46, 28, 80, 30, '#c0b070'); mat(x, 274, 24, 46, 46);
      for (const bx of [0, 274]) { R(x, bx, 70, bx ? 46 : 38, 4, '#6a5638'); }
      // висящая камлейка из кишок и охотничья шляпа
      for (let j = 0; j < 30; j++) { const ww = 9 + RD(j * .3); R(x, 92 - ww, 32 + j, ww * 2, 1, j % 3 ? '#d8b878' : '#b89858'); }
      dith(x, 82, 32, 20, 30, '#ecd8a0'); R(x, 80, 34, 4, 22, '#c8a868'); R(x, 100, 34, 4, 22, '#c8a868'); P(x, 92, 31, '#3a2a1a'); for (let i = 84; i < 101; i += 3) P(x, i, 61, '#a82820');
      P(x, 164, 30, '#3a2a1a'); poly(x, [[150, 40], [166, 31], [178, 33], [174, 38]], '#e0d0a8'); line(x, 150, 40, 166, 31, '#8a6a3a'); line(x, 150, 40, 174, 38, '#8a6a3a'); line(x, 156, 37, 172, 33, '#3a6a7a'); line(x, 158, 38, 173, 35, '#a82820'); P(x, 170, 34, '#16120e'); for (let k = 0; k < 3; k++) line(x, 174, 34, 172 + k * 3, 24 + k, '#e8e4d8'); R(x, 152, 39, 3, 1, '#e8dcb0');
      // байдарка на стропилах, дротики
      for (let i = 0; i < 90; i++) { const t = i / 89, y = 22 - RD(Math.sin(t * Math.PI) * 2); P(x, 218 + i, y, '#c8b07a'); P(x, 218 + i, y + 1, '#8a6a40'); } P(x, 309, 20, '#8a6a40'); P(x, 310, 19, '#c8b07a');
      for (let k = 0; k < 3; k++) line(x, 280 + k * 6, 30, 296 + k * 6, 66, '#8a6a40');
      // жирник и лестница-бревно
      R(x, 250, 96, 16, 5, '#6a6a62'); R(x, 251, 95, 14, 1, '#8a8a80'); R(x, 252, 96, 12, 1, '#d8c070');
      R(x, hx + 14, 12, 5, 96, '#7a6648'); for (let j = 18; j < 106; j += 8) R(x, hx + 13, j, 7, 2, '#4a3a26');
      // пол: циновки
      R(x, 0, 98, W, H - 98, '#5a4630'); mat(x, 16, 104, 120, 14, '#a89858'); mat(x, 190, 106, 110, 12, '#b0a060');
      vign(x, W, H, '#0e0a06', .45, .5);
    },
    anim(x, W, H, f) {
      for (let i = 0; i < 10; i++) { const t = ((f * .4 + i * 13) % 90) / 90, mx = 176 - t * 60 + Math.sin(i * 3 + f / 9) * 6 + (hash(i, 5) - .5) * 20, my = 16 + t * 80; P(x, mx, my, i & 1 ? '#fff4d0' : '#e8d8b0'); }
      flame(x, 258, 94, f, 1); flame(x, 254, 94, f + 3);
      glow(x, 258, 92, 20, 10, 'rgba(255,200,110,.22)', f & 1);
    }
  };
  /* кабинет Главного правления в Петербурге: Нева в окне */
  ABG.board = {
    base(x, W, H) {
      R(x, 0, 0, W, H, '#d8c890'); dith4(x, 0, 0, W, H, '#c8b880');
      R(x, 0, 0, W, 8, '#f0ece0'); R(x, 0, 8, W, 2, '#c8c0a8'); for (let i = 0; i < W; i += 5) R(x, i, 6, 2, 2, '#d8d0b8');
      for (const px of [20, 106, 166, 296]) { R(x, px, 10, 10, 80, '#f0ece0'); R(x, px + 7, 10, 3, 80, '#d0c8b0'); R(x, px - 1, 10, 12, 3, '#ffffff'); for (let i = px + 2; i < px + 8; i += 2) R(x, i, 14, 1, 72, '#e0d8c8'); }
      // высокое окно с полукружием
      R(x, 32, 10, 70, 82, '#f4f0e8'); ell(x, 67, 22, 33, 12, '#f4f0e8');
      // портрет государя
      gilt(x, 220, 14, 50, 60); R(x, 223, 17, 44, 54, '#3a3a2a'); dith(x, 223, 17, 44, 54, '#2a2a20');
      R(x, 230, 48, 30, 23, '#1a3a2a'); R(x, 230, 48, 30, 2, '#2a4a3a'); R(x, 229, 48, 8, 3, K.gold); R(x, 253, 48, 8, 3, K.gold); line(x, 236, 50, 252, 70, '#4a7aa0'); line(x, 237, 50, 253, 70, '#4a7aa0');
      ell(x, 245, 36, 7, 9, '#e8c098'); R(x, 238, 27, 14, 4, '#8a6a4a'); R(x, 242, 43, 6, 1, '#a06a50'); P(x, 242, 35, '#2a2a2a'); P(x, 248, 35, '#2a2a2a'); R(x, 241, 44, 8, 2, '#c8a070'); R(x, 242, 46, 6, 2, '#f0ece0');
      eagleAt(x, 245, 82, 1, K.gold, '#5a3a08', '#c82828');
      clockCase(x, 186, 22, '#6a3a18');
      // стол с зелёным сукном
      R(x, 0, 94, W, 4, '#2c5a3a'); R(x, 0, 94, W, 1, '#4a7a5a'); R(x, 0, 98, W, 22, '#5a2c14'); R(x, 0, 98, W, 1, '#8a4a24'); for (let i = 10; i < W; i += 60) { box(x, i, 102, 44, 14, '#3a1c0c'); P(x, i + 22, 109, K.gold); }
      for (const [px, py] of [[24, 89], [140, 90], [264, 89]]) { R(x, px, py, 22, 5, '#f4f0e4'); R(x, px + 2, py + 1, 16, 1, '#b8b0a0'); R(x, px + 2, py + 3, 12, 1, '#b8b0a0'); }
      R(x, 196, 88, 18, 6, K.brassD); R(x, 198, 86, 4, 3, '#1a1a1a'); R(x, 206, 86, 4, 3, '#1a1a1a'); line(x, 202, 85, 206, 78, '#f0f0e8'); ell(x, 90, 90, 3, 3, K.brass); R(x, 90, 85, 1, 3, K.brassD);
    },
    anim(x, W, H, f) {
      clip(x, 35, 12, 64, 79, () => {
        R(x, 35, 12, 64, 79, '#a8b4bc'); bands(x, 35, 12, 64, 48, ['#8a98a4', '#9aa6b0', '#aab4bc', '#bcc4c8']);
        cloud(x, 35 + (f >> 3) % 70, 24, 8, '#d0d8dc', '#a0aab4');
        R(x, 35, 58, 64, 4, '#6a5a50'); R(x, 35, 58, 64, 1, '#8a7a6a'); for (let i = 37; i < 99; i += 6) R(x, i, 55, 4, 3, '#7a6a5a');
        R(x, 70, 30, 1, 25, K.gold); P(x, 70, 29, K.goldL); R(x, 68, 46, 5, 9, '#d8c890'); R(x, 67, 53, 7, 5, '#c8b880'); R(x, 60, 54, 26, 4, '#d8d0b0');
        sea(x, 35, 62, 64, 29, f, ['#7a8a98', '#6a7a8a', '#5a6a7a', '#4a5a6a'], 4, .5);
        shipSail(x, 35 + ((f >> 1) % 100) - 30, 72, .35, 'ru', 'sloop', f);
        R(x, 35, 86, 64, 5, '#8a8478'); R(x, 35, 86, 64, 1, '#a8a294');
      });
      R(x, 66, 12, 2, 79, '#f4f0e8'); R(x, 35, 46, 64, 2, '#f4f0e8'); R(x, 35, 68, 64, 1, '#e8e4dc');
      clockPend(x, 186, 22, f);
    }
  };
  /* пристань Ситхи: суда на рейде, чайки, Кекур с домом */
  ABG.pier = {
    base(x, W, H) {
      bands(x, 0, 0, W, 56, SKY); cloud(x, 60, 12, 12); cloud(x, 230, 8, 10); cloud(x, 290, 20, 7);
      ridge(x, 0, W, 50, 26, 11, '#5a6a7a', K.snowS, .45);
      volcano(x, 270, 52, 70, 22, '#7a8898');
      ridge(x, 0, W, 54, 12, 12, K.sp1, null); for (let i = 0; i < W; i += 4) spruce(x, i + (hash(i, 9) * 3 | 0), 55, 5 + RD(hash(i, 8) * 4), K.sp2, K.sp0);
      R(x, 0, 55, W, 2, '#3a4a4a');
      kekur(x, 48, 70, 40, 14, 26, 5); izba(x, 36, 42, 24, 7, { log: '#e8c860', roof: '#4a6e5a', rh: 4, chim: 1 }); R(x, 47, 28, 1, 8, '#3a2a1a'); flagW(x, 48, 28, 'rac', 6, 4, 0);
      for (let i = 0; i < 4; i++) izba(x, 110 + i * 22, 60, 16, 6, { roof: K.tesD, rh: 4 });
      church(x, 205, 60, .9, '#d8c8a0', '#3a6a5a');
    },
    anim(x, W, H, f) {
      sea(x, 0, 62, W, 34, f, [K.sea3, K.sea2, K.sea1, K.sea0], 5, .8);
      R(x, 0, 60, W, 2, '#4a5a64'); for (let i = 100; i < W; i += 22) R(x, i, 60, 12, 1, '#6a7a84');
      shipSail(x, 228, 80, .9, 'rac', 'brig', f); shipSail(x, 120, 72, .45, 'us', 'sloop', f + 5);
      gull(x, (f * 1.4) % W, 30 + RD(Math.sin(f / 7) * 3), f); gull(x, (f * 1.1 + 150) % W, 22, f + 2); gull(x, W - (f * .9) % W, 40, f + 5);
      // причал
      R(x, 0, 96, W, 6, '#8a6a44'); R(x, 0, 96, W, 1, '#b08a5a'); for (let i = 0; i < W; i += 12) R(x, i, 96, 1, 6, '#5a3e24');
      R(x, 0, 102, W, 18, '#2a3a44'); for (let i = 4; i < W; i += 28) { R(x, i, 102, 5, 18, '#4a3420'); R(x, i, 102, 1, 18, '#6a4a2c'); }
      sea(x, 0, 108, W, 12, f, [K.sea2, K.sea1, K.sea0], 6, 1.2);
      for (let i = 4; i < W; i += 28) R(x, i, 102, 5, 8, '#4a3420');
      for (const [bx, k] of [[18, 0], [34, 1], [262, 2], [282, 0], [300, 1]]) { if (k === 0) { R(x, bx, 87, 12, 9, '#8a6030'); R(x, bx, 87, 12, 1, '#b08050'); R(x, bx, 91, 12, 1, '#5a3a18'); } else if (k === 1) { R(x, bx, 86, 9, 10, '#7a4a26'); R(x, bx, 88, 9, 1, '#3a2a1a'); R(x, bx, 93, 9, 1, '#3a2a1a'); } else { ell(x, bx + 5, 91, 6, 4, '#6a4a30'); dith(x, bx, 88, 11, 6, '#8a6a48'); R(x, bx, 91, 11, 1, '#c8b080'); } }
      R(x, 70, 90, 3, 6, '#2a2a2a'); R(x, 69, 89, 5, 1, '#3a3a3a');
      flagPole(x, 250, 70, 26, 'rac', 9, 6, f, 1);
    }
  };
  /* ворота палисада Ново-Архангельска и колошенский рынок */
  ABG.gate = {
    base(x, W, H) {
      bands(x, 0, 0, W, 50, SKY); cloud(x, 200, 10, 12); cloud(x, 40, 16, 8);
      ridge(x, 0, W, 46, 24, 21, '#4e5e6a', K.snowS, .4);
      for (let i = 0; i < W; i += 3) spruce(x, i, 50 + RD(hash(i, 4) * 3), 10 + RD(hash(i, 5) * 8), K.sp1, K.sp0);
      // палисад
      for (let i = 0; i < W; i += 4) { const h = 34 + RD(hash(i, 3) * 3); R(x, i, 88 - h, 4, h, '#7a5a3a'); R(x, i, 88 - h, 1, h, '#9a7a50'); R(x, i + 3, 88 - h, 1, h, '#4a3420'); P(x, i + 1, 87 - h, '#9a7a50'); P(x, i + 2, 87 - h, '#7a5a3a'); }
      R(x, 0, 64, W, 2, '#4a3420');
      // воротная башня-блокгауз
      const gx = 70;
      R(x, gx, 40, 56, 48, '#8a6440'); logWall(x, gx, 40, 56, 48, '#8a6440', 5, 7);
      R(x, gx - 6, 22, 68, 20, '#8a6440'); logWall(x, gx - 6, 22, 68, 18, '#946c46', 4, 8); R(x, gx - 6, 40, 68, 2, '#3a2414');
      tri(x, gx + 28, 6, 16, 2, 38, K.tes); tri(x, gx + 28, 6, 3, 2, 8, K.tesD); R(x, gx - 10, 21, 76, 1, K.tesD);
      for (const px of [gx, gx + 24, gx + 48]) { R(x, px, 28, 6, 5, '#1a120a'); R(x, px + 1, 30, 3, 1, '#2a2a2a'); }
      R(x, gx + 16, 56, 24, 32, '#1a120a'); R(x, gx + 12, 52, 32, 4, '#5a3a20');
      R(x, gx + 4, 56, 12, 32, '#6a4a2a'); R(x, gx + 40, 56, 12, 32, '#6a4a2a'); for (const dx of [gx + 4, gx + 40]) { R(x, dx, 62, 12, 1, '#3a2a1a'); R(x, dx, 80, 12, 1, '#3a2a1a'); }
      // внутри - крыши города
      izba(x, gx + 18, 82, 20, 8, { roof: K.tesD, rh: 4, lit: 0 });
      // берег, рынок
      bands(x, 0, 88, W, H - 88, ['#6a6050', '#7a6e5a', '#847862']); for (let i = 0; i < 300; i++) P(x, hash(i, 31) * W, 88 + hash(i, 32) * (H - 88), hash(i, 33) < .5 ? '#5a5040' : '#948a74');
      for (const [mx, my] of [[150, 100], [196, 106], [14, 104]]) { R(x, mx, my, 34, 10, '#a89858'); for (let i = 0; i < 34; i += 3) R(x, mx + i, my, 1, 10, '#988848'); R(x, mx, my, 34, 1, '#6a3a2a'); }
      for (let i = 0; i < 4; i++) { R(x, 154 + i * 7, 102, 5, 2, '#c85a3a'); R(x, 154 + i * 7, 104, 5, 1, '#e8a070'); P(x, 158 + i * 7, 102, '#8a3a2a'); }
      for (let i = 0; i < 7; i++) ell(x, 200 + (i % 4) * 5, 110 - (i >> 2) * 3, 2, 1, '#b89a5a');
      for (const [bx, by] of [[220, 102], [20, 100], [44, 104]]) { R(x, bx, by, 8, 8, '#b89a60'); R(x, bx, by + 2, 8, 1, '#5a3a20'); R(x, bx, by + 5, 8, 1, '#a82820'); R(x, bx - 1, by, 10, 1, '#d8b878'); }
      canoe(x, 246, 96, 60, '#2a1a14', '#a82820'); canoe(x, 256, 108, 52, '#3a2418', '#16120e');
      put(x, { sk: SK[2], c: '#1c2440', trim: '#a82820', robe: 1, hat: 'spruce', hc: '#b89a60', hair: HR.blk, long: 1 }, 168, 100);
      put(x, { sk: SK[3], c: '#8a1c18', robe: 1, hair: HR.blk, long: 1, it: 'fish', pose: 'stand' }, 190, 98);
      put(x, { sk: SK[2], c: '#6a5a40', hair: HR.blk, long: 1, robe: 1, hat: 'kerch', hc: '#a82820' }, 228, 104);
      put(x, { sk: SK[0], c: '#4a3a2a', l: '#2a2a3a', hat: 'cap', hc: '#2a2a2a', beard: '#5a3a1a', it: 'bag', ic: '#c8b080' }, 140, 104);
      put(x, { sk: SK[0], c: '#2a3a5a', l: '#1a1a2a', hat: 'navy', hc: '#1a2440', it: 'gun' }, 124, 90);
    },
    anim(x, W, H, f) {
      smokeUp(x, 200, 54, 30, f, '#a8a8a8', 5, .3);
      flagPole(x, gate0 + 28, 0, 8, 'rac', 10, 6, f, 1);
      raven(x, (f * 1.2) % (W + 20) - 10, 18 + RD(Math.sin(f / 9) * 4), f);
      const hop = (f >> 3) & 1; R(x, 290, 84 - hop, 3, 2, '#14141a'); P(x, 293, 84 - hop, '#14141a'); P(x, 289, 84 - hop, '#24242a');
    }
  };
  const gate0 = 70;
  /* прииск: палатки старателей, желоб, грязь */
  ABG.camp = {
    base(x, W, H) {
      bands(x, 0, 0, W, 50, ['#9aaab6', '#aab8c2', '#bac6ce', '#c8d2d8']);
      ridge(x, 0, W, 48, 34, 31, '#6a7480', K.snow, .55);
      ridge(x, 0, W, 60, 16, 32, '#3a4a3a', null);
      for (let i = 0; i < W; i += 5) if (hash(i, 7) < .7) spruce(x, i, 62 + RD(hash(i, 6) * 4), 8 + RD(hash(i, 5) * 8), K.sp1, K.sp0);
      bands(x, 0, 64, W, H - 64, ['#5a4a36', '#4e3e2c', '#5a4632', '#4a3a28']);
      for (let i = 0; i < 400; i++) P(x, hash(i, 41) * W, 64 + hash(i, 42) * (H - 64), hash(i, 43) < .5 ? '#3a2c1e' : '#6a5a42');
      for (const [px, py, w] of [[120, 104, 18], [210, 112, 24], [40, 114, 14]]) { ell(x, px, py, w >> 1, 2, '#6a7a84'); R(x, px - (w >> 2), py - 1, w >> 1, 1, '#9aaab4'); }
      // ручей
      for (let y = 64; y < 92; y++) { const cx = 180 + RD((y - 64) * 1.6); R(x, cx, y, 6 + RD((y - 64) * .3), 1, y & 1 ? '#5a7484' : '#4a6474'); }
      // палатки
      for (const [tx, ty, w] of [[20, 86, 34], [62, 80, 26], [250, 88, 38]]) {
        const h = RD(w * .55); for (let j = 0; j < h; j++) { const ww = RD(w / 2 * (j + 1) / h); R(x, tx + (w >> 1) - ww, ty - h + j, ww, 1, '#e8e0cc'); R(x, tx + (w >> 1), ty - h + j, ww, 1, '#c8c0aa'); }
        R(x, tx, ty, w, 6, '#d8d0bc'); R(x, tx + (w >> 1), ty, w >> 1, 6, '#b8b09a'); R(x, tx + (w >> 1) - 3, ty - 2, 6, 8, '#3a3026'); R(x, tx + (w >> 1), ty - h, 1, h, '#8a7a5a');
        R(x, tx + w - 8, ty - h - 4, 2, h - 2, '#3a3a3a');
      }
      // промывочный желоб на козлах
      line(x, 146, 74, 236, 92, '#8a6a40', 3); line(x, 146, 72, 236, 90, '#a8864e'); for (const [a, b] of [[156, 76], [186, 82], [216, 88]]) { line(x, a, b, a - 4, b + 14, '#5a4028'); line(x, a, b, a + 4, b + 14, '#5a4028'); }
      // инструменты, тачка, кайло, лоток
      line(x, 112, 98, 118, 84, '#8a6a40'); line(x, 114, 85, 121, 83, '#6a6e78'); line(x, 102, 100, 98, 86, '#8a6a40'); R(x, 96, 84, 4, 3, '#6a6e78');
      R(x, 280, 104, 18, 6, '#6a4a2a'); R(x, 280, 104, 18, 1, '#8a6a40'); ell(x, 296, 111, 2, 2, '#2a2a2a'); line(x, 280, 106, 272, 112, '#5a4028');
      ell(x, 150, 110, 6, 2, '#6a6e78'); ell(x, 150, 109, 4, 1, '#9aa0a8'); P(x, 150, 109, K.gold);
      // бревенчатая хижина
      izba(x, 290, 72, 30, 12, { roof: '#5a5048', rh: 6, chim: 1 });
      put(x, { sk: SK[1], c: '#8a2a20', l: '#3a3a4a', hat: 'slouch', hc: '#5a4a38', beard: '#6a4426', pose: 'sit' }, 166, 106);
      put(x, { sk: SK[0], c: '#3a4a6a', l: '#2a2a2a', hat: 'slouch', hc: '#3a3026', beard: '#8a6a40', it: 'axe' }, 92, 100);
    },
    anim(x, W, H, f) {
      for (const sx of [46, 76, 280]) smokeUp(x, sx, sx === 76 ? 52 : sx === 280 ? 66 : 58, 26, f + sx, '#b0b0b0', 5, .35);
      for (let i = 0; i < 9; i++) { const t = ((f * 1.6 + i * 10) % 90) / 90, X = 146 + t * 90, Y = 72 + t * 18; P(x, X, Y, i & 1 ? '#a8c8d8' : '#e0f0f8'); }
      for (let i = 0; i < 4; i++) P(x, 182 + i * 2 + ((f >> 1) & 1), 66 + i * 6, '#8aa8b8');
      const sw = (f >> 2) & 3; ell(x, 172, 104, 5, 1, '#6a6e78'); P(x, 170 + sw, 103, '#a8c8d8'); P(x, 173 - sw, 104, K.gold);
    }
  };
  /* телеграфная контора: аппарат Морзе, лента, столбы за окном */
  ABG.telegraph = {
    base(x, W, H) {
      R(x, 0, 0, W, H, '#b8a880'); for (let i = 0; i < W; i += 10) { R(x, i, 0, 1, 80, '#a89870'); for (let j = 5 + (i & 10); j < 80; j += 20) { P(x, i + 5, j, '#8a6a4a'); P(x, i + 4, j + 1, '#9a7a5a'); P(x, i + 6, j + 1, '#9a7a5a'); } }
      R(x, 0, 0, W, 5, '#6a4a2a'); R(x, 0, 64, W, 22, '#6a4426'); R(x, 0, 64, W, 2, '#8a6038'); for (let i = 4; i < W; i += 30) box(x, i, 68, 24, 15, '#4a2c16');
      R(x, 20, 12, 60, 46, '#e8e0cc'); R(x, 18, 58, 64, 3, '#d8d0bc');
      clockCase(x, 112, 14, '#3a2414');
      // полка с батареями
      R(x, 224, 20, 80, 3, '#5a3a20'); for (let i = 0; i < 7; i++) { R(x, 228 + i * 11, 10, 8, 10, '#6a8a7a'); R(x, 229 + i * 11, 13, 6, 6, '#3a5a4a'); R(x, 230 + i * 11, 8, 2, 2, K.brass); R(x, 233 + i * 11, 8, 2, 2, '#2a2a2a'); P(x, 229 + i * 11, 11, '#a8c8b8'); }
      for (let i = 0; i < 6; i++) line(x, 232 + i * 11, 8, 239 + i * 11, 8, '#8a3a1a');
      // схема линии в рамке
      R(x, 236, 30, 56, 28, '#f0e8d0'); box(x, 236, 30, 56, 28, '#3a2414'); line(x, 240, 50, 256, 40, '#3a3a3a'); line(x, 256, 40, 272, 46, '#3a3a3a'); line(x, 272, 46, 288, 36, '#3a3a3a'); for (const [px, py] of [[240, 50], [256, 40], [272, 46], [288, 36]]) ell(x, px, py, 1, 1, '#a82820');
      // стойка
      R(x, 0, 86, W, 6, '#5a3418'); R(x, 0, 86, W, 1, '#8a5a30'); R(x, 0, 92, W, 28, '#4a2a14'); for (let i = 8; i < W; i += 40) { box(x, i, 96, 32, 20, '#3a1e0c'); } R(x, 0, 84, W, 1, K.brass);
      // аппарат Морзе
      R(x, 226, 74, 40, 12, '#1e1e1e'); R(x, 226, 74, 40, 1, '#4a4a4a'); R(x, 230, 70, 10, 6, K.brass); R(x, 232, 68, 6, 2, K.brassL); ell(x, 256, 70, 6, 6, '#2a2a2a'); ell(x, 256, 70, 4, 4, '#f0ece0'); P(x, 256, 70, '#2a2a2a');
      R(x, 278, 80, 18, 5, '#5a3418'); R(x, 282, 78, 10, 2, K.brass); ell(x, 292, 77, 2, 1, '#1a1a1a');
      R(x, 40, 82, 26, 4, '#f4f0e0'); R(x, 42, 80, 22, 2, '#ece6d4'); R(x, 74, 80, 6, 6, '#1a1a1a');
    },
    anim(x, W, H, f) {
      clip(x, 22, 14, 56, 42, () => {
        bands(x, 22, 14, 56, 42, ['#8a94a0', '#9aa4ae', '#aab2ba']);
        R(x, 22, 44, 56, 12, K.snow); dith(x, 22, 44, 56, 3, K.snowS);
        izba(x, 52, 46, 20, 8, { roof: '#6a6460', rh: 5, snow: 1, lit: 1 });
        for (const px of [30, 64]) { R(x, px, 22, 1, 26, '#4a3a2a'); R(x, px - 3, 24, 7, 1, '#4a3a2a'); P(x, px - 3, 23, '#d8e0e8'); P(x, px + 3, 23, '#d8e0e8'); }
        for (let i = 22; i < 78; i++) { const s = RD(Math.sin((i - 30) / 34 * Math.PI) * 2); P(x, i, 24 + Math.abs(s), '#2a2a2a'); }
        for (let i = 0; i < 16; i++) P(x, 22 + (hash(i, 3) * 56 + Math.sin((f + i * 5) / 8) * 2 + 56) % 56, 14 + (hash(i, 4) * 42 + f * .6) % 42, '#f4f8fc');
      });
      R(x, 49, 12, 2, 46, '#e8e0cc'); R(x, 20, 34, 60, 2, '#e8e0cc');
      clockPend(x, 112, 14, f);
      // бегущая лента
      R(x, 120, 84, 106, 2, '#f4f0e0'); for (let i = 0; i < 106; i++) { const k = (i + f * 2) % 26; if ((k > 2 && k < 4) || (k > 8 && k < 14) || (k > 17 && k < 19)) P(x, 225 - i, 84, '#1a1a1a'); }
      ell(x, 256, 70, 4, 4, '#f0ece0'); const a = f / 3; P(x, 256 + RD(Math.cos(a) * 3), 70 + RD(Math.sin(a) * 3), '#2a2a2a'); P(x, 256, 70, '#2a2a2a');
      const key = (f % 6) < 2; R(x, 282, 78 + (key ? 1 : 0), 10, 2, K.brass); if (key) { P(x, 280, 76, '#a8e0ff'); glow(x, 236, 70, 4, 3, 'rgba(180,230,255,.5)'); }
    }
  };
  /* зал совета: знамёна, президиум, митинг */
  ABG.sovet = {
    base(x, W, H) {
      R(x, 0, 0, W, H, '#5a3a30'); dith(x, 0, 0, W, H, '#4a2e26');
      for (const px of [20, 270]) { R(x, px, 8, 30, 62, '#9aa4a8'); bands(x, px + 2, 10, 26, 58, ['#a8b4b8', '#b8c2c4', '#c8d0d0']); R(x, px + 14, 10, 2, 58, '#5a3a30'); R(x, px + 2, 38, 26, 2, '#5a3a30'); }
      R(x, 0, 0, W, 6, '#3a2420');
      // полотнища с лозунгами (без букв, мазки)
      for (const [bx, bw] of [[66, 50], [204, 50]]) { R(x, bx, 6, bw, 58, '#b81c18'); R(x, bx + bw - 4, 6, 4, 58, '#8a1410'); dith(x, bx, 6, 4, 58, '#d03028'); for (let j = 14; j < 56; j += 9) for (let i = bx + 5; i < bx + bw - 7; i += 5) R(x, i, j, 3 + RD(hash(i, j) * 2), 2, '#f0e8d8'); R(x, bx, 64, bw, 1, '#5a0a08'); }
      R(x, 124, 6, 72, 14, '#c82018'); for (let i = 128; i < 192; i += 5) R(x, i, 11, 3, 3, '#f8e8c0');
      poly(x, Array.from({ length: 10 }, (_, k) => { const a = -Math.PI / 2 + k * Math.PI / 5, r = k & 1 ? 5 : 12; return [160 + Math.cos(a) * r, 36 + Math.sin(a) * r]; }), '#d82820'); poly(x, Array.from({ length: 10 }, (_, k) => { const a = -Math.PI / 2 + k * Math.PI / 5, r = k & 1 ? 3 : 8; return [159 + Math.cos(a) * r, 35 + Math.sin(a) * r]; }), '#f04a30');
      // президиум
      R(x, 112, 66, 96, 14, '#b01c18'); R(x, 112, 66, 96, 2, '#d03028'); R(x, 112, 80, 96, 2, '#5a0a08'); for (let i = 112; i < 208; i += 8) R(x, i, 68, 1, 12, '#901410');
      R(x, 150, 58, 20, 8, '#6a4a2a'); R(x, 150, 58, 20, 1, '#8a6a40'); R(x, 157, 55, 6, 3, '#d8d0c0');
      vign(x, W, H, '#140808', .5);
    },
    anim(x, W, H, f) {
      for (const px of [6, 300]) flagPole(x, px, 10, 76, 'red', 14, 9, f + px, 1);
      // толпа в два ряда, крупно
      const HATS = ['kepka', 'kerch', 'bud', 'cap', 'fur', 'kepka', 'kerch', 'cap'];
      for (let row = 0; row < 2; row++) for (let i = 0; i < 15; i++) {
        const X = 6 + i * 22 + row * 11, Y = 104 + row * 12, n = i + row * 15, up = ((f >> 3) + n * 3) % 7 === 0 || ((f >> 3) + n) % 11 === 0;
        x.drawImage(man({ sk: SK[n % 4], c: ['#3a3a3a', '#4a3a2a', '#2a3a4a', '#5a4a3a', '#3a2a2a'][n % 5], hat: HATS[n % 8], hc: HATS[n % 8] === 'kerch' ? '#c82020' : HATS[n % 8] === 'bud' ? '#5a6a5a' : '#2a2a2a', pose: up ? 'arm' : 'stand', hair: HR.blk, ol: 'rgba(20,6,4,.9)' }), X - 11, Y - 30, 22, 32);
      }
    }
  };
  /* стойбище у реки: тундра, вешала с юколой, кожаные шатры */
  ABG.tundra = {
    base(x, W, H) {
      bands(x, 0, 0, W, 54, SKYC); cloud(x, 80, 14, 10); cloud(x, 250, 10, 14);
      ell(x, 284, 40, 7, 7, '#f8f0c8'); glow(x, 284, 40, 12, 10, '#f8e8b0');
      ridge(x, 0, W, 52, 28, 41, '#8a98b0', K.snow, .7);
      ridge(x, 0, W, 58, 8, 42, '#6a7a5a', null);
      bands(x, 0, 58, W, H - 58, ['#7a8a4a', '#8a8a48', '#9a8e4a', '#8a7a40', '#7a6a3a']);
      for (let i = 0; i < 500; i++) P(x, hash(i, 51) * W, 58 + hash(i, 52) * (H - 58), ['#a89a50', '#6a7a3a', '#b86a3a', '#5a6a32'][RD(hash(i, 53) * 3)]);
      // река
      for (let y = 62; y < H; y++) { const t = (y - 62) / (H - 62), cx = 120 + RD(Math.sin(t * 2.4) * 40 - t * 30), w = 14 + RD(t * 70); R(x, cx - w, y, w * 2, 1, '#4a7090'); R(x, cx - w - 2, y, 2, 1, '#a89a7a'); R(x, cx + w, y, 3, 1, '#a89a7a'); }
      // шатры
      for (const [tx, ty, w, c] of [[226, 92, 26, '#a8885a'], [262, 86, 20, '#9a7a4e'], [28, 98, 24, '#b0905e']]) {
        for (let j = 0; j < w * .8; j++) { const ww = RD(w / 2 * Math.sqrt((j + 1) / (w * .8))); R(x, tx - ww, ty - RD(w * .8) + j, ww * 2 + 1, 1, j & 2 ? c : sh(c, .92)); }
        R(x, tx + 1, ty - RD(w * .8), RD(w * .3), RD(w * .8), sh(c, .78)); R(x, tx - 3, ty - 7, 5, 7, '#3a2a1a'); line(x, tx - 2, ty - RD(w * .8) - 3, tx + 2, ty - RD(w * .8) + 2, '#6a4a2a'); line(x, tx + 2, ty - RD(w * .8) - 3, tx - 2, ty - RD(w * .8) + 2, '#6a4a2a');
      }
      // вешала с юколой
      R(x, 176, 80, 1, 18, '#6a4a2a'); R(x, 212, 80, 1, 18, '#6a4a2a'); R(x, 174, 80, 40, 1, '#6a4a2a'); R(x, 174, 86, 40, 1, '#6a4a2a');
      for (let i = 178; i < 210; i += 4) { R(x, i, 81, 2, 5, '#c84a30'); P(x, i, 81, '#e88a60'); R(x, i + 1, 87, 2, 5, '#b8442a'); }
      // умиак вверх дном и байдарка
      ell(x, 290, 108, 22, 4, '#c8b07a'); R(x, 268, 108, 45, 4, '#8a6a40'); for (let i = 272; i < 310; i += 6) R(x, i, 108, 1, 4, '#6a4a28');
      baidarkaAt(x, 70, 104, 30, 0);
      // собаки
      for (const [dx, dy] of [[250, 104], [262, 106]]) { R(x, dx, dy, 6, 2, '#5a5048'); P(x, dx + 6, dy - 1, '#5a5048'); P(x, dx + 7, dy - 2, '#5a5048'); R(x, dx, dy + 2, 1, 2, '#3a3028'); R(x, dx + 5, dy + 2, 1, 2, '#3a3028'); P(x, dx - 1, dy - 1, '#5a5048'); }
      put(x, { sk: SK[2], c: '#b8a070', trim: '#5a3a2a', hat: 'hood', hc: '#a88a5a', robe: 1, it: 'fish' }, 196, 104);
      put(x, { sk: SK[3], c: '#8a7050', trim: '#d8c8a0', hat: 'hood', hc: '#7a6040', robe: 1, pose: 'arm' }, 44, 104);
    },
    anim(x, W, H, f) {
      for (let y = 64; y < H; y += 3) { const t = (y - 62) / (H - 62), cx = 120 + RD(Math.sin(t * 2.4) * 40 - t * 30), w = 14 + RD(t * 70); const s = ((f * (1 + t) + y * 7) % (w * 2)); R(x, cx - w + s, y, 3, 1, '#8ab0c8'); }
      smokeUp(x, 226, 70, 28, f, '#c8c8c0', 5, .3); smokeUp(x, 262, 68, 22, f + 7, '#c8c8c0', 4, .3);
      for (let k = 0; k < 5; k++) { const gx = (W + 40 - (f * .8) % (W + 80)) + Math.abs(k - 2) * 5, gy = 24 + k * 2, u = ((f >> 2) + k) & 1; P(x, gx, gy, '#2a2a2a'); P(x, gx - 1, gy - u, '#2a2a2a'); P(x, gx + 1, gy - u, '#2a2a2a'); }
    }
  };
  /* двор Форт-Росса: калифорнийское солнце, частокол, часовня, ветряк */
  ABG.ross = {
    base(x, W, H) {
      bands(x, 0, 0, W, 56, SKYW); ell(x, 58, 16, 8, 8, '#fff8d8'); glow(x, 58, 16, 14, 12, '#fff0c0');
      sea(x, 0, 46, 120, 14, 0, ['#5a8ab8', '#4a7aa8', '#3a6a98'], 2, 0);
      poly(x, [[90, 58], [150, 34], [220, 40], [280, 30], [W, 38], [W, 60], [90, 60]], '#c8a058'); poly(x, [[160, 58], [230, 44], [W, 50], [W, 60], [160, 60]], '#b08848');
      for (let i = 0; i < 6; i++) { const tx = 200 + i * 18; spruce(x, tx, 46 + (i & 1) * 3, 10 + (i % 3) * 3, '#3a5a2a', '#24401c'); }
      // частокол из красного дерева
      for (let i = 0; i < W; i += 5) { const h = 30; R(x, i, 88 - h, 5, h, '#8a4a2e'); R(x, i, 88 - h, 1, h, '#a8603a'); R(x, i + 4, 88 - h, 1, h, '#5a2e1a'); P(x, i + 2, 57, '#8a4a2e'); }
      R(x, 0, 66, W, 1, '#5a2e1a');
      // восьмигранный блокгауз
      R(x, 8, 34, 44, 54, '#9a5634'); for (let j = 36; j < 88; j += 4) R(x, 8, j, 44, 1, '#7a4428'); R(x, 38, 34, 14, 54, '#7a4428'); R(x, 4, 30, 52, 4, '#6a3a22');
      tri(x, 30, 12, 18, 2, 26, '#6a4a3a'); R(x, 6, 29, 48, 1, '#4a2e1e');
      for (const px of [14, 28]) R(x, px, 44, 5, 4, '#1a0e08'); R(x, 26, 64, 8, 8, '#1a0e08');
      // часовня с куполом и звонницей
      const cx = 248; R(x, cx - 22, 48, 44, 40, '#a8603a'); for (let j = 50; j < 88; j += 4) R(x, cx - 22, j, 44, 1, '#8a4a2e'); R(x, cx + 10, 48, 12, 40, '#7a3e24');
      tri(x, cx, 36, 12, 2, 26, '#5a3a28'); R(x, cx - 6, 18, 12, 18, '#a8603a'); R(x, cx + 2, 18, 4, 18, '#7a3e24'); R(x, cx - 3, 24, 6, 8, '#1a0e08'); ell(x, cx, 28, 1, 1, K.brass);
      ell(x, cx, 14, 5, 5, '#5a3a28'); ell(x, cx - 1, 13, 3, 3, '#7a5a40'); R(x, cx, 4, 1, 6, K.gold); R(x, cx - 2, 6, 5, 1, K.gold);
      R(x, cx - 3, 70, 7, 18, '#4a2a18'); R(x, cx - 14, 58, 4, 6, '#2a3a4a'); R(x, cx + 12, 58, 4, 6, '#2a3a4a');
      // двор
      bands(x, 0, 88, W, H - 88, ['#c8a870', '#d0b078', '#c8a46c']); for (let i = 0; i < 300; i++) P(x, hash(i, 61) * W, 88 + hash(i, 62) * (H - 88), hash(i, 63) < .5 ? '#b0905a' : '#e0c890');
      R(x, 70, 100, 18, 4, '#2a2a2a'); ell(x, 72, 106, 3, 3, '#5a3a20'); ell(x, 84, 106, 3, 3, '#5a3a20'); R(x, 86, 100, 4, 3, '#1a1a1a');
      put(x, { sk: SK[2], c: '#d8c89c', trim: '#a82820', hat: 'bent', hc: '#e8dcc0', hair: HR.blk, it: 'paddle' }, 110, 108);
      put(x, { sk: SK[0], c: '#3a4a3a', l: '#2a2a2a', hat: 'cap', hc: '#2a3a2a', beard: '#6a4426', it: 'axe' }, 214, 104);
      put(x, { sk: SK[2], c: '#c8a878', hair: HR.blk, long: 1, robe: 1, it: 'bag', ic: '#a8885a' }, 280, 110);
    },
    anim(x, W, H, f) {
      // ветряная мельница на холме
      const mx = 176, my = 30; R(x, mx - 3, my, 7, 14, '#8a5a3a'); tri(x, mx, my - 4, 4, 1, 4, '#5a3a28');
      const a = f * .12; for (let k = 0; k < 4; k++) { const an = a + k * Math.PI / 2, ex = mx + Math.cos(an) * 11, ey = my + Math.sin(an) * 11; line(x, mx, my, ex, ey, '#4a3020'); line(x, mx + Math.cos(an + .25) * 4, my + Math.sin(an + .25) * 4, ex + Math.cos(an + .3) * 2, ey + Math.sin(an + .3) * 2, '#e8e0cc'); }
      P(x, mx, my, '#2a1a10');
      flagPole(x, 150, 40, 48, 'rac', 14, 9, f, 1);
      for (let k = 0; k < 2; k++) { const bx = (f * (1 + k * .4) + k * 140) % (W + 30) - 15; gull(x, bx, 22 + k * 8, f + k * 3); }
      const pk = (f >> 3) & 1; for (const [cx, cy] of [[150, 112], [164, 108]]) { R(x, cx, cy - 3, 4, 3, '#e8e0d0'); P(x, cx + 4, cy - 4 + pk * 2, '#e8e0d0'); P(x, cx + 5, cy - 4 + pk * 2, '#d8a020'); P(x, cx + 4, cy - 5 + pk * 2, '#c82020'); P(x, cx + 1, cy, '#d8a020'); P(x, cx + 3, cy, '#d8a020'); }
    }
  };
  function audBg(kind = 'office', W = 320, H = 120, f = 0) {
    W = RD(W) || 320; H = RD(H) || 120; f = f | 0;
    const kk = ABG[String(kind)] ? String(kind) : String(kind).split('_')[0], D = ABG[kk] || ABG.office;
    const base = memo('a2ab|' + kk, () => { const [c, x] = cv(320, 120); D.base(x, 320, 120); return c; });
    const [t, tx] = memo('a2abo|' + kk, () => cv(320, 120));
    tx.clearRect(0, 0, 320, 120); tx.drawImage(base, 0, 0); D.anim(tx, 320, 120, f);
    if (W === 320 && H === 120) return t;
    const [c, x] = memo(`a2abs|${kk}|${W}|${H}`, () => cv(W, H)), s = Math.max(W / 320, H / 120);
    x.imageSmoothingEnabled = false; x.clearRect(0, 0, W, H); x.drawImage(t, RD((W - 320 * s) / 2), RD((H - 120 * s) / 2), RD(320 * s), RD(120 * s));
    return c;
  }
  const AUD_KINDS = Object.keys(ABG);

  /* ================= ДОМ ПРАВИТЕЛЯ НА КЕКУРЕ ================= */
  /* части рисуются в единицах z (3 - большая сцена, 2 - средняя, 1 - малая и значки) */
  const MST = {
    log:    { wall: '#9a7448', up: '#9a7448', trim: '#d0b080', shut: '#5a3a20', door: '#4a2e18', roof: '#77705f', roofD: '#4e4840', base: '#5a5048', acc: '#a82820' },
    empire: { wall: '#e2c25e', up: '#e2c25e', trim: '#f6f2e8', shut: '#4a6a5a', door: '#5a3a1a', roof: '#4c7c64', roofD: '#2e5a46', base: '#cac2b2', acc: '#f8f4ec' },
    merch:  { wall: '#d4ccbc', up: '#8e5e3a', trim: '#f4f0e6', shut: '#3a6a9a', door: '#4a2a18', roof: '#8e3e2c', roofD: '#5a2418', base: '#a89c88', acc: '#3a6a9a' },
    nmod:   { wall: '#a6ae98', up: '#b8b6a0', trim: '#e2decc', shut: '#40524e', door: '#3a2a22', roof: '#3c4c4a', roofD: '#243030', base: '#6c6c74', acc: '#4a9a88' },
    constr: { wall: '#dedcd4', up: '#dedcd4', trim: '#a8a69e', shut: '#c82820', door: '#2a2a2a', roof: '#9a9890', roofD: '#6a6860', base: '#8a8880', acc: '#c82820' }
  };
  const MPARTS = ['main', 'wingL', 'wingR', 'gallery', 'garden', 'gate', 'tower', 'pier'];
  const stOf = p => (p && MST[p.style]) ? p.style : 'log';
  const SZ = { main: [10, 14, 18, 22], wing: [7, 9, 11, 12], gallery: [8, 11, 13, 15], tower: [2, 4, 5, 5], towerH: [9, 12, 16, 20] };
  const ROOFK = { log: 'gable', empire: 'hip', merch: 'gable', nmod: 'steep', constr: 'flat' };
  function wallS(c, X, Y, w, h, st, fl) {
    const { x, z } = c, S = MST[st], col = fl ? S.up : S.wall, sw = Math.max(1, z - 1);
    R(x, X, Y, w, h, col);
    if (st === 'log') { for (let j = Y + 1; j < Y + h; j += Math.max(2, z)) R(x, X, j, w, 1, sh(col, .72)); if (z > 1) for (let j = Y; j < Y + h; j += 2 * Math.max(2, z)) { R(x, X - 1, j, 1, Math.max(2, z) - 1, sh(col, 1.12)); R(x, X + w, j, 1, Math.max(2, z) - 1, sh(col, .7)); } }
    else if (st === 'empire') { if (!fl && z > 1) for (let j = Y + 2; j < Y + h; j += z + 1) R(x, X, j, w, 1, sh(col, .9)); if (z > 1) { R(x, X, Y, z, h, S.trim); R(x, X + w - z, Y, z, h, sh(S.trim, .9)); } }
    else if (st === 'merch') { if (!fl) { if (z > 1) for (let j = Y + 1, k = 0; j < Y + h; j += z + 1, k++) { R(x, X, j, w, 1, sh(col, .86)); for (let i = X + (k & 1) * 2 * z; i < X + w; i += 4 * z) R(x, i, j, 1, z + 1, sh(col, .86)); } } else if (z > 1) for (let i = X + 1; i < X + w; i += 2) R(x, i, Y, 1, h, sh(col, .9)); }
    else if (st === 'nmod') { if (z > 1) dith4(x, X, Y, w, h, sh(col, .94), (X >> 1) & 1); }
    else if (st === 'constr' && z > 1) R(x, X, Y + h - 1, w, 1, sh(col, .85));
    R(x, X + w - sw, Y, sw, h, sh(col, .8));
  }
  function winS(c, wx, wy, st, fl, tall) {
    const { x, z } = c, S = MST[st], ww = z + 1, wh = tall ? 3 * z : 2 * z, dark = '#28323c';
    if (st === 'log') { const h2 = Math.max(2, z + 1); R(x, wx, wy, ww, h2, dark); c.lights.push({ x: wx, y: wy, w: ww, h: h2 }); if (z > 1) { R(x, wx - 1, wy - 1, ww + 2, 1, S.trim); R(x, wx - 1, wy + h2, ww + 2, 1, S.trim); P(x, wx + (ww >> 1), wy + 1, '#4a5a68'); } return; }
    R(x, wx, wy, ww, wh, dark); c.lights.push({ x: wx, y: wy, w: ww, h: wh, k: st === 'constr' ? '' : 'cross', col: st === 'nmod' ? '#2a3a38' : S.trim });
    if (z > 1) P(x, wx, wy, '#5a6a7a');
    if (st === 'empire') { R(x, wx - 1, wy - 1, ww + 2, 1, S.trim); R(x, wx - 1, wy + wh, ww + 2, 1, S.trim); if (z > 1) R(x, wx - 1, wy - 3, ww + 2, 1, S.trim); }
    else if (st === 'merch') { R(x, wx - 1, wy - 1, ww + 2, 1, S.trim); R(x, wx - 1, wy + wh, ww + 2, 1, S.trim); if (z > 1) { P(x, wx + (ww >> 1), wy - 2, S.trim); R(x, wx - 1, wy, 1, wh, fl ? S.shut : S.trim); R(x, wx + ww, wy, 1, wh, fl ? S.shut : S.trim); } }
    else if (st === 'nmod') { if (z > 1) { R(x, wx, wy - 1, ww, 1, dark); P(x, wx - 1, wy, S.trim); P(x, wx + ww, wy, S.trim); } R(x, wx - 1, wy + wh, ww + 2, 1, S.trim); }
  }
  function doorS(c, cx, by, st) {
    const { x, z } = c, S = MST[st], dw = 2 * z, dh = 3 * z + 1, dx = cx - (dw >> 1);
    R(x, dx - 1, by - dh - 1, dw + 2, dh + 1, st === 'constr' ? '#1a1a1a' : S.trim); R(x, dx, by - dh, dw, dh, S.door);
    if (z > 1) { R(x, dx + (dw >> 1), by - dh, 1, dh, sh(S.door, .7)); P(x, dx + (dw >> 1) - 1, by - (dh >> 1), K.brass); if (st === 'empire' || st === 'nmod') R(x, dx, by - dh, dw, 1, '#8aa0b0'); }
    if (z > 1 && st !== 'log') R(x, dx - 2, by - 1, dw + 4, 1, sh(S.base, 1.1));
    if (st === 'log' && z > 1) { R(x, dx - z, by - 1, dw + 2 * z, 1, '#6a4a2a'); R(x, dx - z - 1, by - dh - 2, dw + 2 * z + 2, 1, MST.log.roof); }
  }
  /* крыша: X, верх стен top, ширина w; возвращает верхнюю точку */
  function roofS(c, X, top, w, st, kind) {
    const { x, z } = c, S = MST[st]; kind = kind || ROOFK[st];
    if (kind === 'flat') { R(x, X - 1, top - z, w + 2, z, S.trim); R(x, X - 1, top - z, w + 2, 1, sh(S.wall, 1.05)); R(x, X - 1, top - 1, w + 2, 1, S.roofD); return top - z; }
    const ov = Math.max(1, z - 1), rh = Math.max(2, kind === 'steep' ? RD(Math.min(w * .5, 9 * z)) : kind === 'hip' ? RD(Math.min(w * .2, 3 * z)) : RD(Math.min(w * .3, 5 * z)));
    const ins = kind === 'steep' ? .9 : kind === 'hip' ? 1.6 : 1.1;
    for (let j = 0; j < rh; j++) {
      const t = j / rh, l = X - ov + RD(rh * ins * t * (kind === 'gable' ? .9 : 1)), r = X + w + ov - RD(rh * ins * t * (kind === 'gable' ? .9 : 1)), y = top - 1 - j;
      if (r <= l) continue;
      const lit = st === 'constr' ? S.roof : (j & 1 && z > 1 && st !== 'empire' ? sh(S.roof, .92) : S.roof);
      R(x, l, y, r - l, 1, lit); R(x, l + RD((r - l) * .6), y, r - l - RD((r - l) * .6), 1, sh(S.roof, .8));
    }
    R(x, X - ov, top - 1, w + 2 * ov, 1, S.roofD);
    if ((st === 'empire' || st === 'merch') && z > 1) for (let i = X; i < X + w; i += 2 * z) R(x, i, top - rh, 1, rh - 1, sh(S.roof, .84));
    if (st === 'log' && z > 1) { R(x, X + RD(rh * ins * .9) - ov, top - rh - 1, w + 2 * ov - 2 * RD(rh * ins * .9), 1, S.roofD); }
    return top - rh;
  }
  /* корпус: X левый край, by низ, w ширина, nf этажей, fh высота этажа; o.door, o.tall (высокие окна), o.nw - окон на этаж */
  function body(c, X, by, w, nf, fh, st, o = {}) {
    const { x, z } = c, S = MST[st], h = nf * fh, top = by - h;
    for (let f = 0; f < nf; f++) wallS(c, X, by - (f + 1) * fh, w, fh, st, f);
    if (st !== 'log' && z > 1) { R(x, X - 1, by - z, w + 2, z, S.base); if (st === 'nmod') for (let i = X; i < X + w; i += 3) { P(x, i, by - z, sh(S.base, 1.2)); P(x, i + 1, by - 1, sh(S.base, .7)); } }
    if (st !== 'log' && z > 1) for (let f = 1; f <= nf; f++) R(x, X - (f === nf ? 1 : 0), by - f * fh, w + (f === nf ? 2 : 0), 1, S.trim);
    if (st === 'constr') {
      for (let f = 0; f < nf; f++) { const wy = by - (f + 1) * fh + RD(fh * .3), wh = Math.max(2, RD(fh * .4)); R(x, X + z, wy, w - 2 * z, wh, '#28323c'); c.lights.push({ x: X + z, y: wy, w: w - 2 * z, h: wh, k: 'rib', col: '#dedcd4' }); if (z > 1) for (let i = X + z + 3; i < X + w - z; i += 4) R(x, i, wy, 1, wh, '#8a8a86'); }
      if (o.door) { R(x, X + (w >> 1) - z, by - 3 * z, 2 * z, 3 * z, '#2a2a2a'); R(x, X + (w >> 1) - z - 1, by - 3 * z - 1, 2 * z + 2, 1, S.acc); }
      return { X, w, top };
    }
    const sp = (o.tall ? 3.4 : 3) * z, nw = o.nw || Math.max(1, Math.floor((w - z) / sp));
    for (let f = 0; f < nf; f++) for (let k = 0; k < nw; k++) {
      const wx = X + RD((k + .5) * w / nw) - (z >> 1) - (z > 1 ? 0 : 1), wy = by - (f + 1) * fh + RD(fh * (o.tall ? .2 : .28));
      if (o.door && f === 0 && Math.abs(wx + (z >> 1) - (X + (w >> 1))) < 2 * z) continue;
      winS(c, wx, wy, st, f, o.tall);
    }
    if (o.door) doorS(c, X + (w >> 1), by, st);
    return { X, w, top };
  }
  function chimney(c, X, top, st) { const { x, z } = c; R(x, X, top - 3 * z, z + 1, 3 * z, st === 'merch' ? '#8a4a3a' : st === 'log' ? '#6a6058' : '#8a8478'); R(x, X - 1, top - 3 * z, z + 3, 1, '#3a3430'); c.smokes.push([X + (z >> 1), top - 3 * z - 1]); }
  function flagOn(c, X, Y) { const { x, z } = c, hp = 5 * z + 2; R(x, X, Y - hp, 1, hp, '#3a2a1a'); P(x, X, Y - hp - 1, K.gold); flagW(x, X + 1, Y - hp, c.flag, Math.max(4, 3 * z + 1), Math.max(3, 2 * z), 2, z > 1 ? 1 : 0); }
  /* фонарь маяка: светлая комната, луч вечером */
  function lantern(c, cx, Y, st) {
    const { x, z } = c, lw = Math.max(3, 2 * z + 1), lh = Math.max(2, 2 * z);
    R(x, cx - (lw >> 1) - 1, Y, lw + 2, 1, '#2a2a2a'); R(x, cx - (lw >> 1), Y - lh, lw, lh, '#f8e8a0'); if (z > 1) { R(x, cx, Y - lh, 1, lh, '#4a4a4a'); P(x, cx - 1, Y - lh + 1, '#ffffff'); }
    const cap = st === 'nmod' ? '#3a4a48' : st === 'empire' ? '#4c7c64' : st === 'constr' ? '#6a6860' : '#3a3a3a';
    tri(x, cx, Y - lh - Math.max(2, z + 1), Math.max(2, z + 1), 0, (lw >> 1) + 1, cap); P(x, cx, Y - lh - Math.max(2, z + 1) - 1, K.gold);
    c.beams.push([cx, Y - (lh >> 1)]);
  }
  /* главный дом */
  function mainPart(c, cx, by, p) {
    const { x, z } = c, L = p.lvl, st = stOf(p), S = MST[st];
    const w = SZ.main[L] * z, nf = [1, 1, 2, 2][L], fh = 5 * z, X = cx - (w >> 1);
    const b = body(c, X, by, w, nf, fh, st, { door: 1, tall: st === 'empire' && L >= 2 });
    let top = b.top, peak;
    if (st === 'empire' && L >= 2) {
      const pw = RD(w * .42) | 1, px = cx - (pw >> 1), nc = 4;
      for (let k = 0; k < nc; k++) { const cxk = px + RD(k * (pw - z) / (nc - 1)); R(x, cxk, top + z, Math.max(1, z - 1), by - top - 2 * z, S.acc); if (z > 1) R(x, cxk + z - 2, top + z, 1, by - top - 2 * z, '#d8d0c0'); R(x, cxk - 1, top + z - 1, z + 1, 1, S.acc); }
      R(x, px - z, top, pw + 2 * z, z, S.acc); tri(x, cx, top - RD(pw * .22), RD(pw * .22), 0, (pw >> 1) + z, S.acc); if (z > 1) tri(x, cx, top - RD(pw * .22) + 2, RD(pw * .22) - 2, 0, (pw >> 1) + z - 4, '#e8e0d0');
      R(x, px - z, by - z, pw + 2 * z, z, '#e0d8c8'); R(x, px - 2 * z, by - 1, pw + 4 * z, 1, '#c8c0b0');
    }
    peak = roofS(c, X, top, w, st);
    if (st === 'empire') {
      if (L >= 1 && z > 1) chimney(c, X + 2 * z, top - z, st);
      if (L === 3) { const dw = 3 * z + 1; R(x, cx - (dw >> 1), peak - 2 * z, dw, 2 * z, S.wall); R(x, cx - (dw >> 1), peak - 2 * z, 1, 2 * z, S.acc); R(x, cx + (dw >> 1), peak - 2 * z, 1, 2 * z, S.acc); ell(x, cx, peak - 2 * z, (dw >> 1) + 1, z + 1, S.roof); P(x, cx - 1, peak - 3 * z, sh(S.roof, 1.3)); lantern(c, cx, peak - 3 * z - 1, st); peak -= 6 * z; }
    } else if (st === 'log') {
      if (L >= 1 && z > 1) { R(x, cx - 3 * z, by - 4 * z - 1, 6 * z, 1, S.roofD); tri(x, cx, by - 6 * z, 2 * z, 1, 3 * z, S.roof); R(x, cx - 3 * z, by - 4 * z, 1, 4 * z, S.wall); R(x, cx + 3 * z - 1, by - 4 * z, 1, 4 * z, S.wall); }
      chimney(c, X + w - 4 * z, top - z, st);
      if (L === 3) { const tw = 4 * z; R(x, cx - (tw >> 1), peak - 3 * z, tw, 3 * z, S.wall); for (let j = peak - 3 * z + 1; j < peak; j += 2) R(x, cx - (tw >> 1), j, tw, 1, sh(S.wall, .72)); R(x, cx - (tw >> 1) - 1, peak - 3 * z - 1, tw + 2, 1, S.roofD); R(x, cx - 1, peak - 2 * z, 2, z, '#28323c'); c.lights.push({ x: cx - 1, y: peak - 2 * z, w: 2, h: z }); peak -= 3 * z + 1; }
    } else if (st === 'merch') {
      chimney(c, X + 2 * z, top - z, st); if (L >= 1) chimney(c, X + w - 3 * z, top - z, st);
      if (L >= 2) { const mw = 6 * z; R(x, cx - (mw >> 1), peak - 2 * z, mw, 4 * z, S.up); if (z > 1) for (let i = cx - (mw >> 1) + 1; i < cx + (mw >> 1); i += 2) R(x, i, peak - 2 * z, 1, 4 * z, sh(S.up, .9)); winS(c, cx - (z >> 1) - 1, peak - z, st, 1); tri(x, cx, peak - 5 * z, 3 * z, 0, (mw >> 1) + z, S.roof); if (z > 1) { tri(x, cx, peak - 4 * z, 2 * z - 1, 0, (mw >> 1) - 1, S.trim); tri(x, cx, peak - 4 * z + 1, 2 * z - 2, 0, (mw >> 1) - 2, S.up); } peak -= 5 * z; }
      if (L === 3 && z > 1) { const bw = 8 * z, bx = cx - (bw >> 1), byy = by - fh; R(x, bx, byy, bw, 1, '#5a3a20'); for (let i = bx; i < bx + bw; i += 2) R(x, i, byy - 2 * z, 1, 2 * z, S.trim); R(x, bx, byy - 2 * z, bw, 1, S.trim); }
    } else if (st === 'nmod') {
      if (L >= 1) chimney(c, X + w - 4 * z, top - 3 * z, st);
      if (L >= 2) { const tw = 5 * z, tx = X - 2 * z, th = nf * fh + 3 * z; R(x, tx, by - th, tw, th, S.base); dith4(x, tx, by - th, tw, th, sh(S.base, 1.15)); R(x, tx + tw - z, by - th, z, th, sh(S.base, .75)); for (let f = 0; f < nf + 1; f++) winS(c, tx + (tw >> 1) - (z >> 1) - 1, by - th + 2 * z + f * fh, st, 1); const sp = roofS(c, tx, by - th, tw, st, 'steep'); R(x, tx + (tw >> 1), sp - 2 * z, 1, 2 * z, K.brassD); P(x, tx + (tw >> 1), sp - 2 * z - 1, S.acc); }
      if (L === 3) { const ex = X + w - 7 * z; R(x, ex, by - fh - 2 * z, 5 * z, fh + z, S.up); R(x, ex, by - fh - 2 * z, 5 * z, 1, S.trim); winS(c, ex + z, by - fh - z, st, 1); winS(c, ex + 3 * z, by - fh - z, st, 1); R(x, ex - 1, by - 2 * fh - z + 1, 5 * z + 2, z, S.roof); for (const lx of [X - z, X + w + z]) { R(x, lx, by - 4 * z, 1, 4 * z, '#24302e'); R(x, lx - 1, by - 5 * z, 3, z, '#f8d878'); c.glows.push([lx, by - 5 * z]); } }
    } else if (st === 'constr') {
      if (L >= 2) { const gx = X + w - 1, gh = nf * fh + 2 * z; R(x, gx, by - gh, 3 * z, gh, '#8ab0c8'); for (let j = by - gh + 2; j < by; j += 3) R(x, gx, j, 3 * z, 1, '#5a7a90'); R(x, gx, by - gh - 1, 3 * z, 1, S.trim); c.lights.push({ x: gx + 1, y: by - gh + 1, w: 3 * z - 2, h: gh - 2 }); }
      if (L >= 1 && z > 1) R(x, X, top + 1, w, 1, S.acc);
      if (L === 3) { const mx = X + RD(w * .7), mh = 12 * z; R(x, mx, peak - mh, 1, mh, '#4a4a4a'); for (let j = 0; j < mh; j += 3) { P(x, mx - 1, peak - j - 1, '#6a6a6a'); P(x, mx + 1, peak - j - 2, '#6a6a6a'); } line(x, mx, peak - mh, mx - 5 * z, peak, '#8a8a8a'); line(x, mx, peak - mh, mx + 5 * z, peak, '#8a8a8a'); P(x, mx, peak - mh - 1, '#f04030'); c.glows.push([mx, peak - mh - 1]); R(x, X + z, peak - 3 * z, 5 * z, 3 * z, S.acc); }
    }
    if (st === 'constr' || (L === 3 && (st === 'empire' || st === 'log'))) flagOn(c, st === 'constr' ? X + 2 * z : X + w - 3 * z, st === 'constr' ? top - z : top - z); else flagOn(c, cx, peak);
    return { X, w, top };
  }
  /* флигели: канцелярия (L) и гостиная для приёмов (R) */
  function wingPart(c, X, by, p, side) {
    const { x, z } = c, L = p.lvl, st = stOf(p), S = MST[st];
    const w = SZ.wing[L] * z, nf = L === 3 ? 2 : 1, fh = 4 * z + (L >= 2 ? 1 : 0);
    const b = body(c, X, by, w, nf, fh, st, { door: side === 'R' && L >= 1, tall: side === 'R' && (st === 'empire' || st === 'nmod') });
    const pk = roofS(c, X, b.top, w, st, st === 'nmod' && L < 2 ? 'gable' : null);
    if (side === 'L' && L >= 2 && st !== 'constr' && z > 1) { const cx = X + (w >> 1); ell(x, cx, b.top - z, z, z, '#f0ece0'); ring(x, cx, b.top - z, z, z, '#3a2a1a'); P(x, cx, b.top - z, '#1a1a1a'); }
    if (side === 'R' && L >= 2 && z > 1) { const vx = X + (w >> 1) - RD(1.5 * z); if (st === 'constr') { R(x, X - 1, b.top - 2 * z, w + 2, 1, '#4a4a4a'); for (let i = X; i < X + w; i += 3) R(x, i, b.top - 2 * z, 1, 2 * z, '#4a4a4a'); } else { R(x, vx, by - 3 * z, 3 * z, 3 * z, sh(S.wall, .9)); R(x, vx - 1, by - 3 * z - 1, 3 * z + 2, 1, S.roof); for (let i = vx; i < vx + 3 * z; i += 2) R(x, i, by - 2 * z, 1, 2 * z, S.trim); } }
    if (st === 'merch' || st === 'log') chimney(c, X + (side === 'L' ? 2 * z : w - 3 * z), b.top - z, st);
    return pk;
  }
  /* библиотека и кунсткамера: длинный корпус, на 3-м уровне - ярусная башенка с армиллярной сферой */
  function galleryPart(c, X, by, p) {
    const { x, z } = c, L = p.lvl, st = stOf(p), S = MST[st];
    const w = SZ.gallery[L] * z, fh = 5 * z + (L >= 2 ? z : 0);
    const b = body(c, X, by, w, 1, fh, st, { tall: st !== 'log', door: L >= 1 });
    let pk = roofS(c, X, b.top, w, st, st === 'nmod' ? 'steep' : st === 'constr' ? 'flat' : 'hip');
    if (L >= 2 && z > 1 && st !== 'constr') { const sw = RD(w * .4); R(x, X + RD(w * .3), pk - 1, sw, 2, '#9ab8c8'); for (let i = X + RD(w * .3); i < X + RD(w * .3) + sw; i += 3) P(x, i, pk - 1, '#4a5a68'); c.lights.push({ x: X + RD(w * .3), y: pk - 1, w: sw, h: 2 }); }
    if (L === 3) {
      const cx = X + (w >> 1);
      if (st === 'constr') { R(x, cx - 2 * z, pk - 4 * z, 4 * z, 4 * z, '#8ab0c8'); R(x, cx - 2 * z, pk - 4 * z, 4 * z, 1, S.trim); c.lights.push({ x: cx - 2 * z + 1, y: pk - 4 * z + 1, w: 4 * z - 2, h: 4 * z - 2 }); }
      else {
        const t1 = 4 * z, t2 = 3 * z; R(x, cx - (t1 >> 1), pk - 3 * z, t1, 3 * z, S.wall); R(x, cx + (t1 >> 1) - Math.max(1, z - 1), pk - 3 * z, Math.max(1, z - 1), 3 * z, sh(S.wall, .8)); R(x, cx - (t1 >> 1) - 1, pk - 3 * z - 1, t1 + 2, 1, S.trim);
        R(x, cx - (t2 >> 1), pk - 5 * z - 1, t2, 2 * z, S.wall); R(x, cx - (t2 >> 1) - 1, pk - 5 * z - 2, t2 + 2, 1, S.trim); if (z > 1) { P(x, cx, pk - 2 * z, '#28323c'); P(x, cx, pk - 4 * z - 1, '#28323c'); }
        ell(x, cx, pk - 6 * z - 1, Math.max(1, z - 1), Math.max(1, z - 1), S.roof); const sy = pk - 7 * z - 2; ring(x, cx, sy, z + 1, z + 1, K.brass); P(x, cx, sy, K.brassL); line(x, cx - z - 1, sy + 1, cx + z + 1, sy - 1, K.brass);
      }
    }
    return pk;
  }
  /* башня с маяком */
  function towerPart(c, X, by, p) {
    const { x, z } = c, L = p.lvl, st = stOf(p), S = MST[st];
    let h = SZ.towerH[L] * z; if (c.thumb) h = Math.min(h, [8, 9, 10, 11][L]);
    if (L === 0) { const cx = X + z; R(x, cx, by - h, 1, h, '#4a3420'); line(x, cx, by - h + 2 * z, cx - 2 * z, by, '#4a3420'); line(x, cx, by - h + 2 * z, cx + 2 * z, by, '#4a3420'); lantern(c, cx, by - h, 'log'); return by - h; }
    const w = SZ.tower[L] * z, cx = X + (w >> 1);
    if (st === 'constr') {
      for (let j = 0; j < h; j++) { const hw = RD((w / 2) * (1 - j / h * .6)); P(x, cx - hw, by - j, '#4a4a4a'); P(x, cx + hw, by - j, '#4a4a4a'); if (j % (2 * z) === 0) line(x, cx - hw, by - j, cx + hw, by - j - 2 * z, '#6a6a6a'); }
      lantern(c, cx, by - h, st); const ay = by - h - 4 * z; R(x, cx, ay - 4 * z, 1, 4 * z, '#4a4a4a'); P(x, cx, ay - 4 * z - 1, '#f04030'); c.glows.push([cx, ay - 4 * z - 1]); return ay - 4 * z;
    }
    for (let j = 0; j < h; j++) { const hw = RD((w / 2) * (1 - j / h * .25)), col = st === 'log' ? S.wall : st === 'empire' ? (((j / (3 * z)) | 0) % 3 === 2 ? S.wall : '#f2eee4') : st === 'merch' ? '#9a4a36' : S.base; R(x, cx - hw, by - j, hw * 2 + 1, 1, col); R(x, cx + RD(hw * .4), by - j, hw - RD(hw * .4) + 1, 1, sh(col, .8)); if (st === 'log' && j % Math.max(2, z) === 0) R(x, cx - hw, by - j, hw * 2 + 1, 1, sh(col, .74)); if (st === 'merch' && z > 1 && j % 3 === 0) R(x, cx - hw, by - j, hw * 2 + 1, 1, '#7a3a2a'); if (st === 'nmod' && z > 1 && j % 4 === 0) for (let i = -hw + (j & 4 ? 0 : 2); i < hw; i += 4) P(x, cx + i, by - j, sh(col, 1.2)); }
    for (let k = 1; k <= L; k++) { const wy = by - RD(h * k / (L + 1)); R(x, cx - (z >> 1), wy, Math.max(1, z - 1), z + 1, '#28323c'); c.lights.push({ x: cx - (z >> 1), y: wy, w: Math.max(1, z - 1), h: z + 1 }); }
    if (L >= 2) { const gw = RD(w * .6) + z; R(x, cx - gw, by - h, gw * 2 + 1, 1, '#2a2a2a'); if (z > 1) for (let i = -gw; i <= gw; i += 2) P(x, cx + i, by - h - 1, '#2a2a2a'); R(x, cx - gw, by - h - 2, gw * 2 + 1, 1, '#2a2a2a'); }
    lantern(c, cx, by - h - (L >= 2 ? 2 : 0), st);
    return by - h - 6 * z;
  }
  /* ворота и батарея: стена по краю площадки, ворота над лестницей, пушки */
  function gatePart(c, x0, x1, pY, gx, p) {
    const { x, z } = c, L = p ? p.lvl : -1, st = p ? stOf(p) : 'log', S = MST[st];
    if (L < 0) { for (let i = x0; i < x1; i += 3 * z) R(x, i, pY - z, 1, 2 * z, '#5a4028'); R(x, x0, pY - z, x1 - x0, 1, '#6a4a2c'); return; }
    const wh = (L >= 2 ? 3 : 2) * z, wy = pY + z - wh;
    if (st === 'log') { for (let i = x0; i < x1; i += Math.max(2, z)) { const h = wh + (i % 3 ? 0 : 1); R(x, i, pY + z - h, Math.max(1, z - 1), h, '#7a5a3a'); P(x, i, pY + z - h - 1, '#9a7a50'); } }
    else { R(x, x0, wy, x1 - x0, wh, S.base); R(x, x0, wy, x1 - x0, 1, sh(S.base, 1.15)); if (z > 1) for (let i = x0 + (L >= 2 ? 0 : 1); i < x1; i += 2 * z) R(x, i, wy - z, z, z, st === 'constr' ? S.wall : S.base); if (st === 'merch') for (let j = wy + 1; j < pY + z; j += 2) R(x, x0, j, x1 - x0, 1, '#8a4a3a'); }
    // ворота
    const gw = 4 * z, gh = wh + 3 * z, gX = gx - (gw >> 1);
    const gc = st === 'log' ? '#8a6440' : st === 'empire' ? MST.empire.wall : st === 'merch' ? '#a84a38' : st === 'nmod' ? '#5a5a62' : '#c8c6be';
    R(x, gX - z, pY + z - gh, gw + 2 * z, gh, gc); R(x, gX, pY + z - gh + 2 * z, gw, gh - 2 * z, '#1a140e'); R(x, gX - z, pY + z - gh, gw + 2 * z, 1, sh(gc, 1.2));
    if (st === 'log') { tri(x, gx, pY + z - gh - 2 * z, 2 * z, 1, (gw >> 1) + z + 1, MST.log.roof); }
    else if (st === 'empire' || st === 'nmod') { ell(x, gx, pY + z - gh, (gw >> 1) + z, z, gc); if (z > 1 && L >= 2) { R(x, gx - 1, pY + z - gh - 3, 3, 3, K.gold); P(x, gx, pY + z - gh - 2, '#5a3a08'); P(x, gx - 2, pY + z - gh - 3, K.gold); P(x, gx + 2, pY + z - gh - 3, K.gold); } }
    else if (st === 'constr') { P(x, gx, pY + z - gh + z, '#c82820'); P(x, gx - 1, pY + z - gh + z, '#c82820'); P(x, gx + 1, pY + z - gh + z, '#c82820'); P(x, gx, pY + z - gh + z - 1, '#c82820'); }
    else { tri(x, gx, pY + z - gh - z, z, 0, (gw >> 1) + z, MST.merch.roof); }
    // батарея
    const nc = [0, 2, 3, 4][L];
    for (let k = 0; k < nc; k++) { const bx = x1 - 3 * z - k * 6 * z; if (bx < gx + 4 * z) break; R(x, bx - 2 * z, pY - z, 3 * z, z, '#22242a'); R(x, bx + z, pY - z, 2 * z, Math.max(1, z - 1), '#22242a'); ell(x, bx - z, pY, z, z, '#5a3a20'); if (L === 3 && z > 1) P(x, bx - 2 * z, pY - z - 1, '#3a3a3a'); }
    if (L === 3 && z > 1) { R(x, x0 + 2 * z, pY - 4 * z, 3 * z, 4 * z, st === 'log' ? '#8a6440' : '#e8e0d0'); for (let i = 0; i < 3 * z; i += 2) R(x, x0 + 2 * z + i, pY - 4 * z, 1, 4 * z, '#2a2a2a'); tri(x, x0 + 3 * z + 1, pY - 6 * z, 2 * z, 0, 2 * z, '#3a3a3a'); }
  }
  /* сад и огород на уступе */
  function gardenPart(c, X, Y, w, p) {
    const { x, z } = c, L = p.lvl, st = stOf(p);
    R(x, X, Y - z, w, z + 1, '#4a5a2a');
    const beds = Math.max(2, RD(w / (4 * z)));
    for (let k = 0; k < beds; k++) { const bx = X + z + RD(k * (w - 2 * z) / beds); R(x, bx, Y - z, 3 * z - 1, Math.max(1, z - 1), '#5a4028'); for (let i = 0; i < 3 * z - 1; i += 2) P(x, bx + i, Y - z - 1, k & 1 ? '#6a9a3a' : '#8ab048'); }
    const fc = st === 'log' ? '#8a6a40' : st === 'constr' ? '#6a6a6a' : st === 'merch' ? '#3a6a9a' : '#f0ece0';
    for (let i = X; i < X + w; i += 2) P(x, i, Y - z - 1 - (i % 4 === 0 ? 1 : 0), fc); R(x, X, Y - z - 1, w, 1, fc);
    if (L >= 1) for (let k = 0; k < 2 + L; k++) { const bx = X + RD((k + .5) * w / (2 + L)); ell(x, bx, Y - 2 * z - 1, z, z, '#3a6a2a'); P(x, bx - 1, Y - 2 * z - 1, '#c82838'); P(x, bx + 1, Y - 2 * z, '#c82838'); }
    if (L >= 2) for (let k = 0; k < 2; k++) { const tx = X + (k ? w - 3 * z : 2 * z); R(x, tx, Y - 6 * z, 1, 5 * z, '#5a3a20'); ell(x, tx, Y - 6 * z, 2 * z, 2 * z, '#3a7a2a'); ell(x, tx - 1, Y - 6 * z - 1, z, z, '#5a9a3a'); P(x, tx + 1, Y - 6 * z, '#e83a2a'); P(x, tx - z, Y - 5 * z, '#e83a2a'); }
    if (L === 3) { const gx = X + RD(w * .45), gw = 5 * z, gh = 3 * z; R(x, gx, Y - z - gh, gw, gh, '#a8c8d8'); for (let i = gx; i < gx + gw; i += 2) R(x, i, Y - z - gh, 1, gh, '#e8f0f4'); tri(x, gx + (gw >> 1), Y - z - gh - z - 1, z + 1, 0, (gw >> 1) + 1, '#c8dce8'); c.lights.push({ x: gx + 1, y: Y - z - gh + 1, w: gw - 2, h: gh - 1, k: 'dim' }); }
  }
  /* пристань правителя */
  function calmSea(x, X, Y, w, h, cols, seed = 1) {
    bands(x, X, Y, w, h, cols); const n = RD(w * h / 200);
    for (let i = 0; i < n; i++) { const yy = Y + 1 + RD(hash(i, seed) * (h - 2)), d = (yy - Y) / h, xx = X + RD(hash(i, seed + 1) * w); R(x, xx, yy, 2 + RD(d * 5), 1, d < .25 ? mix(K.seaL, K.foam, .4) : mix(K.seaL, cols[cols.length - 1], .35 + d * .4)); }
  }
  /* пристань правителя у подножия скалы: Xr - правый край (низ лестницы), Y - настил */
  function pierPart(c, Xr, Y, p) {
    const { x, z } = c, L = p.lvl, st = stOf(p), len = [10, 14, 18, 22][L] * z, X = Xr - len, wood = st === 'constr' ? '#8a8880' : '#8a6a44';
    for (let i = 0; i < len; i += 3 * z) R(x, X + i, Y, Math.max(1, z - 1), 3 * z, '#3a2a1a');
    R(x, X, Y - 1, len, Math.max(1, z - 1) + 1, wood); R(x, X, Y - 1, len, 1, st === 'constr' ? '#b8b6ae' : '#b08a5a'); if (z > 1) for (let i = X + 2; i < X + len; i += 4) P(x, i, Y, sh(wood, .7));
    if (L >= 1) baidarkaAt(x, X + 2 * z, Y + 3 * z, 6 * z + 2, 0);
    if (L >= 2) { const sx = X + z; R(x, sx, Y - 4 * z, 6 * z, 4 * z - 1, st === 'empire' ? MST.empire.wall : st === 'constr' ? '#dedcd4' : st === 'merch' ? '#8e5e3a' : '#8a6440'); if (z > 1 && st === 'log') for (let j = Y - 4 * z + 1; j < Y - 1; j += 2) R(x, sx, j, 6 * z, 1, '#6a4a2c'); tri(x, sx + 3 * z, Y - 6 * z, 2 * z, 0, 3 * z + 1, MST[st].roof); R(x, sx + 2 * z, Y - 3 * z, 2 * z, 3 * z - 1, '#2a1a10'); }
    if (L === 3) { if (c.era >= 3 || st === 'constr' || st === 'nmod') steamer(x, X + 9 * z, Y + 3 * z, z * .3, c.flag, 3, false); else shipSail(x, X + 9 * z, Y + 3 * z, z * .28, c.flag, 'sloop', 3); R(x, X + len - 2, Y - 5 * z, 1, 5 * z, '#2a2a2a'); R(x, X + len - 3, Y - 6 * z, 3, z, '#f8d878'); c.glows.push([X + len - 2, Y - 6 * z]); }
  }
  /* скала Кекур с уступом для сада (левая сторона) */
  function rockK(c, L0, R0, pY, sY, gx0) {
    const { x, z, W } = c, col = '#5e625c', pts = [[L0, pY], [R0, pY], [R0 + 2 * z, pY + 4 * z], [R0 + 5 * z, sY - 3 * z], [R0 + 9 * z, sY + z], [gx0 - 4 * z, sY + z], [gx0 - z, pY + 9 * z], [gx0, pY + 7 * z], [L0 - z, pY + 7 * z], [L0 - 2 * z, pY + 3 * z]];
    poly(x, pts, col);
    bayer(x, L0 - 2 * z, pY, R0 - L0 + 12 * z, sY - pY + z, sh(col, .74), (i, j) => (i - (R0 - L0) * .55) / ((R0 - L0) * .5) * .8);
    for (let j = pY + 2; j < sY; j += 2 + RD(hash(j, 5) * 3)) { const a = L0 + RD(hash(j, 6) * (R0 - L0)); R(x, a, j, 3 + RD(hash(j, 7) * 8 * z), 1, sh(col, .62)); if (hash(j, 8) < .4) R(x, a + 2, j - 1, 2 + z, 1, mix(col, '#ffffff', .18)); }
    for (let i = 0; i < (R0 - L0) / (2 * z); i++) { const bx = L0 - 2 * z + RD(hash(i, 9) * (R0 - L0 + 10 * z)), byy = pY + 3 * z + RD(hash(i, 10) * (sY - pY - 4 * z)); if (hash(i, 11) < .5) spruce(x, bx, byy, 2 * z + RD(hash(i, 12) * 3 * z), K.sp2, K.sp0); else ell(x, bx, byy, z, Math.max(1, z - 1), '#3a5a2a'); }
    R(x, L0, pY, R0 - L0, Math.max(1, z - 1), '#6a7a3a'); R(x, L0, pY, R0 - L0, 1, '#8a9a48');
  }
  function manorBg(c) {
    const { x, z, W, H, hy, sY, ev, era } = c;
    bands(x, 0, 0, W, hy, ev ? SKYE : SKY);
    if (!ev) { cloud(x, RD(W * .18), RD(hy * .25), 4 * z); cloud(x, RD(W * .72), RD(hy * .15), 3 * z); }
    ridge(x, 0, W, hy - 2 * z, 12 * z, 17, '#5a6a7c', K.snowS, .45);
    volcano(x, RD(W * .1), hy, 30 * z, 9 * z, '#7a8898');
    ridge(x, 0, W, hy, 4 * z, 18, K.sp1, null); for (let i = 0; i < W; i += 2 * z) spruce(x, i, hy + 1, 2 * z + RD(hash(i, 4) * 2 * z), K.sp2, K.sp0);
    calmSea(x, 0, hy + 1, W, H - hy - 1, [K.sea3, K.sea2, K.sea1, K.sea0], 11);
    // город на дальнем берегу
    const n = [3, 5, 6, 8, 9, 8, 9][era];
    for (let k = 0; k < n; k++) { const hx = RD(W * .78) + k * 4 * z - RD(n * 2 * z), hw = 3 * z; if (hx + hw > W) continue; R(x, hx, hy - z, hw - 1, z + 1, era >= 3 && k % 3 === 0 ? '#c8c0a8' : K.logD); R(x, hx - 1, hy - z - 1, hw + 1, 1, K.tesD); }
    if (era >= 1) { const ch = RD(W * .78) - n * 2 * z - 3 * z; R(x, ch, hy - 3 * z, 2 * z, 3 * z + 1, '#d8c8a0'); R(x, ch + (z >> 1), hy - 5 * z, z, 2 * z, '#d8c8a0'); P(x, ch + (z >> 1), hy - 5 * z - 1, '#3a6a5a'); P(x, ch + z, hy - 5 * z - 1, '#3a6a5a'); }
    if (era >= 3) { const fx = RD(W * .9); R(x, fx, hy - 6 * z, z, 6 * z, '#4a3a34'); c.smokes.push([fx, hy - 6 * z - 1]); }
    const sx = RD(W * .82), sy = sY - 6 * z;
    if (era >= 3) steamer(x, sx, sy, z * .45, c.flag, 2, false); else shipSail(x, sx, sy, z * .4, c.flag, era === 0 ? 'sloop' : 'brig', 2);
    if (era >= 1) shipSail(x, RD(W * .06), hy + 4 * z, z * .22, era >= 3 ? 'us' : 'rac', 'sloop', 0);
  }
  /* вечер: синие сумерки, жёлтые окна, луч маяка */
  function evening(c) {
    const { x, W, H, hy, z } = c;
    x.globalCompositeOperation = 'multiply'; R(x, 0, 0, W, H, '#6a6a9a'); x.globalCompositeOperation = 'source-over';
    for (let i = 0; i < W / 7; i++) P(x, hash(i, 1) * W, hash(i, 2) * hy * .45, i % 3 ? '#c8c8e8' : '#f8f4ff');
    const bs = c.beams.slice().sort((a, b) => a[1] - b[1]);
    for (const [bx, by] of bs) {
      const L = Math.min(W * .42, 70 * z);
      if (bx === bs[0][0] && by === bs[0][1]) { bayer(x, bx - L, by - L * .1, L, L * .2, '#f8f0b8', (i, j) => { const d = 1 - i / L, sp = d * L * .1 + 1; return Math.abs(j - L * .1) < sp ? .45 * (.15 + i / L * .85) * (1 - Math.abs(j - L * .1) / sp) : 0; }); bayer(x, bx + 1, by - L * .04, L * .3, L * .08, '#f8f0b8', (i, j) => { const sp = i * .12 + 1; return Math.abs(j - L * .04) < sp ? .35 * (1 - i / (L * .3)) : 0; }); }
      glow(x, bx, by, 3 + z, 2 + z, '#f8e8a0', 0); P(x, bx, by, '#ffffff');
    }
    for (const L of c.lights) {
      if (L.k === 'dim') { dith(x, L.x, L.y, L.w, L.h, '#e8c060'); continue; }
      R(x, L.x, L.y, L.w, L.h, '#e8a840'); if (L.w > 1 && L.h > 2) R(x, L.x, L.y + 1, L.w - 1, L.h - 2, '#f8d878');
      if (L.k === 'cross' && L.w > 2) { R(x, L.x, L.y + (L.h >> 1), L.w, 1, L.col); R(x, L.x + (L.w >> 1), L.y, 1, L.h, L.col); }
      if (L.k === 'rib') for (let i = L.x + 3; i < L.x + L.w; i += 4) R(x, i, L.y, 1, L.h, '#8a7a5a');
      if (z > 1) dith(x, L.x - 1, L.y + L.h, L.w + 2, 1, '#a88848');
    }
    for (const [gx, gy] of c.glows) { glow(x, gx, gy, 2 + c.z, 1 + c.z, '#c89848', (gx + gy) & 1); P(x, gx, gy, '#fff0b0'); }
  }
  /* сцена: m = { main, wingL, wingR, gallery, garden, gate, tower, pier }, каждая часть null или { lvl 0..3, style } */
  function manor(m, W = 320, H = 160, era = 0, flagKind = 'rac', ev = false) {
    m = m || {}; W = RD(W) || 320; H = RD(H) || 160; era = clamp(era | 0, 0, 6);
    const flag = typeof flagKind === 'string' && /^(rac|ru|us|br|red|white|dom|free|corp|auto|andr|hbc)$/.test(flagKind) ? flagKind : 'rac';
    const M = {}; for (const k of MPARTS) M[k] = m[k] ? { lvl: clamp(m[k].lvl | 0, 0, 3), style: stOf(m[k]) } : null;
    return memo(`a2mn|${JSON.stringify(M)}|${W}|${H}|${era}|${flag}|${ev ? 1 : 0}`, () => {
      const [cnv, x] = cv(W, H), z = clamp(Math.floor(Math.min(W / 100, H / 50)), 1, 3);
      const sY = H - 6 * z, pY = sY - 17 * z, hy = pY - 10 * z;
      const c = { x, z, W, H, era, ev: !!ev, flag, lights: [], glows: [], beams: [], smokes: [], hy, sY, pY };
      manorBg(c);
      const mw = SZ.main[M.main ? M.main.lvl : 0] * z;
      const wl = M.wingL ? SZ.wing[M.wingL.lvl] * z : 0, wr = M.wingR ? SZ.wing[M.wingR.lvl] * z : 0;
      const gw = M.gallery ? SZ.gallery[M.gallery.lvl] * z : 0, tw = M.tower ? SZ.tower[M.tower.lvl] * z : 0;
      const rWL = -(mw >> 1) - wl, rG = rWL - gw - (gw ? z : 0), rWR = mw >> 1, rT = rWR + wr + (tw ? 2 * z : 0);
      const rL0 = Math.min(rG, -16 * z) - 3 * z, rR0 = Math.max(rT + tw, 16 * z) + 3 * z, rgx = rL0 - 16 * z, span = rR0 + 12 * z - rgx;
      const cx = Math.max(z, RD((W - span) / 2)) - rgx;
      const xWL = cx + rWL, xG = cx + rG, xWR = cx + rWR, xT = cx + rT, L0 = cx + rL0, R0 = cx + rR0, gx0 = Math.max(z, cx + rgx);
      rockK(c, L0, R0, pY, sY, gx0);
      // лестница от ворот к пристани
      const gateX = xWL + (wl >> 1) - (M.wingL ? 0 : 6 * z), stx = R0 + 6 * z;
      for (let k = 0; k <= 10 * z; k++) { const t = k / (10 * z), sx = RD(gateX + (stx - gateX) * t), syy = RD(pY + z + (sY - pY - z) * t); R(x, sx, syy, 2 * z, 1, k & 1 ? '#8a6a44' : '#6a4a2c'); if (z > 1 && k % 3 === 0) R(x, sx, syy - 2, 1, 2, '#4a3420'); }
      if (M.garden) gardenPart(c, gx0, pY + 7 * z, L0 - gx0 - z, M.garden);
      if (M.gallery) galleryPart(c, xG, pY, M.gallery);
      if (M.wingL) wingPart(c, xWL, pY, M.wingL, 'L');
      if (M.wingR) wingPart(c, xWR, pY, M.wingR, 'R');
      if (M.tower) towerPart(c, xT, pY, M.tower);
      if (M.main) mainPart(c, cx, pY, M.main);
      else { for (let i = cx - (mw >> 1); i <= cx + (mw >> 1); i += 3 * z) { R(x, i, pY - 2 * z, 1, 2 * z, '#6a4a2a'); P(x, i, pY - 2 * z - 1, '#d02020'); } tri(x, cx - 3 * z, pY - 4 * z, 4 * z, 0, 3 * z, '#d8d0bc'); R(x, cx - 4 * z, pY - 1, 2 * z, 1, '#3a3026'); flagOn(c, cx + 4 * z, pY); }
      gatePart(c, L0, R0, pY, gateX, M.gate);
      calmSea(x, 0, sY + 1, W, H - sY - 1, [K.sea2, K.sea1, K.sea0], 13);
      for (let i = 0; i < W; i += 2 * z) if (hash(i, 31) < .5) R(x, i, sY + 1, z + 1, 1, K.foam);
      if (M.pier) pierPart(c, stx + 2 * z, sY + 2 * z, M.pier);
      for (const [sx, sy] of c.smokes) for (let k = 0; k < 3; k++) { const r = Math.max(1, RD((k + 1) * z * .6)); dith(x, sx - r + k * z, sy - k * 2 * z - r, r * 2 + 1, r * 2, ev ? '#8a8aa0' : '#c8ccd0', k & 1); }
      if (c.ev) evening(c);
      frame1(x, W, H, '#1a140e');
      return cnv;
    });
  }
  /* значок части дома 24×18 для меню достроек */
  function manorThumb(part, style, lvl) {
    lvl = clamp(lvl | 0, 0, 3); style = MST[style] ? style : 'log'; part = MPARTS.includes(part) ? part : 'main';
    return memo(`a2mt|${part}|${style}|${lvl}`, () => {
      const [cnv, x] = cv(24, 18), p = { lvl, style };
      const c = { x, z: 1, W: 24, H: 18, era: 2, ev: false, flag: 'rac', lights: [], glows: [], beams: [], smokes: [], thumb: true };
      bands(x, 0, 0, 24, 15, ['#8ea4b4', '#a0b4c2', '#b4c4d0']); R(x, 0, 15, 24, 3, '#5e625c'); R(x, 0, 15, 24, 1, '#8a9a48'); dith(x, 0, 17, 24, 1, '#4a4e48');
      if (part === 'main') mainPart(c, 12, 16, { lvl: Math.min(lvl, 3), style });
      else if (part === 'wingL' || part === 'wingR') { const w = SZ.wing[lvl]; wingPart(c, 12 - (w >> 1), 16, p, part === 'wingL' ? 'L' : 'R'); }
      else if (part === 'gallery') { const w = SZ.gallery[lvl]; galleryPart(c, 12 - (w >> 1), 16, p); }
      else if (part === 'tower') towerPart(c, 12 - (SZ.tower[lvl] >> 1), 17, p);
      else if (part === 'garden') { R(x, 0, 12, 24, 6, '#4a5a2a'); gardenPart(c, 1, 16, 22, p); }
      else if (part === 'gate') gatePart(c, 0, 24, 15, 8, p);
      else if (part === 'pier') { R(x, 0, 10, 24, 8, K.sea2); for (let i = 0; i < 24; i += 3) P(x, i + (i & 1), 13, K.seaL); R(x, 20, 4, 4, 8, '#5e625c'); pierPart(c, 23, 12, p); }
      for (const [sx, sy] of c.smokes) P(x, sx, sy - 1, '#c8ccd0');
      frame1(x, 24, 18, '#2a1406');
      return cnv;
    });
  }

  /* ================= ТЕКСТУРЫ СЕМИ ЭПОХ (64×64, dataURL для CSS) ================= */
  /* средняя яркость базовых ART.tex: подгоняем к ней, чтобы читаемость текста не менялась от эпохи к эпохе */
  const TEXLUM = { wood: 81.9, dark: 47.1, parch: 213.4, blue: 48.8 };
  function normLum(x, target, W = 64, H = 64) {
    const d = x.getImageData(0, 0, W, H), p = d.data; let s = 0;
    for (let i = 0; i < p.length; i += 4) s += .299 * p[i] + .587 * p[i + 1] + .114 * p[i + 2];
    const f = clamp(target / (s / (p.length / 4)), .6, 1.6);
    if (Math.abs(f - 1) > .005) { for (let i = 0; i < p.length; i += 4) { p[i] = clamp(RD(p[i] * f), 0, 255); p[i + 1] = clamp(RD(p[i + 1] * f), 0, 255); p[i + 2] = clamp(RD(p[i + 2] * f), 0, 255); } x.putImageData(d, 0, 0); }
  }
  const grainRow = (b, v) => hex(b[0] + v, b[1] + v * .85, b[2] + v * .7);
  /* дерево и тёмное дерево по эпохам */
  function woodTex(x, r, era, dv) {
    const B = [[0x6a, 0x4c, 0x30], [0x6a, 0x40, 0x2e], [0x2c, 0x56, 0x38], [0x5e, 0x2e, 0x34], [0x58, 0x60, 0x50], [0x76, 0x68, 0x4a], [0x6a, 0x62, 0x56]][era];
    const base = dv ? B.map(v => v * .62) : B;
    if (era === 2) {   // зелёное сукно: мелкое плетение
      R(x, 0, 0, 64, 64, grainRow(base, 0));
      for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) if (((i + j) & 3) === 0) P(x, i, j, grainRow(base, 10)); else if (((i - j) & 3) === 2) P(x, i, j, grainRow(base, -9));
      for (let i = 0; i < 90; i++) P(x, r() * 64, r() * 64, grainRow(base, (r() - .5) * 30));
      return;
    }
    const bh = era === 0 ? 16 : era === 5 ? 64 : 8;
    for (let y = 0; y < 64; y++) { const v = Math.sin(y * (era === 1 ? .55 : .9) + Math.sin(y * .23) * 3) * (era === 0 ? 11 : 6) + (r() - .5) * (era === 0 ? 10 : 4); R(x, 0, y, 64, 1, grainRow(base, v)); }
    const dk = grainRow(base, -24), lt = grainRow(base, 16);
    for (let i = 0; i < (era === 0 ? 50 : 30); i++) { const y = r() * 64 | 0, x0 = r() * 64 | 0, l = 4 + (r() * 14 | 0); R(x, x0, y, l, 1, dk); if (x0 + l > 64) R(x, 0, y, x0 + l - 64, 1, dk); }
    for (let i = 0; i < 20; i++) { const y = r() * 64 | 0, x0 = r() * 64 | 0; R(x, x0, y, 3 + (r() * 8 | 0), 1, lt); }
    if (bh < 64) for (let y = bh - 1; y < 64; y += bh) { R(x, 0, y, 64, 1, grainRow(base, -40)); R(x, 0, y + 1 < 64 ? y + 1 : 0, 64, 1, grainRow(base, 10)); }
    if (era === 0) { for (const [nx, ny] of [[6, 4], [38, 4], [22, 20], [54, 20], [6, 36], [38, 36], [22, 52], [54, 52]]) { P(x, nx, ny + 2, '#2a2420'); P(x, nx + 1, ny + 2, '#4a4038'); } for (let k = 0; k < 2; k++) { const kx = 12 + (r() * 40 | 0), ky = 6 + (r() * 52 | 0); ell(x, kx, ky, 3, 1, grainRow(base, -34)); P(x, kx - 1, ky, grainRow(base, -50)); } }
    if (era === 1 && !dv) for (const [bx, by] of [[4, 3], [36, 3], [20, 35], [52, 35]]) { P(x, bx, by, '#f8e8a0'); P(x, bx + 1, by, '#d0a040'); P(x, bx, by + 1, '#a07020'); P(x, bx + 1, by + 1, '#6a4a10'); }
    if (era === 3) for (let j = 4; j < 64; j += 16) for (let i = (j & 16) ? 8 : 0; i < 64; i += 16) { const c0 = grainRow(base, 12); P(x, i, j, c0); P(x, i - 1, j + 1, c0); P(x, i + 1, j + 1, c0); P(x, i, j + 2, c0); }
    if (era === 4) { for (let i = 0; i < 64; i += 16) R(x, i, 0, 1, 64, grainRow(base, -18)); if (!dv) for (const [bx, by] of [[8, 8], [40, 40]]) { P(x, bx, by, '#c87a4a'); P(x, bx + 1, by + 1, '#7a4a2a'); } }
    if (era === 5) { for (let k = 0; k < 4; k++) { const sx = r() * 56, sy = r() * 56; dith(x, sx, sy, 8, 6, grainRow(base, -18), k & 1); } for (let i = 0; i < 64; i += 21) R(x, 0, i, 64, 1, grainRow(base, -16)); }
    if (era === 6) for (let k = -64; k < 64; k += 32) for (let j = 0; j < 64; j++) { const i = k + j; if (i >= 0 && i < 64) { P(x, i, j, grainRow(base, dv ? -10 : 14)); if (i + 1 < 64) P(x, i + 1, j, grainRow(base, dv ? -10 : 14)); } }
  }
  function parchTex(x, r, era) {
    const base = ['#d8d2bc', '#eeeadc', '#ece4c8', '#eadcb4', '#dcdcc8', '#e4d494', '#ece2c4'][era];
    R(x, 0, 0, 64, 64, base);
    const fib = (n, a, b) => { for (let i = 0; i < n; i++) P(x, r() * 64, r() * 64, r() < .5 ? a : b); };
    if (era === 0) {
      fib(260, sh(base, .94), mix(base, '#ffffff', .25));
      for (let i = 0; i < 50; i++) { const x0 = r() * 64, y0 = r() * 64, a = r() * Math.PI, l = 2 + r() * 4; line(x, x0, y0, x0 + Math.cos(a) * l, y0 + Math.sin(a) * l, r() < .5 ? sh(base, .9) : mix(base, '#ffffff', .2)); }
      for (let k = 0; k < 2; k++) { const bx = 10 + r() * 44, by = 10 + r() * 44; ell(x, bx, by, 2, 1, '#6a6a7a'); P(x, bx + 2, by + 1, '#6a6a7a'); P(x, bx - 2, by + 2, '#8a8a96'); dith(x, bx - 4, by - 3, 8, 6, sh(base, .9)); }
    } else if (era === 1) {
      fib(140, sh(base, .97), '#f8f6f0');
      for (const a of [.3, 1.2, 2.1]) for (let t = 0; t < 90; t++) { const px = 32 + Math.cos(a) * (t - 45), py = 32 + Math.sin(a) * (t - 45); if (px >= 0 && px < 64 && py >= 0 && py < 64 && (t & 1)) P(x, px, py, '#c8d0d8'); }
    } else if (era === 2) {
      fib(120, sh(base, .97), '#f6f0dc');
      for (let y = 7; y < 64; y += 8) R(x, 0, y, 64, 1, '#c8ccd4'); R(x, 5, 0, 1, 64, '#e0b0a8');
    } else if (era === 3) {
      fib(160, sh(base, .95), '#f4ead0');
      for (let y = 3; y < 64; y += 4) for (let i = (y & 4) ? 2 : 0; i < 64; i += 4) P(x, i, y, sh(base, .95));
    } else if (era === 4) {
      fib(160, sh(base, .95), '#e8e8dc'); for (let i = 0; i < 18; i++) { const x0 = r() * 64, y0 = r() * 64; R(x, x0, y0, 3, 1, '#c8b8d0'); }
      for (let y = 15; y < 64; y += 16) dith(x, 0, y, 64, 1, '#c8ccbc');
    } else if (era === 5) {
      for (let i = 0; i < 64; i++) R(x, 0, i, 64, 1, sh(base, 1 - hash(i, 7) * .05));
      fib(300, sh(base, .9), mix(base, '#ffffff', .2)); for (let i = 0; i < 40; i++) { const x0 = r() * 64, y0 = r() * 64; R(x, x0, y0, 1, 2 + r() * 3, '#a89060'); }
      ring(x, 44, 18, 9, 7, '#c8a0a0'); ring(x, 44, 18, 7, 5, '#d0aca8'); dith(x, 36, 14, 16, 8, '#d8b4a8');
    } else {
      fib(140, sh(base, .96), '#f8f0dc');
      for (let k = -64; k < 64; k += 32) for (let j = 0; j < 64; j++) { const i = k + j; if (i >= 0 && i < 64) P(x, i, j, (k & 32) ? '#e8c4b0' : '#d8d0c0'); }
    }
  }
  function blueTex(x, r, era) {
    const base = ['#2a3a4a', '#243258', '#1e3a2e', '#4a1a22', '#2e3e3a', '#3a3a3e', '#2a2a2e'][era], lt = mix(base, '#c8d0e8', .2), dk = sh(base, .72);
    R(x, 0, 0, 64, 64, base);
    for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) { const hz = ((i >> 1) + (j >> 1)) & 1, cc = hz ? ((j & 1) ? base : lt) : ((i & 1) ? dk : base); if (cc !== base && (era !== 5 || hash(i, j) < .6)) P(x, i, j, cc); }
    if (era === 0) for (let k = 0; k < 5; k++) dith(x, 0, r() * 64, 64, 1 + (r() * 2 | 0), mix(base, '#6a8aa0', .35), k & 1);
    if (era === 1) for (let k = 0; k < 4; k++) R(x, 0, r() * 64 | 0, 64, 1, mix(base, '#5a70d0', .25));
    if (era === 4) for (let i = 0; i < 64; i++) P(x, i, 32 + RD(Math.sin(i / 64 * Math.PI * 2) * 4), '#6a5a7a');
    if (era === 6) for (let k = -64; k < 64; k += 32) for (let j = 0; j < 64; j++) { const i = k + j; if (i >= 0 && i < 64) P(x, i, j, '#6a2020'); }
  }
  function tex(kind = 'wood', era = 0) {
    era = clamp(era | 0, 0, 6); if (!TEXLUM[kind]) kind = 'wood';
    return memo(`a2tx|${kind}|${era}`, () => {
      const [c, x] = cv(64, 64), r = rng(kind.length * 131 + era * 17 + 3);
      if (kind === 'wood' || kind === 'dark') woodTex(x, r, era, kind === 'dark');
      else if (kind === 'parch') parchTex(x, r, era);
      else blueTex(x, r, era);
      normLum(x, TEXLUM[kind]);
      return c.toDataURL();
    });
  }

  /* ================= РАМКИ ОКОН ПО ЭПОХАМ (24×24: углы и стороны по 8×8) ================= */
  function frame9(era = 0) {
    era = clamp(era | 0, 0, 6);
    return memo('a2f9' + era, () => {
      const [c, x] = cv(24, 24);
      const band = (o, t, col) => { R(x, o, o, 24 - 2 * o, t, col); R(x, o, 24 - o - t, 24 - 2 * o, t, col); R(x, o, o, t, 24 - 2 * o, col); R(x, 24 - o - t, o, t, 24 - 2 * o, col); };
      const corners = fn => { for (const [cx, cy, sx, sy] of [[0, 0, 1, 1], [16, 0, -1, 1], [0, 16, 1, -1], [16, 16, -1, -1]]) fn(cx, cy, sx, sy); };
      if (era === 0) {   // верёвка и сургуч на грубой доске
        band(0, 7, '#5a3e24'); band(0, 1, '#2a1a0c'); band(6, 1, '#2a1a0c');
        for (let i = 0; i < 24; i++) for (const [px, py, k] of [[i, 2, 0], [i, 20, 0], [2, i, 1], [20, i, 1]]) { for (let d = 0; d < 3; d++) { const v = ((k ? py : px) + d) & 3; P(x, k ? px + d : px, k ? py : py + d, v === 0 ? '#e0c890' : v === 1 ? '#b89a60' : v === 2 ? '#8a6a3a' : '#c8aa70'); } }
        corners((cx, cy) => { ell(x, cx + 3, cy + 3, 3, 3, K.waxD); ell(x, cx + 3, cy + 3, 2, 2, K.wax); P(x, cx + 2, cy + 2, '#e05040'); P(x, cx + 3, cy + 3, K.waxD); });
      } else if (era === 1) {   // латунные уголки на тёмном дереве, синяя кайма
        band(0, 7, '#4a2416'); band(0, 1, '#1a0c06'); band(2, 1, '#1c2c64'); band(4, 1, K.brass); band(6, 1, '#1a0c06');
        corners((cx, cy, sx, sy) => { const ox = sx > 0 ? 0 : 7, oy = sy > 0 ? 0 : 7; R(x, cx, cy + oy - (sy > 0 ? 0 : 1), 8, 2, K.brass); R(x, cx + ox - (sx > 0 ? 0 : 1), cy, 2, 8, K.brass); R(x, cx, cy + (sy > 0 ? 0 : 7), 8, 1, K.brassL); R(x, cx + (sx > 0 ? 0 : 7), cy, 1, 8, K.brassL); P(x, cx + (sx > 0 ? 3 : 4), cy + (sy > 0 ? 3 : 4), K.brassD); P(x, cx + (sx > 0 ? 3 : 4), cy + (sy > 0 ? 3 : 4) + sy, K.brassL); });
      } else if (era === 2) {   // линейки графления и золото орла на зелёном
        band(0, 7, '#1e3a2a'); band(0, 1, '#0e1a12'); band(2, 1, K.gold); band(4, 1, K.goldD); band(6, 1, '#0e1a12');
        corners((cx, cy) => { R(x, cx + 1, cy + 1, 6, 6, '#1e3a2a'); box(x, cx + 1, cy + 1, 6, 6, K.gold); P(x, cx + 3, cy + 3, K.goldL); P(x, cx + 4, cy + 3, K.goldL); P(x, cx + 2, cy + 3, K.gold); P(x, cx + 5, cy + 3, K.gold); P(x, cx + 3, cy + 4, K.gold); P(x, cx + 4, cy + 4, K.gold); P(x, cx + 3, cy + 2, K.gold); P(x, cx + 4, cy + 2, K.gold); P(x, cx + 3, cy + 5, K.goldD); P(x, cx + 4, cy + 5, K.goldD); });
      } else if (era === 3) {   // типографская рамка: толстая и тонкая линейки, бордо и старое золото
        band(0, 7, '#4a1a20'); band(0, 2, '#16100c'); band(3, 1, '#b89040'); band(5, 1, '#16100c');
        corners((cx, cy) => { R(x, cx + 1, cy + 1, 6, 6, '#16100c'); ell(x, cx + 4, cy + 4, 2, 2, '#b89040'); P(x, cx + 4, cy + 4, '#4a1a20'); P(x, cx + 1, cy + 1, '#b89040'); P(x, cx + 6, cy + 6, '#b89040'); P(x, cx + 6, cy + 1, '#b89040'); P(x, cx + 1, cy + 6, '#b89040'); });
      } else if (era === 4) {   // модерн: волна по сторонам, ель в углах, медь
        band(0, 7, '#4a5a50'); band(0, 1, '#1e2a24'); band(6, 1, '#1e2a24');
        for (let i = 0; i < 24; i++) { const w = RD(Math.sin(i / 8 * Math.PI * 2) * 1.2); P(x, i, 3 + w, '#c87a4a'); P(x, i, 20 + w, '#c87a4a'); P(x, 3 + w, i, '#c87a4a'); P(x, 20 + w, i, '#c87a4a'); }
        corners((cx, cy) => { R(x, cx + 1, cy + 1, 6, 6, '#3a4a42'); tri(x, cx + 4, cy + 1, 5, 0, 2, '#6a9a7a'); P(x, cx + 4, cy + 6, '#7a4a2a'); P(x, cx + 2, cy + 2, '#8a6a9a'); });
      } else if (era === 5) {   // грубый штамп: неровная краска, красные мазки
        band(0, 7, '#a89a6a'); for (let i = 0; i < 24; i++) for (let j = 0; j < 24; j++) if (hash(i, j, 5) < .25) P(x, i, j, '#8a7c54');
        for (let i = 0; i < 24; i++) { const o = hash(i, 9) < .3 ? 1 : 0; P(x, i, 1 + o, '#2a2420'); P(x, i, 22 - o, '#2a2420'); P(x, 1 + o, i, '#2a2420'); P(x, 22 - o, i, '#2a2420'); if (hash(i, 11) < .8) { P(x, i, 5, '#3a302a'); P(x, i, 18, '#3a302a'); P(x, 5, i, '#3a302a'); P(x, 18, i, '#3a302a'); } }
        corners((cx, cy) => { dith(x, cx + 1, cy + 1, 6, 6, '#b82820', (cx + cy) & 1); P(x, cx + 3, cy + 3, '#c83020'); });
      } else {   // диагонали двадцатых: красное и чёрное на кремовом
        band(0, 7, '#ece2c4');
        for (let i = 0; i < 24; i++) for (let j = 0; j < 24; j++) { if ((i > 6 && i < 17) && (j > 6 && j < 17)) continue; const d = (i + j) & 7; if (d < 2) P(x, i, j, '#c82820'); else if (d < 3) P(x, i, j, '#1a1a1a'); }
        band(0, 1, '#1a1a1a'); band(6, 1, '#1a1a1a');
        corners((cx, cy) => { R(x, cx + 1, cy + 1, 6, 6, '#1a1a1a'); R(x, cx + 2, cy + 2, 3, 3, '#c82820'); });
      }
      x.clearRect(7, 7, 10, 10);
      return c;
    });
  }

  /* ================= СТОЛ ПРАВИТЕЛЯ (вид сверху, предметы по краям) ================= */
  function deskTop(x, W, H, era, seed = 5) {
    const r = rng(seed + era);
    const B = ['#6a4a2c', '#5a3424', '#5a3420', '#4a2418', '#5a5644', '#7a6a4a', '#6a5e4c'][era];
    for (let y = 0; y < H; y++) R(x, 0, y, W, 1, sh(B, 1 + Math.sin(y * .7 + Math.sin(y * .13) * 3) * .05 + (r() - .5) * .04));
    for (let i = 0; i < W * H / 50; i++) R(x, r() * W, r() * H, 3 + r() * 10, 1, sh(B, .84));
    if (era === 0) for (let y = 31; y < H; y += 32) { R(x, 0, y, W, 1, sh(B, .55)); for (let i = 4; i < W; i += 24) P(x, i, y + 3, '#2a2420'); }
    if (era === 2) { R(x, 6, 6, W - 12, H - 12, '#2c5a3a'); for (let j = 6; j < H - 6; j++) for (let i = 6 + (j & 1); i < W - 6; i += 3) P(x, i, j, '#326440'); box(x, 6, 6, W - 12, H - 12, K.goldD); box(x, 5, 5, W - 10, H - 10, '#2a1a0e'); }
    if (era === 3) { R(x, 6, 6, W - 12, H - 12, '#5a1e1e'); dith4(x, 6, 6, W - 12, H - 12, '#6a2a26'); box(x, 7, 7, W - 14, H - 14, '#b89040'); }
    if (era === 4) { R(x, 5, 5, W - 10, H - 10, '#4a5a4a'); box(x, 5, 5, W - 10, H - 10, '#c87a4a'); }
    box(x, 0, 0, W, H, sh(B, .5)); R(x, 1, 1, W - 2, 1, mix(B, '#ffffff', .15));
  }
  /* предметы на столе (вид сверху), X Y - левый верхний угол */
  const DESK = {
    candle(x, X, Y, f = 0) { ell(x, X + 4, Y + 4, 4, 4, K.brassD); ell(x, X + 4, Y + 4, 3, 3, K.brass); ell(x, X + 4, Y + 4, 2, 2, '#f0ead8'); P(x, X + 4, Y + 4, '#2a2a2a'); flame(x, X + 4, Y + 2, f); },
    ink(x, X, Y) { R(x, X, Y, 6, 6, '#1a1a22'); R(x, X + 1, Y + 1, 4, 4, '#2a2a3a'); P(x, X + 1, Y + 1, '#6a6a8a'); line(x, X + 4, Y + 2, X + 14, Y - 8, '#f0f0e8'); line(x, X + 12, Y - 6, X + 15, Y - 9, '#d0d0c8'); P(x, X + 4, Y + 2, '#1a1a22'); },
    wax(x, X, Y) { R(x, X, Y, 12, 2, K.wax); P(x, X + 11, Y, K.waxD); ell(x, X + 3, Y + 6, 3, 3, K.waxD); ell(x, X + 3, Y + 6, 2, 2, K.wax); P(x, X + 3, Y + 6, K.waxD); },
    abacus(x, X, Y) { R(x, X, Y, 18, 14, '#5a3a1a'); R(x, X + 1, Y + 1, 16, 12, '#8a6a40'); for (let j = 0; j < 5; j++) { R(x, X + 1, Y + 2 + j * 2, 16, 1, '#3a2a1a'); for (let k = 0; k < 4 + (j & 1); k++) P(x, X + 2 + k * 2 + (j === 2 ? 6 : 0), Y + 2 + j * 2, j === 2 ? '#e8e0c8' : '#2a1a10'); } },
    papers(x, X, Y, n = 3, col = '#e8e0c8', ink = '#6a5a4a') { for (let k = 0; k < n; k++) { const ox = X + k * 2, oy = Y + k; R(x, ox, oy, 22, 16, sh(col, .96 + k * .02)); box(x, ox, oy, 22, 16, sh(col, .75)); if (k === n - 1) for (let j = 3; j < 14; j += 2) R(x, ox + 3, oy + j, 10 + RD(hash(j, k) * 6), 1, ink); } },
    compass(x, X, Y) { ell(x, X + 6, Y + 6, 6, 6, K.brassD); ell(x, X + 6, Y + 6, 5, 5, K.brass); ell(x, X + 6, Y + 6, 4, 4, '#f0ead8'); line(x, X + 6, Y + 2, X + 6, Y + 10, '#2a2a2a'); P(x, X + 6, Y + 2, '#c82020'); P(x, X + 6, Y + 3, '#c82020'); P(x, X + 4, Y + 4, K.brassL); },
    chart(x, X, Y) { R(x, X, Y, 26, 18, '#f0ead8'); box(x, X, Y, 26, 18, '#a89a7a'); mapAk(x, X + 2, Y + 2, 22, 14, '#d8cca0', '#6a5a3a', false); line(x, X + 2, Y + 15, X + 24, Y + 3, '#c8b0a0'); ell(x, X + 28, Y + 2, 2, 2, '#e0d8c0'); R(x, X + 26, Y, 4, 18, '#e8e0c8'); },
    dividers(x, X, Y) { line(x, X, Y + 10, X + 4, Y, '#8a8e98'); line(x, X + 8, Y + 10, X + 4, Y, '#8a8e98'); P(x, X + 4, Y, K.brass); },
    scope(x, X, Y) { R(x, X, Y, 24, 3, K.brassD); R(x, X, Y, 24, 1, K.brassL); R(x, X + 18, Y - 1, 6, 5, K.brass); R(x, X + 8, Y, 1, 3, '#3a2a1a'); },
    stamp(x, X, Y) { ell(x, X + 5, Y + 5, 5, 5, K.goldD); ell(x, X + 5, Y + 5, 4, 4, K.gold); R(x, X + 4, Y + 3, 3, 4, '#5a3a08'); P(x, X + 3, Y + 3, '#5a3a08'); P(x, X + 7, Y + 3, '#5a3a08'); P(x, X + 4, Y + 2, K.goldL); },
    inkset(x, X, Y) { R(x, X, Y, 22, 10, K.brassD); R(x, X + 1, Y + 1, 20, 8, K.brass); for (const d of [3, 13]) { R(x, X + d, Y + 2, 6, 6, '#e8e8f0'); R(x, X + d + 1, Y + 3, 4, 4, '#1a1a2a'); } line(x, X + 10, Y + 4, X + 16, Y - 6, '#2a2a2a'); },
    ruler(x, X, Y, L = 30) { R(x, X, Y, L, 3, '#c8a868'); for (let i = 2; i < L; i += 3) P(x, X + i, Y, '#5a3a1a'); },
    lamp(x, X, Y, f = 0) { ell(x, X + 8, Y + 8, 8, 8, '#2a6a3a'); ell(x, X + 8, Y + 8, 6, 6, '#3a8a4a'); ell(x, X + 8, Y + 8, 3, 3, '#f8f0c0'); glow(x, X + 8, Y + 8, 14, 12, 'rgba(255,240,180,.25)', f & 1); },
    tape(x, X, Y, f = 0) { ell(x, X + 5, Y + 5, 5, 5, '#e8e0c8'); ring(x, X + 5, Y + 5, 3, 3, '#c8c0a8'); P(x, X + 5, Y + 5, '#6a6a6a'); R(x, X + 10, Y + 4, 30, 3, '#f0ead8'); for (let i = 0; i < 28; i++) { const k = (i + (f >> 1)) % 9; if (k === 1 || (k > 3 && k < 7)) P(x, X + 11 + i, Y + 5, '#1a1a1a'); } },
    paper(x, X, Y) { R(x, X, Y, 30, 22, '#e0dccc'); box(x, X, Y, 30, 22, '#a8a490'); R(x, X + 2, Y + 2, 26, 3, '#2a2a2a'); for (let k = 0; k < 3; k++) for (let j = 7; j < 21; j += 2) R(x, X + 2 + k * 9, Y + j, 7, 1, '#8a8a80'); R(x, X + 15, Y + 1, 1, 20, '#b8b4a0'); },
    pince(x, X, Y) { ring(x, X + 2, Y + 2, 2, 2, '#2a2a2a'); ring(x, X + 8, Y + 2, 2, 2, '#2a2a2a'); R(x, X + 4, Y + 1, 2, 1, '#2a2a2a'); },
    typewriter(x, X, Y) { R(x, X, Y, 30, 20, '#1e1e22'); R(x, X + 2, Y - 4, 26, 5, '#f4f0e8'); R(x, X - 2, Y, 34, 3, '#3a3a40'); for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) ell(x, X + 3 + i * 3 + j, Y + 8 + j * 3, 1, 1, '#d8d8d0'); R(x, X + 8, Y + 18, 14, 1, '#6a6a70'); },
    phone(x, X, Y) { ell(x, X + 6, Y + 6, 6, 6, '#1a1a1a'); ell(x, X + 6, Y + 6, 4, 4, '#2e2e2e'); ell(x, X + 6, Y + 6, 2, 2, '#d8d0b0'); R(x, X + 12, Y + 2, 3, 12, '#1a1a1a'); P(x, X + 13, Y + 1, '#3a3a3a'); line(x, X + 13, Y + 14, X + 20, Y + 22, '#2a2a2a'); },
    photo(x, X, Y) { R(x, X, Y, 14, 18, K.brassD); R(x, X + 2, Y + 2, 10, 14, '#c8b898'); ell(x, X + 7, Y + 7, 2, 3, '#7a6a5a'); R(x, X + 4, Y + 11, 6, 5, '#5a4a3a'); },
    cheap(x, X, Y) { for (let k = 0; k < 3; k++) { const ox = X + k * 5, oy = Y + (k & 1) * 4; R(x, ox, oy, 18, 14, '#e4d494'); box(x, ox, oy, 18, 14, '#b8a868'); for (let j = 3; j < 12; j += 2) R(x, ox + 2, oy + j, 12, 1, '#7a7060'); } ring(x, X + 22, Y + 12, 4, 3, '#b82820'); ring(x, X + 22, Y + 12, 3, 2, '#c83a30'); },
    ribbons(x, X, Y) { for (let i = 0; i < 26; i++) { const yy = Y + RD(Math.sin(i / 4) * 2); P(x, X + i, yy, '#f0f0ec'); P(x, X + i, yy + 1, '#2848a8'); P(x, X + i, yy + 2, '#c82828'); P(x, X + i + 2, yy + 6, '#c81e1e'); P(x, X + i + 2, yy + 7, '#a01818'); } },
    mug(x, X, Y) { ell(x, X + 4, Y + 4, 4, 4, '#8a8e98'); ell(x, X + 4, Y + 4, 3, 3, '#5a3a1a'); R(x, X + 8, Y + 3, 2, 3, '#8a8e98'); },
    radio(x, X, Y) { R(x, X, Y, 32, 18, '#4a3420'); R(x, X + 1, Y + 1, 30, 16, '#6a4a2c'); R(x, X + 2, Y + 2, 12, 14, '#2a2420'); for (let j = 4; j < 15; j += 2) R(x, X + 3, Y + j, 10, 1, '#5a4a38'); for (const d of [18, 26]) { ell(x, X + d, Y + 9, 3, 3, '#1a1a1a'); P(x, X + d, Y + 7, '#d8d0b0'); } R(x, X + 16, Y + 2, 14, 3, '#e8d890'); },
    pencil(x, X, Y) { line(x, X, Y, X + 16, Y + 4, '#c82820'); P(x, X + 16, Y + 4, '#2a2a2a'); P(x, X, Y, '#e8c8a0'); },
    tea(x, X, Y) { ell(x, X + 4, Y + 4, 4, 4, '#c8ccd0'); ell(x, X + 4, Y + 4, 3, 3, '#a85a28'); R(x, X + 8, Y + 2, 2, 4, '#c8ccd0'); P(x, X + 3, Y + 3, '#d88a48'); },
    book(x, X, Y, c = '#6a1e14') { R(x, X, Y, 20, 26, sh(c, .7)); R(x, X + 1, Y, 18, 25, c); R(x, X + 1, Y, 2, 25, sh(c, .6)); box(x, X + 5, Y + 4, 11, 16, K.gold); P(x, X + 10, Y + 12, K.goldL); }
  };
  const DESKSET = [
    [['candle', .08, .04], ['ink', .7, .1], ['wax', .1, .86], ['abacus', .62, .84], ['papers', .58, .42]],
    [['compass', .08, .04], ['chart', .58, .02], ['dividers', .14, .86], ['scope', .5, .9], ['candle', .82, .5]],
    [['stamp', .1, .05], ['inkset', .56, .05], ['ruler', .1, .9], ['papers', .6, .82], ['candle', .82, .45]],
    [['lamp', .04, .02], ['tape', .44, .06], ['paper', .56, .78], ['pince', .14, .9]],
    [['typewriter', .55, .06], ['phone', .06, .04], ['photo', .8, .76], ['papers', .1, .84]],
    [['cheap', .5, .04], ['ribbons', .08, .06], ['mug', .1, .9], ['cheap', .58, .8]],
    [['radio', .5, .03], ['pencil', .08, .08], ['tea', .1, .88], ['papers', .62, .84]]
  ];
  function desk(W = 120, H = 200, era = 0, f = 0) {
    W = RD(W) || 120; H = RD(H) || 200; era = clamp(era | 0, 0, 6);
    return memo(`a2dk|${W}|${H}|${era}`, () => {
      const [c, x] = cv(W, H);
      deskTop(x, W, H, era);
      for (const [k, u, v] of DESKSET[era]) DESK[k](x, RD(u * (W - 30)) + 2, RD(v * (H - 24)) + 2);
      return c;
    });
  }

  /* ================= КАБИНЕТ ПРАВИТЕЛЯ (как тронный зал первой Civilization) ================= */
  /* стены и пол по эпохам */
  const CABW = [
    { wall: '#8a6440', kind: 'log', floor: '#6a4a2a', trim: '#5a3a20' },
    { wall: '#7a8a9a', kind: 'board', floor: '#6a3a22', trim: '#f0ece0' },
    { wall: '#4e6a50', kind: 'stripe', floor: '#5a3a22', trim: '#c8a860' },
    { wall: '#6a2a2c', kind: 'damask', floor: '#4a2a1a', trim: '#b89040' },
    { wall: '#8a9684', kind: 'nouveau', floor: '#5a4a38', trim: '#c87a4a' },
    { wall: '#8a8670', kind: 'torn', floor: '#5a4a3a', trim: '#6a6458' },
    { wall: '#e0d6b8', kind: 'poster', floor: '#6a5a48', trim: '#1a1a1a' }
  ];
  function cabWall(x, W, fy, era) {
    const S = CABW[era];
    if (S.kind === 'log') logWall(x, 0, 0, W, fy, S.wall, 6, 9);
    else if (S.kind === 'board') boards(x, 0, 0, W, fy, S.wall, 10, 7);
    else {
      R(x, 0, 0, W, fy, S.wall);
      if (S.kind === 'stripe') for (let i = 0; i < W; i += 8) { R(x, i, 0, 3, fy, sh(S.wall, 1.08)); R(x, i + 5, 0, 1, fy, sh(S.wall, .9)); }
      if (S.kind === 'damask') for (let j = 4; j < fy; j += 10) for (let i = (j % 20 < 10 ? 0 : 6); i < W; i += 12) { P(x, i, j, S.trim); P(x, i - 1, j + 1, sh(S.wall, 1.25)); P(x, i + 1, j + 1, sh(S.wall, 1.25)); P(x, i, j + 2, sh(S.wall, 1.25)); }
      if (S.kind === 'nouveau') { dith4(x, 0, 0, W, fy, sh(S.wall, .94)); for (let i = 0; i < W; i++) { P(x, i, 14 + RD(Math.sin(i / 12) * 2), '#6a8a7a'); P(x, i, 15 + RD(Math.sin(i / 12) * 2), '#7a6a8a'); } for (let i = 6; i < W; i += 24) { tri(x, i, 4, 7, 0, 3, '#5a7a62'); P(x, i, 11, '#5a4a3a'); } }
      if (S.kind === 'torn') { for (let i = 0; i < W; i += 7) R(x, i, 0, 2, fy, sh(S.wall, 1.06)); for (let k = 0; k < 6; k++) { const tx = RD(hash(k, 3) * W), ty = RD(hash(k, 4) * fy * .8); poly(x, [[tx, ty], [tx + 12, ty + 2], [tx + 9, ty + 14], [tx + 2, ty + 10]], '#a89a80'); line(x, tx, ty, tx + 12, ty + 2, '#5a5040'); } }
      if (S.kind === 'poster') { for (let k = -fy; k < W; k += 46) for (let j = 0; j < fy; j++) { const i = k + j; if (i >= 0 && i < W) { R(x, i, j, 6, 1, j & 32 ? '#c82820' : '#d8ccae'); } } dith(x, 0, 0, W, fy, '#d8ccae'); }
    }
    R(x, 0, 0, W, 4, sh(S.wall, .6)); R(x, 0, 4, W, 1, S.trim);
    R(x, 0, fy - 10, W, 10, sh(S.wall, .7)); R(x, 0, fy - 10, W, 1, S.trim); R(x, 0, fy - 1, W, 1, sh(S.wall, .45));
  }
  /* окно на город и гавань */
  function cabWindow(x, X, Y, w, h, era, f) {
    clip(x, X, Y, w, h, () => {
      bands(x, X, Y, w, h, SKY);
      cloud(x, X + ((f >> 3) + 10) % (w + 20) - 10, Y + 6, 6);
      const hz = Y + RD(h * .5);
      ridge(x, X, w, hz - 2, RD(h * .22), 9, '#5a6a7a', K.snowS, .5);
      volcano(x, X + RD(w * .25), hz, RD(w * .5), RD(h * .16), '#7a8898');
      sea(x, X, hz, w, h - (hz - Y), f, [K.sea3, K.sea2, K.sea1, K.sea0], 4, .6);
      const n = [2, 3, 3, 4, 5, 4, 5][era];
      for (let k = 0; k < n; k++) izba(x, X + 2 + k * 11, Y + h - 4, 9, 4, { roof: K.tesD, rh: 3, lit: 0, log: era >= 3 && k & 1 ? '#c8c0a8' : K.logM });
      if (era >= 1) church(x, X + w - 12, Y + h - 4, .6, '#d8c8a0', '#3a6a5a');
      if (era >= 3) steamer(x, X + RD(w * .45) + ((f >> 2) % 6), hz + 6, .4, era >= 5 ? 'red' : 'rac', f); else shipSail(x, X + RD(w * .45), hz + 7, .38, 'rac', 'brig', f);
      gull(x, X + (f * 1.3) % w, Y + 12 + RD(Math.sin(f / 6) * 2), f);
    });
  }
  function cabStatic(LW, LH, era) {
    return memo(`a2cbs|${LW}|${LH}|${era}`, () => {
      const [c, x] = cv(LW, LH), S = CABW[era], fy = RD(LH * .64), sp = {};
      cabWall(x, LW, fy, era);
      floorP(x, LW, fy, LH, S.floor, 14);
      if (era === 1 || era === 2 || era === 3) { poly(x, [[LW * .3, fy + 4], [LW * .7, fy + 4], [LW * .8, LH], [LW * .2, LH]], era === 2 ? '#2a4a3a' : '#7a2420'); poly(x, [[LW * .32, fy + 6], [LW * .68, fy + 6], [LW * .77, LH], [LW * .23, LH]], era === 2 ? '#3a5a48' : '#9a3428'); }
      // дверь (аудиенции)
      const dX = 8, dW = 30, dH = RD(fy * .78);
      R(x, dX - 3, fy - dH - 3, dW + 6, dH + 3, era >= 2 ? S.trim : '#4a2e18');
      R(x, dX, fy - dH, dW, dH, era === 0 ? '#5a3a20' : era === 6 ? '#3a3a3a' : '#6a3a1e'); R(x, dX + (dW >> 1), fy - dH, 1, dH, '#2a1a0e');
      if (era === 0) for (let i = dX + 3; i < dX + dW; i += 5) R(x, i, fy - dH, 1, dH, '#4a2e18');
      else for (const yy of [fy - dH + 4, fy - RD(dH * .45)]) { box(x, dX + 3, yy, (dW >> 1) - 5, RD(dH * .35), '#4a2810'); box(x, dX + (dW >> 1) + 2, yy, (dW >> 1) - 5, RD(dH * .35), '#4a2810'); }
      P(x, dX + (dW >> 1) - 3, fy - RD(dH * .5), K.brass); P(x, dX + (dW >> 1) + 3, fy - RD(dH * .5), K.brass);
      if (era === 2 || era === 3) eagleAt(x, dX + (dW >> 1), fy - dH - 12, .6);
      sp.door = [dX - 3, fy - dH - 3, dW + 6, dH + 3];
      // шкаф с книгами (Колониопедия)
      const bX = 46, bW = 40, bH = RD(fy * .86);
      R(x, bX, fy - bH, bW, bH, era === 6 ? '#5a4a3a' : '#4a2a14'); R(x, bX, fy - bH, bW, 2, '#6a4024'); R(x, bX + bW - 2, fy - bH, 2, bH, '#2a1608');
      const sh5 = Math.floor((bH - 8) / 12);
      for (let k = 0; k < sh5; k++) { const yy = fy - bH + 3 + k * 12; R(x, bX + 2, yy, bW - 4, 10, '#24140a'); books(x, bX + 3, yy + 1, bW - 6, 9, k * 7 + era); R(x, bX + 2, yy + 10, bW - 4, 2, '#6a4024'); }
      if (era === 0) for (let k = 0; k < 3; k++) { R(x, bX + 4 + k * 10, fy - bH + 4, 7, 9, '#b8a070'); }
      sp.codex = [bX, fy - bH, bW, bH];
      // портреты (Петербург)
      const pX = RD(LW * .32), pY = 10;
      if (era === 0) { gilt(x, pX, pY, 22, 28, K.goldD); R(x, pX + 2, pY + 2, 18, 24, '#5a3a1a'); ell(x, pX + 11, pY + 12, 4, 5, '#c8a070'); R(x, pX + 5, pY + 17, 12, 9, '#7a2a1a'); R(x, pX + 6, pY + 5, 10, 3, K.gold); flame(x, pX + 11, pY + 32, 0); R(x, pX + 8, pY + 32, 7, 2, K.brassD); gilt(x, pX + 28, pY, 24, 30, K.goldD); x.drawImage(ART.portrait('baranov'), 11, 6, 18, 24, pX + 31, pY + 3, 18, 24); }
      else if (era === 5) { R(x, pX + 2, pY + 2, 22, 28, sh(S.wall, 1.12)); R(x, pX + 30, pY, 24, 30, sh(S.wall, 1.1)); gilt(x, pX + 32, pY + 4, 20, 26); R(x, pX + 34, pY + 6, 16, 22, '#3a3a2a'); line(x, pX + 34, pY + 6, pX + 49, pY + 27, '#c82020'); line(x, pX + 49, pY + 6, pX + 34, pY + 27, '#c82020'); line(x, pX + 30, pY + 4, pX + 36, pY + 2, '#c82020'); }
      else if (era === 6) { R(x, pX, pY, 54, 34, '#e8dcc0'); box(x, pX, pY, 54, 34, '#1a1a1a'); poly(x, [[pX + 2, pY + 30], [pX + 52, pY + 4], [pX + 52, pY + 14], [pX + 12, pY + 32]], '#c82820'); R(x, pX + 4, pY + 4, 20, 3, '#1a1a1a'); R(x, pX + 4, pY + 9, 14, 2, '#1a1a1a'); starAt(x, pX + 40, pY + 22); }
      else {
        const ks = era === 1 ? ['officer', 'board'] : era === 2 ? ['minister', 'board'] : era === 3 ? ['minister', 'merchant'] : ['deputy', 'minister'];
        gilt(x, pX, pY, 26, 32); x.drawImage(ART.portrait(ks[0]), 10, 6, 20, 26, pX + 3, pY + 3, 20, 26);
        gilt(x, pX + 30, pY + 2, 24, 30); x.drawImage(ART.portrait(ks[1]), 11, 7, 18, 24, pX + 33, pY + 5, 18, 24);
      }
      sp.portraits = [pX - 2, pY - 2, 58, 38];
      // окно (город и гавань)
      const wX = RD(LW * .6), wY = 12, wW = RD(LW * .22), wH = fy - 30;
      R(x, wX - 4, wY - 4, wW + 8, wH + 8, era === 0 ? '#5a3a20' : era >= 5 ? '#8a8478' : '#f0ece0'); R(x, wX - 6, wY + wH + 4, wW + 12, 3, era === 0 ? '#6a4a2a' : '#d8d0c0');
      if (era >= 1 && era <= 4) for (const [cx, d] of [[wX - 8, 1], [wX + wW + 8, -1]]) { const cc = ['#7a2a20', '#7a2a20', '#2a4a3a', '#6a1e24', '#6a5a7a'][era]; R(x, cx - 5, wY - 6, 10, wH + 14, cc); for (let i = 0; i < 10; i += 3) R(x, cx - 5 + i, wY - 6, 1, wH + 14, sh(cc, .7)); R(x, cx - 6, wY + RD(wH * .55), 12, 2, CABW[era].trim); }
      sp.window = [wX - 4, wY - 4, wW + 8, wH + 8];
      // часы или печь между портретами и окном
      if (era <= 3) clockCase(x, RD(LW * .54), 16, '#5a3418'); else { R(x, RD(LW * .54) - 5, 14, 11, 11, '#2a2a2a'); ell(x, RD(LW * .54), 19, 4, 4, '#f0ece0'); }
      // изразцовая печь справа (эпохи 1-4), у других - железная
      const sX = LW - 26;
      if (era >= 1 && era <= 4) { R(x, sX, 8, 24, fy - 8, '#ece6d8'); for (let j = 12; j < fy - 4; j += 8) for (let i = sX + 2; i < sX + 24; i += 8) { box(x, i, j, 8, 8, '#c8d0d8'); P(x, i + 4, j + 4, era === 3 ? '#8a2a2a' : '#3a5a9a'); } R(x, sX - 2, 6, 28, 3, '#d8d0c0'); }
      else { R(x, sX + 4, fy - 30, 16, 30, '#2a2a2e'); R(x, sX + 4, fy - 30, 16, 2, '#4a4a50'); R(x, sX + 10, 6, 4, fy - 36, '#2a2a2e'); R(x, sX + 7, fy - 18, 10, 8, '#1a0e08'); }
      // глобус (рынки)
      const gX = 30, gY = fy + 6;
      R(x, gX + 10, gY + 24, 3, 16, '#4a2a14'); R(x, gX + 4, gY + 39, 15, 3, '#4a2a14');
      ring(x, gX + 11, gY + 12, 13, 13, K.brassD); ell(x, gX + 11, gY + 12, 11, 11, '#4a7aa0'); ell(x, gX + 8, gY + 9, 4, 5, '#c8b070'); ell(x, gX + 15, gY + 15, 3, 3, '#a8a060'); P(x, gX + 6, gY + 5, '#a8c8e0'); for (let i = -11; i <= 11; i += 4) P(x, gX + 11 + i, gY + 12, '#3a6a90');
      sp.globe = [gX - 3, gY - 2, 28, 45];
      // столик с макетом дома на Кекуре
      const mX = LW - 74, mY = fy + 4;
      R(x, mX, mY + 18, 44, 3, '#5a3418'); R(x, mX + 3, mY + 21, 2, 16, '#3a2010'); R(x, mX + 39, mY + 21, 2, 16, '#3a2010');
      poly(x, [[mX + 6, mY + 18], [mX + 14, mY + 6], [mX + 30, mY + 6], [mX + 38, mY + 18]], '#6a6e68'); R(x, mX + 15, mY + 6, 15, 1, '#7a8a48');
      R(x, mX + 17, mY, 10, 6, era >= 1 ? '#e0c060' : '#9a7448'); tri(x, mX + 22, mY - 3, 3, 0, 6, '#4c7c64'); R(x, mX + 22, mY - 7, 1, 4, '#3a2a1a'); P(x, mX + 23, mY - 7, '#c82020'); P(x, mX + 19, mY + 2, '#28323c'); P(x, mX + 24, mY + 2, '#28323c');
      if (era >= 1) { box(x, mX + 4, mY - 10, 36, 29, '#c8dce8'); dith(x, mX + 5, mY - 9, 2, 26, '#e8f4fa'); }
      sp.manor = [mX + 2, mY - 12, 42, 34];
      // стол правителя
      const tX = RD(LW * .27), tW = RD(LW * .46), tY = RD(LH * .7), tH = LH - tY - 2;
      const tc = ['#6a4426', '#5a2414', '#4a2a18', '#3a1a12', '#5a5040', '#6a5a40', '#5a4e40'][era];
      R(x, tX, tY, tW, 7, tc); R(x, tX, tY, tW, 1, mix(tc, '#ffffff', .25)); if (era === 2) R(x, tX + 3, tY + 1, tW - 6, 5, '#2c5a3a');
      R(x, tX + 2, tY + 7, tW - 4, tH - 7, sh(tc, .75)); R(x, tX + 2, tY + 7, tW - 4, 1, sh(tc, .5));
      for (const d of [tX + 6, tX + tW - 32]) { box(x, d, tY + 11, 26, tH - 14, sh(tc, .6)); P(x, d + 13, tY + 16, K.brass); }
      if (era === 6) { R(x, tX + RD(tW * .4), tY + 10, 20, 8, '#c82820'); }
      // книга указов, почта, гроссбух на столе
      const bkX = tX + RD(tW * .36), bkY = tY - 10;
      R(x, bkX - 2, bkY + 2, 40, 10, '#5a1a10'); R(x, bkX - 2, bkY + 11, 40, 1, '#3a0e08'); R(x, bkX, bkY, 36, 10, '#f0e8d0'); R(x, bkX, bkY, 36, 1, '#fff8e8'); R(x, bkX + 17, bkY, 2, 10, '#c8b890'); for (let j = 2; j < 9; j += 2) { R(x, bkX + 3, bkY + j, 12, 1, '#8a7a5a'); R(x, bkX + 21, bkY + j, 12, 1, '#8a7a5a'); } R(x, bkX + 3, bkY + 2, 3, 3, '#a82820'); R(x, bkX + 16, bkY - 1, 1, 14, '#c82020');
      sp.book = [bkX - 4, bkY - 4, 44, 18];
      const mlX = tX + 6, mlY = tY - 9;
      for (let k = 0; k < 4; k++) { R(x, mlX + (k & 1), mlY + 6 - k * 2, 20, 4, k === 3 ? '#f4ecd8' : '#e0d6bc'); R(x, mlX + (k & 1), mlY + 9 - k * 2, 20, 1, '#a89a78'); } ell(x, mlX + 10, mlY + 2, 2, 1, K.wax);
      sp.mail = [mlX - 2, mlY - 3, 26, 16];
      const lgX = tX + tW - 30, lgY = tY - 8;
      R(x, lgX, lgY, 22, 8, era >= 3 ? '#2a3a2a' : '#5a3a1a'); R(x, lgX, lgY, 22, 2, '#e8e0c8'); R(x, lgX + 2, lgY + 3, 18, 1, K.goldD); R(x, lgX, lgY + 7, 22, 1, '#1a1008');
      sp.ledger = [lgX - 2, lgY - 4, 26, 14];
      return { c, sp, fy, tX, tW, tY, wX, wY, wW, wH, pX, pY };
    });
  }
  function cabinet(W = 320, H = 180, era = 0, f = 0) {
    W = RD(W) || 320; H = RD(H) || 180; era = clamp(era | 0, 0, 6); f = f | 0;
    let s = Math.max(1, Math.floor(Math.min(W / 300, H / 160))), LW = Math.ceil(W / s), LH = Math.ceil(H / s), k = s;
    if (LW < 240 || LH < 130) { LW = 320; LH = 180; k = Math.min(W / 320, H / 180); }
    const B = cabStatic(LW, LH, era);
    const [t, tx] = memo(`a2cbt|${LW}|${LH}`, () => cv(LW, LH));
    tx.clearRect(0, 0, LW, LH); tx.drawImage(B.c, 0, 0);
    cabWindow(tx, B.wX, B.wY, B.wW, B.wH, era, f);
    const mul = [1, 2, 2, 2, 1, 1, 1][era]; R(tx, B.wX + (B.wW >> 1), B.wY, 1, B.wH, era === 0 ? '#5a3a20' : '#f0ece0'); for (let i = 1; i <= mul + 1; i++) R(tx, B.wX, B.wY + RD(B.wH * i / (mul + 2)), B.wW, 1, era === 0 ? '#5a3a20' : '#f0ece0');
    if (era <= 3) clockPend(tx, RD(LW * .54), 16, f);
    // свет на столе: свеча, лампа, электричество
    const lx = B.tX + B.tW - 40, ly = B.tY - 3;
    if (era <= 2) { R(tx, lx - 2, ly, 5, 2, K.brass); R(tx, lx, ly - 6, 1, 6, '#f0ead8'); flame(tx, lx, ly - 7, f, 1); }
    else if (era === 3) { R(tx, lx - 3, ly - 4, 7, 4, '#2a6a3a'); R(tx, lx - 1, ly, 3, 3, K.brass); R(tx, lx - 4, ly - 4, 9, 1, '#3a8a4a'); glow(tx, lx, ly, 9, 6, 'rgba(255,240,180,.3)', f & 1); }
    else { const hx = B.tX + (B.tW >> 1); R(tx, hx, 0, 1, 14, '#2a2a2a'); ell(tx, hx, 16, 3, 2, era === 5 ? '#f8f0c0' : '#e8e0c8'); if (era !== 5) tri(tx, hx, 12, 4, 1, 6, era === 4 ? '#c87a4a' : '#c82820'); glow(tx, hx, 18, 10, 6, 'rgba(255,240,180,.3)', f & 1); if (era === 5 && ((f >> 3) % 9 === 0)) R(tx, hx - 2, 15, 5, 3, '#8a8470'); }
    const [c, x] = memo(`a2cbo|${W}|${H}|${LW}|${LH}`, () => cv(W, H));
    x.imageSmoothingEnabled = false; x.clearRect(0, 0, W, H); x.drawImage(t, 0, 0, RD(LW * k), RD(LH * k));
    const spots = {}; for (const key in B.sp) spots[key] = B.sp[key].map(v => RD(v * k));
    return { c, spots };
  }

  /* ================= ЗНАЧКИ ПИСЕМ 16×12 ================= */
  const PAP = '#ece4cc', PAPD = '#bcae8a', PAPL = '#f8f4e8';
  function envelope(x, col = PAP, edge = PAPD) { R(x, 1, 2, 14, 9, col); box(x, 1, 2, 14, 9, edge); line(x, 1, 2, 8, 7, edge); line(x, 14, 2, 8, 7, edge); R(x, 2, 3, 12, 1, PAPL); }
  const LET = {
    letter(x) { envelope(x); ell(x, 8, 7, 1, 1, K.wax); },
    urgent(x) { envelope(x); ell(x, 8, 7, 3, 2, K.waxD); ell(x, 8, 7, 2, 1, K.wax); P(x, 7, 6, '#e05040'); R(x, 12, 1, 3, 2, K.wax); R(x, 1, 9, 3, 2, K.wax); },
    ledger(x) { R(x, 2, 1, 12, 10, '#2c4a34'); R(x, 2, 1, 2, 10, '#1a2e20'); R(x, 13, 2, 1, 8, '#e8e0c8'); R(x, 5, 3, 7, 1, K.gold); R(x, 5, 5, 5, 1, '#c8b890'); R(x, 5, 7, 6, 1, '#c8b890'); R(x, 2, 10, 12, 1, '#e8e0c8'); },
    dispatch(x) { R(x, 1, 3, 14, 7, '#c8ccd0'); box(x, 1, 3, 14, 7, '#7a8088'); R(x, 2, 4, 12, 1, '#e8ecf0'); R(x, 7, 1, 2, 10, '#a08050'); R(x, 1, 6, 14, 1, '#a08050'); ell(x, 8, 6, 2, 2, K.waxD); P(x, 8, 6, K.wax); },
    mourn(x) { R(x, 1, 2, 14, 9, PAP); box(x, 1, 2, 14, 9, '#141414'); box(x, 2, 3, 12, 7, '#2a2a2a'); line(x, 3, 4, 8, 7, '#8a8a8a'); line(x, 12, 4, 8, 7, '#8a8a8a'); },
    seal(x) { R(x, 2, 1, 12, 10, PAPL); box(x, 2, 1, 12, 10, PAPD); for (let j = 6; j < 10; j += 2) R(x, 4, j, 8, 1, '#a8b0c0'); R(x, 6, 2, 4, 3, K.gold); P(x, 5, 2, K.gold); P(x, 10, 2, K.gold); P(x, 7, 3, '#5a3a08'); P(x, 8, 3, '#5a3a08'); },
    aud(x) { R(x, 1, 2, 14, 9, '#f4ecd4'); box(x, 1, 2, 14, 9, K.gold); box(x, 3, 4, 10, 5, K.goldD); R(x, 5, 6, 6, 1, '#6a4a2a'); P(x, 1, 2, K.goldL); P(x, 14, 10, K.goldL); R(x, 12, 9, 2, 3, '#a82820'); },
    birch(x) { R(x, 1, 2, 14, 9, '#ece6d4'); box(x, 1, 2, 14, 9, '#8a7a5a'); for (const [a, b] of [[3, 3], [9, 4], [5, 9], [12, 8]]) R(x, a, b, 3, 1, '#4a4038'); R(x, 4, 5, 1, 3, '#6a2a1a'); R(x, 4, 5, 3, 1, '#6a2a1a'); ell(x, 10, 6, 1, 1, '#1a1a1a'); line(x, 12, 4, 13, 7, '#6a2a1a'); R(x, 1, 2, 1, 9, '#c8b890'); },
    telegram(x) { R(x, 1, 1, 14, 10, '#e8e4d4'); box(x, 1, 1, 14, 10, '#8a8a80'); R(x, 2, 2, 12, 1, '#3a5a8a'); for (const y of [5, 8]) { R(x, 2, y, 12, 2, '#f8f4c8'); for (let i = 3; i < 13; i += 2) P(x, i + (y & 1), y, '#1a1a1a'); R(x, 4, y + 1, 3, 1, '#1a1a1a'); } },
    demand(x) { poly(x, [[2, 2], [9, 1], [14, 3], [15, 9], [8, 11], [1, 10], [3, 6]], '#e0d6b4'); line(x, 3, 6, 9, 4, '#a8987a'); line(x, 9, 4, 13, 9, '#a8987a'); line(x, 6, 10, 9, 4, '#b8a888'); R(x, 6, 5, 2, 4, '#b82820'); P(x, 6, 10, '#b82820'); P(x, 7, 10, '#b82820'); },
    petition(x) { R(x, 3, 1, 10, 10, PAPL); box(x, 3, 1, 10, 10, PAPD); for (let j = 3; j < 7; j++) R(x, 5, j, 6, 1, j & 1 ? '#8a7a6a' : PAPL); for (const [a, b] of [[4, 8], [8, 8], [6, 9], [10, 9]]) { P(x, a, b, '#2a2a6a'); P(x, a + 1, b - 1, '#2a2a6a'); P(x, a + 2, b, '#2a2a6a'); } R(x, 1, 2, 2, 8, '#d8cca8'); R(x, 13, 2, 2, 8, '#d8cca8'); },
    report(x) { R(x, 2, 1, 12, 10, '#1c2848'); box(x, 2, 1, 12, 10, '#0e1428'); box(x, 3, 2, 10, 8, K.goldD); R(x, 7, 4, 2, 4, K.gold); P(x, 6, 4, K.gold); P(x, 9, 4, K.gold); P(x, 6, 3, K.gold); P(x, 9, 3, K.gold); P(x, 7, 8, K.gold); P(x, 8, 8, K.gold); },
    candidate(x) { R(x, 1, 1, 14, 10, PAP); box(x, 1, 1, 14, 10, PAPD); ell(x, 5, 6, 3, 4, '#c8b898'); ell(x, 5, 5, 1, 2, '#6a5040'); R(x, 3, 8, 5, 2, '#3a3a4a'); for (let j = 3; j < 10; j += 2) R(x, 10, j, 4, 1, '#8a7a6a'); }
  };
  function letter(kind = 'letter') { return memo('a2lt' + kind, () => { const [c, x] = cv(16, 12); (LET[kind] || LET.letter)(x); return outline(c, 'rgba(20,10,2,.55)'); }); }

  /* ================= СУРГУЧ С ЛЕНТОЙ 30×34 (оттиск - двуглавый орёл) ================= */
  function waxSeal(col = '#b02018') {
    return memo('a2wx' + col, () => {
      const [c, x] = cv(30, 34), rb = mix(col, '#f0e8d0', .45), rbd = sh(rb, .72);
      for (const [x0, x1] of [[11, 6], [18, 23]]) { for (let k = 0; k < 4; k++) line(x, x0 + k, 18, x1 + k, 32, k === 0 ? mix(rb, '#ffffff', .3) : k === 3 ? rbd : rb); line(x, x0 + 1, 20, x1 + 1, 30, sh(col, .85)); }
      x.clearRect(7, 32, 1, 2); x.clearRect(24, 32, 1, 2);
      const wax = mix(col, '#6a1010', .3), wd = sh(wax, .68), wl = mix(wax, '#ffffff', .3);
      for (let a = 0; a < 18; a++) { const an = a / 18 * Math.PI * 2, rr = 11 + (a % 3 === 0 ? 1 : 0); ell(x, RD(15 + Math.cos(an) * rr * .9), RD(14 + Math.sin(an) * rr * .9), 2, 2, wd); }
      ell(x, 15, 14, 11, 11, wax); ell(x, 16, 15, 10, 10, wd); ell(x, 15, 14, 9, 9, wax); ell(x, 15, 14, 7, 7, sh(wax, .84)); ell(x, 14, 13, 6, 6, wax);
      ell(x, 10, 9, 3, 2, wl); P(x, 9, 8, mix(wl, '#ffffff', .4));
      for (let a = 0; a < 24; a++) { const t = a / 24 * Math.PI * 2; if (a % 2) P(x, RD(15 + Math.cos(t) * 8), RD(14 + Math.sin(t) * 8), wd); }
      const e = sh(wax, .52);   // оттиск орла
      for (const s of [-1, 1]) { line(x, 15 + s, 14, 15 + s * 5, 11, e); line(x, 15 + s, 15, 15 + s * 5, 13, e); line(x, 15 + s * 2, 12, 15 + s * 3, 9, e); P(x, 15 + s * 3, 8, e); P(x, 15 + s * 4, 9, wl); line(x, 15 + s, 17, 15 + s * 3, 19, e); }
      R(x, 14, 11, 3, 7, e); P(x, 15, 13, wax); P(x, 15, 10, e); R(x, 14, 9, 3, 1, e);
      return outline(c, 'rgba(40,0,0,.45)');
    });
  }

  /* ================= ПОМЕТКИ НА ПОЛЯХ КНИГИ 20×20 (перо и сепия) ================= */
  const INK = '#4a2c14', INKD = '#2e1a0a', WASH = '#9a7448', WASHL = '#bc9a68';
  const MRG = {
    otter(x) { ell(x, 10, 11, 6, 3, WASH); ell(x, 4, 9, 2, 2, WASH); ell(x, 4, 9, 2, 2, WASH); ring(x, 10, 11, 6, 3, INK); ring(x, 4, 9, 2, 2, INK); P(x, 3, 8, INKD); P(x, 2, 10, INK); line(x, 16, 12, 19, 15, INK); P(x, 8, 14, INK); P(x, 12, 14, INK); for (let i = 6; i < 15; i += 2) P(x, i, 9, WASHL); line(x, 2, 16, 18, 16, '#6a8aa0'); line(x, 4, 18, 14, 18, '#6a8aa0'); },
    cross(x) { R(x, 9, 2, 2, 16, INK); R(x, 5, 6, 10, 2, INK); line(x, 6, 13, 13, 11, INK); R(x, 7, 3, 6, 1, INK); P(x, 10, 2, WASHL); },
    anchor(x) { ring(x, 10, 4, 2, 2, INK); R(x, 10, 6, 1, 11, INK); R(x, 6, 8, 9, 1, INK); for (let i = -6; i <= 6; i++) P(x, 10 + i, 16 - RD(Math.sqrt(36 - i * i) * .6), INK); line(x, 4, 13, 3, 11, INK); line(x, 16, 13, 17, 11, INK); },
    scales(x) { R(x, 10, 3, 1, 14, INK); R(x, 4, 5, 13, 1, INK); R(x, 7, 17, 7, 1, INK); for (const cx of [4, 16]) { line(x, cx, 5, cx - 3, 11, INK); line(x, cx, 5, cx + 3, 11, INK); R(x, cx - 3, 11, 7, 1, INK); R(x, cx - 2, 12, 5, 1, WASH); } P(x, 10, 2, WASH); },
    quill(x) { for (let i = 0; i < 14; i++) { const w = RD(Math.sin(i / 14 * Math.PI) * 3); line(x, 4 + i, 16 - i, 4 + i + w, 16 - i - w * 0 - 2, i & 1 ? WASH : WASHL); } line(x, 3, 18, 17, 2, INK); P(x, 2, 19, INKD); ell(x, 5, 17, 1, 1, INKD); },
    kayak(x) { for (let i = 1; i < 19; i++) P(x, i, 12 - (i < 3 || i > 16 ? 1 : 0), INK); R(x, 3, 13, 14, 1, WASH); for (const k of [7, 13]) { R(x, k, 9, 1, 3, INK); ell(x, k, 8, 1, 1, WASH); P(x, k, 7, INK); } line(x, 4, 6, 10, 14, INK); line(x, 10, 6, 16, 14, INK); line(x, 1, 16, 19, 16, '#6a8aa0'); },
    eagle(x) { x.drawImage(eagleBase(WASHL, INK, '#b83a2a'), 0, 0, 20, 20); },
    axe(x) { line(x, 5, 18, 14, 4, INK); line(x, 6, 18, 15, 4, WASH); poly(x, [[12, 2], [18, 4], [17, 10], [13, 8]], WASH); line(x, 12, 2, 18, 4, INK); line(x, 18, 4, 17, 10, INK); line(x, 17, 10, 13, 8, INK); },
    bell(x) { R(x, 10, 1, 1, 3, INK); for (let j = 0; j < 12; j++) { const w = j < 2 ? 2 + j : j < 9 ? 3 + RD(j * .2) : 5 + (j - 8); R(x, 10 - w, 4 + j, w * 2 + 1, 1, j & 1 ? WASH : WASHL); P(x, 10 - w, 4 + j, INK); P(x, 10 + w, 4 + j, INK); } R(x, 4, 16, 13, 1, INK); ell(x, 10, 18, 1, 1, INK); },
    star(x) { const pts = Array.from({ length: 10 }, (_, k) => { const a = -Math.PI / 2 + k * Math.PI / 5, r = k & 1 ? 3.6 : 8.6; return [10 + Math.cos(a) * r, 10.5 + Math.sin(a) * r]; }); poly(x, pts, WASHL); for (let i = 0; i < 10; i++) line(x, pts[i][0], pts[i][1], pts[(i + 1) % 10][0], pts[(i + 1) % 10][1], INK); ell(x, 10, 11, 1, 1, '#b83a2a'); },
    fish(x) { ell(x, 9, 10, 6, 3, WASH); ring(x, 9, 10, 6, 3, INK); line(x, 15, 10, 18, 7, INK); line(x, 15, 10, 18, 13, INK); line(x, 18, 7, 18, 13, INK); P(x, 5, 9, INKD); for (let i = 7; i < 14; i += 2) P(x, i, 11, '#b85a3a'); },
    bread(x) { ell(x, 10, 12, 7, 5, WASHL); ring(x, 10, 12, 7, 5, INK); for (const i of [6, 10, 14]) line(x, i - 1, 9, i + 1, 13, INK); R(x, 4, 16, 13, 1, WASH); },
    ship(x) { for (let i = 3; i < 18; i++) P(x, i, 14, INK); R(x, 4, 15, 13, 1, WASH); P(x, 3, 13, INK); P(x, 17, 13, INK); R(x, 8, 3, 1, 11, INK); R(x, 13, 5, 1, 9, INK); for (const [m, t, w] of [[8, 4, 3], [8, 8, 4], [13, 6, 3], [13, 10, 3]]) { R(x, m - w, t, w * 2 + 1, 3, WASHL); box(x, m - w, t, w * 2 + 1, 3, INK); } line(x, 1, 17, 19, 17, '#6a8aa0'); },
    coin(x) { ell(x, 10, 10, 7, 7, WASH); ring(x, 10, 10, 7, 7, INK); ring(x, 10, 10, 5, 5, INK); R(x, 9, 7, 3, 6, WASHL); P(x, 10, 8, INK); P(x, 10, 11, INK); }
  };
  function margin(key) { return memo('a2mg' + key, () => { const [c, x] = cv(20, 20); (MRG[key] || MRG.quill)(x); return c; }); }

  /* ================= УКРАШЕНИЯ КАРТЫ ================= */
  function compass() {
    return memo('a2cmp', () => {
      const [c, x] = cv(26, 26), cx = 13, cy = 13;
      for (let a = 0; a < 80; a++) { const t = a / 80 * Math.PI * 2; P(x, RD(cx + Math.cos(t) * 9), RD(cy + Math.sin(t) * 9), '#4a3a2a'); if (a % 10 === 0) P(x, RD(cx + Math.cos(t) * 10.5), RD(cy + Math.sin(t) * 10.5), '#4a3a2a'); }
      const kite = (ang, len, wid, cl, cd) => {
        const dx = Math.cos(ang), dy = Math.sin(ang), px = -dy, py = dx;
        for (let rr = 0; rr <= len * 2; rr++) { const rd = rr / 2, w = wid * (1 - rd / len); for (let s = -w; s <= w; s += .5) P(x, RD(cx + dx * rd + px * s), RD(cy + dy * rd + py * s), s < 0 ? cl : cd); }
      };
      for (let k = 0; k < 4; k++) kite(Math.PI / 4 + k * Math.PI / 2, 7, 1.6, '#b8c4c8', '#4a5a64');
      for (let k = 0; k < 4; k++) { const a = -Math.PI / 2 + k * Math.PI / 2; if (k === 0) kite(a, 12, 2.6, '#e05040', '#8a1a14'); else kite(a, 11, 2.6, '#f0ecdc', '#2a3440'); }
      ell(x, cx, cy, 1, 1, K.brass); P(x, cx, cy, K.brassL);
      return outline(c, 'rgba(20,20,30,.5)');
    });
  }
  /* картуш старой карты: свиток с завитками, верёвочная кайма, ветки ели по краям */
  function cartouche(W = 120, H = 22) {
    W = RD(W); H = RD(H);
    return memo(`a2ct|${W}|${H}`, () => {
      const [c, x] = cv(W, H), cw = clamp(RD(H * .32), 5, 12), pa = '#e8dcb8', pl = '#f6eed4', pd = '#c4b088', ink = '#4a3220';
      const x0 = cw - 1, x1 = W - cw + 1;
      R(x, x0, 2, x1 - x0, H - 4, pa); R(x, x0, 2, x1 - x0, 1, pl); R(x, x0, H - 3, x1 - x0, 1, pd); R(x, x0, H - 2, x1 - x0, 1, '#8a6a3a');
      dith(x, x0, 3, x1 - x0, 2, pl); dith(x, x0, H - 6, x1 - x0, 2, sh(pa, .94));
      for (let i = x0 + 3; i < x1 - 3; i++) { const v = (i & 3); P(x, i, 5, v < 2 ? ink : '#a88a5a'); P(x, i, H - 6, v < 2 ? '#a88a5a' : ink); }
      R(x, x0 + 3, 5, 1, H - 10, ink); R(x, x1 - 4, 5, 1, H - 10, ink);
      for (const [fx, d] of [[x0 + 6, 1], [x1 - 7, -1]]) { for (let k = 0; k < 4; k++) { P(x, fx + d * k, 8 + (k & 1), K.sp1); P(x, fx + d * k, H - 9 - (k & 1), K.sp1); } P(x, fx, 7, ink); P(x, fx, H - 8, ink); }
      for (const side of [0, 1]) {
        const cx0 = side ? W - cw : 0;
        for (let i = 0; i < cw; i++) { const t = i / (cw - 1), col = side ? mix(pl, pd, t) : mix(pl, pd, Math.abs(t - .3) * 1.4); R(x, cx0 + i, 0, 1, H, col); }
        R(x, cx0, 0, cw, 1, '#8a6a3a'); R(x, cx0, H - 1, cw, 1, '#6a4a2a'); R(x, side ? cx0 : cx0 + cw - 1, 0, 1, H, '#8a6a3a'); R(x, side ? cx0 + cw - 1 : cx0, 0, 1, H, '#a88a5a');
        const ex = cx0 + (cw >> 1), ey = side ? 2 : H - 3; ell(x, ex, ey, (cw >> 1) - 1, 1, pd); P(x, ex, ey, '#6a4a2a'); P(x, ex + 1, ey, '#8a6a3a');
      }
      return c;
    });
  }
  /* две двухлючные байдарки с гребцами 14×6; f - взмах вёсел */
  function baidarka(f = 0) {
    const k = ((f | 0) % 4 + 4) % 4;
    return memo('a2bd' + k, () => {
      const [c, x] = cv(14, 6);
      const one = (X, Y, ph) => {
        R(x, X, Y, 10, 1, '#c8b07a'); P(x, X + 10, Y - 1, '#a88a5a'); P(x, X - 1, Y, '#8a6a40'); P(x, X + 1, Y + 1, '#6a5030'); R(x, X + 2, Y + 1, 6, 1, '#7a5a38');
        for (const px of [X + 3, X + 7]) {
          P(x, px, Y - 1, '#d8c89c');
          const s = (ph + (px - X)) & 3;
          if (s < 2) { P(x, px - 1, Y - 1 + s, '#4a3a2a'); P(x, px + 1, Y - 1 - s + 1, '#4a3a2a'); } else { P(x, px - 1, Y - 2 + (s & 1), '#4a3a2a'); P(x, px + 1, Y, '#4a3a2a'); }
        }
      };
      one(1, 2, k); one(3, 5, k + 1);
      return c;
    });
  }
  function smoke(f = 0) {
    const k = ((f | 0) % 4 + 4) % 4;
    return memo('a2sm' + k, () => {
      const [c, x] = cv(6, 10);
      for (let n = 0; n < 3; n++) { const t = (k / 4 + n / 3) % 1, y = RD(9 - t * 9), X = RD(2 + Math.sin(t * 5 + 1) * 1.2), col = mix('#7a7a80', '#d8dce0', t);
        if (t < .25) P(x, X, y, col); else if (t < .75) { R(x, X, y - 1, 2, 2, col); P(x, X - 1, y, col); P(x, X + 1, y - 1, mix(col, '#ffffff', .3)); } else dith(x, X - 1, y - 1, 4, 3, col, k & 1); }
      return c;
    });
  }
  function flagAnim(kind = 'rac', f = 0) {
    const k = ((f | 0) % 4 + 4) % 4;
    return memo(`a2fa|${kind}|${k}`, () => { const [c, x] = cv(10, 7); R(x, 0, 0, 1, 7, '#3a2a1a'); flagW(x, 1, 0, kind, 9, 5, k * 1.6, 1); return c; });
  }

  /* ================= ЭПИЛОГИ (W×H, по умолчанию 200×60) ================= */
  /* общие планы */
  function coast(x, W, H, hz, sky = SKY, seed = 3, f = 0) {
    bands(x, 0, 0, W, hz, sky);
    ridge(x, 0, W, hz - 1, RD(H * .3), seed, '#5a6a7c', K.snowS, .45);
    ridge(x, 0, W, hz, RD(H * .08), seed + 1, K.sp1, null); for (let i = 0; i < W; i += 3) spruce(x, i, hz + 1, 3 + RD(hash(i, seed) * 4), K.sp2, K.sp0);
    sea(x, 0, hz + 1, W, H - hz - 1, f, [K.sea3, K.sea2, K.sea1, K.sea0], seed + 2, 0);
  }
  /* Кекур с домом правителя; возвращает точку для флагштока */
  function kekurHouse(x, cx, by, h, st = 'empire', lit = false) {
    kekur(x, cx, by, by - h, 8, 16, 5);
    const S = MST[st], top = by - h;
    R(x, cx - 9, top - 7, 18, 7, S.wall); R(x, cx + 6, top - 7, 3, 7, sh(S.wall, .8)); R(x, cx - 10, top - 8, 20, 1, S.trim);
    tri(x, cx, top - 11, 3, 4, 10, S.roof);
    for (let i = -6; i <= 5; i += 4) R(x, cx + i, top - 5, 2, 2, lit ? K.win : '#28323c');
    R(x, cx - 1, top - 3, 2, 3, S.door);
    if (st === 'empire') { R(x, cx - 2, top - 15, 4, 4, S.wall); ell(x, cx, top - 15, 2, 1, S.roof); R(x, cx - 1, top - 18, 3, 2, lit ? '#fff0b0' : '#f8e8a0'); }
    return [cx + 7, top - 8];
  }
  function rainOver(x, W, H, seed = 1, c = 'rgba(200,210,220,.55)') { for (let i = 0; i < W * H / 60; i++) { const X = hash(i, seed) * W, Y = hash(i, seed + 1) * H; line(x, X, Y, X - 1, Y + 3, c); } }
  function stampAt(x, X, Y, w, h, bg, draw) { R(x, X - 1, Y - 1, w + 2, h + 2, '#f4f0e4'); for (let i = 0; i < w + 2; i += 2) { P(x, X - 1 + i, Y - 1, '#5a5a5a'); P(x, X - 1 + i, Y + h, '#5a5a5a'); } for (let j = 0; j < h + 2; j += 2) { P(x, X - 1, Y - 1 + j, '#5a5a5a'); P(x, X + w, Y - 1 + j, '#5a5a5a'); } R(x, X + 1, Y + 1, w - 2, h - 2, bg); draw(X + 1, Y + 1, w - 2, h - 2); }
  const EPI = {
    sold(x, W, H) {
      const hz = RD(H * .55); coast(x, W, H, hz, SKY, 7);
      const cx = RD(W * .34), [fx, fy] = kekurHouse(x, cx, H - 4, RD(H * .38));
      const ph = Math.min(RD(H * .62), fy - 2); R(x, fx + 6, fy - ph, 1, ph, '#3a2a1a'); P(x, fx + 6, fy - ph - 1, K.gold); P(x, fx + 7, fy - ph, '#c8c0b0');
      const my = fy - ph + 5; poly(x, [[fx + 4, my - 3], [fx + 11, my - 4], [fx + 13, my + 1], [fx + 9, my + 5], [fx + 4, my + 3]], '#f4f4f0'); poly(x, [[fx + 6, my - 1], [fx + 12, my], [fx + 10, my + 3], [fx + 5, my + 2]], '#2848a8'); poly(x, [[fx + 7, my + 1], [fx + 11, my + 2], [fx + 9, my + 5], [fx + 5, my + 4]], '#c82828'); P(x, fx + 13, my - 2, '#f4f4f0'); P(x, fx + 12, my + 4, '#c82828');
      line(x, fx + 7, fy - ph, fx + 12, my - 4, '#c8c0b0'); line(x, fx + 7, fy - ph, fx + 3, my + 2, '#c8c0b0'); line(x, fx + 7, my + 4, fx + 7, fy, '#c8c0b0');
      put(x, { sk: SK[0], c: '#1a2440', hat: 'navy', hc: '#1a2440', pose: 'up' }, fx + 6, my + 18);
      for (let i = 0; i < 6; i++) put(x, { sk: SK[0], c: '#2a3a2a', l: '#e8e0d0', hat: 'cap', hc: '#2a3a2a', it: 'gun', ol: 'rgba(10,10,10,.7)' }, cx - 30 + i * 5, H - 2);
      for (let i = 0; i < 5; i++) put(x, { sk: SK[0], c: '#2a3a6a', l: '#5a6a8a', hat: 'cap', hc: '#2a3a6a', it: 'gun', ol: 'rgba(10,10,10,.7)' }, cx + 22 + i * 5, H - 2);
      steamer(x, RD(W * .72), hz + 10, .9, 'us', 3, true);
    },
    liquid(x, W, H, f) {
      const hz = RD(H * .5); coast(x, W, H, hz, ['#6a7a8a', '#7a8a98', '#8a98a4', '#9aa6b0'], 13);
      shipSail(x, RD(W * .55), hz + 14, 1.1, 'andr', 'frigate', 4);
      R(x, 0, H - 12, RD(W * .3), 12, '#5a5048'); izba(x, 6, H - 12, 26, 9, { roof: K.tesD, rh: 5 });
      R(x, 38, H - 40, 1, 28, '#3a2a1a'); flagW(x, 39, H - 26, 'rac', 10, 6, 2, 0);
      rainOver(x, W, H, 5);
    },
    gubernia(x, W, H) {
      bands(x, 0, 0, W, H, SKYC); ridge(x, 0, W, RD(H * .5), RD(H * .3), 21, '#6a7a8c', K.snow, .5);
      R(x, 0, RD(H * .72), W, H, '#8a8478'); dith(x, 0, RD(H * .72), W, H, '#7a7468');
      const cx = W >> 1, by = RD(H * .78), bw = 64;
      R(x, cx - bw / 2, by - 22, bw, 22, MST.empire.wall); R(x, cx - bw / 2, by - 22, bw, 1, '#f8f4ec'); for (let i = -28; i < 30; i += 7) R(x, cx + i, by - 18, 3, 5, '#28323c');
      for (let k = 0; k < 6; k++) R(x, cx - 14 + k * 5, by - 20, 2, 20, '#f6f2e8');
      tri(x, cx, by - 30, 8, 0, 17, '#f6f2e8'); eagleAt(x, cx, by - 25, .4); tri(x, cx, by - 31, 1, 0, 34, MST.empire.roof); R(x, cx - bw / 2 - 2, by - 23, bw + 4, 1, MST.empire.roof);
      flagPole(x, cx, by - 46, 16, 'ru', 10, 6, 2, 1);
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) izba(x, cx + s * (44 + k * 22) - 8, by, 16, 9, { log: ['#d8c8a0', '#c8b48a', '#b8a090'][k], roof: '#5a6a6a', rh: 4 });
      for (const lx of [cx - 40, cx + 40]) { R(x, lx, by - 10, 1, 12, '#2a2a2a'); R(x, lx - 1, by - 12, 3, 2, '#f8e8a0'); }
    },
    corp(x, W, H) {
      bands(x, 0, 0, W, H, SKY); coast(x, W, RD(H * .7), RD(H * .55), SKY, 23);
      const cx = RD(W * .3), by = RD(H * .7); R(x, cx - 22, by - 26, 44, 26, '#a6ae98'); for (let j = by - 22; j < by; j += 6) for (let i = cx - 18; i < cx + 18; i += 6) R(x, i, j, 3, 4, '#28323c'); tri(x, cx, by - 36, 10, 2, 24, '#3c4c4a'); flagPole(x, cx, by - 50, 14, 'corp', 10, 6, 1, 1);
      R(x, 0, by, W, H - by, '#4a4e48');
      const sw = 22, sh2 = 26, y0 = RD(H * .5);
      stampAt(x, RD(W * .55), y0, sw, sh2, '#3a6a8a', (X, Y, w, h) => { ell(x, X + w / 2, Y + h / 2 + 2, 6, 3, '#6a4a30'); ell(x, X + w / 2 - 6, Y + h / 2, 2, 2, '#6a4a30'); R(x, X, Y, w, 3, '#e0b040'); });
      stampAt(x, RD(W * .55) + 28, y0 - 4, sw, sh2, '#8a2a20', (X, Y, w, h) => { shipSail(x, X + 2, Y + h - 4, .5, 'corp', 'brig', 0); R(x, X, Y, w, 3, '#e0b040'); });
      stampAt(x, RD(W * .55) + 56, y0 + 2, sw, sh2, '#2a5a3a', (X, Y, w, h) => { spruce(x, X + w / 2, Y + h - 2, h - 6, '#8ac07a', '#4a7a3a'); R(x, X, Y, w, 3, '#e0b040'); });
    },
    freecity(x, W, H) {
      const hz = RD(H * .58); R(x, 0, 0, W, hz, '#1a1a24');
      for (let k = 0; k < 14; k++) { const a = Math.PI + k * Math.PI / 13; poly(x, [[W / 2, hz], [W / 2 + Math.cos(a) * W, hz + Math.sin(a) * W], [W / 2 + Math.cos(a + .1) * W, hz + Math.sin(a + .1) * W]], k & 1 ? '#c8a040' : '#e8c860'); }
      ell(x, W / 2, hz, 14, 10, '#f8e8a0');
      sea(x, 0, hz, W, H - hz, 0, ['#2a3a5a', '#1e2a44', '#141e30'], 3, 0); for (let i = 0; i < W; i += 4) P(x, i, hz + 3 + (i & 7), '#c8a040');
      steamer(x, RD(W * .1), hz + 12, .9, 'free', 2); steamer(x, RD(W * .6), hz + 18, 1.1, 'us', 5); shipSail(x, RD(W * .4), hz + 10, .5, 'br', 'brig', 1);
      R(x, W - 18, hz - 28, 8, 28, '#e8e0d0'); R(x, W - 18, hz - 28, 8, 3, '#1a1a1a'); R(x, W - 17, hz - 32, 6, 4, '#f8e8a0'); for (let j = hz - 22; j < hz; j += 6) R(x, W - 18, j, 8, 2, '#1a1a1a');
    },
    dominion(x, W, H) {
      bands(x, 0, 0, W, H, SKYC); ridge(x, 0, W, RD(H * .5), RD(H * .28), 31, '#7a8aa0', K.snow, .55);
      R(x, 0, RD(H * .5), W, H, '#3a5a8a'); sea(x, 0, RD(H * .5), W, RD(H * .2), 0, ['#6a8ab0', '#5a7aa0'], 4, 0); R(x, 0, RD(H * .7), W, H, '#5a6a4a');
      for (let i = 0; i < W; i += 6) spruce(x, i, RD(H * .72), 6 + RD(hash(i, 2) * 6), K.sp2, K.sp0);
      const cx = W >> 1, by = RD(H * .86); R(x, cx - 36, by - 18, 72, 18, '#f0eee6'); R(x, cx + 30, by - 18, 6, 18, '#d0ccc0'); for (let i = -30; i < 30; i += 6) R(x, i + cx, by - 14, 2, 10, '#3a4a6a');
      tri(x, cx, by - 26, 8, 0, 14, '#f0eee6'); ell(x, cx, by - 28, 6, 4, '#3a5a8a'); R(x, cx - 38, by - 19, 76, 1, '#3a5a8a');
      flagPole(x, cx, by - 46, 16, 'dom', 11, 7, 1, 1); R(x, 0, by, W, H - by, '#7a7a70');
    },
    autonomy(x, W, H) {
      bands(x, 0, 0, W, H, SKYC); ridge(x, 0, W, RD(H * .52), RD(H * .34), 41, '#7a8aa0', K.snow, .55);
      ridge(x, 0, W, RD(H * .62), RD(H * .12), 42, K.sp1, null); for (let i = 0; i < W; i += 4) spruce(x, i, RD(H * .64), 5 + RD(hash(i, 3) * 8), K.sp2, K.sp0);
      bands(x, 0, RD(H * .64), W, H, ['#6a7a40', '#7a8448', '#8a8a4a']);
      for (let y = RD(H * .64); y < H; y++) { const cx = RD(W * .8 + (y - H * .64) * 1.2); R(x, cx, y, 10 + RD((y - H * .64) * .8), 1, '#5a80a0'); }
      const fx = RD(W * .42), fy = H - 8; fire(x, fx, fy, 3, 6, 4); smokeUp(x, fx, fy - 8, 20, 9, '#c8c8c0', 5, .1);
      const P5 = [{ sk: SK[2], c: '#d8c89c', trim: '#a82820', hat: 'bent', hc: '#e8dcc0', hair: HR.blk }, { sk: SK[2], c: '#1c2440', trim: '#a82820', robe: 1, hat: 'spruce', hc: '#b89a60', hair: HR.blk, long: 1 }, { sk: SK[3], c: '#b8a070', trim: '#5a3a2a', robe: 1, hat: 'hood', hc: '#a88a5a' }, { sk: SK[1], c: '#3a4a3a', l: '#2a2a2a', hat: 'cap', hc: '#2a2a2a', beard: '#6a4426' }, { sk: SK[2], c: '#8a6a4a', trim: '#d8c8a0', robe: 1, hair: HR.blk, long: 1 }];
      P5.forEach((o, i) => put(x, { ...o, pose: i === 2 ? 'arm' : 'stand' }, fx - 26 + i * 13, H - 3 - (i & 1) * 3));
      flagPole(x, RD(W * .12), H - 40, 38, 'auto', 12, 7, 2, 1);
      raven(x, RD(W * .66), 10, 0); raven(x, RD(W * .72), 16, 3);
    },
    soviet(x, W, H) {
      bands(x, 0, 0, W, H, ['#8a98a8', '#9aa6b2', '#aab4bc']); coast(x, W, RD(H * .75), RD(H * .55), ['#8a98a8', '#9aa6b2', '#aab4bc'], 51);
      R(x, 0, RD(H * .75), W, H, '#5a5448');
      const cx = RD(W * .3); R(x, cx - 18, RD(H * .75) - 22, 36, 22, '#c8c0a8'); for (let i = -14; i < 16; i += 6) R(x, cx + i, RD(H * .75) - 16, 3, 6, '#28323c'); R(x, cx - 20, RD(H * .75) - 23, 40, 2, '#b01c18');
      flagPole(x, cx, RD(H * .75) - 44, 22, 'red', 14, 8, 3, 1);
      R(x, RD(W * .72), RD(H * .75) - 34, 5, 34, '#5a4038'); smokeUp(x, RD(W * .72) + 2, RD(H * .75) - 36, 22, 6, '#9a9aa0', 6, .4);
      for (let k = 0; k < 2; k++) { const bx = RD(W * .45) + k * 30, by = H - 6; for (let i = 0; i < 22; i++) { const u = Math.abs(i - 11) > 9 ? 1 : 0; R(x, bx + i, by - u, 1, 3, '#4a3a2a'); } R(x, bx + 4, by - 4, 14, 2, '#8a8a6a'); dith(x, bx + 2, by - 6, 18, 3, '#6a6a5a'); }
      for (let i = 0; i < 4; i++) put(x, { sk: SK[i % 4], c: ['#3a3a3a', '#4a3a2a', '#2a3a4a', '#5a4a3a'][i], hat: ['kepka', 'kerch', 'cap', 'kepka'][i], hc: i === 1 ? '#c82020' : '#2a2a2a', it: i === 0 ? 'fish' : i === 2 ? 'axe' : null }, RD(W * .1) + i * 11, H - 2);
    },
    white(x, W, H) {
      const hz = RD(H * .6); bands(x, 0, 0, W, hz, SKYE); sea(x, 0, hz, W, H - hz, 0, ['#4a4a62', '#3a3a52', '#2a2a40'], 61, 0);
      const cx = RD(W * .45); poly(x, [[cx - 50, hz + 2], [cx - 30, hz - 10], [cx + 30, hz - 12], [cx + 56, hz + 2]], '#4a4a48'); dith(x, cx - 40, hz - 8, 80, 8, '#3a3a3a');
      R(x, cx - 26, hz - 22, 52, 12, '#e8e0d0'); for (let i = -26; i < 26; i += 4) R(x, cx + i, hz - 24, 2, 2, '#e8e0d0');
      for (const [dx, s] of [[-12, 1], [0, 1.4], [12, 1]]) { const ty = hz - 22 - RD(10 * s); R(x, cx + dx - 3, ty, 6, RD(10 * s), '#f0e8d8'); ell(x, cx + dx, ty - 3, 3, 4, dx === 0 ? K.gold : '#3a6a8a'); R(x, cx + dx, ty - 10, 1, 4, K.gold); R(x, cx + dx - 1, ty - 9, 3, 1, K.gold); }
      flagPole(x, cx + 34, hz - 34, 24, 'white', 11, 7, 3, 1);
      steamer(x, RD(W * .75), hz + 12, .8, 'white', 1, true);
      for (let i = 0; i < 4; i++) R(x, cx - 20 + i * 12, hz - 18, 2, 3, K.win);
    },
    usterr(x, W, H) {
      const hz = RD(H * .52); coast(x, W, H, hz, SKY, 71);
      const by = H - 8; R(x, 0, by, W, 8, '#6a5a48');
      for (let k = 0; k < 6; k++) { const hx = 6 + k * 30, hh = 14 + (k % 3) * 4; R(x, hx, by - hh, 22, hh, ['#c8b89a', '#9a6a4a', '#d8d0c0', '#8a9aa0', '#b08a5a', '#c8c0a8'][k]); R(x, hx, by - hh - 4, 22, 4, ['#c8b89a', '#9a6a4a', '#d8d0c0', '#8a9aa0', '#b08a5a', '#c8c0a8'][k]); R(x, hx + 3, by - hh + 3, 4, 5, '#28323c'); R(x, hx + 14, by - hh + 3, 4, 5, '#28323c'); R(x, hx + 9, by - 6, 4, 6, '#3a2a1a'); }
      flagPole(x, RD(W * .5), by - 42, 34, 'us', 13, 8, 1, 1);
      R(x, RD(W * .8), hz + 4, 40, 3, '#6a4a2c'); R(x, RD(W * .8) + 4, hz - 6, 22, 10, '#a8a090'); R(x, RD(W * .8) + 8, hz - 14, 3, 8, '#4a4040');
    },
    short(x, W, H) {
      const hz = RD(H * .55); coast(x, W, H, hz, SKYC, 81);
      const [fx, fy] = kekurHouse(x, RD(W * .38), H - 3, RD(H * .4));
      flagPole(x, fx + 4, fy - 24, 24, 'rac', 12, 8, 2, 1);
      shipSail(x, RD(W * .62), hz + 16, .9, 'rac', 'brig', 2); baidarkaAt(x, RD(W * .15), H - 8, 16, 1); baidarkaAt(x, RD(W * .22), H - 4, 16, 3);
      gull(x, RD(W * .7), 10, 0); gull(x, RD(W * .78), 14, 3);
    },
    /* наследие */
    city(x, W, H) {
      const hz = RD(H * .55); coast(x, W, H, hz, SKYE, 91);
      for (let k = 0; k < 9; k++) izba(x, RD(W * .45) + k * 12, hz + 6, 10, 6, { roof: K.tesD, rh: 3, lit: 1, log: k & 1 ? '#c8c0a8' : K.logM });
      church(x, RD(W * .88), hz + 6, .8, '#d8c8a0', '#3a6a5a', true);
      kekurHouse(x, RD(W * .3), H - 3, RD(H * .42), 'empire', true);
      const bx = RD(W * .3), byy = H - 3 - RD(H * .42) - 16;
      bayer(x, bx - 70, byy - 8, 70, 16, '#f8f0b8', (i, j) => { const sp = (70 - i) * .1 + 1; return Math.abs(j - 8) < sp ? .5 * (i / 70) : 0; });
      for (let i = 0; i < W / 8; i++) P(x, hash(i, 3) * W, hash(i, 4) * hz * .4, '#f0f0ff');
    },
    villages(x, W, H) {
      const hz = RD(H * .45); coast(x, W, H, hz, SKY, 101);
      poly(x, [[0, H], [0, hz + 8], [W * .4, hz + 14], [W, hz + 10], [W, H * .78], [W * .6, H * .82], [W * .3, H]], '#6a7048'); dith(x, 0, hz + 10, W, 20, '#7a8a50');
      for (let k = 0; k < 3; k++) { const bx = RD(W * .08) + k * 13; ell(x, bx, hz + 18, 5, 3, '#6a7a3a'); R(x, bx - 1, hz + 15, 2, 2, '#2a2a1a'); smokeUp(x, bx, hz + 14, 10, k * 5, '#c8c8c0', 3, .2); }
      church(x, RD(W * .36), hz + 22, .7, '#d8c8a0', '#3a6a5a');
      for (let k = 0; k < 3; k++) { const px = RD(W * .55) + k * 16; R(x, px, hz + 14, 13, 7, '#6a4a30'); tri(x, px + 6, hz + 10, 4, 1, 8, '#4a3020'); R(x, px + 5, hz + 17, 3, 4, '#1a100a'); }
      for (let k = 0; k < 3; k++) izba(x, RD(W * .82) + k * 10, hz + 18, 8, 5, { roof: K.tesD, rh: 3 });
      canoe(x, RD(W * .56), H - 10, 26); baidarkaAt(x, RD(W * .1), H - 6, 18, 2);
    },
    sea(x, W, H, f = 0) {
      bands(x, 0, 0, W, RD(H * .3), SKYE.slice(2)); sea(x, 0, RD(H * .3), W, H - RD(H * .3), f, ['#4a6a80', '#3a5a72', '#2a4a62', '#1e3a52'], 111, 0);
      for (let k = 0; k < 14; k++) { const kx = hash(k, 1) * W, ky = H * .4 + hash(k, 2) * H * .55; for (let j = 0; j < 6; j++) P(x, kx + Math.sin(j) * 1.5, ky + j, '#5a6a2a'); }
      for (let k = 0; k < 5; k++) { const ox = RD(W * (.12 + k * .18)), oy = RD(H * (.5 + (k & 1) * .2)); ell(x, ox, oy, 7, 2, '#5a3a22'); ell(x, ox - 6, oy - 1, 3, 3, '#7a5a3a'); ell(x, ox - 7, oy - 2, 2, 2, '#c8b8a0'); P(x, ox - 8, oy - 2, '#1a1a1a'); P(x, ox - 3, oy - 3, '#5a3a22'); R(x, ox + 6, oy - 2, 2, 1, '#5a3a22'); R(x, ox - 2, oy - 2, 3, 1, '#8a6a4a'); R(x, ox - 10, oy + 2, 22, 1, '#8ab0c8'); if (k === 2) { ell(x, ox - 1, oy - 3, 2, 1, '#8a6a4a'); } }
    },
    manor(x, W, H) { const img = manor({ main: { lvl: 3, style: 'empire' }, wingL: { lvl: 2, style: 'log' }, wingR: { lvl: 2, style: 'merch' }, tower: { lvl: 3, style: 'log' }, gate: { lvl: 2, style: 'log' }, garden: { lvl: 2, style: 'log' }, pier: { lvl: 2, style: 'log' } }, Math.max(W, 2 * H), Math.max(H, RD(W / 2)), 3, 'rac', true); x.drawImage(img, RD((W - img.width) / 2), RD((H - img.height) * .45)); },
    flag(x, W, H, f = 0, kind = 'rac') {
      bands(x, 0, 0, W, H, SKYC); cloud(x, RD(W * .2), 10, 10); cloud(x, RD(W * .8), 18, 8);
      R(x, RD(W * .2), 4, 2, H - 4, '#3a2a1a'); ell(x, RD(W * .2) + 1, 4, 2, 2, K.gold);
      const fw = RD(W * .6), fh = RD(H * .5); flagW(x, RD(W * .2) + 2, 6, kind === 'rac' ? 'ru' : kind, fw, fh, f * .4 + 1, 2);
      if (kind === 'rac') eagleAt(x, RD(W * .2) + 4 + RD(fh / 3), 6 + RD(fh / 6) + 2, Math.max(.4, fh / 60));
    },
    /* части */
    war(x, W, H) {
      bands(x, 0, 0, W, H, ['#5a5a5e', '#6a6a6c', '#7a7876', '#8a8680']); ridge(x, 0, W, RD(H * .5), RD(H * .3), 121, '#4a4e54', '#9aa0a8', .4);
      R(x, 0, RD(H * .7), W, H, '#4a4238');
      for (let i = 0; i < W * .7; i += 4) { const h = hash(i, 5) < .4 ? 4 + RD(hash(i, 6) * 8) : 18 + RD(hash(i, 7) * 6); R(x, RD(W * .15) + i, RD(H * .7) - h, 3, h, hash(i, 5) < .4 ? '#1a1410' : '#5a4430'); P(x, RD(W * .15) + i + 1, RD(H * .7) - h, '#2a2018'); }
      for (const sx of [.3, .55, .7]) smokeUp(x, RD(W * sx), RD(H * .66), RD(H * .6), RD(sx * 30), '#3a3a3e', 7, .3);
      canoe(x, RD(W * .05), H - 6, 30, '#2a1a14', '#5a2a20');
    },
    famine(x, W, H) {
      bands(x, 0, 0, W, H, ['#8a94a0', '#9aa4ae', '#b0b8c0']); R(x, 0, RD(H * .66), W, H, K.snow); dith(x, 0, RD(H * .66), W, 4, K.snowS);
      const cx = RD(W * .4), by = RD(H * .8); izba(x, cx - 24, by, 48, 18, { roof: '#6a6460', rh: 8, snow: 1 }); R(x, cx - 4, by - 12, 8, 12, '#14100c');
      for (let k = 0; k < 3; k++) { const bx = cx + 34 + k * 10; R(x, bx, by - 8, 8, 8, '#7a5a3a'); R(x, bx, by - 7, 8, 1, '#3a2a1a'); R(x, bx + 1, by - 9, 6, 1, '#2a1a10'); }
      for (const [rx, ry] of [[cx - 10, by - 28], [cx + 4, by - 29], [cx + 50, by - 12]]) { R(x, rx, ry, 3, 2, '#14141a'); P(x, rx + 3, ry - 1, '#14141a'); P(x, rx - 1, ry + 1, '#14141a'); }
      snowfall(x, W, H, 0, 60, 7);
    },
    school(x, W, H) {
      bands(x, 0, 0, W, H, SKYC); R(x, 0, RD(H * .7), W, H, '#6a7a48'); dith(x, 0, RD(H * .7), W, 3, '#7a8a50');
      const cx = RD(W * .3), by = RD(H * .78); izba(x, cx - 26, by, 52, 18, { roof: '#5a6a6a', rh: 8, lit: 0 }); R(x, cx - 3, by - 10, 6, 10, '#4a2e18'); R(x, cx - 1, by - 35, 2, 5, '#3a2a1a'); ell(x, cx, by - 30, 2, 2, K.brass);
      put(x, { sk: SK[1], c: '#3a2a4a', robe: 1, hair: HR.blk, hat: 'kerch', hc: '#5a7aa0', it: 'paper' }, RD(W * .55), H - 4);
      for (let i = 0; i < 5; i++) { const o = { sk: SK[i % 4], c: ['#8a2a20', '#3a5a8a', '#d8c89c', '#5a6a3a', '#7a5a3a'][i], hair: HR.blk, hat: i === 2 ? 'hood' : i === 4 ? 'cap' : null, hc: '#7a6040', it: i & 1 ? 'paper' : null }; x.drawImage(man(o), RD(W * .62) + i * 9, H - 15, 9, 13); }
    },
    smallpox(x, W, H) {
      bands(x, 0, 0, W, H, ['#8a8e94', '#9a9ea2', '#aaacae']); R(x, 0, RD(H * .62), W, H, '#6a6a60'); dith(x, 0, RD(H * .62), W, H, '#5a5a52');
      for (let k = 0; k < 5; k++) { const hx = RD(W * .08) + k * 26, by = RD(H * .78) + (k & 1) * 4; izba(x, hx, by, 18, 8, { roof: '#5a5650', rh: 4, log: '#7a6a58' }); }
      for (let k = 0; k < 3; k++) { const cx = RD(W * .72) + k * 12, by = H - 6 + (k & 1) * 2; R(x, cx, by - 10, 1, 10, '#3a3028'); R(x, cx - 3, by - 7, 7, 1, '#3a3028'); line(x, cx - 2, by - 3, cx + 2, by - 4, '#3a3028'); }
      bayer(x, 0, RD(H * .55), W, RD(H * .2), '#c8ccd0', (i, j) => .12 * Math.sin(j / (H * .2) * Math.PI));
    },
    treaty(x, W, H) {
      bands(x, 0, 0, W, H, SKY); for (let i = 0; i < W; i += 5) spruce(x, i, RD(H * .6), 10 + RD(hash(i, 4) * 12), K.sp1, K.sp0);
      R(x, 0, RD(H * .6), W, H, '#6a5a40'); dith(x, 0, RD(H * .6), W, H, '#5a4a34');
      const cx = W >> 1, ty = RD(H * .72); R(x, cx - 20, ty, 40, 3, '#8a6036'); R(x, cx - 18, ty + 3, 2, 10, '#5a3a20'); R(x, cx + 16, ty + 3, 2, 10, '#5a3a20'); R(x, cx - 8, ty - 2, 16, 3, '#f0e8d0'); line(x, cx + 2, ty - 2, cx + 8, ty - 8, '#f0f0e8');
      poly(x, [[cx + 22, ty - 10], [cx + 30, ty - 10], [cx + 29, ty], [cx + 26, ty + 2], [cx + 23, ty]], '#c87a4a'); line(x, cx + 23, ty - 6, cx + 29, ty - 6, '#7a4a2a'); line(x, cx + 26, ty - 6, cx + 26, ty, '#7a4a2a');
      x.drawImage(man({ sk: SK[2], c: '#1c2440', trim: '#a82820', robe: 1, hat: 'spruce', hc: '#b89a60', hair: HR.blk, long: 1, pose: 'arm' }), cx + 26, ty - 28, 22, 32);
      x.drawImage(man({ sk: SK[0], c: '#1a2440', l: '#e8e0d0', hat: 'bic', hc: '#141414', trim: K.gold, pose: 'arm' }), cx - 48, ty - 28, 22, 32);
    },
    gold(x, W, H) {
      bands(x, 0, 0, W, H, ['#9aaab6', '#b0bcc4', '#c4ccd2']); ridge(x, 0, W, RD(H * .55), RD(H * .4), 131, '#6a7480', K.snow, .55);
      R(x, 0, RD(H * .62), W, H, '#5a4a36'); dith(x, 0, RD(H * .62), W, H, '#4a3a28');
      for (let k = 0; k < 3; k++) { const tx = RD(W * .08) + k * 26, ty = RD(H * .8); tri(x, tx, ty - 10, 10, 1, 9, '#e8e0cc'); R(x, tx, ty - 10, 1, 10, '#8a7a5a'); }
      for (let y = RD(H * .7); y < H; y++) R(x, RD(W * .55 + (y - H * .7) * 1.5), y, 12, 1, '#5a7484');
      for (let i = 0; i < 3; i++) put(x, { sk: SK[i], c: ['#8a2a20', '#3a4a6a', '#5a5a3a'][i], l: '#3a3a4a', hat: 'slouch', hc: '#5a4a38', beard: ['#6a4426', '#8a6a40', '#3a2a1a'][i], pose: i === 1 ? 'sit' : 'stand', it: i === 0 ? 'axe' : null }, RD(W * .5) + i * 16, H - 4);
      for (let k = 0; k < 8; k++) { const gx = RD(W * .6 + hash(k, 1) * W * .3), gy = RD(H * .8 + hash(k, 2) * H * .15); P(x, gx, gy, K.gold); if (k & 1) { P(x, gx, gy - 2, K.goldL); P(x, gx - 1, gy - 1, K.goldL); P(x, gx + 1, gy - 1, K.goldL); } }
    },
    debt(x, W, H) {
      R(x, 0, 0, W, H, '#5a3a22'); for (let y = 0; y < H; y += 6) R(x, 0, y, W, 1, '#4a2e1a');
      const bx = RD(W * .1), by = RD(H * .15), bw = RD(W * .45), bh = RD(H * .7);
      R(x, bx, by, bw, bh, '#f0e8d0'); R(x, bx + (bw >> 1), by, 1, bh, '#c8b890'); box(x, bx, by, bw, bh, '#8a7a5a');
      for (let j = by + 4; j < by + bh - 3; j += 4) { R(x, bx + 3, j, (bw >> 1) - 6, 1, '#6a6a7a'); R(x, bx + (bw >> 1) + 3, j, (bw >> 1) - 8 - (j % 3) * 3, 1, '#b82820'); }
      const sx = RD(W * .72), sy = RD(H * .2); R(x, sx, sy, 1, RD(H * .6), K.brassD); R(x, sx - 6, sy + RD(H * .6), 13, 2, K.brassD); line(x, sx - 16, sy + 2, sx + 16, sy + 8, K.brass);
      for (const [cx2, cy2] of [[sx - 16, sy + 2], [sx + 16, sy + 8]]) { line(x, cx2, cy2, cx2 - 5, cy2 + 10, K.brassD); line(x, cx2, cy2, cx2 + 5, cy2 + 10, K.brassD); R(x, cx2 - 6, cy2 + 10, 13, 2, K.brass); }
      for (let k = 0; k < 4; k++) ell(x, sx + 16, sy + 18 - k * 2 - 6, 4, 1, k & 1 ? K.gold : K.goldD);
      R(x, sx - 20, sy + 9, 8, 3, '#f0e8d0'); R(x, sx - 19, sy + 10, 6, 1, '#b82820');
    }
  };
  function epi(key = 'short', W = 200, H = 60) {
    W = RD(W) || 200; H = RD(H) || 60;
    const [k0, k1] = String(key).split('_');
    const D = EPI[k0] || EPI.short;
    return memo(`a2ep|${key}|${W}|${H}`, () => {
      const [c, x] = cv(W, H);
      if (k0 === 'flag') D(x, W, H, 2, k1 || 'rac'); else D(x, W, H, 0);
      frame1(x, W, H, '#1a140e');
      return c;
    });
  }

  /* ================= КАРТИНКИ КАРТОЧЕК ПОМОЩИ ================= */
  const HELP = {
    map(x, W, H) { R(x, 0, 0, W, H, '#e8dcb8'); dith(x, 0, 0, W, H, '#dccca0'); const mh = H - 8, mw = RD(mh * 1.6); mapAk(x, RD((W - mw) / 2), 4, mw, mh, '#c8bc8a', '#5a3e22'); x.drawImage(compass(), W - 28, H - 28); shipSail(x, 8, H - 10, .35, 'rac', 'brig', 0); for (let i = 0; i < W; i += 6) P(x, i, H - 3, '#a89060'); },
    city(x, W, H) { const hz = RD(H * .45); coast(x, W, H, hz, SKY, 141); for (let k = 0; k < 6; k++) izba(x, 8 + k * 16, H - 10, 13, 8, { roof: K.tesD, rh: 4, chim: k & 1 }); church(x, W - 30, H - 10, .9); R(x, 0, H - 10, W, 10, '#6a5a44'); dith(x, 0, H - 10, W, 10, '#5a4a38'); kekurHouse(x, RD(W * .62), H - 8, RD(H * .5)); },
    cabinet(x, W, H) { boards(x, 0, 0, W, H, '#5a3a22', 8, 3); R(x, RD(W * .6), 6, RD(W * .3), RD(H * .55), '#f0ece0'); cabWindow(x, RD(W * .6) + 2, 8, RD(W * .3) - 4, RD(H * .55) - 4, 1, 0); R(x, 0, RD(H * .7), W, H, '#6a4426'); R(x, 0, RD(H * .7), W, 2, '#8a6038'); R(x, 20, RD(H * .7) - 6, 24, 7, '#f0e8d0'); R(x, 31, RD(H * .7) - 6, 1, 7, '#c8b890'); R(x, 56, RD(H * .7) - 5, 14, 5, '#e0d6bc'); ell(x, 63, RD(H * .7) - 4, 1, 1, K.wax); R(x, 8, RD(H * .7) - 8, 2, 8, '#f0ead8'); flame(x, 8, RD(H * .7) - 9, 2); },
    book(x, W, H) { R(x, 0, 0, W, H, '#4a2e1a'); const bw = Math.min(W - 16, 110), bx = RD((W - bw) / 2); R(x, bx - 2, 6, bw + 4, H - 10, '#5a1a10'); R(x, bx, 4, bw, H - 10, '#f0e8d0'); R(x, bx + (bw >> 1), 4, 1, H - 10, '#c8b890'); for (let j = 10; j < H - 10; j += 4) { R(x, bx + 6, j, (bw >> 1) - 12, 1, '#7a6a5a'); R(x, bx + (bw >> 1) + 6, j, (bw >> 1) - 14, 1, '#7a6a5a'); } R(x, bx + 6, 8, 6, 6, '#a82820'); R(x, bx + (bw >> 1) + 4, 4, 2, H - 6, '#c82020'); x.drawImage(margin('quill'), bx + bw - 18, H - 24); },
    mail(x, W, H) { x.drawImage(desk(W, H, 0), 0, 0); for (let k = 0; k < 5; k++) { const lx = RD(W * .3) + k * 3, ly = RD(H * .2) + k * 5; x.drawImage(letter(['letter', 'urgent', 'dispatch', 'birch', 'report'][k]), lx, ly, 32, 24); } x.drawImage(waxSeal(), W - 36, 6); },
    markets(x, W, H) { coast(x, W, H, RD(H * .45), SKYC, 151); shipSail(x, 10, H - 6, .8, 'rac', 'brig', 1); steamer(x, RD(W * .55), H - 8, .7, 'us', 1); const gx = W - 22, gy = 18; ring(x, gx, gy, 13, 13, K.brassD); ell(x, gx, gy, 11, 11, '#4a7aa0'); ell(x, gx - 3, gy - 3, 4, 5, '#c8b070'); ell(x, gx + 4, gy + 3, 3, 3, '#a8a060'); for (let k = 0; k < 3; k++) { R(x, 40 + k * 9, H - 14, 8, 6, '#6a4a30'); dith(x, 40 + k * 9, H - 14, 8, 6, '#8a6a48'); } for (let k = 0; k < 4; k++) ell(x, 72, H - 6 - k * 2, 4, 1, k & 1 ? K.gold : K.goldD); },
    peoples(x, W, H) { R(x, 0, 0, W, H, '#4a5a6a'); bands(x, 0, 0, W, H, ['#5a6a7a', '#4a5a6a', '#3a4a5a']); const ks = ['toyon_a', 'tl_raven', 'yupik_elder', 'creole_f']; const n = W >= 130 ? 4 : 3, sw = Math.min(36, RD((W - 8) / n) - 2); ks.slice(0, n).forEach((k, i) => { const X = RD(4 + i * (W - 8) / n + ((W - 8) / n - sw) / 2); x.drawImage(ART.portrait(k), RD((40 - sw) / 2), 0, sw, Math.min(48, H - 4), X, 2, sw, Math.min(48, H - 4)); box(x, X - 1, 1, sw + 2, Math.min(48, H - 4) + 2, '#1a140e'); }); },
    petersburg(x, W, H) { const hz = RD(H * .62); bands(x, 0, 0, W, hz, ['#8a98a4', '#9aa6b0', '#aab4bc', '#bcc4c8']); cloud(x, RD(W * .7), 8, 8, '#d0d8dc', '#a0aab4'); R(x, 0, hz - 5, W, 5, '#c8b878'); R(x, 0, hz - 5, W, 1, '#e0d0a0'); for (let i = 0; i < W; i += 9) R(x, i, hz - 8, 6, 3, '#d8c890'); const sx = RD(W * .38); R(x, sx - 14, hz - 12, 28, 7, '#e0d0a0'); R(x, sx + 6, hz - 12, 8, 7, '#c8b878'); for (let i = sx - 12; i < sx + 12; i += 4) R(x, i, hz - 10, 2, 3, '#6a6a6a'); R(x, sx - 4, hz - 22, 8, 10, '#e8d8a8'); R(x, sx - 3, hz - 28, 6, 6, '#e8d8a8'); R(x, sx - 2, hz - 32, 4, 4, '#d8c890'); tri(x, sx, hz - 36, 4, 0, 2, K.goldD); R(x, sx, hz - 56, 1, 20, K.gold); P(x, sx, hz - 57, K.goldL); P(x, sx - 1, hz - 55, K.gold); sea(x, 0, hz, W, H - hz, 0, ['#7a8a98', '#6a7a8a', '#5a6a7a'], 161, 0); shipSail(x, RD(W * .62), hz + 10, .4, 'ru', 'sloop', 1); R(x, 0, H - 5, W, 5, '#8a8478'); R(x, 0, H - 5, W, 1, '#a8a294'); eagleAt(x, W - 16, 16, .7); },
    aud(x, W, H) { x.drawImage(audBg('office', 320, 120, 0), RD((W - 320) / 2), RD((H - 120) / 2) - 10); const ph = H - 6; x.drawImage(bigPortrait('baranov', 3, 2), 0, 0, 56, 72, RD(W / 2 - ph * 56 / 72 / 2), 3, RD(ph * 56 / 72), ph); },
    ships(x, W, H) { coast(x, W, H, RD(H * .4), SKY, 171); shipSail(x, 8, RD(H * .82), 1.1, 'rac', 'brig', 2); steamer(x, RD(W * .58), RD(H * .86), .9, 'rac', 3); baidarkaAt(x, RD(W * .45), H - 4, 14, 1); }
  };
  function help(key = 'map', W = 150, H = 60) {
    W = RD(W) || 150; H = RD(H) || 60;
    return memo(`a2hp|${key}|${W}|${H}`, () => { const [c, x] = cv(W, H); (HELP[key] || HELP.map)(x, W, H); frame1(x, W, H, '#1a140e'); return c; });
  }

  /* ================= ГРАВЮРЫ ОТКРЫТИЙ И СОБЫТИЙ (сепия, штриховка) ================= */
  /* сцена рисуется цветом теми же мотивами, затем переводится в гравюру: контуры, перекрёстная штриховка в тенях,
     косая в полутонах, горизонтальная в светлом (небо), бумага с волокнами */
  const SEP = ['#24140a', '#5a3a1c', '#8a6a3c', '#cbb084', '#ece0c2'];
  function engraveFx(x, W, H) {
    const d = x.getImageData(0, 0, W, H), p = d.data, L = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) { const a = p[i * 4 + 3] / 255; L[i] = (.299 * p[i * 4] + .587 * p[i * 4 + 1] + .114 * p[i * 4 + 2]) / 255 * a + (1 - a); }
    const S = SEP.map(rgb);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const k = j * W + i, v = L[k], e = Math.max(Math.abs(v - (i + 1 < W ? L[k + 1] : v)), Math.abs(v - (j + 1 < H ? L[k + W] : v)));
      let c;
      if (e > .2) c = v < .5 ? 0 : 1;
      else if (v < .16) c = ((i + j) & 3) === 0 ? 1 : 0;
      else if (v < .32) c = ((i + j) % 3 === 0 || (i - j + 3000) % 3 === 0) ? 1 : 2;
      else if (v < .48) c = (i + j) % 3 === 0 ? 1 : 3;
      else if (v < .62) c = (i + j) % 4 === 0 ? 2 : 3;
      else if (v < .8) c = j % 3 === 0 && ((i + (j >> 2)) % 7) ? 3 : 4;
      else c = 4;
      if (c === 4 && hash(i, j, 7) < .04) c = 3;
      const q = k * 4; p[q] = S[c][0]; p[q + 1] = S[c][1]; p[q + 2] = S[c][2]; p[q + 3] = 255;
    }
    x.putImageData(d, 0, 0);
    box(x, 0, 0, W, H, SEP[0]); box(x, 2, 2, W - 4, H - 4, SEP[1]); box(x, 1, 1, W - 2, H - 2, SEP[4]);
  }
  /* мотивы (рисуются цветом) */
  const big = (x, o, X, Y, s = 2) => x.drawImage(man(o), RD(X - 5 * s), RD(Y - 15 * s), 11 * s, 16 * s);
  function room(x, W, H, wall = '#a89878', floor = '#6a5038', win = true) {
    R(x, 0, 0, W, H, wall); for (let i = 0; i < W; i += 9) R(x, i, 0, 1, RD(H * .7), sh(wall, .9));
    R(x, 0, RD(H * .7), W, H, floor); for (let y = RD(H * .7); y < H; y += 5) R(x, 0, y, W, 1, sh(floor, .8));
    if (win) { R(x, RD(W * .66), 12, RD(W * .24), RD(H * .38), '#dde4e8'); box(x, RD(W * .66), 12, RD(W * .24), RD(H * .38), '#3a2a1a'); R(x, RD(W * .78), 12, 1, RD(H * .38), '#3a2a1a'); R(x, RD(W * .66), 12 + RD(H * .19), RD(W * .24), 1, '#3a2a1a'); }
  }
  function tbl(x, X, Y, w, c = '#5a3a1e') { R(x, X, Y, w, 4, c); R(x, X, Y, w, 1, sh(c, 1.3)); R(x, X + 2, Y + 4, 3, 22, sh(c, .7)); R(x, X + w - 5, Y + 4, 3, 22, sh(c, .7)); }
  function rifle(x, X, Y, L, kind = 'perc') {
    const st = '#6a4220', mt = '#2a2a30';
    poly(x, [[X, Y + 3], [X + L * .28, Y], [X + L * .28, Y + 3], [X + 4, Y + 7]], st);
    R(x, X + RD(L * .28), Y, RD(L * .6), 3, st); R(x, X + RD(L * .3), Y - 1, RD(L * .7), 2, mt);
    R(x, X + RD(L * .28), Y + 3, 6, 2, mt); ell(x, X + RD(L * .3) + 3, Y + 5, 2, 2, mt);
    if (kind === 'berdan') { R(x, X + RD(L * .27), Y - 3, 8, 2, '#4a4a50'); R(x, X + RD(L * .27) + 6, Y - 4, 2, 2, '#4a4a50'); }
    if (kind === 'mosin') { R(x, X + RD(L * .27), Y - 3, 3, 2, '#4a4a50'); line(x, X + RD(L * .3) - 2, Y + 3, X + RD(L * .3) - 4, Y + 6, mt); R(x, X + RD(L * 1.0), Y - 1, RD(L * .25), 1, '#9aa0a8'); }
    if (kind === 'perc') { P(x, X + RD(L * .29), Y - 2, mt); P(x, X + RD(L * .29) + 1, Y - 3, mt); }
  }
  function bottle(x, X, Y, c = '#6a8a7a') { R(x, X, Y - 8, 5, 8, c); R(x, X + 1, Y - 11, 3, 3, c); R(x, X + 1, Y - 12, 3, 1, '#5a3a1a'); P(x, X + 1, Y - 6, '#e8f0f0'); }
  function cloudBig(x, X, Y, w) { ell(x, X, Y, w, RD(w * .35), '#e8e8e8'); ell(x, X - RD(w * .5), Y + 2, RD(w * .5), RD(w * .3), '#d8d8d8'); ell(x, X + RD(w * .6), Y + 1, RD(w * .45), RD(w * .3), '#f0f0f0'); }
  function loco(x, X, Y, s = 1) {
    R(x, X, Y - 14 * s, 34 * s, 10 * s, '#2a2a30'); ell(x, X + 34 * s, Y - 9 * s, 2 * s, 5 * s, '#3a3a40'); R(x, X - 10 * s, Y - 20 * s, 12 * s, 16 * s, '#3a3a40'); R(x, X - 8 * s, Y - 18 * s, 4 * s, 4 * s, '#d8dce0');
    R(x, X + 24 * s, Y - 24 * s, 5 * s, 10 * s, '#2a2a30'); R(x, X + 23 * s, Y - 25 * s, 7 * s, 2 * s, '#2a2a30'); R(x, X + 12 * s, Y - 18 * s, 6 * s, 4 * s, '#3a3a40');
    for (const wx of [X - 4 * s, X + 6 * s, X + 16 * s, X + 26 * s]) { ell(x, wx, Y - 3 * s, 4 * s, 4 * s, '#1a1a1a'); ell(x, wx, Y - 3 * s, 2 * s, 2 * s, '#6a6a70'); }
    poly(x, [[X + 34 * s, Y - 2 * s], [X + 40 * s, Y], [X + 34 * s, Y - 6 * s]], '#4a4a50');
    for (let k = 0; k < 5; k++) ell(x, X + 26 * s - k * 9 * s, Y - 30 * s - k * 3 * s, (3 + k) * s, (2 + k * .6) * s, k < 2 ? '#7a7a7a' : '#c8c8c8');
  }
  function pylon(x, X, Y, h) { line(x, X - 4, Y, X, Y - h, '#3a3a40'); line(x, X + 4, Y, X, Y - h, '#3a3a40'); for (let j = 4; j < h; j += 5) line(x, X - 4 + RD(4 * j / h), Y - j, X + 4 - RD(4 * j / h), Y - j - 4, '#5a5a60'); R(x, X - 7, Y - h + 3, 15, 1, '#3a3a40'); for (const d of [-7, 7]) P(x, X + d, Y - h + 4, '#e8e8e8'); }
  /* берег для гравюры: светлое спокойное море, чтобы штриховка не превращалась в кашу */
  function coastE(x, W, H, hz, sky = SKY, seed = 3) {
    bands(x, 0, 0, W, hz, ['#b8c4cc', '#c8d0d6', '#d8dee2', '#e4e8ea']);
    ridge(x, 0, W, hz - 1, RD(H * .22), seed, '#8a96a2', '#e8eef2', .45);
    ridge(x, 0, W, hz, RD(H * .06), seed + 1, '#5a6a5a', null);
    bands(x, 0, hz + 1, W, H - hz - 1, ['#b0bcc4', '#a4b2bc', '#98a8b4', '#8c9eac']);
    for (let i = 0; i < W * (H - hz) / 90; i++) { const yy = hz + 2 + RD(hash(i, seed) * (H - hz - 3)), xx = RD(hash(i, seed + 1) * W); R(x, xx, yy, 3 + RD((yy - hz) / (H - hz) * 8), 1, '#6a7c8a'); }
  }
  const ENG = {
    vaccine(x, W, H) { room(x, W, H); tbl(x, RD(W * .1), RD(H * .62), 40); for (let k = 0; k < 3; k++) bottle(x, RD(W * .12) + k * 8, RD(H * .62), ['#6a8a7a', '#8a6a5a', '#5a6a8a'][k]); R(x, RD(W * .1) + 28, RD(H * .62) - 3, 10, 3, '#8a8a90'); big(x, { sk: SK[0], c: '#2a2a2a', l: '#3a3a3a', beard: '#6a4a2a', hair: HR.brn, pose: 'arm', it: 'paper' }, RD(W * .5), RD(H * .92), 3); big(x, { sk: SK[2], c: '#d8c89c', trim: '#a82820', hair: HR.blk, long: 1, pose: 'sit' }, RD(W * .74), RD(H * .92), 3); },
    krug(x, W, H) { coastE(x, W, H, RD(H * .5), SKY, 201); shipSail(x, RD(W * .3), RD(H * .86), 2.2, 'andr', 'frigate', 2); const gx = RD(W * .16), gy = RD(H * .22); ell(x, gx, gy, 18, 18, '#c8c0a8'); ring(x, gx, gy, 18, 18, '#3a2a1a'); for (const k of [6, 12]) ring(x, gx, gy, k, 18, '#7a6a5a'); ring(x, gx, gy, 18, 6, '#7a6a5a'); ell(x, gx - 5, gy - 4, 6, 8, '#8a7a5a'); for (let a = 0; a < 40; a++) { const t = a / 40 * Math.PI * 2; if (a & 1) P(x, gx + RD(Math.cos(t) * 13), gy + RD(Math.sin(t) * 6), '#2a1a0a'); } },
    cans(x, W, H) { room(x, W, H); shipSail(x, RD(W * .68), RD(H * .4), .6, 'rac', 'brig', 0); tbl(x, RD(W * .1), RD(H * .68), RD(W * .76)); const cx = RD(W * .42); for (let r2 = 0; r2 < 4; r2++) for (let k = 0; k <= 3 - r2; k++) { const X = cx - (3 - r2) * 7 + k * 14, Y = RD(H * .68) - 12 - r2 * 12; R(x, X, Y, 12, 12, '#b8bcc4'); R(x, X, Y + 3, 12, 6, '#c8a870'); R(x, X + 9, Y, 3, 12, '#8a8e98'); R(x, X, Y, 12, 1, '#e8ecf0'); } },
    telegraph(x, W, H) { bands(x, 0, 0, W, RD(H * .55), SKY); ridge(x, 0, W, RD(H * .55), RD(H * .2), 203, '#6a7480', K.snow, .5); R(x, 0, RD(H * .55), W, H, '#c8c4b0'); for (let k = 0; k < 7; k++) { const t = k / 6, X = RD(W * (.08 + t * .8)), Y = RD(H * (.95 - t * .38)), h = RD(H * (.6 - t * .42)); R(x, X, Y - h, Math.max(1, RD(3 - t * 2)), h, '#4a3420'); R(x, X - RD(6 - t * 4), Y - h + 2, RD(12 - t * 8) + 1, 1, '#4a3420'); } for (let i = 0; i < W * .9; i++) { const t = i / (W * .8), X = RD(W * .08) + i; if (t <= 1) P(x, X, RD(H * (.95 - t * .38)) - RD(H * (.6 - t * .42)) + 2 + RD(Math.abs(Math.sin(t * 6 * Math.PI)) * 4 * (1 - t)), '#1a1a1a'); } R(x, RD(W * .62), RD(H * .82), 30, 8, '#5a3a1e'); R(x, RD(W * .66), RD(H * .78), 16, 4, '#2a2a2a'); R(x, RD(W * .74), RD(H * .74), 2, 4, '#2a2a2a'); },
    steam(x, W, H) { coastE(x, W, H, RD(H * .5), SKY, 205, 0); steamer(x, RD(W * .14), RD(H * .84), 3, 'rac', 6, true); },
    photo(x, W, H) { room(x, W, H, '#9a8a78'); const tx = RD(W * .25), ty = RD(H * .8); line(x, tx, ty - 30, tx - 10, ty, '#3a2a1a'); line(x, tx, ty - 30, tx + 10, ty, '#3a2a1a'); line(x, tx, ty - 30, tx, ty, '#3a2a1a'); R(x, tx - 10, ty - 44, 22, 14, '#4a3020'); for (let k = 0; k < 4; k++) R(x, tx + 12 + k * 3, ty - 43 + k, 3, 12 - 2 * k, '#2a2a2a'); ell(x, tx + 26, ty - 37, 3, 3, '#6a7a8a'); poly(x, [[tx - 12, ty - 46], [tx + 2, ty - 46], [tx - 2, ty - 20], [tx - 18, ty - 22]], '#1a1a1a'); R(x, RD(W * .62), RD(H * .45), 30, 40, '#5a4a3a'); big(x, { sk: SK[1], c: '#1c2440', l: '#2a2a3a', beard: '#4a3a2a', hat: 'top', pose: 'sit' }, RD(W * .72), RD(H * .9), 3); },
    narcosis(x, W, H) { room(x, W, H, '#b8b0a0'); R(x, RD(W * .2), RD(H * .62), RD(W * .6), 8, '#e8e8e0'); R(x, RD(W * .22), RD(H * .62) + 8, 4, 26, '#6a6a70'); R(x, RD(W * .76), RD(H * .62) + 8, 4, 26, '#6a6a70'); ell(x, RD(W * .3), RD(H * .58), 6, 4, '#d8b898'); R(x, RD(W * .34), RD(H * .58), RD(W * .38), 5, '#e0dcd0'); big(x, { sk: SK[0], c: '#e8e8e0', l: '#3a3a3a', beard: '#5a4a3a', hair: HR.gry, pose: 'arm' }, RD(W * .5), RD(H * .58), 3); ell(x, RD(W * .3) + 2, RD(H * .55), 4, 3, '#c8c8c0'); bottle(x, RD(W * .84), RD(H * .62), '#8a6a3a'); R(x, RD(W * .5) - 1, 0, 2, 14, '#3a3a3a'); ell(x, RD(W * .5), 16, 8, 3, '#4a4a4a'); },
    rifles(x, W, H) { room(x, W, H, '#8a7a5a', '#5a4030', false); for (let k = 0; k < 5; k++) { const X = RD(W * .12) + k * 12; R(x, X, RD(H * .2), 2, RD(H * .55), '#2a2a30'); R(x, X - 1, RD(H * .5), 4, RD(H * .25), '#6a4220'); } R(x, RD(W * .08), RD(H * .75), 66, 4, '#4a3020'); big(x, { sk: SK[0], c: '#2a3a2a', l: '#e8e0d0', hat: 'cap', hc: '#2a3a2a', it: 'gun', beard: '#6a4426' }, RD(W * .74), RD(H * .92), 3); },
    cable(x, W, H) { coastE(x, W, H, RD(H * .42), SKY, 207); shipSail(x, RD(W * .3), RD(H * .7), 1.8, 'br', 'frigate', 2); R(x, RD(W * .3) - 8, RD(H * .7) - 18, 14, 14, '#3a3a3a'); ell(x, RD(W * .3) - 1, RD(H * .7) - 11, 8, 8, '#2a2a2a'); ell(x, RD(W * .3) - 1, RD(H * .7) - 11, 4, 4, '#8a8a8a'); for (let i = 0; i < 30; i++) P(x, RD(W * .3) - 9 - i, RD(H * .7) - 4 + RD(i * i * .03), '#1a1a1a'); for (let i = 0; i < W; i += 2) P(x, i, RD(H * .96), '#3a3a3a'); },
    dynamite(x, W, H) { bands(x, 0, 0, W, H, SKY); poly(x, [[0, H * .25], [W * .55, H * .2], [W * .7, H], [0, H]], '#7a7068'); for (let j = 0; j < H; j += 6) line(x, 0, j + 20, W * .6, j + 14, '#5a5048'); const bx = RD(W * .45), by = RD(H * .45); for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; ell(x, bx + RD(Math.cos(a) * 14), by + RD(Math.sin(a) * 10), 9, 7, k & 1 ? '#e8e0d0' : '#c8c0b0'); } ell(x, bx, by, 10, 8, '#ffffff'); for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; R(x, bx + RD(Math.cos(a) * 30), by + RD(Math.sin(a) * 24), 3, 3, '#4a4038'); } const dx = RD(W * .7), dy = RD(H * .84); R(x, dx, dy, 34, 12, '#8a6036'); for (let k = 0; k < 4; k++) { R(x, dx + 2 + k * 8, dy - 4, 6, 14, '#b82820'); } line(x, dx + 5, dy - 4, dx - 6, dy - 12, '#3a3a3a'); },
    berdan(x, W, H) { R(x, 0, 0, W, H, '#c8b898'); for (let j = 0; j < H; j += 4) R(x, 0, j, W, 1, '#b8a888'); rifle(x, RD(W * .04), RD(H * .4), RD(W * .72), 'berdan'); for (let k = 0; k < 5; k++) { const cx = RD(W * .2) + k * 10; R(x, cx, RD(H * .72), 4, 14, '#b8903a'); R(x, cx, RD(H * .72) - 4, 4, 4, '#6a6a70'); P(x, cx + 1, RD(H * .72) + 2, '#e8c060'); } },
    phone(x, W, H) { room(x, W, H, '#a8a088'); tbl(x, RD(W * .2), RD(H * .66), RD(W * .6), '#4a2a18'); const px = RD(W * .45), py = RD(H * .66); R(x, px - 8, py - 4, 18, 4, '#1a1a1a'); R(x, px - 1, py - 40, 4, 36, '#1a1a1a'); ell(x, px + 1, py - 42, 6, 3, '#2a2a2a'); R(x, px + 6, py - 30, 3, 14, '#2a2a2a'); ell(x, px + 7, py - 31, 3, 3, '#1a1a1a'); line(x, px + 9, py - 16, px + 24, py - 4, '#2a2a2a'); R(x, RD(W * .78), RD(H * .3), 14, 20, '#5a3a1e'); ell(x, RD(W * .78) + 3, RD(H * .3) + 6, 2, 2, K.brass); ell(x, RD(W * .78) + 10, RD(H * .3) + 6, 2, 2, K.brass); },
    light(x, W, H) { R(x, 0, 0, W, H, '#1e1e28'); const cx = W >> 1, cy = RD(H * .4); for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; line(x, cx + Math.cos(a) * 24, cy + Math.sin(a) * 24, cx + Math.cos(a) * 54, cy + Math.sin(a) * 54, '#e8d8a0'); } ell(x, cx, cy, 18, 20, '#f8f4e0'); ell(x, cx, cy, 14, 16, '#ffffff'); for (let j = -6; j <= 6; j += 3) line(x, cx - 6, cy + j, cx + 6, cy - j, '#c89848'); R(x, cx - 8, cy + 18, 16, 14, '#8a8a90'); for (let j = cy + 20; j < cy + 32; j += 3) R(x, cx - 8, j, 16, 1, '#4a4a50'); R(x, cx - 4, cy + 32, 8, 4, '#3a3a3a'); },
    transsib(x, W, H) { bands(x, 0, 0, W, RD(H * .5), SKY); for (let i = 0; i < W; i += 4) spruce(x, i, RD(H * .55), 12 + RD(hash(i, 2) * 10), K.sp2, K.sp0); R(x, 0, RD(H * .55), W, H, '#5a7a9a'); sea(x, 0, RD(H * .7), W, H, 0, ['#6a8aa0', '#5a7a90', '#4a6a80'], 3, 0); const by = RD(H * .62); R(x, 0, by, W, 4, '#3a3a40'); for (let i = 0; i < W; i += 16) { line(x, i, by + 4, i + 8, by + 22, '#4a4a50'); line(x, i + 16, by + 4, i + 8, by + 22, '#4a4a50'); } for (let i = 0; i < W; i += 40) R(x, i + 18, by + 4, 6, H - by, '#6a6460'); loco(x, RD(W * .3), by, 1); for (let k = 0; k < 2; k++) R(x, RD(W * .3) - 40 - k * 30, by - 14, 26, 12, '#5a3a2a'); },
    mosin(x, W, H) { R(x, 0, 0, W, H, '#b8b898'); for (let j = 0; j < H; j += 4) R(x, 0, j, W, 1, '#a8a888'); rifle(x, RD(W * .03), RD(H * .4), RD(W * .64), 'mosin'); R(x, RD(W * .2), RD(H * .75), 30, 6, '#8a8e98'); for (let k = 0; k < 5; k++) { R(x, RD(W * .2) + 2 + k * 6, RD(H * .75) - 10, 4, 10, '#b8903a'); P(x, RD(W * .2) + 3 + k * 6, RD(H * .75) - 11, '#6a6a70'); } },
    radio(x, W, H) { coastE(x, W, H, RD(H * .6), SKY, 209); const mx = RD(W * .3), my = RD(H * .7); line(x, mx - 10, my, mx, RD(H * .08), '#3a3a40'); line(x, mx + 10, my, mx, RD(H * .08), '#3a3a40'); for (let j = 6; j < my - RD(H * .08); j += 6) line(x, mx - 10 + RD(10 * j / (my - H * .08)), my - j, mx + 10 - RD(10 * j / (my - H * .08)), my - j - 6, '#5a5a60'); for (let k = 1; k <= 4; k++) for (let a = -40; a <= 40; a += 4) { const t = a * Math.PI / 180; P(x, mx + RD(Math.cos(t) * k * 14), RD(H * .1) + RD(Math.sin(t) * k * 14), '#2a2a2a'); P(x, mx - RD(Math.cos(t) * k * 14), RD(H * .1) + RD(Math.sin(t) * k * 14), '#2a2a2a'); } steamer(x, RD(W * .55), RD(H * .82), 1.2, 'rac', 2, true); },
    maxim(x, W, H) { R(x, 0, 0, W, H, '#b8b4a0'); R(x, 0, RD(H * .78), W, H, '#7a6a50'); const gx = RD(W * .3), gy = RD(H * .5); R(x, gx, gy, 50, 12, '#3a3a40'); R(x, gx + 4, gy + 2, 40, 2, '#6a6a70'); for (let i = gx + 6; i < gx + 46; i += 4) R(x, i, gy, 1, 12, '#2a2a30'); R(x, gx + 50, gy + 4, 26, 3, '#2a2a30'); R(x, gx - 10, gy + 2, 10, 8, '#3a3a40'); R(x, gx - 16, gy + 4, 6, 2, '#2a2a30'); R(x, gx + 4, gy - 16, 30, 16, '#5a6a5a'); R(x, gx + 20, gy + 12, 3, 16, '#3a3a40'); line(x, gx + 21, gy + 28, gx - 10, gy + 30, '#3a3a40'); for (const wx of [gx + 2, gx + 40]) { ell(x, wx, RD(H * .78), 10, 10, '#4a3a2a'); ell(x, wx, RD(H * .78), 7, 7, '#b8b4a0'); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; line(x, wx, RD(H * .78), wx + Math.cos(a) * 8, RD(H * .78) + Math.sin(a) * 8, '#4a3a2a'); } } },
    cinema(x, W, H) { R(x, 0, 0, W, H, '#2a2420'); R(x, RD(W * .5), RD(H * .1), RD(W * .45), RD(H * .45), '#e8e4d8'); clip(x, RD(W * .5) + 2, RD(H * .1) + 2, RD(W * .45) - 4, RD(H * .45) - 4, () => { coastE(x, W, RD(H * .55), RD(H * .35), SKY, 211); shipSail(x, RD(W * .6), RD(H * .48), .8, 'rac', 'brig', 0); }); const px = RD(W * .12), py = RD(H * .45); R(x, px, py, 22, 14, '#4a4a50'); ell(x, px + 6, py - 6, 7, 7, '#3a3a40'); ell(x, px + 16, py - 6, 7, 7, '#3a3a40'); R(x, px + 22, py + 4, 6, 6, '#5a5a60'); bayer(x, px + 28, RD(H * .1), RD(W * .5) - px - 28, RD(H * .45), '#e8e0c0', (i, j) => { const t = i / (RD(W * .5) - px - 28); const c0 = (py + 7 - RD(H * .1)) * (1 - t) + (RD(H * .22)) * t, sp = 2 + t * RD(H * .22); return Math.abs(j - c0) < sp ? .5 : 0; }); for (let k = 0; k < 8; k++) ell(x, 10 + k * 20, H - 6, 7, 8, '#141210'); },
    auto(x, W, H) { bands(x, 0, 0, W, RD(H * .55), SKY); ridge(x, 0, W, RD(H * .55), RD(H * .25), 213, '#6a7480', K.snow, .5); R(x, 0, RD(H * .55), W, H, '#6a5a44'); for (let i = 0; i < W; i += 4) spruce(x, i, RD(H * .58), 6 + RD(hash(i, 5) * 8), K.sp2, K.sp0); const cx = RD(W * .3), cy = RD(H * .82); R(x, cx, cy - 18, 56, 10, '#2a3a2a'); R(x, cx + 14, cy - 30, 26, 12, '#1a1a1a'); R(x, cx + 16, cy - 28, 10, 8, '#c8d0d8'); R(x, cx + 48, cy - 16, 10, 6, '#3a3a3a'); for (const wx of [cx + 10, cx + 46]) { ell(x, wx, cy - 4, 8, 8, '#1a1a1a'); ell(x, wx, cy - 4, 4, 4, '#8a8a8a'); } ell(x, cx + 58, cy - 14, 2, 2, '#f8f0c0'); big(x, { sk: SK[0], c: '#4a3a2a', hat: 'kepka', hc: '#2a2a2a' }, cx + 24, cy - 16, 2); },
    icebreaker(x, W, H) { bands(x, 0, 0, W, RD(H * .5), ['#9aa8b4', '#aab6c0', '#bcc6ce']); R(x, 0, RD(H * .5), W, H, '#d8e0e8'); for (let k = 0; k < 18; k++) { const ix = hash(k, 1) * W, iy = H * .55 + hash(k, 2) * H * .4; poly(x, [[ix, iy], [ix + 12, iy - 3], [ix + 18, iy + 2], [ix + 6, iy + 5]], k & 1 ? '#f0f4f8' : '#c8d4e0'); } R(x, 0, RD(H * .78), W, 4, '#3a4a5a'); steamer(x, RD(W * .14), RD(H * .76), 2.8, 'rac', 4, true); poly(x, [[RD(W * .14) + 96, RD(H * .66)], [RD(W * .14) + 110, RD(H * .78)], [RD(W * .14) + 92, RD(H * .78)]], '#1e1e22'); },
    motor(x, W, H) { coastE(x, W, H, RD(H * .5), SKY, 215); const bx = RD(W * .2), by = RD(H * .8); poly(x, [[bx, by - 10], [bx + 70, by - 10], [bx + 84, by - 16], [bx + 74, by], [bx + 6, by]], '#e8e4d8'); R(x, bx + 4, by - 4, 70, 2, '#8a2a20'); R(x, bx + 20, by - 20, 26, 10, '#5a4a3a'); R(x, bx + 22, by - 18, 8, 5, '#c8d0d8'); R(x, bx + 34, by - 18, 8, 5, '#c8d0d8'); for (let k = 0; k < 4; k++) ell(x, bx - 6 - k * 8, by - 4 - k * 2, 2 + k, 1 + k, '#c8c8c8'); for (let i = 0; i < 50; i += 3) P(x, bx - i, by + 2, '#f0f0f0'); },
    aviation(x, W, H) { coastE(x, W, H, RD(H * .62), SKYC, 217); cloudBig(x, RD(W * .2), RD(H * .2), 18); const ax = RD(W * .5), ay = RD(H * .35); R(x, ax - 30, ay - 8, 60, 3, '#e8e0c8'); R(x, ax - 28, ay + 4, 56, 3, '#d8d0b8'); for (const d of [-20, 20]) R(x, ax + d, ay - 5, 1, 10, '#3a3a3a'); R(x, ax - 6, ay - 2, 30, 5, '#8a6a40'); poly(x, [[ax - 24, ay - 2], [ax - 6, ay - 1], [ax - 6, ay + 2], [ax - 24, ay + 1]], '#8a6a40'); R(x, ax - 28, ay - 8, 4, 8, '#e8e0c8'); R(x, ax + 24, ay - 6, 2, 12, '#3a3a3a'); ell(x, ax, ay + 10, 2, 2, '#1a1a1a'); ell(x, ax + 12, ay + 10, 2, 2, '#1a1a1a'); },
    goelro(x, W, H) { bands(x, 0, 0, W, RD(H * .6), SKYE); R(x, 0, RD(H * .6), W, H, '#4a5040'); for (let k = 0; k < 4; k++) { const t = k / 3; pylon(x, RD(W * (.12 + t * .7)), RD(H * (.95 - t * .3)), RD(H * (.62 - t * .36))); } for (let i = 0; i < W * .7; i++) { const t = i / (W * .7); P(x, RD(W * .12) + i, RD(H * (.95 - t * .3)) - RD(H * (.6 - t * .35)) + 4 + RD(Math.abs(Math.sin(t * 3 * Math.PI)) * 4), '#1a1a1a'); } for (let k = 0; k < 6; k++) izba(x, RD(W * .5) + k * 12, RD(H * .72), 10, 6, { roof: K.tesD, rh: 3, lit: 1 }); ell(x, RD(W * .88), RD(H * .2), 6, 6, '#f8f0c0'); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; line(x, RD(W * .88) + Math.cos(a) * 9, RD(H * .2) + Math.sin(a) * 9, RD(W * .88) + Math.cos(a) * 14, RD(H * .2) + Math.sin(a) * 14, '#f8f0c0'); } },
    tractor(x, W, H) {
      bands(x, 0, 0, W, RD(H * .5), ['#b8c4cc', '#c8d0d6', '#d8dee2']); ridge(x, 0, W, RD(H * .5), RD(H * .12), 225, '#8a96a2', null);
      R(x, 0, RD(H * .5), W, H, '#8a7a58'); for (let j = RD(H * .55), k = 2; j < H; j += k, k++) R(x, 0, j, W, 1, '#5a4a32');
      const tx = RD(W * .3), gy = RD(H * .86);
      R(x, tx + 6, gy - 30, 44, 12, '#5a6a4a'); R(x, tx + 6, gy - 30, 44, 2, '#7a8a6a'); for (let i = tx + 30; i < tx + 48; i += 3) R(x, i, gy - 27, 1, 7, '#3a4a2a');
      R(x, tx - 4, gy - 40, 4, 16, '#3a3a3a'); R(x, tx - 12, gy - 40, 14, 2, '#3a3a3a'); R(x, tx - 10, gy - 26, 12, 6, '#4a4a40');
      R(x, tx + 40, gy - 42, 3, 12, '#2a2a2a'); R(x, tx + 39, gy - 43, 5, 2, '#2a2a2a');
      ell(x, tx, gy - 14, 15, 15, '#2a2a2a'); ell(x, tx, gy - 14, 11, 11, '#7a7a6a'); ell(x, tx, gy - 14, 3, 3, '#2a2a2a'); for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; R(x, tx + RD(Math.cos(a) * 15) - 1, gy - 14 + RD(Math.sin(a) * 15) - 1, 3, 3, '#1a1a1a'); } for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; line(x, tx, gy - 14, tx + Math.cos(a) * 10, gy - 14 + Math.sin(a) * 10, '#3a3a3a'); }
      ell(x, tx + 44, gy - 8, 8, 8, '#2a2a2a'); ell(x, tx + 44, gy - 8, 5, 5, '#7a7a6a'); P(x, tx + 44, gy - 8, '#1a1a1a');
      big(x, { sk: SK[1], c: '#3a3a3a', hat: 'kepka', hc: '#2a2a2a', pose: 'sit' }, tx - 4, gy - 26, 2);
      smokeUp(x, tx + 41, gy - 44, 26, 4, '#6a6a6a', 5, .6);
      line(x, tx - 15, gy - 10, tx - 36, gy - 6, '#3a3a3a'); poly(x, [[tx - 40, gy - 8], [tx - 30, gy - 8], [tx - 34, gy + 2], [tx - 44, gy]], '#5a5a5a'); for (let i = 0; i < 4; i++) line(x, tx - 46 - i * 10, gy + 1, tx - 52 - i * 10, gy + 4, '#3a2a1a');
    },
    sitka1804(x, W, H) { coastE(x, W, H, RD(H * .55), SKY, 219); poly(x, [[0, H * .55], [W * .45, H * .5], [W * .5, H * .62], [0, H * .62]], '#4a5a3a'); for (let i = 4; i < W * .44; i += 3) { R(x, i, RD(H * .5) - 10, 2, 10, '#5a4028'); P(x, i, RD(H * .5) - 11, '#3a2a1a'); } for (let i = 0; i < W * .45; i += 5) spruce(x, i, RD(H * .44), 10 + RD(hash(i, 3) * 8), K.sp2, K.sp0); shipSail(x, RD(W * .55), RD(H * .78), 1.6, 'rac', 'frigate', 2); for (let k = 0; k < 4; k++) { const sx = RD(W * .56) + k * 12; ell(x, sx, RD(H * .74), 5 + k, 3 + k, '#e8e8e8'); } canoe(x, RD(W * .1), RD(H * .86), 40); canoe(x, RD(W * .24), RD(H * .94), 34); },
    famine(x, W, H) { EPI.famine(x, W, H); },
    rezanov(x, W, H) { bands(x, 0, 0, W, RD(H * .5), SKYW); poly(x, [[0, H * .5], [W * .3, H * .3], [W * .7, H * .36], [W, H * .3], [W, H * .6], [0, H * .6]], '#c8a058'); const mx = RD(W * .62), my = RD(H * .48); R(x, mx - 20, my - 14, 40, 14, '#f0e8d8'); R(x, mx - 26, my - 24, 10, 24, '#f0e8d8'); ell(x, mx - 21, my - 25, 5, 4, '#f0e8d8'); R(x, mx - 23, my - 20, 4, 4, '#3a2a1a'); R(x, mx - 22, my - 30, 1, 5, '#3a2a1a'); R(x, mx - 24, my - 29, 5, 1, '#3a2a1a'); R(x, mx - 20, my - 16, 40, 2, '#b86a48'); sea(x, 0, RD(H * .6), W, H, 0, ['#5a8ab8', '#4a7aa8', '#3a6a98'], 5, 0); shipSail(x, RD(W * .1), RD(H * .88), 1.5, 'rac', 'brig', 2); },
    ross(x, W, H) { const [t, tx] = cv(320, 120); ABG.ross.base(tx, 320, 120); ABG.ross.anim(tx, 320, 120, 0); const s = Math.max(W / 320, H / 120); x.drawImage(t, RD((W - 320 * s) / 2), RD((H - 120 * s) / 2), RD(320 * s), RD(120 * s)); },
    smallpox(x, W, H) { bands(x, 0, 0, W, RD(H * .55), ['#c8ccd0', '#d0d4d6', '#d8dadc']); ridge(x, 0, W, RD(H * .55), RD(H * .2), 223, '#9aa0a8', null); R(x, 0, RD(H * .55), W, H, '#8a8a7a'); for (let k = 0; k < 4; k++) { const hx = 8 + k * 38, by = RD(H * .72) + (k & 1) * 6; izba(x, hx, by, 30, 14, { roof: '#6a6660', rh: 7, log: '#9a8a70' }); R(x, hx + 12, by - 9, 6, 9, '#2a2420'); } for (let k = 0; k < 4; k++) { const cx = RD(W * .3) + k * 18, by = H - 8 + (k & 1) * 3; R(x, cx, by - 16, 2, 16, '#4a3a2a'); R(x, cx - 5, by - 12, 12, 2, '#4a3a2a'); line(x, cx - 3, by - 5, cx + 4, by - 7, '#4a3a2a'); } raven(x, RD(W * .8), RD(H * .3), 0); R(x, RD(W * .1) + 22, RD(H * .72) - 26, 3, 3, '#1a1a1a'); },
    flag1867(x, W, H) { EPI.sold(x, W, H); },
    goldrush(x, W, H) { bands(x, 0, 0, W, H, ['#9aa8b4', '#b0bcc4', '#c8d0d8']); poly(x, [[0, H], [W * .15, H * .7], [W * .55, H * .12], [W * .7, H * .2], [W, H * .6], [W, H]], '#e8eef4'); poly(x, [[W * .55, H * .12], [W * .7, H * .2], [W, H * .6], [W, H], [W * .7, H]], '#b8c4d0'); for (let k = 0; k < 14; k++) { const t = k / 13, X = RD(W * (.15 + t * .4)), Y = RD(H * (.82 - t * .66)); R(x, X, Y - 3, 2, 3, '#1a1a1a'); P(x, X, Y - 4, '#1a1a1a'); R(x, X - 1, Y - 3, 2, 2, '#3a3a3a'); } for (let k = 0; k < 4; k++) big(x, { sk: SK[k % 2], c: ['#5a3a2a', '#3a3a5a', '#4a4a3a', '#6a2a20'][k], hat: 'slouch', hc: '#3a3026', it: 'load', ic: '#a89070', beard: '#5a3a1a', pose: 'walk', f: k }, RD(W * .1) + k * 24, H - 4 - k * 3, 2); },
    strike(x, W, H) { bands(x, 0, 0, W, H, ['#8a8e94', '#9aa0a6', '#aab0b4']); R(x, RD(W * .5), RD(H * .2), RD(W * .46), RD(H * .5), '#7a6a5a'); for (let i = RD(W * .52); i < W * .94; i += 8) R(x, i, RD(H * .3), 4, 8, '#2a2a30'); R(x, RD(W * .8), 4, 8, RD(H * .2), '#4a4040'); R(x, 0, RD(H * .7), W, H, '#5a5448'); R(x, RD(W * .1), RD(H * .3), RD(W * .4), 10, '#e8e0d0'); for (let i = RD(W * .12); i < W * .48; i += 5) R(x, i, RD(H * .3) + 3, 3, 4, '#2a2a2a'); R(x, RD(W * .1), RD(H * .3), 1, 30, '#3a2a1a'); R(x, RD(W * .5), RD(H * .3), 1, 30, '#3a2a1a'); for (let k = 0; k < 7; k++) big(x, { sk: SK[k % 4], c: ['#3a3a3a', '#4a3a2a', '#2a3a4a', '#5a4a3a'][k % 4], hat: ['kepka', 'cap', 'kerch', 'kepka'][k % 4], hc: '#2a2a2a', pose: k === 3 ? 'arm' : 'stand' }, RD(W * .06) + k * 14, H - 4 - (k & 1) * 4, 2); },
    revolution(x, W, H) { bands(x, 0, 0, W, H, ['#6a6a72', '#7a7a80', '#8a8a8e']); R(x, RD(W * .2), RD(H * .16), RD(W * .6), RD(H * .5), '#a8a090'); for (let k = 0; k < 6; k++) R(x, RD(W * .24) + k * 16, RD(H * .24), 6, 12, '#2a2a30'); tri(x, W >> 1, RD(H * .06), RD(H * .1), 0, RD(W * .32), '#8a8478'); for (const fx of [.15, .45, .8]) flagPole(x, RD(W * fx), RD(H * .3), RD(H * .5), 'red', 22, 12, fx * 10, 2); R(x, 0, RD(H * .72), W, H, '#4a4440'); for (let k = 0; k < 11; k++) big(x, { sk: SK[k % 4], c: ['#3a3a3a', '#4a3a2a', '#2a3a4a', '#5a4a3a', '#3a4a3a'][k % 5], hat: ['kepka', 'bud', 'kerch', 'cap', 'fur'][k % 5], hc: k % 5 === 1 ? '#5a6a5a' : '#2a2a2a', pose: k % 3 === 0 ? 'arm' : 'stand', it: k % 4 === 1 ? 'gun' : null }, 6 + k * 15, H - 2 - (k & 1) * 5, 2); },
    shipwreck(x, W, H) { bands(x, 0, 0, W, H, ['#3a3e48', '#4a4e58', '#5a5e68']); line(x, RD(W * .7), 0, RD(W * .66), RD(H * .2), '#f8f8ff'); line(x, RD(W * .66), RD(H * .2), RD(W * .72), RD(H * .34), '#f8f8ff'); sea(x, 0, RD(H * .5), W, H, 3, ['#4a5a68', '#3a4a58', '#2a3a48'], 9, 0); for (let k = 0; k < 10; k++) { const wx = hash(k, 3) * W, wy = H * .5 + hash(k, 4) * H * .45; ell(x, wx, wy, 8, 3, '#e8f0f4'); } poly(x, [[W * .1, H], [W * .25, H * .62], [W * .38, H * .7], [W * .45, H]], '#2a2a2a'); x.save(); x.translate(RD(W * .34), RD(H * .66)); x.rotate(-.35); shipSail(x, -40, 0, 1.5, 'rac', 'brig', 1); x.restore(); },
    potlatch(x, W, H) { bands(x, 0, 0, W, RD(H * .35), SKY); for (let i = 0; i < W; i += 4) spruce(x, i, RD(H * .4), 14 + RD(hash(i, 6) * 10), K.sp2, K.sp0); const hx = RD(W * .18), hw = RD(W * .64), hy = RD(H * .26); R(x, hx, hy + 12, hw, RD(H * .4), '#7a5236'); for (let i = hx; i < hx + hw; i += 6) R(x, i, hy + 12, 1, RD(H * .4), '#5a3a24'); poly(x, [[hx - 4, hy + 13], [hx + hw / 2, hy], [hx + hw + 4, hy + 13]], '#5a4a3a'); tlScreen(x, hx + RD(hw * .3), hy + 16, RD(hw * .4), RD(H * .3)); R(x, 0, RD(H * .66), W, H, '#6a5a44'); for (let k = 0; k < 4; k++) { const bx = RD(W * .06) + k * 6; R(x, bx, RD(H * .66) - 4 - k * 3, 18, 3, k & 1 ? '#1c2440' : '#8a1c18'); } for (let k = 0; k < 5; k++) big(x, { sk: SK[2 + (k & 1)], c: k & 1 ? '#1c2440' : '#8a1c18', trim: k & 1 ? '#a82820' : '#16120e', robe: 1, hat: k === 2 ? 'spruce' : null, hc: '#b89a60', hair: HR.blk, long: 1, pose: k & 1 ? 'up' : 'stand' }, RD(W * .3) + k * 18, H - 4, 2); },
    fire(x, W, H) { bands(x, 0, 0, W, H, ['#3a2a2a', '#5a3a2a', '#8a5a3a']); for (let k = 0; k < 4; k++) { const hx = RD(W * .08) + k * 36; izba(x, hx, RD(H * .72), 28, 14, { roof: '#5a4a40', rh: 8 }); fire(x, hx + 14, RD(H * .72) - 18, 12, 16 + (k & 1) * 6, k * 5); smokeUp(x, hx + 14, RD(H * .72) - 34, 30, k * 7, '#5a5050', 6, .3); } R(x, 0, RD(H * .72), W, H, '#4a4038'); for (let k = 0; k < 8; k++) big(x, { sk: SK[k % 4], c: '#3a3a3a', hat: 'cap', hc: '#2a2a2a', pose: k & 1 ? 'up' : 'arm', it: 'bag', ic: '#6a6a70' }, 8 + k * 19, H - 3, 2); },
    charter(x, W, H) { R(x, 0, 0, W, H, '#8a6a4a'); for (let j = 0; j < H; j += 5) R(x, 0, j, W, 1, '#7a5a3a'); const sx = RD(W * .14), sw = RD(W * .72), sy = RD(H * .2), sh2 = RD(H * .7); R(x, sx, sy, sw, sh2, '#f0e8d0'); ell(x, sx, sy + sh2 / 2, 4, sh2 / 2, '#d8ccb0'); ell(x, sx + sw, sy + sh2 / 2, 4, sh2 / 2, '#d8ccb0'); for (let j = sy + 24; j < sy + sh2 - 16; j += 5) R(x, sx + 12, j, sw - 24 - (j % 3) * 6, 2, '#5a4a3a'); eagleAt(x, W >> 1, sy + 12, .8); const wx = RD(W * .66), wy = sy + sh2 - 10; line(x, wx - 4, wy, wx - 10, wy + 16, '#c8a020'); line(x, wx + 4, wy, wx + 10, wy + 16, '#c8a020'); ell(x, wx, wy, 8, 8, '#a82020'); ell(x, wx, wy, 5, 5, '#c83030'); },
    audit(x, W, H) { room(x, W, H, '#9a9078'); tbl(x, RD(W * .1), RD(H * .66), RD(W * .64)); for (let k = 0; k < 5; k++) R(x, RD(W * .14) + (k & 1) * 2, RD(H * .66) - 4 - k * 4, 28, 4, k & 1 ? '#3a2a1a' : '#5a3a2a'); R(x, RD(W * .4), RD(H * .66) - 3, 26, 3, '#f0e8d0'); R(x, RD(W * .62), RD(H * .66) - 18, 1, 18, K.brassD); line(x, RD(W * .62) - 10, RD(H * .66) - 16, RD(W * .62) + 10, RD(H * .66) - 12, K.brass); big(x, { sk: SK[0], c: '#1a2440', l: '#2a2a3a', hair: HR.gry, beard: '#9a9a96', pose: 'arm', it: 'paper' }, RD(W * .82), RD(H * .92), 3); }
  };
  const ENG_KEYS = Object.keys(ENG);
  function engrave(key = 'krug', W = 160, H = 120) {
    W = RD(W) || 160; H = RD(H) || 120;
    return memo(`a2en|${key}|${W}|${H}`, () => {
      const [c, x] = cv(W, H);
      R(x, 0, 0, W, H, '#e8e0d0');
      try { (ENG[key] || ENG.krug)(x, W, H); } catch (e) { R(x, 0, 0, W, H, '#c8b898'); }
      engraveFx(x, W, H);
      return c;
    });
  }
  return {
    /* портреты */
    bigPortrait, portrait, govPor, withRank, mini, relIcon,
    /* сцены */
    audBg, manor, manorThumb, cabinet, desk, epi, help, engrave,
    /* оформление эпох */
    tex, frame9, letter, waxSeal, margin,
    /* карта */
    compass, cartouche, baidarka, smoke, flagAnim,
    /* списки ключей для стендов и меню */
    POR_KEYS: Object.keys(POR), MINI_KEYS: Object.keys(MINI), AUD_KINDS, MANOR_STYLES: Object.keys(MST), MANOR_PARTS: MPARTS.slice(),
    MARGINS: Object.keys(MRG), EPILOGUES: Object.keys(EPI), HELP_KEYS: Object.keys(HELP), LETTERS: Object.keys(LET), ENGRAVINGS: ENG_KEYS
  };
})();
