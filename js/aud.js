'use strict';
/* ================= АУДИЕНЦИИ =================
   Собеседник по пояс на фоне своего места, реплика печатается по буквам, настроение видно лицом.
   Строение: приветствие по памяти → дело → уступить / торговаться / отказать → четвёртый ответ от черты правителя или толмача.
   Не больше двух в год (плюс срочные по сюжету). Без толмача часть реплик скрыта за «…». */
const AUD_MAX_Y = 2;
const audList = () => (Array.isArray(TX.AUD) ? TX.AUD : []);
const audById = id => audList().find(a => a.id === id);
function audState() { const A = G.aud = G.aud || { y: 0, seen: {} }; A.seen = A.seen || {}; A.cd = A.cd || {}; A.def = A.def || {}; A.war = A.war || {}; return A; }
const hasTolm = k => G.units.some(u => u.o === 'P' && u.t === 'tolm' && u.loc === 'map' && (!k || cheb(u.x, u.y, ...pwCenter(k)) <= 6)) || (k && PW[k] && PW[k].inner) || (k && G.pw[k] && G.pw[k].ag.kum);
const PBG = k => { const P = PW[k]; if (!P) return 'gate'; if (P.tl || k === 'kaigani' || k === 'eyak') return 'clanhouse'; if (k === 'unangan' || k === 'sugpiaq') return 'barabara'; if (k === 'pomo') return 'ross'; return 'tundra'; };
function audKey(a, c) { const w = String(a.who || ''); const [t, v] = w.includes(':') ? w.split(':') : [w, '']; if (t === 'pw') return { t: 'pw', k: v === 'P' || !v ? c && c.k : v }; if (t === 'P') return { t: 'pw', k: c && c.k }; return { t, k: v }; }
/* кто перед вами: имя, портрет, фон, настроение 0..4 и тон реплики 0..2 */
function audWho(a, c) {
  const K = audKey(a, c); let name = a.name || '', p0 = a.por, bg = a.bg, v = 50;
  if (K.t === 'pw' && PW[K.k]) {
    const P = PW[K.k], p = G.pw[K.k]; v = p ? p.rel : 50;
    name = name || (P.tl ? `старший тойон · ${P.n}` : P.inner ? `тойон ${nm('aleut', K.k.length * 31 + (G.aud.seen['meet_' + K.k] ? 0 : 1))} · ${P.n}` : `старейшина · ${P.n}`);
    if (!p0 || p0 === 'P') p0 = P.por; if (!bg || bg === 'P') bg = PBG(K.k);
  } else if (K.t === 'fac' && DATA.FACS[K.k]) { const L = G.fl[K.k]; v = G.fac[K.k] ?? 50; name = name || `${L ? L.name : 'вожак'} · ${DATA.FACSH[K.k]}`; if (!p0 || p0 === 'P') p0 = (L && L.por) || DATA.FACPOR[K.k]; bg = bg || 'office'; }
  else if (K.t === 'dept' && DATA.DEPTS[K.k]) { v = G.dept[K.k] ?? 50; name = name || `посланец: ${DATA.DEPTS[K.k].n}`; if (!p0) p0 = K.k === 'board' ? 'board' : 'minister'; bg = bg || 'board'; }
  else if (K.t === 'por') { p0 = p0 || K.k; v = c && c.v !== undefined ? c.v : 55; }
  if (!ART.POR || !ART.POR[p0]) p0 = { minister: 'board', skipper: 'captain' }[p0] || p0 || 'prikaz';
  if (G.manor && G.manor.wingR && G.manor.wingR.lvl >= 3) v += 8;
  const tone = v < 35 ? 0 : v >= 65 ? 2 : 1;
  return { name, por: p0, bg: bg || 'office', tone, mood: clamp(relLvl(v), 0, 4), v, k: K.t === 'pw' ? K.k : null, t: K.t };
}
function audEx(a, c) { const w = audWho(a, c), k = w.k, ex = {}; if (k && PW[k]) Object.assign(ex, { 'народ': PW[k].n, 'тойон': w.name.split(' · ')[0], 'место': (G.setts.find(s => s.o === k && !s.dead) || {}).n || PW[k].n }); return ex; }
function audText(a, c) {
  const w = audWho(a, c), ex = audEx(a, c);
  let t = fmt((a.say || [])[w.tone] || (a.say || [])[1] || (a.say || [])[0] || '', ex);
  const s = audState().seen[a.id];
  if (s && a.memSay) t = fmt(a.memSay, Object.assign({}, ex, { 'год': String(s.y) })) + ' ' + t;
  if (w.k && !PW[w.k].inner && !hasTolm(w.k)) { // без толмача часть слов не понять
    const ws = t.split(' '); let n = 0; t = ws.map((x, i) => (i > 4 && /[а-яё]{4,}/i.test(x) && (i * 7 + a.id.length) % 4 === 0 && ++n ? '…' : x)).join(' ').replace(/(…\s*){2,}/g, '… ');
    if (n) t += ' (без толмача часть слов не понять)';
  }
  const MG = TX.MANOR && TX.MANOR.guest; if (MG && MG.length && typeof manorLvl === 'function' && manorLvl() >= 4 && rnd() < .3) t = pickT(MG, G.year + a.id.length) + ' ' + t;
  return t;
}
const audOpts = (a, c) => (a.opts || []).map((o, i) => [o, i]).filter(([o]) => (!o.trait || hasTrait(o.trait)) && (!o.tolm || hasTolm(audWho(a, c).k)));
const audCost = o => Math.max(0, -((o.e && o.e.gold) || 0));
function audChips(o) {
  const p = []; const s = describeE(o.e); if (s && S.acct) p.push(...s.split(' · '));
  if (o.agree) { const A0 = DATA.AGREE.find(q => q.k === o.agree); if (A0) p.push(`Договорённость: ${A0.n}`); }
  if (o.promise) p.push(`Обещание: ${fmt(o.promise.t || '')}${o.promise.y ? `, ${o.promise.y} г.` : ''}`);
  if (o.risk) p.push(S.acct ? `Риск ${Math.round(o.risk.p * 100)}%` : o.risk.p >= .4 ? 'Риск: может выйти боком' : 'Риск: есть небольшой');
  if (o.defer) p.push('Вернутся через год');
  if (o.trait) p.push(`Черта: ${o.trait}`); if (o.tolm) p.push('Через толмача'); if (o.war) p.push('Риск вражды'); if (o.peace) p.push('Мир');
  if (!p.length) return null;
  return el('div', 'mchips', ...p.map(t => el('span', 'mchip ' + (/^Риск/.test(t) || /−\d/.test(t) ? 'bad' : /^Вернутся|^Черта|^Через|^Обещание/.test(t) ? 'neu' : 'good'), t)));
}
/* выбор ответа: последствия, договорённость, обещание, память */
function audChoose(a, c, i, silent) {
  const o = a.opts[i]; if (!o) return '';
  const w = audWho(a, c), k = w.k, A = audState(); let extra = '';
  ESRC = `аудиенция «${a.t}»`;
  applyE(o.e, { pw: k, ex: audEx(a, c) });
  if (o.agree && k && G.pw[k] && !G.pw[k].ag[o.agree]) { G.pw[k].ag[o.agree] = G.year; const A0 = DATA.AGREE.find(q => q.k === o.agree); extra += ` Договорились: «${A0 ? A0.n : o.agree}».`; manorGrant('ag_' + k); if (o.agree === 'torg' || o.agree === 'cerem') addPath('S', 1); }
  if (o.promise) addPromise(o.promise, { pw: k, ex: audEx(a, c) });
  const hit = o.risk && rnd() < o.risk.p; if (hit) { applyE(o.risk.e, { pw: k }); extra += ' ' + fmt(o.risk.t || '', audEx(a, c)); }
  if (o.sp) extra += ' ' + (runSP(o.sp, { pw: k }, a) || '');
  if (o.war && k) { relSet(k, Math.min(G.pw[k].rel, 10)); G.pw[k].war = G.year; A.war[k] = G.year; G.stat.wars++; }
  if (o.peace && k && !hit) { relSet(k, Math.max(G.pw[k].rel, 32)); G.pw[k].war = 0; A.war[k] = 0; G.pw[k].ag.cerem = G.year; }
  if (o.defer) A.def[a.id] = { y: G.year + 1, c };
  if (a.id === 'war_decl' && k) A.war[k] = G.year;
  if (a.id === 'peace_offer' && k && !o.defer && !hit) { relSet(k, Math.max(G.pw[k].rel, 30)); A.war[k] = 0; }
  ESRC = '';
  A.seen[a.id] = { y: G.year, o: i };
  if (k) (G.pw[k].mem = G.pw[k].mem || []);
  G.log.push(`${G.year}: аудиенция «${fmt(a.t, audEx(a, c))}» — ${o.n}`);
  if (!silent) sfx('quill');
  return (fmt(o.reply || '', audEx(a, c)) + extra).trim();
}

/* ---------- поводы для аудиенций после зимовки ---------- */
function audYear() {
  const A = audState(), out = [], y = G.year, has = id => !!audById(id);
  const add = (id, c, pri) => { const a = audById(id); if (a && (!a.cond || condOK(a.cond)) && !out.some(q => q.id === id && (q.c.k || '') === ((c && c.k) || ''))) out.push({ id, c: c || {}, pri: pri || 0 }); };
  const cool = (id, n) => (A.cd[id] || 0) <= y && (A.cd[id] = y + n, true);
  for (const id in A.def) if (A.def[id].y <= y) { add(id, A.def[id].c, 3); delete A.def[id]; }
  for (const k in G.pw) {
    const p = G.pw[k]; if (!p.act || !p.met) continue;
    if (!A.seen['meet_' + k] && envoyFor(k)) add('meet_' + k, { k }, 2);
    const war = p.rel < 20;
    if (war && !A.war[k]) { add('war_decl', { k }, 9); A.war[k] = y; }
    else if (war && A.war[k] && y - A.war[k] >= 2 && rnd() < .35) add('peace_offer', { k }, 6);
    else if (!war && A.war[k]) A.war[k] = 0;
    if (A.seen['meet_' + k] && rnd() < .07 && cool('dem_' + k, 8)) add('dem_' + k, { k }, 1);
    if (PW[k].tl && (p.ag.torg || p.ag.soyuz || p.rel >= 60) && rnd() < .25 && cool('potlatch_' + k, 4)) add('potlatch', { k }, 3);
  }
  for (const k of Object.keys(G.fac).filter(facActive)) if (G.fac[k] < 25 && cool('fac_' + k, 6)) add('fac_' + k, { f: k }, 5);
  if ((G.trust < 35 || G.profits.slice(-2).every(p => p < 0) && G.profits.length >= 2) && cool('dept_board', 8)) add('dept_board', {}, 3);
  if (mkOpen('boston') && rnd() < .12 && cool('skipper', 6)) add('skipper', {}, 1);
  if (G.signed.d12 === 'study' && y === (G.sy.d12 || 0) + 8) add('creole_return', {}, 4);
  if (G.pw.tl_sitka.ag.amanat && y - G.pw.tl_sitka.ag.amanat >= 15 && !A.seen.toyon_son) add('toyon_son', { k: 'tl_sitka' }, 4);
  if (y >= 1865 && y <= 1866 && !A.seen.maksutov) add('maksutov', {}, 7);
  if (G.alt) {
    if (y >= 1905 && rnd() < .3 && cool('agitator', 3)) add('agitator', {}, 4);
    if (y >= 1906 && y <= 1917 && rnd() < .15 && cool('deputy', 5)) add('deputy', {}, 2);
    if (y >= 1905 && G.fac.rab < 30 && cool('strike_leader', 5)) add('strike_leader', {}, 5);
    if (y === 1917 && !A.seen.commissar) add('commissar', {}, 7);
    if (y >= 1917 && G.flags.soviet && !A.seen.sovet) add('sovet', {}, 7);
    if (rnd() < .1 && cool('us_consul', 8)) add('us_consul', {}, 2);
    if (y >= 1880 && rnd() < .08 && cool('jp_captain', 10)) add('jp_captain', {}, 1);
    if (y >= 1880 && G.flags.star && rnd() < .15 && cool('prospector_boss', 6)) add('prospector_boss', {}, 2);
  }
  return out.sort((a, b) => b.pri - a.pri).filter((q, i) => i < AUD_MAX_Y || q.pri >= 8);
}
/* секретарь не заставляет ждать вечно: просит отсрочки, и это запоминают */
function audAuto(m) {
  const a = audById(m.id); if (!a) { m.done = 1; return; }
  const c = unpackC(m.c); let i = a.opts.findIndex(o => o.defer); if (i < 0) i = a.opts.length - 1;
  m.ans = a.opts[i].n; m.res = audChoose(a, c, i, true); m.done = 1; m.read = 1;
  const k = audWho(a, c).k; if (k && i === a.opts.length - 1) { relAdd(k, -2); G.pw[k].mem.push([G.year, 'правитель не принял старейшин']); }
  news(`Аудиенция «${fmt(a.t, audEx(a, c))}» не состоялась: секретарь ответил за правителя.`);
}

/* ---------- экран аудиенции ---------- */
function openAud(id, c, m, back) {
  const a = audById(id); if (!a || !G) return false;
  c = c || {};
  const w0 = audWho(a, c);
  S.av = { a, c, m, back, txt: audText(a, c), n: 0, reply: null, ans: null, blink: 0, w: w0, br: 0 };
  openOv('aud', (o, ov) => { ov.redraw = () => drawAud(o); ov.refit = ov.redraw; drawAud(o); ov.tick = () => audTick(); });
  music(w0.t === 'pw' ? 'aud_people' : w0.t === 'fac' && (w0.por === 'worker' || /agit|strike|sovet/.test(id)) ? 'aud_revol' : /skipper|consul|jp_|hbc|cal_gov|sutter/.test(id) ? 'aud_foreign' : w0.t === 'dept' || /board|kup/.test(id) ? 'aud_merchant' : 'aud_officer', { mood: w0.tone === 0 ? 'cold' : 'warm' });
  sfx('event');
  return true;
}
function drawAud(o) {
  const V = S.av, { a, c } = V, w = audWho(a, c);
  V.w = w; o.innerHTML = '';
  const scr = el('div', 'scr wood aud');
  scr.append(hdr(fmt(a.t, audEx(a, c)), `${G.year} · ${w.name}`, btn(V.ans !== null || V.m ? 'Удалиться' : 'Уйти', () => audLeave(), 'sm')));
  const stage = el('div', 'astage');
  const bgc = el('canvas', 'abg'); bgc.width = 320; bgc.height = 120; V.bgc = bgc;
  const pc = el('canvas', 'apor'); pc.width = 56; pc.height = 72; V.pc = pc;
  stage.append(bgc, pc, el('div', 'aname', w.name));
  const side = el('div', 'aside page scroll');
  const say = el('p', 'asay'); V.sayEl = say; if (V.ans !== null || V.n >= V.txt.length) say.textContent = V.txt;
  side.append(say);
  if (V.ans === null) {
    const box = el('div', 'aopts'); V.optEl = box; box.style.visibility = V.n >= V.txt.length ? 'visible' : 'hidden';
    for (const [op, i] of audOpts(a, c)) {
      const cost = audCost(op), wy = cost > 0 && !canSpend(cost) ? poorTxt(cost) : '';
      const b = btn('', () => audPick(i), 'opt mopt', !!wy, wy);
      b.append(el('span', 'on', op.n)); if (op.sub) b.append(el('span', 'sub', op.sub));
      box.append(b); const ch = audChips(op); if (ch) box.append(ch);
    }
    side.append(box);
  } else {
    side.append(el('p', 'mans', `Вы: «${V.ans}»`));
    const r = el('p', 'asay'); V.repEl = r; side.append(r);
    side.append(btn('Удалиться', () => audLeave(), 'g'));
  }
  if (w.k) side.append(pedBtn('pw', w.k));
  const body = el('div', 'mbody'); body.append(stage, side);
  scr.append(body); o.append(scr);
  audPaint(true); refresh();
}
function audPaint(force) {
  const V = S.av; if (!V || !V.bgc) return;
  const f = S.f || 0, w = V.w;
  if (force || f % 2 === 0) { const x = V.bgc.getContext('2d'); const bg = A2f('audBg', w.bg, 320, 120, f); if (bg) x.drawImage(bg, 0, 0); else { const g = x.createLinearGradient(0, 0, 0, 120); g.addColorStop(0, '#4a5a6a'); g.addColorStop(1, '#1a1410'); x.fillStyle = g; x.fillRect(0, 0, 320, 120); } }
  const talking = V.reply === null ? V.n < V.txt.length : V.rn < V.reply.length;
  let fr = 0;
  if (talking && (f >> 1) % 2) fr = 2; else if (V.blink > 0) { fr = 1; V.blink--; } else if (rnd() < .02) V.blink = 2;
  if (V.gest) { fr = 3; V.gest--; }
  const px = V.pc.getContext('2d'); px.clearRect(0, 0, 56, 72);
  const img = A2f('bigPortrait', w.por, V.ans !== null && V.mood2 !== undefined ? V.mood2 : w.mood, fr);
  const br = (f >> 3) & 1; // дыхание
  if (img) px.drawImage(img, 0, br); else { px.imageSmoothingEnabled = false; px.drawImage(por(w.por), 8, 12 + br, 40, 48); }
}
function audTick() {
  const V = S.av; if (!V) return;
  if (V.reply === null && V.n < V.txt.length) { V.n = Math.min(V.txt.length, V.n + 3); V.sayEl.textContent = V.txt.slice(0, V.n); if (HAS_AU() && AUDIO.talk) try { AUDIO.talk(V.w.por, V.n); } catch (e) { /* тихо */ } if (V.n >= V.txt.length && V.optEl) V.optEl.style.visibility = 'visible'; }
  else if (V.reply !== null && V.rn < V.reply.length) { V.rn = Math.min(V.reply.length, V.rn + 3); if (V.repEl) V.repEl.textContent = V.reply.slice(0, V.rn); if (HAS_AU() && AUDIO.talk) try { AUDIO.talk(V.w.por, V.rn); } catch (e) { /* тихо */ } }
  audPaint(false);
}
function audSkip() { const V = S.av; if (!V) return; if (V.reply === null) { V.n = V.txt.length; V.sayEl.textContent = V.txt; if (V.optEl) V.optEl.style.visibility = 'visible'; } else { V.rn = V.reply.length; if (V.repEl) V.repEl.textContent = V.reply; } }
function audPick(i) {
  const V = S.av; if (!V || V.ans !== null) return;
  if (V.n < V.txt.length) return audSkip();
  const before = audWho(V.a, V.c).v;
  const r = audChoose(V.a, V.c, i);
  const after = audWho(V.a, V.c); V.mood2 = clamp(relLvl(after.v + (after.v - before)), 0, 4);
  V.ans = V.a.opts[i].n; V.reply = r || '…'; V.rn = 0; V.gest = 6;
  if (V.m) { V.m.done = 1; V.m.read = 1; V.m.ans = V.ans; V.m.res = r; }
  drawAud($('ov'));
}
function audLeave() {
  const V = S.av; S.av = null;
  if (V && V.ans === null && !V.m) { const a = V.a; let i = a.opts.findIndex(o => o.defer); if (i < 0) i = a.opts.length - 1; audChoose(a, V.c, i, true); toast('Вы ушли, ничего не ответив. Через год к этому разговору вернутся', 60); }
  if (V && V.back) { closeOv(); V.back(); } else if (V && V.m && G.mail && G.mail.includes(V.m)) openMail(G.mail.indexOf(V.m)); else closeOv();
}
/* письмо-приглашение в почте */
function audMailPage(pg, m) {
  const a = audById(m.id); if (!a) { pg.append(el('p', null, 'Посыльный не дождался ответа.')); m.done = 1; return; }
  const c = unpackC(m.c), w = audWho(a, c);
  pg.append(el('div', 'mhd', pic(por(w.por), 32, 38, 'mpor'), el('div', null, el('b', null, fmt(a.t, audEx(a, c))), el('div', 'dim', `${w.name} · ${m.y}${m.urg ? ' · ждут сейчас' : ''}`))));
  if (m.done) { pg.append(el('p', 'mans', `Ответ: «${m.ans}»`)); if (m.res) pg.append(el('p', null, m.res)); return; }
  pg.append(el('p', null, w.t === 'pw' ? 'Посланцы ждут у ворот палисада и просят правителя выйти к ним.' : 'Посетитель ждёт в приёмной.'));
  pg.append(btn('Принять', () => openAud(m.id, c, m), 'g'));
  pg.append(el('div', 'dim', 'Не примете до зимовки — к гостю выйдет секретарь. Такое запоминают.'));
}
