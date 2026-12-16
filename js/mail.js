'use strict';
/* ================= ПОЧТА ПРАВИТЕЛЯ =================
   Итог зимовки ложится на стол стопкой писем: отчёт конторщика (четыре советника), события, аудиенции, срочные указы,
   ответы на прошения, требования фракций, открытия, вести. Срочные открываются сами, не больше двух за год.
   Остальные ждут до конца навигации; не ответили — секретарь ответит сам, осторожно, и адресат это запомнит. */
const MAIL_MAX_URG = 2;
function packC(c) { const o = {}; for (const [k, v] of Object.entries(c || {})) o[k] = v && typeof v === 'object' && G.setts.includes(v) ? { _s: v.id } : v; return o; }
function unpackC(c) { const o = {}; for (const [k, v] of Object.entries(c || {})) o[k] = v && typeof v === 'object' && v._s !== undefined ? G.setts.find(s => s.id === v._s) : v; return o; }
const mailWait = () => (G && G.mail ? G.mail.filter(m => m.wait && !m.done).length : 0);
const mailNew = () => (G && G.mail ? G.mail.filter(m => !m.read).length : 0);
const MAILK = { led: ['Отчёт конторщика', 'ledger', 'prikaz'], ev: ['Письмо', 'letter', 'prikaz'], aud: ['Аудиенция', 'aud', 'prikaz'], dec: ['Срочный указ', 'urgent', 'board'], decx: ['Указ по истечении срока', 'seal', 'board'], pet: ['Ответ на прошение', 'petition', 'dept_board'], dem: ['Чего от вас хотят', 'demand', 'prikaz'], anger: ['Ропот', 'demand', 'officer'], disc: ['Из метрополии сообщают', 'dispatch', 'minister'], news: ['Вести из-за рубежа', 'dispatch', 'prikaz'], gov: ['Кандидаты в правители', 'candidate', 'dept_board'], recall: ['Отзыв правителя', 'seal', 'dept_board'], charter: ['О привилегии', 'seal', 'dept_board'], treas: ['Письмо казначея', 'letter', 'prikaz'], liq: ['Предупреждение Правления', 'urgent', 'dept_board'], report: ['Доклад на Высочайшее имя', 'report', 'prikaz'], manor: ['Дом на Кекуре', 'seal', 'dept_board'], book: ['Книга ждёт указа', 'seal', 'board'], final: ['Последний указ', 'seal', 'board'] };
function mailTitle(m) {
  if (m.k === 'ev') { const e = evById(m.id); return e ? fmt(e.t, unpackC(m.c).ex) : 'Письмо'; }
  if (m.k === 'aud') { const a = audById(m.id); return a ? 'Аудиенция: ' + fmt(a.t, audEx(a, unpackC(m.c))) : 'Аудиенция'; }
  if (m.k === 'dec' || m.k === 'decx') { const d = decById(m.id); return d ? `${m.k === 'dec' ? 'Срочно' : 'Решено без вас'}: ${d.t}` : 'Указ'; }
  if (m.k === 'disc') { const d = discById(m.id); return d ? `Новинка: ${d.n}` : 'Новинка'; }
  return (MAILK[m.k] || ['Письмо'])[0];
}
function mailPor(m) {
  if (m.k === 'ev') { const e = evById(m.id); return (e && e.por) || 'prikaz'; }
  if (m.k === 'aud') { const a = audById(m.id); return a ? audWho(a, unpackC(m.c)).por : 'prikaz'; }
  if (m.k === 'dec' || m.k === 'decx') { const d = decById(m.id); return (d && d.who) || 'board'; }
  return (MAILK[m.k] || [0, 0, 'prikaz'])[2];
}
function mailKind(m) { if (m.k === 'ev') { const e = evById(m.id); return m.urg ? 'urgent' : e && e.por && /toyon|tl_|elder/.test(e.por) ? 'birch' : G.year >= 1868 && G.disc.telegraph ? 'telegram' : 'letter'; } return (MAILK[m.k] || [0, 'letter'])[1]; }

/* ---------- стопка писем после зимовки ---------- */
function buildMail(R, first) {
  for (const m of G.mail || []) if (m.wait && !m.done) autoAnswer(m);
  if (G.govPick && G.govPick.y < G.year) { const c = G.govPick.c[0]; setGov(c); G.govPick = null; news(`Правление не дождалось ответа и назначило ${c.name}.`); }
  if (G.repDue && G.repDue < G.year && !G.report) reportTone('truth');
  const M = [];
  if (!first) M.push({ k: 'led', y: G.year - 1 });
  let urg = 0;
  const evs = (R.evs || []).slice().sort((a, b) => (b.e.urgent ? 1 : 0) - (a.e.urgent ? 1 : 0));
  for (const ev of evs) {
    const e = ev.e;
    if (!e.t && !e.x) continue;
    if (e.aud && audById(e.aud)) { const u = !!e.urgent && urg < MAIL_MAX_URG; if (u) urg++; M.push({ k: 'aud', id: e.aud, c: packC(Object.assign({ ev: e.id }, audCtx(ev.c))), urg: u ? 1 : 0, wait: 1, y: G.year }); continue; }
    const u = !!e.urgent && urg < MAIL_MAX_URG; if (u) urg++;
    M.push({ k: 'ev', id: e.id, c: packC(ev.c), urg: u ? 1 : 0, wait: e.o && e.o.length > 1 ? 1 : 0, y: G.year });
  }
  for (const d of R.urg || []) { const u = urg < MAIL_MAX_URG; if (u) urg++; M.push({ k: 'dec', id: d.id, urg: u ? 1 : 0, y: G.year }); }
  for (const [d, o, r] of R.exp || []) M.push({ k: 'decx', id: d.id, o: o ? o.n : '', r, y: G.year });
  for (const q of audYear()) { const u = q.pri >= 8 && urg < MAIL_MAX_URG; if (u) urg++; M.push({ k: 'aud', id: q.id, c: packC(q.c), urg: u ? 1 : 0, wait: 1, y: G.year }); }
  if (R.govPick || G.govPick) M.push({ k: 'gov', y: G.year, wait: 1 });
  if (R.recall) M.push({ k: 'recall', y: G.year, old: R.old });
  for (const [q, r] of R.pets || []) M.push({ k: 'pet', p: q.k, ok: q.ok, r, y: G.year });
  if ((R.dem && R.dem.length) || Object.keys(G.dem || {}).length) M.push({ k: 'dem', res: (R.dem || []).map(([k, d, ok]) => [k, d.t, ok]), y: G.year });
  if (R.anger && R.anger.length) M.push({ k: 'anger', a: R.anger, y: G.year });
  for (const d of R.disc || []) M.push({ k: 'disc', id: d.id, y: G.year });
  if (R.news && R.news.length) M.push({ k: 'news', L: R.news.map(n => n.t), y: G.year });
  if (R.charterWarn) M.push({ k: 'charter', cy: R.charterWarn, y: G.year });
  if (R.treas) M.push({ k: 'treas', y: G.year });
  if (R.liquidWarn) M.push({ k: 'liq', y: G.year });
  if (!first) { M.push({ k: 'report', y: G.year, wait: 1 }); G.repDue = G.year; G.report = null; }
  if (G.manor && G.manor.pending) M.push({ k: 'manor', y: G.year });
  if (anyFinal() && !G.finalSigned) M.push({ k: 'final', y: G.year });
  else if (G.seals > 0 && DEC_().some(d => decAvail(d) && !d.urgent)) M.push({ k: 'book', y: G.year });
  G.mail = M;
}
/* контекст аудиенции из события: народ, если он есть */
function audCtx(c) { return c && c.pw ? { k: c.pw } : {}; }
function autoAnswer(m) {
  if (m.k === 'ev') { const e = evById(m.id); if (!e || !e.o || !e.o.length) { m.done = 1; return; } const i = e.def ?? e.o.findIndex(o => !o.need || condOK(o.need)); answerEv(m, Math.max(0, i), true); news(`Письмо «${fmt(e.t)}» осталось без ответа. Секретарь ответил сам: «${e.o[Math.max(0, i)].n}».`); }
  else if (m.k === 'aud') audAuto(m);
  else if (m.k === 'report') { reportTone('truth'); m.done = 1; }
  else m.done = 1;
}
function evOptWhy(o) { if (o.need && !condOK(o.need)) return needTxt(o.need) ? 'Нужно: ' + needTxt(o.need) : 'Сейчас невозможно'; const g = o.e && o.e.gold < 0 ? -o.e.gold : 0; if (g && !canSpend(g)) return poorTxt(g); return ''; }
function answerEv(m, i, silent) {
  const e = evById(m.id); if (!e || m.done) return '';
  const c = unpackC(m.c), o = (e.o || [])[i]; if (!o) { m.done = 1; return ''; }
  if (!silent && evOptWhy(o)) return '';
  ESRC = `событие «${fmt(e.t, c.ex)}»`;
  applyE(o.e, c);
  let r = '';
  if (o.sp) r += runSP(o.sp, c, e) || '';
  if (o.risk && rnd() < o.risk.p) { applyE(o.risk.e, c); r += ' ' + fmt(o.risk.t || 'Не повезло.', c.ex); }
  if (o.next) schedEv(o.next, 1);
  ESRC = '';
  m.done = 1; m.read = 1; m.ans = o.n; m.res = (fmt(o.res || '', c.ex) + ' ' + r).trim();
  if (!silent) sfx('quill');
  return m.res;
}
/* срочное письмо — окном поверх почты */
function urgentOpen(m) {
  if (m.k === 'aud') return UI.after(() => { if (!m.done && !G.over) openAud(m.id, unpackC(m.c), m); });
  if (m.k === 'dec') return UI.after(() => { m.read = 1; openBook(m.id); });
  if (m.k !== 'ev') return;
  const e = evById(m.id); if (!e) return;
  const c = unpackC(m.c), title = fmt(e.t, c.ex); m.read = 1;
  if (e.quiet) music(null); else sfx('alarm');
  dlg({ title: '⚑ ' + title, por: e.por || 'prikaz', img: e.pic ? A2f('engrave', e.pic, 160, 120) : null, imgW: 64, imgH: 48, ev: 1, wide: 1, text: `<span class=yr>${G.year}</span> ` + fmt(e.x, c.ex),
    opts: (e.o && e.o.length ? e.o : [{ n: 'Понятно' }]).map((o, i) => { const w = evOptWhy(o); return { n: o.n, sub: [o.sub, S.acct ? describeE(o.e) : ''].filter(Boolean).join(' · '), dis: !!w, why: w, fn: () => { const r = answerEv(m, i); if (r) S.q.unshift({ title, por: e.por || 'prikaz', text: r }); if (S.ov && S.ov.kind === 'mail') S.ov.redraw(); refresh(); } }; }) });
}

/* ---------- экран почты: стол со стопками ---------- */
function openMail(sel) {
  if (!G) return;
  S.mv = { sel: sel >= 0 ? sel : (S.mv && S.mv.y === G.year ? S.mv.sel : 0), y: G.year };
  openOv('mail', (o, ov) => { ov.redraw = () => drawMail(o); ov.refit = ov.redraw; drawMail(o); }); helpCard('mail');
}
function drawMail(o) {
  const V = S.mv, M = G.mail || [];
  if (V.sel >= M.length) V.sel = 0;
  o.innerHTML = '';
  const scr = el('div', 'scr wood mail');
  const w = mailWait();
  scr.append(hdr('Почта правителя', `весна ${G.year} года${M.length ? ` · писем: ${M.length}` : ' · стол пуст'}${w ? `, ждут ответа: ${w}` : ''}`, btn('Кабинет', () => openCabinet(), 'sm'), btn('Карта', closeOv, 'sm')));
  const body = el('div', 'mbody');
  const desk = el('div', 'mdesk scroll');
  const dk = A2f('desk', 120, 200, eraOf(G.year)); if (dk) desk.style.backgroundImage = `url(${dk.toDataURL()})`;
  M.forEach((m, i) => {
    const st = m.wait ? (m.done ? 'done' : m.urg ? 'urg' : 'wait') : m.read ? 'done' : 'new';
    const ic = A2f('letter', mailKind(m)); const icn = ic ? pic(ic, 16, 12) : el('span', 'mlic ' + st);
    desk.append(el('div', { cls: `mlet ${st}${V.sel === i ? ' on' : ''}`, on: () => { V.sel = i; sfx('page'); drawMail(o); } }, icn, el('span', 'mlt', mailTitle(m)), el('span', 'mls', st === 'done' ? '✓' : st === 'urg' ? '!' : st === 'wait' ? '•' : '')));
  });
  if (!M.length) desk.append(el('div', 'dim', 'Стол пуст. Почту привезут с первым судном после зимовки.'));
  const pg = el('div', 'page mread scroll');
  const m = M[V.sel];
  if (m) { m.read = 1; mailPage(pg, m, o); }
  body.append(desk, pg); scr.append(body); o.append(scr);
  const more = () => pg.classList.toggle('more', pg.scrollHeight - pg.clientHeight - pg.scrollTop > 4);
  pg.addEventListener('scroll', more); requestAnimationFrame(more);
  refresh();
}
function chipsOf(e) {
  const s = describeE(e); if (!s) return null;
  return el('div', 'mchips', ...s.split(' · ').map(t => el('span', 'mchip ' + (/^Путь|^Гиря/.test(t) ? 'neu' : /−\d/.test(t) && !/^Риск|^Убыль|^Цена|^Содержание|^Всё содерж/.test(t) || /^Риск.*\+|^Убыль.*\+|^Цена.*\+/.test(t) ? 'bad' : 'good'), t)));
}
const mhd = (por0, t, sub) => el('div', 'mhd', pic(por(por0), 32, 38, 'mpor'), el('div', null, el('b', null, t), sub ? el('div', 'dim', sub) : ''));
function mailPage(pg, m, o) {
  const R = () => drawMail(o);
  if (m.k === 'led') return ledgerPage(pg, m);
  if (m.k === 'aud') return audMailPage(pg, m);
  if (m.k === 'ev') {
    const e = evById(m.id); if (!e) { pg.append(el('p', null, 'Письмо размокло в трюме: прочесть нельзя.')); return; }
    const c = unpackC(m.c);
    pg.append(mhd(e.por || 'prikaz', fmt(e.t, c.ex), `${m.y} год${m.urg ? ' · срочно' : ''}`));
    if (e.pic) { const im = A2f('engrave', e.pic, 160, 120); if (im) pg.append(el('div', 'vig', pic(im, 96, 72))); }
    pg.append(el('p', { html: fmt(e.x, c.ex) }));
    if (e.ped) pg.append(pedBtn('ev', e.id));
    if (m.done) { pg.append(el('p', 'mans', `Ответ: «${m.ans}»`)); if (m.res) pg.append(el('p', { html: m.res })); return; }
    const os = e.o && e.o.length ? e.o : [];
    if (!os.length) { m.done = 1; return; }
    os.forEach((op, i) => {
      const w = evOptWhy(op);
      const b = btn('', () => { answerEv(m, i); R(); }, 'opt mopt', !!w, w);
      b.append(el('span', 'on', op.n)); if (op.sub) b.append(el('span', 'sub', op.sub)); if (w) b.append(el('span', 'sub why', w));
      pg.append(b); if (S.acct) { const ch = chipsOf(op.e); if (ch) pg.append(ch); }
    });
    if (m.wait) pg.append(el('div', 'dim', 'Не ответите до зимовки — ответит секретарь, и ответит осторожно.'));
    return;
  }
  if (m.k === 'dec' || m.k === 'decx') {
    const d = decById(m.id); if (!d) return;
    pg.append(mhd(d.who || 'board', d.t, m.k === 'dec' ? 'ждать нельзя; печать для такого не нужна' : 'ждали, не дождались, решили сами'));
    pg.append(el('p', null, fmt(d.x)));
    if (m.k === 'decx') pg.append(el('p', 'bad', `Вы промолчали, и дело решилось без вас, худшим образом: «${m.o}».`), m.r ? el('p', null, m.r) : '');
    else { const u = (G.urg || []).find(q => q.id === d.id); if (u) pg.append(el('p', 'bad', `Решить надо до зимы ${u.due} года. Промолчите — выйдет само собой: «${(optOf(d, (d.urgent && d.urgent.def) || d.o[d.o.length - 1].k) || {}).n}».`)); pg.append(btn('Открыть Книгу указов', () => openBook(d.id), 'g')); }
    return;
  }
  if (m.k === 'pet') { const P = DATA.PETS.find(q => q.k === m.p) || { n: 'Прошение' }; pg.append(mhd(DATA.DEPTS[P.to] ? DATA.DEPTS[P.to].por : 'dept_board', `Прошение «${P.n}»`, m.ok ? 'удовлетворено' : 'отказано')); pg.append(el('p', m.ok ? 'good' : 'bad', fmt((m.ok ? P.yes : P.no) || m.r))); if ((m.ok ? P.yes : P.no) && m.r && m.ok) pg.append(el('p', 'dim', m.r)); const sg = P.to && TX.DEPTS && TX.DEPTS[P.to] && TX.DEPTS[P.to].sign; if (sg) pg.append(el('p', 'dim', sg)); return; }
  if (m.k === 'dem') {
    pg.append(mhd('prikaz', 'Чего от вас хотят', 'исполненное помнят с благодарностью, забытое — с обидой'));
    for (const [k, t, ok] of m.res || []) pg.append(el('p', ok ? 'good' : 'bad', `${DATA.FACS[k]} просили: «${t}». ${ok ? 'Сделано — и это оценили.' : 'Срок вышел, ничего не сделано. Вам это припомнят.'}`));
    if (Object.keys(G.dem).length) pg.append(el('p', null, 'На столе лежат просьбы, у каждой свой срок:'));
    for (const k in G.dem) { const d = G.dem[k]; pg.append(el('div', 'demr', pic(facMini(k), 12, 12), el('span', null, ` ${G.fl[k] ? G.fl[k].name : DATA.FACSH[k]} (${DATA.FACSH[k].toLowerCase()}): «${d.t}». Ждут до ${d.by} года.`))); }
    if (!Object.keys(G.dem).length) pg.append(el('p', 'dim', 'Новых просьб никто не принёс. Редкая тишина.'));
    return;
  }
  if (m.k === 'anger') {
    pg.append(mhd('officer', 'Ропот в колонии', 'сперва ворчат, потом портят работу, потом берутся за топоры или за перо'));
    for (const [k, t, hit] of m.a) pg.append(el('p', t === 'complain' ? null : 'bad', `${DATA.FACS[k]}: ${{ complain: 'ворчат в письмах, в лавке и в бане. Пока только ворчат', sabotage: `работают спустя рукава${hit ? `: встала постройка «${hit}»` : ''}`, riot: 'взбунтовались. Порядка в колонии больше нет', denounce: 'написали донос в Петербург, и там его прочтут внимательно' }[t]}.`));
    return;
  }
  if (m.k === 'disc') { const d = discById(m.id); if (!d) return; pg.append(mhd('minister', `Из метрополии сообщают: ${d.n}`, `${d.y} год`)); const im = A2f('engrave', d.id, 160, 120); if (im) pg.append(el('div', 'vig', pic(im, 96, 72))); pg.append(el('p', null, d.what || ''), ...(d.fx || []).map(x => el('div', null, '· ' + x)), btn(G.disc[d.id] ? 'В колонии это уже есть' : 'Выписать или подождать', () => openDisc(d.id), 'g')); return; }
  if (m.k === 'news') { pg.append(mhd('prikaz', 'Вести из-за рубежа', G.year < 1866 && !G.flags.telegraphW ? 'газеты прошлогодние: почта идёт долго' : 'с телеграфной ленты')); for (const t of m.L) pg.append(el('p', null, '· ' + fmt(t))); return; }
  if (m.k === 'gov') { pg.append(mhd('dept_board', 'Кому передать дела', 'из Петербурга прислали три имени')); const T0 = TX.MOURN && TX.MOURN.term; if (T0 && G.govPick) pg.append(el('p', null, fmt(pickT(T0, G.year)))); pg.append(el('p', null, G.govPick ? `Петербург предлагает на выбор троих: ${G.govPick.c.map(c => c.name).join(', ')}.` : 'Дела переданы.')); if (G.govPick) pg.append(btn('Выбрать преемника', openGovPick, 'g')); pg.append(el('div', 'dim', 'Не выберете до зимовки — Правление назначит первого по списку.')); if (!G.govPick) m.done = 1; return; }
  if (m.k === 'recall') { const T0 = TX.MOURN && TX.MOURN.recall; pg.append(mhd('dept_board', 'Отзыв правителя'), el('p', null, T0 ? fmt(pickT(T0, G.year), { 'правитель': m.old || '' }) : ''), el('p', null, `Два года подряд в Петербурге были вами крайне недовольны и больше ждать не стали. Дела принимает ${G.gov ? G.gov.name : 'новый правитель'}. Вашего мнения не спросили.`)); return; }
  if (m.k === 'charter') { const T0 = TX.CHARTER; pg.append(mhd('dept_board', 'О привилегии компании', `продление — в ${m.cy}`), el('p', null, T0 && T0.warn5 ? fmt(T0.warn5) + ` Продление — в ${m.cy} году: смотреть будут на прибыль за пять лет и на доверие ведомств.` : `Через пять лет, в ${m.cy} году, Петербург решит, продлевать ли привилегию компании. Смотреть будут на прибыль за пять лет и на доверие ведомств.`)); return; }
  if (m.k === 'treas') { const fc = forecast(), top = Object.entries(fc.upkP).sort((a, b) => b[1] - a[1]).slice(0, 3); pg.append(mhd('prikaz', 'Письмо казначея', 'к весне сундук покажет дно')); const T0 = TX.TREASURER; pg.append(el('p', null, T0 ? fmt(pickT(T0, G.year), { 'что': top[0] ? top[0][0].toLowerCase() : 'содержание', 'сумма': String(top[0] ? Math.round(top[0][1] * .9) : 0) }) : `Прогноз года ${sgn(fc.net)}. Урезать можно вот что:`)); for (const [k, v] of top) pg.append(el('div', null, `· ${k}: заколотить — и сбережём рублей ${Math.round(v * .9)} в год.`)); pg.append(btn('Город', () => openCity(), 'sm'), btn('Рынки', () => openMarkets(), 'sm')); return; }
  if (m.k === 'liq') { pg.append(mhd('dept_board', 'Предупреждение Главного правления'), el('p', 'bad', fmt(TX.LIQUID_WARN || `Два года казна сверх кредита, а доверие Петербурга ниже двадцати пяти. Ещё год — и казна заберёт колонию, а её историю напишет ревизор.`))); return; }
  if (m.k === 'report') {
    pg.append(mhd('prikaz', 'Доклад на Высочайшее имя', `за ${m.y - 1} год`));
    const RT = (TX.REPORT) || {}, L = G.last;
    pg.append(el('p', null, L ? `Раз в год в Петербурге хотят знать, как идут дела. А дела такие: ${L.profit >= 0 ? `прибыли ${rublW(L.profit)}` : `убытка ${rublW(-L.profit)}`}; в колонии ${orderWord(G.order) === 'твёрдый' ? 'твёрдый порядок' : orderWord(G.order)}; с едой было ${foodWord(L.months ?? 8)}. Писать можно по-разному.` : ''));
    if (m.done || G.report) { pg.append(el('p', 'mans', `Доклад ушёл. Вы написали ${({ truth: 'как есть', victory: 'красиво', plea: 'жалобно' })[G.report || 'truth']}.`)); const rr = RT[G.report || 'truth']; if (rr && rr.ans) pg.append(el('p', 'dim', pickT(rr.ans, G.year))); m.done = 1; return; }
    for (const [k, n, d] of [['truth', 'Написать как есть', 'похвалят или побранят вполсилы, зато ревизору нечего будет искать'], ['victory', 'Написать красиво', 'сейчас порадуются, но каждая приписка ляжет в папку до ревизии'], ['plea', 'Написать жалобно', 'на прошения ответят охотнее; после Крымской войны жалобы подталкивают к продаже']]) {
      const b = btn('', () => { reportTone(k); m.done = 1; sfx('quill'); R(); }, 'opt mopt'); b.append(el('span', 'on', (RT[k] && RT[k].n) || n), el('span', 'sub', (RT[k] && RT[k].d) || d)); pg.append(b);
    }
    return;
  }
  if (m.k === 'manor') { pg.append(mhd('dept_board', 'Дом на Кекуре', G.manor.pending === 1 ? 'плотники ждут: что строить?' : `плотники ждут: можно достроить ${numW(G.manor.pending)} части`)); for (const [y, w] of (G.manor.why || []).filter(q => q[0] >= G.year - 1)) pg.append(el('p', null, manorWhy(w))); pg.append(btn('Открыть дом правителя', () => openManor(), 'g')); return; }
  if (m.k === 'book' || m.k === 'final') { const k = anyFinal(); pg.append(mhd('board', m.k === 'final' && k ? 'Пора решать судьбу колонии' : 'Совет ждёт указа')); pg.append(el('p', null, m.k === 'final' && k ? `Путь «${DATA.PATHS[k].n}» пройден до конца. Остался последний указ, «${DECREES.FINALS[k].t}». После него дороги назад не будет.` : 'Печать лежит на столе, в Книге есть вопросы без ответа. Каждый указ меняет порядки колонии и понемногу решает, чем она станет.')); pg.append(btn('Открыть Книгу указов', () => openBook(m.k === 'final' ? 'final' : undefined), 'g')); return; }
}

/* ---------- отчёт конторщика: четыре советника и итог года одной строкой ---------- */
function advisorLine(who, L) {
  const A = (TX.ADVISORS || {})[who] || {}, pk = (k, ...alt) => { for (const q of [k, ...alt]) if (A[q] && A[q].length) return pickT(A[q], L.year + who.length); return null; };
  const ex = { 'сумма': fmtN(Math.abs(L.profit)), 'доля': fmtN(L.div || 0), 'мес': String(L.months ?? 0), 'имя': (L.dead && L.dead[0]) ? L.dead[0].replace(/ \(.*/, '') : nm('prom', L.year), 'место': capName() };
  let t = null;
  if (who === 'prikaz') t = L.year === 1799 ? pk('first', 'quiet') : G.gold < 0 ? pk('debt', 'bad') : L.profit > 300 ? pk('good') : L.profit < 0 ? pk('bad') : pk('quiet');
  if (who === 'lekar') t = (G.yr && G.stat.pox && G.flags.poxY === L.year) ? pk('epidemic') : (L.months ?? 8) < 3 ? pk('hunger') : (L.months ?? 8) < 6 ? pk('ration') : (L.fresh ?? .3) < .2 ? pk('scurvy') : (L.months ?? 8) >= 9 ? pk('good', 'calm') : pk('calm');
  if (who === 'officer') t = Object.values(G.pw).some(p => p.act && p.rel < 20) ? pk('war') : (G.stat.wrecks || 0) > (G.wrk0 || 0) ? pk('wreck') : Object.values(G.pw).some(p => p.act && p.guns > 120) ? pk('threat') : G.units.filter(u => u.o === 'P' && UT(u).ship).length >= 3 ? pk('fleet', 'peace') : pk('peace');
  if (who === 'tolmach' || who === 'priest') { let rs = 0, n = 0; for (const k in G.pw) if (G.pw[k].act && G.pw[k].met) { rs += G.pw[k].rel; n++; } const ar = n ? rs / n : 50, inn = (G.pw.unangan.pop + G.pw.sugpiaq.pop) / (G.pw.unangan.pop0 + G.pw.sugpiaq.pop0); t = inn < .75 ? pk('villages_empty', 'tense') : Object.values(G.pw).some(p => p.act && p.rel < 20) ? pk('war', 'tense') : ar >= 60 ? pk('friends') : pk('tense', 'friends'); }
  if (t) return fmt(t, ex);
  // запасные строки «слово вместо знака»
  if (who === 'prikaz') return L.profit >= 0 ? `Приказчик: за год вышло ${fmtN(L.profit)} рублей прибыли${L.div ? `, пайщики получат свои ${fmtN(L.div)}` : ''}.` : `Приказчик: год в убыток на ${fmtN(-L.profit)} рублей. Самое дорогое — ${Object.entries(L.upk).sort((a, b) => b[1] - a[1])[0] ? Object.entries(L.upk).sort((a, b) => b[1] - a[1])[0][0].toLowerCase() : 'содержание'}.`;
  if (who === 'lekar') return (L.months ?? 8) >= 6 ? `Лекарь: еды до весны на ${L.months} месяцев. Зима будет спокойной.` : `Лекарь: еды до весны на ${L.months} месяца. К пасхе жду цингу.`;
  if (who === 'officer') return 'Офицер: на берегу тихо, караулы стоят.';
  return 'Толмач: тойоны ждут, что скажет правитель.';
}
function ledgerPage(pg, m) {
  const L = G.last;
  if (!L) { pg.append(el('p', null, 'Первый отчёт конторщик пришлёт после зимовки.')); return; }
  const gz = gazLine(L.year); if (gz) pg.append(el('div', 'mgaz', fmt(gz)));
  pg.append(el('b', null, `Как прошёл ${L.year} год`));
  const who = ['prikaz', 'lekar', 'officer', G.year >= 1840 && colonyHas('church') && (L.year & 1) ? 'priest' : 'tolmach'];
  for (const w of who) pg.append(el('div', 'adv', pic(por(w), 20, 24, 'mpor'), el('span', null, advisorLine(w, L))));
  pg.append(el('div', 'mbig ' + (L.profit >= 0 ? 'good' : 'bad'), L.profit >= 0 ? `Год закрыт с прибылью: ${rublW(L.profit)}.${L.div ? ` Пайщикам отослано ${fmtN(L.div)}.` : ''}` : `Год закрыт с убытком: ${rublW(-L.profit)}.${L.care ? ` Правление покрыло из них ${fmtN(L.care)}.` : ''}`));
  const sumL = o0 => Object.values(o0 || {}).reduce((a, b) => a + b, 0), trw = (a, b) => el('div', 'tr', el('span', null, a), el('span', null, fmtN(b)));
  pg.append(el('div', 'msum', trw('Продали на рынках', sumL(L.sales)), trw('Наторговала лавка', sumL(L.shop)), trw('Ушло на содержание', sumL(L.upk))));
  if (L.first && L.first.length) for (const t of L.first) pg.append(el('p', 'good', t));
  for (const [y, t, Lv] of (G.voices || []).filter(v => v[0] === L.year)) pg.append(el('p', 'dim', `Об указе «${t}» говорят так. ${Lv.join(' ')}`));
  if (L.fire) pg.append(el('p', 'bad', `Пожар! ${L.fire.s.n}: огонь взял ${L.fire.lost.join(', ')}.`));
  if (L.dead && L.dead.length) pg.append(el('p', 'dim', `Помянем: ${L.dead.slice(0, 6).join(', ')}${L.dead.length > 6 ? ` и ещё ${L.dead.length - 6}` : ''}.`));
  if (L.rep.length) pg.append(el('p', { html: L.rep.map(r => `<b>${r.n}:</b> ${r.L.join('; ')}`).join('<br>') }));
  if (L.news.length) pg.append(el('p', { html: '<b>Что ещё было за год:</b><br>' + L.news.map(n => '· ' + n).join('<br>') }));
  pg.append(row(btn('Счётная книга', () => report('fin'), 'sm'), btn('Амбары', () => report('food'), 'sm')));
}
/* газетная шапка: «Северная пчела», «Санкт-Петербургские ведомости», позже телеграф */
function gazTags() {
  const L = G.last || { news: [], profit: 0 }, t = [];
  if ((L.months ?? 8) < 3) t.push('famine');
  if (L.profit < 0) t.push('loss'); else if (L.profit > 600) t.push('profit');
  if (G.yr && G.last && G.last.news && G.last.news.some(n => /злоупотреб|скандал/i.test(n))) t.push('scandal');
  if (Object.values(G.pw).some(p => p.act && p.rel < 20)) t.push('war'); else t.push('peace');
  const ot = ['aleut', 'shum', 'kod', 'ken', 'yak', 'sit'].reduce((a, k) => a + G.gr[k].S, 0) / 6; if (ot < 30) t.push('otters_low');
  return t;
}
function gazLine(y) {
  const Z = TX.GAZ; if (!Array.isArray(Z)) return null;
  const inY = z => !z.y || (Array.isArray(z.y) ? y >= z.y[0] && y <= z.y[1] : z.y === y);
  const tags = gazTags(), cond = Z.filter(z => typeof z === 'object' && z.if && tags.includes(z.if) && inY(z));
  if (cond.length && (y % 3)) return cond[(y * 5) % cond.length].t;
  const free = Z.filter(z => typeof z === 'string' || (!z.if && inY(z)));
  const f = free.length ? free[(y * 7) % free.length] : null;
  return f ? (typeof f === 'string' ? f : (f.src ? `«${f.src}»: ` : '') + f.t) : null;
}
