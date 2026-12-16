'use strict';
/* Подключение текстов (texts.js) к данным и подстановки fmt(). Без texts.js игра работает на запасных строках. */
const TX = typeof TXT !== 'undefined' ? TXT : {};
(function mergeTexts() {
  const D = DATA;
  if (TX.TRAITS) for (const k in TX.TRAITS) { const t = TX.TRAITS[k]; if (D.TRAITS[k]) { if (t.d) D.TRAITS[k].d = t.d; } else if (t && t.e && t.e.mod) D.TRAITS[k] = { d: t.d || '', mod: t.e.mod }; }
  if (Array.isArray(TX.GOVS)) for (const g of TX.GOVS) { const h = D.GOVS.find(q => q.k === g.k); if (h) Object.assign(h, { quote: g.quote, bio: g.bio, origin: g.origin, fac: g.fac, rank: g.rank || h.rank }); }
  if (TX.PEOPLES) for (const k in D.PEOPLES) { const t = TX.PEOPLES[k]; if (t) Object.assign(D.PEOPLES[k], { self: t.self, where: t.where, hist: t.hist, game: t.game, ped: t.ped, greet: t.greet }); }
  if (TX.BLD) for (const k in D.BLD) { const t = TX.BLD[k]; if (t) { D.BLD[k].d = t.d; D.BLD[k].f = t.f; } }
  if (TX.UNITS) for (const k in D.UNITS) { const t = TX.UNITS[k]; if (t) { if (t.d) D.UNITS[k].d2 = t.d; D.UNITS[k].f = t.f; } }
  if (TX.MARKETS) for (const k in D.MARKETS) { const t = TX.MARKETS[k]; if (t && t.d) D.MARKETS[k].d = t.d; }
  if (TX.GROUNDS) for (const k in D.GROUNDS) { const t = TX.GROUNDS[k]; if (t && t.d) D.GROUNDS[k].d = t.d; }
  if (TX.AGREE) for (const a of D.AGREE) { const t = TX.AGREE[a.k]; if (t) Object.assign(a, { d: t.d, give: t.gives || a.give, pay: t.pays || a.pay }); }
  if (TX.PATHS) for (const k in D.PATHS) { const t = TX.PATHS[k]; if (t) Object.assign(D.PATHS[k], { d: t.d, ped: t.ped }); }
  if (TX.DEPTS) for (const k in D.DEPTS) { const t = TX.DEPTS[k]; if (t) Object.assign(D.DEPTS[k], t, { n: D.DEPTS[k].n, from: D.DEPTS[k].from, to: D.DEPTS[k].to, por: D.DEPTS[k].por }); }
  if (Array.isArray(TX.PETITIONS)) for (const p of TX.PETITIONS) { const q = D.PETS.find(x => x.k === p.k); if (q) Object.assign(q, { yes: p.yes, no: p.no, cond: p.cond, givesW: p.gives }); }
})();

/* ---------- подробные статьи Колониопедии (lore_*.js): кладём рядом с данными под ключом lore ---------- */
const LC = typeof LORE_CITY !== 'undefined' ? LORE_CITY : {}, LW = typeof LORE_WORLD !== 'undefined' ? LORE_WORLD : {}, LP = typeof LORE_PEOPLE !== 'undefined' ? LORE_PEOPLE : {};
(function mergeLore() {
  const D = DATA, put = (src, tgt) => { if (src) for (const k in src) if (tgt[k]) tgt[k].lore = src[k]; };
  put(LC.BLD, D.BLD); put(LC.UNITS, D.UNITS); put(LC.GOODS, D.GOODS); put(LW.MARKETS, D.MARKETS); put(LW.GROUNDS, D.GROUNDS); put(LP.DEPTS, D.DEPTS); put(LP.PATHS, D.PATHS);
  if (LC.TIERS) for (const k in LC.TIERS) if (D.TIERS[k]) D.TIERS[k].lore = LC.TIERS[k];
  if (TX.GOODS) for (const k in D.GOODS) if (TX.GOODS[k] && TX.GOODS[k].d) D.GOODS[k].d = TX.GOODS[k].d;
  if (LP.GOVS) for (const g of D.GOVS) if (LP.GOVS[g.k]) g.lore = LP.GOVS[g.k];
  if (LP.AGREE) for (const a of D.AGREE) if (LP.AGREE[a.k]) a.lore = LP.AGREE[a.k];
  if (LP.PEOPLES) for (const k in D.PEOPLES) if (LP.PEOPLES[k]) D.PEOPLES[k].life = LP.PEOPLES[k].life;
})();

/* ---------- подстановки ---------- */
function fmt(s, extra) {
  if (typeof s !== 'string' || !s.includes('{')) return s || '';
  const map = {
    'столица': typeof capName === 'function' && G ? capName() : 'Павловская гавань',
    'правитель': G && G.gov ? G.gov.name : 'Александр Баранов',
    'год': G ? String(G.year) : '1799', 'деньги': 'рублей',
    'клерк': G ? nm('prom', 11 + (G.year >> 3)) : 'конторщик', 'капитан': G ? nm('flot', 23 + (G.year >> 2)) : 'капитан',
    'место': typeof capName === 'function' && G ? capName() : '', 'народ': 'соседи', 'тойон': 'тойон'
  };
  if (extra) for (const k in extra) if (extra[k] !== undefined && extra[k] !== null) map[k] = extra[k];
  if (typeof declSubst === 'function') { s = declSubst(s, 'столица', map['столица']); s = declSubst(s, 'место', map['место']); }
  return s.replace(/\{([^{}]+)\}/g, (m, k) => (map[k] !== undefined ? map[k] : ''));
}
const pickT = (a, seed) => (Array.isArray(a) && a.length ? a[Math.abs(seed | 0) % a.length] : '');
