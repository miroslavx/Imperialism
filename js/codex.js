'use strict';
/* ================= КОЛОНИОПЕДИЯ =================
   Справочник в одно касание: «Кратко» — две строки, «Подробно» — по кнопке. Для альтернативной истории — «как было» и «у нас». */
const PED_CATS = [['about', 'Об игре'], ['rules', 'Правила'], ['dec', 'Указы'], ['path', 'Пути'], ['pw', 'Народы'], ['men', 'Люди'], ['fac', 'Фракции'], ['bld', 'Здания'], ['unit', 'Отряды'], ['mk', 'Рынки и товары'], ['disc', 'Открытия'], ['world', 'Мир вокруг'], ['ev', 'События']];
const pedTxt = v => (Array.isArray(v) ? v.map(p => `<p>${fmt(String(p))}</p>`).join('') : v ? `<p>${String(fmt(String(v))).split(/\n\n+/).join('</p><p>')}</p>` : '');
const pedSL = p => (p && typeof p === 'object' && !Array.isArray(p) ? { s: p.s || '', l: p.l || '' } : { s: '', l: p || '' });
function pedList(cat) {
  if (cat === 'about') return (Array.isArray(TX.ABOUT) ? TX.ABOUT : []).map((a, i) => [String(i), a.t || `Глава ${i + 1}`]);
  if (cat === 'rules') return (Array.isArray(TX.RULES) ? TX.RULES : []).map((a, i) => [String(i), a.t || `Правило ${i + 1}`]);
  if (cat === 'dec') return DEC_().filter(d => G.alt || d.tier <= 3).map(d => [d.id, `${d.n}. ${d.t}`]);
  if (cat === 'path') return Object.keys(DATA.PATHS).filter(k => k !== 'R' || G.alt).map(k => [k, DATA.PATHS[k].n]);
  if (cat === 'pw') return Object.keys(PW).filter(k => G.pw[k] && (G.pw[k].met || PW[k].inner)).map(k => [k, PW[k].s || PW[k].n]);
  if (cat === 'men') return DATA.GOVS.filter(g => G.alt || g.y[0] <= Math.max(G.year, 1820) || G.govs.some(o => o.k === g.k)).map(g => [g.k, g.name]).concat((G.govs || []).filter(g => !g.hist).map((g, i) => ['g' + i, g.name]));
  if (cat === 'fac') return Object.keys(DATA.FACS).filter(facActive).map(k => [k, DATA.FACS[k]]);
  if (cat === 'bld') return Object.keys(BL).filter(k => !BL[k].alt || G.alt).map(k => [k, BL[k].n]);
  if (cat === 'unit') return Object.keys(U).filter(k => U[k].cost !== undefined || ['war', 'boston', 'hbcs'].includes(k)).map(k => [k, U[k].n]);
  if (cat === 'mk') return Object.keys(DATA.MARKETS).filter(k => !DATA.MARKETS[k].alt || G.alt).map(k => ['m:' + k, DATA.MARKETS[k].n]).concat(Object.keys(DATA.GROUNDS).map(k => ['g:' + k, 'Угодье: ' + DATA.GROUNDS[k].n]));
  if (cat === 'disc') return (EVD_().DISC || []).filter(d => G.disc[d.id] || (G.discQ || []).some(q => q.id === d.id)).map(d => [d.id, `${d.n} (${d.y})`]);
  if (cat === 'world') return (EVD_().NEWS || []).filter(n => n.y <= G.year && (!n.alt || G.alt) && n.e).map((n, i) => [String(n.y) + ':' + i, `${n.y}: ${String(n.t).slice(0, 40)}`]);
  if (cat === 'ev') return Object.keys(G.fired).map(id => evById(id)).filter(e => e && e.t).map(e => [e.id, fmt(e.t)]);
  return [];
}
function pedArticle(cat, id) {
  const r = { t: '', pic: null, x: '', sub: '', more: '' };
  if (cat === 'about' || cat === 'rules') { const a = (cat === 'about' ? TX.ABOUT : TX.RULES || [])[+id]; if (!a) return r; r.t = a.t; r.x = pedTxt(a.x); r.pic = BOOK.vignette('desk', 120, 50); }
  else if (cat === 'dec') { const d = decById(id); if (!d) return r; const P = pedSL(d.ped); r.t = d.t; r.sub = `${d.th} · ${d.y}`; r.pic = BOOK.vignette(d.th, 120, 50); r.x = pedTxt(P.s || d.x) + '<p class=dim>Варианты: ' + d.o.map(o => o.n).join(' · ') + '</p>'; r.more = P.l; }
  else if (cat === 'path') { const P = DATA.PATHS[id]; if (!P) return r; const F = DECREES.FINALS[id]; r.t = P.n; r.sub = F ? `финал: ${F.t}` : ''; r.pic = BOOK.bigEmblem(id, 120, 50); const pp = pedSL(P.ped); r.x = pedTxt(P.d) + pedTxt(pp.s); r.more = pp.l; }
  else if (cat === 'pw') { const P = PW[id]; if (!P) return r; const pp = pedSL(P.ped); r.t = P.s || P.n; r.sub = P.self ? `самоназвание: ${P.self}` : ''; r.pic = por(P.por); r.x = (P.where ? `<p><b>Где:</b> ${P.where}</p>` : '') + pedTxt(pp.s || P.hist) + (P.game ? `<p class=dim>${P.game}</p>` : ''); r.more = pp.l; }
  else if (cat === 'men') {
    const g = DATA.GOVS.find(q => q.k === id) || (id[0] === 'g' ? (G.govs || []).filter(q => !q.hist)[+id.slice(1)] : null); if (!g) return r;
    r.t = g.name; r.sub = `${g.y ? g.y.join('–') : ''} ${g.origin || ''}`; r.pic = por(g.k || 'officer'); r.x = (g.traits ? `<p><b>Черты:</b> ${g.traits.map(t => `${t} — ${(DATA.TRAITS[t] || {}).d || ''}`).join('; ')}</p>` : '') + pedTxt(g.bio) + (g.quote ? `<p><i>«${g.quote}»</i></p>` : '');
  } else if (cat === 'fac') { const F = (TX.FAC || {})[id] || {}; r.t = DATA.FACS[id]; r.sub = G.fl[id] ? `вожак: ${G.fl[id].name}` : ''; r.pic = facMini(id); r.x = (F.who ? `<p>${F.who}</p>` : '') + (F.want ? `<p><b>Хотят:</b> ${F.want}</p>` : '') + (F.fear ? `<p><b>Боятся:</b> ${F.fear}</p>` : '') + (F.happy ? `<p><b>Довольны →</b> ${F.happy}</p>` : '') + (F.angry ? `<p><b>Злы →</b> ${F.angry}</p>` : '') + pedTxt(F.d) + `<p class=dim>Сейчас: ${moodWord(G.fac[id])}.</p>`; }
  else if (cat === 'bld') { const B = BL[id]; if (!B) return r; r.t = B.n; r.sub = B.cost ? `${B.cost} руб.${B.mat ? ` + ${GD[B.mat[0]].n.toLowerCase()} ${B.mat[1]}` : ''} · содержание ${B.upk}` : ''; r.pic = ART.bld(id, 0, 1); r.x = pedTxt(B.d || B.h2) + (B.f ? `<p><i>${B.f}</i></p>` : '') + (B.from ? `<p class=dim>С ${B.from} года.</p>` : ''); }
  else if (cat === 'unit') { const T0 = U[id]; if (!T0) return r; r.t = T0.n; r.sub = `атака ${T0.a} · защита ${T0.d} · ход ${T0.m}`; r.pic = T0.ship ? ART.ship(id, '#e8e8e8') : ART.fig(id); r.x = pedTxt(T0.d2) + (T0.f ? `<p><i>${T0.f}</i></p>` : ''); }
  else if (cat === 'mk') {
    if (id.startsWith('m:')) { const k = id.slice(2), M = DATA.MARKETS[k]; r.t = M.n; r.sub = mkDelayTxt(k); r.x = pedTxt(M.d) + `<p><b>Берёт:</b> ${Object.keys(M.buys).map(g => GD[g].n.toLowerCase()).join(', ') || '—'}</p><p><b>Продаёт:</b> ${Object.keys(M.sells).map(g => GD[g].n.toLowerCase()).join(', ')}</p>`; }
    else { const k = id.slice(2), Gr = DATA.GROUNDS[k]; r.t = Gr.n; r.sub = `каланов ${stockWord(G.gr[k].S)}`; r.x = pedTxt(Gr.d || 'Промысловые угодья: запас растёт быстрее всего в середине и почти не растёт у нуля — выбитое угодье оживает десятилетиями.'); }
  } else if (cat === 'disc') { const d = discById(id); if (!d) return r; r.t = d.n; r.sub = `${d.y}`; r.pic = A2f('engrave', id, 160, 120); r.x = `<p>${d.what || ''}</p>` + (d.fx || []).map(x => `<p>· ${x}</p>`).join('') + pedTxt(d.ped); }
  else if (cat === 'world') { const [y, i] = id.split(':'); const L = (EVD_().NEWS || []).filter(n => n.y <= G.year && (!n.alt || G.alt) && n.e); const n = L[+i]; if (!n) return r; r.t = `${n.y} год`; r.x = pedTxt(n.t); }
  else if (cat === 'ev') { const e = evById(id); if (!e) return r; r.t = fmt(e.t); r.sub = e.y ? `${e.y}` : 'случайное событие'; if (e.por) r.pic = por(e.por); const pp = pedSL(e.ped); r.x = pedTxt(pp.s || pp.l || 'Подробностей в архиве нет.'); r.more = pp.s ? pp.l : ''; }
  return r;
}
function openPed(cat, id) {
  if (!G) return;
  const back = S.ov && S.ov.kind !== 'ped' && S.ov.redraw ? { kind: S.ov.kind, fn: S.ov.reopen } : (S.pd && S.pd.back) || null;
  S.pd = { cat: cat || 'about', id: id ?? null, back };
  openOv('ped', (o, ov) => { ov.redraw = () => drawPed(o); ov.refit = ov.redraw; drawPed(o); });
}
function drawPed(o) {
  const V = S.pd; o.innerHTML = '';
  const scr = el('div', 'scr wood ped');
  scr.append(hdr('Колониопедия', (PED_CATS.find(c => c[0] === V.cat) || [0, ''])[1], btn('Выход', closeOv, 'sm r')));
  const body = el('div', 'mbody'), side = el('div', 'pdside scroll'), pg = el('div', 'page mread scroll');
  const cats = el('div', 'pdcats');
  for (const [k, n] of PED_CATS) cats.append(btn(n, () => { V.cat = k; V.id = null; sfx('page'); drawPed(o); }, 'sm' + (V.cat === k ? ' on' : '')));
  side.append(cats);
  const list = pedList(V.cat);
  if (V.id === null && list.length) V.id = list[0][0];
  for (const [id, n] of list) side.append(el('div', { cls: 'pdi' + (id === V.id ? ' on' : ''), on: () => { V.id = id; sfx('page'); drawPed(o); } }, n));
  if (!list.length) side.append(el('div', 'dim', V.cat === 'ev' ? 'События появятся здесь, когда случатся.' : 'Пока пусто.'));
  const a = V.id !== null ? pedArticle(V.cat, V.id) : null;
  if (a && a.t) {
    pg.append(el('div', 'pt big', a.t)); if (a.sub) pg.append(el('div', 'cap', a.sub));
    if (a.pic) { const w = a.pic.width > 40 ? Math.min(120, a.pic.width) : a.pic.width * 2, h = Math.round(a.pic.height * w / a.pic.width); pg.append(el('div', 'vig pdv', pic(a.pic, w, h))); }
    pg.append(el('div', { cls: 'pdx', html: a.x }));
    if (a.more) { const mb = el('div', { cls: 'pdx more2', html: pedTxt(a.more) }); mb.style.display = 'none'; pg.append(btn('Подробно', ev => { mb.style.display = mb.style.display === 'none' ? 'block' : 'none'; ev.currentTarget.style.display = 'none'; }, 'sm'), mb); }
  }
  body.append(side, pg); scr.append(body); o.append(scr);
  const more = () => pg.classList.toggle('more', pg.scrollHeight - pg.clientHeight - pg.scrollTop > 4);
  pg.addEventListener('scroll', more); requestAnimationFrame(more);
}
function pedBtn(cat, id) { const b = btn('', () => openPed(cat, id), 'sm pedb', false, 'Колониопедия'); b.append(pic(icon('book'), 9, 9), el('span', null, ' Колониопедия')); return b; }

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
