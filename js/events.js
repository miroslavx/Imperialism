'use strict';
/* ================= СОБЫТИЯ, ВЕСТИ, ОТКРЫТИЯ И КНИГА УКАЗОВ =================
   Все данные — декларативные (decrees.js, evdata.js): условия cond и эффекты e из общего словаря.
   Особая механика — хуки sp (petersburg.js). */
const DEC_ = () => (typeof DECREES !== 'undefined' && DECREES.LIST) || [];
const EVD_ = () => (typeof EVD !== 'undefined' ? EVD : { HIST: [], RND: [], NEWS: [], DISC: [] });
const decById = id => DEC_().find(d => d.id === id);
const optOf = (d, k) => d && d.o.find(o => o.k === k);

/* ---------- условия ---------- */
const inRng = (v, r) => Array.isArray(r) ? v >= (r[0] ?? -Infinity) && v <= (r[1] ?? Infinity) : v >= r;
function condOK(c) {
  if (!c) return true;
  if (c.y && !inRng(G.year, c.y)) return false;
  if (c.flag && ![].concat(c.flag).every(f => G.flags[f])) return false;
  if (c.noflag && [].concat(c.noflag).some(f => G.flags[f])) return false;
  if (c.dec) for (const id in c.dec) { const s = G.signed[id]; if (s === undefined) return false; if (c.dec[id] !== 'any' && s !== c.dec[id]) return false; }
  if (c.nodec && [].concat(c.nodec).some(id => G.signed[id] !== undefined)) return false;
  if (c.bld && ![].concat(c.bld).every(colonyHas)) return false;
  if (c.nobld && [].concat(c.nobld).some(colonyHas)) return false;
  if (c.rel) for (const k in c.rel) { const ks = relKeys(k); if (!ks.length) return false; const v = ks.reduce((a, q) => a + G.pw[q].rel, 0) / ks.length; if (!inRng(v, c.rel[k])) return false; }
  if (c.gold && !inRng(G.gold, c.gold)) return false;
  if (c.trust && !inRng(G.trust, c.trust)) return false;
  if (c.order && !inRng(G.order, c.order)) return false;
  if (c.food && !inRng(foodMonths(), c.food)) return false;
  if (c.fac) for (const k in c.fac) if (!inRng(G.fac[k] ?? 50, c.fac[k])) return false;
  if (c.stock) for (const k in c.stock) if (!G.gr[k] || !inRng(G.gr[k].S, c.stock[k])) return false;
  if (c.path) for (const k in c.path) if ((G.paths[k] || 0) < pathNeed(k, c.path[k])) return false;
  if (c.cap) { const s = capital(); const at = s && s.n === 'Ново-Архангельск' ? 'sitka' : 'kodiak'; if (at !== c.cap) return false; }
  if (c.alt && !G.alt) return false;
  if (c.alt === false && G.alt) return false;
  if (c.disc && !G.disc[c.disc]) return false;
  if (c.war && [].concat(c.war).every(k => relKeys(k).every(q => G.pw[q].rel >= 20))) return false;
  if (c.sett && !playerSetts().some(s => s.k === c.sett)) return false;
  if (c.settN && !playerSetts().some(s => s.n === c.settN)) return false;
  if (c.gov && (!G.gov || G.gov.k !== c.gov)) return false;
  if (c.trait && !hasTrait(c.trait)) return false;
  return true;
}
/* связка «Британский щит»: «Порто-франко» требует 6 очков вместо 8; «Своя река»: договор народов при 6 */
function pathNeed(k, n) { if (k === 'V' && n === 8 && G.flags.shield) return 6; if (k === 'S' && n === 8 && G.flags.ownRiver && G.year >= 1917) return 6; return n; }
const condAny = (c, any) => condOK(c) && (!any || any.some(condOK));
/* проверка обещаний и требований: 'bld:shkola' 'rel:tl_sitka>=60' 'food>=6' 'dec:d22' 'flag:x' 'nodec:d4' 'order>=50' */
function chkOK(s) {
  if (!s) return true;
  const [k, v] = s.split(':'); if (v === undefined) { const m = s.match(/^(\w+)(>=|<=)(\d+)$/); if (!m) return false; const val = m[1] === 'food' ? foodMonths() : m[1] === 'order' ? G.order : m[1] === 'trust' ? G.trust : m[1] === 'gold' ? G.gold : 0; return m[2] === '>=' ? val >= +m[3] : val <= +m[3]; }
  if (k === 'bld') return colonyHas(v);
  if (k === 'dec') return G.signed[v] !== undefined;
  if (k === 'nodec') return G.signed[v] === undefined;
  if (k === 'flag') return !!G.flags[v];
  if (k === 'rel') { const m = v.match(/^(\w+)(>=|<=)(\d+)$/); if (!m) return false; const r = relKeys(m[1]).reduce((a, q) => a + G.pw[q].rel, 0) / Math.max(1, relKeys(m[1]).length); return m[2] === '>=' ? r >= +m[3] : r <= +m[3]; }
  return false;
}

/* ---------- эффекты ---------- */
function applyE(e, ctx) {
  if (!e) return;
  ctx = ctx || {};
  if (e.gold) { if (e.gold > 0) earn(e.gold, ESRC || 'Разовые суммы'); else { G.gold += e.gold; book('one', ESRC || 'Разовые суммы', e.gold); } }
  if (e.trust) trustAdd(e.trust);
  if (e.dept) for (const k in e.dept) trustAdd(e.dept[k], [k]);
  if (e.order) G.order = clamp(G.order + e.order, 0, 100);
  if (e.legacy) G.legacy += e.legacy;
  if (e.fac) for (const k in e.fac) facAdd(k, e.fac[k]);
  if (e.rel) for (const k in e.rel) relAdd(k === 'P' ? ctx.pw : k, e.rel[k]);
  if (e.path) for (const k in e.path) addPath(k, e.path[k]);
  if (e.pop) { if (e.pop > 0) G.yr.people = (G.yr.people || 0) + e.pop; else removePop(-e.pop); }
  if (e.natPop) for (const k in e.natPop) for (const q of relKeys(k)) G.pw[q].pop = Math.max(30, Math.round(G.pw[q].pop * (1 + e.natPop[k])));
  if (e.foodM) G.food = Math.max(0, G.food + Math.round(e.foodM * Math.max(1, popTotal()) / 12));
  if (e.st) for (const k in e.st) G.st[k] = Math.max(0, (G.st[k] || 0) + e.st[k]);
  if (e.stock) for (const k in e.stock) if (G.gr[k]) G.gr[k].S = clamp(G.gr[k].S + e.stock[k], 0, 100);
  if (e.close) for (const k in e.close) if (G.gr[k]) G.gr[k].cl = G.year + e.close[k];
  if (e.unit) spawnNear(e.unit.t, e.unit.n || 1);
  if (e.bld) { const s = capital(), C = s && G.C[s.id]; if (C) autoPlace(s, C, e.bld, { lvl: 1 }); }
  if (e.unlock) for (const t of [].concat(e.unlock)) (G.unl = G.unl || {})[t] = 1;
  if (e.market) for (const m in e.market) { if (!G.mk[m]) continue; if (e.market[m]) { G.mk[m].closed = 0; const F = DATA.MARKETS[m].flag; if (F) G.flags[F] = 1; if (m === 'boston') G.flags.bostonLegal = 1; } else { G.mk[m].closed = 9999; if (m === 'boston') G.flags.bostonBan = 1; } }
  if (e.disc) gainDisc(e.disc);
  if (e.sale) G.saleW = (G.saleW || 0) + e.sale;
  if (e.guns) for (const k in e.guns) for (const q of relKeys(k)) G.pw[q].guns += e.guns[k];
  if (e.us) G.us = clamp(G.us + e.us, 0, 100);
  if (e.brozh) { G.brozh.L = clamp(G.brozh.L + (e.brozh.L || 0), 0, 100); G.brozh.R = clamp(G.brozh.R + (e.brozh.R || 0), 0, 100); }
  if (e.flag) for (const f of [].concat(e.flag)) G.flags[f] = G.flags[f] || G.year;
  if (e.ev) schedEv(e.ev, 1);
  if (e.evIn) schedEv(e.evIn[0], e.evIn[1]);
  if (e.promise) addPromise(e.promise, ctx);
  if (e.mod) for (const k in e.mod) addMod(k, e.mod[k]);
  if (e.law) Object.assign(G.laws, e.law);
  if (e.end) G.endReq = e.end;
}
function schedEv(id, n) { (G.sched = G.sched || []).push([id, G.year + (n || 1)]); }
function addPromise(p, ctx) { G.promises.push({ t: fmt(p.t || 'обещание', ctx.ex), by: G.year + (p.y || 3), chk: p.chk, ok: p.ok, fail: p.fail, who: p.who || (ctx.pw ? 'pw:' + ctx.pw : ''), from: G.year }); }
/* обещания: сдержанное даёт, нарушенное снимает вдвое больше и запоминается */
function promisesYear() {
  for (const p of [...G.promises]) {
    const ok = chkOK(p.chk); if (!ok && p.by > G.year) continue;
    G.promises.splice(G.promises.indexOf(p), 1);
    ESRC = ok ? 'обещание сдержано' : 'обещание нарушено';
    if (ok) applyE(p.ok || { order: 3 }); else { const f = p.fail || { order: -6 }; applyE(f); if (p.who && p.who.startsWith('pw:')) { const k = p.who.slice(3); if (G.pw[k]) { relAdd(k, -10); G.pw[k].mem.push([G.year, p.t]); } } }
    ESRC = '';
    news(ok ? `Слово сдержано: ${p.t.replace(/^./, c => c.toLowerCase())}. Это оценили.` : `Слово нарушено: ${p.t.replace(/^./, c => c.toLowerCase())}. Такое помнят долго.`);
  }
}

/* ---------- события года ---------- */
function evCtx(e) {
  const c = {};
  const rk = (e.cond && (e.cond.rel || e.cond.war)) || null;
  let k = e.pw || (rk && (typeof rk === 'string' ? rk : Object.keys(rk)[0]));
  if (k && !PW[k]) k = relKeys(k)[0];
  if (!k && e.o) for (const o of e.o) if (o.e && o.e.rel) { const q = Object.keys(o.e.rel)[0]; if (PW[q]) { k = q; break; } }
  if (k && PW[k]) { c.pw = k; const s = G.setts.find(s => s.o === k && !s.dead); c.ex = { 'народ': PW[k].n, 'тойон': nm(PW[k].tl ? 'aleut' : 'aleut', k.length * 17 + G.year), 'место': s ? s.n : PW[k].n }; }
  const s = capital(); c.ex = Object.assign({ 'место': s ? s.n : '' }, c.ex || {});
  return c;
}
function evAvail(e) {
  if (e.alt && !G.alt) return false;
  if (e.alt === false && G.alt) return false;
  if (G.mode === 'short' && G.year > 1867) return false;
  return condOK(e.cond);
}
function yearEvents() {
  const out = [], E = EVD_(), y = G.year;
  // запланированные цепочки
  for (const [id, yy] of [...(G.sched || [])]) if (yy <= y) { G.sched.splice(G.sched.indexOf(G.sched.find(q => q[0] === id && q[1] === yy)), 1); const e = evById(id); if (e && !G.fired[e.id] && evAvail(e)) { G.fired[e.id] = y; out.push(inst(e)); } }
  for (const e of E.HIST || []) {
    if (G.fired[e.id] || e.y === undefined) continue;
    if (e.y !== y && !(e.y < y && (e.until ? y <= e.until : e.late && y - e.y <= e.late))) continue;
    if (!evAvail(e)) continue;
    G.fired[e.id] = y; out.push(inst(e));
  }
  // одно случайное событие за зимовку, одно и то же — не чаще раза в 5 лет
  if (y > 1799 && rnd() < .65) {
    const pool = (E.RND || []).filter(e => (!e.from || y >= e.from) && (!e.to || y <= e.to) && (G.cool[e.id] || 0) <= y && evAvail(e));
    let w = pool.reduce((a, e) => a + (e.w || 1), 0), r = rnd() * w;
    for (const e of pool) { r -= e.w || 1; if (r <= 0) { G.cool[e.id] = y + Math.max(5, e.cd || 5); out.push(inst(e)); break; } }
  }
  promisesYear();
  return out.slice(0, 7);
}
const evById = id => { const E = EVD_(); return (E.HIST || []).find(e => e.id === id) || (E.RND || []).find(e => e.id === id) || (typeof EVX !== 'undefined' && EVX[id]) || null; };
function inst(e, ctx) { const c = ctx || evCtx(e); if (e.on) e.on(G, c); if (e.sp) runSP(e.sp, c, e); if (e.chr) G.log.push(`${G.year}: ${fmt(e.chr, c.ex)}`); if (e.news) news(fmt(e.news, c.ex)); return { e, c }; }
function runSP(sp, c, src) { if (typeof SP !== 'undefined' && SP[sp]) { try { return SP[sp](c, src) || ''; } catch (er) { console.error(er); } } return ''; }
/* вести из-за рубежа: строки газеты; до телеграфа — с опозданием на год */
function yearNews() {
  const out = [], y = G.year, E = EVD_();
  for (const n of E.NEWS || []) {
    if (n.y !== y || (n.alt && !G.alt) || (G.mode === 'short' && y > 1867)) continue;
    if (n.e) { ESRC = 'весть из-за рубежа'; applyE(n.e); ESRC = ''; }
    out.push(n);
  }
  return out;
}

/* ---------- открытия метрополии ---------- */
function discYear() {
  const E = EVD_(), y = G.year, early = G.manor.gallery && G.manor.gallery.lvl >= 3 ? 1 : 0, out = [];
  for (const d of E.DISC || []) {
    if (G.disc[d.id] || (G.discQ || []).some(q => q.id === d.id)) continue;
    if (d.alt && !G.alt) continue;
    if (d.sov && !(G.finalSigned === 'R' || G.flags.soviet)) continue;
    if (y < d.y - early) continue;
    G.discQ.push({ id: d.id, y, free: d.y + 8 }); out.push(d);
  }
  // подождать: через 5–10 лет новинка приходит сама
  for (const q of [...G.discQ]) if (y >= q.free) { gainDisc(q.id); news(`Новинка добралась до колонии сама: ${(discById(q.id) || { n: q.id }).n.toLowerCase()}.`); }
  return out;
}
const discById = id => (EVD_().DISC || []).find(d => d.id === id);
function gainDisc(id) {
  if (G.disc[id]) return; G.disc[id] = G.year;
  G.discQ = (G.discQ || []).filter(q => q.id !== id);
  const d = discById(id); if (d && d.e) { ESRC = `открытие «${d.n}»`; applyE(d.e); ESRC = ''; }
  if (id === 'krug') G.flags.krug = G.flags.krug || G.year;
  if (id === 'telegraph' || id === 'cable') G.flags.telegraphW = 1;
}
function orderDisc(id, how) {
  const d = discById(id); if (!d) return 'Нет такой новинки';
  if (how === 'now') { const p = d.price || 400; if (!spend(p, `Заказ: ${d.n}`)) return poorTxt(p); gainDisc(id); return ''; }
  if (how === 'foreign') { const p = Math.round((d.price || 400) * .5); if (!spend(p, `Куплено у иностранцев: ${d.n}`)) return poorTxt(p); gainDisc(id); trustAdd(-3); addPath('V', 1, `новинка у иностранцев: ${d.n}`); return ''; }
  return '';
}

/* ================= КНИГА УКАЗОВ ================= */
const FIN_AT = 12;
function decOpened(id) { return !!(G.opened && G.opened[id]); }
function decAvail(d) {
  if (G.closedD && G.closedD[d.id]) return false;
  if (d.repeat) return !!repYear(d);
  if (G.signed[d.id] !== undefined) return false;
  if ((d.tier >= 4 || (d.cond && d.cond.alt)) && !G.alt) return false;
  if (d.until && G.year > d.until) return false;
  if (decOpened(d.id)) return condOK(Object.assign({}, d.cond || {}, { y: undefined, stock: undefined }));
  const yOK = G.year >= d.y, condO = condOK(d.cond);
  if (yOK && condO) return true;
  if (d.y2 && G.year >= d.y2 && condOK(Object.assign({}, d.cond || {}, { stock: undefined, flag: undefined }))) return true;
  return false;
}
function repYear(d) {
  if (Array.isArray(d.repeat)) { const done = (G.rep && G.rep[d.id]) || []; return d.repeat.find(r => G.year >= r && G.year - r <= 2 && !done.includes(r)) || 0; }
  if (d.repeat && d.repeat.every) { const last = (G.sy && G.sy[d.id]) || 0; if (G.year - last < d.repeat.every || G.year < d.y) return 0; const P = G.profits.slice(-3); return P.length === 3 && P.every(p => p > 0) ? G.year : 0; }
  return 0;
}
function decStatus(d) {
  if (G.closedD && G.closedD[d.id]) return ['вопрос снят другим указом', 'lk'];
  const s = G.signed[d.id];
  if (s !== undefined && !(d.repeat && repYear(d))) { const o = optOf(d, s); return [`решено${G.sy[d.id] ? ' в ' + G.sy[d.id] : ''}: «${o ? o.n : s}»`, 'ok']; }
  if (decAvail(d)) { const u = (G.urg || []).find(q => q.id === d.id); if (u) return [`не ждёт: решить до зимы ${u.due}`, 'urg']; return G.seals > 0 ? ['ждёт вашей печати', 'op'] : ['ждёт; печать вернут весной', 'av']; }
  if ((d.tier >= 4 || (d.cond && d.cond.alt)) && !G.alt) return ['если колония переживёт 1867 год', 'lk'];
  if (G.year < d.y) return [`не раньше ${d.y} года`, 'lk'];
  return ['время этого вопроса ещё не пришло', 'lk'];
}
/* почему нельзя подписать — строка вместо серой кнопки */
function signWhy(d, o) {
  if (G.signed[d.id] !== undefined && !(d.repeat && repYear(d))) return `Уже решено в ${G.sy[d.id] || G.year} году`;
  if (!decAvail(d)) return decStatus(d)[0];
  if (o.need && !condAny(o.need, o.needAny) || (!o.need && o.needAny && !o.needAny.some(condOK))) return 'Нужно: ' + needTxt(o.need || (o.needAny && o.needAny[0]));
  const urg = d.urgent || (G.urg || []).some(q => q.id === d.id);
  if (!urg && G.seals <= 0) return 'Печать в этом году уже приложена. Следующую вернут весной';
  return '';
}
function needTxt(c) {
  if (!c) return '';
  const L = [];
  if (c.path) for (const k in c.path) L.push(`дальше пройти по пути «${DATA.PATHS[k].n}»${typeof S !== 'undefined' && S.acct ? ` (${G.paths[k]} из ${pathNeed(k, c.path[k])})` : ''}`);
  if (c.dec) for (const id in c.dec) { const d = decById(id), o = d && optOf(d, c.dec[id]); L.push(o ? `вариант «${o.n}» в указе «${d.t}»` : `указ «${d ? d.t : id}»`); }
  if (c.trust) L.push(`больше доверия Петербурга${typeof S !== 'undefined' && S.acct ? ` (${c.trust[0]}+)` : ''}`);
  if (c.flag) L.push(c.flag === 'profit5' ? 'пять прибыльных лет подряд' : 'особый случай');
  if (c.bld) L.push(`здание: ${[].concat(c.bld).map(t => BL[t] ? BL[t].n.toLowerCase() : t).join(', ')}`);
  if (c.fac) for (const k in c.fac) L.push(`${DATA.FACS[k]} ${c.fac[k][0]}+`);
  return L.join(', ') || 'особый случай';
}
function signDecree(d, k, auto) {
  const o = optOf(d, k); if (!o) return '';
  const urg = d.urgent || (G.urg || []).some(q => q.id === d.id);
  if (!urg && !auto) G.seals = Math.max(0, G.seals - 1);
  ESRC = `указ «${d.t}»`;
  applyE(o.e);
  if (o.path) for (const p in o.path) addPath(p, o.path[p]);
  if (o.fac) for (const f in o.fac) facAdd(f === 'all' ? 'all' : f, o.fac[f] * 5);
  for (const id of o.opens || []) (G.opened = G.opened || {})[id] = G.year;
  for (const id of o.closes || []) (G.closedD = G.closedD || {})[id] = G.year;
  let r = '';
  if (o.sp) r = runSP(o.sp, { d, o }, d) || '';
  ESRC = '';
  G.signed[d.id] = k; G.sy[d.id] = G.year;
  if (d.repeat) { const ry = repYear(d) || G.year; (G.rep = G.rep || {})[d.id] = ((G.rep[d.id]) || []).concat(ry); }
  G.urg = (G.urg || []).filter(q => q.id !== d.id);
  G.lastDec = G.year;
  G.log.push(`${G.year}: указ «${d.t}» — ${o.n}${auto ? ' (по истечении срока)' : ''}`);
  const cm = checkCombos(); if (cm.length) r += (r ? ' ' : '') + cm.map(c => `Два указа сошлись — «${c.n}»: ${c.text}.`).join(' ');
  decVoices(d, o);
  return r;
}
/* вожаки одной фразой комментируют решение в газете */
function decVoices(d, o) {
  const F = (typeof TX !== 'undefined' && TX.FAC) || {}; const L = [];
  for (const f in o.fac || {}) { const v = o.fac[f], T0 = F[f]; if (!T0 || !T0.say || !G.fl[f]) continue; const a = v > 0 ? T0.say.up : T0.say.down; if (a && a.length) L.push(`${G.fl[f].name} (${DATA.FACSH[f]}): «${a[(G.year + f.length) % a.length]}»`); if (L.length >= 2) break; }
  if (L.length) (G.voices = G.voices || []).push([G.year, d.t, L]);
}
function revokeDecree(d) {
  if (d.lock || (optOf(d, G.signed[d.id]) || {}).lock) return 'Указ под замком: отменить нельзя';
  if (G.seals <= 0) return 'Нужна печать, а её вернут только весной';
  const o = optOf(d, G.signed[d.id]); G.seals--;
  if (o && o.e && o.e.mod) for (const k in o.e.mod) addMod(k, -o.e.mod[k], `отмена указа «${d.t}»`);
  delete G.signed[d.id]; G.order = clamp(G.order - 5, 0, 100);
  (G.revoked = G.revoked || {})[d.id] = G.year;
  G.log.push(`${G.year}: отменён указ «${d.t}»`);
  return '';
}
/* связки: вместе два варианта дают бонус или ловушку */
function checkCombos() {
  const out = [], CB = (typeof DECREES !== 'undefined' && DECREES.COMBOS) || [];
  G.combo = G.combo || {};
  for (const c of CB) {
    if (G.combo[c.id]) continue;
    if (!c.need.every(([id, k]) => G.signed[id] === k)) continue;
    G.combo[c.id] = G.year; ESRC = `связка «${c.n}»`; applyE(c.e); if (c.hook) runSP('combo_' + c.hook, {}, c); ESRC = '';
    G.log.push(`${G.year}: связка «${c.n}»`); out.push(c);
  }
  return out;
}
/* связка подсвечивается, когда вторая половина уже подписана */
function comboHint(d, o) {
  const CB = (typeof DECREES !== 'undefined' && DECREES.COMBOS) || [], L = [];
  for (const c of CB) { if (G.combo && G.combo[c.id]) continue; const mine = c.need.find(([id, k]) => id === d.id && k === o.k); if (!mine) continue; const rest = c.need.filter(q => q !== mine); if (rest.every(([id, k]) => G.signed[id] === k)) L.push(c); }
  return L;
}
/* срочные указы: таймер в годах; если не подписать — сработает худший вариант */
function urgentScan() {
  const out = [];
  for (const d of DEC_()) {
    if (!d.urgent || !decAvail(d)) continue;
    if ((G.urg || []).some(q => q.id === d.id)) continue;
    (G.urg = G.urg || []).push({ id: d.id, due: G.year + (d.urgent.years || 1) - 1 }); out.push(d);
  }
  return out;
}
function urgentExpire() {
  const out = [];
  for (const q of [...(G.urg || [])]) {
    if (q.due >= G.year) continue;
    const d = decById(q.id); G.urg.splice(G.urg.indexOf(q), 1);
    if (!d || G.signed[d.id] !== undefined && !(d.repeat && repYear(d))) continue;
    const def = d.urgent && d.urgent.def || d.o[d.o.length - 1].k;
    const r = signDecree(d, def, true); out.push([d, optOf(d, def), r]);
  }
  return out;
}
/* финальные указы: путь набрал 12 очков и подписан ключевой указ */
function finalReady(k) {
  const F = (typeof DECREES !== 'undefined' && DECREES.FINALS && DECREES.FINALS[k]); if (!F || G.finalSigned) return false;
  const need = k === 'Z' && G.flags.sejmCombo ? 9 : FIN_AT;
  if ((G.paths[k] || 0) < need) return false;
  if (F.key && F.key.length && !F.key.some(([id, o]) => G.signed[id] === o)) return false;
  return true;
}
const anyFinal = () => DATA.PKEYS.find(finalReady) || null;
function signFinal(k) {
  const F = DECREES.FINALS[k]; G.finalSigned = k; G.finalY = G.year;
  ESRC = `финальный указ «${F.t}»`; applyE(F.e); ESRC = '';
  if (typeof SP !== 'undefined' && SP['final_' + k]) SP['final_' + k]({});
  G.log.push(`${G.year}: финальный указ — ${F.t}`); manorGrant('final');
}
const pathLead = () => { let b = null, bv = 0; for (const k of DATA.PKEYS) if (G.paths[k] > bv) { bv = G.paths[k]; b = k; } return b; };
