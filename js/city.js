'use strict';
/* ================= ГОРОД НА СЕТКЕ =================
   Столица растёт ступенями (лагерь 16×12 → крепостца 24×16 → город 32×20 → порт 40×24), контора 12×10, редут 8×8, Росс 16×12.
   Рельеф: берег, склон, скала Кекур, лес, ручей, луг, болото. Дома растут по ярусам, когда нужды закрыты (как в Anno). */
const STAGES = [{ n: 'Лагерь', w: 16, h: 12 }, { n: 'Крепостца', w: 24, h: 16 }, { n: 'Город', w: 32, h: 20 }, { n: 'Портовый город', w: 40, h: 24 }];
const CELLN = { W: 'море', B: 'берег', L: 'луг', F: 'лес', R: 'скала Кекур', K: 'ручей', S: 'склон', M: 'болото', T: 'колошенское селение', X: 'участок не открыт', C: 'вырубка' };
const STONE = { batar: 1, liteyn: 1, kirp: 1, observ: 1, klub: 1, sud: 1, elektro: 1, nardom: 1, ugol: 1, konserv: 1, radio: 1, telegraf: 1 };

/* ---------- генерация сетки ---------- */
function genGrid(W, H, o) {
  const c = new Array(W * H).fill('L'), n1 = vnoise(o.seed), n2 = vnoise(o.seed + 7), n3 = vnoise(o.seed + 13);
  const set = (x, y, v) => { if (x >= 0 && y >= 0 && x < W && y < H) c[y * W + x] = v; }, get = (x, y) => (x >= 0 && y >= 0 && x < W && y < H ? c[y * W + x] : null);
  const side = o.side;
  // море с одной стороны, с бухтой посередине
  if (side) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const along = side === 'S' || side === 'N' ? x / W : y / H, dep = (o.depth || 3) + Math.round(Math.sin(along * Math.PI) * (o.bay || 2) + (n1(along * 6, 1) - .5) * 2);
    const dd = side === 'S' ? H - 1 - y : side === 'N' ? y : side === 'W' ? x : W - 1 - x;
    if (dd < dep) set(x, y, 'W');
  }
  // лес, склоны, болота
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (get(x, y) !== 'L') continue;
    const far = side === 'S' ? 1 - y / H : side === 'N' ? y / H : side === 'W' ? x / W : side === 'E' ? 1 - x / W : .6;
    const f = n2(x / 3.2, y / 3.2), s = n3(x / 4, y / 4);
    if (f + far * .35 > 1 - (o.forest || .35) + .2) set(x, y, 'F');
    else if (s > .74) set(x, y, 'S');
    else if (s < (o.marsh || .07) + .05 && far > .4) set(x, y, 'M');
  }
  // ручей от дальнего края к морю
  if (o.creek !== false) {
    let x = side === 'W' ? W - 1 : side === 'E' ? 0 : Math.round(W * (.55 + (n1(3, 3) - .5) * .4)), y = side === 'S' ? 0 : side === 'N' ? H - 1 : Math.round(H * (.35 + (n1(5, 5) - .5) * .3));
    const dx = side === 'W' ? -1 : side === 'E' ? 1 : 0, dy = side === 'S' ? 1 : side === 'N' ? -1 : 0;
    for (let k = 0; k < W + H; k++) {
      if (get(x, y) === null || get(x, y) === 'W') break;
      set(x, y, 'K');
      const r = ART.hash(x, y, o.seed);
      if (r < .2 && dy) x += r < .1 ? -1 : 1; else if (r < .2 && dx) y += r < .1 ? -1 : 1; else { x += dx; y += dy; }
      if (!side) { x += 1; if (x >= W) break; }
    }
  }
  // берег
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (get(x, y) !== 'W' && get(x, y) !== 'K' && D4.some(([a, b]) => get(x + a, y + b) === 'W')) set(x, y, 'B');
  if (o.rock) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) set(o.rock[0] + a, o.rock[1] + b, 'R');
  if (o.tl) for (let y = o.tl[1]; y <= o.tl[3]; y++) for (let x = o.tl[0]; x <= o.tl[2]; x++) if (get(x, y) && get(x, y) !== 'W' && get(x, y) !== 'K') set(x, y, 'T');
  return c;
}
function seaSide(x, y) { for (let r = 1; r <= 2; r++) for (const [d, [dx, dy]] of [['S', [0, 1]], ['W', [-1, 0]], ['E', [1, 0]], ['N', [0, -1]]]) if (isW(x + dx * r, y + dy * r)) return d; return null; }
function stageArea(C, st) {
  const S0 = STAGES[st], W = C.W, H = C.H, sd = C.side;
  const w = Math.min(W, S0.w), h = Math.min(H, S0.h);
  let x0 = Math.round((W - w) / 2), y0 = Math.round((H - h) / 2);
  if (sd === 'S') y0 = H - h; if (sd === 'N') y0 = 0; if (sd === 'W') x0 = 0; if (sd === 'E') x0 = W - w;
  return [x0, y0, x0 + w - 1, y0 + h - 1];
}
/* kind: start (Павловская гавань 1799), cap (новая столица), kon, red, ross */
function cityInit(s, kind) {
  const isCap = kind === 'start' || kind === 'cap', W = isCap ? 40 : kind === 'kon' ? 12 : kind === 'ross' ? 16 : 8, H = isCap ? 24 : kind === 'kon' ? 10 : kind === 'ross' ? 12 : 8;
  const side = kind === 'ross' ? 'W' : s.off ? 'S' : seaSide(s.x, s.y);
  const sitka = s.n === 'Ново-Архангельск';
  const o = { seed: 17 + s.id * 31, side, depth: isCap ? 4 : 2, bay: isCap ? 2 : 1, forest: s.kodiak ? .22 : kind === 'ross' ? .15 : .38, creek: true };
  const C = { W, H, side, stage: 0, kind: isCap ? 'cap' : kind, bl: [], kodiak: !!s.kodiak, kenai: !!s.kenai, ross: kind === 'ross', born: G.year };
  C.area = isCap ? stageArea(C, 0) : [0, 0, W - 1, H - 1];
  if (isCap) {
    const a = C.area, sd = side || 'S';
    const rx = sd === 'W' ? a[0] + 5 : sd === 'E' ? a[2] - 6 : Math.round((a[0] + a[2]) / 2) - 4, ry = sd === 'S' ? a[3] - 6 : sd === 'N' ? a[1] + 5 : Math.round((a[1] + a[3]) / 2) - 1;
    o.rock = [rx, ry];
    if (sitka) { const tx = sd === 'W' ? a[2] + 2 : a[0] + 1; o.tl = [tx, Math.max(0, a[1] - 3), tx + 5, a[1] + 3]; }
  }
  C.cells = genGrid(W, H, o);
  if (isCap) { // скала должна стоять у воды
    const [rx, ry] = o.rock; for (let y = ry - 1; y <= ry + 2; y++) for (let x = rx - 1; x <= rx + 2; x++) if (x >= 0 && y >= 0 && x < W && y < H && C.cells[y * W + x] === 'K') C.cells[y * W + x] = 'L';
    C.bl.push({ t: 'dom', x: rx, y: ry, lvl: 1, y0: G.year });
  }
  G.C[s.id] = C;
  if (kind === 'start') {
    for (let i = 0; i < 10; i++) autoPlace(s, C, 'izba', { lvl: 1, pop: 16 });
    for (const t of ['banya', 'church', 'sklad', 'pristan', 'ryb', 'lavka', 'lesop', 'blok', 'ogorod']) autoPlace(s, C, t, { lvl: 1 });
  } else if (kind === 'kon') { for (let i = 0; i < 2; i++) autoPlace(s, C, 'izba', { lvl: 1, pop: 16 }); for (const t of ['sklad', 'pristan', 'ryb']) autoPlace(s, C, t, { lvl: 1 }); }
  else if (kind === 'red') { autoPlace(s, C, 'izba', { lvl: 1, pop: 12 }); autoPlace(s, C, 'blok', { lvl: 1 }); }
  else if (kind === 'ross') { for (let i = 0; i < 3; i++) autoPlace(s, C, 'izba', { lvl: 1, pop: 16 }); for (const t of ['pashnya', 'pashnya', 'skot', 'church', 'blok', 'pristan']) autoPlace(s, C, t, { lvl: 1 }); }
  else if (kind === 'cap') { for (let i = 0; i < 4; i++) autoPlace(s, C, 'izba', { lvl: 1, pop: 16 }); for (const t of ['blok', 'sklad', 'pristan', 'banya']) autoPlace(s, C, t, { lvl: 1 }); }
  return C;
}
const cellAt = (C, x, y) => (x >= 0 && y >= 0 && x < C.W && y < C.H ? C.cells[y * C.W + x] : null);
const inArea = (C, x, y) => x >= C.area[0] && y >= C.area[1] && x <= C.area[2] && y <= C.area[3];
function occ(C) { const o = new Array(C.W * C.H).fill(null); for (const b of C.bl) { const d = BL[b.t]; for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) o[(b.y + j) * C.W + b.x + i] = b; } return o; }
function adjCells(C, x, y, w, h) { const L = []; for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) { if (j >= 0 && j < h && i >= 0 && i < w) continue; if ((j === -1 || j === h) && (i === -1 || i === w)) continue; L.push([x + i, y + j]); } return L; }
function bNear(C, b, test) { const d = BL[b.t], O = occ(C), out = new Set(); for (const [a, c] of adjCells(C, b.x, b.y, d.w, d.h)) { const q = O[c * C.W + a]; if (q && q !== b && test(q)) out.add(q); } return [...out]; }
/* можно ли поставить здание: '' - можно, иначе причина словами */
function canPlace(s, C, t, x, y, O) {
  const d = BL[t]; O = O || occ(C);
  if (d.fixed) return 'Это здание не строят';
  if (d.only === 'kodiak' && !(C.kodiak || C.ross)) return 'Скотный двор - только на Кадьяке и в Россе';
  if (d.only === 'kenai' && !C.kenai) return 'Угольная копь - только на Кенае';
  if (d.only === 'ross' && !C.ross) return 'Пашня - только в Россе';
  if (C.ross && !['izba', 'pashnya', 'skot', 'church', 'blok', 'pristan', 'verf', 'banya', 'sklad', 'ogorod', 'lesop'].includes(t)) return 'В Россе этого не построить';
  for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) {
    const a = x + i, b = y + j, k = cellAt(C, a, b);
    if (k === null) return 'За краем участка';
    if (!inArea(C, a, b)) return 'Участок ещё не открыт: город вырастет';
    if (O[b * C.W + a]) return 'Клетка занята';
    if (k === 'W' || k === 'K') return 'Здесь вода';
    if (k === 'T') return 'Это земля колошенского селения';
    if (k === 'M' && !G.flags.drain) return 'Болото: строить нельзя, пока не осушено';
    if (k === 'R' && !(t === 'batar' || t === 'dom')) return 'На скале Кекур - только дом правителя и батарея';
    if (d.land === 'L' && !['L', 'C', 'B', 'S'].includes(k)) return 'Нужен луг';
    if (d.land === 'RB' && !['R', 'B'].includes(k)) return 'Батарея - на скале или на берегу';
  }
  if (d.water) {
    const adj = adjCells(C, x, y, d.w, d.h).map(([a, b]) => cellAt(C, a, b));
    const ok = d.water === 1 ? adj.includes('W') : d.water === 2 ? adj.includes('W') || adj.includes('K') : adj.includes('K') || adj.includes('W');
    if (!ok) return d.water === 3 ? 'Нужно озеро или ручей рядом' : d.water === 2 ? 'Нужен берег или ручей рядом' : 'Только у воды';
  }
  return '';
}
function autoPlace(s, C, t, ex) {
  const O = occ(C), a = C.area, cx = (a[0] + a[2]) / 2, cy = (a[1] + a[3]) / 2, cand = [];
  for (let y = a[1]; y <= a[3]; y++) for (let x = a[0]; x <= a[2]; x++) if (!canPlace(s, C, t, x, y, O)) cand.push([Math.hypot(x - cx, y - cy) + (C.cells[y * C.W + x] === 'F' ? 3 : 0) + ART.hash(x, y, t.length) * 1.5, x, y]);
  if (!cand.length) return null;
  cand.sort((p, q) => p[0] - q[0]);
  const [, x, y] = cand[0], d = BL[t];
  for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) if (C.cells[(y + j) * C.W + x + i] === 'F') C.cells[(y + j) * C.W + x + i] = 'C';
  const b = Object.assign({ t, x, y, lvl: 1, y0: G.year - (G.year === 1799 ? 4 : 0) }, ex || {}); C.bl.push(b);
  return b;
}

/* ---------- характеристики здания ---------- */
const bLv = b => (BL[b.t].lv ? BL[b.t].lv[b.lvl || 1] : null);
const bName = b => (b.t === 'izba' ? DATA.TIERS[b.lvl || 1].house : bLv(b) ? bLv(b).n : BL[b.t].n);
const bUpk = b => (bLv(b) ? bLv(b).upk : b.t === 'izba' ? [0, 2, 3, 4, 5, 6][b.lvl || 1] : BL[b.t].upk || 0);
const bRad = b => (bLv(b) ? bLv(b).rad : BL[b.t].rad || 0);
const isStone = b => STONE[b.t] || (b.t === 'izba' && b.lvl === 4) || (b.t === 'church' && b.lvl === 3) || (b.t === 'lazaret' && b.lvl >= 2) || b.stone;
const bOk = (C, b) => !b.mot && (b.eff === undefined || b.eff > 0);
/* состояние спрайта: 0 работает, 1 стоит без работников, 2 гниёт */
const bState = b => (b.rot ? 2 : b.mot || (BL[b.t].jobs && b.eff !== undefined && b.eff <= 0) ? 1 : 0);
function bCost(t, lvl, C) {
  const d = BL[t], L = d.lv ? d.lv[lvl || 1] : null;
  let r = (L ? L.cost : d.cost) * Math.max(.4, 1 + (G.mods.build || 0) + (G.yr.buildCut || 0));
  const mat = L ? L.mat : d.mat;
  if (G.flags.stoneTown && !STONE[t] && t !== 'izba' && t !== 'ogorod') r *= 1.3;
  return { r: Math.round(r), mat: mat ? [mat[0], mat[1]] : null };
}
const MATW = { log: ['бревно', 'бревна', 'брёвен'], board: ['доска', 'доски', 'досок'], brick: ['тысяча кирпича', 'тысячи кирпича', 'тысяч кирпича'], iron: ['пуд железа', 'пуда железа', 'пудов железа'] };
const matTxt = m => `${m[1]} ${MATW[m[0]] ? plural(m[1], ...MATW[m[0]]) : GD[m[0]].n.toLowerCase()}`;
const costTxt = c => `${c.r} руб.${c.mat ? ` и ${matTxt(c.mat)}` : ''}`;
function canPay(c) { if (!canSpend(c.r)) return poorTxt(c.r); if (c.mat && G.st[c.mat[0]] < c.mat[1]) return `На складе не хватает: нужно ${matTxt(c.mat)}, а есть ${Math.floor(G.st[c.mat[0]])}.`; return ''; }
function payCost(c, label) { spend(c.r, label); if (c.mat) G.st[c.mat[0]] -= c.mat[1]; }

/* покрытие услугами: здание с радиусом закрывает дома, до которых не дальше радиуса */
function covers(sv, hb, need2) {
  const r = bRad(sv), d = BL[sv.t];
  if (r >= 99) return true;
  const dx = Math.max(0, sv.x - hb.x, hb.x - (sv.x + d.w - 1)), dy = Math.max(0, sv.y - hb.y, hb.y - (sv.y + d.h - 1));
  return Math.max(dx, dy) <= r;
}
function svcCover(C, hb, svc, minLvl) { return C.bl.some(b => BL[b.t].svc === svc && (b.lvl || 1) >= (minLvl || 1) && bOk(C, b) && !b.rot && covers(b, hb)); }
function needOK(C, b, n) {
  switch (n) {
    case 'food': return (G.lastMonths ?? 8) >= 3;
    case 'wood': return G.st.log > 0;
    case 'banya': return svcCover(C, b, 'banya');
    case 'church': return svcCover(C, b, 'church');
    case 'church2': return svcCover(C, b, 'church', 2);
    case 'bread': return G.st.bread > 0;
    case 'goods': return G.st.goods > 0 && svcCover(C, b, 'lavka');
    case 'school': return svcCover(C, b, 'school');
    case 'tea': return G.st.tea > 0 && svcCover(C, b, 'lavka');
    case 'lazaret': return svcCover(C, b, 'lazaret');
    case 'klub': return svcCover(C, b, 'klub');
    case 'bibl': return svcCover(C, b, 'bibl');
    case 'chainaya': return svcCover(C, b, 'chainaya') || svcCover(C, b, 'nardom');
  }
  return true;
}
const unmet = (C, b, lvl) => DATA.TIERS[lvl].needs.filter(n => !needOK(C, b, n));
function tierAllowed(lvl) {
  const T0 = DATA.TIERS[lvl]; if (!T0) return false;
  if (T0.from && G.year < T0.from) return false;
  if (T0.alt && !G.alt) return false;
  if (lvl === 3) { if (G.year < 1821) return false; if (G.laws.creole === 'simple' && G.year < 1844) return false; if (!colonyHas('kontora')) return false; }
  return true;
}
const tierWhy = lvl => { const T0 = DATA.TIERS[lvl]; if (T0.from && G.year < T0.from) return `с ${T0.from} года`; if (lvl === 3) { if (G.year < 1821) return 'креолы-служащие - после устава 1821 года'; if (G.laws.creole === 'simple' && G.year < 1844) return 'указ: креолы - простые работники (до 1844)'; if (!colonyHas('kontora')) return 'нужна контора'; } return ''; };
function colonyHas(t) { for (const s of playerSetts()) { const C = G.C[s.id]; if (C && C.bl.some(b => b.t === t && bOk(C, b))) return true; } return false; }
function colonyCount(t) { let n = 0; for (const s of playerSetts()) { const C = G.C[s.id]; if (C) n += C.bl.filter(b => b.t === t).length; } return n; }

/* ---------- работники: пул по ярусам на всю колонию ---------- */
const JOBORD = ['ryb', 'pashnya', 'ogorod', 'skot', 'lesop', 'banya', 'church', 'lavka', 'pristan', 'sklad', 'lazaret', 'shkola', 'kontora'];
function staff() {
  const pool = [0, 0, 0, 0, 0, 0], all = [];
  for (const s of playerSetts()) { const C = G.C[s.id]; if (!C) continue; for (const b of C.bl) { if (b.t === 'izba') pool[b.lvl || 1] += b.pop || 0; else all.push(b); } }
  const tot = pool.slice();
  all.sort((a, b) => { const ia = JOBORD.indexOf(a.t), ib = JOBORD.indexOf(b.t); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); });
  for (const b of all) {
    const j = BL[b.t].jobs; if (!j || b.mot) { b.eff = b.mot ? 0 : 1; continue; }
    const g = Math.min(j.n, pool[j.t]); pool[j.t] -= g; b.eff = g / j.n;
  }
  return { tot, free: pool };
}

/* ---------- выработка года ---------- */
function cityFood(s, C) {
  let food = 0, fresh = 0, bread = 0;
  for (const b of C.bl) {
    if (b.mot) continue; const e = (b.eff ?? 1) * (b.rot ? .5 : 1), d = BL[b.t];
    if (d.food) food += d.food * e;
    if (d.fresh) fresh += d.fresh * e * (b.t === 'ogorod' ? (C.kodiak ? 1.5 : C.ross ? 1.4 : 1) : 1);
    if (b.t === 'pashnya') bread += 30 * e * (G.yr.rossBad ? .4 : 1);
  }
  return { food, fresh, bread };
}
function cityProd(s, C, rep) {
  const L = [], pm = 1 + (G.mods.prod || 0) + (colonyHas('elektro') ? .2 : 0);
  for (const b of C.bl) {
    if (b.mot) continue; const d = BL[b.t], e = (b.eff ?? 1) * (b.rot ? .5 : 1); if (e <= 0) continue;
    if (d.prod) for (const g in d.prod) {
      if (g === 'bread') continue;
      let v = d.prod[g] * e * (['ice', 'coal'].includes(g) ? 1 + (G.mods.mine || 0) : pm);
      if (b.t === 'lesop') { if (adjCells(C, b.x, b.y, 1, 1).some(([a, c]) => cellAt(C, a, c) === 'K')) v *= 1 + d.creek; if (!forestNear(C, b, 4)) v *= .5; }
      if (b.t === 'konserv' && G.flags.emptyRiver) v *= .4;
      v = Math.round(v); G.st[g] = (G.st[g] || 0) + v; if (v) L.push(`${GD[g].n.toLowerCase()} +${v}`);
    }
    if (d.conv) { const [[a, na], [bb, nb]] = d.conv, k = Math.min(1, (G.st[a] || 0) / na) * e; if (k > 0) { G.st[a] -= Math.round(na * k); const v = Math.round(nb * k * pm); G.st[bb] = (G.st[bb] || 0) + v; L.push(`${GD[bb].n.toLowerCase()} +${v}`); } }
    if (b.t === 'solovar') { const v = Math.round(20 * e); G.st.saltfish += v; L.push(`засолено бочек рыбы: ${v}`); }
  }
  if (L.length) rep.push({ n: s.n, L });
}
function forestNear(C, b, r) { for (let y = b.y - r; y <= b.y + r; y++) for (let x = b.x - r; x <= b.x + r; x++) if (cellAt(C, x, y) === 'F') return true; return false; }
/* лавка: доход по ярусам × наценка; без товара - пустая полка, платят как промышленники */
function cityShop(s, C) {
  const shops = C.bl.filter(b => b.t === 'lavka' && bOk(C, b)); if (!shops.length) return 0;
  const mk = 1 + (G.mods.shop || 0);
  let v = 0;
  for (const h of C.bl) {
    if (h.t !== 'izba' || !h.pop) continue;
    if (!shops.some(l => covers(l, h))) continue;
    const lv = h.lvl || 1; let rate = DATA.TIERS[lv].shop;
    if (lv >= 2 && lv <= 4 && G.st.goods <= 0) rate = 1;
    if (lv === 3 || lv === 4) { if (G.st.tea <= 0) rate = Math.min(rate, 2); }
    v += h.pop * rate;
  }
  return v * mk;
}

/* ---------- зима: потребление, рост и падение домов, жители ---------- */
function cityWinter(rep) {
  const houses = [];
  for (const s of playerSetts()) { const C = G.C[s.id]; if (C) for (const b of C.bl) if (b.t === 'izba') houses.push([s, C, b]); }
  // потребление: дрова, хлеб, ткани и табак, чай
  let p2 = 0, p3 = 0; for (const [, , b] of houses) { if ((b.lvl || 1) >= 2 && b.lvl !== 5) p2 += b.pop || 0; if (b.lvl === 3 || b.lvl === 4) p3 += b.pop || 0; }
  G.st.log = Math.max(0, G.st.log - houses.length);
  G.st.bread = Math.max(0, G.st.bread - Math.ceil(p2 / 8));
  G.st.goods = Math.max(0, G.st.goods - Math.ceil(p2 / 8));
  G.st.tea = Math.max(0, G.st.tea - Math.ceil(p3 / 8));
  // ярусы домов
  let ups = 0, downs = 0; const per = {};
  for (const [s, C, b] of houses) {
    const lv = b.lvl || 1, bad = unmet(C, b, lv);
    if (bad.length && lv > 1 && lv !== 5) { b.bad = (b.bad || 0) + 1; b.why = bad; if (b.bad >= 2) { b.lvl = lv - 1; b.bad = 0; downs++; b.down = G.year; } continue; }
    b.bad = 0; b.why = bad;
    if (b.pin || lv >= 4 || lv === 5 || (G.lastMonths ?? 8) < 6) continue;
    const nx = lv + 1; if (!tierAllowed(nx)) continue;
    if ((per[s.id] || 0) >= 3) continue;
    if (unmet(C, b, nx).length) continue;
    const m = DATA.TIERS[nx].mat; if (m && G.st[m[0]] < m[1]) continue;
    if (m) G.st[m[0]] -= m[1];
    b.lvl = nx; b.up = G.year; per[s.id] = (per[s.id] || 0) + 1; ups++;
  }
  // жители: семьи прибывают в свободные избы, верхние ярусы растут своими семьями
  const mo = G.lastMonths ?? 8, f = mo >= 6 ? 1 : mo >= 3 ? .5 : 0;
  let arr = Math.round((5 + G.order / 12) * (1 + (G.mods.growth || 0)) * f) + (G.yr.people || 0);
  let born = 0;
  for (const [, , b] of houses) {
    const cap = DATA.TIERS[b.lvl || 1].cap;
    if ((b.pop || 0) > cap) b.pop = cap;
    if ((b.lvl || 1) >= 2 && b.pop < cap && f > 0) { const g = Math.min(cap - b.pop, 3); b.pop += g; born += g; }
  }
  for (const [, , b] of houses.filter(h => (h[2].lvl || 1) === 1 || h[2].lvl === 5).sort(() => rnd() - .5)) { if (arr <= 0) break; const cap = DATA.TIERS[b.lvl || 1].cap, g = Math.min(cap - (b.pop || 0), arr); if (g > 0) { b.pop = (b.pop || 0) + g; arr -= g; } }
  G.stat.born += born;
  if (ups) rep.push({ n: 'Город', L: [`жильцы обжились и перестроили ${cnt(ups, 'дом', 'дома', 'домов')} получше`] });
  if (downs) rep.push({ n: 'Город', L: [`${cnt(downs, 'дом обеднел', 'дома обеднели', 'домов обеднели')}: жильцам чего-то не хватило второй год подряд`] });
  // сырость: деревянные здания гниют каждые 15 лет без починки
  for (const s of playerSetts()) { const C = G.C[s.id]; if (!C) continue; for (const b of C.bl) if (!isStone(b) && b.t !== 'dom' && !b.rot && G.year - (b.rep || b.y0 || G.year) >= 15 && rnd() < .5) b.rot = 1; }
  return { ups, downs };
}
/* убрать жителей (смерть, побег, голод): сначала из изб нижнего яруса */
function removePop(n) {
  const hs = []; for (const s of playerSetts()) { const C = G.C[s.id]; if (C) for (const b of C.bl) if (b.t === 'izba' && b.pop > 0) hs.push(b); }
  hs.sort((a, b) => (a.lvl || 1) - (b.lvl || 1) || b.pop - a.pop);
  let left = n; for (const b of hs) { if (left <= 0) break; const k = Math.min(b.pop, Math.ceil(left / 2), left); b.pop -= k; left -= k; }
  for (const b of hs) { if (left <= 0) break; const k = Math.min(b.pop, left); b.pop -= k; left -= k; }
  return n - left;
}
function addPop(n) { const hs = []; for (const s of playerSetts()) { const C = G.C[s.id]; if (C) for (const b of C.bl) if (b.t === 'izba') hs.push(b); } let left = n; for (const b of hs) { const cap = DATA.TIERS[b.lvl || 1].cap, g = Math.min(cap - (b.pop || 0), left); if (g > 0) { b.pop = (b.pop || 0) + g; left -= g; } if (left <= 0) break; } return n - left; }
function tierPop() { const P = [0, 0, 0, 0, 0, 0]; for (const s of playerSetts()) { const C = G.C[s.id]; if (C) for (const b of C.bl) if (b.t === 'izba') P[b.lvl || 1] += b.pop || 0; } return P; }

/* ---------- пожар: дерево к дереву горит цепочкой, кирпич и пожарный сарай останавливают ---------- */
function fireRisk(C) { let n = 0; for (const b of C.bl) if (!isStone(b) && b.t !== 'dom') n += bNear(C, b, q => !isStone(q) && q.t !== 'dom').length; return n; }
function cityFire(s, C) {
  const wood = C.bl.filter(b => !isStone(b) && b.t !== 'dom' && b.t !== 'ogorod' && b.t !== 'pashnya'); if (!wood.length) return null;
  const first = pick(wood), burn = new Set([first]), q = [first];
  while (q.length) {
    const b = q.shift();
    for (const o of bNear(C, b, x => !isStone(x) && x.t !== 'dom' && !burn.has(x))) {
      if (C.bl.some(p => p.t === 'pozhar' && bOk(C, p) && covers(p, o)) && burn.size >= 2) continue;
      if (rnd() < .55) { burn.add(o); q.push(o); }
      if (burn.size >= 6) break;
    }
  }
  const lost = [...burn];
  C.bl = C.bl.filter(b => !burn.has(b));
  let dead = 0, homeless = 0; for (const b of lost) if (b.t === 'izba') { dead += Math.round((b.pop || 0) * .1); homeless += (b.pop || 0) - Math.round((b.pop || 0) * .1); }
  const placed = addPop(homeless); if (homeless - placed > 0) G.stat.fled += homeless - placed;
  const goods = lost.some(b => b.t === 'sklad') ? Math.round(G.st.tea * .5) : 0; G.st.tea -= goods;
  return { s, lost: lost.map(bName), n: lost.length, dead, tea: goods };
}

/* ---------- ступени роста столицы ---------- */
function stageCheck(s, C) {
  if (C.kind !== 'cap' || C.stage >= 3) return null;
  const pop = C.bl.reduce((a, b) => a + (b.t === 'izba' ? b.pop || 0 : 0), 0), st = C.stage;
  const t2 = C.bl.some(b => b.t === 'izba' && b.lvl >= 2), ch2 = C.bl.some(b => b.t === 'church' && b.lvl >= 2), wall = C.bl.some(b => b.t === 'blok' || b.t === 'batar');
  const ok = st === 0 ? pop >= 200 && wall : st === 1 ? pop >= 400 && t2 && ch2 : (G.alt && G.year >= 1868) || pop >= 900;
  if (!ok) return null;
  C.stage++; C.area = stageArea(C, C.stage);
  return STAGES[C.stage].n;
}
function stageNeed(C) { const st = C.stage; return st === 0 ? 'двести жителей и блокгауз или батарея' : st === 1 ? 'четыреста жителей, хоть один дом мастеровых и церковь' : st === 2 ? 'девятьсот жителей' : ''; }

/* ---------- действия игрока ---------- */
function build(s, C, t, x, y) {
  const e = canPlace(s, C, t, x, y); if (e) return e;
  const d = BL[t]; if (d.from && G.year < d.from) return `${d.n}: с ${d.from} года`;
  if (d.alt && !G.alt) return 'Только в Русской Аляске после 1867';
  if (d.flag && !G.flags[d.flag]) return 'Нужен указ';
  const c = bCost(t, 1, C), why = canPay(c); if (why) return why;
  payCost(c, 'Стройка');
  for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) { const k = (y + j) * C.W + x + i; if (C.cells[k] === 'F') { C.cells[k] = 'C'; G.st.log += 5; } }
  const b = { t, x, y, lvl: 1, y0: G.year, fresh: 1 }; if (t === 'izba') b.pop = 0;
  C.bl.push(b);
  if (!G.firstB) G.firstB = {};
  if (!G.firstB[t]) { G.firstB[t] = G.year; firstScene(s, t); }
  if (ONBUILD[t]) ONBUILD[t](s, C, b);
  return b;
}
const ONBUILD = {
  shkola: () => { addPath('Z', 1, 'школа в колонии'); G.legacy += 3; facAdd('duh', 5); facAdd('kre', 5); },
  church: () => { facAdd('duh', 5); },
  observ: () => { G.legacy += 4; trustAdd(3, ['navy']); },
  kontora: () => { facAdd('kre', 5); },
  sud: () => { addPath('K', 1, 'суд в колонии'); },
  kazarma: () => { facAdd('flot', 3); }
};
function firstScene(s, t) {
  const F = (typeof TX !== 'undefined' && TX.FIRST) || {};
  const tx = F[t] ? fmt(F[t], { 'место': s.n }) : null;
  if (tx) { G.yr.first = (G.yr.first || []).concat(tx); if (typeof toast === 'function') toast(tx, 70); }
}
function upgradeB(s, C, b) {
  const d = BL[b.t], nx = (b.lvl || 1) + 1, L = d.lv && d.lv[nx]; if (!L) return 'Выше некуда';
  if (L.from && G.year < L.from) return `${L.n}: с ${L.from} года`;
  const c = bCost(b.t, nx, C), why = canPay(c); if (why) return why;
  payCost(c, 'Стройка'); b.lvl = nx; b.rep = G.year; b.rot = 0;
  if (b.t === 'church' && nx === 3) { G.legacy += 5; facAdd('duh', 10); }
  return '';
}
function demolish(s, C, b) { const c = bCost(b.t, b.lvl, C); if (c.mat) G.st[c.mat[0]] += Math.round(c.mat[1] / 2); if (b.t === 'izba' && b.pop) { const p = b.pop; b.pop = 0; C.bl.splice(C.bl.indexOf(b), 1); addPop(p); } else C.bl.splice(C.bl.indexOf(b), 1); }
function repair(s, C, b) { const c = bCost(b.t, b.lvl, C), h = { r: Math.round(c.r / 2), mat: c.mat ? [c.mat[0], Math.ceil(c.mat[1] / 2)] : null }, why = canPay(h); if (why) return why; payCost(h, 'Починка'); b.rot = 0; b.rep = G.year; return ''; }
function cutForest(C, x, y) { const k = y * C.W + x; if (C.cells[k] !== 'F') return 'Здесь нет леса'; if (!inArea(C, x, y)) return 'Участок ещё не открыт'; if (!spend(5, 'Рубка леса')) return poorTxt(5); C.cells[k] = 'C'; C.cut = C.cut || {}; C.cut[k] = G.year; G.st.log += 10; return ''; }
/* лес восстанавливается за 20 лет, если не трогать */
function forestRegrow(C) { if (!C.cut) return; const O = occ(C); for (const k in C.cut) if (G.year - C.cut[k] >= 20 && !O[k] && C.cells[k] === 'C') { C.cells[k] = 'F'; delete C.cut[k]; } }
/* сдвиг прогноза от постройки: "Баня: −3 в год, нужды 8 домов закрыты" */
function buildDelta(s, C, t, x, y) {
  const d = BL[t], b = { t, x, y, lvl: 1 }, L = [];
  const good = tx => L.push({ t: tx }), bad = tx => L.push({ t: tx, bad: 1 });
  if (d.svc) { const svc = d.svc; let n = 0; for (const h of C.bl) if (h.t === 'izba' && covers(b, h) && !svcCover(C, h, svc)) n++; if (n) good(`${cnt(n, 'дом получит', 'дома получат', 'домов получат')} то, чего им недоставало.`.replace(/^./, c => c.toUpperCase())); else if (t !== 'lavka') L.push({ t: 'Отсюда не достать ни до одного дома, которому это нужно.', dim: 1 }); }
  if (t === 'lavka') { let v = 0; for (const h of C.bl) if (h.t === 'izba' && covers(b, h) && !svcCover(C, h, 'lavka')) v += (h.pop || 0) * DATA.TIERS[h.lvl || 1].shop; if (v) good(`В лавку понесут рублей ${Math.round(v * (1 + (G.mods.shop || 0)))} в год.`); }
  if (d.food) good(`Рыбы на ${d.food} едоков.`); if (d.fresh) good(`Свежей еды на ${Math.round(d.fresh * (C.kodiak && t === 'ogorod' ? 1.5 : 1))} едоков${C.kodiak && t === 'ogorod' ? ': на Кадьяке земля родит щедрее' : ''}.`);
  if (t === 'izba') good(`Крыша для ${DATA.TIERS[1].cap} человек.`);
  const near = []; const O = occ(C);
  for (const [a, c] of adjCells(C, x, y, d.w, d.h)) { const q = O[c * C.W + a]; if (q && !near.includes(q)) near.push(q); }
  if (d.dirty && near.some(q => q.t === 'izba')) bad('Рядом жильё: от дыма и вони люди начнут хворать.');
  if (t === 'izba' && near.some(q => BL[q.t].dirty)) bad('Рядом коптильня: жильцы будут хворать.');
  if (t === 'lesop' && adjCells(C, x, y, 1, 1).some(([a, c]) => cellAt(C, a, c) === 'K')) good('У ручья: колесо крутится бойчее.');
  if (!STONE[t] && near.some(q => !isStone(q) && q.t !== 'dom')) bad('Дерево вплотную к дереву: загорится одно - займётся и соседнее.');
  return L;
}
