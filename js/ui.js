'use strict';
/* Интерфейс: анимация 16 кадров/с, плавная прокрутка, карта Аляски с фишками, боковая панель, диалоги, ввод мышью и касанием. */
const S = { mus: true, big: false, seen: {}, aud: null, scr: 'title', zoom: 1, cam: { x: 0, y: 0 }, hover: null, pend: null, prev: null, moving: null, q: [], cur: null, after: [], f: 0, toastT: 0, ov: null, VW: 400, VH: 200, s: 1, touch: false, snd: true, mapW: 300, mapH: 188, info: null, acct: false, crt: false };
const SIDE = 100, TOP = 12, PREF = 'imperialism-ra-pref';
const UI = { after: fn => S.after.push(fn), openBook: id => openBook(id) };
const A2 = () => (typeof ART2 !== 'undefined' ? ART2 : {});
const A2f = (n, ...a) => { const f = A2()[n]; if (typeof f !== 'function') return null; try { return f(...a); } catch (e) { console.error(n, e); return null; } };

/* ---------- эпохи оформления 1799–1930: бумага, дерево и сукно меняются на границах эпох ---------- */
function eraOf(y) { const E = DATA.ERAS; let e = 0; for (let i = 0; i < E.length; i++) if (y >= E[i][0]) e = i; return e; }
const ERA6 = () => ({ R: 'sov', K: 'white', Z: 'dom', V: 'free', S: 'auto', D: 'corp' })[(G && (G.endKey && { soviet: 'R', white: 'K', dominion: 'Z', freecity: 'V', autonomy: 'S', corp: 'D' }[G.endKey])) || (G && pathLead()) || 'D'] || 'corp';
function applyEra(show) {
  if (!G || !R0) return;
  const e = eraOf(G.year), prev = S.era;
  G.uiEra = e;
  if (prev === e) return;
  S.era = e;
  for (let i = 0; i < 7; i++) R0.classList.remove('era' + i);
  R0.classList.add('era' + e);
  for (const k of ['wood', 'dark', 'parch', 'blue']) { const u = A2f('tex', k, e); if (u) R0.style.setProperty('--' + k, `url(${typeof u === 'string' ? u : u.toDataURL()})`); }
  const fr = A2f('frame9', e); if (fr) R0.style.setProperty('--frame', `url(${fr.toDataURL()})`);
  if (HAS_AU() && AUDIO.setEra) { try { AUDIO.setEra(e); } catch (er) { /* нет */ } }
  if (show && prev !== undefined) {
    const T0 = (TX.ERA && TX.ERA[e]) || { n: DATA.ERAS[e][1], x: 'Из Петербурга присланы новые бланки.' };
    const t = T0.n || DATA.ERAS[e][1], x = e === 6 && TX.ERA6 && TX.ERA6[ERA6()] ? (TX.ERA6[ERA6()].x || TX.ERA6[ERA6()]) : T0.x || '';
    dlg({ title: `Новая эпоха: ${t}`, por: 'prikaz', text: fmt(String(x)), opts: [{ n: 'Дальше' }] }); sfx('era');
  }
}
let R0, MC, MX, MINI, MNX;
const $ = id => document.getElementById(id);

/* ---------- мелочи ---------- */
function el(tag, a, ...ch) {
  const e = document.createElement(tag);
  if (typeof a === 'string') e.className = a;
  else if (a) for (const k in a) {
    const v = a[k];
    if (k === 'on') e.addEventListener('click', ev => { ev.stopPropagation(); v(ev); });
    else if (k === 'st') Object.assign(e.style, v);
    else if (k === 'html') e.innerHTML = v;
    else if (k === 'cls') e.className = v;
    else e.setAttribute(k, v);
  }
  for (const c of ch.flat()) if (c !== null && c !== undefined && c !== false && c !== '') e.append(c instanceof Node ? c : String(c));
  return e;
}
function btn(label, fn, cls = '', dis = false, tip = '') {
  const b = el('div', 'b ' + cls + (dis ? ' dis' : ''), label);
  if (tip) b.title = tip;
  b.addEventListener('click', ev => { ev.stopPropagation(); if (dis) { if (tip) toast(tip, 70); sfx('error'); return; } sfx('click'); fn && fn(ev); });
  return b;
}
/* кнопка с причиной: вместо серой кнопки — строка «почему нельзя» */
function wbtn(label, fn, why, cls = '') { return why ? el('div', 'whyb', btn(label, fn, cls, true, why), el('span', 'why', why)) : btn(label, fn, cls); }
function pic(src, w, hh, cls = '') {
  const c = document.createElement('canvas');
  if (!src) { c.width = 1; c.height = 1; c.className = 'px ' + cls; c.style.width = (w || 1) + 'px'; c.style.height = (hh || 1) + 'px'; return c; }
  c.width = src.width; c.height = src.height;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(src, 0, 0);
  c.className = 'px ' + cls; c.style.width = (w || src.width) + 'px'; c.style.height = (hh || src.height) + 'px';
  return c;
}
const por = k => ART.portrait(k || 'prikaz');
/* звук: процедурный модуль AUDIO (если загружен), иначе — пищик */
let AC = null;
function beep(f = 660, d = .05, vol = .025) {
  if (!S.snd) return;
  try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); const o = AC.createOscillator(), g = AC.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.value = vol; o.connect(g); g.connect(AC.destination); o.start(); o.stop(AC.currentTime + d); } catch (e) { /* звук недоступен */ }
}
const tune = n => n.forEach(([f, t, d]) => setTimeout(() => beep(f, d || .09), t));
const HAS_AU = () => typeof AUDIO !== 'undefined' && AUDIO && AUDIO.sfx;
const SFXF = { click: [[520, 0, .03]], tab: [[620, 0, .03]], blip: [[700, 0, .02]], error: [[200, 0, .08]], coins: [[660, 0], [880, 60]], purse: [[600, 0, .06]], build: [[330, 0], [440, 70]], stamp: [[150, 0, .1]], page: [[900, 0, .02]], bell: [[392, 0, .12]], fanfare: [[392, 0], [523, 110], [659, 220], [784, 330, .18]], win: [[523, 0], [659, 90], [784, 180, .15]], lose: [[330, 0], [262, 120], [196, 240, .2]], event: [[440, 0], [554, 90, .12]], treaty: [[523, 0], [784, 120, .15]], quill: [[1200, 0, .02]] };
function sfx(n, o) { if (!S.snd) return; if (HAS_AU()) { try { AUDIO.sfx(n, o); return; } catch (e) { /* пищик */ } } tune(SFXF[n] || SFXF.click); }
function music(t, o) { if (!HAS_AU() || !AUDIO.music) return; try { AUDIO.setMusic && AUDIO.setMusic(!!S.mus); if (S.mus) AUDIO.music(t, o); } catch (e) { /* без музыки */ } }
function auUnlock() { if (HAS_AU() && AUDIO.unlock) try { AUDIO.unlock(); AUDIO.setSfx && AUDIO.setSfx(!!S.snd); } catch (e) { /* нет */ } }
function toast(t, n = 44) { S.toastT = n; const e = $('toast'); if (!e) return; e.textContent = t; e.style.display = 'block'; }
const selU = () => (G && G.sel ? byId(G.sel) : null);
const lvlCol = v => DATA.RELC[relLvl(v)];
function mvTxt(u) { const w = Math.floor(u.mv / 3), r = u.mv % 3; return `${w}${r ? ' ' + r + '/3' : ''} из ${UT(u).m}`; }
function mvDots(u) { const m = UT(u).m, w = Math.floor(u.mv / 3), r = u.mv % 3, box = el('span', { cls: 'mvd', title: 'Ход: ' + mvTxt(u) }); for (let i = 0; i < m; i++) box.append(el('i', i < w ? 'f' : i === w && r ? 'h' : 'e')); return box; }
function unitImg(u) { return UT(u).ship ? ART.ship(u.t, flagCol(u.o)) : ART.counter(u.t, ownerCol(u.o)); }
function settStage(s) { if (s.k === 'cap') { const C = G.C[s.id]; return C ? clamp(C.stage, 0, 3) : 0; } if (isNat(s.o)) return PW[s.o].inner ? villageStage(s.o) : 0; return 0; }
function settImg(s) { const k = s.k === 'ross' ? 'kon' : s.k; return ART.sett(k, flagCol(s.o), settStage(s)); }
const rubl = v => `${fmtN(v)} руб.`;

/* значки 9×9 для панели */
function icon(k) {
  return ART.memo('ic' + k, () => {
    const [c, x] = ART.cv(9, 9), R = ART.R, P = ART.P;
    if (k === 'coin') { ART.ell(x, 4, 5, 3, 3, '#7a5a10'); ART.ell(x, 4, 4, 3, 3, '#e8c040'); R(x, 4, 2, 1, 4, '#b08820'); P(x, 2, 2, '#fff8c0'); }
    else if (k === 'food') { R(x, 1, 3, 7, 5, '#c89a50'); R(x, 2, 2, 5, 1, '#e8c070'); R(x, 1, 7, 7, 1, '#7a5020'); R(x, 3, 4, 3, 1, '#7a5020'); P(x, 4, 1, '#e8c070'); }
    else if (k === 'order') { R(x, 2, 1, 5, 5, '#5a7ad8'); R(x, 3, 6, 3, 1, '#5a7ad8'); P(x, 4, 7, '#5a7ad8'); R(x, 4, 2, 1, 4, '#f0ece0'); R(x, 3, 3, 3, 1, '#f0ece0'); }
    else if (k === 'trust') { R(x, 1, 4, 7, 3, '#e8c040'); R(x, 1, 7, 7, 1, '#7a5a10'); for (const i of [1, 4, 7]) R(x, i, 2, 1, 2, '#e8c040'); P(x, 4, 1, '#e8c040'); P(x, 3, 5, '#c02018'); P(x, 5, 5, '#2050c0'); }
    else if (k === 'year') { R(x, 1, 2, 7, 6, '#f0ece0'); R(x, 1, 2, 7, 2, '#a02818'); P(x, 3, 1, '#555'); P(x, 6, 1, '#555'); R(x, 3, 5, 3, 1, '#555'); }
    else if (k === 'snow') { const c0 = '#e8f0ff'; R(x, 4, 0, 1, 9, c0); R(x, 0, 4, 9, 1, c0); for (let i = 1; i < 8; i++) { P(x, i, i, c0); P(x, 8 - i, i, c0); } }
    else if (k === 'full') { const c0 = '#f0ece0'; R(x, 0, 0, 3, 1, c0); R(x, 0, 0, 1, 3, c0); R(x, 6, 0, 3, 1, c0); R(x, 8, 0, 1, 3, c0); R(x, 0, 8, 3, 1, c0); R(x, 0, 6, 1, 3, c0); R(x, 6, 8, 3, 1, c0); R(x, 8, 6, 1, 3, c0); }
    else if (k === 'book') { R(x, 1, 1, 7, 7, '#6a1a10'); R(x, 2, 2, 5, 5, '#983018'); R(x, 1, 1, 1, 7, '#2a0a04'); R(x, 3, 3, 3, 1, '#e8c040'); R(x, 3, 5, 3, 1, '#f0e0b0'); }
    else if (k === 'mail') { R(x, 0, 2, 9, 6, '#f0ece0'); for (let i = 0; i < 4; i++) { P(x, i, 2 + i, '#7a6a4a'); P(x, 8 - i, 2 + i, '#7a6a4a'); } R(x, 4, 5, 1, 1, '#a02818'); }
    else if (k === 'city') { R(x, 1, 4, 3, 4, '#a87848'); R(x, 0, 3, 5, 1, '#6a4a28'); R(x, 5, 2, 3, 6, '#c8a878'); R(x, 4, 1, 5, 1, '#6a4a28'); P(x, 2, 6, '#f8d060'); P(x, 6, 4, '#f8d060'); }
    else if (k === 'cab') { R(x, 0, 5, 9, 1, '#6a4a28'); R(x, 1, 6, 1, 3, '#4a3018'); R(x, 7, 6, 1, 3, '#4a3018'); R(x, 2, 3, 4, 2, '#f0ece0'); R(x, 6, 1, 1, 4, '#e8c040'); P(x, 6, 0, '#f8a020'); }
    else if (k === 'map') { R(x, 0, 1, 9, 7, '#d8c898'); R(x, 2, 2, 3, 3, '#5a8a3a'); R(x, 5, 4, 3, 3, '#3a6aa8'); R(x, 0, 1, 9, 1, '#8a6a3a'); }
    else if (k === 'otter') { R(x, 1, 3, 7, 3, '#5a3a20'); R(x, 0, 4, 2, 2, '#7a5a38'); R(x, 7, 2, 2, 2, '#7a5a38'); P(x, 8, 2, '#000'); R(x, 2, 6, 1, 2, '#3a2010'); R(x, 6, 6, 1, 2, '#3a2010'); }
    else if (k === 'fire') { R(x, 3, 1, 3, 2, '#f8e050'); R(x, 2, 3, 5, 3, '#f89020'); R(x, 1, 5, 7, 3, '#e03010'); R(x, 4, 4, 1, 3, '#f8e050'); }
    else if (k === 'need') { R(x, 1, 1, 3, 3, '#40c040'); R(x, 5, 1, 3, 3, '#e8c040'); R(x, 1, 5, 3, 3, '#e04020'); R(x, 5, 5, 3, 3, '#40c040'); }
    else if (k === 'ship') { R(x, 1, 6, 7, 2, '#6a4a28'); R(x, 4, 0, 1, 6, '#3a2a1a'); R(x, 2, 1, 2, 4, '#f0ece0'); R(x, 5, 2, 2, 3, '#f0ece0'); }
    else if (k === 'brozh') { R(x, 0, 4, 4, 1, '#c02020'); R(x, 0, 3, 1, 3, '#c02020'); R(x, 5, 4, 4, 1, '#f0f0f0'); R(x, 8, 3, 1, 3, '#2040c0'); P(x, 4, 4, '#888'); }
    else if (k === 'atk') { for (let i = 0; i < 6; i++) P(x, 6 - i, 1 + i, i < 5 ? '#e8ecf4' : '#8a6a3a'); for (let i = 0; i < 4; i++) P(x, 7 - i, 2 + i, '#9aa4b4'); R(x, 0, 5, 4, 1, '#c8a040'); P(x, 1, 7, '#8a6a3a'); P(x, 0, 8, '#c8a040'); }
    else if (k === 'def') { R(x, 1, 1, 7, 4, '#8a6a3a'); R(x, 2, 5, 5, 2, '#8a6a3a'); P(x, 4, 7, '#8a6a3a'); R(x, 2, 2, 5, 3, '#c8a060'); R(x, 3, 5, 3, 1, '#c8a060'); R(x, 4, 2, 1, 4, '#f0e0a0'); }
    else if (k === 'flour') { R(x, 2, 1, 5, 7, '#e8e0c8'); R(x, 2, 1, 5, 1, '#8a7a5a'); R(x, 3, 4, 3, 1, '#8a7a5a'); }
    return ART.outline(c, '#000');
  });
}
/* круг пути: серебряный ободок заполняется по мере очков (0–12), цифр нет */
function ring(k, v) {
  return ART.memo(`ring${k}${v}`, () => {
    const [c, x] = ART.cv(9, 9), col = DATA.PATHS[k].col, n = clamp(Math.round(v), 0, 12);
    const pts = []; for (let i = 0; i < 12; i++) { const a = -Math.PI / 2 + i * Math.PI / 6; pts.push([Math.round(4 + Math.cos(a) * 3.6), Math.round(4 + Math.sin(a) * 3.6)]); }
    pts.forEach(([a, b], i) => ART.P(x, a, b, i < n ? '#e8e8f0' : '#4a4a58'));
    ART.R(x, 3, 3, 3, 3, col); if (n >= 12) { ART.R(x, 2, 3, 5, 3, col); ART.R(x, 3, 2, 3, 5, col); }
    return ART.outline(c, '#000');
  });
}
const arrow = (now, was, inv) => { if (was === undefined || now === was) return null; const up = now > was, good = inv ? !up : up; return el('span', { cls: 'arr', st: { color: good ? '#58d858' : '#ff6050' } }, up ? '▲' : '▼'); };

/* ---------- раскладка: целочисленный масштаб, шрифт VGA ложится на целые пиксели ---------- */
function pickScale(w, hh) {
  const dpr = window.devicePixelRatio || 1, Wd = w * dpr, Hd = hh * dpr, FS = 10.4;
  const coarse = S.touch || matchMedia('(pointer:coarse)').matches;
  const big = !!S.big, minVW = big ? 360 : 400, tgt = big ? clamp(Math.floor(hh / 4.4), 165, 200) : clamp(Math.floor(hh / 3.4), 180, 250);
  for (const minCss of coarse ? [14, 11, 0] : [0]) {
    let best = null;
    for (let k = 1; k <= 16; k++) {
      if (16 * k / dpr < minCss) continue;
      const m0 = 16 * k / FS, ms = [m0];
      for (const mi of [Math.floor(m0), Math.ceil(m0)]) if (mi >= 1 && 16 * k / mi >= 9.4 && 16 * k / mi <= 11.4) ms.push(mi);
      for (const m of ms) {
        const VH = Math.floor(Hd / m), VW = Math.floor(Wd / m);
        if (VH < 165 || VH > 262 || VW < minVW) continue;
        const fs = 16 * k / m, cost = Math.abs(VH - tgt) / tgt + (Number.isInteger(m) ? 0 : .12) + Math.abs(fs - FS) / FS * .5;
        if (!best || cost < best.cost) best = { k, m, VH, VW, fs, cost };
      }
    }
    if (best) return best;
  }
  let VH = clamp(Math.floor(hh / 3.4), 165, 250), s = hh / VH, VW = Math.floor(w / s);
  if (VW < minVW) { VW = minVW; s = w / VW; VH = Math.max(150, Math.floor(hh / s)); }
  const m = s * dpr, k = Math.max(1, Math.round(FS * m / 16));
  return { k, m, VH, VW, fs: 16 * k / m };
}
function fit() {
  const w = innerWidth, hh = innerHeight, dpr = window.devicePixelRatio || 1;
  const { k, m, VH, VW, fs } = pickScale(w, hh), s = m / dpr;
  S.VW = VW; S.VH = VH; S.s = s; S.m = m; S.fs = fs;
  R0.style.width = VW + 'px'; R0.style.height = VH + 'px'; R0.style.transform = `scale(${s})`;
  R0.style.setProperty('--fs', fs + 'px');
  R0.style.setProperty('--fsb', 16 * Math.round(k * 1.4) / m + 'px');
  R0.style.setProperty('--fsd', 16 * 2 * k / m + 'px');
  S.mapW = VW - SIDE; S.mapH = VH - TOP;
  MC.width = S.mapW; MC.height = S.mapH; MC.style.width = S.mapW + 'px'; MC.style.height = S.mapH + 'px';
  MX.imageSmoothingEnabled = false;
  $('stat').style.width = S.mapW + 'px'; $('zb').style.left = (S.mapW - $('zb').offsetWidth - 4) + 'px';
  Object.assign($('labels').style, { width: S.mapW + 'px', height: S.mapH + 'px' });
  S.mmH = clamp(Math.floor((VH - 150) / 2) * 2, 36, 60); MINI.height = S.mmH; MINI.style.height = S.mmH + 'px';
  clampCam(); S.drawn = '';
  const portrait = hh > w && (S.touch || matchMedia('(pointer:coarse)').matches);
  $('rot').style.display = portrait ? 'flex' : 'none';
  if (S.ov && S.ov.refit) S.ov.refit();
}
function clampCam() { const vw = S.mapW / S.zoom, vh = S.mapH / S.zoom; S.cam.x = clamp(Math.round(S.cam.x), 0, Math.max(0, MW * 16 - vw)); S.cam.y = clamp(Math.round(S.cam.y), 0, Math.max(0, MH * 16 - vh)); }
function centerOn(x, y) { S.cam.x = x * 16 + 8 - S.mapW / S.zoom / 2; S.cam.y = y * 16 + 8 - S.mapH / S.zoom / 2; clampCam(); }
function ensureVis(x, y) { const vw = S.mapW / S.zoom, vh = S.mapH / S.zoom, px = x * 16, py = y * 16; if (px < S.cam.x + 8 || px > S.cam.x + vw - 24 || py < S.cam.y + 8 || py > S.cam.y + vh - 24) centerOn(x, y); }
function setZoom(z, ax, ay) { if (z === S.zoom) return; ax = ax ?? S.mapW / 2; ay = ay ?? S.mapH / 2; const wx = S.cam.x + ax / S.zoom, wy = S.cam.y + ay / S.zoom; S.zoom = z; S.cam.x = wx - ax / z; S.cam.y = wy - ay / z; clampCam(); }

function buildMain() {
  R0 = $('root');
  const menus = el('div', 'menus');
  for (const m of ['Игра', 'Город', 'Кабинет']) menus.append(el('div', { cls: 'mi', on: ev => menuClick(m, ev.currentTarget) }, m));
  menus.prepend(pic(LOGO.crest(), 13, 11, 'tcr'));
  R0.append(el('div', { id: 'top', cls: 'wood' }, menus, el('div', { id: 'ind' })));
  MC = el('canvas', { id: 'map', cls: 'px' }); MX = MC.getContext('2d'); R0.append(MC);
  R0.append(el('div', { id: 'labels' }), el('div', { id: 'stat' }));
  const fsb = btn('', fullscreen, 'sq fsq', false, 'Полный экран'); fsb.append(pic(icon('full'), 9, 9));
  R0.append(el('div', { id: 'zb' }, btn('+', () => setZoom(2), 'sq'), btn('−', () => setZoom(1), 'sq'), fsb));
  R0.append(el('div', { id: 'toast' }), el('div', { id: 'tip' }));
  MINI = el('canvas', { id: 'mini', cls: 'px', width: 72, height: 44 }); MNX = MINI.getContext('2d');
  MINI.addEventListener('click', ev => { const r = MINI.getBoundingClientRect(); centerOn(Math.floor((ev.clientX - r.left) / r.width * MW), Math.floor((ev.clientY - r.top) / r.height * MH)); });
  R0.append(el('div', { id: 'side', cls: 'wood' }, el('div', { id: 'minif' }, MINI), el('div', { id: 'info', cls: 'scroll' }), el('div', { id: 'acts' }), el('div', { id: 'nav' }), el('div', { id: 'endw' })));
  R0.append(el('div', { id: 'ov' }), el('div', { id: 'dlgs' }), el('div', { id: 'menu' }), el('div', { id: 'crt' }));
  for (const k of ['wood', 'dark', 'parch', 'blue']) R0.style.setProperty('--' + k, `url(${ART.tex(k)})`);
  R0.style.setProperty('--ros', `url(${LOGO.rosette().toDataURL()})`);
  { const fr = A2f('frame9', 1); if (fr) R0.style.setProperty('--frame', `url(${fr.toDataURL()})`); }
  applyCrt(); LOGO.favicon();
  bindInput();
}

/* ---------- меню ---------- */
function menuItems(m) {
  if (m === 'Игра') return [['Новая игра', () => dlg({ title: 'Новая игра', por: 'prikaz', text: 'Бросить эту летопись и начать новую? Всё, что сделано после последней зимовки, пропадёт: игра сама сохраняется только зимой.', opts: [{ n: 'Да, новая игра', fn: openTitle }, { n: 'Отмена' }] })], ['Сохранить', () => slotDlg('save')], ['Загрузить', () => slotDlg('load')], [isFull() ? 'Выйти из полного экрана' : 'Полный экран', fullscreen], [`Звук: ${S.snd ? 'вкл' : 'выкл'}`, () => { S.snd = !S.snd; prefSave(); auUnlock(); }], [`Музыка: ${S.mus ? 'вкл' : 'выкл'}`, () => { S.mus = !S.mus; prefSave(); musicNow(); }], [`Крупный текст: ${S.big ? 'вкл' : 'выкл'}`, () => { S.big = !S.big; prefSave(); fit(); }], [`Точные цифры: ${S.acct ? 'вкл' : 'выкл'}`, () => { S.acct = !S.acct; prefSave(); refresh(); if (S.ov && S.ov.redraw) S.ov.redraw(); toast(S.acct ? 'Конторщик будет называть точные числа' : 'Конторщик будет говорить словами', 70); }], [`Экран: ${S.crt ? 'ЭЛТ' : 'чистый'}`, () => { S.crt = !S.crt; prefSave(); applyCrt(); }], ['Колониопедия', () => openPed()], ['Как играть', help]];
  return null;
}
function menuClick(m, node) {
  if (!G || S.scr !== 'map') return;
  const M = $('menu');
  if (M.dataset.m === m && M.style.display === 'block') return closeMenu();
  const it = menuItems(m);
  if (!it) { closeMenu(); sfx('tab'); if (m === 'Город') openCity(); else openCabinet(); return; }
  M.innerHTML = ''; M.dataset.m = m;
  for (const [n, f] of it) M.append(btn(n, () => { closeMenu(); f(); }, 'mn'));
  M.style.left = node.offsetLeft + 'px'; M.style.display = 'block';
}
function closeMenu() { const M = $('menu'); if (M) { M.style.display = 'none'; M.dataset.m = ''; } }
const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
function fullscreen() {
  const D = document, d = D.documentElement;
  if (isFull()) { const ex = D.exitFullscreen || D.webkitExitFullscreen; if (ex) Promise.resolve(ex.call(D)).catch(() => {}); return; }
  const rq = d.requestFullscreen || d.webkitRequestFullscreen, ios = /iPhone|iPod/.test(navigator.userAgent);
  const fail = () => toast(ios ? 'На iPhone: откройте игру в Safari → «Поделиться» → «На экран Домой» — она запустится на весь экран.' : 'Браузер не дал полный экран: откройте игру в отдельной вкладке браузера.', 110);
  if (!rq) return fail();
  try { Promise.resolve(rq.call(d, { navigationUI: 'hide' })).then(() => { try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) { /* нет */ } }).catch(fail); } catch (e) { fail(); }
}
for (const ev of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(ev, () => setTimeout(() => { fit(); if (S.scr === 'title') openTitle(); }, 120));

/* ---------- верхняя панель: год и сезон, казна с прогнозом, еда до весны, порядок, доверие, круги путей ---------- */
function showTip(node, text) {
  const t = $('tip'); t.textContent = text; t.style.display = 'block';
  const r = node.getBoundingClientRect(), rr = R0.getBoundingClientRect(), x = (r.left - rr.left) / S.s;
  t.style.left = Math.max(2, Math.min(S.VW - t.offsetWidth - 2, Math.round(x + r.width / S.s / 2 - t.offsetWidth / 2))) + 'px';
  S.tipT = 70;
}
function hideTip() { const t = $('tip'); if (t) t.style.display = 'none'; S.tipK = null; }
function tipItem(k, tipFn, fn, ...ch) {
  const n = el('div', { cls: 'ii ' + k }, ...ch);
  n.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { S.tipK = k; showTip(n, tipFn()); } });
  n.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') hideTip(); });
  n.addEventListener('click', ev => {
    ev.stopPropagation();
    const touch = S.touch || matchMedia('(pointer:coarse)').matches;
    if (touch && S.tipK !== k) { S.tipK = k; showTip(n, tipFn() + ' Коснитесь ещё раз — подробности.'); sfx('blip'); return; }
    hideTip(); sfx('click'); fn();
  });
  return n;
}
/* шкала из делений вместо числа: n из max, цвет по уровню */
function gauge(n, max, col) { const w = el('span', 'gz'); for (let i = 0; i < max; i++) w.append(el('i', i < n ? { st: { background: col } } : null)); return w; }
function topBar() {
  const ind = $('ind'); ind.innerHTML = '';
  if (!G) return;
  const it = (k, ic, body, fn, tip) => { const n = tipItem(k, tip, fn, pic(icon(ic), 9, 9), ...[].concat(body)); ind.append(n); return n; };
  const tx = (t, col) => el('span', { st: { color: col } }, t);
  const P0 = G.prevT || {}, fc = forecast();
  it('yr', 'year', tx(String(G.year), '#f0ece0'), () => report('log'), () => `Лето ${G.year} года, навигация открыта: стройте, торгуйте, шлите партии на промысел. Когда всё сделано — «Зимовать»: год закроется, и на стол ляжет почта. ${G.mode === 'short' ? 'Летопись ведётся до 1867 года.' : 'Летопись ведётся до 1930 года.'}`);
  const g = it('gold', 'coin', tx(fmtN(G.gold), G.gold < 0 ? '#ff7060' : '#f8e050'), () => report('fin'), () => `В казне ${rublW(G.gold)}. К весне, по счёту конторщика, ${deltaWord(fc.net)}: продажи дадут ${fmtN(fc.sales)}${fc.pend ? (fc.pend >= fc.sales ? ', но эти деньги ещё в пути' : `, из них ${fmtN(fc.pend)} ещё в пути`) : ''}; лавка принесёт ${fmtN(fc.shop)}, на содержание уйдёт ${fmtN(fc.upk)}${fc.div ? `, пайщикам отойдёт ${fmtN(fc.div)}` : ''}. В долг Правление поверит до ${rublW(-credit())}.`);
  g.append(el('span', { cls: 'fcst', st: { color: fc.net >= 0 ? '#8ae08a' : '#ff8a70' } }, sgn(fc.net)));
  const mo = foodMonths(), fs = scaleOf('food', mo), fcol = mo >= 6 ? '#70d060' : mo >= 3 ? '#f8c040' : '#ff6050';
  it('food', 'food', [gauge(Math.ceil(mo / 2), 6, fcol), S.acct ? tx(`${mo}м`, fcol) : ''], () => report('food'), () => `Еда: ${fs[1]}, хватит ${foodUntil(mo)}. ${fs[2]} Хлеб сам не приходит — его заказывают на рынках и возят суда.`);
  if (G.alt && G.year >= 1905) {
    const B = G.brozh; it('brozh', 'brozh', tx(`${Math.round(B.L)}/${Math.round(B.R)}`, Math.max(B.L, B.R) >= 60 ? '#ff6050' : '#f0ece0'), () => report('order'), () => `Брожение: к Советам тянет на ${Math.round(B.L)}, к контрреволюции — на ${Math.round(B.R)} из ста. Чем дальше любая стрелка от середины, тем ближе взрыв. Порядок: ${orderWord(G.order)}.`);
  } else {
    const os = scaleOf('order', G.order);
    it('ord', 'order', [gauge(clamp(Math.ceil(G.order / 20), 0, 5), 5, lvlCol(G.order)), S.acct ? tx(String(G.order), lvlCol(G.order)) : ''], () => report('order'), () => `Порядок: ${os[1]}${P0.order !== undefined && orderWord(P0.order) !== os[1] ? ` (год назад — ${orderWord(P0.order)})` : ''}. ${os[2]}`);
    const a = arrow(G.order, P0.order); if (a) ind.lastChild.append(a);
  }
  const ts = scaleOf('trust', G.trust);
  it('tr', 'trust', [gauge(clamp(Math.ceil(G.trust / 20), 0, 5), 5, lvlCol(G.trust)), S.acct ? tx(String(G.trust), lvlCol(G.trust)) : ''], () => openPeter(), () => `Петербург: ${ts[1]}. ${ts[2]} Это общее мнение ведомств — у каждого своё, загляните в «Петербург».`);
  { const a = arrow(G.trust, P0.trust); if (a) ind.lastChild.append(a); }
  if (G.year >= 1914 && G.alt) it('fl', 'flour', tx(`${flourPrice()}`, '#f0ece0'), () => report('fin'), () => `Мешок муки стоит ${flourPrice()} руб., а в тринадцатом году стоил шесть. Так выглядит война, если смотреть из лавки.`);
  const pr = el('div', { cls: 'ii rings' });
  for (const k of DATA.PKEYS) pr.append(pic(ring(k, G.paths[k]), 9, 9));
  const lead = pathLead();
  ind.append(tipItem('paths', () => `Пять путей колонии — пять ответов на вопрос, чем ей быть. ${lead && G.paths[lead] ? `Дальше всех зашёл путь «${DATA.PATHS[lead].n}».` : 'Пока ни один путь не выбран.'} Круг заполняется с каждым указом; полный круг открывает финальный указ.${S.acct ? ' ' + DATA.PKEYS.map(k => `${DATA.PATHS[k].n} ${G.paths[k]}/12`).join(', ') + '.' : ''}`, () => openBook(), ...pr.childNodes));
}
const needsOrders = u => u.o === 'P' && u.loc === 'map' && !u.on && u.mv > 0 && !u.sentry && u.skipY !== G.year && !u.goto && !(u.t === 'baid' && MAP.gr[idx(u.x, u.y)]);

/* ---------- боковая панель ---------- */
function sidePanel() {
  const info = $('info'), acts = $('acts'), endw = $('endw'), nav = $('nav');
  info.innerHTML = ''; acts.innerHTML = ''; endw.innerHTML = ''; nav.innerHTML = '';
  if (!G) return;
  const u = selU();
  const A = (l, f, why) => acts.append(btn(l, f, 'sm', !!why, why || ''));
  if (!u || u.loc !== 'map') {
    const left = G.units.filter(needsOrders).length;
    info.append(el('div', 'dim', left ? `${left === 1 ? 'Один отряд ждёт' : cnt(left, 'отряд ждёт', 'отряда ждут', 'отрядов ждут')} приказа. Коснитесь его на карте.`.replace(/^./, c => c.toUpperCase()) : 'Все при деле. Когда закончите с городом и почтой — можно зимовать.'));
    if (S.info) info.append(el('div', 'tinfo', tileInfo(S.info[0], S.info[1])));
    const out = shipsOut(); if (out.length) info.append(el('div', 'dim', `В рейсе: ${out.map(v => v.n.split(' →')[0]).join(', ')}`));
    if (left) A('Следующий', () => autoNext(true));
  } else {
    const ut = UT(u);
    info.append(el('div', 'uh', pic(unitImg(u), 16, 16), el('div', null, el('div', 'b1', u.nm || ut.n), u.nm ? el('div', 'dim', ut.s) : '')));
    if (!ut.civ) { const pw = (ic, n) => { const w = el('span', 'pw5'); for (let i = 0; i < Math.min(6, n); i++) w.append(pic(icon(ic), 9, 9)); return w; }; info.append(el('div', { cls: 'urow', title: `${scaleOf('might', ut.a + ut.d)[1]}${S.acct ? `: удар ${ut.a}, стойкость ${ut.d}` : ''}` }, pw('atk', ut.a), pw('def', ut.d))); }
    else info.append(el('div', 'dim', 'Люди мирные: в бой не пойдут.'));
    info.append(el('div', 'row', 'Ход: ', mvDots(u), u.goto ? ' в пути' : ''));
    const i = idx(u.x, u.y), g = MAP.gr[i];
    if (u.t === 'baid') {
      if (g) { const gr = G.gr[g]; info.append(el('div', 'good', `${DATA.GROUNDS[g].n}: зверя ${stockWord(gr.S)} ${stockArrow(g)}`), el('div', 'dim', gr.cl > G.year ? `Угодье заповедано до ${gr.cl} года: партия простоит зря.` : `Партия на месте. Осенью вернётся со шкурами${u.last ? ` (в прошлый раз — ${u.last})` : ''}.`)); if (S.acct) info.append(el('div', 'dim', `запас ${Math.round(gr.S)} из 100`)); }
      else info.append(el('div', 'hint', 'Ведите партию к угодью: это прибрежная вода с подписью на карте.'));
    }
    if (MAP.ter[i] && !ut.ship) info.append(el('div', 'dim', T[MAP.ter[i]].n + (MAP.riv[i] ? ', река' : '')));
    const st = [u.vet && 'бывалые', u.hp < 2 && 'потрёпаны', u.fort && 'за частоколом'].filter(Boolean); if (st.length) info.append(el('div', 'dim', st.join(', ').replace(/^./, c => c.toUpperCase()) + '.'));
    if (u.on) { const sh = byId(u.on); info.append(el('div', 'dim', `Плывут на судне (${UT(sh).s.toLowerCase()}). Коснитесь берега рядом — сойдут.`)); }
    if (ut.ship) {
      const box = el('div', 'cargo', el('div', 'dim', `В трюм войдёт ${(ut.cap || 0) * HOLD} мест груза${aboard(u).length ? `. На борту: ${cnt(aboard(u).length, 'отряд', 'отряда', 'отрядов')}` : ''}.`));
      for (const a of aboard(u)) box.append(el('div', { cls: 'chip ck', on: () => select(a, true) }, pic(unitImg(a), 12, 12), UT(a).s));
      info.append(box);
      if (portOf(u)) A('В рейс', () => openMarkets(null, u.id)); else info.append(el('div', 'hint', 'В торговый рейс судно уходит от своей пристани.'));
    }
    const oth = unitsAt(u.x, u.y).filter(o => o.o === 'P' && o !== u);
    if (oth.length) { const box = el('div', 'cargo', el('div', 'dim', 'Здесь же:')); for (const a of oth) box.append(el('div', { cls: 'chip ck', on: () => select(a, true) }, pic(unitImg(a), 12, 12), UT(a).s)); info.append(box); }
    const s = settAt(u.x, u.y);
    if (s && s.o === 'P' && G.C[s.id]) A('Город', () => openCity(s));
    if (u.t === 'artel' && !u.on && !s) for (const k of ['red', 'odn', 'art']) { const w = foundWhy(u, k); A(POSTK[k][0].split(' ')[0], () => { const r = foundPost(u, k); if (typeof r === 'string') toast(r); else { sfx('fanfare'); toast(`Срубили и обжили: ${r.n}`, 60); autoNext(); } refresh(); }, w); }
    if (!ut.ship && !u.on && !ut.civ && u.mv > 0) A('Укрепить', () => { u.fort = 1; u.sentry = 1; u.mv = 0; autoNext(); });
    if (u.sentry) A('Подъём', () => { u.sentry = 0; refresh(); });
    if (u.goto) A('Стоп', () => { u.goto = null; refresh(); });
    A('Пропуск', () => { u.skipY = G.year; autoNext(); });
  }
  const nb = (ic, t, f) => { const b = btn('', f, 'sm navb', false, t); b.append(pic(icon(ic), 9, 9), el('span', null, t)); nav.append(b); };
  nb('city', 'Город', () => openCity());
  nb('cab', 'Кабинет', () => openCabinet());
  const ross = G.setts.find(q => q.k === 'ross' && !q.dead); if (ross && G.C[ross.id]) { const b = btn('Росс ▼', () => openCity(ross), 'sm navb', false, 'Колония Росс в Калифорнии'); nav.append(b); }
  const mw = mailWait(), mn = mailNew(), mb = btn('', () => openMail(), 'mailb' + (mw ? ' wait' : ''), false, 'Почта правителя');
  mb.append(pic(icon('mail'), 9, 9)); if (mw || mn) mb.append(el('span', null, String(mw || mn)));
  const free = G.units.some(needsOrders) || S.moving;
  const wb = btn('', () => endTurn(), 'end' + (free ? '' : ' blink')); wb.append(pic(icon('snow'), 9, 9), el('span', null, ' Зимовать'));
  endw.append(mb, wb);
  const fc = forecast(), left = Math.round(G.gold + fc.net), mo = foodMonths();
  endw.parentNode.querySelector('#fline') || null;
  const fl = $('fline') || el('div', { id: 'fline' }); fl.textContent = fcLine(mo, left); $('side').insertBefore(fl, endw);
}
/* одна строка прогноза перед зимовкой: приказчик говорит словами */
function fcLine(mo, left) {
  const FF = TX.FORECAST || {}, F = FF[mo < 3 ? 'hunger' : left < 0 ? 'debt' : mo < 6 ? 'thin' : 'good'];
  const t = Array.isArray(F) && F.length ? fmt(pickT(F, G.year), { 'сумма': fmtN(Math.round(left / 50) * 50), 'мес': String(mo) }) : `Приказчик: ${mo >= 6 ? 'доживём до весны' : mo >= 3 ? 'до весны дотянем на урезанных пайках' : 'до весны еды не хватит'}, в сундуке останется рублей ${fmtN(Math.round(left / 50) * 50)}.`;
  return t;
}
function refresh() { if (!G) return; topBar(); sidePanel(); }

/* ---------- карта ---------- */
function visMap() {
  const v = new Uint8Array(MW * MH);
  const mark = (x, y, r) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (inb(x + i, y + j)) v[idx(x + i, y + j)] = 1; };
  for (const u of G.units) if (u.o === 'P' && u.loc === 'map') mark(u.x, u.y, sight(u) + 1);
  for (const s of playerSetts()) if (!s.off) mark(s.x, s.y, 2);
  return v;
}
function tileInfo(x, y) {
  if (!inb(x, y)) return '';
  const i = idx(x, y); if (!G.seen[i]) return 'Земля неведомая';
  const t = MAP.ter[i], L = [t ? T[t].n : (MAP.high[i] ? 'Открытое море' : 'Прибрежные воды')];
  if (t && MAP.riv[i]) L.push('река');
  const g = MAP.gr[i]; if (g) L.push(`угодье «${DATA.GROUNDS[g].n}»: ${g === 'pri' ? 'котика' : 'калана'} ${stockWord(G.gr[g].S)} ${stockArrow(g)}`);
  const s = settAt(x, y); if (s) L.push(`${s.n} (${ownerName(s.o)})`);
  else if (MAP.own && MAP.own[i]) L.push('земли: ' + ownerName(MAP.own[i]));
  const us = unitsAt(x, y).filter(u => u.o !== 'P'); if (us.length && S.vis && S.vis[i]) L.push(us.map(u => `${UT(u).s} (${ownerName(u.o)})`).join(', '));
  return L.join(' · ');
}
/* туман — как на старых картах: бумага с штрихом, а не чёрная заливка */
function fogTile(v) {
  return ART.memo('fog' + v, () => {
    const [c, x] = ART.cv(16, 16), R = ART.R, h = ART.hash;
    R(x, 0, 0, 16, 16, '#e4d6ae');
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const r = h(i + v * 16, j, 91); if (r < .08) ART.P(x, i, j, '#cfbd92'); else if (r > .96) ART.P(x, i, j, '#efe4c4'); }
    for (let k = v % 4; k < 32; k += 4) for (let i = 0; i < 16; i++) { const j = k - i; if (j >= 0 && j < 16 && (i & 1)) ART.P(x, i, j, '#d4c49c'); }
    return c;
  });
}
const GRC = {}; // центры угодий для подписей
const GRSH = { aleut: 'Алеуты', shum: 'Шумагины', kod: 'Кадьяк', ken: 'Кенай', yak: 'Якутат', sit: 'Ситха', pri: 'Прибыловы', cal: 'Росс' };
function groundCenters() {
  if (GRC.done) return GRC;
  const acc = {};
  for (let i = 0; i < MW * MH; i++) { const g = MAP.gr[i]; if (!g) continue; const a = acc[g] || (acc[g] = [0, 0, 0]); a[0] += i % MW; a[1] += (i / MW) | 0; a[2]++; }
  for (const g in acc) { let best = null, bd = 1e9; const cx = acc[g][0] / acc[g][2], cy = acc[g][1] / acc[g][2]; for (let i = 0; i < MW * MH; i++) if (MAP.gr[i] === g) { const d = (i % MW - cx) ** 2 + (((i / MW) | 0) - cy) ** 2; if (d < bd) { bd = d; best = [i % MW, (i / MW) | 0]; } } GRC[g] = best; }
  GRC.done = 1; return GRC;
}
function drawMap() {
  S.drawn = camKey();
  const x = MX, Z = S.zoom, W = S.mapW, H = S.mapH, TS = 16 * Z, cx = S.cam.x, cy = S.cam.y, f = S.f;
  x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
  const sw = Math.min(W / Z, MW * 16 - cx), sh = Math.min(H / Z, MH * 16 - cy);
  x.drawImage(MAP.base, cx, cy, sw, sh, 0, 0, sw * Z, sh * Z);
  const t0x = Math.floor(cx / 16), t0y = Math.floor(cy / 16), t1x = Math.min(MW - 1, Math.floor((cx + W / Z) / 16)), t1y = Math.min(MH - 1, Math.floor((cy + H / Z) / 16));
  const SX = tx => tx * TS - cx * Z, SY = ty => ty * TS - cy * Z;
  S.vis = visMap();
  // блики и льдины на воде, мягкая кайма земель народов
  for (let ty = t0y; ty <= t1y; ty++) for (let tx = t0x; tx <= t1x; tx++) {
    const i = idx(tx, ty); if (!G.seen[i]) continue;
    if (!MAP.ter[i]) { if (ART.hash(tx, ty, f >> 2) < .08) { x.fillStyle = '#a8bcd0'; x.fillRect(SX(tx) + ((ART.hash(tx, ty, 77) * 11) | 0) * Z, SY(ty) + ((ART.hash(tx, ty, 78) * 14) | 0) * Z, 3 * Z, Z); } continue; }
    const o = MAP.own[i]; if (!o) continue;
    x.fillStyle = o === 'P' ? '#e8e8f0' : ownerCol(o);
    for (const [dx, dy] of D4) {
      const a = tx + dx, b = ty + dy; if (!inb(a, b) || !MAP.ter[idx(a, b)] || MAP.own[idx(a, b)] === o) continue;
      for (let k = (f >> 3) & 1; k < 16; k += 3) { const px = dx === 1 ? 15 : dx === -1 ? 0 : k, py = dy === 1 ? 15 : dy === -1 ? 0 : k; x.fillRect(SX(tx) + px * Z, SY(ty) + py * Z, Z, Z); }
    }
  }
  // жизнь на карте: киты в открытом море и тени облаков, плывущие с запада
  for (let k = 0; k < 3; k++) {
    const ph = (f + k * 173) % 300; if (ph > 44) continue;
    const seed = Math.floor((f + k * 173) / 300) * 7 + k, wx = Math.floor(ART.hash(seed, 1, 9) * MW), wy = Math.floor(ART.hash(seed, 2, 9) * MH), wi = idx(wx, wy);
    if (MAP.ter[wi] || !MAP.high[wi] || !G.seen[wi] || wx < t0x || wx > t1x || wy < t0y || wy > t1y) continue;
    const X = SX(wx) + 5 * Z, Y = SY(wy) + 9 * Z;
    x.fillStyle = '#16202e'; x.fillRect(X, Y, 6 * Z, 2 * Z); x.fillRect(X + Z, Y - Z, 4 * Z, Z); x.fillStyle = '#3a4c62'; x.fillRect(X + Z, Y - Z, 2 * Z, Z);
    if (ph > 30) { x.fillStyle = '#16202e'; x.fillRect(X + 6 * Z, Y - 2 * Z, Z, 2 * Z); x.fillRect(X + 5 * Z, Y - 3 * Z, 3 * Z, Z); }
    else if (ph < 22) { x.fillStyle = '#e4eef8'; const h = ph < 8 ? 1 + (ph >> 1) : ph < 14 ? 5 : 5 - ((ph - 14) >> 1); for (let j = 0; j < h; j++) x.fillRect(X + (2 + (j > 2 ? (j & 1 ? -1 : 1) : 0)) * Z, Y - (2 + j) * Z, Z, Z); }
    x.fillStyle = '#9ab4cc'; x.fillRect(X - 2 * Z, Y + 2 * Z, 3 * Z, Z); x.fillRect(X + 6 * Z, Y + 2 * Z, 2 * Z, Z);
  }
  {
    const cl = ART.memo('cloudsh', () => { const [c, g] = ART.cv(112, 48); g.fillStyle = 'rgba(8,14,32,.3)'; for (let j = 0; j < 48; j++) for (let i = 0; i < 112; i++) { const d = ((i - 56) / 56) ** 2 + ((j - 24) / 24) ** 2 + (ART.hash(i >> 3, j >> 3, 5) - .5) * .7; if (d < .95 && (d < .55 ? ((i + j) & 1) : ((i & 1) && (j & 1)))) g.fillRect(i, j, 1, 1); } return c; });
    for (let k = 0; k < 3; k++) { const wx = ((f * (.3 + k * .11) + k * 470) % (MW * 16 + 240)) - 120, wy = (k * 263 + 70) % (MH * 16 - 40); x.drawImage(cl, Math.round((wx - cx) * Z), Math.round((wy - cy) * Z), 112 * Z, 48 * Z); }
  }
  // поселения и дым из труб
  for (const s of G.setts) {
    if (s.dead || s.off || s.x < t0x - 1 || s.x > t1x + 1 || s.y < t0y - 1 || s.y > t1y + 1 || !G.seen[idx(s.x, s.y)]) continue;
    x.drawImage(settImg(s), SX(s.x), SY(s.y), TS, TS);
    if (s.o === 'P' && (s.k === 'cap' || s.k === 'kon')) { const sm = A2f('smoke', (f >> 2) + s.id); if (sm) x.drawImage(sm, SX(s.x) + 3 * Z, SY(s.y) - 7 * Z, 6 * Z, 10 * Z); }
  }
  // отряды
  const byT = new Map();
  for (const u of G.units) {
    if (u.loc !== 'map' || u.on || u.x < t0x - 1 || u.x > t1x + 1 || u.y < t0y - 1 || u.y > t1y + 1) continue;
    const i = idx(u.x, u.y); if (!G.seen[i] || (u.o !== 'P' && !S.vis[i])) continue;
    if (!byT.has(i)) byT.set(i, []); byT.get(i).push(u);
  }
  const sel = selU();
  for (const [i, list] of byT) {
    list.sort((a, b) => (UT(b).ship ? 1 : 0) - (UT(a).ship ? 1 : 0) || (a === sel ? 1 : b === sel ? -1 : 0));
    const land = list.filter(u => !UT(u).ship), ships = list.filter(u => UT(u).ship);
    const draw = (u, off) => {
      if (u === sel && (f & 7) >= 6 && !S.moving) return;
      let px = u.x, py = u.y;
      if (u.anim) { const p = Math.min(1, (u.anim.t + 1) / 3); px = u.anim.fx + (u.x - u.anim.fx) * p; py = u.anim.fy + (u.y - u.anim.fy) * p; }
      const X = Math.round(px * TS - cx * Z) - off * Z, Y = Math.round(py * TS - cy * Z) - off * Z;
      x.drawImage(unitImg(u), X, Y, TS, TS);
      // флотилия байдарок вдоль берега: вёсла в такт
      if (u.t === 'baid') { const bk = A2f('baidarka', (f >> 1) + u.id); if (bk) x.drawImage(bk, X + 1 * Z, Y + 15 * Z, 14 * Z, 6 * Z); }
      if (u.hp < 2) { x.fillStyle = '#e02818'; x.fillRect(X + 2 * Z, Y + 2 * Z, 4 * Z, Z); }
      if (u.vet) { x.fillStyle = '#f8e050'; x.fillRect(X + 12 * Z, Y + 2 * Z, Z, Z); x.fillRect(X + 11 * Z, Y + 3 * Z, 3 * Z, Z); }
      if (u.fort) { x.fillStyle = '#5a3a1a'; for (let k = 1; k < 15; k += 3) x.fillRect(X + k * Z, Y + 12 * Z, Z * 2, 3 * Z); }
    };
    ships.forEach((u, k) => draw(u, Math.min(k, 2)));
    const n = land.length; land.forEach((u, k) => draw(u, Math.min(n - 1 - k, 2) * 2));
    if (land.length > 1) { const u = land[land.length - 1], t = ART.text(String(land.length), '#fff', '#000', 8); x.drawImage(t, SX(u.x) + TS - t.width + 1, SY(u.y) + TS - t.height + 2); }
  }
  // подписи
  const lbl = [];
  const cs = {};
  for (let i = 0; i < MAP.own.length; i++) { const o = MAP.own[i]; if (!o || o === 'P' || !PW[o] || !G.seen[i]) continue; const c = cs[o] || (cs[o] = [0, 0, 0]); c[0] += i % MW; c[1] += Math.floor(i / MW); c[2]++; }
  for (const o in cs) {
    const c = cs[o]; if (c[2] < 4 || !G.pw[o] || !G.pw[o].act) continue;
    const ax = c[0] / c[2], ay = c[1] / c[2]; if (ax < t0x - 2 || ax > t1x + 2 || ay < t0y - 1 || ay > t1y + 1) continue;
    const near = G.setts.some(s => !s.dead && Math.abs(s.x - ax) < 1.5 && Math.abs(s.y - ay) < 1);
    lbl.push({ t: PW[o].n.toUpperCase().split('').join(' '), x: Math.round(SX(ax) + TS / 2), y: Math.round(SY(ay) + (near ? TS * 1.3 : TS * .2)), c: ART.sh(ownerCol(o), 1.35), cls: 'reg' });
  }
  if (Z >= 1) for (const r of RIVERS) {
    const p = r.p[Math.floor(r.p.length * .45)]; if (!p || !inb(p[0], p[1]) || !G.seen[idx(p[0], p[1])] || p[0] < t0x - 2 || p[0] > t1x + 2 || p[1] < t0y || p[1] > t1y) continue;
    lbl.push({ t: r.n, x: Math.round(SX(p[0]) + TS / 2), y: Math.round(SY(p[1]) + TS * .55), c: '#b8d4f0', cls: 'riv' });
  }
  // угодья: словами и стрелкой, точное число — в режиме бухгалтера
  const GC = groundCenters();
  for (const g in DATA.GROUNDS) {
    const p = GC[g]; if (!p || p[0] < t0x - 2 || p[0] > t1x + 2 || p[1] < t0y || p[1] > t1y || !G.seen[idx(p[0], p[1])]) continue;
    const gr = G.gr[g], cl = gr.cl > G.year;
    const gn = GRSH[g] || DATA.GROUNDS[g].n; lbl.push({ t: cl ? `${gn}: заповедано` : `${gn}: ${g === 'pri' ? 'котика' : 'калана'} ${stockWord(gr.S)} ${stockArrow(g)}${S.acct ? ' ' + Math.round(gr.S) : ''}`, x: Math.round(SX(p[0]) + TS / 2), y: Math.round(SY(p[1]) + TS * .2), c: cl ? '#a8e0a8' : gr.S >= 40 ? '#e8f0ff' : gr.S >= 15 ? '#f8d878' : '#c0b0a0', cls: 'grd' });
  }
  for (const s of G.setts) {
    if (s.dead || s.off || s.x < t0x - 2 || s.x > t1x + 2 || s.y < t0y - 1 || s.y > t1y + 1 || !G.seen[idx(s.x, s.y)]) continue;
    lbl.push({ t: s.n, x: Math.round(SX(s.x) + TS / 2), y: SY(s.y) + TS - 4, c: s.o === 'P' ? '#f8f0d0' : ART.sh(ownerCol(s.o), 1.15) });
  }
  // путь
  const pv = S.prev;
  if (pv && pv.path) {
    pv.path.forEach(([a, b], k) => {
      const last = k === pv.path.length - 1, X = SX(a) + TS / 2, Y = SY(b) + TS / 2;
      if (last && pv.act) { x.fillStyle = '#000'; x.fillRect(X - 4, Y - 4, 9, 9); x.fillStyle = '#e83020'; for (let q = -3; q <= 3; q++) { x.fillRect(X + q, Y + q, 1, 1); x.fillRect(X + q, Y - q, 1, 1); } return; }
      const c = pv.yrs[k] ? '#f8e050' : '#ffffff'; x.fillStyle = '#000'; x.fillRect(X - 2, Y - 2, 4, 4); x.fillStyle = c; x.fillRect(X - 1, Y - 1, 2, 2);
      if (last && pv.yrs[k]) lbl.push({ t: `${pv.yrs[k] + 1} г.`, x: X + 10, y: Y - 10, c: '#f8e050', cls: 'pl' });
    });
  } else if (pv && pv.bad) { const X = SX(pv.tx) + TS / 2, Y = SY(pv.ty) + TS / 2; x.fillStyle = '#e83020'; for (let q = -3; q <= 3; q++) { x.fillRect(X + q, Y + q, 1, 1); x.fillRect(X + q, Y - q, 1, 1); } }
  // туман: старая бумага с «Землёй неведомой»
  let fogN = 0, fx0 = 0, fy0 = 0;
  for (let ty = t0y; ty <= t1y; ty++) for (let tx = t0x; tx <= t1x; tx++) {
    const i = idx(tx, ty), X = SX(tx), Y = SY(ty);
    if (!G.seen[i]) { x.drawImage(fogTile((tx * 7 + ty * 3) & 3), X, Y, TS, TS); if (MAP.ter[i]) { fogN++; fx0 += tx; fy0 += ty; } continue; }
    x.fillStyle = '#b8a47a';
    for (const [dx, dy] of D4) {
      const a = tx + dx, b = ty + dy; if (!inb(a, b) || G.seen[idx(a, b)]) continue;
      for (let k = 0; k < 16; k++) for (let d = 0; d < 3; d++) if ((k + d) & 1 || d === 0) { const px = dx === 1 ? 15 - d : dx === -1 ? d : k, py = dy === 1 ? 15 - d : dy === -1 ? d : k; x.fillRect(X + px * Z, Y + py * Z, Z, Z); }
    }
  }
  if (fogN > 12) lbl.push({ t: 'Земля неведомая', x: Math.round(SX(fx0 / fogN) + TS / 2), y: Math.round(SY(fy0 / fogN)), c: '#6a4a20', cls: 'terra' });
  // картуш — по размеру надписи, чтобы текст не вылезал за рамку на любом шрифте
  lbl.push({ t: `Русская Америка, ${G.year}`, x: 26, y: H - 22, c: '#3a2008', cls: 'cart', fixed: 1 });
  setLabels(declutter(lbl));
  const rose = A2f('compass') ? ART.memo('rose', () => ART2.compass()) : null;
  if (rose) x.drawImage(rose, 3, H - rose.height - 12);
  // рамки
  const fr = (tx, ty, c1, c2) => { const X = SX(tx), Y = SY(ty); for (let k = 0; k < TS; k++) { const c = ((k >> 1) + (f >> 1)) & 1 ? c1 : c2; x.fillStyle = c; x.fillRect(X + k, Y, 1, 1); x.fillRect(X + k, Y + TS - 1, 1, 1); x.fillRect(X, Y + k, 1, 1); x.fillRect(X + TS - 1, Y + k, 1, 1); } };
  if (sel && sel.loc === 'map') fr(sel.x, sel.y, '#ffffff', '#000000');
  if (S.pend) fr(S.pend[0], S.pend[1], '#f8e050', '#000000');
  else if (S.hover && !S.touch) { const [a, b] = S.hover; x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(SX(a), SY(b), TS, 1); x.fillRect(SX(a), SY(b) + TS - 1, TS, 1); x.fillRect(SX(a), SY(b), 1, TS); x.fillRect(SX(a) + TS - 1, SY(b), 1, TS); }
}
const MCOL = ['#22344a', '#8a9a6a', '#7a9a4a', '#244a2c', '#3a5a34', '#5a6a4a', '#6a6a52', '#8a8a8a', '#d8e4ec', '#6a5a5a'];
function drawMini() {
  const x = MNX;
  for (let y = 0; y < MH; y++) for (let X = 0; X < MW; X++) { const i = idx(X, y); x.fillStyle = !G.seen[i] ? '#b8a478' : MAP.ter[i] ? MCOL[MAP.ter[i]] : MAP.dist[i] <= 1 ? '#3a5a7a' : MCOL[0]; x.fillRect(X, y, 1, 1); }
  for (const s of G.setts) if (!s.dead && !s.off && G.seen[idx(s.x, s.y)]) { x.fillStyle = s.o === 'P' ? '#fff' : ownerCol(s.o); x.fillRect(s.x, s.y, 1, 1); }
  for (const u of G.units) if (u.o === 'P' && u.loc === 'map' && !u.on) { x.fillStyle = (S.f & 4) ? '#fff' : '#f8e050'; x.fillRect(u.x, u.y, 1, 1); }
  const vx = S.cam.x / 16, vy = S.cam.y / 16, vw = S.mapW / S.zoom / 16, vh = S.mapH / S.zoom / 16;
  x.strokeStyle = '#fff'; x.lineWidth = 1; x.strokeRect(Math.round(vx) + .5, Math.round(vy) + .5, Math.max(2, Math.round(vw) - 1), Math.max(2, Math.round(vh) - 1));
}
const LBL = [];
/* подписи не налезают друг на друга: важные ставим первыми, остальные пропускаем, если место занято */
const LPRI = { cart: 0, pl: 0, '': 1, grd: 2, riv: 3, reg: 4, terra: 5 };
function declutter(list) {
  const fs = S.fs || 10, out = [], box = [];
  const sorted = list.map((l, i) => [l, i]).sort((a, b) => (LPRI[a[0].cls || ''] ?? 3) - (LPRI[b[0].cls || ''] ?? 3) || a[1] - b[1]);
  for (let [l] of sorted) {
    const w = l.t.length * fs * (l.cls === 'terra' ? .62 : .5) + 4, h = fs + 2, x0 = l.fixed || l.cls === 'pl' ? l.x : l.x - w / 2;
    const hit = r => box.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]);
    let placed = null;
    const tries = l.fixed || l.cls === 'pl' ? [[0, 0]] : l.cls === 'grd' ? [[0, 0], [0, h], [0, -h], [0, 2 * h], [w * .6, 0], [-w * .6, 0], [w * .6, h], [-w * .6, h], [0, 3 * h]] : [[0, 0]];
    for (const [dx, dy] of tries) { const r = [x0 + dx, l.y + dy, x0 + dx + w, l.y + dy + h]; if (l.fixed || l.cls === 'pl' || !hit(r)) { placed = r; if (dx || dy) l = Object.assign({}, l, { x: l.x + dx, y: l.y + dy }); break; } }
    if (!placed) continue;
    box.push(placed); out.push(l);
  }
  return out;
}
function setLabels(list) {
  const L = $('labels');
  while (LBL.length < list.length) { const e = document.createElement('span'); L.append(e); LBL.push(e); }
  LBL.forEach((e, i) => {
    const it = list[i];
    if (!it) { if (e._k) { e._k = ''; e.style.display = 'none'; } return; }
    const k = it.t + '|' + it.x + '|' + it.y + '|' + it.c + '|' + (it.cls || '');
    if (e._k === k) return;
    e._k = k; e.textContent = it.t; e.className = it.cls || ''; e.style.cssText = `display:block;left:${it.x}px;top:${it.y}px;color:${it.c}`;
  });
}

/* ---------- цикл: анимация 16 кадров/с, прокрутка карты — каждый кадр экрана ---------- */
let acc = 0, prevT = 0;
const mapShown = () => G && S.scr === 'map' && (!S.ov || S.ov.kind === 'none');
function loop(t) {
  requestAnimationFrame(loop);
  if (!prevT) prevT = t;
  acc += Math.min(250, t - prevT); prevT = t;
  if (acc >= 62.5) { acc = Math.min(acc - 62.5, 62.5); try { tick(); } catch (e) { console.error(e); } return; }
  try { if (mapShown() && S.drawn !== camKey()) { drawMap(); drawMini(); } } catch (e) { console.error(e); }
}
const camKey = () => S.cam.x + ',' + S.cam.y + ',' + S.zoom + ',' + S.mapW + 'x' + S.mapH;
function tick() {
  S.f++;
  if (G) for (const u of G.units) if (u.anim) { u.anim.t++; if (u.anim.t >= 3) delete u.anim; }
  if (S.moving && S.f % 3 === 0) stepMoving();
  if (mapShown()) { drawMap(); if (S.f % 4 === 0) drawMini(); } else if (LBL.length && S.f % 8 === 0) setLabels([]);
  if (S.ov && S.ov.tick) S.ov.tick();
  if (S.toastT > 0 && --S.toastT === 0) $('toast').style.display = 'none';
  if (S.tipT > 0 && --S.tipT === 0) hideTip();
}

/* ---------- ввод: левая — выбрать, правая — назад, колесо — масштаб, пробел — «Зимовать», Esc — закрыть окно ---------- */
function bindInput() {
  const ptrs = new Map(); let drag = null, pinch = null;
  const tileAt = e => { const r = MC.getBoundingClientRect(), vx = (e.clientX - r.left) * S.mapW / r.width, vy = (e.clientY - r.top) * S.mapH / r.height; return [Math.floor((vx / S.zoom + S.cam.x) / 16), Math.floor((vy / S.zoom + S.cam.y) / 16), vx, vy]; };
  MC.addEventListener('pointerdown', e => {
    closeMenu(); S.touch = e.pointerType !== 'mouse';
    if (e.button === 2) return;
    try { MC.setPointerCapture(e.pointerId); } catch (er) { /* нет */ }
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 1) drag = { x: e.clientX, y: e.clientY, cx: S.cam.x, cy: S.cam.y, moved: false, t: Date.now() };
    else if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1 }; drag = null; }
  });
  MC.addEventListener('pointermove', e => {
    if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && ptrs.size === 2) {
      const [a, b] = [...ptrs.values()], r = Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, rc = MC.getBoundingClientRect(), mx = ((a.x + b.x) / 2 - rc.left) * S.mapW / rc.width, my = ((a.y + b.y) / 2 - rc.top) * S.mapH / rc.height;
      if (r > 1.3 && S.zoom === 1) { setZoom(2, mx, my); pinch.d *= 1.3; } else if (r < .77 && S.zoom === 2) { setZoom(1, mx, my); pinch.d *= .77; }
      return;
    }
    if (drag) {
      const dx = (e.clientX - drag.x) / S.s, dy = (e.clientY - drag.y) / S.s;
      if (!drag.moved && Math.hypot(dx, dy) > 5) drag.moved = true;
      if (drag.moved) { S.cam.x = drag.cx - dx / S.zoom; S.cam.y = drag.cy - dy / S.zoom; clampCam(); }
    } else if (e.pointerType === 'mouse' && G) {
      const [tx, ty] = tileAt(e);
      if (!S.hover || S.hover[0] !== tx || S.hover[1] !== ty) { S.hover = [tx, ty]; $('stat').textContent = tileInfo(tx, ty); const u = selU(); S.prev = u && !S.moving && inb(tx, ty) && (tx !== u.x || ty !== u.y) ? prevPath(u, tx, ty) : null; }
    }
  });
  const up = e => {
    ptrs.delete(e.pointerId);
    if (pinch) { if (!ptrs.size) pinch = null; drag = null; return; }
    if (drag && !drag.moved && G && !S.cur) { const [tx, ty] = tileAt(e); if (e.pointerType !== 'mouse' && Date.now() - drag.t > 550) longPress(tx, ty); else tapTile(tx, ty, e.pointerType !== 'mouse'); }
    drag = null;
  };
  MC.addEventListener('pointerup', up);
  MC.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); drag = null; pinch = null; });
  MC.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { S.hover = null; if (!S.pend) S.prev = null; } });
  MC.addEventListener('contextmenu', e => { e.preventDefault(); S.pend = null; S.prev = null; if (G) { G.sel = 0; refresh(); } });
  MC.addEventListener('wheel', e => { e.preventDefault(); const [, , vx, vy] = tileAt(e); setZoom(e.deltaY < 0 ? 2 : 1, vx, vy); }, { passive: false });
  R0.addEventListener('contextmenu', e => { if (e.target === MC) return; e.preventDefault(); if (S.cur) return; if (S.ov && S.ov.back) S.ov.back(); else if (S.ov && S.ov.kind !== 'title' && S.ov.kind !== 'epi') closeOv(); });
  addEventListener('keydown', e => {
    if (!G) return;
    if (e.key === 'Escape') { if (S.cur) return; if (S.ov && S.ov.kind !== 'title' && S.ov.kind !== 'epi') { if (S.ov.back) S.ov.back(); else closeOv(); return; } S.pend = null; S.prev = null; closeMenu(); return; }
    if (S.scr !== 'map' || S.cur || S.ov) return;
    const K = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], Home: [-1, -1], PageUp: [1, -1], End: [-1, 1], PageDown: [1, 1], 8: [0, -1], 2: [0, 1], 4: [-1, 0], 6: [1, 0], 7: [-1, -1], 9: [1, -1], 1: [-1, 1], 3: [1, 1] };
    const d = K[e.key];
    if (d) { e.preventDefault(); keyStep(d[0], d[1]); return; }
    const u = selU();
    if (e.key === ' ') { e.preventDefault(); endTurn(); }
    else if (e.key === 'Enter' || e.key === 'n' || e.key === 'т') { e.preventDefault(); if (u) { u.skipY = G.year; autoNext(); } else autoNext(true); }
    else if ((e.key === 'f' || e.key === 'а') && u && !UT(u).ship && !UT(u).civ) { u.fort = 1; u.sentry = 1; u.mv = 0; autoNext(); }
    else if (e.key === 'c' || e.key === 'с') { if (u) centerOn(u.x, u.y); }
    else if (e.key === 'g' || e.key === 'п') openCity();
    else if (e.key === 'k' || e.key === 'л') openCabinet();
    else if (e.key === '+' || e.key === '=') setZoom(2);
    else if (e.key === '-') setZoom(1);
  });
  addEventListener('resize', fit);
  addEventListener('orientationchange', () => setTimeout(fit, 200));
  R0.addEventListener('pointerdown', e => { S.touch = e.pointerType !== 'mouse'; if (!e.target.closest('#menu') && !e.target.closest('.mi')) closeMenu(); if (!e.target.closest('.ii')) hideTip(); });
}
/* долгое нажатие заменяет наведение: что за клетка */
function longPress(x, y) { if (!inb(x, y)) return; S.info = [x, y]; $('stat').textContent = tileInfo(x, y); toast(tileInfo(x, y), 80); sfx('blip'); refresh(); }

/* ---------- приказы ---------- */
function select(u, keep) { if (!u) return; G.sel = u.id; S.pend = null; S.prev = null; if (u.loc === 'map' && !keep) ensureVis(u.x, u.y); refresh(); }
function autoNext(force) {
  const c = selU();
  if (!force && c && needsOrders(c)) return refresh();
  const list = G.units.filter(needsOrders).filter(u => u !== c || !force);
  if (!list.length) { G.sel = 0; S.prev = null; refresh(); return; }
  if (c) list.sort((a, b) => cheb(a.x, a.y, c.x, c.y) - cheb(b.x, b.y, c.x, c.y));
  select(list[0]);
}
function prevPath(u, tx, ty) {
  const p = findPath(u, tx, ty);
  if (!p) return { tx, ty, bad: 1 };
  const full = UT(u).m * 3; let mv = u.mv, t = 0, px = u.x, py = u.y; const yrs = [];
  for (const [x, y] of p) { const c = u.on && !UT(u).ship && px === u.x && py === u.y ? full : stepCost(u, px, py, x, y); if (mv < c && mv < full) { t++; mv = full; } mv = Math.max(0, mv - c); yrs.push(t); px = x; py = y; }
  return { tx, ty, path: p, yrs, act: interactable(u, tx, ty) };
}
const interactable = (u, x, y) => { const s = settAt(x, y); return (s && s.o !== u.o) || unitsAt(x, y).some(o => o.o !== u.o); };
function tapTile(x, y, touch) {
  if (!inb(x, y)) return;
  S.info = [x, y]; $('stat').textContent = tileInfo(x, y);
  const u = selU(), s = settAt(x, y), mine = unitsAt(x, y).filter(o => o.o === 'P');
  if (u && u.loc === 'map' && u.x === x && u.y === y) {
    if (s && s.o === 'P' && G.C[s.id]) return openCity(s);
    if (mine.length > 1) { const i = mine.indexOf(u); return select(mine[(i + 1) % mine.length], true); }
    if (u.on) return select(byId(u.on), true);
    return refresh();
  }
  const near = u && u.loc === 'map' && cheb(u.x, u.y, x, y) === 1;
  if (mine.length && !(near && !UT(u).ship && boardable(u, x, y))) { const best = mine.find(o => needsOrders(o) && !UT(o).ship) || mine.find(needsOrders) || mine[0]; return select(best, true); }
  if (!u || u.loc !== 'map') {
    if (s && s.o === 'P' && G.C[s.id]) return openCity(s);
    if (s && s.o === 'P') return toast(`${s.n}: ${{ odn: 'одиночка — торговец в селении, без сетки', art: 'сезонный промысловый стан', red: 'редут' }[s.k] || 'пост'}`, 60);
    if (s && isNat(s.o) && G.pw[s.o].met) return openPeoples(s.o);
    return refresh();
  }
  if (S.moving) return;
  if (near) {
    if (interactable(u, x, y)) return interact(u, x, y);
    if (UT(u).ship && MAP.ter[idx(x, y)] && !(s && s.o === 'P')) return aboard(u).length ? disembarkAll(u, x, y) : toast('Судно не ходит по суше. Пассажиров нет.');
  }
  if (touch && !near && !(S.pend && S.pend[0] === x && S.pend[1] === y)) { S.pend = [x, y]; S.prev = prevPath(u, x, y); toast(S.prev.bad ? 'Туда не пройти' : 'Коснитесь ещё раз — идти', 30); return; }
  S.pend = null;
  goTo(u, x, y);
}
function goTo(u, x, y) {
  const p = findPath(u, x, y);
  if (!p) { S.prev = null; return toast('Туда не пройти'); }
  if (u.mv <= 0) { u.goto = [x, y]; S.prev = null; toast(`${UT(u).s}: выступит в следующем году`); return autoNext(); }
  u.sentry = 0; u.goto = null; S.prev = null;
  S.moving = { id: u.id, path: p, i: 0, tx: x, ty: y };
  refresh();
}
function stepMoving() {
  const m = S.moving, u = byId(m.id);
  if (!u || u.loc !== 'map') { S.moving = null; return refresh(); }
  if (m.i >= m.path.length) { S.moving = null; u.goto = null; updateMet(); if (u.mv <= 0) autoNext(); else refresh(); return; }
  const [nx, ny] = m.path[m.i], last = m.i === m.path.length - 1;
  if (interactable(u, nx, ny)) { S.moving = null; if (last && cheb(u.x, u.y, nx, ny) === 1) interact(u, nx, ny); else toast('Путь перекрыт'); return refresh(); }
  if (!stepUnit(u, nx, ny)) { S.moving = null; u.goto = [m.tx, m.ty]; toast(`${UT(u).s}: продолжит путь в следующем году`); updateMet(); return autoNext(); }
  m.i++; ensureVis(u.x, u.y); updateMet();
  if (u.o === 'P' && !UT(u).ship) { const s = settAt(u.x, u.y); if (s && s.o === 'P') { S.moving = null; u.goto = null; refresh(); if (u.mv <= 0) autoNext(); return; } }
  if (m.i % 2 === 0) refresh();
}
function keyStep(dx, dy) {
  const u = selU(); if (!u || u.loc !== 'map' || S.moving) return;
  const x = u.x + dx, y = u.y + dy; if (!inb(x, y)) return;
  if (interactable(u, x, y)) return interact(u, x, y);
  const s = settAt(x, y);
  if (UT(u).ship && MAP.ter[idx(x, y)] && !(s && s.o === 'P')) return aboard(u).length ? disembarkAll(u, x, y) : toast('Судно не ходит по суше');
  if (!stepUnit(u, x, y)) return toast(u.mv <= 0 ? 'Ходов больше нет' : 'Туда нельзя');
  sfx('blip'); ensureVis(u.x, u.y); updateMet(); refresh();
  if (u.mv <= 0) autoNext();
}
function disembarkAll(sh, x, y) {
  const ps = aboard(sh).filter(a => a.mv > 0);
  if (!ps.length) return toast('Пассажиры высадятся в следующем году');
  for (const a of ps) stepUnit(a, x, y);
  updateMet(); sfx('blip'); toast(`Высадка: ${ps.length}`); select(ps[0]);
}
function interact(u, x, y) {
  const s = settAt(x, y), oth = unitsAt(x, y).filter(o => o.o !== 'P'), ut = UT(u);
  const tgt = oth.length ? oth[0].o : s ? s.o : null;
  if (isFor(tgt)) return toast(`${ownerName(tgt)}: с державами мир — проход закрыт`);
  if (u.mv <= 0) return toast('Ходов больше нет');
  if (!isNat(tgt)) return;
  if (ut.ship) return toast('Суда не воюют на суше');
  if (s && !oth.length) {
    if (ut.civ || u.t === 'baid') return visit(u, s);
    return dlg({ title: s.n, por: PW[s.o].por, text: `${ut.s} стоит у селения ${s.n}. Это земля народа ${PW[s.o].n}; между вами сейчас ${DATA.RELN[relLvl(G.pw[s.o].rel)].toLowerCase()}. С чем идти к воротам?`, opts: [{ n: 'С миром и подарками', fn: () => visit(u, s) }, { n: 'С ружьями', sub: 'это война, и её будут помнить внуки', fn: () => attackDlg(u, x, y) }, { n: 'Не подходить' }] });
  }
  if (ut.civ) return toast('Мирный отряд не может атаковать');
  attackDlg(u, x, y);
}
function visit(u, s) {
  const k = s.o, p = G.pw[k]; u.mv = 0; const first = !p.met; p.met = 1;
  let txt = `${s.n}, земля народа ${PW[k].n}. Старейшины выходят навстречу и ведут ваших людей к огню.`;
  if (!p.vis[s.id]) {
    p.vis[s.id] = 1;
    if (u.t === 'exp' || u.t === 'tolm') { if (rnd() < .5) { reveal(s.x, s.y, 5); txt += ' Старики чертят угольком на шкуре реки и перевалы — на вашей карте прибавилось берегов.'; } else { relAdd(k, 6); txt += ' Говорили долго, ели из одного котла. Расстались теплее, чем встретились.'; } }
    else { relAdd(k, 2); txt += ' Поменялись табаком и юколой, разошлись миром.'; }
  } else txt += ' Вас здесь уже знают в лицо.';
  updateMet(); refresh();
  const meet = typeof audById === 'function' && !audState().seen['meet_' + k] && audById('meet_' + k);
  dlg({ title: s.n, por: PW[k].por, text: txt + (meet ? '<br>Старший тойон готов говорить с вами сам.' : ''), opts: [meet ? { n: 'Говорить с тойоном', fn: () => openAud('meet_' + k, { k }) } : { n: 'Договариваться', sub: 'народы и договорённости', fn: () => openPeoples(k) }, { n: 'Идти дальше', fn: () => autoNext() }] });
  if (first) G.log.push(`${G.year}: первая встреча — ${PW[k].n}`);
}
/* шансы словами: «Шансы скверные (31%)» */
const ODDS0 = [[.8, 'превосходные', 'Сомнём их. Только прикажите.'], [.6, 'хорошие', 'Дело верное, если порох не отсырел.'], [.45, 'равные', 'Как кости лягут.'], [.25, 'скверные', 'Потеряем людей. Подумайте ещё.'], [0, 'безнадёжные', 'Это не бой, это похороны.']];
function oddsLabel(p) {
  let L = ODDS0;
  const T0 = TX.ODDS; if (Array.isArray(T0) && T0.length) L = T0.map(o => Array.isArray(o) ? o : [o.p ?? 0, o.n || '', o.say || '']).sort((a, b) => b[0] - a[0]);
  const r = L.find(o => p >= (o[0] > 1 ? o[0] / 100 : o[0])) || L[L.length - 1];
  return { n: r[1], say: Array.isArray(r[2]) ? r[2][Math.floor(p * 97) % r[2].length] : r[2] };
}
function attackDlg(u, x, y) {
  const s = settAt(x, y), defs = unitsAt(x, y).filter(o => o.o !== u.o), d = bestDef(defs, u, x, y), o = odds(u, d, x, y), tgt = d ? d.o : s.o;
  const nmT = d ? `${UT(d).s} (${ownerName(d.o)})` : `${s.n} (${ownerName(s.o)})`, ol = oddsLabel(o.p);
  let warn = '';
  if (isNat(tgt)) { if (G.pw[tgt].rel >= 20) warn += `<br><span class=bad>Первый выстрел — и ${PW[tgt].n} станут врагами. Такое не забывают поколениями.</span>`; if (s && !d) warn += '<br><span class=bad>В селении женщины и дети. Сожжёте — об этом напишут ревизоры и будут помнить, когда про меха все забудут.</span>'; }
  dlg({ title: 'Атака', por: 'officer', text: `${UT(u).s} против: ${nmT}.<br>Командир прикидывает: <b>шансы ${ol.n}</b>${S.acct ? ` (${Math.round(o.p * 100)}%)` : ''}.<br><i class=say>«${ol.say}»</i>` + (S.acct ? `<br><span class=dim>сила ${o.A.toFixed(1)} против ${o.D.toFixed(1)}<br>${o.ml.map(m => '· ' + m).join('<br>')}</span>` : '') + warn,
    opts: [{ n: 'В атаку!', sub: 'назад дороги не будет', fn: () => { const r = doAttack(u, x, y); sfx(r.win ? 'win' : 'lose'); updateMet(); dlg({ title: r.win ? 'Поле за нами' : 'Отбиты', por: 'officer', text: r.msg + (G.yr.dead && G.yr.dead.length ? `<br><span class=dim>Погибли: ${G.yr.dead.slice(-3).join(', ')}</span>` : ''), opts: [{ n: 'Дальше', fn: () => autoNext() }] }); } }, { n: 'Отставить' }] });
}
function runGotos() {
  for (const u of G.units.filter(u => u.o === 'P' && u.goto && u.loc === 'map')) {
    const [tx, ty] = u.goto, p = findPath(u, tx, ty); if (!p) { u.goto = null; continue; }
    for (let i = 0; i < p.length; i++) { const [nx, ny] = p[i]; if (interactable(u, nx, ny)) { u.goto = null; break; } if (!stepUnit(u, nx, ny)) break; if (u.x === tx && u.y === ty) u.goto = null; }
  }
  updateMet();
}

/* ---------- диалоги ---------- */
function dlg(o) { S.q.push(o); if (!S.cur) nextDlg(); }
function nextDlg() {
  const D = $('dlgs'); D.innerHTML = ''; S.cur = null;
  if (!S.q.length) { D.style.display = 'none'; const a = S.after.splice(0); a.forEach(f => f()); refresh(); return; }
  const o = S.q.shift(); S.cur = o; D.style.display = 'flex'; D.classList.toggle('onmap', S.scr === 'map' && !S.ov);
  const head = el('div', 'dt', o.title || '');
  const body = el('div', 'db scroll');
  if (o.img) body.append(el('div', 'pf', pic(o.img, o.imgW || o.img.width, o.imgH || o.img.height)));
  else if (o.por) body.append(el('div', 'pf', pic(por(o.por), 40, 48)));
  body.append(el('div', { cls: 'dx', html: o.text || '' }));
  const ops = el('div', 'dops');
  for (const op of (o.opts || [{ n: 'Понятно' }])) {
    const b = btn('', () => { S.cur = null; if (op.fn) op.fn(); if (!S.cur) nextDlg(); }, 'opt', !!op.dis, op.dis ? (op.why || 'Сейчас недоступно') : '');
    b.append(el('span', 'on', op.n)); if (op.sub) b.append(el('span', 'sub', op.sub)); if (op.dis && op.why) b.append(el('span', 'sub why', op.why));
    ops.append(b);
  }
  D.append(el('div', 'dlg' + (o.wide ? ' wide' : ''), head, body, ops));
  const more = () => body.classList.toggle('more', body.scrollHeight - body.clientHeight - body.scrollTop > 4);
  body.addEventListener('scroll', more); requestAnimationFrame(more);
  sfx(o.ev ? 'page' : 'blip');
}

/* ---------- ход года: зимовка ---------- */
function endTurn(force) {
  if (!G || S.cur || S.moving || G.over) return;
  const w = mailWait();
  if (w && !force) return dlg({ title: 'Письма без ответа', por: 'prikaz', text: `На столе ${w === 1 ? 'лежит письмо' : `лежат ${cnt(w, 'письмо', 'письма', 'писем')}`} без ответа. Уйдёте зимовать — секретарь ответит сам: вежливо, уклончиво и не так, как ответили бы вы. Адресаты такое замечают.`, opts: [{ n: 'Сесть за почту', fn: () => openMail(G.mail.findIndex(m => m.wait && !m.done)) }, { n: 'Пусть пишет секретарь', sub: 'зимовать сейчас', fn: () => endTurn(true) }, { n: 'Ещё подумаю' }] });
  closeMenu(); S.pend = null; S.prev = null;
  winterScene(() => {
    closeOv();
    const R = winter();
    applyEra(true);
    buildMail(R);
    if (R.over) { G.over = R.over; return gameOver(R.over); }
    openMail(0); sfx('bell');
    for (const m of G.mail.filter(m => m.urg && !m.done)) urgentOpen(m);
    UI.after(postYear);
    if (!S.cur) { const a = S.after.splice(0); a.forEach(f => f()); }
    refresh();
  });
}
/* казначей вместо системной строки «Не хватает денег» */
function poorTxt(need) { const L = TX.POOR || ['Казначей разводит руками: в сундуке {есть} {деньги}, а вы просите {нужно}. Кредит Правления — до {кредит}.']; return fmt(pickT(L, need + (G ? G.year : 0)), { 'есть': String(Math.max(0, Math.round(G ? G.gold : 0))), 'нужно': String(need), 'кредит': String(G ? credit() : -500) }); }
function postYear() {
  runGotos();
  save(true);
  const c = selU(); if (!c || !needsOrders(c)) autoNext(true); else refresh();
}

/* ---------- сохранение: три ячейки + автосохранение после каждой зимовки ---------- */
const SLOT = n => 'imperialism-ra-s' + n, SLOTM = n => 'imperialism-ra-m' + n;
function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
function slotMeta(n) { try { const m = JSON.parse(lsGet(SLOTM(n)) || 'null'); return m && lsGet(SLOT(n)) ? m : null; } catch (e) { return null; } }
function save(auto, n) {
  n = auto ? 0 : n || 1;
  const ok = lsSet(SLOT(n), serialize()) && lsSet(SLOTM(n), JSON.stringify({ y: G.year, mode: G.mode, t: Date.now(), gov: G.gov ? G.gov.name : '', gold: Math.round(G.gold) }));
  if (!auto) toast(ok ? `Летопись записана в тетрадь ${n}` : 'Записать не удалось: в браузере нет места');
  return ok;
}
function slotLabel(n) {
  const m = slotMeta(n); if (!m) return n ? `Тетрадь ${n}: чистая` : 'Зимняя запись: пока нет';
  const d = new Date(m.t), dd = `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  return `${n ? 'Тетрадь ' + n : 'Зимняя запись'}: ${m.y} год${m.gov ? ', ' + m.gov : ''} · ${dd}`;
}
const latestSlot = () => [0, 1, 2, 3].filter(slotMeta).sort((a, b) => slotMeta(b).t - slotMeta(a).t)[0];
const hasSave = () => latestSlot() !== undefined;
function load(n) { if (n === undefined) n = latestSlot(); if (n === undefined) return false; const s = lsGet(SLOT(n)); if (!s) return false; try { deserialize(s); return true; } catch (e) { console.error(e); return false; } }
function slotDlg(mode) {
  const opts = (mode === 'save' ? [1, 2, 3] : [0, 1, 2, 3]).map(n => ({ n: slotLabel(n), dis: mode === 'load' && !slotMeta(n), why: 'Пусто', fn: () => { if (mode === 'save') save(false, n); else if (load(n)) enterMap(); else toast('Сохранение повреждено или от старой версии'); } }));
  dlg({ title: mode === 'save' ? 'Сохранить игру' : 'Загрузить игру', por: 'prikaz', text: mode === 'save' ? 'В какую тетрадь записать летопись? Сама игра сохраняется после каждой зимовки.' : 'Какую летопись продолжить?', opts: [...opts, { n: 'Отмена' }] });
}
function prefSave() { lsSet(PREF, JSON.stringify({ snd: S.snd, mus: S.mus, big: S.big, acct: S.acct, crt: S.crt, seen: S.seen || {} })); }
function applyCrt() { if (R0) R0.classList.toggle('crt', !!S.crt); }
function prefLoad() { try { const p = JSON.parse(lsGet(PREF) || '{}'); if ('snd' in p) S.snd = p.snd; S.mus = 'mus' in p ? p.mus : true; S.big = !!p.big; S.acct = !!p.acct; S.crt = !!p.crt; S.seen = p.seen || {}; } catch (e) { S.mus = true; S.seen = {}; } }
const MUSN = { title: 'menu', city: 'city', book: 'book', markets: 'market', cab: 'cabinet', peter: 'peter', mail: 'cabinet', peoples: 'map', manor: 'cabinet', ped: 'book', winter: 'winter' };
function musicNow() {
  if (!HAS_AU()) return;
  try { AUDIO.setMusic && AUDIO.setMusic(!!S.mus); } catch (e) { /* нет */ }
  if (!S.mus) return;
  const ov = S.ov && S.ov.kind, war = G && G.pw && Object.values(G.pw).some(p => p.act && p.rel < 20);
  if (ov === 'aud' || ov === 'epi') return;
  music(ov === 'title' || S.scr === 'title' ? 'menu' : ov && MUSN[ov] ? MUSN[ov] : war ? 'war' : 'map');
}
function startGame(mode) {
  newGame(mode); S.q = []; S.after = []; S.moving = null; S.pend = null; S.prev = null; S.era = undefined;
  G.seals = sealsMax();
  closeOv(); S.scr = 'map'; applyEra(false);
  const s = capital(); if (s) centerOn(s.x, s.y);
  sfx('fanfare');
  G.wn = { y: G.year, evs: yearEvents(), news: yearNews(), disc: [], urg: urgentScan(), exp: [], pets: [], dem: [], anger: [] };
  buildMail(G.wn, true);
  const P = TX.PROLOGUE || {};
  dlg({ title: P.t || 'Лето 1799 года', img: A2f('epi', 'city', 160, 96) || null, imgW: 80, imgH: 48, por: 'baranov', wide: 1, text: fmt(P.x || 'Кадьяк, Павловская гавань. Вы — главный правитель Русской Америки.') + (P.how ? '<div class=howto>' + P.how.map(h => `<div>· ${h}</div>`).join('') + '</div>' : ''), opts: [{ n: P.go || 'За работу' }] });
  S.seen = S.seen || {}; S.seen.h_map = 1;
  refresh(); fit();
}
function enterMap() {
  closeOv(); S.scr = 'map'; S.moving = null; S.era = undefined; applyEra(false);
  if (G.over) return gameOver(G.over);
  const u = selU(), s = capital();
  if (u && u.loc === 'map') centerOn(u.x, u.y); else if (s) centerOn(s.x, s.y);
  refresh(); fit();
}
