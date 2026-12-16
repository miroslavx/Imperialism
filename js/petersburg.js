'use strict';
/* ================= ПЕТЕРБУРГ, ПРАВИТЕЛИ, ОСОБЫЕ РЕШЕНИЯ, КОНЦОВКИ ================= */

/* ---------- особые хуки указов и событий ---------- */
function moveCapital(kind) {
  const old = capital();
  let s = G.setts.find(q => q.o === 'P' && q.n === 'Ново-Архангельск');
  if (!s) { const red = G.setts.find(q => q.o === 'P' && q.n === 'Михайловский редут' && !q.dead); s = newSett('Ново-Архангельск', 62, 30, kind === 'two' ? 'kon' : 'cap', {}); if (red) red.dead = true; }
  if (!G.C[s.id]) cityInit(s, kind === 'two' ? 'kon' : 'cap');
  if (kind !== 'two' && old && old.id !== s.id) { old.k = 'kon'; s.k = 'cap'; }
  const p = G.pw.tl_sitka; if (p) for (const q of G.setts) if (q.o === 'tl_sitka' && q.n === 'Шиш-Хи-Ну' && !q.dead && cheb(q.x, q.y, 62, 30) <= 1) { q.x = 63; q.y = 31; }
  reveal(62, 30, 3); computeOwn();
  return s;
}
function makeRoss() {
  if (G.setts.some(s => s.k === 'ross' && !s.dead)) return;
  const s = newSett('Колония Росс', -1, -1, 'ross', { off: 1, ross: 1 }); s.k = 'ross'; cityInit(s, 'ross'); G.flags.ross = G.year; G.flags.cal = G.flags.cal || G.year; G.pw.pomo.act = 1; G.pw.pomo.met = 1;
}
function dropRoss() { const s = G.setts.find(s => s.k === 'ross' && !s.dead); if (s) { s.dead = true; delete G.C[s.id]; } G.pw.pomo.act = 0; }
function newPost(n, x, y, k) { if (G.setts.some(s => s.o === 'P' && s.n === n && !s.dead)) return; const s = newSett(n, x, y, k, {}); if (k === 'red' || k === 'kon') cityInit(s, k); reveal(x, y, 3); computeOwn(); return s; }
function epidemic(villagesLoss, cityLoss, label) {
  for (const k of ['unangan', 'sugpiaq', 'yupik', 'dena', 'tl_sitka', 'koyukon']) if (G.pw[k] && G.pw[k].act) G.pw[k].pop = Math.round(G.pw[k].pop * (1 - villagesLoss * (G.pw[k].ag.kum ? .9 : 1) * (1 + (G.mods.epi || 0))));
  const n = Math.round(popTotal() * cityLoss * (colonyHas('lazaret') ? .5 : 1)); removePop(n);
  G.stat.pox = (G.stat.pox || 0) + villagesLoss; G.flags.poxY = G.year;
  const vs = G.setts.filter(s => !s.dead && (s.o === 'unangan' || s.o === 'sugpiaq' || s.o === 'yupik')).slice(0, 6).map(s => s.n);
  return `${label}. Хоронят в селениях: ${vs.join(', ')}.`;
}
function charterVote(mod) {
  const P5 = G.profits.slice(-5), good = P5.filter(p => p > 0).length;
  const ch = clamp(Math.round(G.trust * .7 + good * 5 + (mod || 0)), 5, 95);
  if (rnd() * 100 < ch) { G.charters++; trustAdd(5, ['gos', 'board']); manorGrant('charter'); return `Привилегию продлили ещё на двадцать лет${ACCT() ? ` (шанс был ${ch}%)` : ''}. Правление на радостях верит в долг охотнее: теперь до ${-credit()} рублей.`; }
  addPath('K', 4, 'привилегия не продлена'); G.divCut = G.year + 5; addMod('divRate', -.15, 'привилегия не продлена'); G.flags.charterLost = G.year;
  schedEv('__restoreDiv', 5);
  return `Привилегию не продлили${ACCT() ? ` (шанс был ${ch}%)` : ''}. В колонию едет казённый чиновник с печатью и полномочиями: теперь она куда ближе к казённой губернии, а пайщикам на пять лет урезали дивиденд.`;
}
function auditResult(kind) {
  const lie = G.lie || 0; G.lie = 0;
  if (kind === 'truth') { if (G.order >= 50 && G.trust >= 45) { trustAdd(20); manorGrant('audit'); return 'Ревизоры облазили склады, перечли книги, поговорили с людьми и уехали довольными. В Петербурге о вас теперь говорят с уважением.'; } trustAdd(-10); return 'Ревизоры записали всё как есть, и дурное тоже. В Петербурге поморщатся, зато прятать вам больше нечего.'; }
  if (kind === 'show') { if (lie > 0 || rnd() < .4 || G.flags.extraMarks || G.flags.doubleGame) { trustAdd(-30); G.flags.auditBad = G.year; return 'Обман вскрылся: ревизоры нашли и приписки, и лишние марки. Теперь каждому вашему слову в Петербурге верят вполовину.'; } trustAdd(10); return 'Ревизоры увидели то, что им показали, и уехали довольными.'; }
  if (kind === 'complain') { G.saleW = (G.saleW || 0) + 2; return 'Ревизоры обещали помощь: пятьсот рублей и корабль с хлебом. Но в их отчёте теперь стоят слова «колония убыточна», и читать их будут не только друзья.'; }
  if (kind === 'toyons') { G.flags.auditToyons = G.year; return 'Ревизоры слушали тойонов. Злоупотребления приказчиков попали в отчёт, а права жителей — в проект устава.'; }
  return '';
}
/* шкала «Вопрос о продаже»: гири на двух чашах, видно с 1856 года */
function saleScale() {
  const F = [], A = [];
  F.push(['Доводы великого князя и посланника', 3]);
  if (G.flags.crimeaLoss) F.push(['Крымская война: колонию не защитить', 2]);
  if (G.gold < 0 || G.flags.subsidyY) F.push(['Долги компании и субсидии из казны', G.gold < credit() ? 3 : 2]);
  const ot = ['aleut', 'shum', 'kod', 'ken', 'yak', 'sit'].reduce((a, k) => a + G.gr[k].S, 0) / 6;
  if (ot < 25) F.push(['Калан выбит, угодья пусты', 2]); else if (ot < 40) F.push(['Калана мало', 1]);
  if (G.flags.auditBad || G.yr.scandal) F.push(['Скандалы и жалобы в ревизии', 2]);
  const inn = (G.pw.unangan.pop + G.pw.sugpiaq.pop) / (G.pw.unangan.pop0 + G.pw.sugpiaq.pop0);
  if (inn < .7) F.push(['Вымирание селений', 2]); if (G.stat.wars >= 3) F.push(['Войны с народами', 1]);
  if (G.saleW > 0) F.push(['Решения и события последних лет', Math.round(G.saleW)]);
  const P10 = G.profits.slice(-10).reduce((a, b) => a + b, 0);
  if (P10 > 5000) A.push(['Прибыль и дивиденды за десять лет', 3]); else if (P10 > 2000) A.push(['Прибыль за десять лет', 2]); else if (P10 > 0) A.push(['Колония себя окупает', 1]);
  const tp = tierPop(), pop = popTotal(); if (pop > 600) A.push(['Русское и креольское население', 2]); else if (pop > 300) A.push(['Русские и креолы в городах', 1]);
  const ind = ['ice', 'coal', 'goldEarly'].filter(f => G.flags[f]).length + (colonyHas('lednik') ? 1 : 0) + (colonyHas('ugol') ? 1 : 0); if (ind) A.push(['Новые промыслы: лёд, уголь, золото', Math.min(3, ind)]);
  const bat = colonyCount('batar'), ships = G.units.filter(u => u.o === 'P' && UT(u).ship).length; if (bat >= 2 || ships >= 3) A.push(['Батареи и флот', bat >= 2 && ships >= 3 ? 2 : 1]);
  let rs = 0, n = 0; for (const k in G.pw) if (G.pw[k].act) { rs += G.pw[k].rel; n++; } const ar = rs / Math.max(1, n); if (ar >= 60) A.push(['Мир и договоры с народами', 2]); else if (ar >= 45) A.push(['Мир с соседями', 1]);
  if (G.trust >= 60) A.push(['Доверие Петербурга', 2]); else if (G.trust >= 45) A.push(['Петербург колонии верит', 1]);
  if (G.flags.telegraphW || G.disc.telegraph) A.push(['Телеграф и связь с Амуром', 1]);
  if (G.saleW < 0) A.push(['Решения последних лет', Math.round(-G.saleW)]);
  const f = F.reduce((a, x) => a + x[1], 0), a = A.reduce((s, x) => s + x[1], 0);
  return { F, A, f, a };
}
function saleDecide(bonus, path) {
  const S0 = saleScale(); const sold = S0.f >= S0.a + bonus;
  G.saleRes = { f: S0.f, a: S0.a + bonus, sold, y: G.year };
  if (sold) { G.endReq = 'sold'; G.flags.sold = G.year; return `На особом совещании у государя перевесили доводы за продажу${ACCT() ? ` (${S0.f} против ${S0.a + bonus})` : ''}. Договор подпишут в марте.`; }
  if (path) for (const k in path) addPath(k, path[k], 'отказ от продажи');
  if (G.mode === 'short') { G.endReq = 'short'; return `Продажу отложили: доводы за колонию оказались тяжелее${ACCT() ? ` (${S0.a + bonus} против ${S0.f})` : ''}. Русская Америка остаётся русской.`; }
  G.alt = 1; G.flags.notSold = G.year;
  return `Продажу отменили: доводы за колонию оказались тяжелее${ACCT() ? ` (${S0.a + bonus} против ${S0.f})` : ''}. С этого дня начинается история, которой не было: Русская Аляска.`;
}
const SP = {
  govpool_navy: () => { G.govPool = 'navy'; }, govpool_merch: () => { G.govPool = 'merch'; }, govpool_council: () => { G.govPool = 'civil'; G.flags.council = 1; }, govpool_toyon: () => { G.govPool = 'civil'; G.flags.toyonCouncil = 1; },
  food_cal: () => { G.flags.cal = G.flags.cal || G.year; }, food_gardens: () => { G.flags.cheapFarm = 1; }, food_boston: () => { G.flags.bostonFood = 1; relAdd('tlingit', -2); for (const k of tlKeys()) G.pw[k].guns += 20; }, food_fish: () => { G.flags.fishFood = 1; },
  furs_kyakhta: () => { G.laws.furs = 'kyakhta'; }, furs_boston: () => { G.laws.furs = 'boston'; G.flags.doubleBoston = 1; }, furs_kanton: () => { G.flags.kanton = G.year; if (rnd() < .5) { G.mk.kanton.closed = G.year + 30; return 'Китайские власти запретили русским судам торговать в Кантоне: путь закрыт надолго.'; } return 'Кантон пока открыт для русских судов.'; },
  furs_hawaii: () => { if (rnd() < .6) { G.gold -= 400; trustAdd(-5); return 'Затея доктора Шеффера на Кауаи кончилась скверно: гавайцы выставили русских с острова, а компания недосчиталась четырёхсот рублей.'; } G.flags.hawaii = 1; return 'Фактория на Гавайях держится: соль, таро и сандал идут в колонию.'; },
  seal_all: () => { G.sealMode = 'all'; }, seal_stop: () => { G.sealMode = 'stop'; G.sealUntil = G.year + 5; }, seal_bach: () => { G.sealMode = 'bach'; }, seal_artel: () => { G.sealMode = 'bach'; addMod('seal', -.2, 'острова отданы артели'); },
  pox_vax: () => epidemic(.08, .02, 'Прививали всех, кто согласился'), pox_toyon: () => epidemic(.1, .02, 'Прививали через тойонов и старейшин'), pox_close: () => { G.flags.torgClosed = G.year + 2; return epidemic(.2, .005, 'Ворота заперты'); }, pox_god: () => { const t = epidemic(.3, .08, 'Никто не помог'); for (const u of G.units.filter(u => u.o === 'P' && u.t === 'baid')) if (rnd() < .33) killUnit(u); return t + ' Промысловые партии растаяли на треть.'; },
  ross_found: () => { makeRoss(); return 'Иван Кусков ставит крепость Росс на калифорнийском берегу.'; }, ross_no: () => { },
  ross_sell: () => { dropRoss(); G.rossPay = { left: 4, v: 150 }; return 'Росс продан Саттеру: 600 рублей в рассрочку на четыре года.'; }, ross_keep: () => { G.flags.rossKeep = 1; }, ross_mexico: () => { dropRoss(); G.flags.cal = 1; G.flags.rossPost = 1; }, ross_pomo: () => { dropRoss(); relAdd('pomo', 20); },
  interior_redoubts: () => { newPost('Михайловский редут (Нортон)', 16, 9, 'red'); newPost('Нулато', 23, 5, 'odn'); return 'На заливе Нортон ставят Михайловский редут, на Юконе — одиночку Нулато.'; },
  interior_zagoskin: () => { schedEv('zagoskin_back', 2); G.flags.zagoskin = G.year; return 'Лейтенант Загоскин ушёл вверх по Юкону. Ждите через два года.'; },
  interior_middle: () => { addMod('furTrade', .15, 'торг через посредников'); }, interior_coast: () => { },
  zagoskin_back: () => { for (let y = 0; y < 20; y++) for (let x = 10; x < 50; x++) if (MAP.ter[idx(x, y)]) G.seen[idx(x, y)] = 1; for (const k of ['koyukon', 'yupik', 'atna', 'inupiat']) G.pw[k].met = 1; G.legacy += 5; trustAdd(5, ['navy']); return 'Загоскин вернулся: Юкон и Кускоквим на карте, народы внутренних земель описаны.'; },
  charter_mono: () => charterVote(-15), charter_duty: () => charterVote(20), charter_open: () => charterVote(0), charter_rights: () => charterVote(5),
  new_ice: () => { G.flags.ice = G.year; (G.unl = G.unl || {}).lednik = 1; }, new_coal: () => { G.flags.coal = G.year; }, new_gold: () => { if (rnd() < .5) { G.flags.goldEarly = G.year; return 'Дорошин нашёл крупицы золота на Кенае. Немного — но слухи пойдут.'; } return 'Дорошин вернулся без золота: только песок и комары.'; }, new_focus: () => { },
  audit_truth: () => auditResult('truth'), audit_show: () => auditResult('show'), audit_complain: () => auditResult('complain'), audit_toyons: () => auditResult('toyons'),
  sale_submit: () => { G.endReq = 'sold'; G.flags.sold = G.year; G.saleRes = { sold: true, y: G.year }; return 'Решение принято: колонию продадут Соединённым Штатам.'; },
  sale_prove: () => { G.audit5 = G.year + 5; return saleDecide(3, { K: 1, D: 1 }); }, sale_sejm: () => saleDecide(4, { Z: 2 }), sale_treaty: () => saleDecide(4, { S: 2 }), sale_porto: () => saleDecide(4, { V: 2 }),
  gold_crown: () => { G.goldMode = 'crown'; }, gold_claims: () => { G.goldMode = 'claims'; G.flags.star = 1; }, gold_company: () => { G.goldMode = 'company'; }, gold_natives: () => { G.goldMode = 'natives'; },
  feb_provisional: () => { G.flags.febProv = 1; }, feb_committee: () => { G.flags.febComm = 1; }, feb_soviet: () => { G.flags.soviet = 1; }, feb_wait: () => { G.flags.febWait = 1; addMod('orderY', -3, 'ждём Учредительного собрания'); },
  oct_soviet: () => { G.endKey = 'soviet'; G.flags.soviet = 1; G.govTitleK = 'R'; addPath('R', 4, 'Октябрь'); }, oct_white: () => { G.endKey = 'white'; }, oct_auto: () => { G.endKey = 'dominion'; G.govTitleK = 'Z'; }, oct_free: () => { G.endKey = 'freecity'; G.govTitleK = 'V'; }, oct_natives: () => { G.endKey = 'autonomy'; G.govTitleK = 'S'; }, oct_us: () => { G.endKey = 'usterr'; },
  cap_sitka: () => { moveCapital('sitka'); return 'Столица переезжает на Ситху: Ново-Архангельск растёт на камне над гаванью.'; }, cap_kodiak: () => { newPost('Михайловский редут', 62, 29, 'red'); return 'Столица остаётся на Кадьяке; у Ситхи — только редут.'; }, cap_two: () => { moveCapital('two'); G.flags.twoCaps = 1; return 'Две столицы: военная на Ситхе и хозяйственная на Кадьяке.'; },
  fire_stone: () => { G.flags.stoneTown = 1; addMod('fire', -.8, 'строить из камня'); (G.unl = G.unl || {}).kirp = 1; G.manorStyles = (G.manorStyles || []).concat('empire'); }, fire_brigade: () => { addMod('fire', -.5, 'пожарная команда'); (G.unl = G.unl || {}).pozhar = 1; }, fire_same: () => { },
  ships_build: () => { G.flags.ownShips = 1; }, ships_buy: () => { }, ships_steam: () => { const s = capital(); const sp = shipSpot(s); mkUnit('steam', 'P', sp[0], sp[1], { nm: 'пароход «Николай I»' }); return 'Спущен на воду пароход «Николай I» — первый на тихоокеанском берегу Америки.'; },
  reserve_hunt: () => { }, reserve_rotate: () => { const k = ['aleut', 'shum', 'kod', 'ken', 'yak', 'sit'].sort((a, b) => G.gr[a].S - G.gr[b].S)[0]; G.gr[k].cl = G.year + 3; G.flags.rotate = G.year; return `Первым заповедано угодье «${DATA.GROUNDS[k].n}» — на три лета.`; }, reserve_ban: () => { G.gr.sit.cl = G.year + 5; }, reserve_toyons: () => { G.flags.ownGrounds = 1; },
  marks_markup: () => { G.flags.marks = 1; }, marks_spb: () => { G.flags.marks = 1; }, marks_silver: () => { }, marks_extra: () => { G.flags.extraMarks = G.year; G.yr.buildCut = 0; },
  // события
  redoubt_burn: () => { const s = G.setts.find(q => q.o === 'P' && q.n === 'Михайловский редут' && !q.dead); if (s) { s.k = 'ruin'; s.o = 'X'; delete G.C[s.id]; } deathNames(4, 'при штурме редута'); return 'Михайловский редут сгорел. На его месте пепелище.'; },
  sitka_battle: () => { }, battle_storm: () => { G.pw.tl_sitka.rel = 10; G.stat.wars++; deathNames(3, 'при штурме'); moveCapital('sitka'); return 'Крепость тлингитов взята штурмом. Кикс.ади ушли через горы — и не забудут этого полвека.'; },
  battle_siege: () => { relSet('tl_sitka', 25); moveCapital('sitka'); return 'Осада кончилась ночным уходом Кикс.ади. Ново-Архангельск закладывают на Кекуре.'; },
  battle_talk: () => { relSet('tl_sitka', 45); G.pw.tl_sitka.ag.amanat = G.year; moveCapital('sitka'); return 'Договорились: обмен аманатами, город — на камне, селение — у стен.'; },
  found_novoarch: () => { moveCapital('sitka'); }, famine_winter: () => { G.food = Math.max(0, G.food - 40); }, rezanov_juno: () => { G.flags.cal = G.flags.cal || G.year; G.food += 80; }, baranov_leaves: () => { }, baranov_dies: () => { G.flags.baranovDied = G.year; },
  napoleon: () => { G.yr.noShips = 1; G.noShipsTill = G.year + 2; }, shipwreck: () => { const sh = G.units.filter(u => u.o === 'P' && UT(u).ship && u.loc === 'map'); if (sh.length) { const u = pick(sh); killUnit(u); return `Погиб ${u.nm || UT(u).n.toLowerCase()}.`; } return ''; },
  city_fire: () => { const s = capital(), C = s && G.C[s.id]; if (C) { const f = cityFire(s, C); if (f) return `Сгорело: ${f.lost.join(', ')}.`; } return ''; },
  nulato_attack: () => { const s = G.setts.find(q => q.o === 'P' && q.n === 'Нулато' && !q.dead); if (s) { deathNames(3, 'Нулато'); G.st.goods = Math.max(0, G.st.goods - 20); } }, sitka1855: () => { deathNames(2, 'бой у стен'); G.order = clamp(G.order - 6, 0, 100); },
  bishop: () => { G.flags.bishop = G.year; facAdd('duh', 10); }, sale_letter: () => { }, flag_down: () => { }, red_flag: () => { G.flags.redFlag = G.year; G.brozh.L = clamp(G.brozh.L + 15, 0, 100); }, civil_war: () => { G.flags.civilWar = G.year; },
  serum_run: () => { G.legacy += 4; }, crash1929: () => { G.mkMod.otter = -.5; G.mkMod.coal = -.5; G.mkMod.cans = -.5; }, kiksadi_return: () => { relAdd('tl_sitka', 10); G.flags.kiksadiBack = G.year; }, amanat_flee: () => { }, debt_chain: () => { }, school_chain: () => { }, son_of_toyon: () => { }, boston_guns: () => { for (const k of tlKeys()) G.pw[k].guns += 30; },
  __restoreDiv: () => { addMod('divRate', .15, 'кончились пять лет урезанных дивидендов'); },
  // связки
  combo_debtloop_riot: () => { G.flags.debtLoop = G.year; }, combo_empty_villages: () => { G.flags.emptyVillages = G.year; (G.closedD = G.closedD || {}).S = 1; for (const k of ['unangan', 'sugpiaq']) G.pw[k].pop = Math.round(G.pw[k].pop * .7); },
  combo_own_grounds: () => { }, combo_wise_hunt: () => { }, combo_common_law: () => { G.flags.commonLaw = 1; }, combo_free_hire: () => { G.flags.freeHire = 1; }, combo_creole_fleet: () => { G.flags.creoleFleet = 1; },
  combo_south_bread: () => { G.flags.southBread = 1; }, combo_british_shield: () => { G.flags.shield = 1; }, combo_double_game: () => { G.flags.doubleGame = 1; }, combo_sejm_alaska: () => { G.flags.sejmCombo = 1; }, combo_red_mine: () => { G.flags.redMine = 1; G.brozh.L = clamp(G.brozh.L + 15, 0, 100); }, combo_own_river: () => { G.flags.ownRiver = 1; },
  // финальные указы
  final_K: () => { G.free.kazarma = 9999; trustAdd(20); G.order = clamp(G.order + 10, 0, 100); }, final_D: () => { G.flags.ownMarks = 1; }, final_V: () => { addMod('sales', .3, 'порто-франко'); G.flags.bostonLegal = 1; G.mk.boston.closed = 0; }, final_Z: () => { G.order = clamp(G.order + 15, 0, 100); }, final_S: () => { for (const k of tlKeys()) { G.pw[k].rel = Math.max(G.pw[k].rel, 60); } }
};
/* хук для __restoreDiv через расписание событий */
const EVX = { __restoreDiv: { id: '__restoreDiv', sp: '__restoreDiv', t: '', x: '', o: [] }, zagoskin_back: { id: 'zagoskin_back', sp: 'zagoskin_back', por: 'zagoskin', t: 'Загоскин вернулся', x: 'Лейтенант Загоскин вернулся с Юкона и Кускоквима с картами, дневниками и рассказами о народах внутренних земель.', o: [{ n: 'Прочесть дневник' }] } };

/* ---------- прошения: два в год, ответ со следующей почтой ---------- */
const petMax = () => 2 + (G.gov && G.gov.rank >= 2 ? 1 : 0);
function petChance(p) {
  const P = DATA.PETS.find(q => q.k === p); let c = P.base + ((G.dept[P.to] ?? 50) - 50) * .6 + (G.mods.petition || 0) * 100 + (G.report === 'plea' ? 15 : 0);
  if (p === 'bread' && G.petLast && G.petLast.bread >= G.year - 1) c -= 20;
  if (p === 'doctor' && G.stat.pox) c += 30;
  return clamp(Math.round(c), 3, 95);
}
const petWord = c => (c >= 75 ? 'верно удовлетворят' : c >= 50 ? 'вероятно' : c >= 25 ? 'сомнительно' : 'безнадёжно');
function petWhy(p) { const P = DATA.PETS.find(q => q.k === p); if ((G.pets || []).filter(q => q.y === G.year).length >= petMax()) return 'Почтовый мешок на этот год полон: больше прошений не возьмут'; if (G.pets.some(q => q.y === G.year && q.k === p)) return 'Уже отправлено'; if (P.min && G.trust < P.min) return `О таком просят те, кому в Петербурге доверяют больше${ACCT() ? ` (нужно ${P.min})` : ''}`; if (p === 'soldiers' && !Object.values(G.pw).some(q => q.act && q.rel < 30) && !G.flags.warThreat) return 'Нужна война или угроза'; if (p === 'priest' && !colonyHas('church')) return 'Нужна часовня'; if (p === 'div' && G.profits.slice(-3).filter(x => x > 0).length < 2) return 'Нужна прибыль в 2 из 3 прошлых лет'; if (p === 'disc' && !(G.discQ || []).length) return 'Новинок в мире пока нет'; if (p === 'term' && (!G.gov || G.gov.hist && G.gov.k === 'baranov')) return 'Срок правителя ещё не кончается'; return ''; }
function petSend(p) { const w = petWhy(p); if (w) return w; G.pets.push({ k: p, y: G.year, c: petChance(p) }); G.petLast = G.petLast || {}; G.petLast[p] = G.year; return ''; }
function petResolve() {
  const out = [];
  for (const q of G.pets.filter(q => q.y === G.year - 1 && !q.done)) {
    q.done = 1; const ok = rnd() * 100 < q.c; q.ok = ok; let r = '';
    if (ok) {
      if (q.k === 'bread') { G.food += Math.round(4 * Math.max(1, popTotal()) / 12); r = 'Правление шлёт хлеба на четыре месяца.'; }
      if (q.k === 'ship') { if (G.units.filter(u => u.o === 'P' && UT(u).ship).length >= 3) { G.yr.people = (G.yr.people || 0) + 30; r = 'Прибыли 30 промышленников по найму.'; } else { const s = capital(), sp = shipSpot(s); mkUnit('brig', 'P', sp[0], sp[1], { nm: 'бриг ' + nm('ship', G.year) }); r = 'Морское министерство прислало бриг.'; } }
      if (q.k === 'soldiers') { spawnNear('gar', 1); r = 'Прибыл гарнизон с пушками.'; }
      if (q.k === 'priest') { G.free.church = G.year + 5; G.free.shkola = G.year + 5; r = 'Синод прислал священника и учителя: пять лет церковь и школа без содержания.'; }
      if (q.k === 'doctor') { G.free.lazaret = G.year + 5; r = 'Прибыл лекарь: пять лет лазарет без содержания.'; }
      if (q.k === 'div') { G.divSkip = G.year; r = 'Правление согласилось: в этом году пайщикам не платим.'; }
      if (q.k === 'disc') { const d = (G.discQ || [])[0]; if (d) { gainDisc(d.id); r = `Из метрополии прислали: ${(discById(d.id) || { n: d.id }).n}.`; } }
      if (q.k === 'award') { const k = Object.keys(G.fac).filter(facActive).sort((a, b) => G.fac[a] - G.fac[b])[0]; facAdd(k, 20); r = `Государь пожаловал орден. Носить его будет ${G.fl[k] ? G.fl[k].name : 'вожак'} (${DATA.FACS[k].toLowerCase()}), и носить с гордостью.`; }
      if (q.k === 'protect') { trustAdd(3, ['mid']); G.us = clamp(G.us + 5, 0, 100); r = 'Министерство направило ноту протеста.'; }
      if (q.k === 'term') { G.gov.term += 5; r = 'Срок правителя продлён на пять лет.'; }
    } else r = 'В прошении отказано.';
    out.push([q, r]);
  }
  G.pets = G.pets.filter(q => q.y >= G.year - 1);
  return out;
}
/* годовой доклад на Высочайшее имя: правдивый, победный, жалобный */
function reportTone(t) {
  G.report = t; const L = G.last;
  if (t === 'truth') { trustAdd(L && L.profit > 0 ? 2 : -1); }
  if (t === 'victory') { trustAdd(5); G.lie = (G.lie || 0) + 5; }
  if (t === 'plea') { trustAdd(-3); if (G.year >= 1856) G.saleW = (G.saleW || 0) + 1; }
}

/* ---------- главные правители: смена раз в 5–10 лет, выбор из трёх ---------- */
function genGov(kind, seed) {
  const traits = [pick(DATA.GTRAITS.filter(t => kind !== 'navy' || !['Торговец', 'Старожил'].includes(t)))];
  if (rnd() < .55) traits.push(pick(DATA.BTRAITS)); else { let t2 = pick(DATA.GTRAITS); if (t2 !== traits[0]) traits.push(t2); }
  const name = kind === 'navy' ? nm('flot', seed) : kind === 'merch' ? nm('kup', seed) : kind === 'sov' ? nm('worker', seed) : nm(rnd() < .4 ? 'kre' : 'kup', seed);
  const rank = kind === 'navy' ? Math.floor(rnd() * 2) : 0;
  const fac = kind === 'navy' ? ['flot'] : kind === 'merch' ? ['kup', 'prom'] : ['kre', 'graj'];
  return { k: null, name, kind, traits, hist: 0, rank, orders: 0, age: Math.floor(rnd() * 3), seed, term: 5, fac, origin: kind === 'navy' ? 'флотский офицер' : kind === 'merch' ? 'купец, служил в компании' : 'штатский, из креолов или чиновников' };
}
function govCandidates() {
  const out = [], y = G.year;
  const h = !G.alt && DATA.GOVS.find(g => !g.short && Math.abs(g.y[0] - y) <= 1 && !G.govs.some(o => o.k === g.k) && (!G.gov || G.gov.k !== g.k));
  if (h) out.push(govFromHist(h));
  const pool = G.govPool || 'navy', kinds = G.alt ? [pathLead() === 'R' || G.flags.soviet ? 'sov' : 'civil', pool, 'merch'] : [pool, pool === 'navy' ? 'merch' : 'navy', 'civil'];
  for (let i = 0; out.length < 3; i++) out.push(genGov(kinds[i % kinds.length], y * 13 + i * 7 + G.nid));
  return out;
}
function govTermEnds() { const g = G.gov; if (!g) return true; if (g.k === 'baranov') return G.year >= 1818; return G.year >= g.from + (g.term || 5); }
function govRecall() { const g = genGov('navy', G.year * 5); setGov(g); news(`Петербург отозвал правителя и прислал нового: ${g.name}. Вашего мнения не спрашивали.`); G.log.push(`${G.year}: правитель отозван Петербургом`); }
function govGoodYear(profit) {
  const g = G.gov; if (!g) return;
  if (profit > 0 && G.order >= 55) g.good = (g.good || 0) + 1;
  if (g.good >= 3 && (g.rank || 0) < 3) { g.good = 0; g.rank = (g.rank || 0) + 1; news(`${g.name} произведён в следующий чин. В кают-компании по этому случаю открыли последний ящик мадеры.`); }
  if (G.trust >= 70) g.tr = (g.tr || 0) + 1; else g.tr = 0;
  if (g.tr >= 3 && (g.orders || 0) < 3) { g.tr = 0; g.orders = (g.orders || 0) + 1; trustAdd(2); news(`${g.name} награждён орденом ${['Святой Анны', 'Святого Владимира', 'Святого Станислава'][g.orders - 1]}.`); }
}

/* ---------- требования фракций и лестница гнева ---------- */
function factionDemands() {
  const F = (typeof TX !== 'undefined' && TX.FAC) || {}, out = [];
  for (const k in G.dem) { const d = G.dem[k]; if (!d) continue; if (chkOK(d.chk)) { facAdd(k, 10); out.push([k, d, 1]); delete G.dem[k]; } else if (G.year > d.by) { facAdd(k, -5); out.push([k, d, 0]); delete G.dem[k]; } }
  const act = Object.keys(G.fac).filter(k => facActive(k) && !G.dem[k] && F[k] && F[k].demands && F[k].demands.length);
  const n = Object.keys(G.dem).length;
  for (const k of act.sort(() => rnd() - .5).slice(0, Math.max(0, 3 - n))) {
    if (rnd() > .5) continue;
    const ds = F[k].demands.filter(d => !chkOK(d.chk)); if (!ds.length) continue;
    const d = ds[(G.year + k.length) % ds.length]; G.dem[k] = { t: d.t, chk: d.chk, by: G.year + (d.y || 3), from: G.year };
  }
  return out;
}
function angerLadder() {
  const out = [];
  for (const k of Object.keys(G.fac).filter(facActive)) {
    const v = G.fac[k];
    if (v < 10 && rnd() < .5) { if (['flot', 'kup', 'duh'].includes(k)) { trustAdd(-8); out.push([k, 'denounce']); } else { G.order = clamp(G.order - 10, 0, 100); out.push([k, 'riot']); } }
    else if (v < 15) { const T0 = { prom: ['lesop', 'ryb'], kre: ['kontora', 'shkola'], duh: ['church'], flot: ['batar', 'verf'], kup: ['lavka'], graj: ['ogorod'], rab: ['konserv', 'ugol'], star: [], toy: [], per: [] }[k] || []; let hit = null; for (const s of playerSetts()) { const C = G.C[s.id]; if (!C) continue; const b = C.bl.find(b => T0.includes(b.t) && !b.mot); if (b) { b.sab = G.year + 1; hit = bName(b); break; } } if (k === 'toy') { G.yr.toySab = 1; addMod('hunt', 0, ''); } out.push([k, 'sabotage', hit]); }
    else if (v < 30) out.push([k, 'complain']);
  }
  return out;
}

/* ---------- брожение 1905–1930 ---------- */
function brozhYear() {
  if (G.year < 1905 || !G.alt) return;
  const B = G.brozh, tp = tierPop();
  B.L += (tp[5] > 0 ? 2 : 0) + (G.flags.exiles ? 2 : 0) + (G.fac.rab < 35 ? 3 : 0) + (G.st.goods <= 0 ? 2 : 0) + (G.year >= 1914 ? 2 : 0);
  B.R += (G.gold < 0 ? 2 : 0) + (G.fac.kup < 35 ? 2 : 0) + (G.fac.flot < 35 ? 2 : 0) + (G.flags.soviet ? 3 : 0);
  const calm = (colonyHas('nardom') ? 3 : 0) + (colonyHas('lazaret') ? 1 : 0) + ((G.lastMonths ?? 8) >= 6 ? 2 : 0) + (G.paths.Z >= 6 ? 2 : 0);
  B.L = clamp(B.L - calm, 0, 100); B.R = clamp(B.R - calm, 0, 100);
}

/* ---------- дом правителя растёт за хорошие годы ---------- */
function manorGrant(k) { const M = G.manor; if (!M) return; if (k !== 'year' && M.got[k]) return; if (k !== 'year') M.got[k] = G.year; M.pending++; M.why.push([G.year, k]); }

/* ---------- прочие итоги года ---------- */
function yearExtras(profit) {
  govGoodYear(profit);
  if (profit > 0 && G.order > 60) manorGrant('year');
  if (G.rossPay && G.rossPay.left > 0) { earn(G.rossPay.v, 'Рассрочка Саттера', true); G.rossPay.left--; }
  if (G.sealUntil && G.year >= G.sealUntil) { G.sealMode = 'bach'; G.sealUntil = 0; G.gr.pri.S = Math.min(100, G.gr.pri.S * 1.3); }
  if (G.flags.rotate && G.year - G.flags.rotate >= 3) { const k = ['aleut', 'shum', 'kod', 'ken', 'yak', 'sit'].filter(q => !(G.gr[q].cl > G.year)).sort((a, b) => G.gr[a].S - G.gr[b].S)[0]; if (k) G.gr[k].cl = G.year + 3; G.flags.rotate = G.year; }
  if (G.flags.ownGrounds) { for (const k of ['aleut', 'kod', 'shum']) G.gr[k].S = Math.min(100, G.gr[k].S + 1.5); }
  // золото Русской Аляски
  if (G.alt && G.goldMode) { const m = G.goldMode, v = m === 'crown' ? 900 : m === 'claims' ? 450 : m === 'company' ? 700 : 150; earn(Math.round(v * (1 + (G.mods.mine || 0))), 'Золото', true); if (m === 'crown') G.order = clamp(G.order - 2, 0, 100); }
  // пароходы едят уголь
  G.steamCoal = G.units.filter(u => u.o === 'P' && u.t === 'steam').length * (G.st.coal >= 20 ? 0 : 40);
  if (G.st.coal >= 20) G.st.coal -= 20 * G.units.filter(u => u.o === 'P' && u.t === 'steam').length;
  brozhYear();
}
function liquidWarn() { return G.debtY === 2 && G.trust < 25; }
/* ---------- концовки ---------- */
function checkOver() {
  if (G.debtY >= 3 && G.trust < 20) return { k: 'liquid' };
  if (G.endReq === 'sold') return { k: 'sold' };
  if (G.endReq === 'short') return { k: 'short' };
  if (G.mode === 'short' && G.year > 1867 && !G.alt) return { k: G.saleRes && G.saleRes.sold ? 'sold' : 'short' };
  if (G.year > 1930) {
    let k = G.endKey || 'usterr';
    if (G.order <= 30 || G.gold < credit()) k = G.endKey === 'soviet' || G.endKey === 'white' ? 'usterr' : 'liquid';
    if (G.finalSigned === 'D' && (k === 'white' || k === 'freecity')) k = 'corp';
    return { k };
  }
  return null;
}
const ENDN = { sold: 'Продана', liquid: 'Ликвидация компании', soviet: 'Аляскинская советская республика', autonomy: 'Автономия народов Аляски', white: 'Русская республика Аляска', dominion: 'Аляскинский доминион', freecity: 'Вольный город Ново-Архангельск', usterr: 'Американская территория', corp: 'Компанейская держава', short: 'Русская Америка остаётся русской', gubernia: 'Американская губерния' };
function legacyScore() {
  const P = [['События и решения', G.legacy]];
  const inn = (G.pw.unangan.pop + G.pw.sugpiaq.pop) / (G.pw.unangan.pop0 + G.pw.sugpiaq.pop0);
  P.push(['Люди в селениях к 1799 году', Math.round((inn - .75) * 80)]);
  const ot = ['aleut', 'shum', 'kod', 'ken', 'yak', 'sit'].reduce((a, k) => a + G.gr[k].S, 0) / 6; P.push(['Каланы в море', Math.round((ot - 35) / 2)]);
  const tp = tierPop(); P.push(['Грамотные креолы', Math.min(30, Math.round(tp[3] / 8))]);
  if (colonyHas('shkola')) P.push(['Школы', 8]);
  let rs = 0, n = 0; for (const k in G.pw) if (G.pw[k].act) { rs += G.pw[k].rel; n++; } P.push(['Отношения с народами', Math.round((rs / Math.max(1, n) - 50) / 2)]);
  if (G.stat.razed) P.push(['Сожжённые селения', -G.stat.razed * 10]);
  if (G.stat.famine) P.push(['Голодные зимы', -G.stat.famine * 3]);
  return { t: P.reduce((a, p) => a + p[1], 0), parts: P, inn, ot, creoles: tp[3] };
}
