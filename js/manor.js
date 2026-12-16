'use strict';
/* ================= ДОМ ПРАВИТЕЛЯ НА КЕКУРЕ =================
   Как дворец в первой "Цивилизации": каждый год с прибылью и порядком выше 60, продлённая привилегия, удачная ревизия,
   договорённость с народом дают одну достройку. Игрок выбирает часть и стиль; смешение стилей - летопись колонии.
   На третьем уровне часть даёт небольшую пользу. */
const MANOR_PARTS = [['main', 'Главный дом', 'доверие Петербурга +3'], ['wingL', 'Канцелярия', 'вторая печать для указов'], ['wingR', 'Гостиная для приёмов', 'аудиенции начинаются на ступень дружелюбнее'], ['gallery', 'Библиотека и кунсткамера', 'открытия приходят на год раньше'], ['garden', 'Сад и огород', 'свежая еда +5'], ['gate', 'Ворота и батарея', 'оборона столицы +'], ['tower', 'Башня с маяком', 'крушений у столицы меньше'], ['pier', 'Пристань правителя', 'посланцы и капитаны приходят чаще']];
const MANOR_STY = [['log', 'Рубленый', 0], ['empire', 'Флотский ампир', 1], ['merch', 'Купеческий сибирский', 2], ['nmod', 'Северный модерн', 4], ['constr', 'Конструктивизм', 6]];
const MANOR_MAX = 3;
const manorTX = (grp, k) => (TX.MANOR && TX.MANOR[grp] && TX.MANOR[grp][k]) || null;
const manorName = (list, k) => { const t = manorTX(list === MANOR_PARTS ? 'parts' : 'styles', k); return (t && (t.n || (typeof t === 'string' ? t : null))) || (list.find(x => x[0] === k) || [k, k])[1]; };
const manorDesc = (list, k) => { const t = manorTX(list === MANOR_PARTS ? 'parts' : 'styles', k); return (t && typeof t === 'object' && t.d) || (list === MANOR_PARTS ? (MANOR_PARTS.find(x => x[0] === k) || [])[2] : '') || ''; };
const manorLvl = () => MANOR_PARTS.reduce((a, [k]) => a + ((G.manor[k] && G.manor[k].lvl) || 0), 0);
function styleOpen(st) { const S0 = MANOR_STY.find(x => x[0] === st); if (!S0) return false; if (st === 'constr') return G.flags.soviet || G.endKey === 'soviet'; if (st === 'empire' && (G.manorStyles || []).includes('empire')) return true; return eraOf(G.year) >= S0[2]; }
function manorWhy(k) {
  const W = (TX.MANOR && TX.MANOR.why) || {};
  if (W[k]) return fmt(W[k]);
  if (k === 'year' && W.profit) return fmt(W.profit);
  if (k.startsWith('ag_') && W.peace) { const q = k.slice(3); return fmt(W.peace, { 'народ': PW[q] ? PW[q].n : q }); }
  if (k.startsWith('ag_')) { const q = k.slice(3); return W.agree ? fmt(W.agree, { 'народ': PW[q] ? PW[q].n : q }) : `Первая договорённость с народом ${PW[q] ? PW[q].n : q}: Правление жалует дому достройку.`; }
  return ({ year: 'Год с прибылью и порядком: Правление жалует дому достройку.', charter: 'Привилегию продлили: Правление дарит дому новое крыло.', audit: 'Ревизоры уехали довольными: Правление благодарит.', final: 'Финальный указ подписан: дом правителя станет его памятником.' })[k] || 'Правление довольно вашей службой.';
}
function manorPic(W, H) {
  const era = eraOf(G.year), eve = G.year % 3 === 0 || G.year >= 1880, M = {};
  for (const [k] of MANOR_PARTS) { const v = G.manor[k]; M[k] = v && v.lvl ? { lvl: v.lvl, style: v.style } : null; }
  if (!M.main) M.main = { lvl: 1, style: 'log' };
  const flag = G.endKey === 'soviet' || G.flags.soviet ? 'red' : G.endKey === 'usterr' ? 'us' : 'rac';
  const c = A2f('manor', M, W, H, era, flag, eve);
  if (c) return c;
  const [cv, x] = ART.cv(W, H); ART.R(x, 0, 0, W, H, '#2a3a4a'); ART.R(x, 0, H * .65, W, H, '#4a4a42'); ART.R(x, W / 2 - 20, H * .4, 40, H * .25, '#8a6a42'); return cv;
}
function openManor() { if (!G) return; S.mn = S.mn || { part: null }; openOv('manor', (o, ov) => { ov.redraw = () => drawManor(o); ov.refit = ov.redraw; drawManor(o); }); }
function manorBuild(k, st) {
  const M = G.manor, cur = (M[k] && M[k].lvl) || 0, nl = Math.min(MANOR_MAX, cur + 1);
  M[k] = { lvl: nl, style: st }; M.pending--;
  G.log.push(`${G.year}: дом на Кекуре - ${manorName(MANOR_PARTS, k).toLowerCase()} (${manorName(MANOR_STY, st).toLowerCase()})`);
  if (nl === 3) { if (k === 'main') trustAdd(3); if (k === 'gate') addMod('def', .2, 'ворота и батарея на Кекуре'); if (k === 'pier') G.flags.pier = 1; music('slavsya'); }
  sfx('build');
}
function drawManor(o) {
  const M = G.manor, V = S.mn; o.innerHTML = '';
  const scr = el('div', 'scr wood manor');
  scr.append(hdr('Дом правителя на Кекуре', `хозяин - ${G.gov ? G.gov.name : 'правитель'}${M.pending ? ' · плотники ждут, что строить' : ''}`, exitBtn()));
  const body = el('div', 'mbody');
  const W = Math.max(160, Math.min(S.VW - 150, 320)), H = Math.round(W * .56);
  const pv = el('div', 'mnpic', pic(manorPic(W, H), W, H, 'mnc'));
  const side = el('div', 'mnside scroll');
  if (M.pending) {
    side.append(el('div', 'pt2', V.part ? `${manorName(MANOR_PARTS, V.part)}: в каком вкусе?` : 'Что достроить'));
    if (!V.part) {
      for (const [k] of MANOR_PARTS) {
        const cur = (M[k] && M[k].lvl) || 0, full = cur >= MANOR_MAX;
        const th = A2f('manorThumb', k, (M[k] && M[k].style) || (M.main && M.main.style) || 'log', Math.min(MANOR_MAX, cur + 1));
        const b = btn('', () => { V.part = k; sfx('page'); drawManor(o); }, 'opt mnb', full, 'Уже достроено до конца');
        if (th) b.append(pic(th, 24, 18)); b.append(el('span', 'on', `${manorName(MANOR_PARTS, k)} ${'■'.repeat(cur)}${'□'.repeat(MANOR_MAX - cur)}`), el('span', 'sub', `когда достроите до конца: ${manorDesc(MANOR_PARTS, k).replace(/^./, c => c.toLowerCase())}`)); side.append(b);
      }
    } else {
      for (const [st] of MANOR_STY) { if (!styleOpen(st)) continue; const b = btn('', () => { manorBuild(V.part, st); V.part = null; drawManor(o); refresh(); }, 'opt mnb'); b.append(el('span', 'on', manorName(MANOR_STY, st))); const d = manorDesc(MANOR_STY, st); if (d) b.append(el('span', 'sub', d)); side.append(b); }
      side.append(btn('Назад', () => { V.part = null; drawManor(o); }, 'sm'));
    }
  } else {
    side.append(el('div', 'pt2', 'Как рос этот дом'));
    if (!M.why.length) side.append(el('div', 'lead', 'Пока это рубленая изба на голой скале, зато с видом на всю гавань.'), el('div', 'note', 'Дом достраивают за заслуги: за прибыльный и спокойный год, за продлённую привилегию, за ревизию без замечаний, за первый договор с народом-соседом. Что и в каком вкусе строить, выбираете вы.'));
    for (const [y, k] of M.why.slice().reverse()) side.append(el('div', 'hrow', el('span', 'hy', String(y)), el('span', 'hn', manorWhy(k).replace(/<[^>]+>/g, ''))));
    side.append(el('div', 'pt2', 'Части'));
    for (const [k] of MANOR_PARTS) { const v = M[k]; if (v && v.lvl) side.append(el('div', v.lvl >= 3 ? 'good' : 'dim', `${manorName(MANOR_PARTS, k)}: ${manorName(MANOR_STY, v.style)} ${'■'.repeat(v.lvl)}${v.lvl >= 3 ? ` - ${manorDesc(MANOR_PARTS, k)}` : ''}`)); }
  }
  body.append(pv, side); scr.append(body); o.append(scr);
}
