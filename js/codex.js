'use strict';
/* ================= КОЛОНИОПЕДИЯ =================
   Справочник и книга для чтения разом. Слева — разделы и статьи, справа — страница: зарисовка, что это даёт в игре,
   и как было на самом деле. Альтернативная история всегда отделена словами «как было» и «у нас». */
const PED_CATS = [
  ['about', 'Об игре', 'book'], ['rules', 'Правила', 'need'], ['chron', 'Хроника: как было', 'year'], ['place', 'Места', 'map'], ['gloss', 'Словарь', 'mail'],
  ['pw', 'Народы Аляски', 'trust'], ['men', 'Люди', 'cab'], ['tier', 'Сословия', 'city'], ['fac', 'Фракции', 'order'],
  ['bld', 'Постройки', 'city'], ['unit', 'Отряды и суда', 'ship'], ['goods', 'Товары', 'coin'], ['mk', 'Рынки и угодья', 'otter'],
  ['dec', 'Указы', 'book'], ['path', 'Пути колонии', 'map'], ['dept', 'Петербург', 'trust'], ['agr', 'Договорённости', 'mail'],
  ['disc', 'Открытия века', 'fire'], ['world', 'Вести из-за рубежа', 'ship'], ['ev', 'Что случилось у нас', 'year']
];
const pedP = v => [].concat(v || []).filter(Boolean).map(p => `<p>${fmt(String(p))}</p>`).join('');
const pedTxt = v => (Array.isArray(v) ? pedP(v) : v ? `<p>${String(fmt(String(v))).split(/\n\n+/).join('</p><p>')}</p>` : '');
const pedSL = p => (p && typeof p === 'object' && !Array.isArray(p) ? { s: p.s || '', l: p.l || '' } : { s: '', l: p || '' });
const pedIng = t => (t ? `<div class=ing><b>В игре</b>${fmt(t)}</div>` : '');
const pedFl = t => (t ? `<p class=fl>${fmt(t)}</p>` : '');
const pedSec = t => `<div class=pdsec>${t}</div>`;
const FIGPOR = { shelikhov: 'merchant', shelikhova: 'widow', lisyansky: 'captain', netsvetov: 'priest', katlian: 'tl_raven', khlebnikov: 'prikaz', scheffer: 'lekar', pankov: 'toyon_a', tarakanov: 'promysh', seward: 'consul_us' };
const PLACEPIC = { kodiak: ['epi', 'villages'], pavl: ['aud', 'pier'], threesaints: ['aud', 'barabara'], sitka: ['epi', 'sea'], novoarh: ['epi', 'city'], kekur: ['epi', 'manor'], oldharbor: ['eng', 'sitka1804'], unalaska: ['aud', 'barabara'], pribilof: ['vig', 'Промысел и труд'], kenai: ['aud', 'camp'], nuchek: ['aud', 'gate'], yakutat: ['aud', 'clanhouse'], ross: ['eng', 'ross'], ozersky: ['aud', 'camp'], dionisy: ['aud', 'gate'], okhotsk: ['vig', 'Торговля и деньги'], kyakhta: ['vig', 'Торговля и деньги'] };
function pedPic(kind, key) {
  try {
    if (kind === 'epi') return A2f('epi', key, 200, 60);
    if (kind === 'aud') return A2f('audBg', key, 320, 120, 0);
    if (kind === 'eng') return A2f('engrave', key, 160, 96);
    if (kind === 'vig') return BOOK.vignette(key, 160, 60);
  } catch (e) { /* без картинки */ }
  return null;
}
/* хроника по главам */
const CHRON_PARTS = [[1741, 1783, 'Промышленники идут на восток'], [1784, 1798, 'Шелихов и его наследники'], [1799, 1818, 'Годы Баранова'], [1819, 1840, 'Флотские правители'], [1841, 1867, 'Последняя четверть века']];
/* словарь страницами по шесть-семь слов */
function glossPages() { const G0 = LW.GLOSS || [], out = []; for (let i = 0; i < G0.length; i += 7) { const ch = G0.slice(i, i + 7); out.push({ t: `${ch[0].t} — ${ch[ch.length - 1].t}`, L: ch }); } return out; }
function pedList(cat) {
  if (cat === 'about') return (Array.isArray(TX.ABOUT) ? TX.ABOUT : []).map((a, i) => [String(i), a.t || `Глава ${i + 1}`]);
  if (cat === 'rules') return (Array.isArray(TX.RULES) ? TX.RULES : []).map((a, i) => [String(i), a.t || `Правило ${i + 1}`]);
  if (cat === 'chron') return LW.CHRON ? CHRON_PARTS.map((c, i) => [String(i), `${c[0]}–${c[1]}. ${c[2]}`]) : [];
  if (cat === 'place') return (LW.PLACES || []).map(q => [q.k, q.t]);
  if (cat === 'gloss') return glossPages().map((g, i) => [String(i), g.t]);
  if (cat === 'dec') return DEC_().filter(d => G.alt || d.tier <= 3).map(d => [d.id, `${d.n}. ${d.t}`]);
  if (cat === 'path') return Object.keys(DATA.PATHS).filter(k => k !== 'R' || G.alt).map(k => [k, DATA.PATHS[k].n]);
  if (cat === 'pw') return Object.keys(PW).filter(k => G.pw[k] && (G.pw[k].met || PW[k].inner)).map(k => [k, PW[k].s || PW[k].n]);
  if (cat === 'men') return DATA.GOVS.filter(g => G.alt || g.y[0] <= Math.max(G.year, 1820) || G.govs.some(o => o.k === g.k)).map(g => [g.k, g.name]).concat((G.govs || []).filter(g => !g.hist).map((g, i) => ['g' + i, g.name])).concat((LP.FIGURES || []).map(f => ['f:' + f.k, f.t]));
  if (cat === 'fac') return Object.keys(DATA.FACS).filter(facActive).map(k => [k, DATA.FACS[k]]);
  if (cat === 'tier') return [1, 2, 3, 4, 5].filter(k => DATA.TIERS[k] && (!DATA.TIERS[k].alt || G.alt)).map(k => [String(k), DATA.TIERS[k].n]);
  if (cat === 'bld') return Object.keys(BL).filter(k => !BL[k].alt || G.alt).map(k => [k, BL[k].n]);
  if (cat === 'unit') return Object.keys(U).filter(k => U[k].cost !== undefined || ['war', 'boston', 'hbcs'].includes(k) || (G.alt && ['jpn', 'usc', 'prosp', 'red', 'white'].includes(k))).map(k => [k, U[k].n]);
  if (cat === 'goods') return Object.keys(GD).filter(k => !['cans', 'gold'].includes(k) || G.alt || G.year >= 1850).map(k => [k, GD[k].n]);
  if (cat === 'mk') return Object.keys(DATA.MARKETS).filter(k => !DATA.MARKETS[k].alt || G.alt).map(k => ['m:' + k, DATA.MARKETS[k].n]).concat(Object.keys(DATA.GROUNDS).map(k => ['g:' + k, 'Угодье: ' + DATA.GROUNDS[k].n]));
  if (cat === 'dept') return Object.keys(DATA.DEPTS).filter(k => G.alt || DATA.DEPTS[k].from <= 1867).map(k => [k, DATA.DEPTS[k].n]);
  if (cat === 'agr') return DATA.AGREE.map(a => [a.k, a.n]);
  if (cat === 'disc') return (EVD_().DISC || []).filter(d => G.disc[d.id] || (G.discQ || []).some(q => q.id === d.id)).map(d => [d.id, `${d.n} (${d.y})`]);
  if (cat === 'world') return (EVD_().NEWS || []).filter(n => n.y <= G.year && (!n.alt || G.alt)).map((n, i) => [String(i), `${n.y}: ${String(n.t).replace(/\(письмо[^)]*\)\s*/, '').slice(0, 34)}…`]);
  if (cat === 'ev') return Object.keys(G.fired).map(id => evById(id)).filter(e => e && e.t).map(e => [e.id, fmt(e.t)]);
  return [];
}
function pedArticle(cat, id) {
  const r = { t: '', pic: null, x: '', sub: '' };
  if (cat === 'about' || cat === 'rules') { const a = (cat === 'about' ? TX.ABOUT : TX.RULES || [])[+id]; if (!a) return r; r.t = a.t; r.x = pedTxt(a.x); r.pic = cat === 'about' ? BOOK.vignette('desk', 160, 56) : null; }
  else if (cat === 'chron') {
    const c = CHRON_PARTS[+id]; if (!c) return r; r.t = c[2]; r.sub = `${c[0]}–${c[1]} · как было на самом деле`; r.pic = pedPic('vig', ['Промысел и труд', 'Народы и вера', 'Город и снабжение', 'Флот и граница', 'Власть и суд'][+id]);
    r.x = (LW.CHRON || []).filter(q => q.y >= c[0] && q.y <= c[1]).map(q => `<div class=chr><b>${q.y}</b><span>${fmt(q.t)}</span></div>`).join('');
  } else if (cat === 'place') { const q = (LW.PLACES || []).find(z => z.k === id); if (!q) return r; r.t = q.t; r.sub = q.sub || ''; const pp = PLACEPIC[id] || ['aud', 'tundra']; r.pic = pedPic(pp[0], pp[1]); r.x = pedP(q.l); }
  else if (cat === 'gloss') { const g = glossPages()[+id]; if (!g) return r; r.t = 'Словарь'; r.sub = g.t; r.x = g.L.map(w => `<p><b>${w.t}.</b> ${fmt(w.x)}</p>`).join(''); }
  else if (cat === 'dec') { const d = decById(id); if (!d) return r; const P = pedSL(d.ped); r.t = d.t; r.sub = `${d.th} · ${d.y} год`; r.pic = BOOK.vignette(d.th, 160, 56); r.x = pedFl(d.x) + pedTxt(P.s) + pedTxt(P.l) + pedSec('Что можно решить') + d.o.map(o => `<p><b>${o.n}.</b> ${o.say ? `«${String(o.say).replace(/^[«"]|[»"]$/g, '')}»` : ''}</p>`).join(''); }
  else if (cat === 'path') { const P = DATA.PATHS[id]; if (!P) return r; const F = DECREES.FINALS[id], lo = P.lore || {}; r.t = P.n; r.sub = F ? `в конце пути — «${F.t}»` : ''; r.pic = BOOK.bigEmblem(id, 160, 56); const pp = pedSL(P.ped); r.x = `<p><b>${fmt(P.d || '')}</b></p>` + pedP(lo.l) + (pp.s || pp.l ? pedSec('В игре и на самом деле') + pedTxt(pp.s) + pedTxt(pp.l) : ''); }
  else if (cat === 'pw') { const P = PW[id]; if (!P) return r; const pp = pedSL(P.ped); r.t = P.s || P.n; r.sub = P.self ? `сами себя зовут: ${P.self}` : ''; r.pic = por(P.por); r.x = (P.greet ? pedFl(P.greet) : '') + (pp.s ? `<p><b>${pp.s}</b></p>` : '') + (P.where ? `<p>${P.where}</p>` : '') + (P.life ? pedSec('Как живут') + pedTxt(P.life) : '') + pedSec('Встреча с русскими') + pedTxt(P.hist) + pedTxt(pp.l) + pedIng(P.game); }
  else if (cat === 'men') {
    if (id.startsWith('f:')) { const f = (LP.FIGURES || []).find(q => q.k === id.slice(2)); if (!f) return r; r.t = f.t; r.sub = [f.y, f.role].filter(Boolean).join(' · '); const pk = ART.POR && ART.POR[f.k] ? f.k : FIGPOR[f.k]; r.pic = pk ? por(pk) : null; r.x = pedP(f.l); return r; }
    const g = DATA.GOVS.find(q => q.k === id) || (id[0] === 'g' ? (G.govs || []).filter(q => !q.hist)[+id.slice(1)] : null); if (!g) return r;
    r.t = g.name; r.sub = [g.y ? (g.y[0] === g.y[1] ? `правил в ${g.y[0]}` : `правил в ${g.y.join('–')}`) : '', g.origin].filter(Boolean).join(' · '); r.pic = por(g.k || 'officer');
    r.x = (g.quote ? pedFl(String(g.quote).replace(/^«?/, '«').replace(/»?\.?$/, '»')) : '') + (g.lore ? pedP(g.lore.l) : pedTxt(g.bio)) + (g.traits && g.traits.length ? pedIng(g.traits.map(t => `<b style="display:inline">${t}.</b> ${(DATA.TRAITS[t] || {}).d || ''}`).join(' ')) : '') + (g.quote ? '<p class=dim>Слова под портретом придуманы для игры; в документах их нет.</p>' : '');
  } else if (cat === 'fac') { const F = (TX.FAC || {})[id] || {}; r.t = DATA.FACS[id]; r.sub = G.fl[id] ? `сейчас за них говорит ${G.fl[id].name}` : ''; r.pic = facMini(id); r.x = (F.who ? `<p><b>${F.who}</b></p>` : '') + pedTxt(F.d) + (F.want ? `<p><b>Чего хотят.</b> ${F.want}</p>` : '') + (F.fear ? `<p><b>Чего боятся.</b> ${F.fear}</p>` : '') + pedIng([F.happy, F.angry].filter(Boolean).map(t => String(t).replace(/^(Довольны|Злы) → /, (m, w) => `${w === 'Довольны' ? 'Когда довольны' : 'Когда злы'}: `)).join(' ') + ` Сегодня вожак ${moodWord(G.fac[id])}.`); }
  else if (cat === 'tier') { const T0 = DATA.TIERS[+id]; if (!T0) return r; const lo = T0.lore || {}; r.t = T0.n; r.sub = `живут так: ${T0.house.toLowerCase()}`; r.pic = ART.bld('izba', 0, +id); r.x = (lo.s ? `<p><b>${lo.s}</b></p>` : '') + pedP(lo.l) + pedIng(`Чтобы они поселились и не съехали, им нужно: ${T0.needs.map(q => DATA.NEEDN[q]).join(', ')}. ${(SHOPW[T0.shop] || '').replace(/^./, c => c.toUpperCase())}.${T0.from ? ` Появляются не раньше ${T0.from} года.` : ''}`); }
  else if (cat === 'bld') {
    const B = BL[id]; if (!B) return r; const lo = B.lore || {}; r.t = B.n; r.pic = ART.bld(id, 0, 1);
    r.sub = B.cost ? `стройка — ${B.cost} руб.${B.mat ? ` и ${matTxt(B.mat)}` : ''}; в год — ${B.upk} руб.` : '';
    const lv = B.lv ? B.lv.filter(Boolean).map(L => `${L.n.toLowerCase()}${L.from ? ` (с ${L.from} года)` : ''}`).join(' → ') : '';
    r.x = pedFl(B.f) + (lo.s ? `<p><b>${lo.s}</b></p>` : '') + pedIng((lo.g || B.d || '') + (B.jobs ? ` Работают здесь: ${jobsTxt(B.jobs)}.` : '') + (lv ? ` Растёт: ${lv}.` : '') + (B.from ? ` Строить можно с ${B.from} года.` : '')) + (lo.l ? pedSec('Как было') + pedP(lo.l) : pedTxt(B.d));
  } else if (cat === 'unit') { const T0 = U[id]; if (!T0) return r; const lo = T0.lore || {}; r.t = T0.n; r.sub = T0.civ ? 'люди мирные' : scaleOf('might', T0.a + T0.d)[1] + (S.acct ? ` · удар ${T0.a}, стойкость ${T0.d}, ход ${T0.m}` : ''); r.pic = T0.ship ? ART.ship(id, '#e8e8e8') : ART.fig(id); r.x = pedFl(T0.f) + (lo.s ? `<p><b>${lo.s}</b></p>` : '') + pedIng((lo.g || T0.d2 || '') + (T0.cost ? ` Нанять — ${T0.cost} руб., потом ${T0.up} руб. в год.` : '') + (T0.from ? ` Не раньше ${T0.from} года.` : '')) + (lo.l ? pedSec('Как было') + pedP(lo.l) : ''); }
  else if (cat === 'goods') {
    const g0 = GD[id]; if (!g0) return r; const lo = g0.lore || {}; r.t = g0.n; r.pic = ART.good(id); r.sub = g0.exp ? 'идёт на продажу' : g0.imp ? 'привозное' : g0.mat ? 'для стройки' : 'еда';
    const buy = Object.keys(DATA.MARKETS).filter(m => DATA.MARKETS[m].buys[id] && (!DATA.MARKETS[m].alt || G.alt)).map(m => DATA.MARKETS[m].n), sell = Object.keys(DATA.MARKETS).filter(m => DATA.MARKETS[m].sells[id] && (!DATA.MARKETS[m].alt || G.alt)).map(m => DATA.MARKETS[m].n);
    r.x = `<p><b>${lo.s || g0.d || ''}</b></p>` + pedP(lo.l) + pedIng([g0.d && lo.s ? g0.d : '', buy.length ? `Покупают: ${buy.join(', ')}.` : '', sell.length ? `Привозят: ${sell.join(', ')}.` : '', `На складе сейчас: ${Math.floor(id === 'food' ? G.food : G.st[id] || 0)}.`].filter(Boolean).join(' '));
  } else if (cat === 'mk') {
    if (id.startsWith('m:')) { const k = id.slice(2), M = DATA.MARKETS[k], TM = (TX.MARKETS || {})[k] || {}, lo = M.lore || {}; r.t = M.n; r.sub = TM.route || ''; r.pic = pedPic('vig', k === 'spb' || k === 'kanton' || k === 'vlad' ? 'Флот и граница' : 'Торговля и деньги'); r.x = `<p><b>${M.d || ''}</b></p>` + pedP(lo.l) + pedIng((lo.g ? lo.g + ' ' : '') + `Берут: ${Object.keys(M.buys).map(g => GD[g].n.toLowerCase()).join(', ') || 'ничего'}. Продают: ${Object.keys(M.sells).map(g => GD[g].n.toLowerCase()).join(', ')}. ${mkOpen(k) ? 'Сейчас торг идёт.' : 'Сейчас торга нет: ' + mkWhy(k) + '.'}`); }
    else { const k = id.slice(2), Gr = DATA.GROUNDS[k], lo = Gr.lore || {}; r.t = Gr.n; r.sub = `сейчас зверя ${stockWord(G.gr[k].S)}`; r.pic = pedPic('vig', 'Промысел и труд'); r.x = `<p><b>${Gr.d || ''}</b></p>` + pedP(lo.l) + pedIng('Одна партия на богатом угодье берёт примерно столько, сколько зверя прибывает за год. Две уже выбивают его, а выбитое угодье оживает десятилетиями. Указ о заповедных годах даёт зверю передышку.'); }
  } else if (cat === 'dept') { const D = DATA.DEPTS[id]; if (!D) return r; const lo = D.lore || {}; r.t = D.n; r.sub = D.sign || ''; r.pic = por(D.por); r.x = (D.d ? `<p><b>${D.d}</b></p>` : '') + pedP(lo.l) + pedIng([D.wants && `Чего хочет: ${D.wants}`, D.gives && `Чем поможет: ${D.gives}`, D.harms && `Чем опасен: ${D.harms}`].filter(Boolean).join(' ')); }
  else if (cat === 'agr') { const a = DATA.AGREE.find(q => q.k === id); if (!a) return r; const lo = a.lore || {}; r.t = a.n; r.pic = pedPic('vig', 'Народы и вера'); r.x = (a.d ? `<p><b>${a.d}</b></p>` : '') + pedP(lo.l) + pedIng(`Даёт: ${String(a.give).replace(/\.$/, '').replace(/^./, c => c.toLowerCase())}. Стоит: ${String(a.pay).replace(/\.$/, '').replace(/^./, c => c.toLowerCase())}${a.gold ? `, ${a.gold} руб.` : ''}.${a.tl ? ' Только с тлингитами.' : ''}`); }
  else if (cat === 'disc') { const d = discById(id); if (!d) return r; r.t = d.n; r.sub = `${d.y} год`; r.pic = A2f('engrave', id, 160, 96); r.x = `<p><b>${d.what || ''}</b></p>` + pedTxt(d.ped) + pedIng((d.fx || []).join('. ') + '.'); }
  else if (cat === 'world') { const L = (EVD_().NEWS || []).filter(n => n.y <= G.year && (!n.alt || G.alt)); const n = L[+id]; if (!n) return r; r.t = `Вести ${n.y} года`; r.sub = n.src ? `«${n.src}»` : ''; r.pic = pedPic('vig', 'Флот и граница'); r.x = pedTxt(n.t); }
  else if (cat === 'ev') { const e = evById(id); if (!e) return r; r.t = fmt(e.t); r.sub = e.y ? `${e.y} год` : 'из тех, что бывают в любой год'; if (e.pic) r.pic = A2f('engrave', e.pic, 160, 96); else if (e.por) r.pic = por(e.por); const pp = pedSL(e.ped); r.x = pedFl(e.x) + (pedTxt(pp.s) + pedTxt(pp.l) || '<p class=dim>В архиве об этом больше ничего нет.</p>'); }
  return r;
}
function openPed(cat, id) {
  if (!G) return;
  S.pd = { cat: cat || null, id: id ?? null, menu: !cat };
  openOv('ped', (o, ov) => { ov.redraw = () => drawPed(o); ov.refit = ov.redraw; ov.back = () => { if (S.pd && !S.pd.menu) { S.pd.menu = true; sfx('page'); drawPed(o); } else closeOv(); }; drawPed(o); });
}
function drawPed(o) {
  const V = S.pd; o.innerHTML = '';
  const scr = el('div', 'scr wood ped');
  const cn = (PED_CATS.find(c => c[0] === V.cat) || [0, ''])[1];
  scr.append(hdr('Колониопедия', V.menu || !V.cat ? 'справочник и книга для чтения' : cn, btn('Выход', closeOv, 'sm r')));
  const body = el('div', 'mbody'), side = el('div', 'pdside scroll'), pg = el('div', 'page mread scroll');
  if (V.menu || !V.cat) {
    side.append(el('div', 'pdh', 'Разделы'));
    for (const [k, n, ic] of PED_CATS) { const cnt0 = pedList(k).length; side.append(el('div', { cls: 'pdi pdc' + (cnt0 ? '' : ' none'), on: () => { V.cat = k; V.id = null; V.menu = false; sfx('page'); drawPed(o); } }, pic(icon(ic), 9, 9), el('span', null, ' ' + n))); }
    const T0 = TX.PEDIA || {};
    pg.append(el('div', 'pt big', T0.t || 'Колониопедия'), el('div', 'vig pdv', pic(BOOK.vignette('desk', 160, 56), 160, 56)), el('div', { cls: 'pdx', html: pedP(T0.x || 'Выберите раздел слева.') }));
  } else {
    side.append(btn('◄ Разделы', () => { V.menu = true; sfx('page'); drawPed(o); }, 'sm wide'), el('div', 'pdh', cn));
    const list = pedList(V.cat);
    if (V.id === null && list.length) V.id = list[0][0];
    for (const [id, n] of list) { const it = el('div', { cls: 'pdi' + (id === V.id ? ' on' : ''), on: () => { V.id = id; sfx('page'); drawPed(o); } }, n); side.append(it); if (id === V.id) requestAnimationFrame(() => { if (it.offsetTop > side.clientHeight - 20) side.scrollTop = it.offsetTop - side.clientHeight / 2; }); }
    if (!list.length) side.append(el('div', 'dim', V.cat === 'ev' ? 'Пусто: события запишутся сюда, когда случатся.' : V.cat === 'disc' ? 'Пусто: о новинках сообщит почта.' : 'Пока пусто.'));
    const a = V.id !== null ? pedArticle(V.cat, V.id) : null;
    if (a && a.t) {
      pg.append(el('div', 'pt big', a.t)); if (a.sub) pg.append(el('div', 'cap', a.sub));
      if (a.pic) { const big = a.pic.width > 60, w = big ? Math.min(160, a.pic.width) : a.pic.width * 2, h = Math.round(a.pic.height * w / a.pic.width); pg.append(el('div', 'vig pdv', pic(a.pic, w, h))); }
      pg.append(el('div', { cls: 'pdx', html: a.x }));
      // листать соседние статьи
      const i = list.findIndex(q => q[0] === V.id);
      pg.append(el('div', 'row pdnav', btn('◄', () => { V.id = list[(i - 1 + list.length) % list.length][0]; sfx('page'); drawPed(o); }, 'sm'), el('span', 'dim', ` ${i + 1} из ${list.length} `), btn('►', () => { V.id = list[(i + 1) % list.length][0]; sfx('page'); drawPed(o); }, 'sm')));
    } else pg.append(el('div', { cls: 'pdx', html: '<p class=dim>В этом разделе пока нет страниц.</p>' }));
  }
  body.append(side, pg); scr.append(body); o.append(scr);
  const more = () => pg.classList.toggle('more', pg.scrollHeight - pg.clientHeight - pg.scrollTop > 4);
  pg.addEventListener('scroll', more); requestAnimationFrame(more);
}
function pedBtn(cat, id) { const b = btn('', () => openPed(cat, id), 'sm pedb', false, 'Колониопедия'); b.append(pic(icon('book'), 9, 9), el('span', null, ' Читать в Колониопедии')); return b; }

/* ================= КАРТОЧКИ ПОМОЩИ: по одной мысли, в первый раз на каждом экране ================= */
const HELP0 = {
  map: ['Карта Аляски', 'Коснитесь отряда, потом клетки — он пойдёт туда. Байдарочные партии ведите на угодья: подписи на воде говорят, много ли там каланов. Тянуть — двигать карту, колесо или щипок — масштаб.'],
  city: ['Город', 'Выберите здание в ленте внизу и коснитесь клетки: справа видно, как изменится прогноз года. Дома растут по ярусам, когда закрыты нужды. Дерево к дереву горит цепочкой.'],
  cabinet: ['Кабинет правителя', 'Книга указов, почта, глобус с рынками, портреты Петербурга, дверь для аудиенций. Отсюда правят колонией.'],
  book: ['Книга указов', 'За навигацию — одна печать. Вариант указа двигает колонию по одному из пяти путей; связки двух указов игра подсвечивает заранее.'],
  mail: ['Почта', 'После зимовки здесь отчёт конторщика и письма. Срочные откроются сами; остальные ждут до следующей зимовки, потом ответит секретарь.'],
  markets: ['Рынки', 'Каждый рынок берёт свои товары в своём объёме: полоска показывает, сколько ещё возьмут по полной цене. Ничего не покупается само — хлеб и товары только по заказу.'],
  peoples: ['Народы Аляски', 'Отношения — пять ступеней. Подарок одному народу — не чаще раза в год. Договорённость с одним родом не связывает другой.'],
  petersburg: ['Петербург', 'Доверие — среднее расположение ведомств. Два прошения в год; ответ приходит со следующей почтой.'],
  aud: ['Аудиенция', 'Собеседник помнит прошлые разговоры. Обещания записываются в журнал: нарушенное снимает вдвое больше, чем давало.'],
  ships: ['Суда', 'Судно у своей пристани можно отправить в рейс: цена известна при погрузке, деньги — когда вернётся.']
};
function helpCard(k) {
  if (!S.seen) S.seen = {};
  if (S.seen['h_' + k] || !G || !HELP0[k]) return;
  S.seen['h_' + k] = 1; prefSave();
  const H = TX.HELP && TX.HELP[k];
  const t = (H && (H.t || H.n)) || HELP0[k][0], x = (H && (H.x || H.d)) || HELP0[k][1];
  const img = A2f('help', k, 150, 60);
  setTimeout(() => dlg({ title: t, img, imgW: 75, imgH: 30, por: img ? null : 'prikaz', text: fmt(x), opts: [{ n: 'Понятно' }] }), 30);
}
