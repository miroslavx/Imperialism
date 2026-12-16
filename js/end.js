'use strict';
/* ================= ТИТУЛ, ЗИМОВКА, ПОМОЩЬ, ЭПИЛОГ ================= */
function openTitle() {
  S.scr = 'title'; S.q = []; S.after = []; S.cur = null; $('dlgs').style.display = 'none'; $('dlgs').innerHTML = '';
  openOv('title', (o, ov) => {
    const [cv] = ART.cv(S.VW, S.VH); const pc = pic(cv, S.VW, S.VH, 'bgc'); const px = pc.getContext('2d'); o.append(pc);
    const low = S.VH < 215;
    // логотип: герб, литые буквы, лента
    const wm = LOGO.wordmark('IMPERIALISM', 2), lg = el('div', 'tlogo' + (low ? ' low' : ''));
    const wc = pic(wm, wm.width, wm.height, 'twm'), wx = wc.getContext('2d');
    lg.append(el('div', 'tcrest', pic(LOGO.crest(), 27, 23)), wc, el('div', 'trib', 'Русская Америка · 1799–1930'));
    o.append(lg);
    const facts = TX.TITLE || [], fl = el('div', 'tfact'); o.append(fl);
    let fi = Math.floor(Math.random() * Math.max(1, facts.length));
    const setFact = () => { if (!facts.length) return; fl.textContent = facts[fi % facts.length]; fi++; };
    setFact();
    ov.tick = () => {
      ART.titleScene(px, S.VW, S.VH, S.f);
      const sh = LOGO.shine('IMPERIALISM', 2, S.f);
      if (sh || ov.shOn) { wx.clearRect(0, 0, wm.width, wm.height); wx.drawImage(wm, 0, 0); if (sh) wx.drawImage(sh, 0, 0); ov.shOn = !!sh; }
      if (S.f % 150 === 0) setFact();
    };
    ov.tick();
    ov.refit = () => openTitle();
    const box = el('div', 'tbox' + (low ? ' low' : ''));
    box.append(el('div', 'tsub', 'Вас ждут дела, правитель'));
    const bar0 = el('div', 'tbtns');
    const tb = (ic, label, fn, cls = '') => { const b = btn('', fn, 'tb ' + cls); b.append(pic(icon(ic), 9, 9), el('span', null, label)); return b; };
    if (hasSave()) bar0.append(tb('book', 'Продолжить летопись', () => { if (load()) enterMap(); else toast('Сохранение повреждено или от старой версии'); }, 'g'));
    bar0.append(tb('otter', 'Короткая кампания: до 1867', () => campCard('short')), tb('ship', 'Полная кампания: до 1930', () => campCard('full')));
    bar0.append(tb('map', 'Как играть', help));
    box.append(bar0);
    const set = el('div', 'tset');
    set.append(btn(`Звук: ${S.snd ? 'есть' : 'нет'}`, () => { S.snd = !S.snd; prefSave(); auUnlock(); openTitle(); }, 'sm'), btn(`Музыка: ${S.mus ? 'есть' : 'нет'}`, () => { S.mus = !S.mus; prefSave(); auUnlock(); musicNow(); openTitle(); }, 'sm'), btn(isFull() ? 'В окно' : 'Во весь экран', fullscreen, 'sm' + (S.touch || matchMedia('(pointer:coarse)').matches ? ' fsb' : '')), btn(`Экран: ${S.crt ? 'ЭЛТ' : 'чистый'}`, () => { S.crt = !S.crt; prefSave(); applyCrt(); openTitle(); }, 'sm'));
    box.append(set);
    o.append(box);
  });
}
function campCard(mode) {
  const C = (TX.CAMP || {})[mode] || {};
  dlg({ title: C.t || (mode === 'short' ? 'Короткая кампания' : 'Полная кампания'), por: 'baranov', wide: 1, text: C.x || '', opts: [{ n: 'В путь', sub: C.go || '', fn: () => introScene(() => startGame(mode)) }, { n: 'Сразу к делу', sub: 'без предыстории', fn: () => startGame(mode) }, { n: 'Назад' }] });
}
/* ---------- вступление: пять гравюр о том, как русские оказались в Америке; текст печатается сам ---------- */
function introPic(k, W, H) {
  const src = { wreck: () => A2f('engrave', 'shipwreck', W, H), hunt: () => BOOK.vignette('Промысел и труд', W, H), kodiak: () => A2f('epi', 'villages', W, H), charter: () => A2f('engrave', 'charter', W, H), you: () => A2f('epi', 'city', W, H) }[k];
  let c = null; try { c = src && src(); } catch (e) { c = null; }
  return c || BOOK.vignette('desk', W, H);
}
function introScene(done) {
  const L = Array.isArray(TX.INTRO) && TX.INTRO.length ? TX.INTRO : null;
  if (!L) return done();
  let i = 0, n = 0;
  music('menu');
  openOv('intro', (o, ov) => {
    const W = Math.min(220, S.VW - 40), H = Math.round(Math.min(S.VH * .42, W * .48));
    const fin = () => { if (ov.fin) return; ov.fin = 1; done(); };
    const draw = () => {
      o.innerHTML = ''; n = 0;
      const sl = L[i], box = el('div', 'intro');
      const tx = el('div', 'itx'); ov.tx = tx; ov.full = fmt(sl.x);
      const dots = el('div', 'idots'); L.forEach((q, k) => dots.append(el('i', k === i ? 'on' : '')));
      const next = () => { if (n < ov.full.length) { n = ov.full.length; tx.textContent = ov.full; return; } sfx('page'); if (i >= L.length - 1) return fin(); i++; draw(); };
      box.append(pic(introPic(sl.pic, W, H), W, H, 'ipic'), el('div', 'iyr', sl.y || ''), tx, el('div', 'ibt', dots, btn(i >= L.length - 1 ? 'Принять дела' : 'Дальше', next, i >= L.length - 1 ? 'g' : ''), btn('Пропустить', fin, 'sm')));
      box.addEventListener('click', next);
      o.append(box);
    };
    ov.tick = () => { if (!ov.tx || n >= ov.full.length) return; n = Math.min(ov.full.length, n + 2); ov.tx.textContent = ov.full.slice(0, n); if (n % 6 === 0) sfx('quill'); };
    ov.refit = draw; ov.back = fin;
    draw();
  });
}
function help() {
  const A = TX.ABOUT && TX.ABOUT.find && TX.ABOUT.find(a => /Как играть/i.test(a.t || ''));
  dlg({ title: 'Как играть', por: 'prikaz', wide: 1, text: A ? [].concat(A.x).map(p => `<p>${fmt(p)}</p>`).join('') : [
    '<b>Вы — главный правитель Русской Америки.</b> Один ход — один год: летом навигация (вы действуете), зимой зимовка (игра подводит итог).',
    '<b>Карта.</b> Коснитесь отряда, потом клетки — он пойдёт туда (на телефоне — двойное касание цели). Байдарочные партии ведите на угодья: осенью они вернутся со шкурами.',
    '<b>Город.</b> Стройте на сетке: прогноз года меняется ещё до постройки. Дома растут по ярусам, когда закрыты нужды.',
    '<b>Кабинет.</b> Книга указов, почта, рынки (глобус), Петербург (портреты), аудиенции (дверь).',
    '<b>Три числа вверху:</b> казна с прогнозом, еда до весны и порядок; рядом — доверие Петербурга и круги пяти путей.',
    '<b>Клавиши:</b> пробел — зимовать, Esc — закрыть окно, стрелки — шаг отряда, Enter — следующий отряд, G — город, K — кабинет. Правая кнопка мыши — назад.',
    '<span class=dim>Шрифт IBM VGA 8×16 (The Ultimate Oldschool PC Font Pack, VileR, CC BY-SA 4.0), заголовок — Pixelify Sans (OFL). Графика и музыка сделаны кодом.</span>'].join('<br>') });
}
/* ---------- зимовка: суда входят в гавань, на город сыплет снег, зажигаются окна ---------- */
function bImgPos(b) { const d = BL[b.t], img = b.t === 'dom' ? domImg() : ART.bld(b.t, bState(b), b.lvl || 1); return img ? [img, b.x * 16, b.y * 16 + (d.h * 16 - img.height)] : null; }
/* снежные шапки на крышах: два верхних непрозрачных пикселя каждого столбца — белые */
function snowRoofs(C) {
  const [c, x] = ART.cv(C.W * 16, C.H * 16);
  for (const b of C.bl) {
    const q = bImgPos(b); if (!q) continue; const [img, X, Y] = q, w = img.width, h = img.height;
    const [t, tx] = ART.cv(w, h); tx.drawImage(img, 0, 0); const d = tx.getImageData(0, 0, w, h).data;
    for (let i = 0; i < w; i++) { let n = 0; for (let j = 0; j < h && n < 3; j++) { if (d[(j * w + i) * 4 + 3] > 0) { x.fillStyle = n < 2 ? '#eef3fb' : '#c8d2e2'; x.fillRect(X + i, Y + j, 1, 1); n++; } } }
  }
  return c;
}
/* светящиеся окна: тёплые яркие пиксели работающих зданий и жилых изб */
function litWindows(C) {
  const [c, x] = ART.cv(C.W * 16, C.H * 16);
  for (const b of C.bl) {
    if (bState(b) !== 0 || (b.t === 'izba' && !(b.pop > 0))) continue;
    const q = bImgPos(b); if (!q) continue; const [img, X, Y] = q, w = img.width, h = img.height;
    const [t, tx] = ART.cv(w, h); tx.drawImage(img, 0, 0); const id = tx.getImageData(0, 0, w, h), d = id.data;
    for (let k = 0; k < d.length; k += 4) { const r = d[k], g = d[k + 1], bl = d[k + 2]; if (!(d[k + 3] > 0 && r > 190 && g > 140 && bl < 140 && r - bl > 90)) d[k + 3] = 0; }
    tx.putImageData(id, 0, 0); x.drawImage(t, X, Y);
  }
  return c;
}
/* снег на земле: упорядоченный дизеринг (как в DOS) с сугробами от плавного шума; вода и здания — без снега */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function snowGround(C, dens, M) {
  const W = (C.W + 2 * M) * 16, H = (C.H + 2 * M) * 16, [c, x] = ART.cv(W, H), id = x.createImageData(W, H), d = id.data, O = occ(C), nz = vnoise(71);
  const kindAt = (cx, cy) => { const a = clamp(cx - M, 0, C.W - 1), b = clamp(cy - M, 0, C.H - 1); return C.cells[b * C.W + a]; };
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const cx = px >> 4, cy = py >> 4, k = kindAt(cx, cy); if (k === 'W' || k === 'K') continue;
    const ix = cx - M, iy = cy - M, onB = ix >= 0 && iy >= 0 && ix < C.W && iy < C.H && O[iy * C.W + ix];
    const th = (BAYER[(py & 3) * 4 + (px & 3)] + .5) / 16, v = dens * (.65 + .7 * nz(px / 28, py / 22)) * (onB ? .35 : 1);
    if (th >= v) continue;
    const i = (py * W + px) * 4, sh = th < v * .55 ? [238, 243, 250] : [200, 212, 230]; d[i] = sh[0]; d[i + 1] = sh[1]; d[i + 2] = sh[2]; d[i + 3] = 255;
  }
  x.putImageData(id, 0, 0); return c;
}
/* город с полями вокруг: край сетки продолжается морем или лесом, чтобы город стоял в середине вида */
function cityFrame(C, M) {
  const W = (C.W + 2 * M) * 16, H = (C.H + 2 * M) * 16, [c, x] = ART.cv(W, H);
  for (let y = 0; y < C.H + 2 * M; y++) for (let xx = 0; xx < C.W + 2 * M; xx++) { const a = xx - M, b = y - M; if (a >= 0 && b >= 0 && a < C.W && b < C.H) continue; const k = C.cells[clamp(b, 0, C.H - 1) * C.W + clamp(a, 0, C.W - 1)]; x.drawImage(ART.cell(k === 'R' || k === 'T' ? 'L' : k, (xx * 7 + y * 13) & 3), xx * 16, y * 16); }
  x.drawImage(cityCanvas(C, null, 0, undefined, true), M * 16, M * 16);
  return c;
}
function winterScene(done) {
  const s = capital(), C = s && G.C[s.id];
  if (!C) return done();
  let t = 0; const N = 40, M = 10, OF = M * 16, CW = (C.W + 2 * M) * 16, CH = (C.H + 2 * M) * 16;
  sfx('snow'); music('winter');
  const base = cityFrame(C, M), roofs = snowRoofs(C), lit = litWindows(C), ground = [.25, .5, .72, .9].map(v => snowGround(C, v, M));
  // куда входит судно: вода у пристани; откуда — край вида со стороны моря
  const pr = C.bl.find(b => b.t === 'pristan'), side = C.side || 'E';
  let tgt = [OF + C.W * 16 - 40, OF + C.H * 8];
  if (pr) { const w = adjCells(C, pr.x, pr.y, 1, 1).find(([a, b]) => cellAt(C, a, b) === 'W'); if (w) tgt = [OF + w[0] * 16, OF + w[1] * 16]; }
  openOv('winter', (o, ov) => {
    const W = S.VW, H = S.VH, cnv = el('canvas', { cls: 'px', width: W, height: H }); cnv.style.width = W + 'px'; cnv.style.height = H + 'px';
    const x = cnv.getContext('2d'); x.imageSmoothingEnabled = false;
    const [work, wx] = ART.cv(CW, CH); wx.imageSmoothingEnabled = false;
    const WL = TX.WINTER || ['Конец навигации.'], cap = el('div', 'wcap', `Зима ${G.year}–${G.year + 1}`, el('div', 'wln', pickT(WL, G.year * 7 + 3)), el('div', 'dim', 'коснитесь, чтобы не ждать'));
    o.append(cnv, cap);
    const a = C.area, sc = Math.max(1, Math.ceil(Math.max(W / CW, H / CH))), vw = W / sc, vh = H / sc;
    const vx = clamp(Math.round(OF + (a[0] + a[2] + 1) * 8 - vw / 2), 0, Math.max(0, CW - vw)), vy = clamp(Math.round(OF + (a[1] + a[3] + 1) * 8 - vh / 2), 0, Math.max(0, CH - vh));
    const from = side === 'E' ? [vx + vw + 4, tgt[1]] : side === 'W' ? [vx - 20, tgt[1]] : side === 'S' ? [tgt[0], vy + vh + 4] : [tgt[0], vy - 20];
    const left = from[0] > tgt[0];
    const flakes = []; for (let i = 0; i < Math.round(W * H / 500); i++) flakes.push({ x: Math.random() * W, y: Math.random() * H, v: .6 + Math.random() * 1.6, s: Math.random() < .3 ? 2 : 1, ph: Math.random() * 6 });
    const fin = () => { if (ov.fin) return; ov.fin = 1; done(); };
    o.addEventListener('click', fin);
    ov.tick = () => {
      t++;
      const tt = Math.min(1, t / N);
      wx.drawImage(base, 0, 0);
      const gl = Math.min(3, Math.floor(tt * 4)); wx.drawImage(ground[gl], 0, 0);
      wx.globalAlpha = Math.min(1, tt * 1.6); wx.drawImage(roofs, OF, OF); wx.globalAlpha = 1;
      // судно идёт от края вида к пристани и встаёт у неё
      const sp = Math.min(1, t / (N * .75)), e = 1 - (1 - sp) * (1 - sp), sx = Math.round(from[0] + (tgt[0] - from[0]) * e), sy = Math.round(from[1] + (tgt[1] - from[1]) * e) + ((t >> 2) & 1);
      const sh = ART.ship('brig', '#e8e8e8');
      if (left) { wx.save(); wx.translate(sx + 16, sy); wx.scale(-1, 1); wx.drawImage(sh, 0, 0); wx.restore(); } else wx.drawImage(sh, sx, sy);
      // ночь опускается на город, окна загораются
      wx.fillStyle = `rgba(8,14,38,${(.12 + tt * .5).toFixed(3)})`; wx.fillRect(0, 0, CW, CH);
      wx.globalAlpha = clamp((tt - .15) * 1.6, 0, 1); wx.drawImage(lit, OF, OF); wx.globalAlpha = 1;
      x.drawImage(work, vx, vy, vw, vh, 0, 0, W, H);
      // снегопад поверх всего
      x.fillStyle = '#f2f6ff';
      for (const fl of flakes) { fl.y += fl.v; fl.x += Math.sin((t + fl.ph * 10) / 6) * .4 - .25; if (fl.y > H) { fl.y = -2; fl.x = Math.random() * W; } if (fl.x < 0) fl.x += W; x.fillRect(Math.round(fl.x), Math.round(fl.y), fl.s, fl.s); }
      if (t >= N + 8) fin();
    };
    ov.tick();
  });
}
/* ---------- эпилог: что стало с людьми; счёт наследия — как колонию запомнили ---------- */
function gameOver(o) {
  try { localStorage.removeItem(SLOT(0)); localStorage.removeItem(SLOTM(0)); } catch (e) { /* нет */ }
  closeOv(); sfx(o.k === 'liquid' ? 'lose' : 'fanfare');
  S.epi = Object.assign({ pg: 0 }, o); openOv('epi', (ov, st) => { st.redraw = () => drawEpi(ov); st.refit = st.redraw; drawEpi(ov); });
  music('final', { path: o.k === 'sold' ? 'sold' : o.k === 'liquid' ? 'liquid' : o.k === 'short' ? (G.finalSigned || pathLead() || 'K') : o.k });
}
function epiParagraphs(k) {
  const E = TX.EPI || {}, P = [];
  const main = E[k] || E[k === 'gubernia' ? 'gubernia' : 'short'];
  for (const p of [].concat(main || `${ENDN[k] || 'Итог'}: так закончилась история Российско-американской компании.`)) P.push([k, p]);
  const lg = legacyScore();
  const add = (key, cond, pk) => { if (cond && E[key]) P.push([pk || key, E[key]]); };
  add(lg.inn >= .8 ? 'villages_up' : 'villages_down', true, 'villages');
  add(lg.ot >= 40 ? 'otters_up' : 'otters_down', true, 'sea');
  add('creoles', lg.creoles > 30, 'school');
  add('schools', colonyHas('shkola'), 'school');
  add(G.signed.d14 === 'vax' || G.signed.d14 === 'toyon' ? 'smallpox_vax' : 'smallpox_god', !!G.signed.d14, 'smallpox');
  add(G.stat.wars ? 'wars_many' : 'wars_none', true, G.stat.wars ? 'war' : 'treaty');
  add('famine', G.stat.famine >= 3, 'famine');
  add('debt', G.gold < 0, 'debt');
  const ml = typeof manorLvl === 'function' ? manorLvl() : 0; add('manor', ml >= 4, 'manor');
  return { P, lg };
}
function drawEpi(ov) {
  const o = S.epi, k = o.k, { P, lg } = epiParagraphs(k);
  ov.innerHTML = '';
  const scr = el('div', 'scr wood epi');
  const per = 2, pages = Math.ceil(P.length / per); o.pg = clamp(o.pg, 0, pages);
  scr.append(hdr(ENDN[k] || 'Итог', `1799–${Math.min(G.year, G.mode === 'short' ? 1867 : 1930)} · ${G.gov ? G.gov.name : ''}`, btn('Новая игра', () => { closeOv(); openTitle(); }, 'sm g')));
  const body = el('div', 'mbody');
  const L = el('div', 'page epl'), R = el('div', 'page epr scroll');
  const pic2 = (key, W, H) => { const c = A2f('epi', key, W, H); return c ? pic(c, W, H, 'epic') : null; };
  if (o.pg < pages) {
    if (o.pg === 0) { const h = pic2(k, 200, 60); if (h) L.append(h); }
    for (const [key, t] of P.slice(o.pg * per, o.pg * per + per)) { if (o.pg > 0 || key !== k) { const c = pic2(key, 200, 50); if (c) L.append(c); } L.append(el('p', null, fmt(t))); }
  } else {
    L.append(el('div', 'eph', 'Летопись'));
    for (const l of G.log.slice(-12)) L.append(el('div', 'lsrc', l));
  }
  L.append(row(btn('◄', () => { o.pg = Math.max(0, o.pg - 1); drawEpi(ov); }, 'sm', o.pg <= 0), el('span', 'dim', ` стр. ${o.pg + 1} из ${pages + 1} `), btn('►', () => { o.pg = Math.min(pages, o.pg + 1); drawEpi(ov); }, 'sm', o.pg >= pages)));
  // пять картинок летописи и три числа
  const fk = 'flag_' + ({ sold: 'us', usterr: 'us', soviet: 'red', autonomy: 'auto', dominion: 'dom', freecity: 'free', white: 'white', corp: 'corp', gubernia: 'ru', short: 'rac', liquid: 'ru' }[k] || 'rac');
  const strip = el('div', 'estrip'); for (const key of ['city', 'villages', 'sea', 'manor', fk]) { const c = A2f('epi', key, 64, 40); if (c) strip.append(pic(c, 36, 22, 'epic2')); }
  R.append(strip);
  const v = lg.inn, ot = Math.round(lg.ot);
  R.append(el('div', 'eph', 'Что осталось после вас'),
    el('div', 'tr', el('span', null, 'Людей в селениях'), el('b', null, (v >= 1 ? 'больше, чем в 1799-м' : v >= .85 ? 'почти как в 1799-м' : v >= .6 ? 'на треть меньше' : v >= .4 ? 'вдвое меньше' : 'селения почти пусты') + (S.acct ? ` (${Math.round(v * 100)}%)` : ''))),
    el('div', 'tr', el('span', null, 'Калана в море'), el('b', null, stockWord(ot))),
    el('div', 'tr', el('span', null, 'Грамотных креолов'), el('b', null, lg.creoles > 0 ? String(lg.creoles) : 'ни одного')));
  const vt = lg.t > 40 ? 'добрая память' : lg.t > 0 ? 'спорное наследие' : 'тёмная страница';
  R.append(el('div', 'eph', `Как вас запомнили: ${vt}`));
  for (const p of lg.parts.filter(q => q[1])) R.append(el('div', 'tr', el('span', null, p[0].replace(' к 1799 году', '')), el('span', p[1] >= 0 ? 'good' : 'bad', S.acct ? sgn(p[1]) : (p[1] > 0 ? '▲' : '▼').repeat(clamp(Math.ceil(Math.abs(p[1]) / 8), 1, 3)))));
  R.append(el('div', 'tr', el('span', null, 'Заработано за все годы'), el('b', null, rubl(G.cum))));
  try { const mp = manorPic(160, 72); R.append(pic(mp, 160, 72, 'epic')); } catch (e) { /* без дома */ }
  body.append(L, R); scr.append(body); ov.append(scr);
}
