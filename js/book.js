'use strict';
/* ================= КНИГА УКАЗОВ =================
   Дерево решений на 130 лет: 41 указ в пяти ярусах, пять путей, связки, финальные указы, срочные указы с таймером.
   Разворот: слева картинка, вступление и Колониопедия; справа карточки вариантов из четырёх строк. */
const TIERN = ['', 'Годы Баранова · 1799-1818', 'Флотские правители · 1818-1844', 'Третий устав · 1844-1867', 'Русская Аляска · 1867-1905', 'Смута · 1905-1930'];
function openBook(id) { S.bv = { id: id || (S.bv && S.bv.id) || null }; openOv('book', (o, ov) => { ov.redraw = () => drawBook(o); ov.refit = ov.redraw; drawBook(o); }); helpCard('book'); }
const decTitle = d => `${d.n}. ${d.t}`;
const decList = () => DEC_().slice().sort((a, b) => a.tier - b.tier || a.y - b.y || a.n - b.n);
const facMini = (k, v) => A2f('mini', k, moodOf(v ?? (G.fac[k] ?? 50))) || BOOK.mini(k);
function pips(v, col, n = FIN_AT) { const w = el('span', 'pips'); for (let i = 0; i < n; i++) w.append(el('i', i < v ? { st: { background: col } } : null)); return w; }
function pageBox(inner) { const w = el('div', 'pw'); w.append(inner); for (const c of ['tl', 'tr', 'bl', 'br']) w.append(pic(BOOK.corner(), 12, 12, 'cn ' + c)); return w; }
/* лица фракций с подписью и стрелками; по нажатию - фраза вожака */
function faces(fac) {
  const w = el('span', 'rx');
  for (const k in fac || {}) {
    if (k === 'all') { w.append(el('span', 'rxi dn', `все ${fac[k] > 0 ? '▲' : '▼'}`)); continue; }
    const v = fac[k], F = TX.FAC && TX.FAC[k], say = F && F.say && (v > 0 ? F.say.up : F.say.down), ld = G.fl[k];
    const tt = `${DATA.FACS[k] || k}${ld ? ` (${ld.name})` : ''}: ${say && say.length ? '"' + say[(G.year + k.length) % say.length] + '"' : v > 0 ? 'одобрят' : 'будут недовольны'}`;
    w.append(el('span', { cls: 'rxi', title: tt, on: ev => { ev.stopPropagation(); toast(tt, 120); sfx('blip'); } }, pic(facMini(k), 12, 12), el('span', 'fs', DATA.FACSH[k] || k), el('span', v > 0 ? 'up' : 'dn', (v > 0 ? '▲' : '▼').repeat(Math.min(3, Math.abs(v))))));
  }
  return w;
}
function stampFx(k) { const host = document.querySelector('#ov .scr'); if (!host) return; const s = el('div', 'stampfx', pic(BOOK.seal(k || 'D'), 52, 60)); host.append(s); sfx('stamp', { path: k }); setTimeout(() => s.remove(), 1100); }
function swipe(node, prev, next) {
  let x0 = null, y0 = 0;
  node.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; });
  node.addEventListener('pointerup', e => { if (x0 === null) return; const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null; const min = 48 / (S.s || 1); if (Math.abs(dx) > Math.max(min, Math.abs(dy) * 1.6)) { sfx('page'); (dx < 0 ? next : prev)(); } });
}
function sealsTxt() {
  const u = (G.urg || []).length;
  return (G.seals > 1 ? `на столе ${numW(G.seals)} печати` : G.seals === 1 ? 'печать на столе' : 'печать вернут весной') + (u ? ` · ${u === 1 ? 'одно дело не ждёт' : `не ждут ${numW(u)} дела`}` : '');
}
/* подпись варианта: карточка подтверждения в четыре строки */
function signCard(d, o) {
  const why = signWhy(d, o), cb = comboHint(d, o);
  const pk = Object.keys(o.path || {});
  dlg({ title: decTitle(d), por: d.who || 'prikaz', wide: 1, text: `<b>${o.n}</b>${o.say ? `<br><i class=say>"${o.say.replace(/^[""]|[""]$/g, '')}"</i>` : ''}<br><span class=good>Что даст: ${o.give}.</span><br><span class=bad>Чем заплатим: ${o.pay}.</span>` +
    (pk.length ? `<br><span class=dim>${pk.map(k => `${stepsW(o.path[k])} к пути "${DATA.PATHS[k].n}"`).join(', ').replace(/^./, c => c.toUpperCase())}.</span>` : '') +
    (cb.length ? `<br>${cb.map(c => `<span class=${c.type === 'trap' ? 'bad' : 'good'}>Вместе с указом "${c.need.filter(([id]) => id !== d.id).map(([id]) => (decById(id) || {}).t || id).join('" и "')}": ${c.text}.</span>`).join('<br>')}` : '') +
    ((o.lock || d.lock) ? '<br><span class=bad>Этот указ под замком: подпишете - отменить уже не выйдет.</span>' : '') + (S.acct ? `<br><span class=dim>${describeE(o.e)}</span>` : '') + (why ? `<br><span class=bad>${why}</span>` : ''),
    opts: why ? [{ n: 'Закрыть' }] : [{ n: 'Подписать и приложить печать', fn: () => { const r = signDecree(d, o.k); sfx('stamp', { path: pk[0] }); stampFx(pk[0]); redraw(); if (r) dlg({ title: 'Указ подписан', por: d.who || 'prikaz', text: fmt(r), opts: [{ n: 'Дальше' }] }); else toast(`Подписано: ${o.n}`, 50); afterSign(); } }, { n: 'Ещё подумаю' }] });
}
function afterSign() { const k = anyFinal(); if (k && !G.finalSigned) toast(`Путь "${DATA.PATHS[k].n}" пройден: в Книге ждёт последний указ`, 90); }
const stepsW = n => (n === 1 ? 'шаг' : n < 0 ? `${numW(-n)} ${plural(-n, 'шаг', 'шага', 'шагов')} назад` : `${numW(n)} ${plural(n, 'шаг', 'шага', 'шагов')}`);
/* правило словами: "заметно выше", "понемногу растёт"; точное число - тем, кто просил цифры */
function modWord(k, v) {
  const a = Math.abs(v);
  if (MODN[k]) { if (MODN[k][1].includes('руб')) return `${sgn(v)} руб. в год`; return (a <= 2 ? 'понемногу ' : a <= 5 ? '' : 'быстро ') + (k === 'scandal' ? (v > 0 ? 'выше' : 'ниже') : v > 0 ? 'растёт' : 'падает'); }
  if (MODP[k]) return (a < .12 ? 'чуть ' : a < .28 ? 'заметно ' : a < .6 ? 'намного ' : 'вдвое ') + (v > 0 ? 'выше' : 'ниже');
  return sgn(v);
}
function drawBook(o) {
  const V = S.bv, old = o.querySelectorAll('.page'), keep = [old[0] && V.prev === V.id ? old[0].scrollTop : 0, old[1] && V.prev === V.id ? old[1].scrollTop : 0];
  o.innerHTML = '';
  const scr = el('div', 'scr book'); scr.style.backgroundImage = `url(${BOOK.leather()})`;
  const list = decList().filter(d => G.alt || d.tier <= 3), seq = [...list.map(d => d.id), 'final', 'laws', 'hist'];
  const go = id => { V.id = id; redraw(); };
  const pos = seq.indexOf(V.id);
  const nav = V.id ? [btn('◄', () => go(seq[(pos - 1 + seq.length) % seq.length]), 'sm'), btn('Оглавление', () => go(null), 'sm'), btn('►', () => go(seq[(pos + 1) % seq.length]), 'sm')] : [];
  scr.append(el('div', 'bhdr', pic(BOOK.emblem(pathLead() || 'D'), 16, 16), el('span', 'bt', 'КНИГА УКАЗОВ'), el('span', 'bs ' + (G.seals > 0 || (G.urg || []).length ? 'rd' : ''), sealsTxt()), ...nav, btn('Выход', closeOv, 'sm r')));
  const pages = el('div', 'pages'), L = el('div', 'page scroll'), Rp = el('div', 'page scroll rp');
  const IW = clamp(Math.floor((S.VW - 15) / 2) - 24, 140, 220), IH = clamp(Math.round(S.VH * .28), 40, 62);
  const d = decById(V.id);
  if (!V.id) {
    L.append(el('div', 'pt', '♦ Пути колонии'));
    const lead = pathLead();
    for (const k of DATA.PKEYS) { const P = DATA.PATHS[k]; L.append(el('div', { cls: 'prow' + (k === lead && G.paths[k] ? ' lead' : ''), on: () => { V.hk = k; go('hist'); } }, pic(BOOK.emblem(k), 16, 16), el('div', 'pcol', el('div', 'pnm', P.n), el('div', 'row', pips(G.paths[k], P.col), el('span', 'pv', S.acct ? ` ${G.paths[k]}/${FIN_AT}` : ''))))); }
    const fr = anyFinal();
    L.append(el('div', { cls: 'dl fin' + (fr || G.finalSigned ? '' : ' lkd'), on: () => go('final') }, pic(fr || G.finalSigned ? BOOK.emblemSm(G.finalSigned || fr) : BOOK.lockIcon(), fr || G.finalSigned ? 12 : 9, fr || G.finalSigned ? 12 : 10, 'ti'), el('div', 'dcol', el('div', 'dtt', 'Последний указ'), el('div', 'ds ' + (G.finalSigned ? 'ok' : fr ? 'op' : 'lk'), G.finalSigned ? DECREES.FINALS[G.finalSigned].t : fr ? 'можно подписать' : `под замком, пока путь не пройден`))));
    const nl = Object.keys(G.mods).filter(k => Math.abs(G.mods[k]) > 1e-6).length;
    L.append(el('div', { cls: 'dl', on: () => go('laws') }, pic(BOOK.themeIcon(DECREES.THEMES[2]), 12, 12, 'ti'), el('div', 'dcol', el('div', 'dtt', 'Свод законов'), el('div', 'ds av', nl ? `что сейчас в силе` : 'пока пусто'))));
    L.append(el('div', 'pt', '♦ Фракции'));
    const fg = el('div', 'fgrid');
    for (const k of Object.keys(G.fac).filter(facActive)) { const v = G.fac[k]; fg.append(el('div', { cls: 'fc', on: () => toast(`${DATA.FACS[k]}. ${G.fl[k] ? 'Говорит за них ' + G.fl[k].name + ': ' : 'Вожак '}${moodWord(v)}${G.dem[k] ? `. Просят: ${G.dem[k].t.replace(/^./, c => c.toLowerCase())} - ждут до ${G.dem[k].by} года` : ''}.`, 120) }, pic(facMini(k, v), 12, 12, 'fh'), el('div', 'fcol', el('div', 'fn', DATA.FACSH[k]), el('div', 'dim', moodWord(v))))); }
    L.append(fg);
    if (G.promises.length) { L.append(el('div', 'pt', '♦ Вы дали слово')); for (const p of G.promises) L.append(el('div', 'prom' + (p.by - G.year <= 1 ? ' late' : ''), el('span', null, `${p.t}. Срок - ${p.by} год.`))); }
    L.append(el('div', 'pt', '♦ Как устроена Книга'), el('p', null, 'В Книге записаны вопросы, на которые колонии придётся ответить: как платить людям, кому бить зверя, с кем торговать. Хороших ответов нет, есть цена каждого.'), el('p', null, 'За лето правитель прикладывает печать один раз; своя контора даёт вторую. Дела, которые не ждут, решаются без печати. Каждый ответ ведёт колонию по одному из пяти путей, а некоторые пары указов срабатывают вместе, к добру или к худу: Книга предупредит заранее.'));
    let tier = 0;
    for (const dd of list) {
      if (dd.tier !== tier) { tier = dd.tier; Rp.append(el('div', 'pt', `♦ ${TIERN[tier]}`)); }
      const [t, cl] = decStatus(dd), sg = G.signed[dd.id] !== undefined, o2 = sg && optOf(dd, G.signed[dd.id]);
      Rp.append(el('div', { cls: 'dl' + (cl === 'lk' ? ' lkd' : '') + (cl === 'urg' ? ' urg' : ''), on: () => go(dd.id) }, pic(BOOK.themeIcon(dd.th), 12, 12, 'ti'), el('div', 'dcol', el('div', 'dtt', decTitle(dd)), el('div', 'ds ' + cl, t)),
        sg ? pic(BOOK.sealSm(Object.keys((o2 && o2.path) || { D: 1 })[0]), 11, 11, 'sm1') : cl === 'op' || cl === 'urg' ? el('span', 'qd', '♦') : cl === 'lk' ? pic(BOOK.lockIcon(), 9, 10, 'sm1') : ''));
    }
    if (!G.alt) Rp.append(el('div', 'dim', 'Дальше страницы пусты. Их испишут, только если колония переживёт 1867 год.'));
  } else if (V.id === 'final') {
    const k = G.finalSigned || anyFinal() || pathLead() || 'D', F = DECREES.FINALS[k], P = DATA.PATHS[k], fr = finalReady(k);
    L.append(el('div', 'vig', pic(fr || G.finalSigned === k ? BOOK.bigEmblem(k, IW, IH) : BOOK.greyEmblem(k, IW, IH), IW, IH)), el('div', 'cap', G.finalSigned ? 'подписан' : fr ? 'можно подписать' : 'под замком'), el('div', 'pt big', 'Последний указ'));
    for (const q of DATA.PKEYS) L.append(el('div', 'row frow', pic(BOOK.emblemSm(q), 12, 12), ' ', pips(G.paths[q], DATA.PATHS[q].col), el('span', 'pv', ` ${DECREES.FINALS[q].t}`)));
    L.append(el('div', 'dc', 'Последний указ подводит черту. Он откроется, когда один из путей пройден до конца и подписан хотя бы один из его главных указов. Отменить его нельзя: после него колония уже знает, кто она.'));
    Rp.append(el('div', 'cap', P.n), el('div', 'pt big', F.t), el('div', 'dc', `"${F.x}"`), el('div', 'give', 'Что даст: ' + F.give + '.'), el('div', 'pay', 'Чем заплатим: ' + F.pay + '.'));
    if (F.key && F.key.length) Rp.append(el('div', 'dim', 'Главные указы этого пути: ' + F.key.map(([id, ok]) => { const dd = decById(id), oo = optOf(dd, ok); return `${dd ? dd.n : id} "${oo ? oo.n : ok}"${G.signed[id] === ok ? ' ✓' : ''}`; }).join(', ')));
    if (G.finalSigned) Rp.append(el('div', 'row', pic(BOOK.seal(G.finalSigned), 26, 30), el('span', 'ok', ' Подписан в ' + G.finalY)));
    else if (fr) Rp.append(btn('Подписать последний указ', () => { signFinal(k); stampFx(k); music('slavsya'); redraw(); dlg({ title: F.t, por: G.gov ? govPor() : 'prikaz', text: `"${F.x}"<p class=good>${F.give.replace(/^./, c => c.toUpperCase())}.</p><p class=bad>${F.pay.replace(/^./, c => c.toUpperCase())}.</p>`, opts: [{ n: 'Да будет так' }] }); }, 'wide g'));
    else Rp.append(el('div', 'lockbox', pic(BOOK.lockIcon(), 9, 10), ` Под замком: ${G.paths[k] < (k === 'Z' && G.flags.sejmCombo ? 9 : FIN_AT) ? 'путь ещё не пройден' : 'не подписан ни один из главных указов пути'}`));
  } else if (V.id === 'laws') {
    L.append(el('div', 'pt big', 'Свод законов'), el('div', 'cap', `что в силе на ${G.year} год и откуда взялось`));
    const ks = Object.keys(G.mods).filter(k => Math.abs(G.mods[k]) > 1e-6);
    if (!ks.length) L.append(el('p', 'dim', 'Пока колония живёт как жила: ни один указ и ни одно происшествие её порядков не тронули.'));
    for (const k of ks) {
      const v = G.mods[k], nm0 = MODN[k] ? MODN[k][0] : MODP[k] || k, vn = MODN[k] ? `${sgn(Math.round(v * 10) / 10)}${MODN[k][1]}` : MODP[k] ? `${sgn(Math.round(v * 100))}%` : sgn(v), vs = S.acct ? vn : modWord(k, v), src = (G.mlog || []).filter(r => r[1] === k);
      const good = ['upk', 'upkGar', 'upkFlat', 'build', 'depl', 'epi', 'wreck', 'fire', 'raid', 'escape', 'scandal', 'ship', 'upkBaid'].includes(k) ? v < 0 : v > 0;
      L.append(el('div', 'law', el('div', 'row', el('b', 'lawn', nm0), el('span', 'lawv ' + (good ? 'ok' : 'bad'), vs)), ...src.slice(-3).map(r => el('div', 'lsrc', `${r[0]} · ${r[3]}`))));
    }
    const LN = { pay: ['Плата промышленникам', { shares: 'паи с добычи', wage: 'твёрдое жалованье', debt: 'жалованье в долг лавке', free: 'вольные артели' }], draft: ['Кто бьёт калана', { quota: 'разнарядка по селениям', hire: 'наём за товары', amanat: 'аманаты от тойонов', russian: 'только русские артели' }], creole: ['Креолы', { service: 'сословие со службой', rights: 'полные права', simple: 'простые работники', study: 'учёба в Петербурге' }] };
    Rp.append(el('div', 'pt', '♦ Порядки колонии'));
    for (const k in G.laws) Rp.append(el('div', 'law', el('div', 'row', el('b', 'lawn', (LN[k] || [k])[0]), el('span', 'lawv', ((LN[k] || [0, {}])[1] || {})[G.laws[k]] || String(G.laws[k])))));
    Rp.append(el('div', 'pt', '♦ Подписанные указы'));
    const sd = decList().filter(x => G.signed[x.id] !== undefined).sort((a, b) => (G.sy[a.id] || 0) - (G.sy[b.id] || 0));
    if (!sd.length) Rp.append(el('p', 'dim', 'Печать ещё ни разу не коснулась бумаги.'));
    for (const x of sd) { const oo = optOf(x, G.signed[x.id]); Rp.append(el('div', { cls: 'dl', on: () => go(x.id) }, pic(BOOK.sealSm(Object.keys((oo && oo.path) || { D: 1 })[0]), 11, 11, 'ti'), el('div', 'dcol', el('div', 'dtt', decTitle(x)), el('div', 'ds ok', `${G.sy[x.id] || ''}: ${oo ? oo.n : ''}`)))); }
    if (G.combo && Object.keys(G.combo).length) { Rp.append(el('div', 'pt', '♦ Что сложилось вместе')); for (const c of DECREES.COMBOS.filter(c => G.combo[c.id])) Rp.append(el('div', c.type === 'trap' ? 'bad' : 'ok', `${G.combo[c.id]} год, "${c.n}": ${c.text}.`)); }
    if (G.voices && G.voices.length) { Rp.append(el('div', 'pt', '♦ Что сказали вожаки')); for (const [y, t, Lv] of G.voices.slice(-4).reverse()) Rp.append(el('div', 'lsrc', `${y}, "${t}": ${Lv.join(' ')}`)); }
  } else if (V.id === 'hist') {
    const hk = V.hk && DATA.PATHS[V.hk] ? V.hk : pathLead() || 'D';
    L.append(el('div', 'pt big', 'Куда идёт колония'));
    for (const k of DATA.PKEYS) L.append(el('div', { cls: 'prow' + (k === hk ? ' lead' : ''), on: () => { V.hk = k; redraw(); } }, pic(BOOK.emblem(k), 16, 16), el('div', 'pcol', el('div', 'pnm', DATA.PATHS[k].n), el('div', 'row', pips(G.paths[k], DATA.PATHS[k].col)))));
    const P = DATA.PATHS[hk], Lg = (G.plog || []).filter(r => r[1] === hk);
    Rp.append(el('div', 'fph', pic(BOOK.emblem(hk), 16, 16), el('b', null, P.n)), el('p', 'dim', P.d || ''));
    if (!Lg.length) Rp.append(el('p', 'dim', 'По этому пути колония ещё не сделала ни шага. Шаги - это указы, договорённости с народами и кое-что из того, что случается само.'));
    for (const r of Lg.slice().reverse()) Rp.append(el('div', 'hrow', el('span', 'hy', String(r[0])), el('span', 'hn', r[3]), el('span', r[2] > 0 ? 'ok' : 'bad', S.acct ? sgn(r[2]) : (r[2] > 0 ? '►' : '◄').repeat(clamp(Math.abs(r[2]), 1, 4)))));
  } else if (d) {
    /* разворот указа */
    const signed = G.signed[d.id], [st, cl] = decStatus(d), u = (G.urg || []).find(q => q.id === d.id);
    L.append(el('div', 'vig', pic(BOOK.vignette(d.th, IW, IH), IW, IH)), el('div', 'cap', `${d.th} · ${d.y} год`), el('div', 'pt big', d.t));
    L.append(el('div', 'who', pic(por(d.who || 'prikaz'), 20, 24), el('div', 'dc', fmt(d.x))));
    if (u) { const dd = optOf(d, (d.urgent && d.urgent.def) || d.o[d.o.length - 1].k); L.append(el('div', 'urgb', `Дело не ждёт: решить до зимы ${u.due} года`, el('div', 'urgs', `промолчите - выйдет "${dd ? dd.n : ''}"`))); }
    L.append(el('div', 'hint2 ' + (signed !== undefined ? 'ok' : cl === 'op' || cl === 'urg' ? 'opn' : 'dim'), signed !== undefined ? `Решено${G.sy[d.id] ? ' в ' + G.sy[d.id] + ' году' : ''}: "${(optOf(d, signed) || {}).n}".` : cl === 'op' || cl === 'urg' ? 'Ответы - на правой странице. Коснитесь того, под которым поставите печать.' : `${st.replace(/^./, c => c.toUpperCase())}. Ответы справа можно пока только прочесть.`));
    if (d.ped) { L.append(el('div', 'pt', '♦ Как было на самом деле'), el('p', null, d.ped.s || '')); if (d.ped.l) L.append(btn('Читать дальше', () => dlg({ title: d.t, por: d.who || 'prikaz', wide: 1, text: (Array.isArray(d.ped.l) ? d.ped.l : [d.ped.l]).map(p => `<p>${fmt(p)}</p>`).join('') }), 'sm')); }
    if (signed !== undefined && !(d.repeat && repYear(d))) { const oo = optOf(d, signed); if (!(d.lock || (oo && oo.lock))) L.append(btn('Отменить указ', () => dlg({ title: 'Отменить указ?', por: 'prikaz', text: 'Отменить указ - значит потратить печать и при всех признать, что ошиблись: порядка в колонии убавится. Пройденного по пути это не вернёт.', opts: [{ n: 'Отменить указ', fn: () => { const r = revokeDecree(d); if (r) toast(r); else sfx('page'); redraw(); } }, { n: 'Пусть остаётся' }] }), 'sm r')); else L.append(el('div', 'lockbox', pic(BOOK.lockIcon(), 9, 10), ' Под замком: отменить нельзя')); }
    for (const op of d.o) {
      const why = signWhy(d, op), pk = Object.keys(op.path || {}), chosen = signed === op.k, cb = comboHint(d, op);
      const box = el('div', { cls: 'dopt' + (chosen ? ' chosen' : signed !== undefined && !(d.repeat && repYear(d)) ? ' nope' : why && !/печать/i.test(why) && signed === undefined ? ' need' : ''), on: () => signCard(d, op) });
      box.append(el('div', 'oh', el('span', 'on2', op.n), el('span', 'chips', ...pk.map(k => { const c = el('span', { cls: 'pc', title: `${stepsW(op.path[k])} к пути "${DATA.PATHS[k].n}"` }); for (let i = 0; i < clamp(Math.abs(op.path[k]), 1, 4); i++) c.append(pic(BOOK.emblemSm(k), 12, 12)); if (S.acct) c.append('+' + op.path[k]); return c; }), (op.lock ? pic(BOOK.lockIcon(), 9, 10) : ''))));
      if (op.say) box.append(el('div', 'say', `"${op.say.replace(/^[""]|[""]$/g, '')}"`));
      box.append(el('div', 'give', '+ ' + op.give), el('div', 'pay', '− ' + op.pay));
      if (S.acct) { const de = describeE(op.e); if (de) box.append(el('div', 'dim', de)); }
      box.append(faces(op.fac));
      const br = [];
      for (const id of op.opens || []) { const x = decById(id); if (x) br.push(`откроет вопрос "${x.t}"`); }
      for (const id of op.closes || []) { const x = decById(id); if (x) br.push(`закроет вопрос "${x.t}"`); }
      if (br.length) box.append(el('div', 'br', br.join('; ').replace(/^./, c => c.toUpperCase()) + '.'));
      for (const c of cb) box.append(el('div', c.type === 'trap' ? 'pay' : 'give', `${c.type === 'trap' ? 'Берегись' : 'Кстати'}: вместе с указом "${c.need.filter(([id]) => id !== d.id).map(([id]) => (decById(id) || {}).t).join('", "')}" - ${c.text}.`));
      if (why && signed === undefined && !/печать|Уже подписан/i.test(why)) box.append(el('div', 'whyl', why));
      if (chosen) { box.append(pic(BOOK.seal(pk[0] || 'D'), 26, 30, 'seal')); }
      Rp.append(box);
    }
  }
  pages.append(pageBox(L), el('div', 'spine'), pageBox(Rp), el('div', 'ribbon'));
  swipe(pages, () => go(V.id ? (pos <= 0 ? null : seq[pos - 1]) : seq[seq.length - 1]), () => go(V.id ? (pos >= seq.length - 1 ? null : seq[pos + 1]) : seq[0]));
  scr.append(pages); o.append(scr);
  L.scrollTop = keep[0]; Rp.scrollTop = keep[1]; V.prev = V.id;
  for (const pg of [L, Rp]) { const more = () => pg.parentNode.classList.toggle('more', pg.scrollHeight - pg.clientHeight - pg.scrollTop > 6); pg.addEventListener('scroll', more); requestAnimationFrame(more); }
}
