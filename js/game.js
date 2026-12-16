'use strict';
/* Карта Русской Америки, отряды, бой, народы и годовой цикл. Экономика - одна формула документа 2:
   Прибыль = Продажи + Лавка − Содержание; пайщикам 30% положительной прибыли. Ничего не покупается само. */
const T = DATA.TER, U = DATA.UNITS, GD = DATA.GOODS, PW = DATA.PEOPLES, BL = DATA.BLD;
const MW = 72, MH = 44;
const MAP = { ter: null, riv: null, rmask: null, dist: null, own: null, gr: null, base: null, high: null };
const idx = (x, y) => y * MW + x;
const inb = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH;
const isW = (x, y) => inb(x, y) && MAP.ter[idx(x, y)] === 0;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const cheb = (a, b, c, d) => Math.max(Math.abs(a - c), Math.abs(b - d));
const D8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const D4 = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const rnd = () => Math.random();
const pick = a => a[Math.floor(Math.random() * a.length)];
const sgn = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(Math.round(v));
const fmtN = v => { const s = String(Math.abs(Math.round(v))); return (v < 0 ? '−' : '') + (s.length > 4 ? s.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : s); };
let G = null;

/* ================= КАРТА ================= */
/* береговая линия в клетках: x - с запада на восток (Уналашка … пролив Диксон), y - с севера на юг */
const LANDP = [
  [[5, 0], [3.5, 2.5], [3.8, 4], [5.5, 5.3], [8.5, 6.2], [11, 6], [13.5, 5.6], [15.5, 4.6], [16.6, 5.4], [17.2, 7], [16.8, 8.6], [15.6, 9.4], [14.2, 10.2], [13, 11], [11.6, 12.6], [10.2, 13.8], [9.3, 15.4], [9.6, 16.8], [10.8, 17.8], [12.6, 18.4], [14.4, 19], [15.6, 19.4], [16.6, 19.6], [16.4, 21], [15.2, 22.4], [14.2, 23.4], [16, 23.2], [18.4, 22.6], [20.6, 22.6], [22.4, 22.8], [23.4, 23.6], [24.4, 23.4], [25.8, 23.8], [26.2, 24.8], [25.2, 26.2], [23.8, 27.6], [22.2, 29.2], [20.6, 30.8], [19, 32.2], [17.4, 33.6], [15.8, 35], [14.4, 36.2], [13.6, 36.9], [14.6, 37.3], [16.4, 37.2], [18.2, 36.4], [20.2, 35.6], [22.2, 34.8], [24, 33.4], [25.6, 32], [27, 30.6], [28.4, 29], [29.4, 27.6], [29.8, 26.2], [30.4, 24.8], [30.8, 23.2], [31.6, 21.6], [32.6, 19.8], [34, 18.6], [35.4, 17.2], [36.6, 15.8], [37.6, 15.2], [38.4, 15.8], [37.6, 16.6], [36.6, 17.4], [36, 18.2], [35.4, 19.4], [34.6, 20.6], [34.2, 22], [34.6, 23], [35.8, 23.4], [37.4, 23.4], [38.8, 22.8], [40, 22], [40.6, 21.2], [40.8, 19.8], [40.4, 18.6], [41.4, 18], [42.6, 17.6], [44.2, 17.2], [45, 18], [45.4, 19.2], [46.4, 19.6], [47.6, 20.4], [49.6, 20.8], [51.8, 21.2], [53.6, 21.6], [55, 22], [55.8, 22.8], [57, 23.4], [58.4, 24.2], [59.6, 25.2], [60.6, 26], [61.4, 25.4], [62, 24], [62.2, 22.6], [62.8, 21.6], [63.4, 22.4], [63.6, 23.8], [64.2, 25], [64.8, 26.2], [65.6, 27.4], [66.4, 28.8], [67, 30.2], [67.8, 31.6], [68.6, 33], [69.4, 34.6], [70.2, 36], [71, 37.4], [72, 38.4], [72, 0]],
  [[30, 27.6], [31.4, 26.6], [32.6, 25.8], [33.8, 25.6], [34.8, 26.4], [35.2, 27.8], [34.8, 29.4], [34, 30.8], [32.8, 31.8], [31.4, 32], [30.2, 31], [29.6, 29.6]],
  [[59.8, 26.6], [61, 26.1], [62.4, 26.6], [63.2, 27.6], [62.8, 28.6], [61.6, 28.9], [60.4, 28.2]],
  [[61.4, 29.3], [62.8, 28.9], [63.9, 29.8], [64.2, 31.4], [64, 33.2], [63.2, 33.8], [62.4, 33], [61.8, 31.6]],
  [[63.6, 26.2], [64.8, 26.6], [65.2, 27.8], [65, 29.2], [64.2, 29.4], [63.6, 28.2]],
  [[64.6, 30.2], [65.8, 30], [66.6, 31], [66.4, 32.4], [65.4, 33], [64.7, 32]],
  [[65.6, 33.2], [66.8, 32.8], [67.8, 33.6], [68, 35.4], [67.6, 37.2], [67, 38.4], [66, 38], [65.6, 36.4], [65.4, 34.6]],
  [[68.6, 34.4], [69.6, 34.6], [70.2, 35.6], [69.8, 36.6], [68.8, 36.6], [68.4, 35.6]],
  [[41.6, 20.2], [42.6, 19.6], [43.4, 20], [42.8, 21], [41.8, 21]],
  [[8.2, 19.8], [9.6, 19.4], [10.6, 20], [10.2, 21], [8.8, 21.2]],
  [[1.2, 8.2], [3.2, 7.8], [5, 8.2], [4.6, 9.2], [2.2, 9.4]],
  [[12.2, 37.4], [13.8, 37.6], [14.4, 38.4], [13.4, 39], [12, 38.6]],
  [[7.2, 40.2], [8.8, 39.6], [10.2, 40.2], [10, 41.4], [8.6, 42], [7.4, 41.4]],
  [[4.4, 42], [6, 41.6], [6.8, 42.2], [6, 42.9], [4.6, 42.9]],
  [[20.4, 36.6], [21.6, 36.4], [22, 37.2], [21, 37.6]],
  [[16.4, 38.6], [17.4, 38.5], [17.2, 39.2]]
];
const LANDDOT = [[12, 39], [11, 39], [2, 30], [4, 32], [2, 43], [1, 43], [33, 30]];
const LAKES = [[28, 21], [29, 21], [27, 22]];
const RIVERS = [
  { n: 'Юкон', p: [[13, 11], [16, 11], [19, 10], [21, 8], [23, 6], [25, 4], [29, 3], [33, 3], [38, 2], [43, 1], [46, 0]] },
  { n: 'Танана', p: [[38, 2], [41, 4], [45, 6], [49, 8], [53, 10], [57, 12]] },
  { n: 'Кускоквим', p: [[16, 19], [17, 18], [19, 17], [22, 16], [24, 15], [26, 14], [29, 12], [32, 10]] },
  { n: 'Нушагак', p: [[22, 22], [23, 21], [24, 19], [24, 17]] },
  { n: 'Сушитна', p: [[37, 15], [37, 13], [38, 10], [39, 8]] },
  { n: 'Медная', p: [[47, 20], [46, 18], [46, 15], [46, 12], [47, 9]] },
  { n: 'Стикин', p: [[67, 31], [69, 30], [70, 29], [71, 28]] },
  { n: 'Чилкат', p: [[62, 21], [62, 19], [61, 17]] }
];
const VOLC = [[13, 38], [18, 35], [8, 40], [22, 31], [28, 27], [31, 21], [32, 19], [60, 27]];
function polyIn(p, x, y) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, yi] = p[i], [xj, yj] = p[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
function vnoise(seed) { return (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), h = ART.hash; const a = h(i, j, seed), b = h(i + 1, j, seed), c = h(i, j + 1, seed), d = h(i + 1, j + 1, seed); return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy; }; }
const inR = (x, y, r) => x >= r[0] && y >= r[1] && x <= r[2] && y <= r[3];
function terAt(x, y, n, m) {
  const ex = ([a, b], rx, ry) => ((x - a) / rx) ** 2 + ((y - b) / ry) ** 2 < 1;
  // ледники и горы
  if (ex([53, 19], 4.5, 2) || ex([65, 23.5], 1.6, 1.6) || ex([37.5, 21.5], 1.4, 1)) return m < .7 ? 8 : 7;
  if (ex([49, 17.5], 7, 2.6) || ex([57, 20], 3, 2.4) || ex([43, 15.5], 3, 1.6)) return m < .35 ? 8 : 7;
  if (x >= 64 && y >= 20 && y <= 38 && x - (y - 20) * .38 >= 65.5) return n < .5 ? 7 : m < .3 ? 8 : 6;
  const arc = Math.abs(Math.hypot(x - 40, y - 30) - 17.5); if (y < 26 && x > 24 && x < 50 && arc < 1.6) return m < .25 ? 8 : 7;
  if (y >= 24 && y <= 37 && x < 30 && Math.abs((x - 14) * .82 - (37 - y)) < 1.1 && x > 13) return n < .45 ? 7 : 6;
  // острова
  if (y >= 26 && y <= 33 && x >= 29 && x <= 36) return y < 27.5 && x > 31 ? 3 : n < .3 ? 6 : 2;
  if (y > 34 && x < 23) return n < .25 ? 6 : 2;
  if (x < 6 && y > 6) return 1;
  // юго-восток: дождевой лес
  if (x >= 59 && y >= 24) return n < .2 ? 6 : 3;
  if (x >= 46 && y >= 18 && y <= 26) return n < .25 ? 5 : 3;
  if (x >= 33 && x <= 41 && y >= 14 && y <= 24) return n < .2 ? 6 : 3;
  // внутренние земли
  if (x <= 18 && y >= 9 && y <= 21) return n < .55 ? 5 : 1;
  if (x <= 27 && y >= 18 && y <= 30) return n < .3 ? 5 : n < .8 ? 1 : 6;
  if (y < 9 && x < 20) return n < .25 ? 6 : 1;
  if (y < 18) return n < .62 ? 4 : n < .82 ? 1 : 6;
  return n < .55 ? 4 : 6;
}
function genMap() {
  const N = MW * MH, ter = new Uint8Array(N), riv = new Uint8Array(N);
  const n1 = vnoise(11), n2 = vnoise(23), n3 = vnoise(37);
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    let l = LANDP.some(p => polyIn(p, x + .5, y + .5)) || LANDDOT.some(([a, b]) => a === x && b === y);
    if (!l) continue;
    ter[idx(x, y)] = terAt(x + .5, y + .5, n2(x / 3, y / 3), n3(x / 2.2, y / 2.2));
  }
  for (const [x, y] of LAKES) ter[idx(x, y)] = 0;
  for (const [x, y] of VOLC) if (ter[idx(x, y)]) ter[idx(x, y)] = 9;
  // места поселений - всегда суша
  const force = [];
  for (const k in PW) for (const v of PW[k].v) force.push([v[1], v[2]]);
  for (const s of SITES0) force.push([s[1], s[2]]);
  for (const [x, y] of force) { const i = idx(x, y); if (!ter[i] || ter[i] >= 7) ter[i] = y > 23 && x > 45 ? 3 : 2; }
  // реки
  MAP.ter = ter; MAP.riv = riv;
  const rmask = new Uint8Array(N), seg = (a, b) => { const st = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])), out = []; for (let k = 0; k <= st; k++) out.push([Math.round(a[0] + (b[0] - a[0]) * k / st), Math.round(a[1] + (b[1] - a[1]) * k / st)]); return out; };
  for (const r of RIVERS) {
    let pts = [];
    for (let s = 1; s < r.p.length; s++) { const sg = seg(r.p[s - 1], r.p[s]); pts = pts.concat(s > 1 ? sg.slice(1) : sg); }
    // только 4-связный путь, чтобы русло шло по сторонам клеток
    const path = [];
    for (const p of pts) { const q = path[path.length - 1]; if (q && q[0] !== p[0] && q[1] !== p[1]) path.push([p[0], q[1]]); path.push(p); }
    let prev = null;
    for (const [x, y] of path) {
      if (!inb(x, y)) { prev = null; continue; }
      const i = idx(x, y);
      if (!ter[i]) { if (prev) { const d = D4.findIndex(([dx, dy]) => prev[0] + dx === x && prev[1] + dy === y); if (d >= 0) rmask[idx(prev[0], prev[1])] |= (1 << d) | 16; } prev = null; continue; }
      if (ter[i] === 8 || ter[i] === 7) ter[i] = 4;
      riv[i] = 1;
      if (prev) { const d = D4.findIndex(([dx, dy]) => prev[0] + dx === x && prev[1] + dy === y); if (d >= 0) { rmask[idx(prev[0], prev[1])] |= 1 << d; rmask[i] |= 1 << ((d + 2) & 3); } }
      else { const d = D4.findIndex(([dx, dy]) => isW(x + dx, y + dy)); if (d >= 0) rmask[i] |= (1 << d) | 16; }
      prev = [x, y];
    }
  }
  MAP.rmask = rmask;
  const dist = new Uint8Array(N).fill(255), q = [];
  for (let i = 0; i < N; i++) if (ter[i]) { dist[i] = 0; q.push(i); }
  for (let h = 0; h < q.length; h++) { const i = q[h], x = i % MW, y = (i / MW) | 0; for (const [dx, dy] of D8) { const a = x + dx, b = y + dy; if (inb(a, b) && dist[idx(a, b)] > dist[i] + 1) { dist[idx(a, b)] = dist[i] + 1; q.push(idx(a, b)); } } }
  MAP.dist = dist;
  MAP.high = new Uint8Array(N); for (let i = 0; i < N; i++) MAP.high[i] = !ter[i] && dist[i] >= 3 ? 1 : 0;
  // угодья: прибрежная вода в своих прямоугольниках
  const gr = new Array(N).fill(null), GR = DATA.GROUNDS, order = ['pri', 'kod', 'aleut', 'shum', 'ken', 'yak', 'sit'];
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const i = idx(x, y); if (ter[i] || dist[i] > 2) continue; for (const k of order) if (GR[k].r && GR[k].r.some(r => inR(x, y, r))) { gr[i] = k; break; } }
  MAP.gr = gr;
  renderBase();
}
/* исторические места колонии (своих и будущих постов) */
const SITES0 = [['Павловская гавань', 33, 28], ['Иллюлюк', 9, 41], ['Николаевский редут', 35, 19], ['Константиновский редут', 43, 21], ['Св. Павел', 2, 30], ['Ново-Архангельск', 62, 30], ['Михайловский редут', 62, 29], ['Александровский редут', 24, 24], ['Михайловский редут (Нортон)', 16, 9], ['Колмаковский редут', 24, 15], ['Нулато', 23, 5], ['Дионисиевский редут', 68, 32], ['Якутат', 56, 23], ['Святой Георгий', 4, 32]];

function renderBase() {
  const [c, x] = ART.cv(MW * 16, MH * 16), R = ART.R;
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const i = idx(tx, ty), t = MAP.ter[i];
    const k = t === 0 ? (MAP.dist[i] <= 1 ? 'shallow' : ty < 5 && tx < 18 && ART.tiles.ice ? 'ice' : 'ocean') : T[t].k;
    const set = ART.tiles[k] || ART.tiles.tundra || ART.tiles.ocean;
    x.drawImage(set[(ART.hash(tx, ty, 5) * set.length) | 0], tx * 16, ty * 16);
  }
  const land = (a, b) => inb(a, b) && MAP.ter[idx(a, b)] > 0;
  // мягкий переход между видами местности: край клетки перемешан дизерингом с соседкой (суша с сушей, вода с водой)
  try {
    const W0 = MW * 16, img = x.getImageData(0, 0, W0, MH * 16), d = img.data;
    const tk = (a, b) => { const t = MAP.ter[idx(a, b)]; return t === 0 ? (MAP.dist[idx(a, b)] <= 1 ? 'S' : 'O') : 't' + t; };
    const P0 = [.55, .32, .14];
    for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
      const k0 = tk(tx, ty), w0 = MAP.ter[idx(tx, ty)] === 0;
      D4.forEach(([dx, dy], di) => {
        const a = tx + dx, b = ty + dy; if (!inb(a, b)) return;
        const k1 = tk(a, b); if (k1 === k0 || (MAP.ter[idx(a, b)] === 0) !== w0) return;
        for (let j = 0; j < 3; j++) for (let k = 0; k < 16; k++) {
          if (ART.hash(tx * 16 + k, ty * 16 + j, di + 7) >= P0[j]) continue;
          const px = dx === 1 ? 15 - j : dx === -1 ? j : k, py = dy === 1 ? 15 - j : dy === -1 ? j : k;
          const sx = dx === 1 ? 16 + j : dx === -1 ? -1 - j : k, sy = dy === 1 ? 16 + j : dy === -1 ? -1 - j : k;
          const ti = ((ty * 16 + py) * W0 + tx * 16 + px) * 4, si = ((ty * 16 + sy) * W0 + tx * 16 + sx) * 4;
          d[ti] = d[si]; d[ti + 1] = d[si + 1]; d[ti + 2] = d[si + 2];
        }
      });
    }
    x.putImageData(img, 0, 0);
  } catch (e) { /* без сглаживания */ }
  // берег: прибой у суши и тёмная кромка, без "рамок"
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const X = tx * 16, Y = ty * 16, w = !land(tx, ty);
    for (const [dx, dy] of D4) {
      const o = land(tx + dx, ty + dy);
      if (w && o) { x.fillStyle = '#9ab8c8'; for (let k = 0; k < 16; k += 2) { const ph = ART.hash(tx * 3 + k, ty, 1) < .5 ? 0 : 1, px = dx === 1 ? X + 15 - ph : dx === -1 ? X + ph : X + k, py = dy === 1 ? Y + 15 - ph : dy === -1 ? Y + ph : Y + k; x.fillRect(px, py, 1, 1); } x.fillStyle = '#5a86a8'; for (let k = 1; k < 16; k += 3) { const px = dx === 1 ? X + 13 : dx === -1 ? X + 2 : X + k, py = dy === 1 ? Y + 13 : dy === -1 ? Y + 2 : Y + k; x.fillRect(px, py, 1, 1); } }
      if (!w && !o && inb(tx + dx, ty + dy)) { const r = dx === 1 ? [X + 15, Y, 1, 16] : dx === -1 ? [X, Y, 1, 16] : dy === 1 ? [X, Y + 15, 16, 1] : [X, Y, 16, 1]; ART.dith(x, r[0], r[1], r[2], r[3], '#6a6a58'); }
    }
  }
  // реки: накладка по маске соседей, сливается с местностью
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const m = MAP.rmask[idx(tx, ty)]; if (!m) continue;
    const sd = m & 16 ? D4.findIndex(([dx, dy], d) => (m >> d & 1) && !land(tx + dx, ty + dy)) : -1;
    const img = ART.river ? ART.river(m, (ART.hash(tx, ty, 41) * 4) | 0, sd < 0 ? undefined : sd) : null;
    if (img) x.drawImage(img, tx * 16, ty * 16);
    else { x.fillStyle = '#3a6aa8'; for (let d = 0; d < 4; d++) if (m & (1 << d)) { const [dx, dy] = D4[d]; x.fillRect(tx * 16 + 7 + Math.min(0, dx * 8), ty * 16 + 7 + Math.min(0, dy * 8), dx ? 9 : 2, dy ? 9 : 2); } }
  }
  MAP.base = c;
}

function computeOwn() {
  const own = new Array(MW * MH).fill(null);
  const ss = G.setts.filter(s => !s.dead && !s.off);
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    if (!MAP.ter[idx(x, y)]) continue;
    let bd = 99, b = null;
    for (const s of ss) { const r = s.o === 'P' ? (s.k === 'cap' ? 2 : 1) : s.cap ? 4 : 3, d = cheb(x, y, s.x, s.y); if (d <= r && d < bd) { bd = d; b = s.o; } }
    own[idx(x, y)] = b;
  }
  MAP.own = own;
}
const coastal = (x, y) => D8.some(([dx, dy]) => isW(x + dx, y + dy));

/* ================= ОТРЯДЫ ================= */
const UT = u => U[u.t];
const isNat = o => !!PW[o];
const isFor = o => o === 'BOS' || o === 'HBC' || o === 'JP' || o === 'US';
const FORN = { BOS: 'Бостонцы', HBC: 'Гудзонова компания', JP: 'Японцы', US: 'США', REB: 'Мятежники' };
const FORC = { BOS: '#5a7ad8', HBC: '#c83030', JP: '#f0f0f0', US: '#3a5ab8', REB: '#909090' };
function ownerName(o) { if (o === 'P') return 'Компания'; if (PW[o]) return PW[o].n; return FORN[o] || '?'; }
function ownerCol(o) { if (o === 'P') return '#3a6ad0'; if (PW[o]) return PW[o].col; return FORC[o] || '#9a9a9a'; }
const flagCol = o => (o === 'P' ? '#e8e8e8' : ownerCol(o));
function mkUnit(t, o, x, y, ex) { const u = { id: G.nid++, t, o, x, y, mv: U[t].m * 3, hp: 2, vet: 0, fort: 0, loc: 'map', on: 0, cargo: [] }; if (ex) Object.assign(u, ex); G.units.push(u); return u; }
const byId = id => G.units.find(u => u.id === id);
const unitsAt = (x, y) => G.units.filter(u => u.loc === 'map' && !u.on && u.x === x && u.y === y);
const settAt = (x, y) => G.setts.find(s => !s.dead && !s.off && s.x === x && s.y === y);
const aboard = s => G.units.filter(u => u.on === s.id);
const freeSlots = s => (UT(s).cap || 0) - s.cargo.length - aboard(s).length;
function killUnit(u) { for (const a of aboard(u)) { const i = G.units.indexOf(a); if (i >= 0) G.units.splice(i, 1); } const i = G.units.indexOf(u); if (i >= 0) G.units.splice(i, 1); if (G.sel === u.id) G.sel = 0; }
function reveal(x, y, r) { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (inb(x + i, y + j)) G.seen[idx(x + i, y + j)] = 1; }
const sight = u => UT(u).sight || 1;
const playerSetts = () => G.setts.filter(s => !s.dead && s.o === 'P');
const capital = () => G.setts.find(s => !s.dead && s.o === 'P' && s.k === 'cap') || playerSetts()[0];
const capName = () => { const c = capital(); return c ? c.n : 'Павловская гавань'; };

function canEnter(u, x, y) {
  if (!inb(x, y)) return false;
  const ut = UT(u), i = idx(x, y);
  if (ut.ship) { if (!MAP.ter[i]) return true; const s = settAt(x, y); if (s && s.o === u.o && coastal(x, y)) return true; if (u.t === 'steam' && MAP.riv[i]) return true; return false; }
  if (ut.kayak) { if (!MAP.ter[i]) return MAP.dist[i] <= 2; if (MAP.riv[i]) return true; const s = settAt(x, y); return !!(s && s.o === u.o); }
  if (!MAP.ter[i]) return false;
  if (T[MAP.ter[i]].nogo) return false;
  return true;
}
function stepCost(u, x0, y0, x1, y1) { const ut = UT(u); if (ut.ship) return 3; if (ut.kayak) return 2; if (MAP.riv[idx(x0, y0)] && MAP.riv[idx(x1, y1)]) return 2; return T[MAP.ter[idx(x1, y1)]].mv; }
function hostileAt(u, x, y) { const s = settAt(x, y); if (s && s.o !== u.o) return true; return unitsAt(x, y).some(o => o.o !== u.o); }
function boardable(u, x, y) { if (UT(u).ship || UT(u).kayak || !isW(x, y)) return null; return unitsAt(x, y).find(s => s.o === u.o && UT(s).ship && freeSlots(s) > 0) || null; }
function findPath(u, tx, ty, maxN = 7000) {
  if (!inb(tx, ty) || (u.x === tx && u.y === ty)) return null;
  const start = idx(u.x, u.y), goal = idx(tx, ty);
  const g = new Map([[start, 0]]), came = new Map(), open = [[cheb(u.x, u.y, tx, ty) * 2, start]];
  let n = 0, found = false;
  while (open.length && n++ < maxN) {
    let bi = 0; for (let k = 1; k < open.length; k++) if (open[k][0] < open[bi][0]) bi = k;
    const [, cur] = open[bi]; open[bi] = open[open.length - 1]; open.pop();
    if (cur === goal) { found = true; break; }
    const cx = cur % MW, cy = (cur / MW) | 0;
    for (const [dx, dy] of D8) {
      const nx = cx + dx, ny = cy + dy; if (!inb(nx, ny)) continue;
      const ni = idx(nx, ny), isG = ni === goal;
      let ok = canEnter(u, nx, ny);
      if (!ok && isG && (boardable(u, nx, ny) || (u.on && !UT(u).ship))) ok = !!boardable(u, nx, ny) || MAP.ter[ni] > 0;
      if (!ok) continue;
      if (!isG && hostileAt(u, nx, ny)) continue;
      if (!isG && !UT(u).ship && u.on && cur === start && !MAP.ter[ni]) continue;
      const ng = g.get(cur) + (cur === start && u.on && !UT(u).ship ? 3 : stepCost(u, cx, cy, nx, ny));
      if (ng < (g.has(ni) ? g.get(ni) : Infinity)) { g.set(ni, ng); came.set(ni, cur); open.push([ng + cheb(nx, ny, tx, ty) * 2, ni]); }
    }
  }
  if (!found) return null;
  const path = []; let c = goal; while (c !== start) { path.push([c % MW, (c / MW) | 0]); c = came.get(c); } path.reverse();
  return path;
}
function stepUnit(u, nx, ny) {
  const full = UT(u).m * 3;
  if (u.mv <= 0) return false;
  if (u.on && !UT(u).ship) { if (!MAP.ter[idx(nx, ny)]) return false; u.on = 0; u.anim = { fx: u.x, fy: u.y, t: 0 }; u.x = nx; u.y = ny; u.mv = 0; reveal(nx, ny, sight(u)); return true; }
  const sh = boardable(u, nx, ny);
  if (sh) { u.anim = { fx: u.x, fy: u.y, t: 0 }; u.on = sh.id; u.x = nx; u.y = ny; u.mv = 0; u.fort = 0; return true; }
  if (!canEnter(u, nx, ny)) return false;
  const c = stepCost(u, u.x, u.y, nx, ny);
  if (u.mv < c && u.mv < full) return false;
  u.anim = { fx: u.x, fy: u.y, t: 0 }; u.x = nx; u.y = ny; u.mv = Math.max(0, u.mv - c); u.fort = 0;
  if (UT(u).ship) for (const a of aboard(u)) { a.x = nx; a.y = ny; }
  if (u.o === 'P') { reveal(nx, ny, sight(u)); if (u.t === 'exp') expedScan(u); }
  return true;
}
/* экспедиция открывает народы и места: первый разговор ведёт к аудиенции */
function expedScan(u) { for (const s of G.setts) if (!s.dead && isNat(s.o) && cheb(s.x, s.y, u.x, u.y) <= 2) G.pw[s.o].met = 1; }

/* ================= БОЙ ================= */
function odds(a, d, tx, ty) {
  const ua = UT(a); let A = ua.a, D; const ml = [];
  const ter = MAP.ter[idx(tx, ty)], s = settAt(tx, ty);
  if (a.vet) { A *= 1.5; ml.push('Атакующий - ветеран +50%'); }
  if (a.hp < 2) { A *= .5; ml.push('Атакующий ослаблен −50%'); }
  if (d) {
    const ud = UT(d); D = ud.d;
    if (d.vet) { D *= 1.5; ml.push('Защитник - ветеран +50%'); }
    if (d.hp < 2) { D *= .5; ml.push('Защитник ослаблен −50%'); }
    if (d.fort) { D *= 1.5; ml.push('Укреплён +50%'); }
    if (isNat(d.o) && MAP.own && MAP.own[idx(tx, ty)] === d.o) { D *= 1.25; ml.push('На своей земле +25%'); }
    if (isNat(d.o) && (ter === 3 || ter === 4)) { D *= 1.25; ml.push('В лесу засады +25%'); }
  } else D = s ? (s.o === 'P' ? 1 : s.cap ? 3 : 2) : 1;
  const tb = ter ? T[ter].def : 0;
  if (tb && !ua.ship) { D *= 1 + tb; ml.push(`${T[ter].n}: защита +${Math.round(tb * 100)}%`); }
  if (s && s.o === 'P') { const df = settDef(s); if (df) { D *= 1 + df * .35; ml.push(`Укрепления поселения +${Math.round(df * 35)}%`); } }
  if (ua.ship && isNat(d ? d.o : s ? s.o : null) === false && a.o === 'P') { A *= 1.25; ml.push('В море сильнее компания +25%'); }
  const dO = d ? d.o : s ? s.o : null;
  if (dO && isNat(dO) && G.pw[dO].guns > 30) { const b = Math.min(.6, G.pw[dO].guns / 400); D *= 1 + b; ml.push(`Ружья от бостонцев +${Math.round(b * 100)}%`); }
  if (isNat(a.o) && G.pw[a.o].guns > 30) A *= 1 + Math.min(.6, G.pw[a.o].guns / 400);
  if (a.o === 'P' && (a.t === 'gar' || a.t === 'line')) { const t = (G.disc.rifles ? .2 : 0) + (G.disc.berdan ? .3 : 0) + (G.disc.mosin ? .3 : 0); if (t) { A *= 1 + t; ml.push(`Оружие эпохи +${Math.round(t * 100)}%`); } }
  return { p: A / (A + D), A, D, ml };
}
function bestDef(list, a, tx, ty) { let b = null, bp = 2; for (const d of list) { if (UT(d).civ && list.some(o => !UT(o).civ)) continue; const p = odds(a, d, tx, ty).p; if (p < bp) { bp = p; b = d; } } return b; }
function hurt(u) { if (u.hp > 1) { u.hp = 1; return 'ослаблен'; } killUnit(u); return 'уничтожен'; }
/* исход боя одной фразой: кто, кого и чем кончилось */
const BATTLE = { winHurt: ['{враг} отброшены и унесли раненых. Они вернутся, но не скоро.', '{враг} дрогнули и отошли, оставив убитых. Добивать было некому.'], winKill: ['{враг} разбиты наголову. Те, кто уцелел, ушли в лес.', 'От отряда "{враг}" никого не осталось в строю.'], winCiv: ['{враг} разбежались, бросив поклажу.'], loseHurt: ['{наш}: отбиты с потерями. Половина людей в строю, половина на носилках.', '{наш}: атака захлебнулась. Отошли, унося раненых.'], loseKill: ['{наш}: отряд погиб. Вернулись двое, и те без ружей.', '{наш}: из боя не вышел никто, кому можно было бы отдать приказ.'] };
const battleTxt = (k, ex) => fmt(pick(BATTLE[k]), ex);
function doAttack(a, tx, ty) {
  const s = settAt(tx, ty), defs = unitsAt(tx, ty).filter(o => o.o !== a.o), d = bestDef(defs, a, tx, ty);
  const o = odds(a, d, tx, ty), win = rnd() < o.p, res = { win, p: o.p, msg: '' };
  a.mv = 0; a.fort = 0;
  const dn = d ? UT(d).s : s ? s.n : '?';
  if (win) {
    if (a.hp === 2 && rnd() < .25 && !UT(a).ship) a.vet = 1;
    if (d) { if (UT(d).civ) { killUnit(d); res.msg = battleTxt('winCiv', { 'враг': dn }); } else res.msg = battleTxt(hurt(d) === 'ослаблен' ? 'winHurt' : 'winKill', { 'враг': dn }); if (d.o === 'P') deathNames(2, 'в бою'); }
    else if (s) res.msg = razeSett(a, s);
  } else { res.msg = battleTxt(hurt(a) === 'ослаблен' ? 'loseHurt' : 'loseKill', { 'наш': a.nm || UT(a).s }); if (a.o === 'P') deathNames(2, 'в бою'); }
  const tgt = d ? d.o : s ? s.o : null;
  if (a.o === 'P' && tgt && isNat(tgt)) { relSet(tgt, Math.min(G.pw[tgt].rel, 12)); trustAdd(-1, ['mid']); G.stat.wars++; }
  return res;
}
function razeSett(a, s) {
  if (s.o === 'P') { raidSett(s, a.o); return `${s.n}: склады разграблены, над частоколом дым.`; }
  s.dead = true;
  if (a.o === 'P') {
    relAdd(s.o, -40); for (const k in G.pw) if (k !== s.o && G.pw[k].act && PW[k].tl && PW[s.o].tl) relAdd(k, -10);
    trustAdd(-5); G.legacy -= 10; G.stat.razed++; G.pw[s.o].pop = Math.round(G.pw[s.o].pop * .85);
    news(`Селение ${s.n} сожжено дотла. Кто успел, ушёл в лес. Ревизоры об этом напишут, а соседи будут помнить и без бумаги.`);
  }
  if (s.cap) { const nx = G.setts.find(t => !t.dead && t.o === s.o); if (nx) nx.cap = 1; }
  computeOwn();
  return `${s.n} горит. К вечеру от домов останутся столбы.`;
}
/* набег на своё поселение: потери складов и людей с именами */
function raidSett(s, by) {
  const lost = Math.min(G.st.goods, 10 + Math.floor(rnd() * 15)); G.st.goods -= lost;
  const fl = Math.min(G.food, Math.round(G.food * .1)); G.food -= fl;
  G.order = clamp(G.order - 6, 0, 100);
  const nm = deathNames(1 + Math.floor(rnd() * 3), 'при набеге');
  news(`${ownerName(by)} напали на ${s.n}: унесли ${cnt(lost, 'тюк', 'тюка', 'тюков')} товара, подожгли амбар с юколой. Погибли: ${nm}.`);
}
function settDef(s) { const C = G.C[s.id]; let d = s.k === 'red' ? 1 : s.k === 'cap' ? 1 : 0; if (C) for (const b of C.bl) if (BL[b.t].def && bOk(C, b)) d += BL[b.t].def; d += unitsAt(s.x, s.y).filter(u => u.o === 'P' && UT(u).mil).length; return d * (1 + (G.mods.def || 0)); }

/* ================= НАРОДЫ ================= */
const relLvl = r => r < 20 ? 0 : r < 40 ? 1 : r < 60 ? 2 : r < 80 ? 3 : 4;
const tlKeys = () => Object.keys(PW).filter(k => PW[k].tl);
function relKeys(k) { if (k === 'all') return Object.keys(G.pw).filter(p => G.pw[p].act); if (k === 'tlingit') return tlKeys(); if (k === 'inner') return ['unangan', 'sugpiaq']; return G.pw[k] ? [k] : []; }
function relAdd(k, v) { for (const q of relKeys(k)) { const p = G.pw[q]; let r = p.rel + v; if (p.ag.cerem && p.ag.cerem >= G.year - 1) r = Math.max(r, 40); p.rel = clamp(r, 0, 100); } }
function relSet(k, v) { const p = G.pw[k]; if (p) p.rel = clamp(v, 0, 100); }
function agreeChance(k, a) {
  const p = G.pw[k]; let c = a.base + (p.rel - 50) * .8;
  if (G.units.some(u => u.o === 'P' && u.t === 'tolm' && cheb(u.x, u.y, ...pwCenter(k)) <= 4)) c += 15;
  if (G.units.some(u => u.o === 'P' && u.t === 'exp' && cheb(u.x, u.y, ...pwCenter(k)) <= 3)) c += 10;
  if (hasTrait('Дипломат')) c += 10;
  if (G.manor && G.manor.wingR && G.manor.wingR.lvl >= 3) c += 5;
  return clamp(Math.round(c), 5, 95);
}
function pwCenter(k) { const s = G.setts.find(s => !s.dead && s.o === k && s.cap) || G.setts.find(s => !s.dead && s.o === k); return s ? [s.x, s.y] : [-99, -99]; }
function envoyFor(k) {
  const ss = G.setts.filter(s => !s.dead && s.o === k);
  if (PW[k].inner) return true;
  const fac = playerSetts().some(f => !f.off && ss.some(s => cheb(f.x, f.y, s.x, s.y) <= 6));
  const un = G.units.some(u => u.o === 'P' && u.loc === 'map' && !u.on && (u.t === 'exp' || u.t === 'tolm') && ss.some(s => cheb(u.x, u.y, s.x, s.y) <= 2));
  return fac || un;
}
function nearPeoples(s, r = 6) { const out = {}; for (const t of G.setts) if (!t.dead && isNat(t.o) && G.pw[t.o].act) { const d = cheb(s.x, s.y, t.x, t.y); if (d <= r) out[t.o] = Math.min(out[t.o] ?? 99, d); } return out; }
/* благополучие внутренних народов: разнарядка забирает мужчин от заготовки пищи */
function villageStage(o) { const p = G.pw[o]; if (!p) return 0; const sh = p.pop / Math.max(1, p.pop0); return sh > .8 ? 0 : sh > .55 ? 1 : 2; }

/* ================= ЭКОНОМИКА: ФОРМУЛА ================= */
function book(k, label, v) { if (!v) return; const b = G.cur[k]; b[label] = (b[label] || 0) + Math.round(v); }
function news(t) { G.news.push(t); }
const credit = () => -(500 + 250 * (G.charters || 0) + (G.fac.kup >= 70 ? 300 : 0));
const overCredit = () => G.gold < credit();
const canSpend = n => G.gold - n >= credit();
function spend(n, label) { if (!canSpend(n)) return false; G.gold -= n; book('one', label, -n); return true; }
function earn(n, label, sale) { G.gold += n; if (sale) { book('sales', label, n); } else book('one', label, n); }
/* продажа товара на рынке: полная цена до Q, полцены до 2Q, дальше рынок не берёт */
function mkPrice(m, g) { const M = DATA.MARKETS[m], b = M.buys[g]; if (!b) return 0; return GD[g].p * b[1] * (1 + (G.mods.sales || 0) + (G.mkMod[g] || 0) + (m === 'kanton' ? G.mkMod.china || 0 : 0) + (m === 'okh' ? G.mkMod.china || 0 : 0)) * (G.year < 1840 && (m === 'boston' || m === 'kanton') ? 1.1 : 1); }
function mkLeft(m, g) { const M = DATA.MARKETS[m], b = M.buys[g]; if (!b) return [0, 0]; const used = (G.mk[m] && G.mk[m].used[g]) || 0, Q = Math.round(b[0] * (G.mk[m].qm || 1)); return [Math.max(0, Q - used), Math.max(0, 2 * Q - Math.max(used, Q))]; }
function saleValue(m, g, n) { const [f, h] = mkLeft(m, g), p = mkPrice(m, g); const a = Math.min(n, f), b = Math.min(n - a, h); return { n: a + b, v: Math.round(a * p + b * p / 2), full: a, half: b }; }
function mkSell(m, g, n) { const sv = saleValue(m, g, n); G.mk[m].used[g] = (G.mk[m].used[g] || 0) + sv.n; return sv; }
function mkOpen(m) {
  const M = DATA.MARKETS[m], y = G.year;
  if (M.alt && !G.alt) return false;
  if (M.from && y < M.from) return false;
  if (m === 'boston') return y < 1821 || !!G.flags.bostonLegal;
  if (M.to && y > M.to) return false;
  if (M.flag && !G.flags[M.flag]) return false;
  if (G.mk[m] && G.mk[m].closed > y) return false;
  return true;
}
function mkWhy(m) { const M = DATA.MARKETS[m]; if (M.alt && !G.alt) return 'только в Русской Аляске после 1867'; if (M.from && G.year < M.from) return `откроется к ${M.from} году`; if (m === 'boston' && G.year >= 1821) return 'после указа 1821 года - только по особому указу'; if (M.to && G.year > M.to) return 'рынок закрыт'; if (M.flag && !G.flags[M.flag]) return ({ krug: 'нужна первая кругосветка', cal: 'нужно разрешение губернатора Калифорнии', hbc: 'нужен договор с Гудзоновой компанией', kanton: 'нужен указ о мехах "Кругосветка и Кантон"' })[M.flag] || 'закрыт'; if (G.mk[m] && G.mk[m].closed > G.year) return `закрыт до ${G.mk[m].closed}`; return ''; }

/* содержание: фиксированная цифра каждого здания, судна и отряда */
function upkeepParts() {
  const P = {}; const add = (k, v) => { if (v) P[k] = (P[k] || 0) + v; };
  const um = 1 + (G.mods.upk || 0);
  for (const s of playerSetts()) {
    const C = G.C[s.id];
    if (C) for (const b of C.bl) { const u = bUpk(b) * (b.mot ? .1 : 1) * (G.free && G.free[b.t] > G.year ? 0 : 1); add(b.t === 'izba' ? 'Избы и дома' : BL[b.t].n.replace(/ \(.*/, ''), u); }
    if (s.k === 'red') add('Редуты', 25); else if (s.k === 'odn') add('Одиночки', 10); else if (s.k === 'art') add('Артели', 15); else if (s.k === 'kon') add('Конторы', 20);
  }
  for (const u of G.units) if (u.o === 'P' && UT(u).up) add(UT(u).ship ? 'Суда: ' + UT(u).n.toLowerCase() : u.t === 'baid' ? 'Байдарочные партии' : UT(u).mil ? 'Гарнизоны' : 'Артели и экспедиции', UT(u).up * (UT(u).mil ? 1 + (G.mods.upkGar || 0) : 1) * (u.t === 'baid' ? 1 + (G.mods.upkBaid || 0) : 1));
  for (const k in P) P[k] = P[k] * um;
  if (G.mods.upkFlat) { // расходы по указам - отдельной строкой на каждый указ
    const by = {}; for (const [, k, v, src] of G.mlog || []) if (k === 'upkFlat') { const m = String(src).match(/"([^"]+)"/), n = m ? m[1] : 'прочие'; by[n] = (by[n] || 0) + v; }
    let left = G.mods.upkFlat; for (const n in by) if (by[n] > 0) { add('Указ "' + n + '"', by[n]); left -= by[n]; }
    if (Math.abs(left) > 1) add('Указы: прочее', left);
  }
  if (G.gold < 0) add('Проценты Правлению', Math.min(-G.gold, -credit()) * .1);
  if (G.steamCoal) add('Уголь для пароходов', G.steamCoal);
  for (const k in P) P[k] = Math.round(P[k]);
  return P;
}
const sumO = o => Object.values(o).reduce((a, b) => a + b, 0);
/* выручка лавки: жители тратят жалованье в лавке, наценка возвращается в казну */
function shopParts() {
  const P = {}; let tot = 0;
  for (const s of playerSetts()) { const C = G.C[s.id]; if (!C) continue; const v = cityShop(s, C); if (v) { P[s.n] = Math.round(v); tot += v; } }
  if (G.mods.income) P['Сборы и пошлины'] = Math.round(G.mods.income);
  return P;
}
/* ожидаемые продажи в этом году: уже проданное + суда, которые вернутся к зимовке */
function salesForecast() {
  const done = sumO(G.cur.sales), pend = G.voy.filter(v => v.back === G.year && v.rev > 0);
  return { done, pend: pend.reduce((a, v) => a + v.rev, 0), risky: pend.filter(v => v.risk > 0).map(v => v.n) };
}
function forecast() {
  const sf = salesForecast(), shop = sumO(shopParts()), upk = upkeepParts(), up = sumO(upk);
  const sales = sf.done + sf.pend, profit = sales + shop - up;
  const div = divOf(profit);
  return { sales, shop, upk: up, upkP: upk, profit, div, net: profit - div + careOf(profit), pend: sf.pend, risky: sf.risky };
}
const divOf = p => (p > 0 && G.finalSigned !== 'K' && !(G.divSkip >= G.year) ? Math.round(p * clamp(.3 + (G.mods.divRate || 0), 0, .6)) : 0);
const careOf = p => (G.year <= 1803 && p < 0 ? Math.min(300, -p) : 0);

/* ================= ЕДА ================= */
function foodProd() {
  let food = 0, fresh = 0, bread = 0;
  for (const s of playerSetts()) { const C = G.C[s.id]; if (!C) continue; const p = cityFood(s, C); food += p.food; fresh += p.fresh; bread += p.bread; }
  for (const k in G.pw) { const p = G.pw[k]; if (p.ag.torg && p.rel >= 40 && !(G.flags.torgClosed > G.year)) { fresh += 20 * (G.flags.ownGrounds && G.flags.ownGroundsBonus ? 1.3 : 1); food += 10; } }
  // селения унанган и сугпиак сдают юколу, ягоды и дичь: тем больше, чем им самим лучше живётся
  for (const k of ['sugpiaq', 'unangan']) { const p = G.pw[k]; if (!p || !p.act) continue; const w = clamp((p.wel - 30) / 50, 0, 1) * clamp((p.rel - 20) / 40, 0, 1); food += Math.round((k === 'sugpiaq' ? 50 : 25) * w); fresh += Math.round((k === 'sugpiaq' ? 12 : 6) * w); }
  const m = 1 + (G.mods.food || 0);
  food *= (1 + (G.mods.fish || 0)) * m; fresh *= (1 + (G.mods.fresh || 0)) * m;
  if (G.yr.rainy) fresh *= .5; if (G.yr.salmon) food *= 1.6;
  if (G.manor.garden && G.manor.garden.lvl >= 3) fresh += 5;
  return { food: Math.round(food), fresh: Math.round(fresh), bread: Math.round(bread) };
}
function popTotal() { let n = 0; for (const s of playerSetts()) { const C = G.C[s.id]; if (C) for (const b of C.bl) if (b.t === 'izba') n += b.pop || 0; } return n; }
/* сколько месяцев до весны хватит запасов с учётом летнего улова */
function foodMonths(extra) {
  const pop = Math.max(1, popTotal()), p = foodProd(), avail = G.food + G.st.bread + p.food + p.fresh + p.bread + (extra || 0);
  return clamp(Math.floor(12 * avail / pop - 6), 0, 12);
}

/* ================= ЭФФЕКТЫ И ПОСТОЯННЫЕ ПРАВИЛА ================= */
let ESRC = '';
function addMod(k, v, src) { G.mods[k] = (G.mods[k] || 0) + v; (G.mlog = G.mlog || []).push([G.year, k, v, src || ESRC || 'событие']); }
function addPath(k, v, src) { if (G.paths[k] === undefined) return; G.paths[k] = Math.max(0, G.paths[k] + v); (G.plog = G.plog || []).push([G.year, k, v, src || ESRC || 'событие']); }
function trustAdd(v, ks) { for (const k of ks || Object.keys(G.dept)) if (G.dept[k] !== undefined) G.dept[k] = clamp(G.dept[k] + v, 0, 100); G.trust = trustOf(); }
function deptActive(k) { const D = DATA.DEPTS[k]; return G.year >= D.from && G.year <= D.to && !(G.deptOff && G.deptOff[k]); }
function trustOf() { const ks = Object.keys(G.dept).filter(deptActive); return ks.length ? Math.round(ks.reduce((a, k) => a + G.dept[k], 0) / ks.length) : 50; }
function facAdd(k, v) { if (k === 'all') { for (const q in G.fac) G.fac[q] = clamp(G.fac[q] + v, 0, 100); return; } if (G.fac[k] !== undefined) G.fac[k] = clamp(G.fac[k] + v, 0, 100); }
const hasTrait = t => !!(G.gov && G.gov.traits && G.gov.traits.includes(t));
function spawnNear(t, n) { const s = capital(); for (let i = 0; i < n; i++) if (s) mkUnit(t, 'P', s.x, s.y); }
const MODN = { orderY: ['Порядок', '/год'], trustY: ['Доверие', '/год'], relY: ['Отношения с народами', '/год'], natY: ['Благополучие селений', '/год'], income: ['Сборы', ' руб./год'], upkFlat: ['Расходы', ' руб./год'], health: ['Здоровье', ''], creole: ['Креольские семьи', '/год'], scandal: ['Риск скандала', ''] };
const MODP = { hunt: 'Промысел калана', depl: 'Убыль зверя', seal: 'Промысел котика', furTrade: 'Пушной торг', sales: 'Продажи', shop: 'Выручка лавки', upk: 'Всё содержание', upkGar: 'Содержание гарнизонов', build: 'Цена стройки', fresh: 'Свежая еда', fish: 'Рыба', food: 'Вся еда', epi: 'Сила эпидемий', wreck: 'Риск крушений', fire: 'Риск пожара', def: 'Оборона', raid: 'Риск набегов', growth: 'Приток жителей', ship: 'Цена судов', prod: 'Выработка мастерских', mine: 'Копи и прииски', escape: 'Побеги', petition: 'Шанс прошений', upkBaid: 'Содержание партий' };
function describeE(e) {
  if (!e) return '';
  const p = [];
  if (e.gold) p.push(`Казна ${sgn(e.gold)}`);
  if (e.trust) p.push(`Доверие Петербурга ${sgn(e.trust)}`);
  if (e.dept) for (const k in e.dept) if (DATA.DEPTS[k]) p.push(`${DATA.DEPTS[k].n} ${sgn(e.dept[k])}`);
  if (e.order) p.push(`Порядок ${sgn(e.order)}`);
  if (e.rel) for (const k in e.rel) p.push(`${k === 'all' ? 'Все народы' : k === 'tlingit' ? 'Тлингиты' : k === 'inner' ? 'Унанган и сугпиак' : PW[k] ? PW[k].n : k} ${sgn(e.rel[k])}`);
  if (e.foodM) p.push(`Еда ${sgn(e.foodM)} мес.`);
  if (e.pop) p.push(`Жители ${sgn(e.pop)}`);
  if (e.st) for (const k in e.st) if (GD[k]) p.push(`${GD[k].n} ${sgn(e.st[k])}`);
  if (e.mod) for (const k in e.mod) { const v = e.mod[k]; if (MODN[k]) p.push(`${MODN[k][0]} ${sgn(v)}${MODN[k][1]}`); else if (MODP[k]) p.push(`${MODP[k]} ${sgn(v * 100)}%`); }
  if (e.unit) p.push(`+${e.unit.n || 1} ${(U[e.unit.t] || { s: e.unit.t }).s.toLowerCase()}`);
  if (e.legacy) p.push(`Наследие ${sgn(e.legacy)}`);
  if (e.sale) p.push(e.sale > 0 ? 'Гиря "за продажу"' : 'Гиря "за колонию"');
  return p.join(' · ');
}

/* ================= НОВАЯ ИГРА ================= */
function newGame(mode) {
  G = {
    v: SAVE_VER, mode: mode || 'short', alt: 0, year: 1799, gold: 2500, order: 60, legacy: 0, cum: 0, trust: 50,
    dept: {}, fac: Object.assign({}, DATA.FAC0), fl: {}, paths: { K: 0, D: 0, V: 0, Z: 0, S: 0, R: 0 }, plog: [], mlog: [],
    mods: {}, mkMod: {}, laws: {}, flags: {}, fired: {}, signed: {}, sy: {}, seals: 0, urg: [], cool: {},
    st: { otter: 30, seal: 2, fur: 80, ivory: 6, bell: 0, ice: 0, coal: 0, saltfish: 0, cans: 0, gold: 0, bread: 40, tea: 0, goods: 50, iron: 20, tools: 10, log: 60, board: 25, brick: 0 },
    food: 0, gr: {}, sealMode: 'all', mk: {}, voy: [], pets: [], petY: 0, report: null,
    pw: {}, units: [], setts: [], C: {}, nid: 1, seen: new Uint8Array(MW * MH),
    gov: null, govs: [], manor: { main: { lvl: 0, style: 'log' }, pending: 0, why: [], got: {} }, mail: [], aud: { y: 0, seen: {} },
    log: [], news: [], last: null, cur: null, yr: {}, stat: { deaths: 0, famine: 0, razed: 0, wars: 0, born: 0, fled: 0 },
    debtY: 0, us: 50, brozh: { L: 0, R: 0 }, disc: {}, discQ: [], promises: [], dem: {}, charters: 0, profits: [],
    sel: 0, over: null, finalSigned: null, sale: null, people: [], free: {}, giftY: {}
  };
  for (const k in DATA.DEPTS) G.dept[k] = k === 'board' ? 55 : 50;
  G.trust = trustOf();
  resetCur();
  for (const k in DATA.GROUNDS) G.gr[k] = { S: DATA.GROUNDS[k].S, cl: 0, last: 0, prev: DATA.GROUNDS[k].S };
  for (const m in DATA.MARKETS) G.mk[m] = { used: {}, qm: 1, closed: 0 };
  // народы и их селения
  for (const k in PW) {
    const P = PW[k];
    G.pw[k] = { rel: P.rel, act: P.off ? 0 : 1, met: P.inner ? 1 : 0, ag: {}, guns: P.guns || 0, pop: P.pop, pop0: P.pop, wel: 60, vis: {}, war: 0, mem: [] };
    for (const [n, x, y, cap] of P.v) G.setts.push({ id: G.nid++, n, o: k, x, y, k: P.kind, cap: cap ? 1 : 0 });
  }
  // свои поселения 1799 года
  const cap = newSett('Павловская гавань', 33, 28, 'cap', { kodiak: 1 });
  const una = newSett('Уналашкинская контора', 9, 41, 'kon', {});
  newSett('Николаевский редут', 35, 19, 'red', { kenai: 1 });
  newSett('Константиновский редут', 43, 21, 'red', {});
  newSett('Артель на Св. Павле', 2, 30, 'art', {});
  cityInit(cap, 'start'); cityInit(una, 'kon');
  for (const s of playerSetts()) if (!G.C[s.id] && s.k === 'red') cityInit(s, 'red');
  const pop = popTotal(); G.food = Math.round(pop * (8 + 6) / 12) - foodProd().food - foodProd().fresh;
  if (G.food < 20) G.food = 20;
  // отряды: три байдарочные партии, галиот и бот, артель
  const P0 = (t, x, y, ex) => mkUnit(t, 'P', x, y, ex);
  const sea = (x, y) => { for (let r = 1; r < 4; r++) for (const [dx, dy] of D8) { const a = x + dx * r, b = y + dy * r; if (isW(a, b)) return [a, b]; } return [x, y]; };
  const s1 = sea(33, 28), s2 = sea(9, 41), s3 = sea(35, 19);
  P0('baid', s1[0], s1[1], { nm: 'Кадьякская партия' }); P0('baid', s2[0], s2[1], { nm: 'Уналашкинская партия' }); P0('baid', s3[0], s3[1], { nm: 'Кенайская партия' });
  const gal = P0('brig', s1[0], s1[1], { nm: 'галиот "Три Иерарха"' }); P0('sloop', s1[0], s1[1], { nm: 'бот "Ольга"' });
  P0('artel', 33, 28); P0('gar', 33, 28);
  // известны берега по картам Беринга, Кука и Ванкувера
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const i = idx(x, y); if (!MAP.ter[i] || MAP.dist[i] > 0) continue; G.seen[i] = 0; }
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const i = idx(x, y); if (!MAP.ter[i]) G.seen[i] = 1; else if (coastal(x, y) && ART.hash(x, y, 77) < .9) G.seen[i] = 1; }
  for (const s of playerSetts()) if (!s.off) reveal(s.x, s.y, 2);
  // правитель - Баранов
  setGov(govFromHist(DATA.GOVS[0]), true);
  for (const k in DATA.FACS) G.fl[k] = genLeader(k);
  // чужие суда у берегов
  mkUnit('boston', 'BOS', 58, 30); mkUnit('boston', 'BOS', 66, 40);
  computeOwn();
  G.sel = gal.id;
  // попечение Правления и первый "обоз": меха прошлого года придут этой зимой
  G.voy.push({ id: G.nid++, n: 'Обоз Правления (меха 1798 года)', m: 'board', back: 1799, rev: 900, risk: 0, cargo: {}, orders: {} });
  G.food = Math.max(G.food, 60);
  return G;
}
function newSett(n, x, y, k, ex) { const s = Object.assign({ id: G.nid++, n, o: 'P', x, y, k, born: G.year }, ex || {}); G.setts.push(s); if (!s.off) reveal(x, y, 2); return s; }
function resetCur() { G.cur = { sales: {}, one: {} }; }

/* ================= ПРАВИТЕЛИ ================= */
function govFromHist(h) { return { k: h.k, name: h.name, kind: h.kind, traits: h.traits.slice(), hist: 1, rank: h.kind === 'navy' ? 1 : 0, orders: 0, age: 1, from: G.year, term: h.y[1] - h.y[0] || 1 }; }
function setGov(g, quiet) {
  if (G.gov) { for (const t of G.gov.traits) { const T0 = DATA.TRAITS[t]; if (T0 && T0.mod) for (const k in T0.mod) addMod(k, -T0.mod[k], `правитель ${G.gov.name} сдал дела`); } G.govs.push(Object.assign({}, G.gov, { to: G.year })); }
  G.gov = g; g.from = G.year;
  for (const t of g.traits) { const T0 = DATA.TRAITS[t]; if (!T0) continue; if (T0.mod) for (const k in T0.mod) addMod(k, T0.mod[k], `черта правителя "${t}"`); if (T0.fac) for (const k in T0.fac) facAdd(k, T0.fac[k]); if (T0.facAll) facAdd('all', T0.facAll); }
  if (!quiet) G.log.push(`${G.year}: главный правитель - ${g.name}`);
}
function govPor() { const g = G.gov; if (!g) return 'prikaz'; if (g.hist) return typeof ART2 !== 'undefined' && ART2.withRank ? ART2.withRank(g.k, g.rank || 0, g.orders || 0) : g.k; return typeof ART2 !== 'undefined' && ART2.govPor ? ART2.govPor(g.kind, g.seed || 1, clamp(Math.floor((G.year - g.from) / 6) + (g.age || 0), 0, 3), g.rank || 0, g.orders || 0) : 'officer'; }
const govTitle = () => (G.alt ? ({ K: 'губернатор', D: 'главный директор', V: 'бургомистр', Z: 'председатель сейма', S: 'правитель при Совете тойонов', R: 'председатель исполкома' })[G.govTitleK || pathLead() || 'K'] || 'главный правитель' : 'главный правитель');

/* ================= ИИ ================= */
function aiTurn() {
  for (const k in G.pw) {
    const p = G.pw[k], P = PW[k]; if (!p.act || !P.unit) continue;
    const war = p.rel < 20, my = G.units.filter(u => u.o === k);
    if (my.length < (P.cap || 1) + (war ? 2 : 0) && rnd() < (war ? .5 : .2)) spawnNative(k);
    for (const u of my) {
      u.mv = UT(u).m * 3;
      if (war && rnd() < .7 * (1 + (G.mods.raid || 0))) {
        let best = null, bd = 7;
        for (const t of G.units) if (t.o === 'P' && t.loc === 'map' && !t.on && MAP.ter[idx(t.x, t.y)]) { const d = cheb(u.x, u.y, t.x, t.y); if (d < bd) { bd = d; best = [t.x, t.y]; } }
        for (const s of playerSetts()) if (!s.off) { const d = cheb(u.x, u.y, s.x, s.y); if (d < bd) { bd = d; best = [s.x, s.y]; } }
        if (best && bd === 1) { const r = doAttack(u, best[0], best[1]); news(`${P.n} вышли на тропу войны. ${r.msg}`); continue; }
        if (best) { aiStep(u, best[0], best[1]); continue; }
      }
      if (rnd() < .5) { const h = G.setts.find(s => s.id === u.home) || G.setts.find(s => s.o === k && !s.dead); const opts = D8.map(([dx, dy]) => [u.x + dx, u.y + dy]).filter(([a, b]) => canEnter(u, a, b) && !hostileAt(u, a, b) && !settAt(a, b) && (!h || cheb(a, b, h.x, h.y) <= 3)); if (opts.length) { const [a, b] = pick(opts); stepUnit(u, a, b); } }
    }
  }
  for (const u of G.units.filter(u => isFor(u.o) && UT(u).ship)) {
    u.mv = UT(u).m * 3;
    for (let i = 0; i < 3; i++) { const opts = D8.map(([dx, dy]) => [u.x + dx, u.y + dy]).filter(([a, b]) => isW(a, b) && !unitsAt(a, b).length && (u.o !== 'BOS' || a > 40)); if (opts.length) { const [a, b] = pick(opts); stepUnit(u, a, b); } }
  }
}
function spawnNative(k) {
  const ss = G.setts.filter(s => !s.dead && s.o === k); if (!ss.length) return null;
  const s = pick(ss); const opts = D8.map(([dx, dy]) => [s.x + dx, s.y + dy]).filter(([a, b]) => inb(a, b) && MAP.ter[idx(a, b)] && !T[MAP.ter[idx(a, b)]].nogo && !unitsAt(a, b).length && !settAt(a, b));
  if (!opts.length) return null; const [x, y] = pick(opts);
  return mkUnit(PW[k].unit, k, x, y, { home: s.id });
}
function aiStep(u, tx, ty) {
  let best = null, bd = cheb(u.x, u.y, tx, ty);
  for (const [dx, dy] of D8) { const a = u.x + dx, b = u.y + dy; if (!canEnter(u, a, b) || hostileAt(u, a, b) || settAt(a, b)) continue; const d = cheb(a, b, tx, ty); if (d < bd) { bd = d; best = [a, b]; } }
  if (best) stepUnit(u, best[0], best[1]); else u.mv = 0;
}
function updateMet() { for (const s of G.setts) if (!s.dead && isNat(s.o) && G.seen[idx(s.x, s.y)] && playerSetts().some(f => !f.off && cheb(f.x, f.y, s.x, s.y) <= 6)) G.pw[s.o].met = 1; }

/* ================= ИМЕНА ================= */
/* генератор от зерна: одни и те же имена в сохранении и симуляторе */
function nm(kind, seed) {
  const N = (typeof TX !== 'undefined' && TX.NAMES) || {};
  const pk = (a, s) => (Array.isArray(a) && a.length ? a[Math.abs(s | 0) % a.length] : '');
  const h = n => Math.floor(ART.hash(seed | 0, n, 991) * 1e6);
  if (kind === 'prom') { const P = N.prom || { first: ['Терентий', 'Евграф', 'Прокопий', 'Савва', 'Михей', 'Фёдор', 'Иван'], last: ['Вологжанин', 'Тотемский', 'Шабалин', 'Чупров', 'Кондаков'], nick: ['Тюлень', 'Косой', 'Борода'] }; return `${pk(P.first, h(1))} ${pk(P.last, h(2))}`; }
  if (kind === 'flot') { const P = N.flot || { first: ['Карл', 'Николай', 'Павел', 'Андрей'], patr: ['Фёдорович', 'Иванович', 'Петрович'], last: ['фон Таубе', 'Линдквист', 'Нордстрём', 'Окерблом', 'Бергман'] }; return `${pk(P.first, h(1))} ${pk(P.patr, h(2))} ${pk(P.last, h(3))}`; }
  if (kind === 'kup') { const P = N.kup || { first: ['Афанасий', 'Кузьма', 'Ефим'], patr: ['Петрович', 'Семёнович'], last: ['Портнягин', 'Толоконников', 'Барсуков', 'Жемчужников'] }; return `${pk(P.first, h(1))} ${pk(P.patr, h(2))} ${pk(P.last, h(3))}`; }
  if (kind === 'kre') { const P = N.kre || { first: ['Андрей', 'Илья', 'Пётр'], last: ['Чупров', 'Кондаков', 'Шабалин'] }; return `${pk(P.first, h(1))} ${pk(P.last, h(2))}`; }
  if (kind === 'duh') { const P = N.duh || { rank: ['иеромонах', 'священник'], name: ['Иоасаф', 'Макарий', 'Алексий'] }; return `${pk(P.rank, h(1))} ${pk(P.name, h(2))}`; }
  if (kind === 'aleut') { const P = N.aleut || { first: ['Пётр', 'Захар', 'Никифор'], last: ['Шабалин', 'Кондаков'] }; return `${pk(P.first, h(1))} ${pk(P.last, h(2))}`; }
  if (kind === 'worker') { const P = N.worker || { first: ['Аркадий', 'Борис', 'Лев'], last: ['Сухотин', 'Ветров'] }; return `${pk(P.first, h(1))} ${pk(P.last, h(2))}`; }
  if (kind === 'amer') { const P = N.amer || { first: ['Эбинизер', 'Сайлас', 'Натаниэл'], last: ['Халлет', 'Пикет', 'Ларраби'] }; return `${pk(P.first, h(1))} ${pk(P.last, h(2))}`; }
  if (kind === 'ship') { const P = N.ships || { name: ['Св. Николай', 'Упование', 'Доброе Намерение', 'Иркутск', 'Калан'] }; return `"${pk(G.year >= 1918 && P.since1918 ? P.since1918 : P.name, h(1))}"`; }
  return '-';
}
function deathNames(n, why) {
  const L = []; for (let i = 0; i < n; i++) L.push(nm('prom', G.year * 31 + G.stat.deaths + i));
  G.stat.deaths += n; G.yr.dead = (G.yr.dead || []).concat(L.map(x => x + (why ? ` (${why})` : '')));
  return L.join(', ');
}
function genLeader(k) {
  const L = typeof TX !== 'undefined' && TX.FAC && TX.FAC[k] && TX.FAC[k].leaders;
  const h = L && L.find(l => l.y && G.year >= l.y[0] && G.year <= l.y[1]);
  if (h) return { name: h.name, trait: h.trait || '', por: h.por, born: G.year - 40, hist: 1, to: h.y[1] };
  const kind = { prom: 'prom', flot: 'flot', kup: 'kup', duh: 'duh', kre: 'kre', toy: 'aleut', graj: 'prom', star: 'amer', rab: 'worker', per: 'worker' }[k];
  const seed = G.year * 7 + k.length * 131 + (G.nid || 1);
  const name = (k === 'toy' ? 'тойон ' : '') + nm(kind, seed);
  return { name, trait: pick(['Скупой', 'Гордый', 'Набожный', 'Пьёт', 'Учёный', 'Старожил', 'Помнит обиды']), born: G.year - 30 - Math.floor(rnd() * 20), to: G.year + 12 + Math.floor(rnd() * 15) };
}

/* ================= СОХРАНЕНИЕ ================= */
const SAVE_VER = 3;
function serialize() { const o = Object.assign({}, G); o.seen = Array.from(G.seen).join(''); return JSON.stringify(o); }
function deserialize(str) {
  const o = JSON.parse(str); if (!o || o.v !== SAVE_VER || !o.seen) throw new Error('bad save');
  o.seen = Uint8Array.from(o.seen.split('').map(Number)); G = o; G.news = G.news || []; G.yr = G.yr || {};
  computeOwn(); return G;
}
