'use strict';
/* Полноэкранные окна: город, кабинет, рынки, народы, Петербург, доклады, смена правителя, открытия. */
function openOv(kind, build) {
  closeMenu(); const o = $('ov'); o.innerHTML = ''; o.style.display = 'block';
  S.ov = { kind }; build(o, S.ov); musicNow();
}
function closeOv() { const o = $('ov'); if (!o) return; o.innerHTML = ''; o.style.display = 'none'; S.ov = null; refresh(); musicNow(); }
const redraw = () => { if (S.ov && S.ov.redraw) S.ov.redraw(); refresh(); };
const row = (...c) => el('div', 'row', ...c);
const hdr = (title, ...rest) => el('div', 'hdr', el('span', 'ht', title), el('span', 'hs', ...rest.slice(0, -1)), rest[rest.length - 1]);
const bar = (v, max, col, w = 60) => el('span', { cls: 'bar', st: { width: w + 'px' } }, el('i', { st: { width: Math.round(clamp(v / max, 0, 1) * w) + 'px', background: col } }));
const goodTag = (g, n) => el('span', 'gt', g === 'people' ? pic(ART.fig('artel'), 12, 12) : pic(ART.good(g), 12, 12), n !== undefined ? String(n) : g === 'people' ? 'люди' : GD[g].n);
const exitBtn = (t = 'Выход') => btn(t, () => (S.ov && S.ov.back ? S.ov.back() : closeOv()), 'sm r');
const facFace = (k, v) => A2f('mini', k, moodOf(v)) || BOOK.mini(k);
const moodOf = v => (v < 15 ? 0 : v < 30 ? 1 : v < 55 ? 2 : v < 75 ? 3 : 4);
const MOODW = ['в ярости', 'зол', 'хмур', 'спокоен', 'доволен'];
const moodWord = v => MOODW[moodOf(v)];
const fcShift = d => el('span', d >= 0 ? 'good' : 'bad', `прогноз ${sgn(d)} в год`);

/* ================= ГОРОД НА СЕТКЕ ================= */
const bpic = (t, st = 0, lvl = 1, h = 16) => { const im = ART.bld(t, st, lvl); return pic(im, Math.round(im.width * h / im.height), h); };
function openCity(s) {
  s = s || (S.cv && S.cv.s && !S.cv.s.dead && G.C[S.cv.s.id] ? S.cv.s : capital());
  if (!s || !G.C[s.id]) return toast('В этом поселении нет городской сетки', 60);
  const C = G.C[s.id];
  if (!S.cv || S.cv.s !== s) { const a = C.area, vs = cityViewSize(); S.cv = { s, C, cam: { x: ((a[0] + a[2] + 1) / 2) * 16 - vs.w / 2, y: ((a[1] + a[3] + 1) / 2) * 16 - vs.h / 2 }, zoom: 1, mode: null, pv: null, sel: null, layer: null, tab: 'build', walk: [] }; }
  S.cv.C = C;
  openOv('city', (o, ov) => { ov.redraw = () => drawCity(o); ov.refit = ov.redraw; ov.tick = cityTick; drawCity(o); });
  helpCard('city');
}
function cityViewSize() { return { w: S.VW - 126, h: S.VH - 15 - 26 }; }
function cityCanvas(C, V, f, winterT, full) {
  const W = C.W * 16, H = C.H * 16, [c, x] = ART.cv(W, H), O = occ(C);
  for (let y = 0; y < C.H; y++) for (let xx = 0; xx < C.W; xx++) { const i = y * C.W + xx, k = full || inArea(C, xx, y) ? C.cells[i] : (C.cells[i] === 'W' ? 'W' : 'X'); x.drawImage(ART.cell(k, (xx * 7 + y * 13) & 3), xx * 16, y * 16); }
  for (const b of C.bl) {
    const d = BL[b.t], st = bState(b), img = b.t === 'dom' ? domImg() : ART.bld(b.t, st, b.lvl || 1);
    if (img) x.drawImage(img, b.x * 16, b.y * 16 + (d.h * 16 - img.height), img.width, img.height);
    if (b.fresh && b.y0 === G.year) { x.fillStyle = 'rgba(200,170,110,.5)'; for (let k = 0; k < 6; k++) x.fillRect(b.x * 16 + ((k * 5 + f) % (d.w * 16)), b.y * 16 + d.h * 16 - 3, 2, 2); }
  }
  // дым из труб: работает — дымит
  for (const b of C.bl) if (bState(b) === 0 && ['izba', 'banya', 'kuzn', 'liteyn', 'solovar', 'kirp', 'verf', 'ugol', 'konserv', 'elektro', 'lesop'].includes(b.t) && (b.t !== 'izba' || (b.pop || 0) > 0)) { const sm = A2f('smoke', (f >> 1) + b.x * 3 + b.y); if (sm) x.drawImage(sm, b.x * 16 + 8, b.y * 16 - 8); }
  // жители идут от дома к работе
  if (V && V.walk) for (const w of V.walk) { const img = ART.walker ? ART.walker(w.k, (f >> 1) & 3) : null; if (img) { const t = ((f + w.ph) % w.len) / w.len, pp = t < .5 ? t * 2 : 2 - t * 2, px = w.a[0] + (w.b[0] - w.a[0]) * pp, py = w.a[1] + (w.b[1] - w.a[1]) * pp; x.drawImage(img, Math.round(px * 16 + 4), Math.round(py * 16 + 2)); } }
  if (winterT !== undefined) {
    x.fillStyle = `rgba(16,24,48,${.15 + winterT * .45})`; x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(240,244,255,.9)';
    for (const b of C.bl) if (b.t === 'izba' && b.pop && winterT > .3) { x.fillStyle = '#f8d060'; x.fillRect(b.x * 16 + 5, b.y * 16 + 9, 2, 2); x.fillRect(b.x * 16 + 10, b.y * 16 + 9, 2, 2); }
    for (let i = 0; i < 140; i++) { const sx = (ART.hash(i, 1, 3) * W + f * (1 + (i & 3))) % W, sy = (ART.hash(i, 2, 3) * H + f * (2 + (i % 3))) % H; x.fillStyle = '#f0f4ff'; x.fillRect(sx | 0, sy | 0, 1, 1); }
  }
  return c;
}
const domImg = () => ART.bld('dom', 0, Math.max(1, (G.manor.main && G.manor.main.lvl) || 1));
function scaleUp(src, W, H) { const [c, x] = ART.cv(W, H); x.imageSmoothingEnabled = false; x.drawImage(src, 0, 0, W, H); return c; }
/* фигурки горожан: от домов к работе и обратно */
function cityWalkers(C) {
  const hs = C.bl.filter(b => b.t === 'izba' && b.pop > 0), ws = C.bl.filter(b => b.t !== 'izba' && b.t !== 'dom' && BL[b.t].jobs && (b.eff ?? 1) > 0 && !b.mot), out = [];
  if (!hs.length || !ws.length) return out;
  const n = Math.min(14, Math.round(popTotal() / 18) + 2), K = ['prom', 'prom', 'master', 'creole', 'woman', 'native', 'official', 'priest', 'soldier'];
  for (let i = 0; i < n; i++) { const h = hs[(i * 7) % hs.length], w = ws[(i * 5 + 3) % ws.length], lv = h.lvl || 1; out.push({ a: [h.x, h.y], b: [w.x, w.y], k: lv === 5 ? 'worker' : lv === 3 ? 'creole' : lv === 4 ? 'official' : lv === 2 ? 'master' : K[i % K.length], ph: i * 23, len: 60 + ((i * 17) % 50) }); }
  return out;
}
function cityTick() {
  const V = S.cv; if (!V || !V.cx || S.f % 2) return;
  const C = V.C, img = cityCanvas(C, V, S.f);
  paintCity(V, img);
}
function paintCity(V, img) {
  const x = V.cx, cw = V.cnv.width, ch = V.cnv.height, Z = V.zoom, C = V.C;
  x.fillStyle = '#10141c'; x.fillRect(0, 0, cw, ch);
  x.drawImage(img, -V.cam.x * Z, -V.cam.y * Z, img.width * Z, img.height * Z);
  const SX = a => (a * 16 - V.cam.x) * Z, SY = b => (b * 16 - V.cam.y) * Z, TS = 16 * Z;
  // граница участка ступени
  const a = C.area; x.strokeStyle = 'rgba(248,224,80,.55)'; x.setLineDash([2, 2]); x.strokeRect(SX(a[0]) + .5, SY(a[1]) + .5, (a[2] - a[0] + 1) * TS - 1, (a[3] - a[1] + 1) * TS - 1); x.setLineDash([]);
  // слой нужд: зелёный — всё есть, жёлтый — не хватает одного, красный — съезжают
  if (V.layer === 'need') for (const b of C.bl) if (b.t === 'izba') { const lv = b.lvl || 1, nx = Math.min(lv + 1, 4), bad = unmet(C, b, lv), up = tierAllowed(nx) ? unmet(C, b, nx) : []; x.fillStyle = bad.length || b.bad ? 'rgba(230,40,20,.55)' : up.length === 1 ? 'rgba(240,200,40,.5)' : 'rgba(60,200,60,.45)'; x.fillRect(SX(b.x), SY(b.y), TS, TS); }
  if (V.layer === 'fire') for (const b of C.bl) { if (isStone(b) || b.t === 'dom') continue; const d = BL[b.t], n = bNear(C, b, q => !isStone(q) && q.t !== 'dom').length; x.fillStyle = n >= 3 ? 'rgba(255,40,10,.55)' : n ? 'rgba(255,150,20,.45)' : 'rgba(255,220,80,.25)'; x.fillRect(SX(b.x), SY(b.y), d.w * TS, d.h * TS); }
  // предпросмотр стройки: силуэт, радиус услуги, галочки на домах
  if (V.mode && V.pv) {
    const t = V.mode, d = BL[t], [px, py] = V.pv, ok = !canPlace(V.s, C, t, px, py);
    const r = BL[t].rad || (BL[t].lv ? BL[t].lv[1].rad : 0);
    if (r && r < 99) { x.fillStyle = 'rgba(120,200,255,.16)'; x.fillRect(SX(px - r), SY(py - r), (d.w + 2 * r) * TS, (d.h + 2 * r) * TS); const fake = { t, x: px, y: py, lvl: 1 }; for (const h of C.bl) if (h.t === 'izba' && covers(fake, h)) { x.fillStyle = '#000'; x.fillRect(SX(h.x) + TS - 7, SY(h.y) + 1, 6, 6); x.fillStyle = '#40e040'; x.fillRect(SX(h.x) + TS - 6, SY(h.y) + 2, 4, 4); } }
    x.globalAlpha = .7; const im = ART.bld(t, 0, 1); x.drawImage(im, SX(px), SY(py) + (d.h * 16 - im.height) * Z, im.width * Z, im.height * Z); x.globalAlpha = 1;
    x.strokeStyle = ok ? '#f8e050' : '#ff4030'; x.strokeRect(SX(px) + .5, SY(py) + .5, d.w * TS - 1, d.h * TS - 1);
  }
  if (V.sel && C.bl.includes(V.sel)) { const d = BL[V.sel.t]; x.strokeStyle = (S.f >> 2) & 1 ? '#fff' : '#000'; x.strokeRect(SX(V.sel.x) + .5, SY(V.sel.y) + .5, d.w * TS - 1, d.h * TS - 1); }
  if (V.cellSel) { const [a2, b2] = V.cellSel; x.strokeStyle = '#f8e050'; x.strokeRect(SX(a2) + .5, SY(b2) + .5, TS - 1, TS - 1); }
}
function drawCity(o) {
  const V = S.cv, { s, C } = V; o.innerHTML = '';
  staff();
  if (!V.walk || V.wy !== G.year || V.wn !== C.bl.length) { V.walk = cityWalkers(C); V.wy = G.year; V.wn = C.bl.length; }
  const fc = forecast(), pop = C.bl.reduce((a, b) => a + (b.t === 'izba' ? b.pop || 0 : 0), 0);
  const scr = el('div', 'scr wood city');
  const lay = (k, ic, t) => { const b = btn('', () => { V.layer = V.layer === k ? null : k; if (V.layer) toast(t, 80); redraw(); }, 'sm lay' + (V.layer === k ? ' on' : ''), false, t); b.append(pic(icon(ic), 9, 9)); return b; };
  scr.append(hdr(s.n, `${C.kind === 'cap' ? STAGES[C.stage].n.toLowerCase() + ' · ' : ''}жителей ${pop} · казна ${fmtN(G.gold)} `, el('span', fc.net >= 0 ? 'good' : 'bad', sgn(fc.net)), el('span', 'hbtns', btn('+', () => { if (V.zoom === 2) return; V.zoom = 2; V.cam.x += cityViewSize().w / 4; V.cam.y += cityViewSize().h / 4; redraw(); }, 'sm'), btn('−', () => { if (V.zoom === 1) return; V.zoom = 1; V.cam.x -= cityViewSize().w / 4; V.cam.y -= cityViewSize().h / 4; redraw(); }, 'sm'), lay('need', 'need', 'Слой нужд: зелёный — всё есть, жёлтый — не хватает одного, красный — съезжают'), lay('fire', 'fire', 'Слой пожара: деревянные гроздья горят цепочкой'), exitBtn('Карта'))));
  const body = el('div', 'cbody');
  const { w, h } = cityViewSize();
  const cnv = el('canvas', { cls: 'px ccv', width: w, height: h }); cnv.style.width = w + 'px'; cnv.style.height = h + 'px';
  V.cnv = cnv; V.cx = cnv.getContext('2d'); V.cx.imageSmoothingEnabled = false;
  cityClamp(V);
  cityInput(cnv, V);
  const side = el('div', 'cside scroll');
  citySide(side, V);
  body.append(cnv, side);
  scr.append(body);
  // лента стройки снизу
  const rib = el('div', 'rib scroll');
  const tabs = [['build', 'Стройка'], ['folk', 'Жители'], ['store', 'Склад'], ['units', 'Набор']];
  const tb = el('div', 'ribt'); for (const [k, n] of tabs) tb.append(btn(n, () => { V.tab = k; V.mode = null; V.pv = null; redraw(); }, 'sm' + (V.tab === k ? ' on' : '')));
  rib.append(tb);
  if (V.tab === 'build') {
    for (const t of DATA.BORD) {
      const d = BL[t]; if (d.alt && !G.alt) continue; if (d.only === 'ross' && !C.ross) continue; if (d.only === 'kodiak' && !(C.kodiak || C.ross)) continue; if (d.only === 'kenai' && !C.kenai) continue;
      const early = d.from && G.year < d.from && !(G.unl && G.unl[t]), nf = d.flag && !G.flags[d.flag];
      if (early && d.from - G.year > 12) continue;
      const it = el('div', { cls: 'ribi' + (V.mode === t ? ' on' : '') + (early || nf ? ' dis' : ''), title: d.n, on: () => { if (early) { toast(`${d.n}: с ${d.from} года`); sfx('error'); return; } if (nf) { toast(`${d.n}: нужен указ`); sfx('error'); return; } V.mode = V.mode === t ? null : t; V.sel = null; V.pv = null; V.cellSel = null; sfx('click'); redraw(); } }, bpic(t));
      rib.append(it);
    }
  } else rib.append(el('span', 'dim', V.tab === 'folk' ? ' Ярусы жителей и их нужды — справа.' : V.tab === 'store' ? ' Запасы колонии — справа.' : ' Набор отрядов и суда — справа.'));
  scr.append(rib);
  o.append(scr);
  paintCity(V, cityCanvas(C, V, S.f));
}
function cityClamp(V) { const C = V.C, Z = V.zoom, w = V.cnv.width / Z, h = V.cnv.height / Z; V.cam.x = clamp(Math.round(V.cam.x), -8, Math.max(-8, C.W * 16 - w + 8)); V.cam.y = clamp(Math.round(V.cam.y), -8, Math.max(-8, C.H * 16 - h + 8)); }
function cityInput(cnv, V) {
  let drag = null; const ptrs = new Map();
  const cellAtE = e => { const r = cnv.getBoundingClientRect(), vx = (e.clientX - r.left) * cnv.width / r.width, vy = (e.clientY - r.top) * cnv.height / r.height; return [Math.floor((vx / V.zoom + V.cam.x) / 16), Math.floor((vy / V.zoom + V.cam.y) / 16)]; };
  cnv.addEventListener('pointerdown', e => { ptrs.set(e.pointerId, 1); try { cnv.setPointerCapture(e.pointerId); } catch (er) { /* нет */ } drag = { x: e.clientX, y: e.clientY, cx: V.cam.x, cy: V.cam.y, moved: false, t: Date.now() }; });
  cnv.addEventListener('pointermove', e => {
    if (drag && ptrs.size) { const dx = (e.clientX - drag.x) / S.s, dy = (e.clientY - drag.y) / S.s; if (!drag.moved && Math.hypot(dx, dy) > 5) drag.moved = true; if (drag.moved) { V.cam.x = drag.cx - dx / V.zoom; V.cam.y = drag.cy - dy / V.zoom; cityClamp(V); paintCity(V, cityCanvas(V.C, V, S.f)); } }
    else if (e.pointerType === 'mouse' && V.mode) { const [a, b] = cellAtE(e); if (!V.pv || V.pv[0] !== a || V.pv[1] !== b) { V.pv = [a, b]; const side = document.querySelector('.cside'); if (side) { side.innerHTML = ''; citySide(side, V); } paintCity(V, cityCanvas(V.C, V, S.f)); } }
  });
  cnv.addEventListener('pointerup', e => { ptrs.delete(e.pointerId); if (drag && !drag.moved) { const [a, b] = cellAtE(e); if (e.pointerType !== 'mouse' && Date.now() - drag.t > 550) cityLong(V, a, b); else cityTap(V, a, b, e.pointerType === 'mouse'); } drag = null; });
  cnv.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); drag = null; });
  cnv.addEventListener('wheel', e => { e.preventDefault(); V.zoom = e.deltaY < 0 ? 2 : 1; cityClamp(V); paintCity(V, cityCanvas(V.C, V, S.f)); }, { passive: false });
}
/* долгое нажатие: что не так одной строкой */
function cityLong(V, x, y) { const b = occ(V.C)[y * V.C.W + x]; toast(b ? bLack(V.C, b) || `${bName(b)}: всё в порядке` : CELLN[cellAt(V.C, x, y)] || '', 80); }
function bLack(C, b) {
  if (b.mot) return 'Законсервировано: не работает, содержание 10%';
  if (b.rot) return 'Гниёт: дерево сырое, нужна починка — иначе работа вполовину';
  if (b.sab && b.sab > G.year) return 'Саботаж: фракция недовольна';
  if (BL[b.t].jobs && (b.eff ?? 1) <= 0) return `Нет работников (${DATA.TIERS[BL[b.t].jobs.t].s.toLowerCase()})`;
  if (b.t === 'lesop' && !forestNear(C, b, 4)) return 'Нет леса рядом: выработка вполовину';
  if (b.t === 'kuzn' && G.st.iron <= 0) return 'Нет железа';
  if (b.t === 'liteyn' && G.st.iron <= 0) return 'Нет меди и железа';
  if (b.t === 'izba') { const bad = unmet(C, b, b.lvl || 1); if (bad.length) return `Не хватает: ${bad.map(n => DATA.NEEDN[n]).join(', ')}`; }
  return '';
}
function cityTap(V, x, y, mouse) {
  const C = V.C; if (x < 0 || y < 0 || x >= C.W || y >= C.H) return;
  if (V.mode) {
    const t = V.mode;
    if (!mouse && !(V.pv && V.pv[0] === x && V.pv[1] === y)) { V.pv = [x, y]; sfx('blip'); return redraw(); }
    const r = build(V.s, C, t, x, y);
    if (typeof r === 'string') { toast(r, 70); sfx('error'); V.pv = [x, y]; return redraw(); }
    sfx('build'); V.sel = r; if (t !== 'izba') V.mode = null; V.pv = null; V.walk = null; return redraw();
  }
  const b = occ(C)[y * C.W + x];
  V.sel = b || null; V.cellSel = b ? null : [x, y];
  if (b && b.t === 'dom') { sfx('page'); return openManor(); }
  sfx('click'); redraw();
}
function citySide(box, V) {
  const { s, C } = V;
  const sec = t => box.append(el('div', 'sub2', t));
  if (V.mode) {
    const t = V.mode, d = BL[t], c = bCost(t, 1, C), why = canPay(c);
    box.append(row(bpic(t), el('b', null, ' ' + d.n)));
    box.append(el('div', why ? 'bad' : 'good', `${costTxt(c)} сейчас`), el('div', 'dim', `содержание ${d.upk || 0} в год${d.jobs ? ` · работников ${d.jobs.n} (${DATA.TIERS[d.jobs.t].s.toLowerCase()})` : ''}`));
    box.append(el('div', 'dim', d.h2 || ''));
    if (V.pv) {
      const e = canPlace(s, C, t, V.pv[0], V.pv[1]);
      if (e) box.append(el('div', 'bad', e));
      else { for (const l of buildDelta(s, C, t, V.pv[0], V.pv[1])) box.append(el('div', /−|пожар|здоровье/.test(l) ? 'bad' : 'good', l)); box.append(wbtn('Построить', () => cityTap(V, V.pv[0], V.pv[1], true), why, 'sm g')); if (!why) box.append(el('div', 'dim', 'или коснитесь клетки ещё раз')); }
    } else box.append(el('div', 'hint', 'Коснитесь клетки: покажем, как изменится прогноз.'));
    box.append(btn('Отмена', () => { V.mode = null; V.pv = null; redraw(); }, 'sm'));
    if (d.f) box.append(el('div', 'dim', el('i', null, d.f)));
    return;
  }
  if (V.sel && C.bl.includes(V.sel)) {
    const b = V.sel, d = BL[b.t];
    box.append(row(bpic(b.t, bState(b), b.lvl || 1), el('b', null, ' ' + bName(b))));
    const lack = bLack(C, b); box.append(el('div', lack ? 'bad' : 'good', lack || (b.t === 'izba' ? 'Жильцы довольны' : 'Работает')));
    if (b.t === 'izba') {
      const lv = b.lvl || 1, T0 = DATA.TIERS[lv];
      box.append(el('div', null, `${T0.n}: ${b.pop || 0} из ${T0.cap}`));
      for (const n of T0.needs) box.append(el('div', needOK(C, b, n) ? 'good' : 'bad', `${needOK(C, b, n) ? '✓' : '✗'} ${DATA.NEEDN[n]}`));
      const nx = lv + 1; if (nx <= 4 && DATA.TIERS[nx]) { if (!tierAllowed(nx)) box.append(el('div', 'dim', `Выше: ${DATA.TIERS[nx].house} — ${tierWhy(nx) || 'не сейчас'}`)); else { const um = unmet(C, b, nx); box.append(el('div', 'dim', um.length ? `До яруса «${DATA.TIERS[nx].s}»: ${um.map(n => DATA.NEEDN[n]).join(', ')}` : `Зимой перестроится в «${DATA.TIERS[nx].house}»${DATA.TIERS[nx].mat ? ` (нужно: ${GD[DATA.TIERS[nx].mat[0]].n.toLowerCase()} ${DATA.TIERS[nx].mat[1]})` : ''}`)); } }
      box.append(btn(b.pin ? 'Открепить ярус' : 'Закрепить ярус', () => { b.pin = !b.pin; toast(b.pin ? 'Дом останется на этом ярусе: промышленники нужны всегда' : 'Дом снова может расти'); redraw(); }, 'sm'));
    } else {
      if (d.jobs) box.append(el('div', 'dim', `работников ${Math.round((b.eff ?? 1) * d.jobs.n)} из ${d.jobs.n}`));
      box.append(el('div', 'dim', `содержание ${Math.round(bUpk(b) * (b.mot ? .1 : 1))} в год`));
      if (d.h2) box.append(el('div', 'dim', d.h2));
    }
    if (b.t !== 'dom') {
      if (d.lv && d.lv[(b.lvl || 1) + 1]) { const L = d.lv[(b.lvl || 1) + 1], c = bCost(b.t, (b.lvl || 1) + 1, C); const w = (L.from && G.year < L.from) ? `с ${L.from} года` : canPay(c); box.append(wbtn(`${L.n}: ${costTxt(c)}`, () => { const r = upgradeB(s, C, b); if (r) toast(r); else sfx('build'); redraw(); }, w, 'sm g')); }
      if (b.rot) { const c = bCost(b.t, b.lvl, C); box.append(btn(`Починить: ${Math.round(c.r / 2)} руб.`, () => { const r = repair(s, C, b); if (r) toast(r); else sfx('build'); redraw(); }, 'sm g')); }
      if (b.t !== 'izba') box.append(btn(b.mot ? 'Расконсервировать' : 'Законсервировать', () => { b.mot = b.mot ? 0 : 1; toast(b.mot ? `${bName(b)}: не работает, содержание 10% — прогноз ${sgn(Math.round(bUpk(b) * .9))}` : `${bName(b)} снова работает`); redraw(); }, 'sm'));
      box.append(btn('Снести', () => dlg({ title: 'Снести: ' + bName(b).toLowerCase(), por: 'prikaz', text: `Плотники разберут здание и вернут половину материала.${b.t === 'izba' && b.pop ? ` Жильцы (${b.pop}) переселятся в другие дома, если есть место.` : ''}`, opts: [{ n: 'Снести', fn: () => { demolish(s, C, b); V.sel = null; sfx('build'); redraw(); } }, { n: 'Отмена' }] }), 'sm r'));
      box.append(pedBtn('bld', b.t));
    } else box.append(btn('Дом на Кекуре', openManor, 'sm g'));
    return;
  }
  if (V.cellSel) {
    const [x, y] = V.cellSel, k = cellAt(C, x, y);
    box.append(el('b', null, CELLN[k] || ''));
    if (k === 'F') box.append(wbtn('Рубить лес: +10 брёвен', () => { const r = cutForest(C, x, y); if (r) toast(r); else sfx('saw'); V.cellSel = null; redraw(); }, !inArea(C, x, y) ? 'Участок ещё не открыт' : canSpend(5) ? '' : poorTxt(5), 'sm'));
    if (k === 'T') box.append(el('div', 'dim', 'Земля колошенского селения: не ваша. Рынок у ворот — договорённость «Торг у палисада».'));
    if (k === 'M') box.append(el('div', 'dim', 'Болото: строить нельзя, пока не осушено.'));
    if (k === 'X') box.append(el('div', 'dim', `Участок откроется, когда город вырастет: ${stageNeed(C)}.`));
    if (k === 'R') box.append(el('div', 'dim', 'Скала Кекур: только дом правителя и батарея.'));
  }
  if (V.tab === 'folk') {
    sec('Ярусы жителей');
    const tp = tierPop();
    for (let lv = 1; lv <= 5; lv++) { const T0 = DATA.TIERS[lv]; if (!T0 || (T0.alt && !G.alt)) continue; const n = C.bl.filter(b => b.t === 'izba' && (b.lvl || 1) === lv).length; box.append(el('div', null, `${T0.n}: ${tp[lv]} (домов ${n})`), el('div', 'dim', `нужды: ${T0.needs.map(q => DATA.NEEDN[q]).join(', ')}; в лавке ${T0.shop} с человека`)); }
    box.append(el('div', 'dim', `Здоровье ${G.health ?? 60}. ${C.kind === 'cap' ? `Ступень: ${STAGES[C.stage].n}${C.stage < 3 ? `. Дальше — ${STAGES[C.stage + 1].n.toLowerCase()}: ${stageNeed(C)}` : ''}.` : ''}`));
    return;
  }
  if (V.tab === 'store') {
    sec('Запасы колонии');
    box.append(el('div', null, `Еда до весны: ${foodMonths()} мес. (рыба и юкола ${Math.round(G.food)})`));
    for (const g of ['otter', 'seal', 'fur', 'ivory', 'bell', 'ice', 'coal', 'saltfish', 'cans', 'gold', 'bread', 'tea', 'goods', 'iron', 'tools', 'log', 'board', 'brick']) if ((G.st[g] || 0) > 0 || ['bread', 'tea', 'goods', 'iron', 'log', 'board'].includes(g)) box.append(row(goodTag(g), el('span', 'gn', ` ${Math.floor(G.st[g] || 0)}`)));
    box.append(btn('Рынки', () => openMarkets(), 'sm g'));
    return;
  }
  if (V.tab === 'units') {
    sec('Набор и верфь');
    for (const t of DATA.UBUY) {
      if (U[t].from && G.year < U[t].from - 10) continue;
      const w = recruitWhy(t), c = unitCost(t);
      const it = el('div', { cls: 'lrow' + (w ? ' dis' : ''), title: U[t].d2, on: () => { if (w) { toast(w, 80); sfx('error'); return; } const r = recruit(t); if (r) toast(r); else { sfx('purse'); toast(`${U[t].n}: ждёт приказа у столицы`, 60); } redraw(); } },
        pic(U[t].ship ? ART.ship(t, flagCol('P')) : ART.counter(t, ownerCol('P')), 16, 16, 'li'), el('div', 'lcol', el('div', 'lt', el('span', 'ln', U[t].s), el('span', 'lc', String(c))), el('div', 'lh', w || `${U[t].up}/год содержания`)));
      box.append(it);
    }
    return;
  }
  if (!V.sel && !V.cellSel) {
    box.append(el('div', 'dim', 'Выберите здание в ленте внизу и коснитесь клетки. Коснитесь здания — карточка. Долгое нажатие — чего не хватает.'));
    const fc = forecast(); box.append(el('div', null, `Прогноз года: `, el('span', fc.net >= 0 ? 'good' : 'bad', sgn(fc.net))));
    if (C.kind === 'cap') box.append(el('div', 'dim', `${STAGES[C.stage].n}${C.stage < 3 ? `. Следующая ступень: ${stageNeed(C)}` : ''}.`));
  }
}

/* ================= КАБИНЕТ ПРАВИТЕЛЯ ================= */
const CABSPOT = { book: ['Книга указов', () => openBook()], mail: ['Почта', () => openMail()], ledger: ['Отчёт', () => report('fin')], globe: ['Рынки', () => openMarkets()], portraits: ['Петербург', () => openPeter()], door: ['Аудиенции', () => openDoor()], window: ['Город', () => openCity()], codex: ['Колониопедия', () => openPed()], manor: ['Дом на Кекуре', () => openManor()] };
function openCabinet() { openOv('cab', (o, ov) => { ov.redraw = () => drawCab(o); ov.refit = ov.redraw; ov.tick = () => cabTick(); drawCab(o); }); helpCard('cabinet'); }
function drawCab(o) {
  o.innerHTML = '';
  const scr = el('div', 'scr wood cab');
  const g = G.gov;
  scr.append(hdr('Кабинет правителя', `${govTitle()} ${g ? g.name : ''} · ${G.year}`, exitBtn('Карта')));
  const W = S.VW - 6, H = S.VH - 15 - 20;
  const stage = el('div', 'cabst'); stage.style.height = H + 'px';
  const cv = el('canvas', { cls: 'px', width: W, height: H }); cv.style.width = W + 'px'; cv.style.height = H + 'px';
  S.cab = { cv, x: cv.getContext('2d'), W, H, spots: null, stage };
  stage.append(cv);
  scr.append(stage);
  const nav = el('div', 'cabnav');
  for (const k of ['book', 'mail', 'globe', 'portraits', 'door', 'window', 'codex', 'manor']) { const w = k === 'mail' ? mailWait() : 0; nav.append(btn(CABSPOT[k][0] + (w ? ` (${w})` : ''), CABSPOT[k][1], 'sm' + (k === 'mail' && w ? ' g' : ''))); }
  nav.append(btn('Народы', () => openPeoples(), 'sm'), btn('Отчёт', () => report('fin'), 'sm'));
  scr.append(nav); o.append(scr);
  cabTick(true);
}
function cabTick(force) {
  const V = S.cab; if (!V || (!force && S.f % 2)) return;
  const r = A2f('cabinet', V.W, V.H, eraOf(G.year), S.f);
  const x = V.x; x.imageSmoothingEnabled = false;
  if (r && r.c) { x.drawImage(r.c, 0, 0, V.W, V.H); if (!V.spots) { V.spots = r.spots || {}; cabSpots(V); } }
  else { const d = A2f('desk', V.W, V.H, eraOf(G.year)); if (d) x.drawImage(d, 0, 0, V.W, V.H); else { x.fillStyle = '#3a2412'; x.fillRect(0, 0, V.W, V.H); } if (!V.spots) { V.spots = {}; cabSpots(V); } }
}
function cabSpots(V) {
  for (const k in V.spots) {
    if (!CABSPOT[k]) continue; const [x, y, w, h] = V.spots[k];
    const sp = el('div', { cls: 'cspot', title: CABSPOT[k][0], st: { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' }, on: () => { sfx('click'); CABSPOT[k][1](); } }, el('span', 'csl', CABSPOT[k][0]));
    if (k === 'mail' && mailWait()) sp.classList.add('wait');
    V.stage.append(sp);
  }
}
/* дверь кабинета: позвать собеседника (тратит одну из двух аудиенций года) */
function openDoor() {
  const A = audState(), used = A.y === G.year ? A.n || 0 : 0;
  const L = [];
  for (const k in G.pw) if (G.pw[k].act && G.pw[k].met) { const id = audState().seen['meet_' + k] ? 'dem_' + k : 'meet_' + k; if (audById(id)) L.push([id, { k }, `${PW[k].n}: ${audState().seen['meet_' + k] ? 'старейшина' : 'первая встреча'}`]); }
  for (const k of Object.keys(G.fac).filter(facActive)) if (audById('fac_' + k)) L.push(['fac_' + k, { f: k }, `${DATA.FACS[k]}: ${G.fl[k] ? G.fl[k].name : 'вожак'}`]);
  if (audById('skipper') && mkOpen('boston')) L.push(['skipper', {}, 'Бостонский шкипер']);
  if (audById('dept_board')) L.push(['dept_board', {}, 'Посланец Главного правления']);
  dlg({ title: 'Кого позвать?', por: 'prikaz', wide: 1, text: `Не больше двух аудиенций в год; позвать самому — значит потратить одну. В этом году: ${used} из ${AUD_MAX_Y}.`,
    opts: L.slice(0, 9).map(([id, c, n]) => ({ n, dis: used >= AUD_MAX_Y, why: 'В этом году аудиенций больше не будет', fn: () => { A.y = G.year; A.n = used + 1; openAud(id, c, null, () => openCabinet()); } })).concat([{ n: 'Никого' }]) });
}

/* ================= РЫНКИ ================= */
function openMarkets(m, ship) {
  const open = MKORD.filter(k => !(DATA.MARKETS[k].alt && !G.alt));
  S.mkv = Object.assign(S.mkv && S.mkv.y === G.year ? S.mkv : { sell: {}, buy: {} }, { y: G.year });
  const V = S.mkv; V.m = m || V.m || open.find(mkOpen) || 'boston'; if (ship !== undefined) V.ship = ship;
  openOv('markets', (o, ov) => { ov.redraw = () => drawMk(o); ov.refit = ov.redraw; drawMk(o); });
  helpCard('markets');
}
function drawMk(o) {
  const V = S.mkv, m = V.m, M = DATA.MARKETS[m];
  o.innerHTML = '';
  const scr = el('div', 'scr wood mk');
  scr.append(hdr('Рынки', `казна ${fmtN(G.gold)} · в рейсе ${shipsOut().length}`, exitBtn()));
  const body = el('div', 'fbody');
  const L = el('div', 'mklist scroll');
  for (const k of MKORD) { const D = DATA.MARKETS[k]; if (D.alt && !G.alt) continue; if (D.from && G.year < D.from - 15) continue; const op = mkOpen(k); L.append(el('div', { cls: 'mkc' + (k === m ? ' on' : '') + (op ? '' : ' dis'), on: () => { V.m = k; V.sell = {}; V.buy = {}; sfx('page'); redraw(); } }, el('div', 'mkn', D.n), el('div', 'dim', op ? mkDelayTxt(k) + (D.own ? ' · своё судно' : '') : mkWhy(k)))); }
  const out = shipsOut(); if (out.length) { L.append(el('div', 'sub2', 'В рейсе')); for (const v of out) L.append(el('div', 'dim', `${v.n}: ${v.back === G.year ? 'к зиме' : `в ${v.back}`}${v.rev ? `, ${fmtN(v.rev)} руб.` : ''}`)); }
  const R = el('div', 'mkmain scroll');
  R.append(el('div', 'pt2', M.n), el('div', 'dim', M.d || ''));
  const why0 = mkOpen(m) ? '' : mkWhy(m);
  if (why0) R.append(el('div', 'bad', why0));
  // суда у пристани
  let u = null;
  if (M.own) {
    const ps = portShips(); if (!ps.some(q => q.id === V.ship)) V.ship = ps.length ? ps[0].id : null; u = V.ship ? byId(V.ship) : null;
    const sr = el('div', 'row wrap', el('span', 'dim', 'Судно: '));
    if (!ps.length) sr.append(el('span', 'bad', 'нет своих судов у пристани'));
    for (const q of ps) sr.append(btn(`${q.nm || UT(q).s} (${(UT(q).cap || 1) * HOLD})`, () => { V.ship = q.id; redraw(); }, 'sm' + (q === u ? ' on' : '')));
    R.append(sr);
  }
  const q = voyQuote(m, V.sell, V.buy, u);
  const step = (obj, g, d, max) => { obj[g] = clamp((obj[g] || 0) + d, 0, max); redraw(); };
  // продать
  const bg = Object.keys(M.buys);
  if (bg.length) {
    R.append(el('div', 'sub2', 'Берёт'));
    for (const g of bg) {
      const [full, half] = mkLeft(m, g), p = mkPrice(m, g), have = Math.floor(G.st[g] || 0), n = V.sell[g] || 0;
      R.append(el('div', 'mkr', goodTag(g), el('span', 'mkp', `${Math.round(p)} р.`), el('span', { cls: 'mkq', title: `Возьмёт ещё ${full} по полной цене и ${half} за полцены` }, bar(full, Math.max(1, M.buys[g][0]), full ? '#58c058' : half ? '#c8a040' : '#804030', 30), ` ${full}`),
        el('span', 'mkh', `есть ${have}`), btn('−', () => step(V.sell, g, -10, have), 'sm sq'), el('span', 'mkn2', String(n)), btn('+', () => step(V.sell, g, have - n >= 10 ? 10 : have - n, have), 'sm sq'), btn('всё', () => step(V.sell, g, have, have), 'sm')));
    }
  }
  // купить
  const sg = mkSells(m);
  if (sg.length) {
    R.append(el('div', 'sub2', 'Продаёт'));
    for (const g of sg) {
      const n = V.buy[g] || 0, p = g === 'people' ? M.people : buyPrice(m, g);
      R.append(el('div', 'mkr', goodTag(g), el('span', 'mkp', g === 'people' ? `${p} за ${PEOPLE_BATCH} чел.` : `${p} р.`), el('span', 'mkh', g === 'people' ? '' : `есть ${Math.floor(g === 'food' ? G.food : G.st[g] || 0)}`), btn('−', () => step(V.buy, g, g === 'people' ? -1 : -10, 999), 'sm sq'), el('span', 'mkn2', String(n)), btn('+', () => step(V.buy, g, g === 'people' ? 1 : 10, 999), 'sm sq')));
    }
  }
  const back = m === 'boston' ? 'сразу' : M.delay === 0 ? 'к зиме' : `в ${G.year + M.delay}`;
  R.append(el('div', 'mksum', `Выручка ${fmtN(q.rev)} (${back})`, q.cost ? ` · заказ −${fmtN(q.cost)}` : '', u || !M.own ? ` · трюм ${q.units}/${q.cap >= 9999 ? '∞' : q.cap}` : ''));
  for (const n of q.notes) R.append(el('div', 'bad', n));
  if (M.risk) R.append(el('div', 'dim', `Риск крушения ${Math.round(M.risk * 100 * (1 + (G.mods.wreck || 0)))}%: груз и выручка пропадут.`));
  if (q.rev && m !== 'boston') R.append(el('div', 'dim', 'Цена известна при погрузке: деньги придут, когда судно вернётся (в прогнозе — серым).'));
  const w = why0 || voyWhy(m, u) || (q.over ? `Трюм вмещает ${q.cap}` : '') || (!q.units && !q.cost ? 'Отметьте, что везти или заказать' : '') || (q.cost && !canSpend(q.cost) ? poorTxt(q.cost) : '');
  R.append(wbtn(m === 'boston' ? 'Сторговаться' : m === 'spb' ? 'Заказать кругосветку' : m === 'hbc' ? 'Заказать поставку' : 'Отправить судно', () => { const r = sendVoyage(m, V.sell, V.buy, u); if (r) { toast(r, 70); sfx('error'); return; } sfx(m === 'boston' ? 'coins' : 'bell'); toast(m === 'boston' ? 'Сделка с бостонцами: серебро в казне' : 'Судно ушло', 50); V.sell = {}; V.buy = {}; redraw(); }, w, 'g'));
  body.append(L, R); scr.append(body); o.append(scr);
}

/* ================= НАРОДЫ ================= */
function openPeoples(k) {
  const known = Object.keys(G.pw).filter(p => G.pw[p].act && G.pw[p].met);
  if (!known.length) return toast('Ещё ни один народ не встречен', 60);
  S.pv2 = { k: k && known.includes(k) ? k : (S.pv2 && known.includes(S.pv2.k) ? S.pv2.k : known[0]) };
  openOv('peoples', (o, ov) => { ov.redraw = () => drawPeoples(o); ov.refit = ov.redraw; drawPeoples(o); });
  helpCard('peoples');
}
function drawPeoples(o) {
  const V = S.pv2, k = V.k, p = G.pw[k], P = PW[k];
  o.innerHTML = '';
  const scr = el('div', 'scr wood');
  scr.append(hdr('Народы Аляски', `${P.s || P.n}`, exitBtn()));
  const body = el('div', 'fbody'), L = el('div', 'clist scroll'), R = el('div', 'cmain scroll');
  for (const q of Object.keys(G.pw).filter(q => G.pw[q].act && G.pw[q].met)) L.append(el('div', { cls: 'pli' + (q === k ? ' on' : ''), on: () => { V.k = q; sfx('page'); redraw(); } }, pic(A2f('relIcon', relLvl(G.pw[q].rel)) || icon('trust'), 7, 7), el('span', null, ' ' + PW[q].n)));
  const lv = relLvl(p.rel);
  R.append(el('div', 'crow', pic(por(P.por), 40, 48), el('div', null, el('div', 'pt2', P.s || P.n), P.self ? el('div', 'dim', `самоназвание: ${P.self}`) : '',
    row('Отношения: ', el('span', { st: { color: DATA.RELC[lv] } }, DATA.RELN[lv].toLowerCase()), S.acct ? ` (${p.rel})` : ''),
    el('div', 'dim', P.inner ? `Селения внутри колонии: ${['полные', 'поредели', 'полупусты'][villageStage(k)]}; благополучие ${moodWord(p.wel)}` : `Независимый народ: поселений ${G.setts.filter(s => !s.dead && s.o === k).length}`),
    p.guns > 30 ? el('div', 'bad', `Ружей у них: ${p.guns}. Любая стычка опаснее.`) : '')));
  if (P.game) R.append(el('p', 'dim', P.game));
  const env = envoyFor(k);
  R.append(el('div', env ? 'good' : 'bad', env ? '✓ Есть посланник: можно договариваться.' : '× Нет посланника: нужна экспедиция или толмач рядом, либо свой пост в 6 клетках.'));
  R.append(el('div', 'pt2', 'Договорённости'));
  for (const a of DATA.AGREE) {
    if (a.tl && !P.tl) continue;
    if (p.ag[a.k]) { R.append(el('div', 'good', `✓ ${a.n} (с ${p.ag[a.k]})`)); continue; }
    const w = agreeWhy(k, a), ch = agreeChance(k, a);
    R.append(el('div', 'agr', el('b', null, a.n), el('div', 'give', '+ ' + a.give), el('div', 'pay', '− ' + a.pay + (a.gold ? ` (${a.gold} руб.)` : '')),
      wbtn(`Предложить: ${petWord(ch)}${S.acct ? ` (${ch}%)` : ''}`, () => { const r = agreeTry(k, a.k); if (r.err) return toast(r.err, 70); sfx(r.ok ? 'treaty' : 'lose'); dlg({ title: r.ok ? 'Договорились' : 'Не договорились', por: P.por, text: r.ok ? `${P.n}: «${a.n}». Старейшины запомнят этот день.` : 'Старейшины выслушали и ушли совещаться. Ответа не будет до следующего лета.', opts: [{ n: 'Дальше' }] }); redraw(); }, w, 'sm g')));
  }
  R.append(el('div', 'pt2', 'Подарки и дела'));
  const gw = giftWhy(k, false), gw2 = giftWhy(k, true);
  R.append(row(wbtn('Подарок (100)', () => { const r = gift(k, false); if (r.err) return toast(r.err); sfx('purse'); toast('Подарок принят', 40); redraw(); }, gw, 'sm'), wbtn('Щедрый дар (300)', () => { const r = gift(k, true); if (r.err) return toast(r.err); sfx(r.ok ? 'purse' : 'lose'); toast(r.t || 'Щедрый дар принят', 80); redraw(); }, gw2, 'sm')));
  if (P.tl && G.year < 1870) R.append(btn('Продать ружья (+250)', () => dlg({ title: 'Продать ружья?', por: 'prikaz', text: `Деньги сразу, но ${P.n} станут сильнее — и против нас тоже. Клерк напишет об этом в отчёте.`, opts: [{ n: 'Продать', fn: () => { sellGuns(k); sfx('coins'); redraw(); } }, { n: 'Нет' }] }), 'sm'));
  if (p.rel >= 20) R.append(btn('Объявить вражду', () => dlg({ title: 'Вражда', por: P.por, text: `Объявить вражду: ${P.n}? Их воины пойдут на посты и партии, торг встанет. Такое помнят поколениями.`, opts: [{ n: 'Да', fn: () => { declareWar(k); redraw(); } }, { n: 'Отмена' }] }), 'sm r'));
  else R.append(wbtn('Мирная церемония (300)', () => { const r = askPeace(k); if (r) return toast(r); sfx('treaty'); redraw(); }, canSpend(300) ? '' : poorTxt(300), 'sm g'));
  if (p.mem && p.mem.length) R.append(el('div', 'pt2', 'Помнят'), ...p.mem.slice(-3).map(([y, t]) => el('div', 'bad', `${y}: ${t}`)));
  R.append(pedBtn('pw', k));
  body.append(L, R); scr.append(body); o.append(scr);
}

/* ================= ПЕТЕРБУРГ ================= */
function openPeter(k) { S.ptv = { k: k || (S.ptv && S.ptv.k) || 'board' }; openOv('peter', (o, ov) => { ov.redraw = () => drawPeter(o); ov.refit = ov.redraw; drawPeter(o); }); helpCard('petersburg'); }
function drawPeter(o) {
  const V = S.ptv; o.innerHTML = '';
  const act = Object.keys(DATA.DEPTS).filter(deptActive); if (!act.includes(V.k)) V.k = act[0];
  const scr = el('div', 'scr wood peter');
  const used = (G.pets || []).filter(q => q.y === G.year).length;
  scr.append(hdr('Петербург', `доверие ${G.trust} · прошений ${used} из ${petMax()}`, exitBtn()));
  const body = el('div', 'fbody'), L = el('div', 'clist scroll'), R = el('div', 'cmain scroll');
  for (const k of act) { const v = G.dept[k]; L.append(el('div', { cls: 'pli' + (k === V.k ? ' on' : ''), on: () => { V.k = k; sfx('page'); redraw(); } }, pic(facFace(k, v), 12, 12), el('div', 'plc', el('div', null, DATA.DEPTS[k].n), el('div', 'dim', moodWord(v) + (S.acct ? ` ${v}` : ''))))); }
  if (G.year >= 1856 && !G.saleRes) L.append(btn('Вопрос о продаже', () => { V.k = '_sale'; redraw(); }, 'sm wide' + (V.k === '_sale' ? ' on' : '')));
  if (V.k === '_sale') saleView(R);
  else {
    const k = V.k, D = DATA.DEPTS[k], v = G.dept[k];
    R.append(el('div', 'crow', pic(A2f('mini', k, moodOf(v)) ? scaleUp(ART2.mini(k, moodOf(v)), 48, 48) : por(D.por), 48, 48), el('div', null, el('div', 'pt2', D.n), el('div', null, `Расположение: ${moodWord(v)}`), bar(v, 100, lvlCol(v), 70))));
    if (D.wants) R.append(el('div', null, el('b', null, 'Хочет: '), D.wants)); if (D.gives) R.append(el('div', null, el('b', null, 'Может дать: '), D.gives)); if (D.harms) R.append(el('div', 'bad', el('b', null, 'Может навредить: '), D.harms));
    const ps = DATA.PETS.filter(p => p.to === k || (k === 'board' && !act.includes(p.to)));
    if (ps.length) R.append(el('div', 'sub2', 'Прошения (ответ — со следующей почтой)'));
    for (const p of ps) { const w = petWhy(p.k), c = petChance(p.k); R.append(el('div', 'agr', el('b', null, p.n), el('div', 'give', '+ ' + p.gives), wbtn(`Отправить: ${petWord(c)}${S.acct ? ` (${c}%)` : ''}`, () => { const r = petSend(p.k); if (r) return toast(r); sfx('quill'); toast('Прошение ушло с почтой', 40); redraw(); }, w, 'sm g'))); }
    const sent = (G.pets || []).filter(q => q.y === G.year); if (sent.length) R.append(el('div', 'dim', 'Отправлено: ' + sent.map(q => DATA.PETS.find(p => p.k === q.k).n).join(', ')));
  }
  R.append(el('div', 'sub2', 'Привилегия компании'));
  const nx = [1821, 1844, 1862].find(y => y >= G.year);
  R.append(el('div', 'dim', nx ? `Продление — в ${nx} году. Петербург смотрит на прибыль за пять лет (${G.profits.slice(-5).filter(p => p > 0).length} из 5 прибыльных) и доверие.` : `Продлений было: ${G.charters}.`));
  body.append(L, R); scr.append(body); o.append(scr);
}
/* шкала «Вопрос о продаже»: гири на двух чашах */
function saleView(R) {
  const sc = saleScale();
  R.append(el('div', 'pt2', 'Вопрос о продаже'), el('div', 'dim', 'С Крымской войны в Петербурге всерьёз говорят о продаже колонии. Решат зимой 1866/67 года.'));
  const cols = el('div', 'cols2');
  const pan = (t, L, tot, col) => el('div', 'pan', el('b', null, `${t}: ${tot}`), ...L.map(([n, w]) => el('div', null, `${'■'.repeat(w)} ${n}`)), el('div', { cls: 'panw', st: { background: col, height: Math.min(30, tot * 2) + 'px' } }));
  cols.append(pan('За продажу', sc.F, sc.f, '#a83020'), pan('За колонию', sc.A, sc.a, '#2a8a3a'));
  R.append(cols, el('div', sc.f > sc.a ? 'bad' : 'good', sc.f > sc.a ? 'Сейчас перевешивает «за продажу».' : 'Сейчас перевешивает «за колонию».'));
}

/* ================= ДОКЛАДЫ ================= */
function tbl(obj, n) { const ks = Object.keys(obj).filter(k => obj[k]).sort((a, b) => Math.abs(obj[b]) - Math.abs(obj[a])).slice(0, n || 99); return ks.length ? ks.map(k => `<div class=tr><span>${k}</span><span>${fmtN(obj[k])}</span></div>`).join('') : '<div class=dim>—</div>'; }
function report(kind) {
  if (!G) return;
  if (kind === 'fin') {
    const fc = forecast(), top = Object.entries(fc.upkP).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const L = G.last;
    const last = L ? `<br><b>${L.year}:</b> прибыль ${sgn(L.profit)}${L.div ? `, пайщикам ${L.div}${L.divPaid ? '' : ' (не выплачено)'}` : ''}${L.care ? `, попечение Правления ${L.care}` : ''}` : '';
    const acct = S.acct && L ? `<div class=cols2><div><b>Продажи</b>${tbl(L.sales)}<b>Лавка</b>${tbl(L.shop)}</div><div><b>Содержание</b>${tbl(L.upk)}<b>Разовое</b>${tbl(L.one)}</div></div>` : '';
    return dlg({ title: 'Казна: прогноз года', por: 'prikaz', wide: 1, text: `<div class=tr><span>Продажи${fc.pend ? ` (ожидается ${fmtN(fc.pend)}${fc.risky.length ? ', если суда дойдут' : ''})` : ''}</span><span class=good>${fmtN(fc.sales)}</span></div><div class=tr><span>Лавка</span><span class=good>${fmtN(fc.shop)}</span></div><div class=tr><span>Содержание</span><span class=bad>−${fmtN(fc.upk)}</span></div><div class=tr><b>Прибыль</b><b>${sgn(fc.profit)}</b></div>${fc.div ? `<div class=tr><span>Пайщикам 30%</span><span class=bad>−${fmtN(fc.div)}</span></div>` : ''}<br><b>Дороже всего:</b>${top.map(([k, v]) => `<div class=tr><span>${k}</span><span>${v}</span></div>`).join('')}<br>Казна ${rubl(G.gold)} · кредит Правления до ${rubl(credit())}${G.gold < 0 ? ` · долг под 10%` : ''}${last}${acct}`, opts: [{ n: 'Рынки', fn: () => openMarkets() }, { n: 'Понятно' }] });
  }
  if (kind === 'food') {
    const p = foodProd(), pop = popTotal(), mo = foodMonths();
    return dlg({ title: 'Еда до весны', por: 'lekar', wide: 1, text: `Жителей ${pop}: съедят за год ${pop} единиц.<br>Запас: рыба и юкола ${Math.round(G.food)}, хлеб ${Math.round(G.st.bread)}.<br>Летом: рыба ${p.food}, свежая еда ${p.fresh}${p.bread ? `, свой хлеб ${p.bread}` : ''}.<br><b>До весны ${mo} мес.</b> ${mo >= 6 ? 'Спокойная зима.' : mo >= 3 ? 'Урежут пайки.' : 'Голодная зима.'}<br>Свежей еды должно быть не меньше пятой части рациона, иначе цинга. Рыба доживает до весны только при соловарне.`, opts: [{ n: 'Заказать хлеб', fn: () => openMarkets(mkOpen('hbc') ? 'hbc' : mkOpen('cal') ? 'cal' : 'okh') }, { n: 'Понятно' }] });
  }
  if (kind === 'order') {
    const parts = G.oParts || orderTarget().parts;
    return dlg({ title: 'Порядок в колонии', por: 'officer', wide: 1, text: `<b>Порядок ${G.order}</b>. Каждый год он сдвигается к цели:${parts.map(p => `<div class=tr><span>${p[0]}</span><span>${sgn(p[1])}</span></div>`).join('')}Ниже 40 — побеги к бостонцам, ниже 30 — заговоры.` });
  }
  if (kind === 'log') { const lg = G.log.slice(-16).map(l => '· ' + l).join('<br>') || 'Пока пусто.'; return dlg({ title: `Летопись · ${G.year}`, por: 'prikaz', wide: 1, text: lg }); }
}

/* ================= СМЕНА ПРАВИТЕЛЯ: три карточки ================= */
function openGovPick() {
  const P = G.govPick; if (!P) return;
  openOv('gov', (o, ov) => {
    ov.redraw = () => {
      o.innerHTML = '';
      const scr = el('div', 'scr wood gov');
      scr.append(hdr('Кому передать дела', `${G.year} · Петербург прислал трёх кандидатов`, exitBtn('Позже')));
      const cards = el('div', 'govc');
      for (const c of P.c) {
        const pk = c.hist ? c.k : A2f('govPor', c.kind, c.seed || 1, c.age || 0, c.rank || 0, 0) || 'officer';
        const T0 = c.traits.map(t => `<b>${t}</b> — ${(DATA.TRAITS[t] || {}).d || ''}`).join('<br>');
        const fac = (c.fac || []).map(f => DATA.FACSH[f]).join(', ');
        cards.append(el('div', 'gcard', pic(por(pk), 40, 48), el('div', 'gname', c.name), el('div', 'dim', `${c.origin || ''}${c.hist ? ' · исторический' : ''}`), el('div', { cls: 'gtr', html: T0 }), c.quote ? el('div', 'say', `«${c.quote}»`) : '', fac ? el('div', 'dim', `За него: ${fac}`) : '', btn('Назначить', () => { setGov(c); G.govPick = null; G.log.push(`${G.year}: ${govTitle()} — ${c.name}`); sfx('stamp'); closeOv(); toast(`Дела принял ${c.name}`, 60); }, 'g wide')));
      }
      scr.append(cards); o.append(scr);
    };
    ov.redraw();
  });
}

/* ================= ОТКРЫТИЯ МЕТРОПОЛИИ ================= */
function openDisc(id) {
  const d = discById(id); if (!d) return;
  const q = (G.discQ || []).find(x => x.id === id), price = d.price || 400;
  const img = A2f('engrave', id, 160, 120);
  dlg({ title: 'Из метрополии сообщают…', img, imgW: 80, imgH: 60, wide: 1, text: `<b>${d.n}</b> (${d.y})<br>${d.what || ''}<br>${(d.fx || []).map(x => '· ' + x).join('<br>')}${G.disc[id] ? '<br><span class=good>Уже есть в колонии.</span>' : q ? `<br><span class=dim>Если ждать — придёт само к ${q.free} году и вдвое дешевле.</span>` : ''}`,
    opts: G.disc[id] || !q ? [{ n: 'Колониопедия', fn: () => openPed('disc', id) }, { n: 'Понятно' }] : [
      { n: `Заказать сразу — ${price}`, sub: 'придёт со следующим кораблём', dis: !canSpend(price), why: poorTxt(price), fn: () => { const r = orderDisc(id, 'now'); if (r) toast(r); else { sfx('purse'); toast(`Заказано: ${d.n}`); } } },
      { n: `Купить у иностранцев — ${Math.round(price / 2)}`, sub: 'быстро и дёшево, но Петербург недоволен', dis: !canSpend(Math.round(price / 2)), why: poorTxt(Math.round(price / 2)), fn: () => { const r = orderDisc(id, 'foreign'); if (r) toast(r); else sfx('purse'); } },
      { n: 'Подождать', sub: 'через 5–10 лет придёт само' }, { n: 'Колониопедия', fn: () => openPed('disc', id) }] });
}
