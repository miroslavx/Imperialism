'use strict';
/* ================= ЛОГОТИП И ЗНАЧКИ ОФОРМЛЕНИЯ =================
   Буквы заголовка нарисованы по клеткам (9×13, с засечками), увеличены вдвое и отлиты «в золоте»:
   полосы градиента с дизерингом, светлая фаска сверху и слева, тёмная снизу и справа, обводка и тень.
   Раз в несколько секунд по буквам пробегает блик. */
const LOGO = (() => {
  const { cv, R, P, memo, sh } = ART;
  const GL = {
    I: ['#####', '#####', '.###.', '.###.', '.###.', '.###.', '.###.', '.###.', '.###.', '.###.', '.###.', '#####', '#####'],
    M: ['###.....###', '####...####', '####...####', '#####.#####', '###########', '###.###.###', '###.###.###', '###..#..###', '###.....###', '###.....###', '###.....###', '####...####', '####...####'],
    P: ['#######..', '########.', '.###.####', '.###..###', '.###..###', '.###.####', '.#######.', '.######..', '.###.....', '.###.....', '.###.....', '#####....', '#####....'],
    E: ['#########', '#########', '.###...##', '.###....#', '.###.#...', '.#####...', '.#####...', '.###.#...', '.###....#', '.###...##', '.###...##', '#########', '#########'],
    R: ['#######...', '########..', '.###.####.', '.###..###.', '.###..###.', '.###.####.', '.#######..', '.######...', '.###.###..', '.###.####.', '.###..###.', '#####.####', '#####..###'],
    A: ['....###....', '....###....', '...#####...', '...#####...', '..###.###..', '..###.###..', '..##...##..', '.###...###.', '.#########.', '.#########.', '.###...###.', '####...####', '####...####'],
    L: ['#####....', '#####....', '.###.....', '.###.....', '.###.....', '.###.....', '.###.....', '.###.....', '.###....#', '.###...##', '.###...##', '#########', '#########'],
    S: ['..#####.#', '.########', '###...###', '###....##', '####.....', '.######..', '..######.', '....#####', '##....###', '###...###', '###...###', '########.', '#.#####..']
  };
  const BANDS = ['#fff6c0', '#fbe488', '#f4cc58', '#e8b038', '#d49424', '#b87818', '#96580e', '#7a4208'];
  /* маска слова в натуральную величину (1 клетка = z пикселей) */
  function mask(word, z) {
    let w = 0; for (const ch of word) w += (GL[ch] ? GL[ch][0].length : 4) + 1; w -= 1;
    const W = w * z, H = 13 * z, m = new Uint8Array(W * H); let ox = 0;
    for (const ch of word) {
      const g = GL[ch]; if (!g) { ox += 5; continue; }
      for (let j = 0; j < 13; j++) for (let i = 0; i < g[j].length; i++) if (g[j][i] === '#') for (let b = 0; b < z; b++) for (let a = 0; a < z; a++) m[(j * z + b) * W + (ox + i) * z + a] = 1;
      ox += g[0].length + 1;
    }
    return { m, W, H };
  }
  function wordmark(word = 'IMPERIALISM', z = 2) {
    return memo('lg' + word + z, () => {
      const { m, W, H } = mask(word, z), pad = 3, [c, x] = cv(W + pad * 2 + 2, H + pad * 2 + 3);
      const at = (i, j) => i >= 0 && j >= 0 && i < W && j < H && m[j * W + i];
      // тень и обводка
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (at(i, j)) { R(x, pad + i + 2, pad + j + 3, 1, 1, 'rgba(6,4,12,.55)'); }
      for (let j = -1; j <= H; j++) for (let i = -1; i <= W; i++) if (!at(i, j) && (at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1) || at(i - 1, j - 1) || at(i + 1, j + 1) || at(i + 1, j - 1) || at(i - 1, j + 1))) R(x, pad + i, pad + j, 1, 1, '#2a1404');
      // золото: полосы с дизерингом на стыках
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (at(i, j)) {
        const t = j / (H - 1) * (BANDS.length - 1), b = Math.floor(t), fr = t - b;
        let col = BANDS[Math.min(BANDS.length - 1, b + (fr > .5 && ((i + j) & 1) ? 1 : 0))];
        if (!at(i, j - 1) || !at(i - 1, j)) col = '#fffbe0';                 // фаска: свет
        else if (!at(i, j + 1) || !at(i + 1, j)) col = '#5a3206';            // фаска: тень
        else if (!at(i - 1, j - 1)) col = '#fff0a8';
        R(x, pad + i, pad + j, 1, 1, col);
      }
      return c;
    });
  }
  /* блик: наклонная светлая полоса, видна только поверх букв */
  function shine(word, z, f) {
    const { m, W, H } = mask(word, z), period = 96, k = f % period, pos = k / 30 * (W + H) - H;
    if (k > 30) return null;
    const [c, x] = cv(W + 8, H + 9);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { if (!m[j * W + i]) continue; const d = i + j - pos - H / 2; if (d >= 0 && d < 5) R(x, 3 + i, 3 + j, 1, 1, d < 2 || ((i + j) & 1) ? '#ffffff' : '#fff6c0'); }
    return c;
  }
  /* лента с подписью под логотипом */
  function ribbon(text, W) {
    return memo('rb' + text + W, () => {
      const t = ART.text(text, '#fff4d8', '#4a0c08', 8), w = Math.max(W || 0, t.width + 22), [c, x] = cv(w, 15);
      R(x, 6, 2, w - 12, 10, '#a82018'); R(x, 6, 2, w - 12, 1, '#e05040'); R(x, 6, 11, w - 12, 1, '#5a0c08'); R(x, 6, 3, w - 12, 1, '#c83424');
      for (const s of [0, 1]) {                                            // хвосты ленты
        const X = s ? w - 7 : 0, d = s ? 1 : -1;
        for (let j = 0; j < 10; j++) { const cut = Math.abs(j - 4.5) < 2.2 ? 3 - Math.round(Math.abs(j - 4.5)) : 0; R(x, s ? X : X + cut, 5 + j, 7 - cut, 1, '#7a140e'); }
        R(x, s ? X : X + 5, 12, 2, 1, '#3a0604'); P(x, s ? X - 1 : X + 7, 12, '#3a0604'); void d;
      }
      x.drawImage(t, Math.round((w - t.width) / 2), -1);
      return ART.outline(c, '#1a0806');
    });
  }
  /* герб для шапок окон и титула: двуглавый орёл на флаге компании */
  function crest(s = 1) {
    return memo('crest' + s, () => {
      const [c, x] = cv(27, 23);
      const e = typeof ART2 !== 'undefined' && ART2.portrait ? null : null; void e;
      // лавровые ветви
      for (let k = 0; k < 7; k++) { const a = Math.PI * (.62 + k * .11), r = 11; for (const sx of [-1, 1]) { const px = 13 + sx * Math.round(Math.cos(a) * -r), py = 12 + Math.round(Math.sin(a) * r * .9); R(x, px, py, 2, 1, k & 1 ? '#3a7a3a' : '#5aa04a'); P(x, px + (sx > 0 ? 1 : 0), py - 1, '#7ac060'); } }
      // щит с триколором
      R(x, 9, 6, 9, 3, '#f4f4f0'); R(x, 9, 9, 9, 3, '#2848a8'); R(x, 9, 12, 9, 3, '#c82828'); R(x, 10, 15, 7, 1, '#c82828'); R(x, 11, 16, 5, 1, '#a01c1c'); R(x, 12, 17, 3, 1, '#a01c1c'); P(x, 13, 18, '#7a1212');
      R(x, 9, 6, 9, 1, '#ffffff'); R(x, 9, 6, 1, 9, 'rgba(255,255,255,.35)'); R(x, 17, 7, 1, 8, 'rgba(0,0,0,.25)');
      // золотой орёл поверх
      const G1 = '#f8d860', G2 = '#b88018';
      R(x, 13, 7, 1, 7, G1); R(x, 12, 9, 3, 3, G1); P(x, 13, 10, '#c82828');
      for (const sx of [-1, 1]) { P(x, 13 + sx, 6, G1); P(x, 13 + sx * 2, 5, G1); P(x, 13 + sx * 2, 6, G2); R(x, sx > 0 ? 15 : 10, 8, 2, 1, G1); R(x, sx > 0 ? 15 : 9, 9, 3, 1, G2); R(x, sx > 0 ? 15 : 10, 10, 2, 1, G1); P(x, 13 + sx * 2, 13, G2); }
      // корона
      R(x, 12, 2, 3, 2, G1); P(x, 13, 1, '#fff6c0'); P(x, 11, 3, G2); P(x, 15, 3, G2); P(x, 13, 3, '#c82828');
      return ART.outline(c, '#1a0c04');
    });
  }
  /* маленький ромб-розетка для шапок окон */
  function rosette(col = '#f8d860') { return memo('ros' + col, () => { const [c, x] = cv(7, 7); for (let j = 0; j < 7; j++) { const w = 3 - Math.abs(3 - j); R(x, 3 - w, j, w * 2 + 1, 1, j < 3 ? col : sh(col, .7)); } P(x, 3, 3, '#7a1206'); P(x, 2, 2, '#fffbe0'); return ART.outline(c, '#1a0c04'); }); }
  /* значок вкладки браузера */
  function favicon() { try { const src = crest(), [c, x] = cv(32, 32); R(x, 0, 0, 32, 32, '#141c2a'); x.drawImage(src, 0, 0, src.width, src.height, 1, 2, 30, 26); let l = document.querySelector('link[rel=icon]'); if (!l) { l = document.createElement('link'); l.rel = 'icon'; document.head.append(l); } l.href = c.toDataURL(); } catch (e) { /* без значка */ } }
  return { wordmark, shine, ribbon, crest, rosette, favicon, GL };
})();
