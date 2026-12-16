'use strict';
/* Иллюстрации Книги указов «Русской Америки»: акварельные виньетки по темам, гербы путей, восковые печати,
   значки тем, флаги, мини-лица фракций, кожа переплёта. Всё рисуется кодом поверх примитивов ART. */
const BOOK = (() => {
  const { cv, R, P, ell, line, dith, sh, rng, hash, outline, memo } = ART;
  const PAPER = '#e6dcc2', INK = '#3a2a1a';
  function bands(x, X, Y, w, h, cols) { const n = cols.length, bh = h / n; for (let i = 0; i < n; i++) { R(x, X, Y + Math.round(i * bh), w, Math.ceil(bh) + 1, cols[i]); if (i) dith(x, X, Y + Math.round(i * bh) - 1, w, 2, cols[i]); } }
  const pcol = k => (typeof DATA !== 'undefined' && DATA.PATHS && DATA.PATHS[k] && DATA.PATHS[k].col) || { K: '#d84a3a', D: '#e0b030', V: '#40b8b0', Z: '#6aa0f0', S: '#60c060', R: '#c02040' }[k] || '#c8a040';
  function bm(x, X, Y, rows, map, s = 1) {           // растровый рисунок из строк: символ → цвет
    rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const c = map[row[i]]; if (c) R(x, X + i * s, Y + j * s, s, s, c); } });
  }

  /* ---------- человечки 13x17 ---------- */
  function man(o) {
    return memo('bm' + JSON.stringify(o), () => {
      const [c, x] = cv(13, 17); const X = 6, Y = 16, k = o.kid ? 1 : 0;
      const sk = o.sk || '#e0b088', co = o.c || '#6a5040', lg = o.l || sh(co, .55);
      if (o.sit) { R(x, X - 2, Y - 3, 6, 3, sh(co, .85)); P(x, X - 3, Y - 1, '#5a3a1a'); P(x, X + 3, Y - 1, '#5a3a1a'); }
      else if (o.robe) { R(x, X - 2, Y - 6 + k, 5, 6 - k, co); R(x, X + 1, Y - 6 + k, 2, 6 - k, sh(co, .8)); P(x, X - 1, Y, INK); P(x, X + 1, Y, INK); }
      else { R(x, X - 1, Y - 2, 1, 2, lg); R(x, X + 1, Y - 2, 1, 2, lg); P(x, X - 1, Y, INK); P(x, X + 1, Y, INK); }
      const by = o.sit ? Y - 7 : Y - 6 + k, bh = o.sit ? 4 : 4 - k;
      R(x, X - 1, by, 3, bh, co); P(x, X + 1, by, sh(co, .8)); if (o.trim) R(x, X - 1, by + bh - 1, 3, 1, o.trim);
      if (o.pose === 'up') { P(x, X - 2, by - 1, sk); P(x, X + 2, by - 1, sk); P(x, X - 2, by, co); P(x, X + 2, by, co); }
      else if (o.pose === 'fwd') { R(x, X + 2, by + 1, 2, 1, co); P(x, X + 4, by + 1, sk); P(x, X - 2, by + 1, co); P(x, X - 2, by + 2, sk); }
      else { R(x, X - 2, by, 1, 2, co); R(x, X + 2, by, 1, 2, co); P(x, X - 2, by + 2, sk); P(x, X + 2, by + 2, sk); }
      const hy = by - 3 + k;
      R(x, X - 1, hy, 3, 3 - k, sk); P(x, X + 1, hy + 1, sh(sk, .75));
      if (o.beard) { R(x, X - 1, hy + 2, 3, 1, o.beard); P(x, X, hy + 3, o.beard); }
      const hc = o.hc || '#2a2420';
      switch (o.hat) {
        case 'top': R(x, X - 2, hy - 1, 5, 1, '#1a1a1a'); R(x, X - 1, hy - 4, 3, 3, '#1a1a1a'); break;
        case 'fur': R(x, X - 2, hy - 2, 5, 2, hc); P(x, X - 1, hy - 3, sh(hc, 1.3)); P(x, X, hy - 3, hc); break;
        case 'cap': R(x, X - 1, hy - 1, 3, 1, hc); R(x, X - 1, hy - 2, 3, 1, sh(hc, 1.2)); P(x, X + 2, hy - 1, '#1a1a1a'); break;
        case 'kepka': R(x, X - 1, hy - 1, 3, 1, hc); P(x, X + 2, hy - 1, hc); P(x, X, hy - 2, hc); break;
        case 'bicorne': R(x, X - 3, hy - 1, 7, 1, '#1a1a1a'); R(x, X - 1, hy - 2, 3, 1, '#1a1a1a'); P(x, X, hy - 2, '#c89a40'); break;
        case 'shako': R(x, X - 1, hy - 3, 3, 3, hc); P(x, X, hy - 4, '#e8e0d0'); break;
        case 'kamil': R(x, X - 1, hy - 3, 3, 3, '#141418'); R(x, X - 2, hy, 1, 3, '#7a6a5a'); break;
        case 'bent': R(x, X - 1, hy - 1, 2, 1, '#d8c8a0'); R(x, X, hy - 1, 4, 1, '#d8c8a0'); P(x, X - 1, hy - 2, '#a8443a'); break;
        case 'scarf': R(x, X - 2, hy - 1, 5, 2, hc); P(x, X - 2, hy + 1, hc); P(x, X, hy - 2, hc); break;
        case 'wide': R(x, X - 3, hy - 1, 7, 1, hc); R(x, X - 1, hy - 2, 3, 1, hc); break;
        case 'hair': R(x, X - 1, hy - 1, 3, 1, '#1a1410'); P(x, X - 2, hy, '#1a1410'); P(x, X - 2, hy + 1, '#1a1410'); break;
      }
      if (o.gun) line(x, X + 3, by + 3, X + 3, by - 6, '#3a2a1a');
      if (o.paddle) line(x, X - 4, by - 2, X + 4, by + 4, '#6a4a2a');
      if (o.staff) line(x, X - 3, by - 3, X - 3, Y, '#6a4a2a');
      if (o.cross) { R(x, X, by + 1, 1, 2, '#c89a40'); P(x, X - 1, by + 1, '#c89a40'); P(x, X + 1, by + 1, '#c89a40'); }
      if (o.book) { R(x, X + 2, by + 1, 3, 2, '#f0e8d0'); P(x, X + 3, by + 1, '#a01818'); }
      if (o.paper) R(x, X + 3, by, 2, 3, '#f8f8f0');
      if (o.pan) { R(x, X + 2, by + 3, 4, 1, '#8a9096'); P(x, X + 3, by + 2, '#d8a830'); }
      if (o.sack) { ell(x, X - 2, by - 1, 2, 2, '#d8c8a0'); P(x, X - 3, by - 2, '#b8a880'); }
      if (o.flag) { R(x, X + 3, by - 8, 1, 12, '#3a2a1a'); R(x, X + 4, by - 8, 5, 3, o.flag); if (o.flag2) { R(x, X + 4, by - 7, 5, 1, o.flag2); R(x, X + 4, by - 6, 5, 1, o.flag3); } }
      return outline(c, 'rgba(40,24,10,.85)');
    });
  }
  const put = (x, o, X, Y) => x.drawImage(man(o), Math.round(X - 6), Math.round(Y - 16));
  const RU = { sk: '#e8b890' }, NA = { sk: '#b07a50' };

  /* ---------- предметы пейзажа ---------- */
  function fir(x, X, Y, h, c = '#4a6450', d = '#34483a') { for (let j = 0; j < h; j++) { const hw = Math.round(j * .36) - (j > 2 && j % 3 === 0 ? 1 : 0); R(x, X - hw, Y - h + j, hw + 1, 1, c); R(x, X + 1, Y - h + j, hw, 1, d); } P(x, X, Y, '#4a3020'); }
  function ridge(x, X0, X1, base, hf, body, lit, snow, sl) {
    for (let X = X0; X < X1; X++) {
      const h = hf(X); if (h <= 0) continue; const top = Math.round(base - h), up = hf(X + 1) >= h;
      R(x, X, top, 1, Math.ceil(base - top) + 1, up ? lit : body);
      if (snow && h > sl) R(x, X, top, 1, Math.max(1, Math.round((h - sl) * .6)), up ? snow : sh(snow, .86));
    }
  }
  function sky(x, W, hy, cols = ['#b4c0c6', '#c2cac8', '#d0d4cc', '#dcdac8', '#e4dec8']) { bands(x, 0, 0, W, hy, cols); }
  function sea(x, W, H, hy, seed = 1) {
    bands(x, 0, hy, W, H - hy, ['#8aa2aa', '#7a96a0', '#6c8a96', '#5e7e8c']);
    for (let i = 0; i < W * (H - hy) / 60; i++) { const a = hash(i, seed, 1) * W | 0, b = hy + 2 + (hash(i, seed, 2) * (H - hy - 3) | 0); R(x, a, b, 3 + (hash(i, 3) * 5 | 0), 1, hash(i, 4) < .5 ? '#a8bcc2' : '#56727e'); }
  }
  function ground(x, W, H, hy, cols, seed) { bands(x, 0, hy, W, H - hy, cols); const r = rng(seed); for (let i = 0; i < W * (H - hy) / 14; i++) P(x, r() * W, hy + r() * (H - hy), r() < .5 ? sh(cols[0], 1.08) : sh(cols[cols.length - 1], .9)); }
  function kayak(x, X, Y, ph = 0) {
    R(x, X - 9, Y, 19, 1, '#c8b890'); R(x, X - 7, Y + 1, 15, 1, '#8a7a58'); P(x, X - 10, Y - 1, '#c8b890'); P(x, X + 10, Y - 1, '#c8b890');
    for (const o of [-3, 3]) { R(x, X + o - 1, Y - 3, 2, 3, '#a89c80'); R(x, X + o - 1, Y - 5, 2, 2, '#b07a50'); R(x, X + o - 1, Y - 6, 4, 1, '#d8c8a0'); line(x, X + o - 4, Y - (ph ? 5 : 1), X + o + 3, Y - (ph ? 1 : 5), '#5a4028'); ph ^= 1; }
    R(x, X - 8, Y + 2, 17, 1, '#6a8892');
  }
  function otter(x, X, Y) {
    R(x, X - 8, Y + 2, 16, 1, '#a8bcc2'); ell(x, X, Y, 5, 1, '#5a4030'); R(x, X - 3, Y - 1, 6, 1, '#7a5a44'); ell(x, X - 6, Y - 1, 2, 2, '#8a7060'); P(x, X - 7, Y - 2, '#d8ccb8'); P(x, X - 6, Y - 2, '#d8ccb8'); P(x, X - 7, Y - 1, INK);
    P(x, X - 2, Y - 3, '#5a4030'); P(x, X - 1, Y - 3, '#5a4030'); P(x, X + 5, Y - 2, '#4a3020'); P(x, X + 6, Y - 2, '#4a3020'); P(x, X - 2, Y - 2, '#c8a070');
  }
  function izba(x, X, Y, w = 12, h = 7, win = 1) {
    R(x, X + 1, Y + 1, w, h, 'rgba(60,40,20,.25)');
    R(x, X, Y, w, h, '#8a6a48'); for (let j = 1; j < h; j += 2) R(x, X, Y + j, w, 1, '#74563a'); R(x, X + w - 2, Y, 2, h, '#5e4430');
    for (let j = 0; j < 5; j++) R(x, X - 1 + j, Y - 1 - j, w + 2 - j * 2, 1, j < 2 ? '#6a6058' : '#847a6e');
    if (win) { R(x, X + 2, Y + 2, 2, 2, '#e8d890'); R(x, X + w - 5, Y + 2, 2, 2, '#e8d890'); }
    R(x, X + (w >> 1), Y + 3, 2, h - 3, '#4a3424');
  }
  function chapel(x, X, Y) {
    R(x, X, Y, 12, 9, '#8a6a48'); for (let j = 1; j < 9; j += 2) R(x, X, Y + j, 12, 1, '#74563a'); R(x, X + 10, Y, 2, 9, '#5e4430');
    for (let j = 0; j < 5; j++) R(x, X + 5 - j, Y - 5 + j, j * 2 + 2, 1, j & 1 ? '#6a6058' : '#7a7068');
    R(x, X + 5, Y - 8, 2, 3, '#8a6a48'); ell(x, X + 6, Y - 10, 2, 2, '#5a7a6a'); P(x, X + 5, Y - 11, '#8aa898');
    R(x, X + 6, Y - 16, 1, 4, '#c89a40'); R(x, X + 5, Y - 15, 3, 1, '#c89a40'); R(x, X + 5, Y + 4, 2, 5, '#4a3424');
  }
  function barabora(x, X, Y) { ell(x, X + 1, Y + 1, 9, 4, '#5a5a3a'); ell(x, X, Y, 9, 4, '#8a9058'); ell(x, X - 2, Y - 1, 5, 2, '#a4a868'); R(x, X - 2, Y + 1, 4, 3, '#4a3424'); P(x, X + 3, Y - 4, '#4a3424'); for (let k = 0; k < 4; k++) P(x, X + 3 + (k & 1), Y - 5 - k, k < 2 ? '#d8d8d0' : '#c0c0bc'); }
  function brig(x, X, Y, s = 1, flag = '#f0f0f0') {
    R(x, X - 14 * s, Y, 30 * s, 3 * s, '#4a3424'); R(x, X - 12 * s, Y + 3 * s, 25 * s, 2 * s, '#2e2018'); R(x, X - 14 * s, Y, 30 * s, 1, '#a88a58'); line(x, X + 15 * s, Y, X + 24 * s, Y - 5 * s, '#4a3424');
    for (const m of [-6, 6]) {
      const mx = X + m * s; R(x, mx, Y - 26 * s, 1, 26 * s, '#3a2a1a');
      for (const [y, w, h] of [[-23, 7, 5], [-16, 9, 6], [-9, 11, 7]]) { R(x, mx - w * s, Y + y * s, w * 2 * s + 1, h * s, '#ece4d0'); R(x, mx + (w - 2) * s, Y + y * s, 2 * s, h * s, '#cec4ac'); R(x, mx - w * s, Y + (y + h) * s - 1, w * 2 * s + 1, 1, '#b8ae96'); }
    }
    line(x, X + 6 * s, Y - 20 * s, X + 22 * s, Y - 4 * s, '#3a2a1a'); for (let j = 0; j < 8 * s; j++) R(x, X + 10 * s + j, Y - 14 * s + j, 1, Math.max(1, 8 * s - j), '#e4dcc8');
    R(x, X - 6 * s, Y - 29 * s, 5 * s, 3 * s, flag);
  }
  function steamer(x, X, Y, f = 0) {
    R(x, X - 22, Y, 44, 4, '#3a3430'); R(x, X - 20, Y + 4, 40, 2, '#2a2420'); R(x, X - 22, Y, 44, 1, '#8a8070'); R(x, X - 16, Y - 5, 28, 5, '#d8ccb0'); for (let i = X - 14; i < X + 10; i += 4) R(x, i, Y - 3, 2, 2, '#4a5a6a');
    ell(x, X, Y, 7, 6, '#5a4a3a'); ell(x, X, Y, 5, 4, '#8a7a5a'); for (let a = 0; a < 6; a++) line(x, X, Y, X + Math.round(Math.cos(a) * 6), Y + Math.round(Math.sin(a) * 5), '#4a3a2a'); R(x, X - 8, Y - 6, 16, 2, '#6a5a48');
    R(x, X + 4, Y - 18, 4, 13, '#2a2624'); R(x, X + 4, Y - 16, 4, 2, '#a8443a'); R(x, X - 14, Y - 26, 1, 21, '#3a2a1a'); for (let j = 0; j < 10; j++) R(x, X - 13, Y - 22 + j, Math.max(1, 9 - j), 1, '#e4dcc8');
    for (let k = 0; k < 6; k++) ell(x, X + 6 - k * 4 - ((f + k) & 1), Y - 21 - k * 2, 2 + (k >> 1), 1 + (k >> 2), ['#8a8682', '#a09c96', '#b4b0aa', '#c4c0ba', '#d0ccc4', '#d8d4cc'][k]);
  }
  function sack(x, X, Y, c = '#d8c8a0') { ell(x, X + 3, Y - 3, 3, 3, c); R(x, X + 2, Y - 7, 2, 2, sh(c, .8)); P(x, X + 4, Y - 2, sh(c, .8)); P(x, X + 1, Y - 4, sh(c, 1.08)); }
  function bale(x, X, Y) { R(x, X, Y - 5, 9, 5, '#5a4030'); for (let i = X; i < X + 9; i += 2) P(x, i, Y - 5, '#8a7060'); R(x, X + 3, Y - 5, 1, 5, '#c8b490'); R(x, X, Y - 3, 9, 1, '#c8b490'); R(x, X + 8, Y - 5, 1, 5, '#3a2a1e'); }
  function barrel(x, X, Y) { R(x, X, Y - 7, 6, 7, '#8a5a2a'); R(x, X + 4, Y - 7, 2, 7, '#6a4220'); R(x, X, Y - 6, 6, 1, '#3a2a1a'); R(x, X, Y - 2, 6, 1, '#3a2a1a'); P(x, X + 1, Y - 5, '#a8763c'); }
  function cannon(x, X, Y, dir = 1) { R(x, X - 3, Y - 2, 7, 2, '#6a4a2a'); ell(x, X - 2, Y, 2, 2, '#4a3020'); P(x, X - 2, Y, '#c89a40'); R(x, X - 1, Y - 4, 9 * dir, 2, '#2a2a2e'); if (dir < 0) R(x, X - 9, Y - 4, 9, 2, '#2a2a2e'); R(x, X - 1, Y - 4, 7, 1, '#6a6a72'); }
  function pole(x, X, Y, h) { R(x, X, Y - h, 1, h, '#5a4028'); R(x, X - 3, Y - h + 1, 7, 1, '#5a4028'); P(x, X - 3, Y - h, '#e8e8e0'); P(x, X + 3, Y - h, '#e8e8e0'); }
  function eagle(x, X, Y, c = '#1a1a1a', s = 1) { bm(x, X, Y, EAGLE, { '#': c, g: '#c89a40', o: sh(c, 1.8) }, s); }
  function vfade(x, W, H) {                                         // акварельный край: размыв в бумагу
    const cx = W / 2, cy = H / 2;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const e = ((i - cx) / (W * .53)) ** 2 + ((j - cy) / (H * .6)) ** 2;
      if (e > 1 || (e > .86 && ((i + j) & 1)) || (e > .74 && !((i & 1) | (j & 1)))) P(x, i, j, PAPER);
    }
    for (let k = 0; k < W * H / 30; k++) P(x, hash(k, W, 1) * W, hash(k, H, 2) * H, hash(k, 3) < .5 ? 'rgba(255,250,236,.18)' : 'rgba(90,60,30,.12)');
  }

  const VIG = {
    'Промысел и труд'(x, W, H) {
      const hy = Math.round(H * .42); sky(x, W, hy);
      ridge(x, 0, W, hy, X => H * .16 + Math.sin(X / 13) * H * .05 + Math.max(0, Math.sin(X / 37 + 1)) * H * .14, '#8a98a4', '#a0acb6', '#f0f2ee', H * .2);
      sea(x, W, H, hy, 2);
      ell(x, Math.round(W * .86), hy + 6, Math.round(W * .1), 4, '#5a5a4e'); for (let i = 0; i < 4; i++) fir(x, Math.round(W * (.8 + i * .04)), hy + 4 - (i & 1), 7 + (i & 1) * 2);
      kayak(x, Math.round(W * .38), Math.round(hy + (H - hy) * .35), 0); kayak(x, Math.round(W * .62), Math.round(hy + (H - hy) * .5), 1);
      otter(x, Math.round(W * .2), Math.round(H * .86));
    },
    'Народы и вера'(x, W, H) {
      const hy = Math.round(H * .58); sky(x, W, hy);
      ridge(x, 0, W, hy, X => H * .2 + Math.sin(X / 9) * H * .04, '#56705e', '#64806a');
      for (let X = 3; X < W; X += 6) fir(x, X, hy + 1, 8 + (hash(X, 2) * 6 | 0));
      ground(x, W, H, hy, ['#a8a070', '#9a9264', '#8c845a'], 4);
      chapel(x, Math.round(W * .2), hy - 6); barabora(x, Math.round(W * .74), hy + 2);
      put(x, { ...RU, c: '#1e1e22', robe: 1, hat: 'kamil', beard: '#8a7a6a', cross: 1, pose: 'fwd' }, W * .44, H - 3);
      put(x, { ...NA, c: '#b8a878', trim: '#a8443a', hat: 'bent', staff: 1 }, W * .56, H - 3);
    },
    'Власть и суд'(x, W, H) {
      bands(x, 0, 0, W, H, ['#8a6a48', '#7e6040', '#74583a', '#6a5034']);
      for (let i = 4; i < W; i += 14) R(x, i, 0, 1, Math.round(H * .55), '#5e4630');
      const fx = Math.round(W * .7), fw = Math.round(W * .16); R(x, fx, 4, fw, Math.round(H * .34), '#c89a40'); R(x, fx + 2, 6, fw - 4, Math.round(H * .34) - 4, '#4a3a30'); eagle(x, fx + (fw >> 1) - 7, 7, '#1a1612');
      const ty = Math.round(H * .55);
      R(x, 0, ty, W, H - ty, '#3e6a44'); dith(x, 0, ty, W, 2, '#5a8a5e'); R(x, 0, ty, W, 1, '#6a9a6e'); dith(x, 0, H - 6, W, 6, '#2e5234'); R(x, 0, ty - 1, W, 1, '#4a3020');
      const px = Math.round(W * .3), py = ty + 3, pw = Math.round(W * .3), ph = H - py - 4;
      R(x, px + 2, py + 2, pw, ph, 'rgba(0,0,0,.3)'); R(x, px, py, pw, ph, '#f0e8d4'); for (let j = py + 10; j < py + ph - 2; j += 3) R(x, px + 3, j, pw - 6 - (j % 7), 1, '#a89878');
      eagle(x, px + (pw >> 1) - 7, py + 1, '#1a1612'); P(x, px + pw - 6, py + ph - 4, '#a01818'); ell(x, px + pw - 5, py + ph - 4, 2, 2, '#a01818');
      R(x, Math.round(W * .14), ty + 4, 6, 5, '#1a1a22'); R(x, Math.round(W * .14) + 1, ty + 3, 4, 1, '#3a3a44'); line(x, Math.round(W * .14) + 3, ty + 3, Math.round(W * .14) + 10, ty - 8, '#f0ece0'); line(x, Math.round(W * .14) + 4, ty + 2, Math.round(W * .14) + 11, ty - 7, '#d0c8b8');
      R(x, Math.round(W * .82), ty - 2, 3, 8, '#e8e0c8'); P(x, Math.round(W * .82) + 1, ty - 4, '#f8d860'); P(x, Math.round(W * .82) + 1, ty - 3, '#e8a030'); R(x, Math.round(W * .8), ty + 6, 7, 2, '#c89a40');
    },
    'Город и снабжение'(x, W, H) {
      const hy = Math.round(H * .55); sky(x, W, hy);
      ridge(x, 0, W, hy, X => H * .3 + Math.sin(X / 17) * H * .08, '#6a7a74', '#7a8a82', '#eef0ec', H * .34);
      for (let X = 2; X < W * .6; X += 5) fir(x, X, hy - 2, 7 + (hash(X, 5) * 5 | 0));
      sea(x, W, H, hy, 3);
      R(x, 0, hy - 3, Math.round(W * .55), 4, '#9a8a68');
      izba(x, Math.round(W * .06), hy - 10, 12, 7); izba(x, Math.round(W * .24), hy - 12, 14, 9); izba(x, Math.round(W * .42), hy - 9, 10, 6);
      chapel(x, Math.round(W * .32) - 6, hy - 20);
      brig(x, Math.round(W * .8), Math.round(hy + (H - hy) * .4), 1, '#f0f0f0');
      const bx = Math.round(W * .52), by = Math.round(hy + (H - hy) * .62); R(x, bx - 8, by, 16, 2, '#5a4030'); R(x, bx - 6, by + 2, 12, 1, '#3a2a1e'); sack(x, bx - 6, by + 1); sack(x, bx - 1, by + 1, '#e4d8b4'); put(x, { ...RU, c: '#6a4a30', hat: 'fur', hc: '#4a3426', paddle: 1 }, bx + 5, by + 1);
      for (let i = 0; i < 3; i++) sack(x, Math.round(W * .1) + i * 7, hy + 2, i & 1 ? '#e4d8b4' : '#d8c8a0');
    },
    'Торговля и деньги'(x, W, H) {
      bands(x, 0, 0, W, H, ['#a88a62', '#9a7c56', '#8e704c', '#826444']);
      for (let j = 6; j < H * .6; j += 7) R(x, 0, j, W, 1, '#7a5e40');
      const ty = Math.round(H * .66); R(x, 0, ty, W, H - ty, '#6a4a30'); R(x, 0, ty, W, 1, '#a07a50'); dith(x, 0, ty + 1, W, 2, '#7a5a3a');
      const cx = Math.round(W * .5), top = Math.round(H * .14);
      R(x, cx, top, 1, ty - top, '#5a4020'); R(x, cx - 3, ty - 2, 7, 2, '#5a4020'); R(x, cx - 18, top + 3, 37, 1, '#c89a40'); P(x, cx, top - 1, '#c89a40');
      for (const s of [-1, 1]) { const px = cx + s * 16; line(x, px, top + 4, px - 5, top + 12, '#8a7a5a'); line(x, px, top + 4, px + 5, top + 12, '#8a7a5a'); R(x, px - 6, top + 12, 13, 2, '#c89a40'); R(x, px - 5, top + 14, 11, 1, '#a07820'); }
      for (let i = 0; i < 3; i++) { R(x, cx - 20 + i * 3, top + 9 - i, 7, 3, i & 1 ? '#c8a878' : '#b89868'); P(x, cx - 18 + i * 3, top + 10 - i, '#6a2a1a'); }
      for (let k = 0; k < 2; k++) ell(x, cx + 15 + k * 2, top + 10 - k, 2, 1, '#e8d890');
      for (let i = 0; i < 5; i++) { const lx = Math.round(W * .08) + i * 9 + (i & 1) * 2, ly = ty + 4 + (i & 1) * 4; R(x, lx + 1, ly + 1, 8, 5, 'rgba(0,0,0,.25)'); R(x, lx, ly, 8, 5, '#c8a878'); R(x, lx + 1, ly + 1, 6, 3, '#b08a5e'); P(x, lx + 3, ly + 2, '#6a2a1a'); P(x, lx + 4, ly + 2, '#6a2a1a'); }
      bale(x, Math.round(W * .78), ty + 1); bale(x, Math.round(W * .86), ty + 1); bale(x, Math.round(W * .82), ty - 4);
    },
    'Флот и граница'(x, W, H) {
      const hy = Math.round(H * .6); sky(x, W, hy, ['#a8b4bc', '#b8c2c6', '#c8ceca', '#d8d8cc']);
      ridge(x, 0, W, hy, X => H * .08 + Math.sin(X / 19) * H * .03, '#8a98a4', '#98a6b0');
      sea(x, W, H, hy, 5);
      brig(x, Math.round(W * .34), Math.round(hy + (H - hy) * .35), 1, '#f0f0f0');
      const rx = Math.round(W * .74);
      for (let X = rx; X < W; X++) { const t = (X - rx) / (W - rx), top = Math.round(H * .3 - Math.sin(t * 2.6) * H * .06 + (X & 3 ? 0 : 1)); R(x, X, top, 1, H - top, X < rx + 6 ? '#6a6e72' : '#5a5e62'); if ((X & 3) === 0) P(x, X, top, '#9a9ea0'); }
      for (let j = Math.round(H * .4); j < H; j += 5) R(x, rx + 2 + (j % 3), j, 8, 1, '#4a4e52');
      R(x, rx + 4, Math.round(H * .27), W - rx - 4, 3, '#6a7a44'); cannon(x, rx + 9, Math.round(H * .27), -1); cannon(x, rx + 20, Math.round(H * .27) - 1, -1);
      for (let k = 0; k < 4; k++) ell(x, rx - 2 - k * 4, Math.round(H * .23) - k, 2 + k, 1 + (k >> 1), ['#e8e4dc', '#dcd8d0', '#ccc8c0', '#bcb8b0'][k]);
      R(x, W - 8, Math.round(H * .27) - 18, 1, 18, '#3a2a1a'); R(x, W - 7, Math.round(H * .27) - 18, 6, 4, '#f0f0f0'); line(x, W - 7, Math.round(H * .27) - 18, W - 2, Math.round(H * .27) - 15, '#3a5aa8'); line(x, W - 2, Math.round(H * .27) - 18, W - 7, Math.round(H * .27) - 15, '#3a5aa8');
    },
    'Русская Аляска'(x, W, H, n, f = 0) {
      const hy = Math.round(H * .56); sky(x, W, hy);
      ridge(x, 0, W, hy, X => H * .24 + Math.sin(X / 15) * H * .06 + Math.max(0, Math.sin(X / 41)) * H * .1, '#7a8890', '#8a98a0', '#eef0ec', H * .3);
      ridge(x, Math.round(W * .55), W, hy, X => (X - W * .55) * .3 + 4, '#7a7458', '#8a8466');
      sea(x, W, H, hy, 7); R(x, 0, hy - 1, W, 2, '#8a8466');
      steamer(x, Math.round(W * .3), Math.round(hy + (H - hy) * .45), f);
      const lh = X => hy - Math.round((X - W * .55) * .3 + 4), PX = [.58, .66, .74, .82, .9, .98].map(q => Math.round(W * q));
      PX.forEach((X, i) => { const h = 12 - i; pole(x, X, lh(X) + 1, h); if (i) { const X0 = PX[i - 1], h0 = 13 - i; for (const o of [-3, 3]) { const ax = X0 + o, ay = lh(X0) + 1 - h0, bx = X + o, by2 = lh(X) + 1 - h; line(x, ax, ay, (ax + bx) >> 1, ((ay + by2) >> 1) + 2, '#3a3430'); line(x, (ax + bx) >> 1, ((ay + by2) >> 1) + 2, bx, by2, '#3a3430'); } } });
      const mx = Math.round(W * .76), my = hy - Math.round((mx - W * .55) * .3) - 2;
      line(x, mx - 6, my + 2, mx + 12, my - 4, '#8a6a48', 2); for (let i = 0; i < 4; i++) P(x, mx - 4 + i * 4, my + 1 - i * 1.3, '#d8a830');
      put(x, { ...RU, c: '#a8443a', l: '#3a4a6a', hat: 'wide', hc: '#7a6444', beard: '#6a4a2a', pan: 1 }, Math.round(W * .68), lh(Math.round(W * .68)) + 3);
    },
    'Смута'(x, W, H) {
      const hy = Math.round(H * .5); sky(x, W, hy, ['#9aa0a4', '#a8acac', '#b8b8b2', '#c4c2b8']);
      for (let i = 0; i < 4; i++) { const X = Math.round(W * (.04 + i * .24)), w = Math.round(W * .18); R(x, X, hy - 14 - (i & 1) * 4, w, 14 + (i & 1) * 4, i & 1 ? '#8a7a62' : '#7a6a54'); for (let j = 0; j < 4; j++) R(x, X - 1 + j, hy - 15 - (i & 1) * 4 - j, w + 2 - j * 2, 1, '#5a5450'); for (let k = 0; k < 3; k++) R(x, X + 3 + k * Math.round(w / 3), hy - 10 - (i & 1) * 4, 2, 3, '#4a5058'); }
      ground(x, W, H, hy, ['#8a8270', '#7e7664', '#727060'], 9);
      R(x, Math.round(W * .44), hy + 2, Math.round(W * .14), 5, '#6a4a30'); R(x, Math.round(W * .44), hy + 2, Math.round(W * .14), 1, '#8a6a48');
      put(x, { ...RU, c: '#3a3a36', hat: 'kepka', hc: '#2e2e2e', pose: 'up' }, W * .51, hy + 3);
      put(x, { ...RU, c: '#3a3a36', hat: 'kepka', hc: '#2e2e2e', flag: '#c02020' }, W * .3, H - 2);
      put(x, { ...RU, c: '#6a6450', hat: 'cap', hc: '#4a4a3a', flag: '#f0f0f0', flag2: '#3050a0', flag3: '#c02020' }, W * .74, H - 2);
      for (let i = 0; i < 9; i++) { const X = W * (.12 + i * .095) + (i & 1) * 3, Y = H - 1 - (i % 3); if (Math.abs(X - W * .3) < 6 || Math.abs(X - W * .74) < 6) continue; put(x, { ...RU, c: ['#3a3a36', '#5a4a3a', '#4a4a52', '#6a5a44'][i & 3], hat: ['kepka', 'scarf', 'cap', 'fur'][i % 4], hc: ['#2e2e2e', '#a8443a', '#3a3a44', '#4a3426'][i % 4], pose: i % 3 ? 'up' : undefined }, X, Y); }
    },
    desk(x, W, H) {
      bands(x, 0, 0, W, H, ['#4a3426', '#563c2c', '#624632', '#6e4e38']);
      const wx = Math.round(W * .62), ww = Math.round(W * .26); R(x, wx, 3, ww, Math.round(H * .44), '#2a3448'); R(x, wx, 3, ww, Math.round(H * .44), '#2a3448'); for (let i = 0; i < 12; i++) P(x, wx + 2 + hash(i, 1) * (ww - 4), 5 + hash(i, 2) * H * .38, '#e8ecf4'); R(x, wx + (ww >> 1), 3, 1, Math.round(H * .44), '#5a4030'); R(x, wx, 3 + Math.round(H * .22), ww, 1, '#5a4030'); R(x, wx - 1, 2, ww + 2, 1, '#8a6a48');
      const ty = Math.round(H * .52); R(x, 0, ty, W, H - ty, '#7a5232'); R(x, 0, ty, W, 1, '#a07448'); for (let j = ty + 3; j < H; j += 3) R(x, 0, j, W, 1, '#6e4a2c');
      const mx = Math.round(W * .1), mw = Math.round(W * .36); R(x, mx + 2, ty + 3, mw, H - ty - 5, 'rgba(0,0,0,.3)'); R(x, mx, ty + 2, mw, H - ty - 5, '#e4d8b8');
      for (let X = mx + 2; X < mx + mw - 2; X++) { const y = ty + 5 + Math.round(Math.sin(X / 5) * 2 + Math.sin(X / 2.3)); P(x, X, y, '#6a8a9a'); if (X % 3 === 0) P(x, X, y + 1, '#9a8a60'); }
      ell(x, mx + mw, ty + 3, 2, 3, '#d8ccaa');
      const cx = Math.round(W * .58); ell(x, cx, ty + 6, 4, 1, '#c89a40'); R(x, cx - 1, ty - 6, 3, 11, '#f0ead8'); P(x, cx, ty - 8, '#f8e070'); P(x, cx, ty - 7, '#f8b040'); P(x, cx, ty - 9, '#fff8d0');
      x.fillStyle = 'rgba(248,220,140,.16)'; for (let r = 12; r > 3; r -= 4) x.fillRect(cx - r, ty - 8 - r, r * 2 + 1, r * 2);
      const ix = Math.round(W * .76); R(x, ix, ty + 2, 6, 5, '#1a1a22'); R(x, ix + 1, ty + 1, 4, 1, '#3a3a44'); line(x, ix + 3, ty + 1, ix + 12, ty - 10, '#f0ece0'); line(x, ix + 4, ty, ix + 13, ty - 9, '#d8d0c0');
      R(x, Math.round(W * .86), ty + 6, 8, 2, '#a01818'); P(x, Math.round(W * .86), ty + 6, '#d04848');
    }
  };
  const VALIAS = { 'Труд': 'Промысел и труд', 'Местные народы': 'Народы и вера', 'Школа и вера': 'Народы и вера', 'Власть': 'Власть и суд', 'Город': 'Город и снабжение', 'Торговля': 'Торговля и деньги', 'Армия': 'Флот и граница', 'Земля': 'Русская Аляска' };
  function vignette(key, W, H, nat) {
    W = Math.max(24, W | 0); H = Math.max(16, H | 0);
    return memo(`vg${key}|${W}|${H}`, () => {
      const [c, x] = cv(W, H);
      R(x, 0, 0, W, H, PAPER);
      (VIG[key] || VIG[VALIAS[key]] || VIG.desk)(x, W, H, nat);
      vfade(x, W, H);
      R(x, 0, 0, W, 1, '#4a3420'); R(x, 0, H - 1, W, 1, '#4a3420'); R(x, 0, 0, 1, H, '#4a3420'); R(x, W - 1, 0, 1, H, '#4a3420');
      return c;
    });
  }

  /* ---------- гербы путей (14x14, # — светлый, o — тёмный) ---------- */
  const EAGLE = [
    '.....g##g.....',
    '.g...g##g...g.',
    'ggg...##...ggg',
    '.##..####..##.',
    'o.##.####.##.o',
    '#...######...#',
    '##.########.##',
    '###.######.###',
    '.###.####.###.',
    '..##.####.##..',
    '.....####.....',
    '....######....',
    '....#.##.#....',
    '...#..##..#...'
  ];
  const SYMB = {
    K: EAGLE,
    D: ['......##......', '.....#..#.....', '......##......', '...########...', '.oo...##......', 'oooooooooo....', '.ooooooooooo..', '......##..oo..', '......##......', '.#....##....#.', '.##...##...##.', '..##..##..##..', '...########...', '.....####.....'],
    V: ['......##......', '.############.', '.#....##....#.', '#.#...##...#.#', '#..#..##..#..#', '####..##..####', '.##...##...##.', '......##......', '......##......', '.o....##....o.', '.oooooooooooo.', '..oooooooooo..', '...oooooooo...', '..............'],
    Z: ['......##......', '....######....', '..##########..', '##############', '..............', '.#.#......#.#.', '.#.#.oooo.#.#.', '.#.#.o##o.#.#.', '.#.#oooooo#.#.', '.#.#oooooo#.#.', '.#.#oooooo#.#.', '.#.#oooooo#.#.', '##############', '.############.'],
    S: ['o.....##.....o', '.o...####...o.', '..o...##...o..', '...o######o...', '....o####o....', '...##o##o##...', '..####oo####..', '.######o#####.', '..##.o##o.##..', '...o..##..o...', '..o...##...o..', '.oo........oo.', 'ooo........ooo', 'oo..........oo'],
    R: ['.#............', '.##########...', '.##########...', '.#########....', '.########.....', '.#########....', '.##########...', '.#............', '.#............', '.#............', 'oo.oo....oo.oo', 'o.o.o.oo.o.o.o', 'oo.oo....oo.oo', '..............']
  };
  const SYMS = {   // 8x8 для маленьких гербов
    K: ['.#....#.', '##.##.##', '.######.', '#.####.#', '##.##.##', '...##...', '..####..', '..#..#..'],
    D: ['...##...', '..#..#..', '.######.', '...##...', '...##...', '#..##..#', '.#.##.#.', '..####..'],
    V: ['...##...', '########', '#..##..#', '##.##.##', '...##...', '...##...', '.######.', '..####..'],
    Z: ['...##...', '.######.', '########', '#.#..#.#', '#.#..#.#', '#.#..#.#', '########', '.######.'],
    S: ['...##...', '..####..', '...##...', '.######.', '..####..', '########', '...##...', '...##...'],
    R: ['#.......', '######..', '######..', '#####...', '######..', '#.......', '#.#.#.#.', '#.#.#.#.']
  };
  const symK = k => SYMB[k] ? k : 'D';
  function emblem(k) {
    return memo('em' + k, () => {
      const [c, x] = cv(16, 16), col = pcol(k);
      ell(x, 8, 8, 7, 7, '#2a1406'); ell(x, 8, 8, 6, 6, sh(col, .7)); ell(x, 7, 7, 5, 5, col); dith(x, 3, 3, 10, 10, sh(col, .86));
      bm(x, 1, 1, SYMB[symK(k)], { '#': '#fff4c8', g: '#fff4c8', o: '#4a2a10' });
      return c;
    });
  }
  function emblemSm(k) {
    return memo('es' + k, () => {
      const [c, x] = cv(12, 12), col = pcol(k);
      ell(x, 6, 6, 5, 5, '#2a1406'); ell(x, 6, 6, 4, 4, col); P(x, 4, 3, sh(col, 1.3));
      bm(x, 2, 2, SYMS[symK(k)], { '#': '#fff4c8' });
      return c;
    });
  }
  function bigEmblem(k, W, H) {
    return memo('be' + k + W + 'x' + H, () => {
      const [c, x] = cv(W, H), col = pcol(k), cx = W >> 1, cy = H >> 1;
      bands(x, 0, 0, W, H, ['#2a1a10', '#3e2616', '#4a2e1a', '#3e2616', '#2a1a10']);
      for (let a = 0; a < 32; a++) { const an = a / 32 * Math.PI * 2; line(x, cx, cy, cx + Math.cos(an) * W, cy + Math.sin(an) * W, a % 2 ? '#5a3a20' : '#b88a40'); }
      const r = Math.min(cy - 4, 22); ell(x, cx, cy, r + 2, r + 2, '#2a1406'); ell(x, cx, cy, r, r, sh(col, .66)); ell(x, cx - 1, cy - 1, r - 2, r - 2, col); dith(x, cx - r + 3, cy - r + 3, r * 2 - 6, r * 2 - 6, sh(col, .88));
      const s = r >= 18 ? 2 : 1; bm(x, cx - 7 * s, cy - 7 * s, SYMB[symK(k)], { '#': '#fff4c8', g: '#ffe08a', o: '#4a2a10' }, s);
      return c;
    });
  }
  function greyEmblem(k, W, H) { return memo('ge' + k + W + 'x' + H, () => { const src = bigEmblem(k, W, H), [c, x] = cv(W, H); x.filter = 'grayscale(1) brightness(.75)'; x.drawImage(src, 0, 0); x.filter = 'none'; return c; }); }
  /* восковая печать ~52x60: двуглавый орёл компании, ленты цвета пути */
  function seal(k) {
    return memo('sl' + k, () => {
      const [c, x] = cv(52, 60), col = pcol(k), cd = sh(col, .6);
      for (const [x0, dir] of [[22, -1], [29, 1]]) for (let j = 0; j < 20; j++) { const X = x0 + Math.round(dir * j * .45); R(x, X, 38 + j, 5, 1, j & 1 ? col : sh(col, .9)); P(x, dir < 0 ? X : X + 4, 38 + j, cd); }
      for (const [x0, dir] of [[22, -1], [29, 1]]) { const X = x0 + Math.round(dir * 19 * .45); x.clearRect(X + 1, 57, 3, 1); x.clearRect(X + 2, 56, 1, 1); }
      for (let a = 0; a < 22; a++) { const an = a / 22 * Math.PI * 2, rr = 21 + (a % 3 === 0 ? 2 : a % 2); ell(x, Math.round(26 + Math.cos(an) * rr), Math.round(25 + Math.sin(an) * rr), 3, 3, '#7a1010'); }
      ell(x, 26, 25, 21, 21, '#9a1c18'); ell(x, 27, 26, 19, 19, '#7e1210'); ell(x, 26, 25, 18, 18, '#a82420'); ell(x, 26, 25, 15, 15, '#8a1614'); ell(x, 26, 25, 14, 14, '#a82420');
      ell(x, 19, 16, 5, 3, '#c84a40'); ell(x, 18, 15, 2, 1, '#e07060');
      bm(x, 13, 12, EAGLE, { '#': '#5e0a08', g: '#5e0a08', o: '#5e0a08' }, 2);
      bm(x, 11, 10, EAGLE, { '#': '#c84038', g: '#c84038', o: '#c84038' }, 2);
      bm(x, 12, 11, EAGLE, { '#': '#8e1612', g: '#8e1612', o: '#7a100e' }, 2);
      for (let a = 0; a < 40; a++) { const an = a / 40 * Math.PI * 2; P(x, Math.round(26 + Math.cos(an) * 16), Math.round(25 + Math.sin(an) * 16), a & 1 ? '#6a0c0a' : '#c03a30'); }
      R(x, 21, 44, 10, 2, sh(col, .8));
      return outline(c, 'rgba(40,0,0,.5)');
    });
  }
  function sealSm(k) {
    return memo('ss' + k, () => {
      const [c, x] = cv(11, 11);
      for (let a = 0; a < 10; a++) { const an = a / 10 * Math.PI * 2; P(x, Math.round(5 + Math.cos(an) * 5), Math.round(5 + Math.sin(an) * 5), '#7a0c0c'); }
      ell(x, 5, 5, 4, 4, '#a01818'); ell(x, 5, 5, 2, 2, '#7a0c0c'); P(x, 4, 3, '#e05050'); P(x, 3, 4, '#d04040'); P(x, 5, 5, pcol(k)); P(x, 6, 5, sh(pcol(k), .7));
      return c;
    });
  }

  /* ---------- значки тем 12x12 ---------- */
  const TIC = {
    'Промысел и труд'(x) { R(x, 0, 8, 12, 1, '#d8c8a0'); R(x, 1, 9, 10, 1, '#8a7a58'); P(x, 0, 7, '#d8c8a0'); P(x, 11, 7, '#d8c8a0'); for (const X of [3, 8]) { R(x, X, 5, 2, 3, '#a89c80'); R(x, X, 4, 2, 1, '#b07a50'); R(x, X, 3, 3, 1, '#d8c8a0'); } line(x, 1, 3, 6, 8, '#6a4a2a'); line(x, 6, 3, 11, 8, '#6a4a2a'); R(x, 0, 10, 12, 1, '#5a8aa8'); },
    'Народы и вера'(x) { R(x, 5, 0, 2, 11, '#e8c860'); R(x, 2, 3, 8, 2, '#e8c860'); R(x, 3, 7, 6, 1, '#e8c860'); P(x, 6, 0, '#a07820'); R(x, 6, 1, 1, 10, '#a07820'); },
    'Власть и суд'(x) { R(x, 5, 1, 2, 9, '#c8a040'); R(x, 1, 2, 10, 1, '#c8a040'); for (const X of [2, 9]) { P(x, X, 3, '#8a7040'); P(x, X, 4, '#8a7040'); R(x, X - 2, 5, 5, 1, '#e8c860'); R(x, X - 1, 6, 3, 1, '#a07820'); } R(x, 3, 10, 6, 1, '#8a6030'); },
    'Город и снабжение'(x) { R(x, 2, 6, 8, 5, '#8a5a30'); for (let j = 7; j < 11; j += 2) R(x, 2, j, 8, 1, '#6a4220'); for (let j = 0; j < 4; j++) R(x, 1 + j, 2 + j, 10 - j * 2, 1, j & 1 ? '#7a7068' : '#8a8078'); R(x, 5, 8, 2, 3, '#3a2210'); P(x, 3, 7, '#f8d860'); P(x, 8, 7, '#f8d860'); P(x, 8, 1, '#5a4a40'); },
    'Торговля и деньги'(x) { ell(x, 6, 6, 5, 5, '#a07820'); ell(x, 6, 6, 4, 4, '#e0b040'); ell(x, 5, 5, 2, 2, '#f0d070'); R(x, 6, 3, 1, 6, '#a07820'); R(x, 4, 4, 4, 1, '#a07820'); R(x, 4, 7, 4, 1, '#a07820'); },
    'Флот и граница'(x) { R(x, 5, 0, 2, 2, '#c8ccd0'); P(x, 5, 0, '#e8ecf0'); R(x, 5, 2, 2, 8, '#9aa2ac'); R(x, 2, 3, 8, 1, '#9aa2ac'); R(x, 2, 10, 8, 1, '#9aa2ac'); P(x, 1, 9, '#9aa2ac'); P(x, 10, 9, '#9aa2ac'); P(x, 0, 8, '#c8ccd0'); P(x, 11, 8, '#c8ccd0'); R(x, 6, 2, 1, 8, '#6a727c'); },
    'Русская Аляска'(x) { R(x, 0, 8, 12, 2, '#3a3430'); R(x, 2, 6, 8, 2, '#d8ccb0'); ell(x, 5, 8, 2, 2, '#6a5a48'); R(x, 7, 2, 2, 4, '#2a2624'); R(x, 7, 3, 2, 1, '#c84a3a'); P(x, 6, 1, '#b0aca8'); P(x, 5, 0, '#c8c4c0'); R(x, 0, 10, 12, 1, '#5a8aa8'); },
    'Смута'(x) { R(x, 1, 0, 1, 12, '#5a4028'); R(x, 2, 1, 9, 6, '#c82020'); R(x, 9, 3, 2, 2, 'rgba(0,0,0,0)'); x.clearRect(10, 3, 1, 2); P(x, 5, 3, '#f8d860'); R(x, 4, 4, 3, 1, '#f8d860'); P(x, 4, 5, '#f8d860'); P(x, 6, 5, '#f8d860'); R(x, 2, 6, 9, 1, '#8a1414'); }
  };
  function themeIcon(th) { const k = TIC[th] ? th : VALIAS[th] || 'Город и снабжение'; return memo('ti' + k, () => { const [c, x] = cv(12, 12); TIC[k](x); return outline(c, 'rgba(40,20,0,.7)'); }); }

  /* ---------- флаги 15x10 ---------- */
  const FL = {
    rac(x) { R(x, 0, 0, 13, 4, '#f0f0f0'); R(x, 0, 4, 13, 2, '#2848a8'); R(x, 0, 6, 13, 2, '#c82020'); bm(x, 1, 0, ['#.#.#', '.###.', '#.#.#', '..#..'], { '#': '#1a1a1a' }); },
    ru(x) { R(x, 0, 0, 13, 3, '#f0f0f0'); R(x, 0, 3, 13, 2, '#2848a8'); R(x, 0, 5, 13, 3, '#c82020'); },
    us(x) { for (let j = 0; j < 8; j++) R(x, 0, j, 13, 1, j & 1 ? '#f0f0f0' : '#c02828'); R(x, 0, 0, 6, 4, '#283c8c'); for (let j = 0; j < 4; j += 2) for (let i = 1; i < 6; i += 2) P(x, i, j + 1, '#f0f0f0'); },
    br(x) { R(x, 0, 0, 13, 8, '#283c9c'); line(x, 0, 0, 12, 7, '#f0f0f0'); line(x, 0, 7, 12, 0, '#f0f0f0'); R(x, 0, 3, 13, 2, '#f0f0f0'); R(x, 5, 0, 3, 8, '#f0f0f0'); R(x, 0, 3, 13, 1, '#d02020'); R(x, 6, 0, 1, 8, '#d02020'); P(x, 1, 1, '#d02020'); P(x, 11, 6, '#d02020'); },
    es(x) { R(x, 0, 0, 13, 2, '#c02020'); R(x, 0, 2, 13, 4, '#f0c020'); R(x, 0, 6, 13, 2, '#c02020'); R(x, 3, 3, 2, 2, '#a02020'); P(x, 3, 2, '#c89a40'); },
    mx(x) { R(x, 0, 0, 4, 8, '#2a7a3a'); R(x, 4, 0, 5, 8, '#f0f0f0'); R(x, 9, 0, 4, 8, '#c82020'); R(x, 5, 3, 3, 2, '#8a6030'); P(x, 6, 5, '#3a8a3a'); },
    hbc(x) { R(x, 0, 0, 13, 8, '#c02020'); R(x, 0, 0, 6, 4, '#283c9c'); line(x, 0, 0, 5, 3, '#f0f0f0'); line(x, 0, 3, 5, 0, '#f0f0f0'); R(x, 0, 1, 6, 2, '#f0f0f0'); R(x, 2, 0, 2, 4, '#f0f0f0'); R(x, 0, 2, 6, 1, '#d02020'); R(x, 3, 0, 1, 4, '#d02020'); for (const i of [8, 10]) P(x, i, 5, '#f0f0f0'); },
    jp(x) { R(x, 0, 0, 13, 8, '#f4f4f0'); ell(x, 6, 4, 2, 2, '#c82020'); P(x, 5, 3, '#e04040'); },
    red(x) { R(x, 0, 0, 13, 8, '#c82020'); R(x, 0, 7, 13, 1, '#a01818'); P(x, 2, 1, '#f8d860'); }
  };
  const FALIAS = { RU: 'ru', US: 'us', GB: 'br', UK: 'br', ES: 'es', MX: 'mx', JP: 'jp', HBC: 'hbc', RAC: 'rac', FR: 'ru', P: 'rac', R: 'red' };
  function flagIcon(k) { const f = FL[k] ? k : FALIAS[k] || (FL[String(k).toLowerCase()] ? String(k).toLowerCase() : 'rac'); return memo('fl' + f, () => { const [c, x] = cv(15, 10); R(x, 0, 0, 15, 10, '#000'); const [g, gx] = cv(13, 8); FL[f](gx); x.drawImage(g, 1, 1); return c; }); }

  /* ---------- мини-лица фракций 12x12 (запасные; art2 рисует свои) ---------- */
  const MINI = {
    prom: { bg: '#8a6a48', sk: '#e0a878', coat: '#6e4c30', hat: 'fur', hc: '#4a3426', beard: '#5a3a1e' },
    flot: { bg: '#5a7aa8', sk: '#f0c8a0', coat: '#1e2e5a', hat: 'bicorne', ep: 1 },
    kup: { bg: '#c8a040', sk: '#f0c8a0', coat: '#3a2a20', hat: 'top', beard: '#8a6a3a', spade: 1 },
    duh: { bg: '#d8d0b8', sk: '#f0c8a0', coat: '#1a1a1e', hat: 'kamil', beard: '#a8a090', spade: 1 },
    kre: { bg: '#4a9a94', sk: '#c08a5a', coat: '#2e3a5a', hat: 'cap', hc: '#1e2e5a' },
    toy: { bg: '#5a8a5a', sk: '#a87048', coat: '#b8a878', hat: 'bent', hair: '#1a1410' },
    graj: { bg: '#7aa0d0', sk: '#f0c8a0', coat: '#3a3a44', hat: 'bowler', cravat: 1 },
    star: { bg: '#c08a40', sk: '#e0a878', coat: '#a03a2a', hat: 'wide', hc: '#7a6444', beard: '#6a4a2a' },
    rab: { bg: '#8a8a8a', sk: '#e0b088', coat: '#3a3a36', hat: 'kepka', hc: '#2e2e2e' },
    per: { bg: '#b8a870', sk: '#e8b890', coat: '#6a5a40', hat: 'kartuz', hc: '#3a3a40', beard: '#8a6a3a' }
  };
  function mini(k) {
    return memo('mh' + k, () => {
      const o = MINI[k] || MINI.graj, [c, x] = cv(12, 12);
      R(x, 0, 0, 12, 12, o.bg); dith(x, 1, 7, 10, 4, sh(o.bg, .8));
      R(x, 2, 9, 8, 3, o.coat); if (o.cravat) R(x, 5, 9, 2, 2, '#f0f0f0'); if (o.ep) { R(x, 2, 9, 2, 1, '#e8c040'); R(x, 8, 9, 2, 1, '#e8c040'); }
      R(x, 4, 3, 4, 6, o.sk); R(x, 7, 4, 1, 4, sh(o.sk, .8)); P(x, 5, 5, '#1a1010'); P(x, 7, 5, '#1a1010'); P(x, 6, 7, sh(o.sk, .6));
      if (o.hair) { R(x, 3, 3, 1, 4, o.hair); R(x, 8, 3, 1, 4, o.hair); }
      if (o.beard) { R(x, 4, 7, 4, 2, o.beard); if (o.spade) R(x, 5, 9, 2, 1, o.beard); }
      const hc = o.hc || '#1a1a1a';
      switch (o.hat) {
        case 'top': R(x, 4, 0, 4, 3, '#1a1a1a'); R(x, 3, 2, 6, 1, '#1a1a1a'); break;
        case 'fur': R(x, 3, 1, 6, 2, hc); R(x, 4, 0, 4, 1, sh(hc, 1.3)); R(x, 3, 3, 1, 2, hc); break;
        case 'bicorne': R(x, 2, 2, 8, 1, '#1a1a1a'); R(x, 4, 1, 4, 1, '#1a1a1a'); P(x, 6, 1, '#e8c040'); break;
        case 'kamil': R(x, 4, 0, 4, 3, '#141418'); R(x, 3, 3, 1, 4, '#8a7a6a'); break;
        case 'cap': R(x, 3, 1, 6, 1, hc); R(x, 4, 2, 4, 1, '#3a3a44'); P(x, 8, 2, '#1a1a1a'); break;
        case 'bent': R(x, 3, 2, 3, 1, '#d8c8a0'); R(x, 5, 2, 5, 1, '#d8c8a0'); P(x, 4, 1, '#a8443a'); P(x, 9, 3, '#b8a478'); break;
        case 'bowler': ell(x, 6, 1, 2, 1, '#2a2a2a'); R(x, 3, 2, 6, 1, '#2a2a2a'); break;
        case 'wide': R(x, 2, 2, 8, 1, hc); R(x, 4, 0, 4, 2, hc); break;
        case 'kepka': R(x, 4, 1, 4, 2, hc); R(x, 7, 2, 2, 1, sh(hc, .6)); break;
        case 'kartuz': R(x, 4, 0, 4, 2, hc); R(x, 4, 2, 5, 1, '#1a1a1a'); break;
      }
      R(x, 0, 0, 12, 1, '#000'); R(x, 0, 11, 12, 1, '#000'); R(x, 0, 0, 1, 12, '#000'); R(x, 11, 0, 1, 12, '#000');
      return c;
    });
  }

  /* ---------- переплёт и мелочи (как было) ---------- */
  function corner() {
    return memo('corner', () => {
      const [c, x] = cv(12, 12), k = '#7a4a1c', g = '#c89a40';
      R(x, 0, 0, 12, 1, k); R(x, 0, 0, 1, 12, k); R(x, 2, 2, 7, 1, g); R(x, 2, 2, 1, 7, g); P(x, 4, 4, k); P(x, 5, 5, g); P(x, 3, 5, k); P(x, 5, 3, k); R(x, 9, 1, 1, 3, g); R(x, 1, 9, 3, 1, g);
      return c;
    });
  }
  function head(por) { return memo('hd' + por, () => { const [c, x] = cv(24, 26); x.drawImage(ART.portrait(por), 8, 5, 24, 26, 0, 0, 24, 26); R(x, 0, 0, 24, 1, '#000'); R(x, 0, 25, 24, 1, '#000'); R(x, 0, 0, 1, 26, '#000'); R(x, 23, 0, 1, 26, '#000'); return c; }); }
  function leather() {
    return memo('leather', () => {
      const [c, x] = cv(64, 64), r = rng(77); R(x, 0, 0, 64, 64, '#5a1c12');
      for (let i = 0; i < 900; i++) P(x, r() * 64, r() * 64, ['#4e170f', '#661f14', '#521a10', '#6e2418'][(r() * 4) | 0]);
      for (let i = 0; i < 14; i++) line(x, r() * 64, r() * 64, r() * 64, r() * 64, '#4a140c');
      return c.toDataURL();
    });
  }
  function lockIcon() { return memo('lock', () => { const [c, x] = cv(9, 10); R(x, 2, 0, 5, 1, '#5a4a30'); R(x, 1, 1, 1, 4, '#5a4a30'); R(x, 7, 1, 1, 4, '#5a4a30'); R(x, 0, 4, 9, 6, '#8a6a30'); R(x, 0, 4, 9, 1, '#c8a040'); R(x, 4, 6, 1, 2, '#2a1406'); return c; }); }
  return { mini, emblemSm, lockIcon, greyEmblem, flag: flagIcon, vignette, emblem, bigEmblem, seal, sealSm, themeIcon, corner, head, leather, VIG, man };
})();
