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
const goodTag = (g, n) => el('span', { cls: 'gt', title: g === 'people' ? 'Промышленники по контракту на семь лет' : (GD[g].lore && GD[g].lore.s) || GD[g].d || '' }, g === 'people' ? pic(ART.fig('artel'), 12, 12) : pic(ART.good(g), 12, 12), n !== undefined ? String(n) : g === 'people' ? 'работники' : GD[g].n);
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
function cityViewSize() { return { w: S.VW - 160, h: S.VH - 51 }; }
function cityCanvas(C, V, f, winterT, full) {
  const W = C.W * 16, H = C.H * 16, [c, x] = ART.cv(W, H), O = occ(C);
  for (let y = 0; y < C.H; y++) for (let xx = 0; xx < C.W; xx++) { const i = y * C.W + xx, k = full || inArea(C, xx, y) ? C.cells[i] : (C.cells[i] === 'W' ? 'W' : 'X'); x.drawImage(ART.cell(k, (xx * 7 + y * 13) & 3), xx * 16, y * 16); }
  for (const b of C.bl) {
    const d = BL[b.t], st = bState(b), img = b.t === 'dom' ? domImg() : ART.bld(b.t, st, b.lvl || 1);
    if (img) x.drawImage(img, b.x * 16, b.y * 16 + (d.h * 16 - img.height), img.width, img.height);
    if (b.fresh && b.y0 === G.year) { x.fillStyle = 'rgba(200,170,110,.5)'; for (let k = 0; k < 6; k++) x.fillRect(b.x * 16 + ((k * 5 + f) % (d.w * 16)), b.y * 16 + d.h * 16 - 3, 2, 2); }
  }
  // дым из труб: работает - дымит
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
  // слой нужд: зелёный - всё есть, жёлтый - не хватает одного, красный - съезжают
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
  scr.append(hdr(s.n, `${C.kind === 'cap' ? STAGES[C.stage].n.toLowerCase() + ' · ' : ''}${pop} душ · казна ${fmtN(G.gold)} `, el('span', fc.net >= 0 ? 'good' : 'bad', sgn(fc.net)), el('span', 'hbtns', btn('+', () => { if (V.zoom === 2) return; V.zoom = 2; V.cam.x += cityViewSize().w / 4; V.cam.y += cityViewSize().h / 4; redraw(); }, 'sm'), btn('−', () => { if (V.zoom === 1) return; V.zoom = 1; V.cam.x -= cityViewSize().w / 4; V.cam.y -= cityViewSize().h / 4; redraw(); }, 'sm'), lay('need', 'need', 'Чего хотят жильцы: зелёные дома довольны, жёлтым не хватает одного, из красных съезжают'), lay('fire', 'fire', 'Где опасно: чем краснее, тем больше дерева стоит вплотную'), exitBtn('Карта'))));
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
  const tabs = [['build', 'Стройка'], ['folk', 'Жители'], ['store', 'Склады'], ['units', 'Наём']];
  const tb = el('div', 'ribt'); for (const [k, n] of tabs) tb.append(btn(n, () => { V.tab = k; V.mode = null; V.pv = null; redraw(); }, 'sm' + (V.tab === k ? ' on' : '')));
  rib.append(tb);
  if (V.tab === 'build') {
    for (const t of DATA.BORD) {
      const d = BL[t]; if (d.alt && !G.alt) continue; if (d.only === 'ross' && !C.ross) continue; if (d.only === 'kodiak' && !(C.kodiak || C.ross)) continue; if (d.only === 'kenai' && !C.kenai) continue;
      const early = d.from && G.year < d.from && !(G.unl && G.unl[t]), nf = d.flag && !G.flags[d.flag];
      if (early && d.from - G.year > 12) continue;
      const it = el('div', { cls: 'ribi' + (V.mode === t ? ' on' : '') + (early || nf ? ' dis' : ''), title: d.n, on: () => { if (early) { toast(`${d.n}: мастеров и чертежей ждать до ${d.from} года`, 70); sfx('error'); return; } if (nf) { toast(`${d.n}: сначала нужен указ в Книге`, 70); sfx('error'); return; } V.mode = V.mode === t ? null : t; V.sel = null; V.pv = null; V.cellSel = null; sfx('click'); redraw(); } }, bpic(t));
      rib.append(it);
    }
  } else rib.append(el('span', 'dim', V.tab === 'folk' ? ' Кто живёт в городе и чего им недостаёт - справа.' : V.tab === 'store' ? ' Что лежит на складах - справа.' : ' Кого нанять и какое судно заложить - справа.'));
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
  if (b.mot) return 'Двери заколочены: не работает, платим только сторожу.';
  if (b.rot) return 'Сруб гниёт: сырая ель долго не стоит. Без починки работа пойдёт вполовину.';
  if (b.sab && b.sab > G.year) return 'Работают спустя рукава: кого-то в колонии крепко обидели.';
  if (BL[b.t].jobs && (b.eff ?? 1) <= 0) return `Работать некому: нужны люди из ${TIERG[BL[b.t].jobs.t] || 'жителей'}.`;
  if (b.t === 'lesop' && !forestNear(C, b, 4)) return 'Лес рядом свели: брёвна возят издалека, пилят вполовину.';
  if (b.t === 'kuzn' && G.st.iron <= 0) return 'Горн холодный: на складе нет железа.';
  if (b.t === 'liteyn' && G.st.iron <= 0) return 'Лить не из чего: нет меди и железа.';
  if (b.t === 'izba') { const bad = unmet(C, b, b.lvl || 1); if (bad.length) return `Жильцам не хватает: ${bad.map(n => DATA.NEEDN[n]).join(', ')}.`; }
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
/* люди на работе словами: "один работник из промышленников" */
const TIERG = ['', 'промышленников', 'мастеровых', 'креолов-служащих', 'чиновников', 'рабочих'];
const jobsTxt = j => `${cnt(j.n, 'работник', 'работника', 'работников')} из ${TIERG[j.t] || 'жителей'}`;
const loreOf = d => (d && d.lore) || {};
const SHOPW = { 1: 'в лавке берут только соль да табак', 2: 'в лавку заходят понемногу', 4: 'в лавке - хорошие покупатели', 8: 'лавка живёт их кошельком' };
function citySide(box, V) {
  const { s, C } = V;
  const sec = t => box.append(el('div', 'sub2', t));
  if (V.mode) {
    const t = V.mode, d = BL[t], c = bCost(t, 1, C), why = canPay(c), lo = loreOf(d);
    box.append(row(bpic(t), el('b', null, ' ' + d.n)));
    box.append(el('div', 'lead', lo.s || d.d || ''));
    box.append(el('div', 'cost' + (why ? ' no' : ''), pic(icon('coin'), 9, 9), el('span', null, costTxt(c))));
    box.append(el('div', 'note', `${d.upk ? `В год - ${d.upk} руб. содержания` : 'Содержания не просит'}${d.jobs ? `; нужен ${jobsTxt(d.jobs)}` : ''}.`));
    if (V.pv) {
      const e = canPlace(s, C, t, V.pv[0], V.pv[1]);
      if (e) box.append(el('div', 'bad', e));
      else { for (const l of buildDelta(s, C, t, V.pv[0], V.pv[1])) box.append(el('div', l.bad ? 'bad' : l.dim ? 'dim' : 'good', l.t)); box.append(wbtn('Строить здесь', () => cityTap(V, V.pv[0], V.pv[1], true), why, 'sm g')); }
    } else box.append(el('div', 'hint', 'Укажите место на плане: плотник скажет, что из этого выйдет.'));
    box.append(btn('Передумать', () => { V.mode = null; V.pv = null; redraw(); }, 'sm'));
    if (lo.g || d.d) box.append(el('div', 'note', lo.g || ''));
    if (d.f) box.append(el('div', 'fl', d.f));
    return;
  }
  if (V.sel && C.bl.includes(V.sel)) {
    const b = V.sel, d = BL[b.t], lo = loreOf(d);
    box.append(row(bpic(b.t, bState(b), b.lvl || 1), el('b', null, ' ' + bName(b))));
    const lack = bLack(C, b); box.append(el('div', lack ? 'bad' : 'good', lack || (b.t === 'izba' ? 'Жильцы не жалуются.' : 'Работает как положено.')));
    if (b.t === 'izba') {
      const lv = b.lvl || 1, T0 = DATA.TIERS[lv];
      box.append(el('div', null, `${T0.n}: живёт ${b.pop || 0}, поместится ${T0.cap}.`));
      for (const n of T0.needs) box.append(el('div', needOK(C, b, n) ? 'good' : 'bad', `${needOK(C, b, n) ? '✓' : '✗'} ${DATA.NEEDN[n]}`));
      const nx = lv + 1; if (nx <= 4 && DATA.TIERS[nx]) { if (!tierAllowed(nx)) box.append(el('div', 'note', `Выше - ${DATA.TIERS[nx].house.toLowerCase()}, но ${tierWhy(nx) || 'пока рано'}.`)); else { const um = unmet(C, b, nx); box.append(el('div', 'note', um.length ? `Чтобы здесь поселились ${DATA.TIERS[nx].n.toLowerCase()}, не хватает: ${um.map(n => DATA.NEEDN[n]).join(', ')}.` : `Зимой хозяева перестроятся: будет ${DATA.TIERS[nx].house.toLowerCase()}${DATA.TIERS[nx].mat ? ` (возьмут со склада ${matTxt(DATA.TIERS[nx].mat)})` : ''}.`)); } }
      box.append(btn(b.pin ? 'Пусть растёт' : 'Оставить избой', () => { b.pin = !b.pin; toast(b.pin ? 'Дом останется как есть: промышленники колонии нужны всегда' : 'Дом снова может перестроиться', 70); redraw(); }, 'sm'));
    } else {
      const L = [];
      if (d.jobs) { const w = Math.round((b.eff ?? 1) * d.jobs.n); L.push(w >= d.jobs.n ? `Все ${numW(d.jobs.n) === 'один' ? 'при деле' : 'на месте'}: ${jobsTxt(d.jobs)}` : `Рук не хватает: ${w} из ${d.jobs.n}`); }
      const up = Math.round(bUpk(b) * (b.mot ? .1 : 1)); L.push(up ? `казне обходится в ${up} руб. в год` : 'казне ничего не стоит');
      box.append(el('div', 'note', L.join('; ') + '.'));
      if (lo.g) box.append(el('div', 'note', lo.g));
    }
    if (b.t !== 'dom') {
      if (d.lv && d.lv[(b.lvl || 1) + 1]) { const L = d.lv[(b.lvl || 1) + 1], c = bCost(b.t, (b.lvl || 1) + 1, C); const w = (L.from && G.year < L.from) ? `не раньше ${L.from} года` : canPay(c); box.append(wbtn(`Перестроить: ${L.n.toLowerCase()} - ${costTxt(c)}`, () => { const r = upgradeB(s, C, b); if (r) toast(r); else sfx('build'); redraw(); }, w, 'sm g')); }
      if (b.rot) { const c = bCost(b.t, b.lvl, C); box.append(btn(`Починить за ${Math.round(c.r / 2)} руб.`, () => { const r = repair(s, C, b); if (r) toast(r); else sfx('build'); redraw(); }, 'sm g')); }
      if (b.t !== 'izba') box.append(btn(b.mot ? 'Открыть снова' : 'Заколотить на время', () => { b.mot = b.mot ? 0 : 1; toast(b.mot ? `${bName(b)}: двери заколочены, сторожу платим десятую часть прежнего` : `${bName(b)}: снова за работой`, 70); redraw(); }, 'sm'));
      box.append(btn('Снести', () => dlg({ title: 'Снести: ' + bName(b).toLowerCase(), por: 'prikaz', text: `Плотники разберут постройку по бревну и вернут на склад половину материала.${b.t === 'izba' && b.pop ? ` Жильцам (их ${b.pop}) придётся потесниться у соседей, если там найдётся место.` : ''}`, opts: [{ n: 'Разбирайте', fn: () => { demolish(s, C, b); V.sel = null; sfx('build'); redraw(); } }, { n: 'Пусть стоит' }] }), 'sm r'));
      box.append(pedBtn('bld', b.t));
    } else box.append(btn('Войти в дом', openManor, 'sm g'));
    if (d.f) box.append(el('div', 'fl', d.f));
    return;
  }
  if (V.cellSel) {
    const [x, y] = V.cellSel, k = cellAt(C, x, y);
    box.append(el('b', null, (CELLN[k] || '').replace(/^./, c => c.toUpperCase())));
    if (k === 'F') box.append(el('div', 'note', 'Аляскинская ель: на сруб годится, хоть и сыровата. Вырубка зарастёт лет через двадцать.'), wbtn('Валить лес: 10 брёвен за 5 руб.', () => { const r = cutForest(C, x, y); if (r) toast(r); else sfx('saw'); V.cellSel = null; redraw(); }, !inArea(C, x, y) ? 'Сюда город ещё не дошёл' : canSpend(5) ? '' : poorTxt(5), 'sm'));
    if (k === 'T') box.append(el('div', 'note', 'Здесь стоят дома тлингитов. Земля не ваша и вашей не станет; зато у ворот можно завести торг, если договоритесь.'));
    if (k === 'M') box.append(el('div', 'note', 'Болото. Строить здесь нельзя, пока его не осушат.'));
    if (k === 'X') box.append(el('div', 'note', `Сюда город дойдёт, когда вырастет. Для этого нужно: ${stageNeed(C)}.`));
    if (k === 'R') box.append(el('div', 'note', 'Кекур - голая скала над гаванью. Место для дома правителя и для пушек, больше ни для чего.'));
    if (k === 'K') box.append(el('div', 'note', 'Ручей. У воды ставят лесопилку, рыбный стан и ледник.'));
    if (k === 'B') box.append(el('div', 'note', 'Берег. Здесь место пристани, верфи и рыбному стану.'));
    if (k === 'L' || k === 'C' || k === 'S') box.append(el('div', 'note', 'Здесь можно строить.'));
  }
  if (V.tab === 'folk') {
    sec('Кто живёт в городе');
    const tp = tierPop();
    for (let lv = 1; lv <= 5; lv++) {
      const T0 = DATA.TIERS[lv]; if (!T0 || (T0.alt && !G.alt)) continue; if (T0.from && G.year < T0.from - 10 && !tp[lv]) continue;
      const n = C.bl.filter(b => b.t === 'izba' && (b.lvl || 1) === lv).length, lo = T0.lore || {};
      box.append(el('div', 'trow' + (tp[lv] ? '' : ' none'), el('div', 'tn', T0.n), el('div', null, tp[lv] ? `${tp[lv]} ${plural(tp[lv], 'человек', 'человека', 'человек')}, ${cnt(n, 'дом', 'дома', 'домов')} (${T0.house.toLowerCase()})` : `Пока никого. Их жильё - ${T0.house.toLowerCase()}.`), lo.s ? el('div', 'note', lo.s) : '', el('div', 'note', `Им нужно: ${T0.needs.map(q => DATA.NEEDN[q]).join(', ')}. ${(SHOPW[T0.shop] || '').replace(/^./, c => c.toUpperCase())}.`)));
    }
    box.append(el('div', 'note', `Здоровье в городе ${healthWord(G.health ?? 60)}${acctN(G.health ?? 60)}.`));
    box.append(pedBtn('tier', '1'));
    return;
  }
  if (V.tab === 'store') {
    sec('На складах');
    const mo = foodMonths();
    box.append(el('div', mo >= 6 ? 'good' : mo >= 3 ? 'hint' : 'bad', `Еда: ${foodWord(mo)}, хватит ${foodUntil(mo)}.`), el('div', 'note', `Рыбы и юколы ${Math.round(G.food)}, хлеба ${Math.round(G.st.bread)} пудов.`));
    const grp = (t, L) => { const have = L.filter(g => (G.st[g] || 0) > 0); if (!have.length) return; box.append(el('div', 'sub2', t)); for (const g of have) box.append(row(goodTag(g), el('span', 'gn', ` ${Math.floor(G.st[g] || 0)}`))); };
    grp('На продажу', ['otter', 'seal', 'fur', 'ivory', 'bell', 'ice', 'coal', 'saltfish', 'cans', 'gold']);
    grp('Для лавки и мастерских', ['tea', 'goods', 'iron', 'tools']);
    grp('Для стройки', ['log', 'board', 'brick']);
    box.append(btn('К рынкам', () => openMarkets(), 'sm g'));
    return;
  }
  if (V.tab === 'units') {
    sec('Нанять людей, заложить судно');
    for (const t of DATA.UBUY) {
      if (U[t].from && G.year < U[t].from - 10) continue;
      const w = recruitWhy(t), c = unitCost(t), lo = loreOf(U[t]);
      const it = el('div', { cls: 'lrow' + (w ? ' dis' : ''), title: lo.s || U[t].d2, on: () => { if (w) { toast(w, 80); sfx('error'); return; } const r = recruit(t); if (r) toast(r); else { sfx('purse'); toast(`${U[t].n}: ждёт приказа у столицы`, 60); } redraw(); } },
        pic(U[t].ship ? ART.ship(t, flagCol('P')) : ART.counter(t, ownerCol('P')), 16, 16, 'li'), el('div', 'lcol', el('div', 'lt', el('span', 'ln', U[t].s), el('span', 'lc', String(c))), el('div', 'lh', w || `и ${U[t].up} руб. каждый год`)));
      box.append(it);
    }
    box.append(pedBtn('unit', 'baid'));
    return;
  }
  if (!V.sel && !V.cellSel) {
    const ST = (TX.STAGE || [])[C.stage] || {}, fc = forecast();
    if (C.kind === 'cap') { box.append(el('b', null, STAGES[C.stage].n)); if (ST.x) box.append(el('div', 'lead', ST.x)); if (C.stage < 3) box.append(el('div', 'note', `Станет ${(STAGES[C.stage + 1].n === 'Город' ? 'городом' : STAGES[C.stage + 1].n === 'Крепостца' ? 'крепостцей' : 'портовым городом')}, когда наберётся: ${stageNeed(C)}.`)); }
    else box.append(el('b', null, s.n));
    box.append(el('div', fc.net >= 0 ? 'good' : 'bad', `К весне в казне ${deltaWord(fc.net)}.`));
    box.append(el('div', 'note', 'Внизу - что можно построить. Выберите постройку, потом место на плане. Долгое нажатие на дом покажет, чего ему не хватает.'));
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
  dlg({ title: 'Кого позвать?', por: 'prikaz', wide: 1, text: `Секретарь ждёт у двери с пером за ухом. Больше двух долгих разговоров за лето правитель не осилит: дела. ${used >= AUD_MAX_Y ? 'В этом году вы уже приняли, кого могли.' : used ? 'Один разговор в этом году уже был.' : 'В этом году вы ещё никого не принимали.'}`,
    opts: L.slice(0, 9).map(([id, c, n]) => ({ n, dis: used >= AUD_MAX_Y, why: 'На этот год приём окончен', fn: () => { A.y = G.year; A.n = used + 1; openAud(id, c, null, () => openCabinet()); } })).concat([{ n: 'Никого не звать' }]) });
}

/* ================= РЫНКИ ================= */
function openMarkets(m, ship) {
  const open = MKORD.filter(k => !(DATA.MARKETS[k].alt && !G.alt));
  S.mkv = Object.assign(S.mkv && S.mkv.y === G.year ? S.mkv : { sell: {}, buy: {} }, { y: G.year });
  const V = S.mkv; V.m = m || V.m || open.find(mkOpen) || 'boston'; if (ship !== undefined) V.ship = ship;
  openOv('markets', (o, ov) => { ov.redraw = () => drawMk(o); ov.refit = ov.redraw; drawMk(o); });
  helpCard('markets');
}
const riskWord = r => (r >= .18 ? 'каждое пятое судно' : r >= .13 ? 'каждое седьмое судно' : r >= .09 ? 'одно судно из десяти' : r >= .065 ? 'одно судно из дюжины' : 'одно судно из двадцати');
function drawMk(o) {
  const V = S.mkv, m = V.m, M = DATA.MARKETS[m], TM = (TX.MARKETS || {})[m] || {};
  o.innerHTML = '';
  const scr = el('div', 'scr wood mk');
  const out = shipsOut();
  scr.append(hdr('Рынки', `в казне ${fmtN(G.gold)}${out.length ? ` · в рейсе ${cnt(out.length, 'судно', 'судна', 'судов')}` : ''}`, exitBtn()));
  const body = el('div', 'fbody');
  const L = el('div', 'mklist scroll');
  for (const k of MKORD) { const D = DATA.MARKETS[k]; if (D.alt && !G.alt) continue; if (D.from && G.year < D.from - 15) continue; const op = mkOpen(k); L.append(el('div', { cls: 'mkc' + (k === m ? ' on' : '') + (op ? '' : ' dis'), on: () => { V.m = k; V.sell = {}; V.buy = {}; sfx('page'); redraw(); } }, el('div', 'mkn', D.n), el('div', 'dim', op ? (k === 'boston' ? 'платят сразу' : D.delay === 0 ? 'деньги к зиме' : `деньги ${mkDelayTxt(k)}`) + (D.own ? ', нужно своё судно' : '') : mkWhy(k)))); }
  if (out.length) { L.append(el('div', 'sub2', 'В рейсе')); for (const v of out) L.append(el('div', 'dim', `${v.n}: ждём ${v.back === G.year ? 'к зиме' : `в ${v.back} году`}${v.rev ? `, везёт ${fmtN(v.rev)} руб.` : ''}`)); }
  const R = el('div', 'mkmain scroll');
  R.append(el('div', 'pt2', M.n));
  if (TM.route) R.append(el('div', 'route', TM.route + '.'));
  R.append(el('div', 'note', M.d || ''));
  const why0 = mkOpen(m) ? '' : mkWhy(m);
  if (why0) R.append(el('div', 'bad', `Торга нет: ${why0}.`));
  // суда у пристани
  let u = null;
  if (M.own) {
    const ps = portShips(); if (!ps.some(q => q.id === V.ship)) V.ship = ps.length ? ps[0].id : null; u = V.ship ? byId(V.ship) : null;
    const sr = el('div', 'row wrap', el('span', 'dim', 'Пойдёт: '));
    if (!ps.length) sr.append(el('span', 'bad', 'у пристани нет ни одного своего судна'));
    for (const q of ps) sr.append(btn(`${q.nm || UT(q).s}`, () => { V.ship = q.id; redraw(); }, 'sm' + (q === u ? ' on' : ''), false, `В трюм войдёт ${(UT(q).cap || 1) * HOLD} мест`));
    R.append(sr);
  }
  const q = voyQuote(m, V.sell, V.buy, u);
  const step = (obj, g, d, max) => { obj[g] = clamp((obj[g] || 0) + d, 0, max); redraw(); };
  // продать
  const bg = Object.keys(M.buys);
  if (bg.length) {
    R.append(el('div', 'sub2', 'Здесь у нас купят'));
    R.append(el('div', 'mkr hd', el('span', 'gt', 'товар'), el('span', 'mkp', 'цена'), el('span', 'mkq', 'возьмут'), el('span', 'mkh', 'у нас'), el('span', { st: { width: '74px', flex: 'none', textAlign: 'center' } }, 'везём')));
    for (const g of bg) {
      const [full, half] = mkLeft(m, g), p = mkPrice(m, g), have = Math.floor(G.st[g] || 0), n = V.sell[g] || 0;
      R.append(el('div', 'mkr', goodTag(g), el('span', 'mkp', `${Math.round(p)} р.`), el('span', { cls: 'mkq', title: `Ещё ${full} возьмут по полной цене и ${half} - за полцены: рынок не бездонный` }, bar(full, Math.max(1, M.buys[g][0]), full ? '#58c058' : half ? '#c8a040' : '#804030', 22), ` ${full}`),
        el('span', 'mkh', String(have)), btn('−', () => step(V.sell, g, -10, have), 'sm sq'), el('span', 'mkn2', String(n)), btn('+', () => step(V.sell, g, have - n >= 10 ? 10 : have - n, have), 'sm sq'), btn('всё', () => step(V.sell, g, have, have), 'sm')));
    }
  }
  // купить
  const sg = mkSells(m);
  if (sg.length) {
    R.append(el('div', 'sub2', 'Здесь можно заказать'));
    for (const g of sg) {
      const n = V.buy[g] || 0, p = g === 'people' ? M.people : buyPrice(m, g);
      R.append(el('div', 'mkr', goodTag(g), el('span', 'mkp', `${p} р.`), el('span', 'mkq', g === 'people' ? `за ${PEOPLE_BATCH} чел.` : ''), el('span', 'mkh', g === 'people' ? '' : String(Math.floor(g === 'food' ? G.food : G.st[g] || 0))), btn('−', () => step(V.buy, g, g === 'people' ? -1 : -10, 999), 'sm sq'), el('span', 'mkn2', String(n)), btn('+', () => step(V.buy, g, g === 'people' ? 1 : 10, 999), 'sm sq')));
    }
  }
  const back = m === 'boston' ? 'серебром, сразу' : M.delay === 0 ? 'деньги привезут к зиме' : `деньги придут в ${G.year + M.delay} году`;
  const sum = [];
  if (q.rev) sum.push(`Выручим ${fmtN(q.rev)} руб. - ${back}.`);
  if (q.cost) sum.push(`Заказ обойдётся в ${fmtN(q.cost)} руб.`);
  if ((u || !M.own) && q.cap < 9999 && q.units) sum.push(`В трюме занято ${q.units} из ${q.cap}.`);
  if (!sum.length) sum.push('Отметьте плюсами, что везти на продажу и что заказать.');
  R.append(el('div', 'mksum', sum.join(' ')));
  for (const n of q.notes) R.append(el('div', 'bad', n));
  if (M.risk) R.append(el('div', 'note', `Дорога опасная: ${riskWord(M.risk * (1 + (G.mods.wreck || 0)))} не возвращается, а с ним пропадают груз и выручка.${S.acct ? ` (${Math.round(M.risk * 100 * (1 + (G.mods.wreck || 0)))}%)` : ''}`));
  const w = why0 || voyWhy(m, u) || (q.over ? `В трюм столько не войдёт: мест ${q.cap}` : '') || (!q.units && !q.cost ? 'Сначала отметьте, что везти или заказать' : '') || (q.cost && !canSpend(q.cost) ? poorTxt(q.cost) : '');
  R.append(wbtn(m === 'boston' ? 'Ударить по рукам' : m === 'spb' ? 'Заказать кругосветку' : m === 'hbc' ? 'Заказать поставку' : 'Отправить судно', () => { const r = sendVoyage(m, V.sell, V.buy, u); if (r) { toast(r, 70); sfx('error'); return; } sfx(m === 'boston' ? 'coins' : 'bell'); toast(m === 'boston' ? 'Шкипер пересчитал шкуры и отсыпал серебро' : 'Судно вышло из гавани. Ждите вестей', 60); V.sell = {}; V.buy = {}; redraw(); }, w, 'g'));
  R.append(pedBtn('mk', 'm:' + m));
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
  R.append(el('div', 'crow', pic(por(P.por), 40, 48), el('div', null, el('div', 'pt2', P.s || P.n), P.self ? el('div', 'dim', `сами себя зовут: ${P.self}`) : '',
    row('Отношения: ', el('span', { st: { color: DATA.RELC[lv] } }, DATA.RELN[lv].toLowerCase()), S.acct ? ` (${p.rel})` : ''),
    el('div', 'dim', P.inner ? `Живут внутри колонии. Селения ${['людные', 'поредели', 'наполовину пусты'][villageStage(k)]}; живётся там ${p.wel >= 75 ? 'в достатке' : p.wel >= 55 ? 'сносно' : p.wel >= 30 ? 'бедно' : 'в нужде'}.` : `Сами себе хозяева. ${cnt(G.setts.filter(s => !s.dead && s.o === k).length, 'селение', 'селения', 'селений').replace(/^./, c => c.toUpperCase())} на карте.`),
    p.guns > 30 ? el('div', 'bad', p.guns > 120 ? 'Бостонских ружей у них больше, чем у вашего гарнизона.' : 'У них есть бостонские ружья: стычка обойдётся дорого.') : '')));
  { const pp = pedSL(P.ped); if (pp.s) R.append(el('div', 'lead', pp.s)); }
  if (P.game) R.append(el('div', 'note', P.game));
  const env = envoyFor(k);
  R.append(el('div', env ? 'good' : 'bad', env ? 'Ваш человек рядом - можно договариваться.' : 'Говорить некому: нужна экспедиция или толмач у их селения либо свой пост неподалёку.'));
  R.append(el('div', 'pt2', 'Договорённости'));
  for (const a of DATA.AGREE) {
    if (a.tl && !P.tl) continue;
    if (p.ag[a.k]) { R.append(el('div', 'good', `✓ ${a.n} (с ${p.ag[a.k]})`)); continue; }
    const w = agreeWhy(k, a), ch = agreeChance(k, a);
    R.append(el('div', 'agr', el('b', null, a.n), a.d ? el('div', 'note', a.d) : '', el('div', 'give', 'Даёт: ' + String(a.give).replace(/\.$/, '').replace(/^./, c => c.toLowerCase()) + '.'), el('div', 'pay', 'Стоит: ' + String(a.pay).replace(/\.$/, '').replace(/^./, c => c.toLowerCase()) + (a.gold ? `, ${a.gold} руб.` : '') + '.'),
      wbtn(`Предложить - ${petWord(ch)}${S.acct ? ` (${ch}%)` : ''}`, () => { const r = agreeTry(k, a.k); if (r.err) return toast(r.err, 70); sfx(r.ok ? 'treaty' : 'lose'); dlg({ title: r.ok ? 'Договорились' : 'Не договорились', por: P.por, text: r.ok ? `${P.n} согласны: "${a.n}". Слово дано при свидетелях, и держать его придётся обеим сторонам.` : 'Старейшины выслушали толмача, переглянулись и ушли совещаться. Раньше следующего лета ответа не ждите.', opts: [{ n: 'Дальше' }] }); redraw(); }, w, 'sm g')));
  }
  R.append(el('div', 'pt2', 'Дары и ружья'));
  const gw = giftWhy(k, false), gw2 = giftWhy(k, true);
  R.append(el('div', 'row wrap', wbtn('Подарок - 100 руб.', () => { const r = gift(k, false); if (r.err) return toast(r.err); sfx('purse'); toast('Подарок приняли и отдарились юколой', 50); redraw(); }, gw, 'sm'), wbtn('Щедрый дар - 300 руб.', () => { const r = gift(k, true); if (r.err) return toast(r.err); sfx(r.ok ? 'purse' : 'lose'); toast(r.t || 'Дар приняли с почётом', 80); redraw(); }, gw2, 'sm')));
  if (P.tl && G.year < 1870) R.append(btn('Продать ружья за 250 руб.', () => dlg({ title: 'Продать ружья?', por: 'prikaz', text: `Серебро получите сегодня. Сотня ружей останется у народа ${P.n} надолго, и стрелять из них будут в том числе по вашим редутам. Конторщик запишет сделку в книгу, а книги читают ревизоры.`, opts: [{ n: 'Продать', fn: () => { sellGuns(k); sfx('coins'); redraw(); } }, { n: 'Не стоит' }] }), 'sm'));
  if (p.rel >= 20) R.append(btn('Объявить вражду', () => dlg({ title: 'Вражда', por: P.por, text: `Объявить вражду народу ${P.n}? Их воины пойдут на ваши посты и байдарочные партии, торг встанет. Мириться потом придётся долго, а помнить будут ещё дольше.`, opts: [{ n: 'Объявить', fn: () => { declareWar(k); redraw(); } }, { n: 'Нет' }] }), 'sm r'));
  else R.append(wbtn('Мирная церемония - 300 руб.', () => { const r = askPeace(k); if (r) return toast(r); sfx('treaty'); redraw(); }, canSpend(300) ? '' : poorTxt(300), 'sm g'));
  if (p.mem && p.mem.length) R.append(el('div', 'pt2', 'Что они помнят'), ...p.mem.slice(-3).map(([y, t]) => el('div', 'bad', `${y}: ${t}`)));
  R.append(pedBtn('pw', k));
  body.append(L, R); scr.append(body); o.append(scr);
}

/* ================= ПЕТЕРБУРГ ================= */
function openPeter(k) { S.ptv = { k: k || (S.ptv && S.ptv.k) || 'board' }; openOv('peter', (o, ov) => { ov.redraw = () => drawPeter(o); ov.refit = ov.redraw; drawPeter(o); }); helpCard('petersburg'); }
function drawPeter(o) {
  const V = S.ptv; o.innerHTML = '';
  const act = Object.keys(DATA.DEPTS).filter(deptActive); if (V.k !== '_sale' && !act.includes(V.k)) V.k = act[0];
  const scr = el('div', 'scr wood peter');
  const used = (G.pets || []).filter(q => q.y === G.year).length;
  scr.append(hdr('Петербург', `${trustWord(G.trust)}${acctN(G.trust)} · ${used >= petMax() ? 'прошения на этот год отправлены' : `можно отправить ещё ${cnt(petMax() - used, 'прошение', 'прошения', 'прошений')}`}`, exitBtn()));
  const body = el('div', 'fbody'), L = el('div', 'clist scroll'), R = el('div', 'cmain scroll');
  for (const k of act) { const v = G.dept[k]; L.append(el('div', { cls: 'pli' + (k === V.k ? ' on' : ''), on: () => { V.k = k; sfx('page'); redraw(); } }, pic(facFace(k, v), 12, 12), el('div', 'plc', el('div', null, DATA.DEPTS[k].n), el('div', 'dim', moodWord(v) + (S.acct ? ` ${v}` : ''))))); }
  if (G.year >= 1856 && !G.saleRes) L.prepend(btn('Вопрос о продаже', () => { V.k = '_sale'; sfx('page'); redraw(); }, 'sm wide' + (V.k === '_sale' ? ' on' : ' r')));
  if (V.k === '_sale') saleView(R);
  else {
    const k = V.k, D = DATA.DEPTS[k], v = G.dept[k];
    R.append(el('div', 'crow', pic(A2f('mini', k, moodOf(v)) ? scaleUp(ART2.mini(k, moodOf(v)), 48, 48) : por(D.por), 48, 48), el('div', null, el('div', 'pt2', D.n), el('div', null, `К вам сейчас: ${moodWord(v)}${acctN(v)}`), bar(v, 100, lvlCol(v), 70))));
    if (D.d) R.append(el('div', 'lead', D.d));
    if (D.wants) R.append(el('div', null, el('b', null, 'Чего хочет: '), D.wants)); if (D.gives) R.append(el('div', null, el('b', null, 'Чем поможет: '), D.gives)); if (D.harms) R.append(el('div', 'bad', el('b', null, 'Чем опасен: '), D.harms));
    const ps = DATA.PETS.filter(p => p.to === k || (k === 'board' && !act.includes(p.to)));
    if (ps.length) R.append(el('div', 'sub2', 'О чём можно просить'), el('div', 'note', 'Прошение уйдёт с осенней почтой. Ответ привезут весной.'));
    for (const p of ps) { const w = petWhy(p.k), c = petChance(p.k); R.append(el('div', 'agr', el('b', null, p.n), el('div', 'give', p.givesW || p.gives), p.cond ? el('div', 'note', p.cond) : '', wbtn(`Отправить - ${petWord(c)}${S.acct ? ` (${c}%)` : ''}`, () => { const r = petSend(p.k); if (r) return toast(r); sfx('quill'); toast('Прошение запечатано и легло в почтовый мешок', 50); redraw(); }, w, 'sm g'))); }
    const sent = (G.pets || []).filter(q => q.y === G.year); if (sent.length) R.append(el('div', 'dim', 'Уже в почтовом мешке: ' + sent.map(q => DATA.PETS.find(p => p.k === q.k).n.toLowerCase()).join(', ') + '.'));
  }
  R.append(el('div', 'sub2', 'Привилегия компании'));
  const nx = [1821, 1844, 1862].find(y => y >= G.year);
  { const good = G.profits.slice(-5).filter(p => p > 0).length; R.append(el('div', 'note', nx ? `Срок привилегии выйдет в ${nx} году. Продлевать ли её, в Петербурге решат по двум вещам: приносила ли колония прибыль в последние пять лет (${good ? `прибыльных пока ${numW(good)}` : 'прибыльных пока ни одного'}) и что о вас думают ведомства.` : `Привилегию продлевали ${numW(G.charters)} ${plural(G.charters, 'раз', 'раза', 'раз')}.`)); }
  body.append(L, R); scr.append(body); o.append(scr);
}
/* шкала "Вопрос о продаже": гири на двух чашах */
function saleView(R) {
  const sc = saleScale();
  R.append(el('div', 'pt2', 'Вопрос о продаже'), el('div', 'lead', 'После Крымской войны в Петербурге всерьёз спрашивают, зачем России колония, которую не защитить и не прокормить. Решать будут зимой 1866/67 года. Всё, что вы делаете, ложится на одну из двух чаш.'));
  const cols = el('div', 'cols2');
  const pan = (t, L, tot, col) => el('div', 'pan', el('b', null, `${t}${S.acct ? ': ' + tot : ''}`), ...L.map(([n, w]) => el('div', null, `${'■'.repeat(w)} ${n}`)), el('div', { cls: 'panw', st: { background: col, height: Math.min(30, tot * 2) + 'px' } }));
  cols.append(pan('Продать', sc.F, sc.f, '#a83020'), pan('Оставить', sc.A, sc.a, '#2a8a3a'));
  R.append(cols, el('div', sc.f > sc.a ? 'bad' : 'good', sc.f > sc.a ? 'Сегодня чаша "продать" тяжелее.' : sc.f === sc.a ? 'Чаши стоят вровень.' : 'Сегодня чаша "оставить" тяжелее.'));
}

/* ================= ДОКЛАДЫ ================= */
function tbl(obj, n) { const ks = Object.keys(obj).filter(k => obj[k]).sort((a, b) => Math.abs(obj[b]) - Math.abs(obj[a])).slice(0, n || 99); return ks.length ? ks.map(k => `<div class=tr><span>${k}</span><span>${fmtN(obj[k])}</span></div>`).join('') : '<div class=dim>-</div>'; }
const arrows = v => (v > 0 ? '▲' : '▼').repeat(clamp(Math.ceil(Math.abs(v) / 4), 1, 3));
function report(kind) {
  if (!G) return;
  if (kind === 'fin') {
    const fc = forecast(), top = Object.entries(fc.upkP).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const L = G.last;
    const say = fc.net >= 300 ? 'Год обещает быть добрым, ваше благородие. Если суда дойдут.' : fc.net >= 0 ? 'Сводим концы с концами. На лишнее не хватит, но и в долг не полезем.' : G.gold + fc.net < 0 ? 'К весне будем сидеть в долгу у Правления. Надо что-то заколачивать или что-то продавать.' : 'Тратим больше, чем получаем. Пока сундук выручает, но он не бездонный.';
    const last = L ? `<p><b>Прошлый, ${L.year} год:</b> ${L.profit >= 0 ? `прибыль ${fmtN(L.profit)} руб.` : `убыток ${fmtN(-L.profit)} руб.`}${L.div ? ` Пайщикам ушло ${fmtN(L.div)}${L.divPaid ? '' : ' (не выплачено)'}.` : ''}${L.care ? ` Правление покрыло ${fmtN(L.care)} из убытка.` : ''}</p>` : '';
    const acct = S.acct && L ? `<div class=cols2><div><b>Продажи</b>${tbl(L.sales)}<b>Лавка</b>${tbl(L.shop)}</div><div><b>Содержание</b>${tbl(L.upk)}<b>Разовое</b>${tbl(L.one)}</div></div>` : '';
    return dlg({ title: 'Счётная книга', por: 'prikaz', wide: 1, text: `<div class=lede>Конторщик раскрывает книгу на закладке: "${say}"</div><b>Что ждём до весны</b><div class=tr><span>Продадим на рынках${fc.pend ? ` (${fmtN(fc.pend)} ещё в пути${fc.risky.length ? ', если суда дойдут' : ''})` : ''}</span><span class=good>${fmtN(fc.sales)}</span></div><div class=tr><span>Оставят в лавке жители</span><span class=good>${fmtN(fc.shop)}</span></div><div class=tr><span>Уйдёт на содержание</span><span class=bad>−${fmtN(fc.upk)}</span></div><div class=tr><b>${fc.profit >= 0 ? 'Прибыль' : 'Убыток'}</b><b>${fmtN(Math.abs(fc.profit))}</b></div>${fc.div ? `<div class=tr><span>Из неё пайщикам</span><span class=bad>−${fmtN(fc.div)}</span></div>` : ''}<p></p><b>На что уходит больше всего</b>${top.map(([k, v]) => `<div class=tr><span>${k}</span><span>${v}</span></div>`).join('')}<p></p><p>В сундуке ${rublW(G.gold)}. В долг Правление поверит до ${rublW(-credit())}${G.gold < 0 ? ', и за долг берёт десятую часть в год' : ''}.</p>${last}${acct}`, opts: [{ n: 'К рынкам', fn: () => openMarkets() }, { n: 'Закрыть книгу' }] });
  }
  if (kind === 'food') {
    const p = foodProd(), pop = popTotal(), mo = foodMonths(), fs = scaleOf('food', mo);
    return dlg({ title: 'Амбары и кладовые', por: 'lekar', wide: 1, text: `<div class=lede>Лекарь считает рты и бочки.</div><p>Едоков в колонии ${pop}. В амбарах рыбы и юколы на ${Math.round(G.food)} человек, хлеба ${Math.round(G.st.bread)} пудов. За лето рыбные станы наловят ещё на ${p.food}, огороды, охота и торг у ворот дадут свежего на ${p.fresh}${p.bread ? `, своя пашня - ${p.bread} пудов хлеба` : ''}.</p><p><b>Еда: ${fs[1]}, хватит ${foodUntil(mo)}.</b> ${fs[2]}</p><p>Свежего должно быть не меньше пятой части стола, иначе к весне придёт цинга. А летняя рыба без соловарни до весны не долежит.</p>`, opts: [{ n: 'Заказать хлеба', fn: () => openMarkets(mkOpen('hbc') ? 'hbc' : mkOpen('cal') ? 'cal' : mkOpen('boston') ? 'boston' : 'okh') }, { n: 'Понятно' }] });
  }
  if (kind === 'order') {
    const parts = (G.oParts || orderTarget().parts).filter(p => S.acct || (p[0] !== 'База' && p[1]));
    const os = scaleOf('order', G.order);
    return dlg({ title: 'Порядок в колонии', por: 'officer', wide: 1, text: `<div class=lede>Офицер докладывает коротко, как на вахте.</div><p><b>Порядок: ${os[1]}${acctN(G.order)}.</b> ${os[2]}</p><b>Что его держит и что расшатывает</b>${parts.length ? parts.map(p => `<div class=tr><span>${p[0]}</span><span class=${p[1] >= 0 ? 'good' : 'bad'}>${S.acct ? sgn(p[1]) : arrows(p[1])}</span></div>`).join('') : '<div class=dim>Пока всё ровно: ни опор, ни трещин.</div>'}<p></p><p>Порядок не меняется в один день: каждый год он понемногу сползает туда, куда его тянут эти гири.</p>` });
  }
  if (kind === 'log') { const lg = G.log.slice(-16).map(l => '· ' + l).join('<br>') || 'Летописец ещё не обмакнул перо.'; return dlg({ title: `Летопись колонии · ${G.year}`, por: 'prikaz', wide: 1, text: lg }); }
}

/* ================= СМЕНА ПРАВИТЕЛЯ: три карточки ================= */
function openGovPick() {
  const P = G.govPick; if (!P) return;
  openOv('gov', (o, ov) => {
    ov.redraw = () => {
      o.innerHTML = '';
      const scr = el('div', 'scr wood gov');
      scr.append(hdr('Кому передать дела', `${G.year} год · из Петербурга прислали три имени`, exitBtn('Позже')));
      const cards = el('div', 'govc');
      for (const c of P.c) {
        const pk = c.hist ? c.k : A2f('govPor', c.kind, c.seed || 1, c.age || 0, c.rank || 0, 0) || 'officer';
        const T0 = c.traits.map(t => `<b>${t}</b> - ${(DATA.TRAITS[t] || {}).d || ''}`).join('<br>');
        const fac = (c.fac || []).map(f => DATA.FACS[f]).join(', ');
        cards.append(el('div', 'gcard', pic(por(pk), 40, 48), el('div', 'gname', c.name), el('div', 'dim', `${c.origin || ''}${c.hist ? ' · жил на самом деле' : ''}`), el('div', { cls: 'gtr', html: T0 }), c.quote ? el('div', 'say', `"${String(c.quote).replace(/^"|"\.?$/g, '')}"`) : '', fac ? el('div', 'dim', `За него просят: ${fac.toLowerCase()}`) : '', btn('Передать дела', () => { setGov(c); G.govPick = null; G.log.push(`${G.year}: ${govTitle()} - ${c.name}`); sfx('stamp'); closeOv(); toast(`Дела принял ${c.name}`, 60); }, 'g wide')));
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
  dlg({ title: 'Из метрополии пишут…', img, imgW: 80, imgH: 60, wide: 1, text: `<b>${d.n}</b>, ${d.y} год<p>${d.what || ''}</p>${(d.fx || []).map(x => '· ' + x).join('<br>')}${G.disc[id] ? '<p class=good>В колонии это уже есть.</p>' : q ? `<p class=dim>Можно и не спешить: к ${q.free} году новинка доберётся до нас сама.</p>` : ''}`,
    opts: G.disc[id] || !q ? [{ n: 'Колониопедия', fn: () => openPed('disc', id) }, { n: 'Понятно' }] : [
      { n: `Выписать из Петербурга - ${price} руб.`, sub: 'привезут со следующим кораблём', dis: !canSpend(price), why: poorTxt(price), fn: () => { const r = orderDisc(id, 'now'); if (r) toast(r); else { sfx('purse'); toast(`Заказано: ${d.n}`); } } },
      { n: `Купить у иностранцев - ${Math.round(price / 2)} руб.`, sub: 'вдвое дешевле, но в Петербурге поморщатся', dis: !canSpend(Math.round(price / 2)), why: poorTxt(Math.round(price / 2)), fn: () => { const r = orderDisc(id, 'foreign'); if (r) toast(r); else sfx('purse'); } },
      { n: 'Подождать', sub: 'лет через пять-десять дойдёт и до нас' }, { n: 'Колониопедия', fn: () => openPed('disc', id) }] });
}
