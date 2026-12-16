'use strict';
/* ================= ТОРГ, СУДА, ДОГОВОРЁННОСТИ, ЗИМОВКА =================
   Ничего не покупается само: каждый рейс и каждый заказ — по воле игрока, цена видна сразу.
   Продажа считается в момент погрузки (рынок насыщается), деньги приходят, когда судно вернётся. */
const HOLD = 100;                     // мест в трюме на единицу «трюма» судна
const PEOPLE_BATCH = 30;              // промышленников в одной партии найма
const MKORD = ['boston', 'okh', 'spb', 'cal', 'haw', 'hbc', 'sf', 'kanton', 'vlad'];
const infl = () => G.infl || 1;
const buyPrice = (m, g) => Math.round((DATA.MARKETS[m].sells[g] || 0) * infl() * (G.year >= 1914 && m === 'sf' ? .9 : 1) * 10) / 10;

/* ---------- суда в гавани ---------- */
const portOf = u => playerSetts().find(s => !s.off && cheb(s.x, s.y, u.x, u.y) <= 1 && G.C[s.id] && G.C[s.id].bl.some(b => b.t === 'pristan')) || null;
const portShips = () => G.units.filter(u => u.o === 'P' && UT(u).ship && u.loc === 'map' && !u.on && u.t !== 'krug' && portOf(u));
const shipsOut = () => G.voy.filter(v => v.ship);
function voyWhy(m, u) {
  const M = DATA.MARKETS[m];
  if (!mkOpen(m)) return mkWhy(m);
  if (M.own && !u) return 'Нужно своё судно у пристани';
  if (m === 'spb' && G.voy.some(v => v.m === 'spb' && v.from === G.year)) return 'Кругосветный корабль в этом году уже заказан';
  if (m === 'hbc' && G.voy.some(v => v.m === 'hbc' && v.from === G.year)) return 'Поставка по договору уже заказана';
  return '';
}
/* оценка рейса до отправки: выручка по насыщению рынка, цена заказа, место в трюме */
function voyQuote(m, sell, buy, u) {
  const M = DATA.MARKETS[m]; let rev = 0, cost = m === 'spb' ? M.fee || 0 : 0, units = 0; const L = [];
  const used0 = Object.assign({}, G.mk[m].used);
  for (const g in sell || {}) {
    const n = Math.min(sell[g] || 0, Math.floor(G.st[g] || 0)); if (n <= 0) continue;
    const sv = saleValue(m, g, n); G.mk[m].used[g] = (G.mk[m].used[g] || 0) + sv.n; rev += sv.v; units += sv.n;
    if (sv.n < n) L.push(`${GD[g].n}: рынок возьмёт только ${sv.n}`);
  }
  G.mk[m].used = used0;
  for (const g in buy || {}) { const n = buy[g] || 0; if (n <= 0) continue; if (g === 'people') { cost += (M.people || 0) * n; continue; } cost += buyPrice(m, g) * n; units += n; }
  const cap = u ? (UT(u).cap || 1) * HOLD : M.own ? 0 : 9999;
  return { rev: Math.round(rev), cost: Math.round(cost), units, cap, over: units > cap, notes: L };
}
function sendVoyage(m, sell, buy, u) {
  const M = DATA.MARKETS[m], w = voyWhy(m, u); if (w) return w;
  const q = voyQuote(m, sell, buy, u);
  if (q.over) return `Трюм вмещает ${q.cap}, а груза ${q.units}`;
  if (!q.units && !q.cost) return 'Нечего везти и нечего заказывать';
  if (q.cost && !canSpend(q.cost)) return poorTxt(q.cost);
  let rev = 0; const cargo = {};
  for (const g in sell || {}) { const n = Math.min(sell[g] || 0, Math.floor(G.st[g] || 0)); if (n <= 0) continue; const sv = mkSell(m, g, n); G.st[g] -= sv.n; rev += sv.v; if (sv.n) cargo[g] = sv.n; }
  const orders = {};
  for (const g in buy || {}) if (buy[g] > 0) orders[g] = g === 'people' ? buy[g] * PEOPLE_BATCH : buy[g];
  if (q.cost) spend(q.cost, m === 'spb' ? 'Кругосветка: фрахт и заказ' : `Заказ: ${M.n}`);
  rev = Math.round(rev);
  if (m === 'boston') { // шкиперы на рейде: серебро и товар сразу
    if (rev) earn(rev, 'Продажи: бостонские шкиперы', true);
    for (const g in orders) { if (g === 'food') G.food += orders[g]; else if (g === 'people') G.yr.people = (G.yr.people || 0) + orders[g]; else G.st[g] = (G.st[g] || 0) + orders[g]; }
    G.yr.bostonSale = 1; if (rev >= 300) for (const k of tlKeys()) G.pw[k].guns += 4;
    G.log.push(`${G.year}: торг с бостонскими шкиперами — ${fmtN(rev)} серебром`);
    return '';
  }
  const back = G.year + (M.delay || 0);
  const v = { id: G.nid++, n: u ? `${u.nm || UT(u).n} → ${M.n}` : m === 'spb' ? 'Кругосветный корабль' : M.n, m, from: G.year, back, rev, risk: M.risk || 0, cargo, orders };
  if (u) { v.ship = u.id; u.loc = 'voy'; if (G.sel === u.id) G.sel = 0; }
  G.voy.push(v);
  if (m === 'spb') G.flags.krugSent = G.year;
  return '';
}
/* что можно продать на рынке и что купить */
const mkBuys = m => Object.keys(DATA.MARKETS[m].buys).filter(g => (G.st[g] || 0) > 0 || true);
const mkSells = m => Object.keys(DATA.MARKETS[m].sells).concat(DATA.MARKETS[m].people ? ['people'] : []);
const mkDelayTxt = m => { const d = DATA.MARKETS[m].delay || 0; return m === 'boston' ? 'сразу' : d === 0 ? 'к зиме' : d === 1 ? 'через год' : `через ${d} года`; };

/* ---------- найм и верфь ---------- */
function unitCost(t) { const u = U[t]; let c = u.cost || 0; if (u.ship) c *= 1 + (G.mods.ship || 0) - (G.flags.ownShips && colonyHas('verf') ? .4 : 0); return Math.max(0, Math.round(c)); }
function recruitWhy(t) {
  const u = U[t], y = G.year;
  if (u.from && y < u.from) return `с ${u.from} года`;
  if (t === 'steam' && !(G.signed.d40 === 'steam' || colonyHas('verf') && y >= 1839 && G.flags.ownShips)) return 'нужен указ «Свои корабли» и верфь';
  if ((t === 'sloop' || t === 'brig' || t === 'cruiser') && !colonyHas('verf') && !mkOpen('boston')) return 'нужна верфь или бостонские шкиперы';
  if (t === 'cruiser' && y < 1820) return 'с 1820 года';
  if (t === 'baid') { const inn = G.pw.unangan.rel + G.pw.sugpiaq.rel; if (G.laws.draft === 'russian') return 'указ: только русские артели — байдарочных партий не собрать'; if (inn < 60 && G.laws.draft !== 'quota') return 'селения не дают людей: нужны лучшие отношения с унанган и сугпиак'; }
  if (t === 'gar' && !colonyHas('kazarma')) return 'нужна казарма (или прошение в Петербург)';
  if (t === 'line' && !colonyHas('kazarma')) return 'нужна казарма';
  if (t === 'tolm' && tierPop()[3] < 6 && !G.flags.kum) return 'нужны креолы-служащие (школа и контора)';
  if (t === 'artel' && popTotal() < 60) return 'мало людей в колонии';
  const c = unitCost(t); if (!canSpend(c)) return poorTxt(c);
  return '';
}
function recruit(t) {
  const w = recruitWhy(t); if (w) return w;
  const c = unitCost(t); spend(c, UT({ t }).ship ? 'Суда' : 'Набор отрядов');
  const s = capital(), sp = U[t].ship ? shipSpot(s) : [s.x, s.y];
  const u = mkUnit(t, 'P', sp[0], sp[1], U[t].ship ? { nm: `${U[t].s.toLowerCase()} ${nm('ship', G.year * 3 + G.nid)}` } : t === 'baid' ? { nm: `${pick(['Кадьякская', 'Уналашкинская', 'Атхинская', 'Чугацкая', 'Кенайская'])} партия` } : null);
  if (t === 'artel') removePop(10);
  if (t === 'baid' && G.laws.draft === 'quota') { G.pw.unangan.wel = clamp(G.pw.unangan.wel - 4, 0, 100); G.pw.sugpiaq.wel = clamp(G.pw.sugpiaq.wel - 4, 0, 100); }
  if (U[t].ship && !colonyHas('verf')) G.yr.bostonSale = 1;
  G.sel = u.id;
  return '';
}
/* артель ставит редут, одиночку или сезонный стан */
const POSTK = { red: ['Редут', 200], odn: ['Одиночка', 80], art: ['Артель (промысловый стан)', 60] };
function foundWhy(u, k) {
  if (u.t !== 'artel' || u.on || u.loc !== 'map') return 'Ставит только артель на суше';
  const i = idx(u.x, u.y); if (!MAP.ter[i] || T[MAP.ter[i]].nogo) return 'Нужна суша';
  if (G.setts.some(s => !s.dead && !s.off && cheb(s.x, s.y, u.x, u.y) <= (k === 'art' ? 1 : 2))) return 'Слишком близко к другому поселению';
  if (k === 'art' && !D8.some(([dx, dy]) => inb(u.x + dx, u.y + dy) && MAP.gr[idx(u.x + dx, u.y + dy)])) return 'Стан ставят у промысловых угодий';
  const o = MAP.own[i]; if (o && isNat(o) && G.pw[o].rel < 40 && k === 'red') return `Земли ${PW[o].n}: нужен хотя бы мир`;
  if (!canSpend(POSTK[k][1])) return poorTxt(POSTK[k][1]);
  return '';
}
function foundPost(u, k) {
  const w = foundWhy(u, k); if (w) return w;
  spend(POSTK[k][1], 'Новые посты');
  const used = new Set(G.setts.map(s => s.n));
  const hist = SITES0.find(([n, a, b]) => cheb(a, b, u.x, u.y) <= 2 && !used.has(n));
  const name = hist ? hist[0] : k === 'red' ? `Редут №${playerSetts().length + 1}` : k === 'odn' ? `Одиночка у ${nearestPeopleName(u.x, u.y)}` : `Стан №${playerSetts().length + 1}`;
  const o = MAP.own[idx(u.x, u.y)];
  const s = newSett(name, u.x, u.y, k, {}); if (k === 'red') cityInit(s, 'red');
  killUnit(u); computeOwn();
  if (o && isNat(o)) relAdd(o, k === 'red' ? -6 : -2);
  G.log.push(`${G.year}: поставлен ${POSTK[k][0].toLowerCase()} — ${name}`);
  return s;
}
function nearestPeopleName(x, y) { let b = null, bd = 99; for (const s of G.setts) if (!s.dead && isNat(s.o)) { const d = cheb(s.x, s.y, x, y); if (d < bd) { bd = d; b = s; } } return b ? b.n : 'реки'; }

/* ---------- договорённости, подарки, война ---------- */
function agreeWhy(k, a) {
  const p = G.pw[k]; if (!p || !p.act) return 'Этого народа нет на карте';
  if (p.ag[a.k]) return 'Уже договорились';
  if (!envoyFor(k)) return 'Нужен посланник: экспедиция или толмач рядом, либо свой пост в 6 клетках';
  if (p.tryY === G.year) return 'Старейшины ответят не раньше следующего лета';
  if (a.tl && !PW[k].tl) return 'Торг у палисада — с тлингитами у стен столицы';
  if (a.k === 'cerem' && p.rel >= 60) return 'Вражды нет: церемония не нужна';
  if (a.k !== 'cerem' && p.rel < 20) return 'Во вражде не договариваются: сначала мирная церемония';
  if (a.k === 'soyuz' && relLvl(p.rel) < 3) return 'Союз — только между друзьями';
  if (a.gold && !canSpend(a.gold)) return poorTxt(a.gold);
  if (a.k === 'dary' && G.st.goods < 15) return 'Нужно 15 тюков тканей и табака на дары';
  return '';
}
function agreeTry(k, ak) {
  const a = DATA.AGREE.find(q => q.k === ak), w = agreeWhy(k, a); if (w) return { err: w };
  const p = G.pw[k]; p.tryY = G.year;
  const ch = agreeChance(k, a);
  if (a.gold) spend(a.gold, 'Дары и церемонии');
  if (ak === 'dary') G.st.goods -= 15;
  if (rnd() * 100 >= ch) { relAdd(k, -3); return { ok: false, ch }; }
  p.ag[ak] = G.year;
  const R = { torg: 6, dary: 6, pravo: 3, amanat: 4, cerem: 30, soyuz: 8, kum: 6 }[ak] || 4;
  if (ak === 'cerem') p.rel = Math.max(p.rel, 40);
  relAdd(k, R);
  ESRC = `договорённость «${a.n}» — ${PW[k].n}`;
  if (ak === 'torg' || ak === 'cerem' || ak === 'pravo') addPath('S', 1); if (ak === 'soyuz') addPath('S', 2);
  if (ak === 'amanat') { addPath('D', 1); G.legacy -= 2; facAdd('toy', -5); }
  if (ak === 'kum') { facAdd('duh', 5); facAdd('prom', -3); addMod('creole', 1); }
  if (ak === 'soyuz') { G.flags.soyuz = k; for (const q of tlKeys()) if (q !== k && PW[k].tl) relAdd(q, -5); }
  ESRC = '';
  G.log.push(`${G.year}: ${PW[k].n} — договорённость «${a.n}»`); manorGrant('ag_' + k);
  return { ok: true, ch };
}
const giftDone = k => G.giftY[k] === G.year;
function giftWhy(k, big) { if (giftDone(k)) return 'Подарок — не чаще раза в год: дружбу не купить оптом'; const c = big ? 300 : 100; if (!canSpend(c)) return poorTxt(c); return ''; }
function gift(k, big) {
  const w = giftWhy(k, big); if (w) return { err: w };
  const p = G.pw[k], c = big ? 300 : 100; spend(c, 'Дары народам'); G.giftY[k] = G.year;
  // у тлингитов дар без ответа — унижение: слишком щедрый дар при недоверии обижает
  if (big && PW[k].tl && p.rel < 45 && rnd() < .35) { relAdd(k, -4); return { ok: false, t: 'Толмач морщится: дар слишком велик, старейшинам нечем ответить. Это обида.' }; }
  const v = big ? 12 : 6; relAdd(k, v); return { ok: true, v };
}
function sellGuns(k) { if (!canSpend(0)) return; G.pw[k].guns += 100; earn(250, 'Продажа ружей', true); G.legacy -= 1; G.log.push(`${G.year}: проданы ружья — ${PW[k].n}`); news(`У ${PW[k].n} теперь на сотню наших ружей больше.`); }
function declareWar(k) { relSet(k, 8); G.pw[k].war = G.year; trustAdd(-2, ['mid', 'gos']); G.stat.wars++; G.log.push(`${G.year}: вражда с ${PW[k].n}`); }
function askPeace(k) { if (!canSpend(300)) return poorTxt(300); spend(300, 'Дары и церемонии'); relSet(k, 32); G.pw[k].war = 0; G.pw[k].ag.cerem = G.year; G.log.push(`${G.year}: мир с ${PW[k].n}`); return ''; }

/* ---------- инфляция смуты и мука на верхней панели ---------- */
function inflYear() {
  if (!G.alt) return;
  const y = G.year; let f = 1;
  if (y >= 1914 && y < 1917) f = 1.1; else if (y >= 1917 && y < 1922) f = G.flags.ownMoney ? 1.12 : 1.3; else if (y >= 1922 && y < 1925) f = .95;
  G.infl = Math.round(infl() * f * 100) / 100;
  if (f > 1 && y >= 1917) addMod('orderY', 0, '');
}
const flourPrice = () => Math.round(6 * infl());

/* ================= ЗИМОВКА: ОДИН ХОД ГОДА =================
   Возвращает всё, что ляжет на стол правителя стопкой писем. Без интерфейса — им пользуется и симулятор. */
function winter() {
  const was = { trust: G.trust, order: G.order, gold: Math.round(G.gold) };
  endYear();
  inflYear();
  const R = { y: G.year, was };
  R.pets = petResolve();
  R.dem = factionDemands();
  R.anger = angerLadder();
  R.exp = urgentExpire();
  R.urg = urgentScan();
  R.news = yearNews();
  R.disc = discYear();
  R.evs = yearEvents();
  // правитель: срок, отзыв
  if (G.trust < 20) G.lowTrustY = (G.lowTrustY || 0) + 1; else G.lowTrustY = 0;
  G.wrk0 = G.stat.wrecks || 0;
  if (G.lowTrustY >= 2 && !(G.gov && G.gov.k === 'baranov' && G.year < 1818)) { R.old = G.gov ? G.gov.name : ''; govRecall(); G.lowTrustY = 0; R.recall = 1; }
  else if (govTermEnds() && !G.govPick) { G.govPick = { y: G.year, c: govCandidates() }; R.govPick = 1; }
  // хартия: письмо за пять лет
  for (const cy of [1821, 1844, 1862]) if (G.year === cy - 5) R.charterWarn = cy;
  R.liquidWarn = liquidWarn();
  const fc = forecast(); R.treas = fc.profit < 0 && G.year > 1800;
  R.over = checkOver();
  G.wn = R;
  return R;
}
