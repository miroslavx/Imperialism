'use strict';
/* ================= ЗИМОВКА: ИТОГ ГОДА =================
   Порядок по документу 1: добыча и выработка → еда → нужды жителей → деньги по формуле → запасы зверя → события. */

/* ---------- промысел ---------- */
function huntK() { return clamp(1 + (G.mods.hunt || 0) + (G.st.tools > 0 ? .1 : 0) + (G.fac.prom >= 70 ? .1 : G.fac.prom < 25 ? -.1 : 0) + (G.fac.toy < 25 ? -.15 : 0), .4, 1.6); }
const stockWord = S => (S >= 70 ? 'много' : S >= 40 ? 'хватает' : S >= 15 ? 'мало' : 'почти нет');
function stockArrow(k) { const g = G.gr[k], n = huntersAt(k).length, r = k === 'pri' ? .15 : .2, grow = r * g.S * (1 - g.S / 100), take = g.cl > G.year ? 0 : k === 'pri' ? sealTake(g.S).h : n * 6 * g.S / 100 * huntK() * (1 + (G.mods.depl || 0)), d = grow - take; return d > 1 ? '▲' : d < -4 ? '▼▼' : d < -.5 ? '▼' : '-'; }
const huntersAt = k => G.units.filter(u => u.o === 'P' && u.t === 'baid' && u.loc === 'map' && !u.on && MAP.gr[idx(u.x, u.y)] === k);
function sealTake(S) { const m = G.sealMode; const h = m === 'stop' ? 0 : 8 * S / 100 * (m === 'bach' ? .6 : 1) * (1 + (G.mods.seal || 0)); return { h, depl: m === 'bach' ? h * .5 : h }; }
function huntYear(rep) {
  const L = [], k = huntK();
  for (const u of G.units.filter(u => u.o === 'P' && u.t === 'baid' && u.loc === 'map')) {
    const g = u.on ? null : MAP.gr[idx(u.x, u.y)];
    if (!g) { u.last = 'дома'; continue; }
    const gr = G.gr[g];
    if (gr.cl > G.year) { u.last = 'угодье закрыто'; continue; }
    let h = 6 * gr.S / 100 * k;
    // воды тлингитов без права промысла - стычки
    const owner = g === 'sit' ? 'tl_sitka' : g === 'yak' ? 'tl_yakutat' : null;
    if (owner && G.pw[owner].act && !G.pw[owner].ag.pravo && G.pw[owner].rel < 60 && rnd() < .3 * (1 + (G.mods.raid || 0))) {
      relAdd(owner, -5); h *= .5; const nmz = deathNames(1 + Math.floor(rnd() * 2), 'в стычке');
      news(`${u.nm || 'Партия'} зашла в чужие воды, и хозяева (${PW[owner].n}) встретили её стрельбой. Погибли: ${nmz}.`);
    }
    let pelts = Math.round(4 * h * (owner && G.pw[owner].ag.pravo ? .85 : 1));
    gr.S = Math.max(0, gr.S - h * (1 + (G.mods.depl || 0)));
    G.st.otter += pelts; gr.last = (gr.last || 0) + pelts; u.last = `${pelts} шкур`;
    L.push(`${u.nm || 'партия'} вернулась с угодья "${DATA.GROUNDS[g].n}": ${pelts} ${plural(pelts, 'шкура', 'шкуры', 'шкур')}`);
    // разнарядка забирает мужчин от заготовки пищи на зиму
    const dr = G.laws.draft || 'quota', wl = dr === 'quota' ? -3 : dr === 'amanat' ? -2 : dr === 'hire' ? 1 : 0;
    const inn = g === 'kod' || g === 'ken' ? 'sugpiaq' : 'unangan'; if (G.pw[inn]) G.pw[inn].wel = clamp(G.pw[inn].wel + wl, 0, 100);
    if (G.st.tools > 0) G.st.tools = Math.max(0, G.st.tools - 1);
  }
  // котик на Прибыловых: стадо одно
  if (playerSetts().some(s => s.k === 'art' && s.x < 8)) {
    const g = G.gr.pri, t = sealTake(g.S); const n = Math.round(t.h * 10) / 10;
    g.S = Math.max(0, g.S - t.depl); const hundreds = Math.round(n);
    if (hundreds) { G.st.seal += hundreds; L.push(`с Прибыловых островов привезли котика: ${hundreds} ${plural(hundreds, 'сотня', 'сотни', 'сотен')} шкур`); }
  }
  // пушной торг редутов и одиночек
  let fur = 0, ivory = 0;
  for (const s of playerSetts()) {
    if (s.off || s.k === 'cap' || s.k === 'art') continue;
    const np = nearPeoples(s, 6); let v = 0;
    for (const q in np) v += [0, .4, .8, 1.1, 1.3][relLvl(G.pw[q].rel)] * 25;
    v *= (1 + (G.mods.furTrade || 0)) * (G.st.goods > 0 ? 1 : .5);
    fur += v; if (s.y < 12) ivory += 5;
  }
  fur = Math.round(fur); G.st.goods = Math.max(0, G.st.goods - Math.round(fur / 12)); G.st.fur += fur; G.st.ivory += ivory;
  if (fur) L.push(`на постах выменяли ${fur} ${plural(fur, 'шкуру', 'шкуры', 'шкур')} пушнины${ivory ? ` и ${ivory} ${plural(ivory, 'пуд', 'пуда', 'пудов')} моржовой кости` : ''}`);
  if (L.length) rep.push({ n: 'Промысел', L });
  // запасы растут: быстрее всего в середине, почти не растут у нуля
  for (const kk in G.gr) { const g = G.gr[kk], r = kk === 'pri' ? .15 : .2; g.prev = g.S; g.S = clamp(g.S + r * g.S * (1 - g.S / 100) + (g.S < 3 ? .3 : 0), 0, 100); }
}

/* ---------- рейсы: возвращаются суда, приходит обоз Правления ---------- */
function voyagesYear(rep) {
  const L = [];
  for (const v of G.voy.slice()) {
    if (v.back > G.year) continue;
    G.voy.splice(G.voy.indexOf(v), 1);
    let risk = v.risk * (1 + (G.mods.wreck || 0)) * (G.manor.tower && G.manor.tower.lvl >= 3 ? .75 : 1) * (colonyHas('radio') ? .6 : 1) * (G.flags.creoleFleet ? .5 : 1) * (G.yr.storms ? 1.5 : 1);
    if (G.yr.noShips && v.m === 'spb') { v.back = G.year + 1; G.voy.push(v); continue; }
    if (risk > 0 && rnd() < risk) {
      L.push(`${v.n}: судно погибло, груз на дне`); G.stat.wrecks = (G.stat.wrecks || 0) + 1;
      news(`${v.n}: судно не вернулось. Осенью у мыса нашли обломки и бочонок с клеймом компании. Груз и выручка пропали.`);
      if (v.ship) { const u = byId(v.ship); if (u) killUnit(u); deathNames(2 + Math.floor(rnd() * 4), 'кораблекрушение'); }
      continue;
    }
    if (v.rev) earn(v.rev, v.m === 'board' ? 'Обоз Правления' : `Продажи: ${DATA.MARKETS[v.m] ? DATA.MARKETS[v.m].n : v.n}`, true);
    for (const g in v.orders || {}) { if (g === 'people') G.yr.people = (G.yr.people || 0) + v.orders[g]; else if (g === 'food') G.food += v.orders[g]; else G.st[g] = (G.st[g] || 0) + v.orders[g]; }
    if (v.ship) { const u = byId(v.ship); if (u) { u.loc = 'map'; const c = capital(); const sp = shipSpot(c); u.x = sp[0]; u.y = sp[1]; u.mv = 0; } }
    L.push(`${v.n}: ${v.rev ? `привезли ${fmtN(v.rev)} руб. выручки` : 'вернулись'}${Object.keys(v.orders || {}).length ? ', заказ выгружен на склад' : ''}`);
  }
  if (L.length) rep.push({ n: 'Суда и обозы', L });
}
function shipSpot(s) { if (!s || s.off) return [33, 29]; if (coastal(s.x, s.y)) { for (const [dx, dy] of D8) if (isW(s.x + dx, s.y + dy)) return [s.x + dx, s.y + dy]; } return [s.x, s.y]; }
/* непроданные с прошлой осени меха забирает обоз Правления: 60% цены, деньги через год */
function boardTransport() {
  if (G.flags.noBoard) return;
  let v = 0; const cargo = {};
  for (const g of ['otter', 'seal', 'fur', 'ivory']) { const n = Math.floor(G.st[g]); if (n > 0) { v += n * GD[g].p * .5 * (1 + (G.mods.sales || 0)); cargo[g] = n; G.st[g] = 0; } }
  v = Math.round(v); if (v > 0) G.voy.push({ id: G.nid++, n: 'Обоз Правления (меха через Охотск, полцены)', m: 'board', back: G.year + 1, rev: v, risk: .06, cargo, orders: {} });
}

/* ---------- еда, цинга и здоровье ---------- */
function foodYear(rep) {
  const pop = Math.max(1, popTotal()), p = foodProd();
  const avail = G.food + G.st.bread + p.food + p.fresh + p.bread;
  const months = clamp(Math.floor(12 * avail / pop - 6), 0, 12);
  G.lastMonths = months;
  let rem = pop; const uF = Math.min(p.fresh, rem); rem -= uF; const fish = G.food + p.food, uf = Math.min(fish, rem); rem -= uf;
  G.st.bread += p.bread; const ub = Math.min(G.st.bread, rem); rem -= ub; G.st.bread -= ub;
  const keep = colonyHas('solovar') ? 1 : .5;
  G.food = Math.round((fish - uf) * keep);
  const freshShare = uF / pop, div = (p.fresh > 0) + (fish > 0) + (G.st.bread + ub > 0);
  G.yr.fresh = freshShare; G.yr.div = div; G.yr.months = months;
  const L = [`хватило ${foodUntil(months)}`];
  if (months < 6 && months >= 3) { G.order = clamp(G.order - 3, 0, 100); L.push('с рождества пайки урезали вдвое'); }
  if (months < 3 && months >= 1) { G.order = clamp(G.order - 10, 0, 100); G.stat.famine++; const n = Math.max(2, Math.round(pop * .03)); removePop(n); L.push(`голодная зима, ели ремни и ракушки; не дожили до весны ${deathNames(Math.min(n, 4), 'голод')}${n > 4 ? ' и другие' : ''}`); }
  if (months < 1) { G.stat.famine++; G.yr.famine0 = 1; }
  if (freshShare < .2) L.push('свежего на столе почти не было, к весне пошла цинга');
  rep.push({ n: 'Еда', L });
}
function healthYear() {
  let h = 60, n = 0, bn = 0, lz = 0, dirty = 0;
  for (const s of playerSetts()) { const C = G.C[s.id]; if (!C) continue; for (const b of C.bl) if (b.t === 'izba' && b.pop) { n++; if (svcCover(C, b, 'banya')) bn++; if (svcCover(C, b, 'lazaret')) lz++; if (bNear(C, b, q => BL[q.t].dirty).length) dirty++; } }
  if (n) { h += Math.round(bn / n * 8 + lz / n * 10) - Math.min(9, dirty * 3); }
  h += (G.yr.fresh ?? .3) < .2 ? -12 : 0; h += G.yr.div >= 3 ? 5 : 0; h += G.mods.health || 0; if ((G.lastMonths ?? 8) < 3) h -= 10;
  if (colonyHas('lazaret') && G.disc.narcosis) h += 3;
  G.health = clamp(Math.round(h), 5, 95);
  if (G.health < 40) { const pop = popTotal(), d = Math.max(1, Math.round(pop * (40 - G.health) / 500)); removePop(d); news(`Цинга и хвори не отпускали всю зиму. Схоронили: ${deathNames(Math.min(d, 3), 'цинга')}${d > 3 ? ` и ещё ${cnt(d - 3, 'человека', 'человек', 'человек')}` : ''}.`); }
}

/* ---------- порядок ---------- */
function orderTarget() {
  const P = [['База', 50]];
  const mo = G.lastMonths ?? 8; if (mo < 1) P.push(['Голод без хлеба', -15]); else if (mo < 3) P.push(['Голодная зима', -10]); else if (mo < 6) P.push(['Урезали пайки', -3]);
  P.push(['Здоровье', Math.round(((G.health ?? 60) - 60) / 4)]);
  if (G.gold < credit()) P.push(['Долг сверх кредита: жалованье задержано', -15]); else if (G.gold < 0) P.push(['Долг Правлению', -4]);
  const gar = playerSetts().filter(s => !s.off && unitsAt(s.x, s.y).some(u => u.o === 'P' && UT(u).mil)).length; if (gar) P.push(['Гарнизоны', Math.min(6, gar * 2)]);
  let b = 0; for (const s of playerSetts()) { const C = G.C[s.id]; if (C) for (const q of C.bl) if (BL[q.t].order && bOk(C, q)) b += BL[q.t].order; } if (b) P.push(['Казарма и суд', Math.min(6, b)]);
  if (G.mods.orderY) P.push([G.mods.orderY > 10 ? 'Законы и указы (потолок +10)' : 'Законы и указы', clamp(G.mods.orderY, -12, 10)]);
  const ks = Object.keys(G.fac).filter(facActive), avg = ks.reduce((a, k) => a + G.fac[k], 0) / Math.max(1, ks.length); P.push(['Настроение фракций', Math.round((avg - 50) / 4)]);
  if (Object.values(G.pw).some(p => p.act && PW !== null && p.rel < 20)) P.push(['Вражда с соседями', -4]);
  if (G.laws.pay === 'debt') P.push(['Долги в лавке', -3]);
  return { t: P.reduce((a, p) => a + p[1], 0), parts: P };
}
const facActive = k => G.year >= (DATA.FACFROM[k] || 0) && !(k === 'star' && !G.alt) && !(k === 'rab' && !G.alt) && !(k === 'per' && !G.alt);

/* ---------- фракции и ведомства ---------- */
function factionsYear(profit) {
  for (const k in G.fac) G.fac[k] = clamp(Math.round(G.fac[k] + (50 - G.fac[k]) * .06), 0, 100);
  const tp = tierPop();
  if ((G.lastMonths ?? 8) < 3) { facAdd('prom', -6); facAdd('graj', -6); }
  if (profit > 0) facAdd('kup', 3); else facAdd('kup', -4);
  if (G.laws.draft === 'quota') facAdd('toy', -2);
  if (tp[3] > 0) facAdd('kre', 1);
  if (G.yr.wars) facAdd('flot', 2);
  for (const k in G.fl) if (G.fl[k] && G.year > G.fl[k].to) { const old = G.fl[k].name; G.fl[k] = genLeader(k); if (facActive(k)) news(`${DATA.FACS[k]}: ${old} отошёл от дел. Теперь за них говорит ${G.fl[k].name}.`); }
}
function deptsYear(profit, divPaid) {
  const D = G.dept, d = (k, v) => { if (D[k] !== undefined) D[k] = clamp(D[k] + v, 0, 100); };
  for (const k in D) D[k] = clamp(Math.round(D[k] + (50 - D[k]) * .06 + (G.mods.trustY || 0)), 0, 100);
  d('board', profit > 0 ? 2 : G.profits.slice(-2).every(p => p < 0) ? -3 : -1); if (!divPaid && profit > 0) d('board', -3);
  if (G.gold < credit()) d('fin', -2); else if (G.gold < 0) d('fin', -1); if (G.yr.subsidy) d('fin', -2);
  if (colonyHas('observ')) d('navy', 1); if (G.fac.flot >= 65) d('navy', 1); else if (G.fac.flot < 25) d('navy', -2);
  if (Object.values(G.pw).some(p => p.act && p.rel < 20)) d('mid', -2);
  if (G.yr.bostonSale && G.year >= 1821 && !G.flags.bostonLegal) { d('mid', -3); d('gos', -2); }
  if (colonyHas('shkola')) d('synod', 1); if (G.fac.duh < 25) d('synod', -3);
  if (G.order < 30) d('gos', -3); if (G.order >= 70) d('gos', 1);
  if (G.yr.scandal) { d('gos', -6); d('fin', -3); }
  G.trust = trustOf();
}
/* скандал: риск растёт от решений, а не случайно с потолка */
function scandalYear() {
  const r = (G.mods.scandal || 0) / 20; if (r > 0 && rnd() < Math.min(.3, r)) { G.yr.scandal = 1; news('Петербургская газета пишет о злоупотреблениях в колонии. В министерствах эту газету читают.'); }
}

/* ---------- народы ---------- */
function peoplesYear() {
  for (const k in G.pw) {
    const p = G.pw[k], P = PW[k]; if (!p.act) continue;
    p.rel = clamp(Math.round(p.rel + ((P.rel || 50) - p.rel) * .04 + (G.mods.relY || 0) + (P.inner ? (G.mods.natY || 0) / 2 : 0)), 0, 100);
    if (p.ag.dary) { if (G.st.goods >= 8) { G.st.goods -= 8; relAdd(k, 2); } else relAdd(k, -3); }
    if (P.inner) {
      p.wel = clamp(Math.round(p.wel + (60 - p.wel) * .1 + (G.mods.natY || 0)), 0, 100);
      const ch = (p.wel - 50) / 1500 - .002; p.pop = Math.max(50, Math.round(p.pop * (1 + ch)));
    } else p.pop = Math.round(p.pop * (1 + (p.rel >= 40 ? .002 : -.002)));
  }
  // ружья бостонцев расходятся по тлингитам
  if (mkOpen('boston') && G.year < 1840) for (const k of tlKeys()) G.pw[k].guns += 3;
}

/* ---------- главный итог года ---------- */
function endYear() {
  G.news = G.news || []; G.yr.dead = G.yr.dead || []; const rep = [];
  G.prevT = { trust: G.trust, order: G.order, gold: Math.round(G.gold), months: foodMonths() };
  aiTurn();
  staff();
  const shopP = shopParts(), upkP = upkeepParts();
  // 1. добыча партий и выработка зданий
  boardTransport();
  huntYear(rep);
  for (const s of playerSetts()) { const C = G.C[s.id]; if (C) cityProd(s, C, rep); }
  voyagesYear(rep);
  // 2. еда
  foodYear(rep);
  // 3. нужды жителей: дома растут или пустеют
  cityWinter(rep);
  healthYear();
  // 4. деньги по главной формуле
  const shop = sumO(shopP), up = sumO(upkP), sales = sumO(G.cur.sales);
  const profit = sales + shop - up;
  G.gold += shop - up;
  let care = careOf(profit); if (care) { G.gold += care; G.yr.subsidy = 1; }
  const div = divOf(profit), divPaid = div > 0 && G.gold - div >= credit() - 200;
  if (divPaid) G.gold -= div;
  G.profits.push(profit); if (G.profits.length > 12) G.profits.shift();
  G.cum += profit;
  if (G.profits.length >= 5 && G.profits.slice(-5).every(p => p > 0)) G.flags.profit5 = 1; else delete G.flags.profit5;
  // 5. запасы зверя (в huntYear), стройка: пожары
  for (const s of playerSetts()) {
    const C = G.C[s.id]; if (!C) continue;
    forestRegrow(C);
    const risk = G.year < 1802 ? 0 : Math.min(.15, fireRisk(C) * .0035 * (1 + (G.mods.fire || 0)));
    if (rnd() < risk && !G.yr.fire) { const f = cityFire(s, C); if (f) { G.yr.fire = f; G.flags.bigfire = G.flags.bigfire || (f.n >= 3 ? G.year : 0); removePop(f.dead); } }
    const st = stageCheck(s, C); if (st) { news(`${s.n} растёт: теперь это ${st.toLowerCase()}. Землемер разметил новые участки под застройку.`); G.log.push(`${G.year}: ${s.n} - ${st.toLowerCase()}`); }
  }
  // побеги промышленников
  if (G.order < 40) { const n = Math.round((2 + rnd() * 3) * (1 + (G.mods.escape || 0))); if (n > 0) { removePop(n); G.stat.fled += n; news(`${nm('prom', G.year * 7)} с товарищами ушёл к бостонцам на первом же шкиперском судне. Недосчитались ${cnt(n, 'человека', 'человек', 'человек')}.`); } }
  // 6. показатели
  peoplesYear(); factionsYear(profit); scandalYear(); deptsYear(profit, divPaid || div === 0);
  const oT = orderTarget(); G.order = clamp(Math.round(G.order + (oT.t - G.order) * .5), 0, 100); G.oParts = oT.parts;
  if (G.gold < credit()) G.debtY++; else G.debtY = 0;
  if (typeof yearExtras === 'function') yearExtras(profit);
  G.last = { year: G.year, sales: Object.assign({}, G.cur.sales), shop: shopP, upk: upkP, one: Object.assign({}, G.cur.one), profit, div, divPaid, care, rep, news: G.news, months: G.lastMonths, dead: G.yr.dead, fire: G.yr.fire || null, first: G.yr.first || null, health: G.health, fresh: G.yr.fresh };
  G.news = []; resetCur();
  // новый год
  G.year++; G.yr = {};
  for (const m in G.mk) G.mk[m].used = {};
  for (const u of G.units) if (u.o === 'P') { u.mv = UT(u).m * 3; }
  G.seals = sealsMax();
  computeOwn(); updateMet();
}
function sealsMax() { let n = 1; if (G.C && playerSetts().some(s => G.C[s.id] && G.C[s.id].bl.some(b => b.t === 'kontora' && (b.eff ?? 1) > 0))) n++; if (G.manor.wingL && G.manor.wingL.lvl >= 3) n = Math.max(n, 2); if (G.gov && G.gov.rank >= 3) n++; if (G.flags.twoCaps && G.year < 1821) n = 1; return Math.min(3, n); }
