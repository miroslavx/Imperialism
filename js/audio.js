'use strict';
/*
 * Процедурный звук и музыка "Imperialism: Русская Америка 1799-1930".
 * Только Web Audio API, без файлов. Ретро-FM (AdLib) + тембры Русской Америки: гусли (с 1880-х
 * балалайка), колокола, звонцы и низкий благовест, флотский барабан (с 1867 - малый барабан
 * оркестра), рожок, жалейка, боцманская дудка, гармонь (с 1850-х), церковный хор без слов.
 * Клавесин, фортепиано, медь и скрипка остаются: салон офицеров, военный оркестр, пристань.
 * Мелодии - собственные чиптюн-аранжировки общественного достояния ("Гром победы, раздавайся!",
 * "Коль славен", "Боже, Царя храни!", "Славься", "Эй, ухнем", "Варшавянка", "Смело, товарищи,
 * в ногу", "Рабочая марсельеза", "Интернационал") и собственные темы. "Прощание славянки" не берём.
 * Сцены с народами Аляски звучат только природой и бытом селения: волны, ветер, вёсла, тихие
 * деревянные духовые; никаких имитаций песен и барабанов.
 *
 * AUDIO.unlock()            - по любому жесту пользователя (можно звать сколько угодно)
 * AUDIO.sfx(name, {vol, path}) - разовый звук (stamp/treaty/win с opt.path - аккорд и мотив пути)
 * AUDIO.music(track, opt)   - петля с кроссфейдом; music(null) - тишина; тот же трек - без перезапуска
 *                             opt.mood: 'warm' | 'cold' (аудиенции), opt.path (map в эпоху 6, final),
 *                             opt.tier: 1..5 (peter; по умолчанию - от эпохи)
 * AUDIO.setSfx(b), setMusic(b), sfxOn, musicOn
 * AUDIO.setEra(0..6)        - эпоха оформления; трек, зависящий от эпохи, сменится с кроссфейдом
 * AUDIO.setPath(p)          - текущий путь (sov, white, dom, free, auto, corp или K…R) для карты 1920-х
 * AUDIO.setVol(mus, sfx)    - регуляторы 0..1 (по умолчанию 0.5 и 1: музыка вчетверо тише звуков);
 *                             AUDIO.vol -> { mus, sfx }
 * AUDIO.talk(por, i)        - голосок реплик: тембр по ключу портрета
 * AUDIO.tracks, AUDIO.sounds - списки имён (для меню и тестов)
 * Ни одно исключение наружу не выходит; без AudioContext всё - пустые вызовы.
 */
const AUDIO = (() => {
  const W = typeof window !== 'undefined' ? window : {};
  const AC = W.AudioContext || W.webkitAudioContext;
  const MUS_MAX = 0.14, SFX_MAX = 0.28, Z = 0.0001, XF = 1.2;
  let ctx = null, musBus = null, sfxBus = null, NZ = null, BR = null, CR = null;
  const st = { sfx: true, mus: true, era: 0, path: '', vm: 0.5, vs: 1, want: null, cur: null, hid: false, talkT: 0, timer: 0 };
  const players = [];
  const KS = new Map();
  const rnd = Math.random;
  const noop = () => { };
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  const nq = f => Math.min(f, ctx.sampleRate * 0.45);
  const hash = s => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const quiet = p => { try { if (p && p.catch) p.catch(noop); } catch (e) { /* нет */ } };
  /* ошибки не выходят наружу; для отладки их можно собрать в window.__audioErr = [] */
  const oops = e => { try { if (W.__audioErr && W.__audioErr.push) W.__audioErr.push(String(e && e.stack || e)); } catch (e2) { /* нет */ } };
  const musGain = () => MUS_MAX * st.vm, sfxGain = () => (st.sfx ? SFX_MAX * st.vs : 0);

  /* ---------- узлы: группа отключается, когда закончился её последний источник ---------- */
  function grp() {
    const ns = []; let live = 0;
    const kill = () => { if (--live > 0) return; for (const x of ns) { try { x.disconnect(); } catch (e) { /* уже */ } } ns.length = 0; };
    return { n(x) { ns.push(x); return x; }, s(x) { ns.push(x); live++; x.onended = kill; return x; } };
  }
  function gain(G, v) { const g = G.n(ctx.createGain()); g.gain.value = v; return g; }
  function filt(G, type, f, q) { const b = G.n(ctx.createBiquadFilter()); b.type = type; b.frequency.value = nq(f); if (q != null) b.Q.value = q; return b; }
  function osc(G, type, f, t0, t1) { const o = G.s(ctx.createOscillator()); o.type = type; o.frequency.setValueAtTime(nq(f), t0); o.start(t0); o.stop(t1); return o; }
  /* шум: kind - false белый, true коричневый, 'cr' - треск пластинки / костра */
  function noise(G, t0, t1, kind) { const s = G.s(ctx.createBufferSource()); s.buffer = kind === 'cr' ? CR : kind ? BR : NZ; s.loop = true; s.start(t0, rnd() * 1.5); s.stop(t1); return s; }
  /* атака -> экспоненциальный спад */
  function ad(p, t, a, v, d) { p.setValueAtTime(Z, t); p.linearRampToValueAtTime(v, t + a); p.exponentialRampToValueAtTime(Z, t + a + d); }
  /* атака -> удержание -> затухание */
  function ar(p, t, a, v, dur, r) { p.setValueAtTime(Z, t); p.linearRampToValueAtTime(v, t + a); p.setTargetAtTime(Z, t + Math.max(dur, a), r / 3); }

  function mkNoise(c) {
    if (NZ) return;
    const sr = c.sampleRate, n = sr * 2;
    NZ = c.createBuffer(1, n, sr); const d = NZ.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = rnd() * 2 - 1;
    BR = c.createBuffer(1, n * 2, sr); const b = BR.getChannelData(0); let x = 0;
    for (let i = 0; i < n * 2; i++) { x = (x + 0.02 * (rnd() * 2 - 1)) / 1.02; b[i] = x * 3.5; }
    const dx = b[n * 2 - 1] - b[0]; for (let i = 0; i < n * 2; i++) b[i] -= dx * i / (n * 2 - 1);
    /* треск: редкие щелчки разной силы на тихом шипении */
    CR = c.createBuffer(1, n * 1.5, sr); const r = CR.getChannelData(0), L = r.length;
    for (let i = 0; i < L; i++) r[i] = (rnd() * 2 - 1) * 0.03;
    for (let k = 0; k < 110; k++) {
      const p = (rnd() * (L - 64)) | 0, a = (rnd() < 0.12 ? 0.95 : 0.2 + rnd() * 0.4) * (rnd() < 0.5 ? -1 : 1), w = 2 + rnd() * 5;
      for (let j = 0; j < 60; j++) r[p + j] += a * Math.exp(-j / w) * (j & 1 ? -0.55 : 1);
    }
  }

  /* ---------- Карплус-Стронг: гусли (звонкие металлические струны, долгий звон), басовые струны
     гуслей, балалайка (короткая, яркая). Буферы считаются один раз на высоту ---------- */
  const KSP = {
    gusli: { len: 2.2, lp: 0.6, t60: 2.6, S: 0.5, buzz: 0, pos: 0.1 },
    gusliB: { len: 2.6, lp: 0.42, t60: 3.2, S: 0.5, buzz: 0, pos: 0.14 },
    balal: { len: 0.8, lp: 0.92, t60: 0.5, S: 0.52, buzz: 0.05, pos: 0.23 },
  };
  function ksBuf(kind, m) {
    const key = kind + ':' + Math.round(m * 4);
    let k = KS.get(key); if (k) return k;
    const P = KSP[kind], sr = 22050, f = mtof(m);
    const n = (sr * P.len * clamp(Math.pow(260 / f, 0.25), 0.7, 1.3)) | 0;
    const N = Math.max(2, Math.floor(sr / f - (1 - P.S))), fa = sr / (N + 1 - P.S);
    const b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0), ex = new Float32Array(N);
    let lp = 0, mean = 0;
    for (let i = 0; i < N; i++) { lp += P.lp * ((rnd() * 2 - 1) - lp); ex[i] = lp; mean += lp; }
    mean /= N;
    const pz = Math.max(1, Math.round(N * P.pos));
    for (let i = 0; i < N && i < n; i++) d[i] = (ex[i] - mean) - (i >= pz ? (ex[i - pz] - mean) * 0.8 : 0);
    const t60 = P.t60 * clamp(Math.pow(220 / f, 0.35), 0.5, 1.8), rho = Math.pow(0.001, 1 / (f * t60));
    for (let i = N; i < n; i++) d[i] = rho * (P.S * d[i - N] + (1 - P.S) * (i > N ? d[i - N - 1] : 0));
    if (P.buzz) for (let i = 0; i < n; i++) { const y = d[i]; d[i] = y * (1 - P.buzz) + P.buzz * Math.tanh(4 * y) * 0.5; }
    let pk = 0; for (let i = 0; i < n; i++) { const a = Math.abs(d[i]); if (a > pk) pk = a; }
    const sc = pk > 0 ? 0.8 / pk : 1, fd = Math.min(n, 400);
    for (let i = 0; i < n; i++) d[i] *= sc * (i > n - fd ? (n - i) / fd : 1);
    k = { b, r: f / fa }; KS.set(key, k); return k;
  }
  function pluck(kind, t, m, vol, o) {
    if (!(vol > 0)) return;
    const k = ksBuf(kind, m), G = grp(), s = G.s(ctx.createBufferSource());
    s.buffer = k.b; s.playbackRate.value = k.r * (1 + (rnd() - 0.5) * 0.003);
    s.connect(gain(G, vol)).connect(o); s.start(t);
  }
  /* гусли: низкие струны - мягче и дольше; strum - глиссандо по струнам снизу вверх */
  function gusli(t, m, vol, o) { pluck(m < 52 ? 'gusliB' : 'gusli', t, m, vol, o); }
  function strum(t, ms, vol, o, sp = 0.024) { const k = Math.max(1, ms.length - 1); ms.forEach((m, i) => gusli(t + i * sp, m, vol * (0.7 + 0.3 * i / k), o)); }
  /* балалайка: тремоло на долгих нотах */
  function balal(t, m, dur, vol, o) {
    pluck('balal', t, m, vol, o);
    if (dur > 0.32) { const k = Math.min(18, (dur / 0.07) | 0); for (let j = 1; j < k; j++) pluck('balal', t + j * 0.07, m, vol * (j & 1 ? 0.42 : 0.58), o); }
  }

  /* ---------- инструменты ---------- */
  /* мягкая деревянная флейта (тихие деревянные духовые) */
  function flute(t, m, dur, vol, o, br = 0.12, scoop = 0) {
    if (!(vol > 0)) return;
    const f = mtof(m), G = grp(), a = Math.min(0.06, dur * 0.4), r = 0.09, T = t + Math.max(dur, a) + r * 2.5;
    const s = osc(G, 'triangle', scoop ? f * 0.96 : f, t, T); if (scoop) s.frequency.linearRampToValueAtTime(f, t + 0.07);
    const g = gain(G, 0); ar(g.gain, t, a, vol, dur, r); s.connect(g).connect(o);
    if (dur > 0.28) {
      const l = osc(G, 'sine', 4.8 + rnd(), t, T), lg = gain(G, 0);
      lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.008, t + Math.min(0.45, dur)); l.connect(lg).connect(s.frequency);
    }
    if (br > 0) {
      const n = noise(G, t, T), bp = filt(G, 'bandpass', Math.min(f * 2, 7000), 1.2), gn = gain(G, 0);
      gn.gain.setValueAtTime(Z, t); gn.gain.linearRampToValueAtTime(vol * br * 3, t + a * 0.6 + 0.001);
      gn.gain.linearRampToValueAtTime(vol * br, t + a * 2 + 0.002); gn.gain.setTargetAtTime(Z, t + Math.max(dur, a * 2 + 0.002), r / 3);
      n.connect(bp).connect(gn).connect(o);
    }
  }
  /* рожок (kind 0) и жалейка (kind 1): FM с малым индексом; жалейка - гнусавее, с формантой */
  function rozhok(t, m, dur, vol, o, kind = 0) {
    if (!(vol > 0)) return;
    const f = mtof(m), G = grp(), a = Math.min(0.045, dur * 0.4), r = 0.08, h = Math.max(dur, a), T = t + h + r * 3;
    const c = osc(G, kind ? 'sine' : 'triangle', f * 0.965, t, T); c.frequency.exponentialRampToValueAtTime(nq(f), t + 0.045);
    const rt = kind ? 2 : 1, md = osc(G, 'sine', f * rt, t, T), mg = gain(G, 0);
    mg.gain.setValueAtTime((kind ? 1.5 : 0.9) * f * rt, t); mg.gain.linearRampToValueAtTime((kind ? 1.0 : 0.4) * f * rt, t + h);
    md.connect(mg).connect(c.frequency);
    if (dur > 0.3) {
      const l = osc(G, 'sine', 5.2 + rnd() * 0.6, t, T), lg = gain(G, 0);
      lg.gain.setValueAtTime(0, t + 0.1); lg.gain.linearRampToValueAtTime(f * 0.007, t + Math.min(0.5, dur)); l.connect(lg).connect(c.frequency);
    }
    const g = gain(G, 0); ar(g.gain, t, a, vol, dur, r);
    if (kind) { const pk = filt(G, 'peaking', 1500, 1.3); pk.gain.value = 9; c.connect(pk).connect(g).connect(o); } else c.connect(g).connect(o);
    const n = noise(G, t, t + 0.09), bp = filt(G, 'bandpass', Math.min(f * 3, 6000), 1.5), gn = gain(G, 0);
    ad(gn.gain, t, 0.006, vol * 0.25, 0.05); n.connect(bp).connect(gn).connect(o);
  }
  /* боцманская дудка: свист вверх, трель, спад */
  function dudka(t, vol, o, d = 1.1, f0 = 1750) {
    const G = grp(), T = t + d + 0.25, s = osc(G, 'sine', f0, t, T), fr = s.frequency;
    fr.exponentialRampToValueAtTime(f0 * 1.5, t + 0.22); fr.setValueAtTime(f0 * 1.5, t + d * 0.72); fr.exponentialRampToValueAtTime(f0 * 1.08, t + d);
    const l = osc(G, 'square', 13, t, T), lg = gain(G, 0);
    lg.gain.setValueAtTime(0, t); lg.gain.setValueAtTime(f0 * 0.05, t + 0.26); lg.gain.setValueAtTime(0, t + d * 0.72); l.connect(lg).connect(fr);
    const g = gain(G, 0); ar(g.gain, t, 0.03, vol, d, 0.06); s.connect(g).connect(o);
    nburst(t, d, vol * 0.06, o, 'bandpass', f0 * 1.5, 0, 2, 0.02);
  }
  /* гармонь: две пилы с расстройкой (тремоло "в два голоса") + суббас, фильтр, мягкая атака меха */
  function garmon(t, m, dur, vol, o, br = 1) {
    if (!(vol > 0)) return;
    const f = mtof(m), G = grp(), h = Math.max(dur, 0.05), T = t + h + 0.3;
    const a = osc(G, 'sawtooth', f * 0.9962, t, T), b = osc(G, 'sawtooth', f * 1.0038, t, T), c = osc(G, 'square', f / 2, t, T), gc = gain(G, 0.1);
    const lp = filt(G, 'lowpass', Math.min(f * 4.5 * br, 5200), 0.9), pk = filt(G, 'peaking', 1300, 1.4); pk.gain.value = 4;
    const g = gain(G, 0), p = g.gain;
    p.setValueAtTime(Z, t); p.linearRampToValueAtTime(vol, t + 0.025); p.setTargetAtTime(vol * 0.85, t + 0.025, 0.1); p.setTargetAtTime(Z, t + h, 0.04);
    a.connect(lp); b.connect(lp); c.connect(gc).connect(lp); lp.connect(pk).connect(g).connect(o);
  }
  function gchord(t, ms, dur, vol, o) { for (const m of ms) garmon(t, m, dur, vol, o, 0.6); }
  /* церковный хор без слов: мягкий FM-пэд, унисон двух голосов с расстройкой, форманта "а" */
  function choir(t, m, dur, vol, o, at = 0.35) {
    if (!(vol > 0)) return;
    const f = mtof(m), G = grp(), h = Math.max(dur, at), r = 0.5, T = t + h + r * 2.5;
    const g = gain(G, 0); ar(g.gain, t, at, vol, dur, r);
    const f1 = filt(G, 'bandpass', 760, 3), f2 = filt(G, 'bandpass', 1150, 4.5), dry = filt(G, 'lowpass', 1400, 0.5);
    const g1 = gain(G, 1.7), g2 = gain(G, 1.0), gd = gain(G, 0.3);
    const l = osc(G, 'sine', 4.6 + rnd() * 0.8, t, T), lg = gain(G, 0);
    lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.005, t + Math.min(0.8, h)); l.connect(lg);
    for (const dt of [0.996, 1.004]) {
      const c = osc(G, 'sine', f * dt, t, T), md = osc(G, 'sine', f * dt, t, T), mg = gain(G, 0);
      mg.gain.setValueAtTime(1.2 * f, t); mg.gain.linearRampToValueAtTime(2.3 * f, t + at); mg.gain.linearRampToValueAtTime(1.8 * f, t + h);
      md.connect(mg).connect(c.frequency); lg.connect(c.frequency);
      c.connect(f1); c.connect(f2); c.connect(dry);
    }
    f1.connect(g1).connect(g); f2.connect(g2).connect(g); dry.connect(gd).connect(g); g.connect(o);
  }
  function harpsi(t, m, vol, o) {
    if (!(vol > 0)) return;
    const f = mtof(m), G = grp(), d = clamp(0.9 * Math.pow(262 / f, 0.5), 0.3, 1.5), T = t + d + 0.05;
    const a = osc(G, 'sawtooth', f, t, T), b = osc(G, 'square', f * 2.003, t, T), gb = gain(G, 0.18);
    const lp = filt(G, 'lowpass', f * 14, 0.7); lp.frequency.setValueAtTime(nq(Math.min(f * 14, 9000)), t); lp.frequency.exponentialRampToValueAtTime(Math.max(f * 2.5, 500), t + d);
    const g = gain(G, 0); ad(g.gain, t, 0.002, vol, d);
    a.connect(lp); b.connect(gb).connect(lp); lp.connect(g).connect(o);
  }
  function piano(t, m, dur, vol, o) {
    if (!(vol > 0)) return;
    const f = mtof(m), G = grp(), dk = clamp(2.2 * Math.pow(262 / f, 0.6), 0.5, 4), rel = Math.max(dur, 0.16), T = t + rel + 0.45;
    const a = osc(G, 'triangle', f * 0.9994, t, T), b = osc(G, 'triangle', f * 1.0006, t, T);
    const lp = filt(G, 'lowpass', f * 8, 0.5); lp.frequency.setValueAtTime(nq(Math.min(f * 8, 10000)), t); lp.frequency.exponentialRampToValueAtTime(Math.max(f * 2, 300), t + dk);
    const g = gain(G, 0), p = g.gain;
    p.setValueAtTime(Z, t); p.linearRampToValueAtTime(vol, t + 0.004); p.setTargetAtTime(vol * 0.3, t + 0.004, 0.08);
    p.setTargetAtTime(Z, t + 0.15, dk / 4); p.setTargetAtTime(Z, t + rel, 0.07);
    a.connect(lp); b.connect(lp); lp.connect(g).connect(o);
  }
  function brass(t, m, dur, vol, o, br = 1) {
    if (!(vol > 0)) return;
    const f = mtof(m), G = grp(), h = Math.max(dur, 0.06), T = t + h + 0.4, fc = nq(Math.min(f * 6 * br, 7000));
    const a = osc(G, 'sawtooth', f * 0.985, t, T), b = osc(G, 'sawtooth', f * 0.99, t, T);
    a.frequency.linearRampToValueAtTime(f * 0.998, t + 0.04); b.frequency.linearRampToValueAtTime(f * 1.003, t + 0.04);
    const lp = filt(G, 'lowpass', f, 1.6);
    lp.frequency.setValueAtTime(nq(f), t); lp.frequency.linearRampToValueAtTime(fc, t + 0.05); lp.frequency.setTargetAtTime(fc * 0.55, t + 0.05, 0.15); lp.frequency.setTargetAtTime(nq(f), t + h, 0.05);
    const g = gain(G, 0), p = g.gain;
    p.setValueAtTime(Z, t); p.linearRampToValueAtTime(vol, t + 0.03); p.setTargetAtTime(vol * 0.75, t + 0.03, 0.1); p.setTargetAtTime(Z, t + h, 0.05);
    a.connect(lp); b.connect(lp); lp.connect(g).connect(o);
  }
  function violin(t, m, dur, vol, o) {
    if (!(vol > 0)) return;
    const f = mtof(m), G = grp(), T = t + dur + 0.5;
    const a = osc(G, 'sawtooth', f, t, T), l = osc(G, 'sine', 5.6, t, T), lg = gain(G, 0);
    lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.006, t + Math.min(0.35, dur)); l.connect(lg).connect(a.frequency);
    const lp = filt(G, 'lowpass', Math.min(f * 5, 6000), 0.8), pk = filt(G, 'peaking', 2800, 1.5); pk.gain.value = 5;
    const g = gain(G, 0); ar(g.gain, t, Math.min(0.09, dur * 0.5), vol, dur, 0.15);
    a.connect(lp).connect(pk).connect(g).connect(o);
  }
  /* 2-операторный FM (AdLib): индекс модуляции меняется со временем */
  function fm(t, m, dur, vol, o, ratio = 1, i0 = 1.5, i1 = 0.5, a = 0.25, r = 0.6) {
    if (!(vol > 0)) return;
    const f = mtof(m), G = grp(), h = Math.max(dur, a), T = t + h + r * 2;
    const c = osc(G, 'sine', f, t, T), md = osc(G, 'sine', f * ratio, t, T), mg = gain(G, 0);
    mg.gain.setValueAtTime(i0 * f * ratio, t); mg.gain.linearRampToValueAtTime(i1 * f * ratio, t + h);
    const g = gain(G, 0); ar(g.gain, t, a, vol, dur, r);
    md.connect(mg).connect(c.frequency); c.connect(g).connect(o);
  }
  function fmBell(t, m, vol, o, d = 1.2, ratio = 3.5, idx = 1.6) {
    if (!(vol > 0)) return;
    const f = mtof(m), G = grp(), T = t + d + 0.1;
    const c = osc(G, 'sine', f, t, T), md = osc(G, 'sine', f * ratio, t, T), mg = gain(G, 0);
    mg.gain.setValueAtTime(idx * f * ratio, t); mg.gain.exponentialRampToValueAtTime(0.05 * f * ratio + 1, t + d);
    const g = gain(G, 0); ad(g.gain, t, 0.002, vol, d);
    md.connect(mg).connect(c.frequency); c.connect(g).connect(o);
  }
  function thud(t, f0, f1, d, vol, o) {
    if (!(vol > 0)) return;
    const G = grp(), a = osc(G, 'sine', f0, t, t + d + 0.05), g = gain(G, 0);
    a.frequency.exponentialRampToValueAtTime(f1, t + d * 0.6); ad(g.gain, t, 0.002, vol, d); a.connect(g).connect(o);
  }
  function nburst(t, d, vol, o, type, f0, f1, q = 1, a = 0.002, kind = false) {
    if (!(vol > 0)) return;
    const G = grp(), n = noise(G, t, t + a + d + 0.03, kind), b = filt(G, type, f0, q), g = gain(G, 0);
    if (f1 && f1 !== f0) { b.frequency.setValueAtTime(nq(f0), t); b.frequency.exponentialRampToValueAtTime(nq(f1), t + a + d); }
    ad(g.gain, t, a, vol, d); n.connect(b).connect(g).connect(o);
  }
  function knock(t, f, d, vol, o, nf = 2000) {
    if (!(vol > 0)) return;
    const G = grp(), a = osc(G, 'triangle', f * 1.5, t, t + d + 0.03), g = gain(G, 0);
    a.frequency.exponentialRampToValueAtTime(f, t + 0.012); ad(g.gain, t, 0.001, vol, d); a.connect(g).connect(o);
    nburst(t, 0.012, vol * 0.35, o, 'bandpass', nf, 0, 1.5, 0.0005);
  }
  function clink(t, f, vol, o, dk = 0.12) {
    if (!(vol > 0)) return;
    const G = grp(), a = osc(G, 'sine', f, t, t + dk + 0.02), ga = gain(G, 0);
    ad(ga.gain, t, 0.0008, vol, dk); a.connect(ga).connect(o);
    if (f * 2.71 < ctx.sampleRate * 0.45) { const b = osc(G, 'sine', f * 2.71, t, t + dk * 0.5 + 0.02), gb = gain(G, 0); ad(gb.gain, t, 0.0005, vol * 0.5, dk * 0.4); b.connect(gb).connect(o); }
  }
  /* флотский барабан (до 1867: верёвочное натяжение, глуше, дольше) / малый барабан оркестра (суше, ярче).
     k: s - удар, g - призрак, f - форшлаг+удар, B - большой барабан, c - тарелка, r - по ободу */
  function drm(t, k, vol, o) {
    if (!(vol > 0)) return;
    const orch = st.era >= 3;
    if (k === 'B') { thud(t, 92, 46, 0.38, vol, o); nburst(t, 0.06, vol * 0.22, o, 'lowpass', 700, 0, 0.7, 0.001); return; }
    if (k === 'c') { nburst(t, 0.9, vol * 0.3, o, 'highpass', 6500, 0, 0.6, 0.001); nburst(t, 0.22, vol * 0.18, o, 'bandpass', 4200, 0, 1.5, 0.001); return; }
    if (k === 'r') { knock(t, 900, 0.03, vol * 0.45, o, 3500); return; }
    if (k === 'f') { drm(t, 'g', vol * 0.7, o); t += 0.035; }
    const v = k === 'g' ? vol * 0.3 : vol, G = grp();
    const n = noise(G, t, t + 0.32), bp = filt(G, orch ? 'highpass' : 'bandpass', orch ? 2000 : 1500, orch ? 0.7 : 0.8), g = gain(G, 0);
    ad(g.gain, t, 0.001, v * (orch ? 0.85 : 0.75), orch ? 0.11 : 0.2); n.connect(bp).connect(g).connect(o);
    const b = osc(G, 'triangle', orch ? 330 : 230, t, t + 0.16), gb = gain(G, 0); b.frequency.exponentialRampToValueAtTime(orch ? 190 : 115, t + 0.05);
    ad(gb.gain, t, 0.001, v * (orch ? 0.45 : 0.7), orch ? 0.05 : 0.09); b.connect(gb).connect(o);
  }
  /* дробь: один источник шума, огибающая из ударов */
  function roll(t, dur, v0, v1, o) {
    v0 = Math.max(v0, 0.002); v1 = Math.max(v1, 0.002);
    const G = grp(), n = noise(G, t, t + dur + 0.2), bp = filt(G, 'bandpass', st.era >= 3 ? 3000 : 2000, 0.7), g = gain(G, 0), p = g.gain;
    const k = Math.max(1, Math.round(dur / 0.045)), st2 = dur / k;
    p.setValueAtTime(Z, t);
    for (let i = 0; i < k; i++) { const tt = t + i * st2, v = (v0 + (v1 - v0) * i / k) * (i & 1 ? 0.7 : 1); p.setValueAtTime(v, tt); p.exponentialRampToValueAtTime(v * 0.2, tt + st2 * 0.95); }
    p.setValueAtTime(v1, t + dur); p.exponentialRampToValueAtTime(Z, t + dur + 0.15);
    n.connect(bp).connect(g).connect(o);
  }
  /* колокола: обычный спектр (звонцы, средние) и богатый низкий (благовест) */
  const BELLP = [[0.5, 0.35, 1], [1, 1, 0.75], [1.19, 0.5, 0.5], [1.5, 0.3, 0.4], [2, 0.28, 0.3], [2.66, 0.15, 0.2], [3.2, 0.1, 0.12]];
  const BELLB = [[0.5, 0.5, 1], [1, 1, 0.8], [1.19, 0.6, 0.6], [1.5, 0.4, 0.5], [2, 0.5, 0.45], [2.51, 0.3, 0.3], [2.66, 0.3, 0.3], [3.01, 0.2, 0.25], [4.1, 0.15, 0.18], [5.4, 0.1, 0.12], [6.8, 0.07, 0.08]];
  function bellTone(t, f, d, vol, o, P = BELLP) {
    if (!(vol > 0)) return;
    const G = grp();
    for (const [r, a, k] of P) {
      const fr = f * r; if (fr > ctx.sampleRate * 0.45) continue;
      const s = osc(G, 'sine', fr * (1 + (rnd() - 0.5) * 0.002), t, t + d * k + 0.05), g = gain(G, 0);
      ad(g.gain, t, 0.002, vol * a, d * k); s.connect(g).connect(o);
    }
    nburst(t, 0.02, vol * 0.3, o, 'bandpass', Math.min(f * 4, 5000), 0, 2, 0.0005);
  }
  /* благовест: большой колокол, удар языка и долгий гул */
  function blago(t, vol, o, f = 73.4, d = 7) {
    bellTone(t, f, d, vol, o, BELLB);
    thud(t, f * 2.2, f, 0.5, vol * 0.5, o);
    nburst(t, 0.06, vol * 0.3, o, 'bandpass', 1100, 500, 1, 0.001);
  }
  /* паровой свисток / пароходный гудок: расстроенные синусы с глиссандо */
  function whistle(t, dur, vol, o, f = 466) {
    const G = grp(), T = t + dur + 0.45, g = gain(G, 0), p = g.gain;
    p.setValueAtTime(Z, t); p.linearRampToValueAtTime(vol, t + 0.12); p.setValueAtTime(vol, t + dur); p.linearRampToValueAtTime(Z, t + dur + 0.35);
    for (const [r, a] of [[1, 1], [1.006, 0.8], [1.26, 0.5]]) {
      const s = osc(G, 'sine', f * r * 0.86, t, T), ga = gain(G, a);
      s.frequency.exponentialRampToValueAtTime(f * r, t + 0.18); s.frequency.setValueAtTime(f * r, t + dur); s.frequency.exponentialRampToValueAtTime(f * r * 0.9, t + dur + 0.35);
      s.connect(ga).connect(g);
    }
    const n = noise(G, t, T), bp = filt(G, 'bandpass', f * 2.2, 3), gn = gain(G, 0);
    ar(gn.gain, t, 0.08, vol * 0.5, dur, 0.3); n.connect(bp).connect(gn).connect(o);
    g.connect(o);
  }
  /* телеграфный ключ: щелчок на нажатие, "клак" на отпускание */
  function tele(t, code, vol, o) {
    const G = grp(), n = noise(G, t, t + code.length * 0.32 + 0.2), bp = filt(G, 'bandpass', 2200, 2.5), g = gain(G, 0), p = g.gain;
    p.setValueAtTime(Z, t); let tt = t;
    for (const ch of code) {
      if (ch === ' ') { tt += 0.15; continue; }
      const d = ch === '-' ? 0.18 : 0.06;
      p.setValueAtTime(vol, tt); p.exponentialRampToValueAtTime(Z, tt + 0.012);
      p.setValueAtTime(vol * 0.55, tt + d); p.exponentialRampToValueAtTime(Z, tt + d + 0.01);
      tt += d + 0.07;
    }
    n.connect(bp).connect(g).connect(o);
  }
  /* морзянка в эфире: тон */
  function beeps(t, code, vol, o, f = 760) {
    const G = grp(), s = osc(G, 'sine', f, t, t + code.length * 0.2 + 0.2), g = gain(G, 0), p = g.gain;
    p.setValueAtTime(Z, t); let tt = t;
    for (const ch of code) {
      if (ch === ' ') { tt += 0.12; continue; }
      const d = ch === '-' ? 0.15 : 0.05;
      p.setValueAtTime(Z, tt); p.linearRampToValueAtTime(vol, tt + 0.005); p.setValueAtTime(vol, tt + d); p.linearRampToValueAtTime(Z, tt + d + 0.005);
      tt += d + 0.05;
    }
    s.connect(g).connect(o);
  }
  function gull(t, vol, o) {
    const k = 2 + (rnd() * 3 | 0), G = grp(), s = osc(G, 'sawtooth', 1400, t, t + k * 0.6 + 0.1), bp = filt(G, 'bandpass', 2400, 2), g = gain(G, 0), p = g.gain;
    p.setValueAtTime(Z, t); let tt = t;
    for (let i = 0; i < k; i++) {
      const d = i ? 0.22 : 0.34, f = 1500 + rnd() * 400;
      s.frequency.setValueAtTime(f * 0.8, tt); s.frequency.linearRampToValueAtTime(f * 1.5, tt + 0.05); s.frequency.exponentialRampToValueAtTime(f * 0.85, tt + d);
      p.setValueAtTime(Z, tt); p.linearRampToValueAtTime(vol, tt + 0.03); p.linearRampToValueAtTime(vol * 0.5, tt + d * 0.8); p.linearRampToValueAtTime(Z, tt + d);
      tt += d + 0.08 + rnd() * 0.1;
    }
    s.connect(bp).connect(g).connect(o);
  }
  /* волна: коричневый шум, накат и откат */
  function swell(t, d, vol, o, f = 500, type = 'lowpass') {
    const G = grp(), n = noise(G, t, t + d + 0.1, true), lp = filt(G, type, f, 0.6), g = gain(G, 0), p = g.gain;
    p.setValueAtTime(Z, t); p.linearRampToValueAtTime(vol, t + d * 0.45); p.linearRampToValueAtTime(vol * 0.7, t + d * 0.7); p.linearRampToValueAtTime(Z, t + d);
    n.connect(lp).connect(g).connect(o);
  }
  /* ветер: полосовой шум с блуждающей частотой и порывами */
  function wind(t, d, vol, o, f = 520, q = 3) {
    if (!(vol > 0)) return;
    const G = grp(), n = noise(G, t, t + d + 0.1), bp = filt(G, 'bandpass', f, q), g = gain(G, 0), p = g.gain, bf = bp.frequency;
    const k = Math.max(2, Math.ceil(d / 1.3));
    p.setValueAtTime(Z, t); bf.setValueAtTime(nq(f), t);
    for (let i = 1; i <= k; i++) {
      const tt = t + d * i / k;
      if (i < k) p.linearRampToValueAtTime(vol * (0.35 + rnd() * 0.65), tt); else p.linearRampToValueAtTime(Z, tt);
      bf.exponentialRampToValueAtTime(nq(f * (0.6 + rnd() * 0.9)), tt);
    }
    n.connect(bp).connect(g).connect(o);
    swell(t, d, vol * 0.5, o, 260);
  }
  /* капля / всплеск у борта */
  function drop(t, vol, o) {
    const G = grp(), f = 700 + rnd() * 700, s = osc(G, 'sine', f, t, t + 0.12), g = gain(G, 0);
    s.frequency.exponentialRampToValueAtTime(f * 2, t + 0.05); ad(g.gain, t, 0.003, vol, 0.06); s.connect(g).connect(o);
  }
  /* весло: свист лопасти в воздухе, гребок, капли */
  function oar(t, vol, o) {
    nburst(t, 0.2, vol * 0.25, o, 'bandpass', 2200, 1100, 1.2, 0.08);
    nburst(t + 0.25, 0.4, vol, o, 'bandpass', 800, 300, 0.9, 0.02, true);
    nburst(t + 0.25, 0.25, vol * 0.35, o, 'highpass', 3000, 0, 0.7, 0.01);
    for (let i = 0; i < 2; i++) if (rnd() < 0.7) drop(t + 0.75 + i * 0.14 + rnd() * 0.1, vol * 0.25, o);
  }
  /* треск: костёр или граммофонная игла */
  function crackle(t, d, vol, o, f = 1200) {
    if (!(vol > 0)) return;
    const G = grp(), n = noise(G, t, t + d + 0.1, 'cr'), hp = filt(G, 'highpass', f, 0.6), g = gain(G, 0), p = g.gain;
    p.setValueAtTime(Z, t); p.linearRampToValueAtTime(vol, t + 0.3); p.setValueAtTime(vol, t + Math.max(0.31, d - 0.3)); p.linearRampToValueAtTime(Z, t + d);
    n.connect(hp).connect(g).connect(o);
  }
  /* эфир: шум с плывущей настройкой и свистом гетеродина */
  function radioNz(t, d, vol, o) {
    if (!(vol > 0)) return;
    const G = grp(), n = noise(G, t, t + d + 0.1), bp = filt(G, 'bandpass', 1200, 3), g = gain(G, 0), p = g.gain, bf = bp.frequency;
    bf.setValueAtTime(nq(600 + rnd() * 800), t); bf.exponentialRampToValueAtTime(nq(2400 + rnd() * 1600), t + d * 0.5); bf.exponentialRampToValueAtTime(nq(700 + rnd() * 900), t + d);
    p.setValueAtTime(Z, t); p.linearRampToValueAtTime(vol, t + 0.05); p.setValueAtTime(vol, t + Math.max(0.06, d - 0.1)); p.linearRampToValueAtTime(Z, t + d);
    n.connect(bp).connect(g).connect(o);
    const s = osc(G, 'sine', 900 + rnd() * 500, t, t + d + 0.05), gs = gain(G, 0);
    s.frequency.exponentialRampToValueAtTime(2000 + rnd() * 1200, t + d * 0.55); s.frequency.exponentialRampToValueAtTime(650, t + d);
    ar(gs.gain, t, 0.12, vol * 0.18, d - 0.2, 0.12); s.connect(gs).connect(o);
  }
  /* "голосовой" слог: пила через форманту */
  function vblip(t, f, d, vol, o, fmt, type = 'sawtooth') {
    const G = grp(), s = osc(G, type, f, t, t + d * 2 + 0.03), bp = filt(G, 'bandpass', fmt, 2.5), g = gain(G, 0), p = g.gain;
    s.frequency.linearRampToValueAtTime(f * (0.92 + rnd() * 0.16), t + d);
    p.setValueAtTime(Z, t); p.linearRampToValueAtTime(vol, t + 0.008); p.setTargetAtTime(Z, t + d * 0.6, d * 0.25);
    s.connect(bp).connect(g).connect(o);
  }
  function murmur(t, d, vol, o, k = 7) {
    swell(t, d, vol, o, 480, 'bandpass');
    for (let i = 0; i < k; i++) vblip(t + d * (0.1 + rnd() * 0.75), 110 + rnd() * 130, 0.1 + rnd() * 0.15, vol * 0.3, o, 600 + rnd() * 500);
  }
  function creak(t, vol, o) {
    const G = grp(), s = osc(G, 'sawtooth', 28, t, t + 0.7), bp = filt(G, 'bandpass', 900, 5), g = gain(G, 0);
    s.frequency.linearRampToValueAtTime(48, t + 0.45); ar(g.gain, t, 0.12, vol, 0.3, 0.15); s.connect(bp).connect(g).connect(o);
  }
  function hammerTap(t, vol, o) { knock(t, 520, 0.05, vol, o, 2400); thud(t, 170, 90, 0.06, vol * 0.5, o); }
  function hammer(t, v, o) { thud(t, 200, 90, 0.09, 0.7 * v, o); knock(t, 1100, 0.04, 0.4 * v, o, 3200); clink(t + 0.002, 3300, 0.12 * v, o, 0.07); }
  /* топор: замах (свист) и удар в дерево */
  function axe(t, v, o) {
    t = Math.max(0, t);
    nburst(t, 0.1, 0.12 * v, o, 'bandpass', 1400, 2600, 1.5, 0.05);
    const T = t + 0.12;
    thud(T, 170, 75, 0.12, 0.8 * v, o); knock(T, 430, 0.07, 0.55 * v, o, 1700);
    nburst(T, 0.07, 0.45 * v, o, 'bandpass', 2600, 1300, 1.4, 0.001);
  }
  /* пила: проход туда-обратно, шум + зубья */
  function sawStroke(t, d, up, v, o) {
    const G = grp(), n = noise(G, t, t + d + 0.05), bp = filt(G, 'bandpass', up ? 2700 : 1900, 4), g = gain(G, 0), p = g.gain;
    bp.frequency.setValueAtTime(up ? 2700 : 1900, t); bp.frequency.linearRampToValueAtTime(up ? 1900 : 2700, t + d);
    p.setValueAtTime(Z, t); p.linearRampToValueAtTime(0.5 * v, t + d * 0.25); p.linearRampToValueAtTime(0.35 * v, t + d * 0.8); p.linearRampToValueAtTime(Z, t + d);
    n.connect(bp).connect(g).connect(o);
    const s = osc(G, 'sawtooth', up ? 150 : 120, t, t + d + 0.05), hp = filt(G, 'highpass', 1500, 0.7), gs = gain(G, 0);
    s.frequency.linearRampToValueAtTime(up ? 120 : 150, t + d); ar(gs.gain, t, d * 0.25, 0.12 * v, d * 0.6, d * 0.3);
    s.connect(hp).connect(gs).connect(o);
  }
  function drone(t, m, dur, vol, o) {
    const f = mtof(m), G = grp(), T = t + dur + 1.6;
    const a = osc(G, 'sawtooth', f, t, T), b = osc(G, 'sawtooth', f * 1.5 * 1.002, t, T), c = osc(G, 'sine', f / 2, t, T);
    const lp = filt(G, 'lowpass', 200, 3); lp.frequency.setValueAtTime(180, t); lp.frequency.linearRampToValueAtTime(650, t + dur * 0.6); lp.frequency.linearRampToValueAtTime(220, t + dur);
    const gb = gain(G, 0.5), gc = gain(G, 0.6), g = gain(G, 0); ar(g.gain, t, 0.8, vol, dur, 1.2);
    a.connect(lp); b.connect(gb).connect(lp); c.connect(gc).connect(g); lp.connect(g); g.connect(o);
  }
  function gunshot(t, v, o, far = 0) {
    nburst(t, 0.25 + far * 0.2, 0.9 * v, o, 'lowpass', 7000 - far * 4000, 500, 0.7, 0.001);
    thud(t, 120, 45, 0.18, 0.7 * v, o);
    nburst(t + 0.02, 0.6, 0.15 * v, o, 'lowpass', 900, 200, 0.7, 0.05, true);
  }
  /* пишущая машинка: удары литер; возвращает время после последнего */
  function typeKeys(t, k, v, o) {
    let tt = t;
    for (let i = 0; i < k; i++) {
      knock(tt, 1300 + rnd() * 500, 0.02, v * (0.6 + rnd() * 0.4), o, 4200); thud(tt, 320, 150, 0.03, v * 0.3, o);
      tt += 0.07 + rnd() * 0.08 + (rnd() < 0.15 ? 0.12 : 0);
    }
    return tt;
  }

  /* ---------- лады, мелодии, инструменты эпохи ---------- */
  const MODE = {
    maj: [0, 2, 4, 5, 7, 9, 11], min: [0, 2, 3, 5, 7, 8, 10], dor: [0, 2, 3, 5, 7, 9, 10], lyd: [0, 2, 4, 6, 7, 9, 11],
    mix: [0, 2, 4, 5, 7, 9, 10], phr: [0, 1, 3, 5, 7, 8, 10], hmin: [0, 2, 3, 5, 7, 8, 11],
  };
  /* ступень (1 = тоника, 8 = октава, 0/-1/-2 - ниже) -> MIDI */
  const dm = (d, md, root, acc = 0) => { const i = d - 1, o = Math.floor(i / 7); return root + o * 12 + md[i - o * 7] + acc; };
  /* "1:3 3 5:2 r:2 | ..." -> массив событий по шагам; # и b после ступени - альтерация */
  function mel(str) {
    const at = []; let s = 0;
    for (const tok of str.trim().split(/\s+/)) {
      if (tok === '|') continue;
      const p = tok.split(':'), n = p[1] ? +p[1] : 1; let x = p[0];
      if (x !== 'r') { let a = 0; while (/[#b]$/.test(x)) { a += x[x.length - 1] === '#' ? 1 : -1; x = x.slice(0, -1); } at[s] = { d: +x, a, n }; }
      s += n;
    }
    at.length = s; return at;
  }
  /* клавишные эпохи: клавесин до 1843, потом фортепиано */
  function eKeys(t, m, dur, vol, o) { if (st.era <= 1) harpsi(t, m, vol * 1.6, o); else piano(t, m, dur, vol, o); }
  /* марш эпохи: рожок при Баранове, потом флотский / военный оркестр */
  function eMarch(t, m, dur, vol, o) { if (st.era === 0) rozhok(t, m, dur, vol * 0.75, o); else brass(t, m, dur, vol * 0.5, o, st.era >= 3 ? 1.3 : 1); }
  /* щипковые эпохи: гусли, с 1880-х балалайка */
  function eStr(t, m, dur, vol, o) { if (st.era <= 2) gusli(t, m, vol, o); else balal(t, m, dur, vol * 0.8, o); }
  function pad(t, c, md, R, dur, vol, o) { for (const x of [0, 2, 4]) fm(t, dm(c + x, md, R), dur, vol, o, 1, 1.1, 0.25, dur * 0.25, dur * 0.3); }
  function chord(t, c, md, R, dur, vol, o, fn) { for (const x of [0, 2, 4]) fn(t, dm(c + x, md, R), dur, vol, o); }
  const triad = (c, md, R) => [0, 2, 4].map(x => dm(c + x, md, R));
  function phrase(t, ns, step, play) { let tt = t; for (const [m, n] of ns) { if (m != null) play(tt, m, n * step); tt += n * step; } return tt; }
  /* хоровой аккорд: бас-исон + три голоса */
  function choirChord(t, c, md, R, dur, vol, o) { choir(t, dm(1, md, R - 12), dur, vol * 0.8, o); for (const x of [0, 2, 4]) choir(t, dm(c + x, md, R), dur, vol * 0.55, o); }

  /* ---------- лейтмотивы путей: свои мелодии по 8 тактов ---------- */
  const LM = {
    /* К - Казённая губерния: духовой оркестр, торжественно */
    K: { r: 62, m: 'maj', spb: 0.3, ch: [1, 1, 4, 5, 5, 1, 5, 1], M: mel('1:3 1 3:2 5:2 | 8:4 7:2 6:2 | 5:2 6 5 4:2 3:2 | 2:6 r:2 | 5:3 5 6:2 7:2 | 8:2 9:2 10:2 8:2 | 6:2 5:2 3:2 2:2 | 1:6 r:2') },
    /* Д - Компанейская держава: гусли и барабан, деловито */
    D: { r: 60, m: 'mix', spb: 0.22, ch: [1, 7, 1, 7, 1, 7, 7, 1], M: mel('1 2 3 5 3:2 1:2 | 2 3 4 3 2:2 0:2 | 1 2 3 5 6:2 5:2 | 7:2 6 5 4:4 | 5 5 6 5 4:2 3:2 | 4 4 5 4 3:2 2:2 | 3 2 1 0 -2:2 0:2 | 1:6 r:2') },
    /* В - Вольный торг: скрипка и гармонь, портовая танцевальная */
    V: { r: 65, m: 'maj', spb: 0.14, ch: [1, 5, 5, 1, 1, 1, 5, 1], M: mel('5 6 5 3 1:2 3:2 | 5 6 5 3 2:4 | 4 5 4 2 0:2 2:2 | 4 5 4 2 3:4 | 5 6 5 3 1:2 3:2 | 5 6 8 9 10:4 | 9 8 7 6 5:2 2:2 | 1:2 3:2 1:4') },
    /* З - Земство и автономия: фортепиано, сдержанно-светло */
    Z: { r: 64, m: 'maj', spb: 0.3, ch: [1, 4, 2, 1, 1, 5, 5, 1], M: mel('3:2 5:2 8:3 7 | 6:2 5:2 3:4 | 4:2 6:2 5:2 4:2 | 3:6 r:2 | 3:2 5:2 9:3 8 | 7:2 6:2 5:4 | 4:2 3:2 2:2 5:2 | 1:6 r:2') },
    /* С - Союз с народами: не мелодия, а долгие тоны деревянных духовых над волнами и ветром */
    S: { r: 67, m: 'lyd', spb: 0.4, ch: [1, 1, 1, 1, 2, 1, 2, 1], M: mel('5:8 | 3:4 2:4 | 1:8 | r:8 | 6:8 | 5:4 3:4 | 2:8 | r:8') },
    /* Р - Революционная развилка: малый барабан и труба */
    R: { r: 57, m: 'min', spb: 0.14, ch: [1, 4, 4, 5, 1, 7, 5, 1], M: mel('1:2 1 1 5:2 5:2 | 6:2 5 4 3:4 | 4:2 4 4 7:2 6:2 | 5:6 r:2 | 1:2 1 1 5:2 8:2 | 7:2 6 5 4:2 3:2 | 2:2 5:2 0:2 2:2 | 1:6 r:2') },
  };
  /* голос пути */
  function lmVoice(p, t, m, d, v, o) {
    if (p === 'K') brass(t, m, d * 0.92, 0.5 * v, o, 0.9);
    else if (p === 'D') { gusli(t, m + 12, 0.85 * v, o); if (d > 0.5) gusli(t + d * 0.5, m + 12, 0.35 * v, o); }
    else if (p === 'V') violin(t, m + 12, d * 0.9, 0.38 * v, o);
    else if (p === 'Z') piano(t, m, d, 0.6 * v, o);
    else if (p === 'S') flute(t, m + 12, d * 0.95, 0.42 * v, o, 0.22, 1);
    else brass(t, m + 12, d * 0.85, 0.42 * v, o, 1.5);
  }

  /* ---------- звуковые эффекты: (время, громкость, выход, opt) ---------- */
  const SFX = {
    click(t, v, o) { knock(t, 640, 0.05, 0.55 * v, o, 1700); },
    tab(t, v, o) { knock(t, 980, 0.03, 0.35 * v, o, 3000); },
    blip(t, v, o) { const G = grp(), s = osc(G, 'sine', 1320, t, t + 0.06), g = gain(G, 0); ad(g.gain, t, 0.002, 0.3 * v, 0.04); s.connect(g).connect(o); },
    error(t, v, o) { thud(t, 190, 120, 0.09, 0.6 * v, o); nburst(t, 0.05, 0.25 * v, o, 'lowpass', 500, 0, 0.7); thud(t + 0.11, 150, 100, 0.1, 0.45 * v, o); },
    /* сургуч и печать; opt.path - короткий аккорд и начало мотива пути */
    stamp(t, v, o, op) {
      nburst(t, 0.18, 0.1 * v, o, 'bandpass', 900, 1600, 0.8, 0.05); /* сургуч плавится */
      for (let i = 0; i < 4; i++) nburst(t + 0.03 + rnd() * 0.12, 0.01, 0.06 * v, o, 'highpass', 5000, 0, 0.7, 0.0005);
      const T = t + 0.2;
      thud(T, 150, 45, 0.3, 1.0 * v, o);
      knock(T, 320, 0.06, 0.5 * v, o, 1200);
      nburst(T, 0.12, 0.4 * v, o, 'bandpass', 1800, 700, 0.8, 0.002);
      nburst(T + 0.01, 0.25, 0.25 * v, o, 'lowpass', 400, 0, 0.7, 0.003, true);
      const p = op && op.path, K = p && LM[p];
      if (K) {
        const md = MODE[K.m], st2 = Math.min(K.spb, 0.2) * 0.8;
        for (const x of [0, 2, 4]) fm(T + 0.08, dm(1 + x, md, K.r - 12), 0.6, 0.11 * v, o, 1, 1.2, 0.3, 0.02, 0.5);
        let k = 0, tt = T + 0.1;
        for (let i = 0; i < K.M.length && k < 4; i++) { const e = K.M[i]; if (!e) continue; lmVoice(p, tt, dm(e.d, md, K.r, e.a), st2 * 1.6, 0.7 * v, o); tt += st2 * 1.4; k++; }
        if (p === 'S') { swell(T, 1.6, 0.25 * v, o, 500); }
        if (p === 'K' || p === 'R') drm(T + 0.1, 's', 0.3 * v, o);
      }
    },
    page(t, v, o) {
      const G = grp(), n = noise(G, t, t + 0.5), bp = filt(G, 'bandpass', 700, 0.9), g = gain(G, 0), p = g.gain;
      bp.frequency.setValueAtTime(700, t); bp.frequency.exponentialRampToValueAtTime(nq(3800), t + 0.16); bp.frequency.exponentialRampToValueAtTime(1300, t + 0.36);
      p.setValueAtTime(Z, t); p.linearRampToValueAtTime(0.4 * v, t + 0.07); p.linearRampToValueAtTime(0.18 * v, t + 0.2); p.linearRampToValueAtTime(0.35 * v, t + 0.3); p.exponentialRampToValueAtTime(Z, t + 0.45);
      n.connect(bp).connect(g).connect(o);
      thud(t + 0.3, 110, 70, 0.06, 0.2 * v, o);
    },
    coins(t, v, o) { let tt = t; const k = 6 + (rnd() * 4 | 0); for (let i = 0; i < k; i++) { clink(tt, 2600 + rnd() * 2400, 0.45 * v * (1 - i / k * 0.5), o); tt += 0.035 + rnd() * 0.07; } },
    purse(t, v, o) {
      thud(t, 160, 70, 0.16, 0.7 * v, o); nburst(t, 0.09, 0.3 * v, o, 'lowpass', 900, 0, 0.7);
      for (let i = 0; i < 9; i++) clink(t + 0.01 + rnd() * 0.16, 1500 + rnd() * 1200, 0.21 * v, o, 0.06);
    },
    /* колокол к службе: средний колокол и перезвон звонцов */
    bell(t, v, o) {
      bellTone(t, 392, 2.6, 0.3 * v, o);
      const Zv = [1175, 988, 1319, 988, 1175, 880, 988, 784];
      Zv.forEach((f, i) => bellTone(t + 0.2 + i * 0.15, f, 0.9, (i & 1 ? 0.07 : 0.1) * v, o));
      bellTone(t + 1.4, 392, 2.4, 0.24 * v, o);
    },
    /* низкий благовест: два удара большого колокола */
    blagovest(t, v, o) { blago(t, 0.5 * v, o); blago(t + 2.6, 0.36 * v, o); },
    /* заупокойный звон */
    mourn(t, v, o) { blago(t, 0.42 * v, o, 98, 4.5); blago(t + 2.6, 0.3 * v, o, 98, 4.5); },
    /* стук топора, щепа и пыль */
    build(t, v, o) {
      for (let i = 0; i < 3; i++) axe(t + i * 0.3, v * (i === 2 ? 1 : 0.85), o);
      const T = t + 1.05;
      nburst(T, 0.8, 0.14 * v, o, 'lowpass', 2400, 400, 0.6, 0.12);
      for (let i = 0; i < 4; i++) knock(T + rnd() * 0.5, 650 + rnd() * 500, 0.03, 0.12 * v, o, 2500);
    },
    saw(t, v, o) { for (let i = 0; i < 4; i++) sawStroke(t + i * 0.34, 0.32, i & 1, v, o); nburst(t + 1.4, 0.5, 0.08 * v, o, 'lowpass', 2000, 500, 0.6, 0.1); },
    shot(t, v, o) { gunshot(t, v, o); },
    volley(t, v, o) { for (let i = 0; i < 7; i++) gunshot(t + rnd() * 0.28, v * (0.4 + rnd() * 0.3), o, rnd() * 0.6); },
    /* пушечный салют с эхом от гор */
    cannon(t, v, o) {
      nburst(t, 0.08, 0.8 * v, o, 'lowpass', 5000, 1500, 0.7, 0.001);
      thud(t, 90, 28, 1.1, 1.1 * v, o);
      nburst(t, 1.6, 0.6 * v, o, 'lowpass', 1200, 120, 0.7, 0.005, true);
      nburst(t + 0.25, 1.4, 0.2 * v, o, 'lowpass', 400, 100, 0.7, 0.2, true);
      nburst(t + 0.9, 1.2, 0.12 * v, o, 'lowpass', 500, 120, 0.7, 0.1, true);
    },
    /* тревога: набат и дробь барабана */
    alarm(t, v, o) {
      for (let i = 0; i < 8; i++) bellTone(t + i * 0.17, 523, 0.7, (i & 1 ? 0.18 : 0.24) * v, o);
      roll(t, 1.2, 0.08 * v, 0.3 * v, o); drm(t + 1.25, 's', 0.5 * v, o);
    },
    quill(t, v, o) {
      const G = grp(), n = noise(G, t, t + 1.3), hp = filt(G, 'highpass', 1500, 0.5), bp = filt(G, 'bandpass', 4000, 5), g = gain(G, 0), p = g.gain;
      p.setValueAtTime(Z, t); let tt = t; const k = 3 + (rnd() * 3 | 0);
      for (let i = 0; i < k; i++) {
        const d = 0.05 + rnd() * 0.1;
        bp.frequency.setValueAtTime(nq(2800 + rnd() * 3000), tt); bp.frequency.linearRampToValueAtTime(nq(2800 + rnd() * 3000), tt + d);
        p.setValueAtTime(Z, tt); p.linearRampToValueAtTime(0.4 * v, tt + d * 0.3); p.linearRampToValueAtTime(Z, tt + d);
        tt += d + 0.02 + rnd() * 0.06;
      }
      n.connect(hp).connect(bp).connect(g).connect(o);
    },
    /* победа: при Баранове - начало "Грома победы" на рожке и гуслях, потом оркестр */
    win(t, v, o, op) {
      const R = 62;
      if (st.era === 0) {
        const te = phrase(t, [[R, 2], [R, 1], [R, 1], [R + 4, 2], [R + 4, 2], [R + 7, 2], [R + 7, 2]], 0.08, (tt, m, d) => { rozhok(tt, m + 12, d * 0.9, 0.6 * v, o); gusli(tt, m, 0.35 * v, o); });
        strum(te, [R - 12, R - 5, R, R + 4, R + 7, R + 12], 0.5 * v, o); rozhok(te, R + 24, 0.6, 0.6 * v, o); bellTone(te, 784, 1.4, 0.15 * v, o); drm(te, 's', 0.4 * v, o);
        return;
      }
      const te = phrase(t, [[R + 5, 1], [R + 9, 1], [R + 12, 1]], 0.11, (tt, m, d) => { eMarch(tt, m, d, 0.9 * v, o); eStr(tt, m, d, 0.35 * v, o); });
      eMarch(te, R + 17, 0.5, 0.9 * v, o); eMarch(te, R + 12, 0.5, 0.5 * v, o); eMarch(te, R + 9, 0.5, 0.45 * v, o);
      thud(te, 110, 55, 0.3, 0.6 * v, o); roll(t, 0.33, 0.05 * v, 0.25 * v, o); drm(te, 's', 0.4 * v, o); drm(te, 'c', 0.4 * v, o);
      if (op && op.path && LM[op.path]) SFX.stamp(te + 0.6, 0.5 * v, o, op);
    },
    lose(t, v, o) {
      const R = 57;
      phrase(t, [[R + 7, 2], [R + 5, 2], [R + 3, 2], [R + 2, 2], [R, 6]], 0.14, (tt, m, d) => { brass(tt, m, d * 0.9, 0.3 * v, o, 0.45); rozhok(tt, m + 12, d * 0.9, 0.25 * v, o, 1); });
      thud(t + 1.12, 90, 45, 0.6, 0.6 * v, o); bellTone(t + 1.12, 110, 3, 0.18 * v, o, BELLB);
    },
    fanfare(t, v, o) {
      const e = st.era, R = e === 0 ? 74 : 62, ns = [[R - 5, 1], [R - 5, 1], [R, 1], [R + 4, 2], [null, 1], [R, 1], [R + 4, 1], [R + 7, 4]];
      phrase(t, ns, 0.1, (tt, m, d) => {
        if (e === 0) { rozhok(tt, m, d * 0.85, 0.7 * v, o); drm(tt, 'g', 0.6 * v, o); }
        else { brass(tt, m, d * 0.85, 0.5 * v, o, e >= 3 ? 1.4 : 1); if (m > R - 5) brass(tt, m - (m === R + 7 ? 3 : 4), d * 0.85, 0.3 * v, o, 0.8); drm(tt, 'g', 0.5 * v, o); }
      });
      thud(t, 120, 60, 0.2, 0.5 * v, o); thud(t + 0.8, 120, 55, 0.4, 0.6 * v, o); roll(t + 0.8, 0.4, 0.08 * v, 0.3 * v, o);
      if (e === 0) strum(t + 0.8, [R - 24, R - 17, R - 12, R - 8, R - 5], 0.45 * v, o); else drm(t + 0.8, 'c', 0.35 * v, o);
    },
    /* событие: звонцы и щипок */
    event(t, v, o) { bellTone(t, 1319, 0.9, 0.16 * v, o); bellTone(t + 0.17, 1760, 1.2, 0.18 * v, o); eStr(t + 0.17, 69, 0.4, 0.3 * v, o); },
    treaty(t, v, o, op) {
      [55, 57, 59, 60, 62, 64, 66, 67, 71].forEach((m, i) => gusli(t + i * 0.06, m + 12, (0.4 + i * 0.05) * v, o));
      gusli(t + 0.6, 55, 0.6 * v, o); gusli(t + 0.6, 67, 0.5 * v, o);
      SFX.stamp(t + 0.8, v, o, op);
    },
    /* "присланы новые бланки": пачка бумаги и знак эпохи */
    era(t, v, o) {
      thud(t, 130, 60, 0.12, 0.7 * v, o); nburst(t, 0.1, 0.3 * v, o, 'lowpass', 1500, 0, 0.7, 0.001);
      for (let i = 0; i < 6; i++) nburst(t + 0.15 + i * 0.045, 0.05, 0.16 * v, o, 'bandpass', 2500 + rnd() * 1500, 0, 1, 0.005);
      const e = st.era, T = t + 0.5, R = 60;
      for (const x of [0, 4, 7]) fm(T, R + x - 12, 1.0, 0.13 * v, o, 1, 1.4, 0.3, 0.25, 0.7);
      if (e === 0) { strum(T, [R - 12, R - 5, R, R + 4, R + 7, R + 12], 0.45 * v, o); bellTone(T + 0.5, 523, 1.6, 0.14 * v, o); }
      else if (e === 1) { [0, 4, 7, 12, 16].forEach((x, i) => harpsi(T + i * 0.07, R + x, 0.35 * v, o)); dudka(T + 0.5, 0.1 * v, o, 0.8); }
      else if (e === 2) { for (const x of [0, 4, 7]) brass(T, R + x, 0.9, 0.25 * v, o, 0.9); choirChord(T + 0.1, 1, MODE.maj, R, 1.2, 0.3 * v, o); }
      else if (e === 3) { whistle(T, 0.9, 0.28 * v, o, 392); gchord(T + 1.0, [R, R + 4, R + 7], 0.5, 0.18 * v, o); }
      else if (e === 4) { crackle(T, 1.6, 0.1 * v, o); [0, 4, 7, 11, 14].forEach((x, i) => piano(T + 0.1 + i * 0.09, R + x, 0.9, 0.3 * v, o)); }
      else if (e === 5) { const te = typeKeys(T, 6, 0.4 * v, o); clink(te, 2800, 0.2 * v, o, 0.6); brass(te + 0.1, R + 7, 0.5, 0.3 * v, o, 1.4); }
      else { radioNz(T, 0.6, 0.12 * v, o); tele(T + 0.7, '-.. .-', 0.3 * v, o); piano(T + 0.7, R + 12, 0.8, 0.3 * v, o); }
    },
    /* пароходный гудок */
    steam(t, v, o) { whistle(t, 1.6, 0.4 * v, o, 233); whistle(t + 2.1, 0.7, 0.3 * v, o, 233); nburst(t, 0.3, 0.12 * v, o, 'highpass', 3000, 0, 0.7, 0.01); },
    /* шторм: вой ветра, накат, гром */
    storm(t, v, o) {
      wind(t, 3.2, 0.5 * v, o, 700, 4); wind(t + 0.3, 2.8, 0.3 * v, o, 1300, 6);
      swell(t + 0.2, 2.6, 0.7 * v, o, 600); nburst(t + 1.2, 1.3, 0.35 * v, o, 'lowpass', 3000, 400, 0.6, 0.1);
      nburst(t + 0.6, 2.4, 0.6 * v, o, 'lowpass', 300, 60, 0.7, 0.05, true); thud(t + 0.6, 70, 32, 1.2, 0.6 * v, o);
    },
    /* гул толпы: стачка или праздник */
    crowd(t, v, o) {
      murmur(t, 2.8, 0.35 * v, o, 16); swell(t, 2.8, 0.2 * v, o, 900, 'bandpass');
      for (let i = 0; i < 3; i++) vblip(t + 0.6 + i * 0.55 + rnd() * 0.2, 180 + rnd() * 80, 0.3, 0.12 * v, o, 900 + rnd() * 300);
    },
    radio(t, v, o) { radioNz(t, 1.4, 0.3 * v, o); beeps(t + 0.4, '.-. .-', 0.1 * v, o); },
    typewriter(t, v, o) {
      const te = typeKeys(t, 9, 0.5 * v, o); clink(te, 2800, 0.25 * v, o, 0.6);
      nburst(te + 0.2, 0.3, 0.2 * v, o, 'bandpass', 1500, 3000, 2, 0.02); knock(te + 0.52, 500, 0.05, 0.4 * v, o, 1500);
    },
    telegraph(t, v, o) { tele(t, '-.-. .- -..', 0.8 * v, o); },
    wind(t, v, o) { wind(t, 3, 0.4 * v, o, 600, 4); },
    /* зимний переход: ветер и колокольчик под дугой */
    snow(t, v, o) {
      wind(t, 3, 0.32 * v, o, 900, 5);
      for (let i = 0; i < 8; i++) bellTone(t + 0.4 + i * 0.24 + (i & 1) * 0.04, 1568, 0.45, (0.12 - i * 0.012) * v, o);
    },
    /* волны и чайки */
    waves(t, v, o) { swell(t, 2.6, 0.5 * v, o, 500); swell(t + 1.6, 2.4, 0.4 * v, o, 650); gull(t + 0.7, 0.08 * v, o); },
    /* боцманская дудка */
    whistle(t, v, o) { dudka(t, 0.18 * v, o); },
  };

  /* ---------- музыка: каждый трек - пошаговый секвенсор fn(step, time, player) ---------- */
  const TR = {};
  /* песня: мелодия M по шагам, аккорды ch по тактам (bp шагов в такте), lead(X, midi, dur, e), acc(X);
     mood 'cold' берёт лад mc, тон rc и замедляет темп */
  function song(sp, opt) {
    opt = opt || {};
    const warm = opt.mood !== 'cold', md = MODE[warm ? sp.m : (sp.mc || sp.m)], R = warm ? sp.r : (sp.rc != null ? sp.rc : sp.r);
    const spb = sp.spb * (warm ? 1 : (sp.slow || 1.1)), M = sp.M, L = M.length, bp = sp.bp || 8, CH = (!warm && sp.chc) || sp.ch;
    let last = 0; for (let i = 0; i < L; i++) if (M[i]) last = i;
    const X = { md, R, spb, warm, M, L, bp, last, opt, sp };
    return {
      spb, len: L * (sp.passes || 2), g: sp.g || 1, once: !!sp.once, tail: sp.tail || 3.5, init: sp.init, eraDep: !!sp.eraDep, pathDep: !!sp.pathDep,
      fn(s, t, P) {
        const i = s % L, bar = (i / bp) | 0;
        X.t = t; X.s = s; X.i = i; X.pass = (s / L) | 0; X.bar = bar; X.pos = i % bp; X.c = CH[bar % CH.length]; X.o = P.o; X.P = P; X.isLast = i === last;
        const e = M[i];
        if (e && sp.lead) sp.lead(X, dm(e.d, md, R, e.a), e.n * spb, e);
        if (sp.acc) sp.acc(X);
      },
    };
  }
  /* граммофон / радио: полосовой тракт перед выходом трека */
  function lofi(P, hp, lp) {
    const h = ctx.createBiquadFilter(), k = ctx.createBiquadFilter(), l = ctx.createBiquadFilter();
    h.type = 'highpass'; h.frequency.value = hp; k.type = 'peaking'; k.frequency.value = 1500; k.Q.value = 0.8; k.gain.value = 5;
    l.type = 'lowpass'; l.frequency.value = lp;
    h.connect(k); k.connect(l); l.connect(P.out); P.o = h; P.fx = [h, k, l];
  }
  /* бренчание эпохи: гусли или балалайка */
  function eStrum(t, ms, vol, o) { if (st.era <= 2) strum(t, ms, vol, o, 0.015); else ms.forEach((m, i) => pluck('balal', t + i * 0.012, m, vol * 0.8, o)); }
  const hpsi = (t, m, d, v, o) => harpsi(t, m, v * 1.5, o);

  /* "Гром победы, раздавайся!" (О. Козловский, 1791) - полонез, 12 шагов (шестнадцатых) в такте */
  const GROM = '1:2 1 1 3:2 3:2 5:2 5:2 | 8:4 7:2 6:2 5:4 | 4:2 4 4 6:2 6:2 4:2 2:2 | 5:3 3 2:2 1:2 2:4 | 1:2 1 1 3:2 3:2 5:2 5:2 | 8:4 9:2 8:2 7:2 6:2 | 5:2 8:2 7:2 6:2 4:2 2:2 | 1:4 3:2 2:2 1:4';
  /* титул: 1-й проход - оркестр и клавесин, 2-й - рожок, гусли и колокол */
  TR.menu = (opt) => song({
    r: 62, m: 'maj', spb: 0.15, bp: 12, ch: [1, 1, 4, 5, 1, 4, 5, 1], M: mel(GROM),
    lead(X, m, d) {
      if (!X.pass) { brass(X.t, m, d * 0.9, 0.42, X.o, 1.1); harpsi(X.t, m + 12, 0.2, X.o); }
      else { rozhok(X.t, m + 12, d * 0.9, 0.42, X.o); gusli(X.t, m, 0.4, X.o); }
    },
    acc(X) {
      const { t, pos, c, md, R, o, pass, bar } = X, k = 'B.sgs.s.s.s.'[pos];
      if (k === 'B') drm(t, 'B', 0.45, o); else if (k !== '.') drm(t, k, pass ? 0.16 : 0.22, o);
      if (pos === 0) { if (pass) strum(t, [dm(c, md, R - 24), ...triad(c, md, R - 12)], 0.45, o); else { harpsi(t, dm(c, md, R - 24), 0.5, o); brass(t, dm(c, md, R - 24), X.spb * 3, 0.14, o, 0.5); } }
      if (pos === 4 || pos === 8) { if (pass) strum(t, triad(c, md, R - 12), 0.25, o, 0.012); else chord(t, c, md, R - 12, 0.3, 0.14, o, hpsi); }
      if (pos === 0 && !(bar & 1)) pad(t, c, md, R - 12, X.spb * 24, 0.07, o);
      if (pass && pos === 0 && (bar === 0 || bar === 4)) bellTone(t, dm(8, md, R), 1.8, 0.07, o);
      if (bar === 7 && pos === 6) roll(t, X.spb * 6, 0.04, 0.22, o);
    },
  }, opt);

  /* ---------- карта по эпохам ---------- */
  /* 1799-1817: гусли, рожок, колокол, волны у Ситхи */
  const MAP0 = 'r:32 | 5:2 6 5 4 3 2:2 | 1:2 2 3 4:4 | 5:2 7 6 5 4 3:2 | 2:6 r:2 | 5 6 7 8 7:2 6:2 | 5:2 4 3 2:4 | 3 4 5 3 2:2 0:2 | 1:6 r:2 | 8 7 6 5 4:2 5:2 | 6 5 4 3 2:4 | 3 4 5 6 5 4 3 2 | 1:6 r:2';
  const map0 = () => song({
    r: 62, m: 'mix', spb: 0.3, passes: 1, g: 1.6, ch: [1, 1, 7, 1, 1, 4, 1, 5, 1, 4, 5, 1, 1, 7, 4, 1], M: mel(MAP0),
    lead(X, m, d) { if (X.bar < 12) rozhok(X.t, m + 12, d * 0.92, 0.38, X.o); else gusli(X.t, m + 12, 0.7, X.o); },
    acc(X) {
      const { t, pos, c, md, R, o, bar, s } = X;
      if (pos === 0 || pos === 4) strum(t, [dm(c, md, R - 24), ...triad(c, md, R - 12)], pos ? 0.28 : 0.4, o);
      else if (pos === 2 || pos === 6) gusli(t, dm(c + (pos === 2 ? 4 : 2), md, R), 0.2, o);
      if (pos === 0 && !(bar & 3)) { pad(t, c, md, R - 12, X.spb * 32, 0.05, o); swell(t, 9, 0.12, o, 450); }
      if (s === 0 || s === 64) bellTone(t, s ? 330 : 220, 3, 0.09, o);
      if (s === 20 || (s === 100 && rnd() < 0.6)) gull(t, 0.035, o);
    },
  });
  /* 1818-1866: флотский оркестр, клавесин, хор; склянки */
  const MAP1A = 'r:2 5 6 8:2 7 6 | 5:2 3:2 4:4 | r:2 4 5 6:2 5 4 | 3:2 1:2 2:4 | 3 4 5 6 7:2 8:2 | 9:2 7:2 8:2 6:2 | 5 6 4 5 3:2 2:2 | 1:6 r:2';
  const MAP1B = '1:2 1 1 3:2 5:2 | 8:3 7 6:2 5:2 | 4:2 4 4 6:2 4:2 | 5:6 r:2 | 5:2 5 5 8:2 7:2 | 6:3 5 4:2 3:2 | 2:2 5:2 3:2 2:2 | 1:6 r:2';
  const map12 = () => {
    const e2 = st.era >= 2;
    return song({
      r: 65, m: 'maj', spb: 0.28, passes: 1, g: 1.5, ch: [1, 1, 4, 5, 1, 5, 5, 1, 1, 5, 4, 5, 1, 4, 5, 1], M: mel(MAP1A + ' ' + MAP1B),
      lead(X, m, d) {
        if (X.bar < 8) harpsi(X.t, m + 12, 0.45, X.o);
        else { brass(X.t, m, d * 0.9, 0.3, X.o, 0.9); if (e2) choir(X.t, m, d, 0.1, X.o, 0.08); }
      },
      acc(X) {
        const { t, pos, c, md, R, o, bar, s } = X;
        if (bar < 8) harpsi(t, dm(c + [0, 4, 2, 4][pos & 3], md, R - (pos & 3 ? 12 : 24)), pos & 3 ? 0.2 : 0.32, o);
        else {
          if (pos === 0 || pos === 4) brass(t, dm(c, md, R - 24), X.spb * 1.6, 0.15, o, 0.5);
          if (pos === 2 || pos === 6) chord(t, c, md, R - 12, X.spb, 0.1, o, hpsi);
          const k = 's.ggs.g.'[pos]; if (k !== '.') drm(t, k, 0.2, o);
        }
        if (pos === 0) { if (e2) choirChord(t, c, md, R, X.spb * 7.5, 0.08, o); else if (!(bar & 1)) pad(t, c, md, R - 12, X.spb * 16, 0.06, o); }
        if (s === 0) { bellTone(t, 1047, 1.2, 0.05, o); bellTone(t + 0.35, 1047, 1.2, 0.045, o); }
        if (s === 60 && rnd() < 0.5) dudka(t, 0.025, o);
        if (bar === 15 && pos === 4) roll(t, X.spb * 4, 0.04, 0.16, o);
      },
    });
  };
  /* 1867-1904: вальс на гармони (2-й проход - балалайка), пароходный гудок */
  const WALTZ = '1:2 3:2 5:2 | 8:4 7:2 | 6:2 5:2 4:2 | 5:6 | 4:2 6:2 5:2 | 3:4 2:2 | 0:2 2:2 4:2 | 3:6 | 1:2 3:2 5:2 | 8:4 9:2 | 10:2 9:2 8:2 | 6:6 | 4:2 6:2 8:2 | 7:4 6:2 | 5:2 2:2 0:2 | 1:6';
  const map3 = () => song({
    r: 57, m: 'hmin', spb: 0.17, bp: 6, g: 1.3, ch: [1, 1, 4, 5, 4, 1, 5, 1, 1, 1, 1, 4, 4, 5, 5, 1], M: mel(WALTZ),
    lead(X, m, d) { if (!X.pass) garmon(X.t, m + 12, d * 0.9, 0.19, X.o); else { balal(X.t, m + 12, d, 0.5, X.o); garmon(X.t, m, d * 0.9, 0.08, X.o); } },
    acc(X) {
      const { t, pos, c, md, R, o, s } = X;
      if (pos === 0) garmon(t, dm(c, md, R - 24), X.spb * 1.6, 0.15, o, 0.5);
      if (pos === 2 || pos === 4) gchord(t, triad(c, md, R - 12), X.spb * 1.2, 0.055, o);
      if (s === 0 || s === 96) swell(t, 8, 0.1, o, 450);
      if (s === 100) whistle(t, 1.6, 0.06, o, 247);
      if (s === 40 && rnd() < 0.6) gull(t, 0.03, o);
    },
  });
  /* 1905-1916: граммофонный романс с треском */
  const ROMANCE = 'r:2 5 6 5:2 4 3 | 4:4 3:2 2:2 | r:2 2 3 4:2 3 2 | 3:6 r:2 | r:2 5 8 8:2 7 6 | 7:4 6:2 5:2 | 4:2 6:2 5:2 0:2 | 1:6 r:2';
  const map4 = () => song({
    r: 62, m: 'hmin', spb: 0.28, ch: [1, 4, 5, 1, 6, 4, 5, 1], M: mel(ROMANCE), g: 1.0,
    init(P) { lofi(P, 380, 2900); },
    lead(X, m, d) { if (!X.pass) violin(X.t, m + 12, d * 0.95, 0.28, X.o); else { piano(X.t, m + 12, d, 0.42, X.o); violin(X.t, m, d * 0.95, 0.14, X.o); } },
    acc(X) {
      const { t, pos, c, md, R, o, s } = X;
      piano(t, dm(c + [-7, -3, 0, 2, 4, 2, 0, -3][pos], md, R - 12), X.spb * 2, pos ? 0.15 : 0.24, o);
      if (s % 32 === 0) crackle(t, X.spb * 32 + 0.3, 0.09, o, 900);
    },
  });
  /* 1917-1921: марши и радиошумы */
  const MARCH5 = '1:2 1 1 3:2 5:2 | 6:4 5:4 | 4:2 4 4 3:2 2:2 | 5:6 r:2 | 1:2 1 1 3:2 5:2 | 8:4 7:2 6:2 | 5:2 3:2 2:2 0:2 | 1:6 r:2 | 5:2 5 5 8:2 5:2 | 6:2 5:2 4:4 | 4:2 4 4 7:2 4:2 | 3:6 r:2 | 3:2 3 3 5:2 3:2 | 4:2 3:2 2:4 | 3:2 2:2 1:2 0:2 | 1:6 r:2';
  const map5 = () => song({
    r: 60, m: 'hmin', spb: 0.14, passes: 1, ch: [1, 4, 5, 5, 1, 4, 5, 1, 1, 4, 5, 1, 1, 5, 5, 1], M: mel(MARCH5),
    lead(X, m, d) { if (X.bar < 8) brass(X.t, m, d * 0.85, 0.28, X.o, 1.2); else { brass(X.t, m + 12, d * 0.8, 0.22, X.o, 1.5); piano(X.t, m, d, 0.22, X.o); } },
    acc(X) {
      const { t, pos, c, md, R, o, s, bar } = X;
      if (pos === 0 || pos === 4) { brass(t, dm(c + (pos ? 4 : 0), md, R - 24), X.spb * 1.5, pos ? 0.15 : 0.19, o, 0.5); drm(t, 'B', pos ? 0.25 : 0.4, o); }
      if (pos === 2 || pos === 6) { chord(t, c, md, R - 12, X.spb, 0.16, o, piano); drm(t, 's', 0.2, o); }
      if (pos === 7 && (bar & 1)) drm(t, 'g', 0.3, o);
      if (s === 60) radioNz(t, 1.0, 0.03, o);
      if (s === 122) { radioNz(t, 1.4, 0.035, o); beeps(t + 0.2, '-.- .-', 0.012, o); }
    },
  });

  /* ---------- 1920-е по пути (и финалы) ---------- */
  /* "Интернационал" (П. Дегейтер, 1888): куплет; первый такт - затакт */
  const INTL = 'r:6 -2:2 | 1:3 0 2 1 -2 -4 | -1:4 r:2 -1:2 | 2:3 1 0 -1 -2 -3 | -4:4 r:2 -2:2 | 1:3 0 2 1 -2 -4 | -1:4 r:2 -1 1 | 2:3 1 0 -1 0 2 | 1:6 r:2';
  /* советский путь: конструктивистское остинато; "Интернационал" - осторожно, одной фразой и тихо */
  const bSov = () => {
    const Q = mel(INTL), qm = MODE.maj;
    return song({
      r: 57, m: 'min', spb: 0.14, passes: 1, g: 1.3, ch: [1, 1, 6, 7, 1, 1, 6, 5, 3, 3, 6, 7, 1, 4, 5, 1],
      M: mel('r:32 | 1:4 5:4 | 4:2 3:2 2:4 | 1:4 5:4 | 6:2 5:2 4:4 | r:32 | 8:4 7:4 | 6:2 5:2 4:4 | 3:2 4:2 5:2 7:2 | 8:6 r:2'),
      lead(X, m, d) { brass(X.t, m, d * 0.85, 0.22, X.o, 1.3); },
      acc(X) {
        const { t, pos, c, md, R, o, s, bar } = X;
        piano(t, dm(c + [0, 4, 7, 4][pos & 3], md, R - 12), X.spb, pos & 3 ? 0.12 : 0.19, o);
        if (pos === 0) drm(t, 'B', 0.28, o); else if (pos === 4) drm(t, 's', 0.15, o);
        if (bar >= 8 && bar < 11) { const e = Q[s - 64]; if (e) brass(t, dm(e.d, qm, 60, e.a), e.n * X.spb * 0.9, 0.12, o, 0.6); }
        if (s === 120) beeps(t, '.-. ...', 0.012, o, 820);
      },
    });
  };
  /* Вольный город: чарльстон */
  const CHARL = '5:3 5:3 r:2 | 6 5 3b 3:3 r:2 | 5:3 5:3 r:2 | 2 3 5 6:3 r:2 | 8:3 8:3 r:2 | 9 8 7b 6:3 r:2 | 5 6 5 3:2 2:3 | 1:3 1:3 r:2';
  const bFree = () => song({
    r: 65, m: 'maj', spb: 0.15, ch: [1, 4, 1, 5, 1, 4, 5, 1], M: mel(CHARL),
    lead(X, m, d) { brass(X.t, m, d * 0.8, 0.25, X.o, 0.6); if (X.pass) piano(X.t, m + 12, d, 0.2, X.o); },
    acc(X) {
      const { t, pos, c, md, R, o } = X;
      if (pos === 0 || pos === 4) piano(t, dm(c + (pos ? 4 : 0), md, R - 24), X.spb * 1.5, 0.28, o);
      if (pos === 2 || pos === 6) { chord(t, c, md, R - 12, X.spb * 1.2, 0.13, o, piano); nburst(t, 0.06, 0.05, o, 'highpass', 5000, 0, 0.7, 0.005); }
      if (pos === 0 || pos === 3) thud(t, 110, 55, 0.12, 0.25, o);
      if (pos & 1) nburst(t, 0.03, 0.02, o, 'highpass', 7000, 0, 0.7, 0.002);
    },
  });
  /* белый путь: поздний модерн, фортепиано и скрипка в миноре */
  const WHITE = '5:3 4 3:2 2:2 | 3:2 1:2 -2:4 | 4:3 3 2:2 1:2 | 0:6 r:2 | 5:3 6 7:2 8:2 | 9:3 8 7:2 6:2 | 5:2 4:2 2:2 0:2 | 1:6 r:2';
  const bWhite = () => song({
    r: 62, m: 'hmin', spb: 0.3, ch: [1, 1, 4, 5, 1, 6, 5, 1], M: mel(WHITE),
    lead(X, m, d) { if (!X.pass) piano(X.t, m + 12, d, 0.42, X.o); else { violin(X.t, m + 12, d * 0.95, 0.26, X.o); piano(X.t, m, d, 0.18, X.o); } },
    acc(X) {
      const { t, pos, c, md, R, o } = X;
      if (pos === 0) piano(t, dm(c, md, R - 24), X.spb * 3, 0.28, o);
      if (pos === 4) piano(t, dm(c + 4, md, R - 24), X.spb * 2, 0.18, o);
      if (pos === 2 || pos === 6) chord(t, c, md, R - 12, X.spb * 1.5, 0.11, o, piano);
      if (X.pass && pos === 0 && !(X.bar & 3)) fm(t, dm(1, md, R - 24), X.spb * 32, 0.08, o, 1, 0.8, 0.2, 1, 1.5);
    },
  });
  /* доминион: скандинавский классицизм, хорал на фортепиано и хоре */
  const DOMH = '1:4 3:4 | 5:4 4:2 3:2 | 2:4 3:2 4:2 | 3:8 | 5:4 6:4 | 5:4 4:2 3:2 | 4:2 3:2 2:4 | 1:8';
  const bDom = () => song({
    r: 65, m: 'maj', spb: 0.34, g: 1.2, ch: [1, 1, 5, 1, 4, 1, 5, 1], M: mel(DOMH),
    lead(X, m, d) { piano(X.t, m + 12, d, 0.4, X.o); if (X.pass) choir(X.t, m, d * 0.95, 0.1, X.o, 0.12); },
    acc(X) {
      const { t, pos, c, md, R, o } = X;
      if (pos === 0) { piano(t, dm(c, md, R - 24), X.spb * 4, 0.26, o); choirChord(t, c, md, R - 12, X.spb * 7.5, 0.07, o); }
      if (pos === 2 || pos === 6) piano(t, dm(c + 2, md, R - 12), X.spb * 2, 0.11, o);
      if (pos === 4) piano(t, dm(c + 4, md, R - 12), X.spb * 2, 0.13, o);
    },
  });
  /* автономия: природные мотивы - волны, ветер, гусли и деревянная флейта */
  const bAuto = () => song({
    r: 67, m: 'lyd', spb: 0.4, g: 1.3, ch: LM.S.ch, M: LM.S.M,
    lead(X, m, d) { flute(X.t, m + 12, d * 0.95, 0.28, X.o, 0.25, 1); },
    acc(X) {
      const { t, pos, c, md, R, o, s } = X;
      if (!(pos & 1)) gusli(t, dm(c + [0, 2, 4, 7][pos >> 1], md, R - 12), 0.3, o);
      if (pos === 0) swell(t, 3.6, 0.11, o, 480);
      if (s % 16 === 4) wind(t, 5, 0.035, o, 700, 3);
      if (s % 32 === 20 && rnd() < 0.6) gull(t, 0.03, o);
    },
  });
  /* корпорация: гильоширное остинато фортепиано, машинка, звонок каретки, телеграф */
  const bCorp = () => {
    const AR = [0, 2, 4, 7, 9, 7, 4, 2];
    return song({
      r: 60, m: 'maj', spb: 0.12, bp: 16, g: 1.3, ch: [1, 6, 4, 5, 1, 6, 2, 5], M: mel('5:8 3:8 | 6:8 8:8 | 4:8 6:8 | 2:8 0:8 | 3:8 5:8 | 6:8 8:8 | 6:8 4:8 | 2:8 5:8'),
      lead(X, m, d) { piano(X.t, m + 12, d, 0.28, X.o); },
      acc(X) {
        const { t, pos, c, md, R, o, bar, pass } = X;
        piano(t, dm(c + AR[(pos + bar * 3) & 7], md, R - 12), X.spb, pos & 3 ? 0.09 : 0.15, o);
        if (pos === 0) piano(t, dm(c, md, R - 24), X.spb * 8, 0.2, o);
        if (pos === 8) piano(t, dm(c + 4, md, R - 24), X.spb * 8, 0.15, o);
        if (pass && (bar === 2 || bar === 5) && pos === 2) typeKeys(t, 6, 0.05, o);
        if (bar === 3 && pos === 14) clink(t, 2800, 0.035, o, 0.5);
        if (!pass && bar === 7 && pos === 0) tele(t, '-.-. --- .-. .--.', 0.04, o);
      },
    });
  };
  /* путь 1920-х -> оформление карты */
  const P6N = { sov: 'sov', soviet: 'sov', R: 'sov', white: 'white', K: 'white', dom: 'dom', dominion: 'dom', Z: 'dom', free: 'free', V: 'free', auto: 'auto', S: 'auto', corp: 'corp', D: 'corp' };
  const P6 = { sov: bSov, free: bFree, white: bWhite, dom: bDom, auto: bAuto, corp: bCorp };
  TR.map = (opt) => {
    const e = st.era, p = P6N[(opt && opt.path) || st.path] || 'dom';
    const d = e === 0 ? map0() : e <= 2 ? map12() : e === 3 ? map3() : e === 4 ? map4() : e === 5 ? map5() : P6[p]();
    d.eraDep = true; d.pathDep = e >= 6; return d;
  };

  /* ---------- город, война, книга, кабинет, рынок, зима, Петербург ---------- */
  /* "Эй, ухнем" (народная, изд. 1866): гусли, с 1850-х гармонь; стук топора в ритме, бурлацкое "ух" хором */
  const UHNEM = '1:4 0:2 -2:2 | 1:4 0:2 -2:2 | 1 2 3 4 5:2 4 3 | 4:2 3 2 1:4 | 3:2 3 3 5:2 4 3 | 4:2 3 2 1:4 | 1:4 0:2 -2:2 | 1:6 r:2';
  TR.city = (opt) => {
    const late = st.era >= 2;
    return song({
      r: 57, m: 'min', spb: 0.3, ch: [1, 1, 1, 4, 3, 4, 1, 1], M: mel(UHNEM), g: late ? 1.1 : 2, eraDep: true,
      lead(X, m, d) {
        if (late) garmon(X.t, m, d * 0.9, 0.2, X.o); else { gusli(X.t, m + 12, 0.72, X.o); if (d > 0.5) gusli(X.t + X.spb, m + 12, 0.3, X.o); }
        if (X.pass && (X.bar < 2 || X.bar === 6)) choir(X.t, m - 12, d * 0.9, 0.14, X.o, 0.06);
      },
      acc(X) {
        const { t, pos, c, md, R, o, bar, pass } = X;
        if (pos === 0) { if (late) garmon(t, dm(c, md, R - 24), X.spb * 1.5, 0.14, o, 0.5); else strum(t, [dm(c, md, R - 24), ...triad(c, md, R - 12)], 0.4, o); }
        if (pos === 4) { if (late) garmon(t, dm(c + 4, md, R - 24), X.spb * 1.5, 0.11, o, 0.5); else gusli(t, dm(c + 4, md, R - 24), 0.35, o); }
        if (late && (pos === 2 || pos === 6)) gchord(t, triad(c, md, R - 12), X.spb * 0.8, 0.045, o);
        if (pos === 0) axe(t - 0.12, 0.32, o);
        if (pos === 4 && (bar & 1)) axe(t - 0.12, 0.24, o);
        if (pass && (bar === 4 || bar === 5) && (pos === 0 || pos === 4)) sawStroke(t, X.spb * 3.6, pos === 4, 0.12, o);
        if (pos === 6 && rnd() < 0.15) hammerTap(t, 0.2, o);
      },
    });
  };
  /* война: флотские барабаны, рожок (позже горн), гул */
  TR.war = () => {
    const R = 50, early = st.era === 0, DR = [0, 0, 1, -2], spb = 0.13;
    const PAT = ['f...s.s.f.s.sss.', 'f...s.s.f.s.s.gg', 'f...s.s.f.s.sss.', 'f.s.f.s.s.s.ssss'];
    const CALL = [[0, 1], [0, 1], [7, 2], [12, 3], [7, 1], [3, 2], [0, 6]];
    return {
      spb, len: 256, eraDep: true, fn(s, t, P) {
        const bar = s >> 4, pos = s & 15, blk = bar >> 2, o = P.o, k = PAT[bar & 3][pos];
        if (k !== '.') drm(t, k, k === 'f' ? 0.5 : k === 'g' ? 0.4 : 0.34, o);
        if (pos === 0 || pos === 8) drm(t, 'B', pos ? 0.32 : 0.5, o);
        if (!(s & 63)) { drone(t, R + DR[blk], 64 * spb, 0.38, o); choir(t, R + 12 + DR[blk], 64 * spb - 1, 0.08, o, 1.5); }
        if (pos === 0 && (bar & 3) === 3) phrase(t, CALL.map(([x, n]) => [R + 24 + DR[blk] + x, n]), spb, (tt, m, d) => { if (early) rozhok(tt, m, d * 0.9, 0.3, o); else brass(tt, m, d * 0.85, 0.2, o, 1.4); });
        if (bar === 9 && pos === 8) { thud(t, 60, 30, 1.5, 0.3, o); nburst(t, 1.5, 0.14, o, 'lowpass', 500, 100, 0.7, 0.01, true); }
      },
    };
  };
  /* книга указов: знаменный распев без слов с исоном, клавесин во 2-м проходе */
  const ZNAM = '1:4 2:4 | 3:6 2:2 | 1:4 2:2 3:2 | 4:8 | 3:4 4:2 3:2 | 2:4 1:4 | 2:4 0:2 1:2 | 1:8';
  TR.book = (opt) => song({
    r: 62, m: 'dor', spb: 0.42, ch: [1, 3, 1, 4, 3, 7, 7, 1], M: mel(ZNAM), g: 1.2,
    lead(X, m, d) { choir(X.t, m, d * 0.98, 0.15, X.o, 0.3); },
    acc(X) {
      const { t, pos, c, md, R, o, s, pass, bar } = X;
      if (pos === 0 && !(bar & 1)) choir(t, dm(1, md, R - 12), X.spb * 16, 0.13, o, 1.2);
      if (pass && !(pos & 1)) harpsi(t, dm(c + [0, 2, 4, 7][pos >> 1], md, R - 12), 0.2, o);
      if (!pass && pos === 4 && (bar & 1)) harpsi(t, dm(c + 4, md, R), 0.14, o);
      if (s === 50 && rnd() < 0.5) SFX.page(t, 0.12, o);
    },
  }, opt);
  /* тишина кабинета: часы, свеча, перо, редкие ноты клавесина / фортепиано по эпохе */
  const CAB = '5:4 r:4 | 3:2 4:2 5:4 | r:8 | 6:4 5:2 4:2 | 3:8 | r:8 | 2:2 3:2 4:2 2:2 | 1:8 | r:8 | r:8 | 5:4 4:4 | 3:4 r:4';
  TR.cabinet = (opt) => song({
    r: 64, m: 'maj', spb: 0.5, passes: 1, ch: [1, 1, 4, 4, 1, 1, 5, 1, 6, 4, 5, 1], M: mel(CAB), g: 2.4, eraDep: true,
    lead(X, m, d) { eKeys(X.t, m, d, 0.17, X.o); },
    acc(X) {
      const { t, pos, c, md, R, o, s, bar } = X;
      knock(t, s & 1 ? 1900 : 2300, 0.015, 0.15, o, 4500);
      if (pos === 0 && bar % 3 === 0) eKeys(t, dm(c, md, R - 12), X.spb * 4, 0.09, o);
      if (s === 23 || s === 61 || s === 84) SFX.quill(t, 0.45, o);
      if (s % 16 === 0) swell(t, 8, 0.025, o, 220);
      if (s === 40 && rnd() < 0.6) crackle(t, 2, 0.012, o, 2500);
      if (st.era >= 5 && s === 70) typeKeys(t, 5, 0.035, o);
    },
  }, opt);
  /* портовый рынок: танцевальная на скрипке и гармони (до 1850-х - гусли) */
  const PORT = '5 5 6 5 3:2 1:2 | 2 2 3 4 5:4 | 6 6 5 4 3:2 5:2 | 2:2 3 2 1:4 | 5 5 6 5 3:2 1:2 | 2 2 3 4 5:4 | 8 7 6 5 4:2 2:2 | 1:6 r:2 | 8:2 8 7 6:2 5:2 | 6 7 8 6 5:4 | 4:2 4 5 6:2 4:2 | 3 4 5 3 2:4 | 8:2 8 7 6:2 5:2 | 6 7 8 9 10:4 | 9 8 7 6 5:2 2:2 | 1:4 1:2 r:2';
  TR.market = (opt) => {
    const late = st.era >= 2;
    return song({
      r: 62, m: 'maj', spb: 0.13, ch: [1, 5, 4, 5, 1, 5, 5, 1, 1, 4, 2, 5, 1, 1, 5, 1], M: mel(PORT), eraDep: true,
      lead(X, m, d, e) {
        if (!X.pass) violin(X.t, m + 12, d * 0.85, 0.24, X.o);
        else { if (late) garmon(X.t, m + 12, d * 0.85, 0.15, X.o); else gusli(X.t, m + 12, 0.6, X.o); violin(X.t, dm(e.d - 2, X.md, X.R + 12, e.a), d * 0.85, 0.12, X.o); }
      },
      acc(X) {
        const { t, pos, c, md, R, o, s } = X;
        if (pos === 0 || pos === 4) { const m = dm(c + (pos ? 4 : 0), md, R - 24); if (late) garmon(t, m, X.spb * 1.5, 0.13, o, 0.5); else gusli(t, m, 0.45, o); }
        if (pos === 2 || pos === 6) { if (late) gchord(t, triad(c, md, R - 12), X.spb * 1.2, 0.045, o); else strum(t, triad(c, md, R - 12), 0.26, o, 0.012); }
        if (s === 0) murmur(t, 6, 0.05, o, 6);
        if (s === 70 && rnd() < 0.7) gull(t, 0.03, o);
        if (s === 132) { bellTone(t, 1047, 1, 0.04, o); bellTone(t + 0.3, 1047, 1, 0.035, o); }
      },
    });
  };
  /* зима: ветер, позёмка, искры снега, редкий колокол */
  TR.winter = () => ({
    spb: 1, len: 48, g: 3, fn(s, t, P) {
      const o = P.o;
      if (s % 6 === 0) wind(t, 8, 0.1 + rnd() * 0.04, o, 500 + rnd() * 400, 4);
      if (s % 6 === 3) wind(t, 7, 0.045, o, 1200 + rnd() * 600, 7);
      if (rnd() < 0.3) bellTone(t + rnd() * 0.8, 2093 + rnd() * 1400, 0.5, 0.007, o);
      if (s === 10 || s === 34) bellTone(t, 196, 5, 0.07, o, BELLB);
      if (s === 22) fm(t, 50, 12, 0.04, o, 1, 0.6, 0.2, 3, 3);
    },
  });
  /* Петербург: своя тема; в ярусах II-IV - фрагмент "Боже, Царя храни!" (А. Львов, 1833); в ярусе V - без него, в миноре */
  const PETR = '1:2 3 5 8:3 7 | 6:2 5 4 3:4 | 4:2 6 5 4:2 2:2 | 5:6 r:2 | 8:2 7 6 5:2 3:2 | 4:2 3 2 3:4 | 2:2 5 4 3:2 2:2 | 1:6 r:2';
  const GOD = '3:4 3:2 4:2 | 5:4 3:4 | 4:3 3 2:2 3:2 | 2:6 r:2 | 5:4 5:2 6:2 | 5:3 4 3:4 | 4:2 3:2 2:2 0:2 | 1:6 r:2';
  const tierOf = (opt) => clamp((opt && +opt.tier) || [1, 2, 2, 3, 4, 5, 5][st.era], 1, 5);
  TR.peter = (opt) => {
    const tier = tierOf(opt), god = tier >= 2 && tier <= 4, late = tier === 5;
    return song({
      r: late ? 62 : 65, m: late ? 'hmin' : 'maj', spb: 0.3, passes: 1, g: 1.4, eraDep: !(opt && opt.tier),
      ch: [1, 4, 2, 5, 1, 4, 5, 1, 1, 1, 2, 5], M: mel(PETR + (god ? ' ' + GOD.split('|').slice(0, 4).join('|') : '')),
      lead(X, m, d) {
        if (X.bar < 8) { eKeys(X.t, m + 12, d, 0.36, X.o); if (X.bar >= 4) brass(X.t, m, d * 0.9, 0.18, X.o, st.era >= 3 ? 1.2 : 0.9); }
        else { brass(X.t, m, d * 0.92, 0.32, X.o, 0.9); choir(X.t, m, d * 0.95, 0.13, X.o, 0.1); }
      },
      acc(X) {
        const { t, pos, c, md, R, o, s, bar } = X;
        if (bar < 8) eKeys(t, dm(c + [0, 4, 2, 4][pos & 3], md, R - (pos & 3 ? 12 : 24)), X.spb * 1.5, pos & 3 ? 0.13 : 0.2, o);
        else { if (pos === 0 || pos === 4) brass(t, dm(c, md, R - 24), X.spb * 3.5, 0.17, o, 0.5); if (pos === 0) drm(t, 'B', 0.28, o); if (pos === 0 && bar === 8) roll(t, X.spb * 2, 0.04, 0.18, o); }
        if (s === 0) [1568, 1319, 1175, 1047].forEach((f, i) => bellTone(t + i * 0.3, late ? f * 0.944 : f, 1.2, 0.035, o));
        if (late && s === 40) radioNz(t, 1, 0.02, o);
      },
    });
  };
  /* эпидемия: тишина с ветром */
  TR.smallpox = () => ({
    spb: 1, len: 40, g: 4, fn(s, t, P) {
      const o = P.o;
      if (s % 5 === 0) wind(t, 7, 0.08, o, 450 + rnd() * 300, 3);
      if (s === 17) wind(t, 6, 0.035, o, 1500, 8);
    },
  });

  /* ---------- аудиенции: лейтмотив 8 тактов, второй проход - с подголоском; mood warm/cold ---------- */
  function aud(sp) {
    return (opt) => song(Object.assign({}, sp, {
      acc(X) { sp.acc(X); if (!X.warm && X.pos === 0 && !(X.bar & 3)) fm(X.t, dm(1, X.md, X.R - 24), X.spb * 32, 0.1, X.o, 1, 0.8, 0.2, 1, 1.5); },
    }), opt);
  }
  /* флотские офицеры, правители, ревизоры: медь, клавишные эпохи, барабан, склянки */
  TR.aud_officer = aud({
    r: 67, m: 'maj', mc: 'hmin', spb: 0.28, ch: [1, 5, 4, 5, 1, 4, 5, 1],
    M: mel('1:2 3 4 5:2 8:2 | 7:2 6 5 4:4 | 3:2 4 5 6:2 4:2 | 5:6 r:2 | 8:2 7 6 5:2 3:2 | 4:2 6 5 4:2 3:2 | 2:2 5:2 3:2 2:2 | 1:6 r:2'),
    lead(X, m, d) { brass(X.t, m, d * 0.9, 0.34, X.o, st.era >= 3 ? 1.3 : 1); if (X.pass) eKeys(X.t, m + 12, d, 0.2, X.o); },
    acc(X) {
      const { t, pos, c, md, R, o, spb } = X;
      if (pos === 0) eKeys(t, dm(c, md, R - 24), spb * 2, 0.38, o);
      if (pos === 2 || pos === 4 || pos === 6) chord(t, c, md, R - 12, spb, 0.13, o, eKeys);
      if (X.pass && (pos === 0 || pos === 4)) drm(t, pos ? 'g' : 's', 0.18, o);
      if (X.pass && pos === 6 && (X.bar & 3) === 3) roll(t, spb * 2, 0.04, 0.15, o);
      if (X.s === 0) { bellTone(t, 1047, 1.2, 0.045, o); bellTone(t + 0.35, 1047, 1.2, 0.04, o); }
    },
  });
  /* купцы и пайщики: гусли (с 1880-х балалайка), с 1850-х гармонь, звон монет */
  TR.aud_merchant = aud({
    r: 62, m: 'mix', mc: 'dor', spb: 0.22, g: 2.2, ch: [1, 5, 1, 5, 1, 4, 7, 1],
    M: mel('1 1 3 5 6:2 5:2 | 6 5 4 3 2:4 | 3 3 4 5 6:2 8:2 | 7 6 5 4 5:4 | 8 8 7 6 5:2 3:2 | 4 4 3 2 1:2 3:2 | 2 2 3 2 1:2 0:2 | 1:6 r:2'),
    lead(X, m, d) { eStr(X.t, m + 12, d, 0.68, X.o); if (X.pass && st.era >= 2) garmon(X.t, m, d * 0.85, 0.11, X.o); },
    acc(X) {
      const { t, pos, c, md, R, o } = X;
      if (pos === 0 || pos === 4) eStr(t, dm(c + (pos ? 4 : 0), md, R - 24), X.spb, 0.4, o);
      if (pos === 2 || pos === 6) { if (st.era >= 2 && X.pass) gchord(t, triad(c, md, R - 12), X.spb, 0.045, o); else eStrum(t, triad(c, md, R - 12), 0.22, o); }
      if (X.pass && X.bar === 3 && pos === 4) SFX.coins(t, 0.1, o);
    },
  });
  /* иностранцы: шкиперы, консулы - морская тема в 6/8 на скрипке, судовой колокол, чайки */
  TR.aud_foreign = aud({
    r: 65, rc: 62, m: 'maj', mc: 'dor', spb: 0.2, bp: 6, ch: [1, 4, 5, 5, 1, 4, 5, 1],
    M: mel('1:2 1 3:2 5 | 6:2 5 3:2 1 | 2:2 2 4:2 3 | 2:3 -2:3 | 1:2 1 3:2 5 | 8:2 7 6:2 5 | 4:2 3 2:2 0 | 1:3 r:3'),
    lead(X, m, d) { violin(X.t, m + 12, d * 0.9, 0.22, X.o); if (X.pass) eKeys(X.t, m, d, 0.2, X.o); },
    acc(X) {
      const { t, pos, c, md, R, o } = X;
      if (pos === 0) eKeys(t, dm(c, md, R - 24), X.spb * 2, 0.3, o);
      if (pos === 3) chord(t, c, md, R - 12, X.spb * 1.5, 0.11, o, eKeys);
      if (X.s === 0) { bellTone(t, 988, 1.2, 0.045, o); bellTone(t + 0.3, 988, 1.2, 0.04, o); }
      if (X.s === 30 && rnd() < 0.6) gull(t, 0.03, o);
      if (X.s === 60) swell(t, 5, 0.08, o, 500);
    },
  });
  /* кружки и стачки: тёплое - "Смело, товарищи, в ногу" (1897), холодное - "Варшавянка";
     1-й проход - фортепиано кружка и тихий хор, 2-й - медь, барабан, гул толпы */
  const SMELO = 'r:6 -2:2 | 1:3 1 2:2 3:2 | 1:4 -2:2 -2:2 | 3:3 3 4:2 5:2 | 3:6 r:2 | 5:3 4 3:2 2:2 | 1:3 -2 1:2 3:2 | 2:2 -2:2 0:2 2:2 | 1:6 r:2';
  const VARSH = 'r:6 -2:2 | 1:2 1 1 2:2 2 3 | 4:2 3 2 1:4 | 1:2 1 1 2:2 2 3 | 2:2 1 0 1:4 | 3:2 3 4 5:2 5 6 | 7:2 6 5 4:4 | 5:2 4 3 2:2 0:2 | 1:6 r:2';
  TR.aud_revol = (opt) => {
    const cold = !!(opt && opt.mood === 'cold');
    return song({
      r: 62, m: cold ? 'min' : 'maj', spb: cold ? 0.27 : 0.24, M: mel(cold ? VARSH : SMELO),
      ch: cold ? [1, 1, 4, 1, 5, 3, 7, 5, 1] : [1, 1, 1, 1, 1, 5, 1, 5, 1],
      lead(X, m, d) {
        if (!X.pass) { piano(X.t, m, d, 0.4, X.o); choir(X.t, m - 12, d * 0.9, 0.07, X.o, 0.05); }
        else { brass(X.t, m, d * 0.88, 0.28, X.o, 1.2); piano(X.t, m + 12, d, 0.13, X.o); }
      },
      acc(X) {
        const { t, pos, c, md, R, o, s, pass } = X;
        if (pos === 0 || pos === 4) piano(t, dm(c + (pos ? 4 : 0), md, R - 24), X.spb * 2, 0.24, o);
        if (pos === 2 || pos === 6) chord(t, c, md, R - 12, X.spb, 0.1, o, piano);
        if (pass) { const k = 's.g.s.gg'[pos]; if (k !== '.') drm(t, k, 0.2, o); if (pos === 0) drm(t, 'B', 0.25, o); }
        if (s === X.L) murmur(t, 5, 0.06, o, 10);
      },
    }, { mood: 'warm' });
  };
  /* народы Аляски: звуковая сцена - волны, ветер, вёсла, костёр и стук топора в селении, тихая
     деревянная флейта долгими тонами. Никаких песен и барабанов. melo - флейта ведёт мотив пути С */
  function scape(opt, melo) {
    const cold = !!(opt && opt.mood === 'cold'), md = MODE[cold ? 'dor' : 'lyd'], R = cold ? 62 : 67, WW = [5, 3, 2, 1, 6, 5, 2, 1], M = LM.S.M;
    return {
      spb: 0.5, len: 64, g: 1.6, fn(s, t, P) {
        const o = P.o;
        if (s % 8 === 0) swell(t, 4.5 + rnd(), cold ? 0.15 : 0.12, o, 420 + rnd() * 200);
        if (s % 8 === 4) swell(t, 3.5, 0.07, o, 650);
        if (s % 16 === 2) wind(t, 8, cold ? 0.08 : 0.035, o, cold ? 800 : 600, cold ? 5 : 3);
        if (((s >= 8 && s < 24) || (s >= 40 && s < 56)) && s % 5 === 0) oar(t, 0.14, o);
        if (!cold && s % 16 === 9 && rnd() < 0.6) gull(t, 0.028, o);
        if (!cold && !(s & 31)) crackle(t, 16.2, 0.014, o, 700);
        if (!cold && (s === 28 || s === 30)) axe(t, 0.08, o);
        if (cold && !(s & 31)) fm(t, dm(1, md, R - 24), 15, 0.05, o, 1, 0.6, 0.2, 3, 3);
        if (melo) {
          /* мотив идёт шагом 0.4 с поверх сцены с шагом 0.5 с */
          for (let i = Math.ceil(s * 1.25), b = Math.ceil((s + 1) * 1.25); i < b && i < M.length; i++) {
            const e = M[i]; if (!e) continue;
            const tt = t + i * 0.4 - s * 0.5, m = dm(e.d, md, R + 12, e.a), d = e.n * 0.4;
            flute(tt, m, d * 0.95, 0.2, o, 0.28, 1); flute(tt + 0.05, dm(e.d - 2, md, R + 12, e.a), d * 0.9, 0.08, o, 0.2);
          }
          if (s % 16 === 0) pad(t, LM.S.ch[(s >> 3) & 7], md, R - 12, 7, 0.035, o);
        } else if (s % 8 === 6) flute(t, dm(WW[(s >> 3) & 7], md, R + 12), 2.4, cold ? 0.12 : 0.15, o, 0.3, 1);
      },
    };
  }
  TR.aud_people = (opt) => scape(opt, false);

  /* ---------- гимны и хоралы ---------- */
  /* voice: band - медь и барабан, choir - хор и клавесин, quiet - тихий хор; bells - колокола */
  function hymn(sp) {
    return (opt) => song(Object.assign({ passes: sp.once ? 1 : 2, tail: 4.5 }, sp, {
      lead(X, m, d, e) {
        const v = sp.voice, t = X.t, o = X.o, h = dm(e.d - 2, X.md, X.R, e.a), q = v === 'quiet' ? 0.6 : 1;
        if (v === 'band') {
          brass(t, m, d * 0.92, 0.36, o, st.era >= 3 ? 1.25 : 1);
          if (!X.isLast) brass(t, h, d * 0.92, 0.14, o, 0.8);
          if (X.pass || sp.once) choir(t, m - 12, d * 0.95, 0.09, o, 0.06);
        } else {
          choir(t, m, d * 0.97, 0.17 * q, o, 0.12);
          if (!X.isLast) choir(t, h, d * 0.97, 0.08 * q, o, 0.12);
          harpsi(t, m + 12, (X.pass ? 0.2 : 0.12) * q, o);
        }
        if (X.isLast) {
          for (const x of [2, 4]) { if (v === 'band') brass(t, dm(e.d - x, X.md, X.R), d, 0.2, o, 0.8); else choir(t, dm(e.d - x, X.md, X.R), d, 0.09 * q, o, 0.2); }
          if (v === 'band') { roll(t, 1.4, 0.05, 0.3, o); drm(t + 1.4, 'c', 0.35, o); thud(t + 1.4, 100, 50, 0.5, 0.5, o); }
          if (sp.bells) bellTone(t, dm(1, X.md, X.R - 24), 4, 0.12 * q, o, BELLB);
        }
      },
      acc(X) {
        const { t, pos, c, md, R, o, bp, spb } = X;
        if (pos === 0 && !X.isLast) { if (sp.voice === 'band') brass(t, dm(c, md, R - 24), spb * bp * 0.9, 0.18, o, 0.45); else choir(t, dm(c, md, R - 24), spb * bp * 0.95, 0.1 * (sp.voice === 'quiet' ? 0.6 : 1), o, 0.3); }
        if (sp.voice === 'band' && X.i < X.last) { if (pos === 0) drm(t, 'B', 0.32, o); else if (pos % (bp / 2) === 0) drm(t, 's', 0.18, o); }
        if (sp.bells && X.s === 0) [1319, 1175, 1047, 988, 1319, 1568].forEach((f, k) => bellTone(t + k * 0.16, f, 0.9, 0.035, o));
      },
    }), opt);
  }
  /* "Боже, Царя храни!" (А. Львов, 1833) */
  const S_GOD = { r: 65, m: 'maj', spb: 0.36, ch: [1, 1, 2, 5, 1, 1, 5, 1], M: mel(GOD), voice: 'band' };
  /* "Славься" (М. Глинка, 1836), 3/4 */
  const S_SLAV = { r: 62, m: 'maj', spb: 0.3, bp: 6, ch: [1, 1, 5, 1, 1, 1, 4, 5, 1, 4, 5, 1], voice: 'band', bells: true,
    M: mel('3:4 2:2 | 3:4 1:2 | 4:2 3:2 2:2 | 3:6 | 5:4 4:2 | 5:4 3:2 | 6:2 5:2 4:2 | 5:6 | 8:4 7:2 | 6:4 5:2 | 4:2 3:2 2:2 | 1:6') };
  /* "Коль славен" (Д. Бортнянский, 1794) */
  const KOL = '1:4 2:2 3:2 | 5:4 4:2 3:2 | 2:4 3:2 4:2 | 3:6 r:2 | 5:4 6:2 5:2 | 4:4 3:2 2:2 | 3:2 2:2 1:2 0:2 | 1:6 r:2';
  const S_KOL = { r: 63, m: 'maj', spb: 0.4, ch: [1, 1, 2, 1, 1, 4, 5, 1], M: mel(KOL), voice: 'choir', bells: true };
  /* "Рабочая марсельеза" (мелодия Руже де Лиля, 1792), 16 шагов в такте */
  const S_MARS = { r: 67, m: 'maj', spb: 0.16, bp: 16, ch: [1, 1, 5, 1, 4, 1], voice: 'band',
    M: mel('r:12 -2:3 -2 | -2:4 1:4 1:4 2:4 | 2:4 5:8 3:3 1 | 1:4 3:3 2 0:4 2:4 | 1:4 -1:3 1 -2:8 | 1:16') };
  const S_INTL = { r: 60, m: 'maj', spb: 0.3, ch: [1, 1, 4, 5, 1, 1, 4, 5, 1], M: mel(INTL), voice: 'band' };
  const once = s => Object.assign({ once: true }, s);
  TR.anthem = hymn(once(S_GOD));
  TR.slavsya = hymn(once(S_SLAV));
  TR.kolslaven = hymn(once(S_KOL));
  TR.marseillaise = hymn(once(S_MARS));
  TR.internationale = hymn(once(S_INTL));

  /* ---------- финалы ---------- */
  /* лейтмотив пути как эпилог: 1-й проход - мотив, 2-й - полный состав */
  function lmSong(p, opt, sl = 1.1) {
    const K = LM[p];
    return song({
      r: K.r, m: K.m, spb: K.spb * sl, ch: K.ch, M: K.M, g: p === 'D' ? 2.2 : 1,
      lead(X, m, d) {
        lmVoice(p, X.t, m, d, X.pass ? 1 : 0.85, X.o);
        if (X.pass && p === 'V') garmon(X.t, m, d * 0.85, 0.1, X.o);
        if (X.pass && p === 'K') choir(X.t, m - 12, d, 0.09, X.o, 0.08);
        if (X.pass && p === 'Z') violin(X.t, m, d * 0.95, 0.1, X.o);
      },
      acc(X) {
        const { t, pos, c, md, R, o, spb, pass, bar } = X;
        if (p === 'K') {
          if (pos === 0 || pos === 4) brass(t, dm(c + (pos ? 4 : 0), md, R - 24), spb * 3.5, 0.18, o, 0.5);
          if (pos === 2 || pos === 6) chord(t, c, md, R - 12, spb, 0.07, o, (tt, mm, dd, v, oo) => brass(tt, mm, dd, v, oo, 0.6));
          if (pos === 0) drm(t, 'B', 0.32, o); else if (pos === 4) drm(t, 's', 0.16, o);
          if (bar === 7 && pos === 0) { roll(t, spb * 4, 0.04, 0.22, o); drm(t + spb * 4, 'c', 0.3, o); }
        } else if (p === 'D') {
          if (pos === 0 || pos === 4) gusli(t, dm(c + (pos ? 4 : 0), md, R - 24), 0.45, o);
          if (pos === 2 || pos === 6) strum(t, triad(c, md, R - 12), 0.22, o, 0.012);
          const k = 's.g.s.gg'[pos]; if (k !== '.') drm(t, k, pass ? 0.24 : 0.16, o);
        } else if (p === 'V') {
          if (pos === 0 || pos === 4) garmon(t, dm(c + (pos ? 4 : 0), md, R - 24), spb * 1.5, 0.12, o, 0.5);
          if (pos === 2 || pos === 6) gchord(t, triad(c, md, R - 12), spb * 1.2, 0.04, o);
          if (X.s === 0) gull(t, 0.03, o);
        } else if (p === 'Z') {
          piano(t, dm(c + [-7, -3, 0, 2, 4, 2, 0, -3][pos], md, R - 12), spb * 2, pos ? 0.12 : 0.2, o);
        } else {
          if (pos === 0) { brass(t, dm(c, md, R - 24), spb * 3, 0.17, o, 0.5); drm(t, 'B', 0.35, o); }
          if (pos === 4) { brass(t, dm(c + 4, md, R - 24), spb * 3, 0.14, o, 0.5); drm(t, 'B', 0.22, o); }
          const k = 'f.s.s.ss'[pos]; if (k !== '.') drm(t, k, 0.24, o);
        }
      },
    }, opt);
  }
  /* "Коль славен" тихо; "Интернационал"; свои темы для прочих концовок */
  const USTR = '1:2 2 3 5:2 3:2 | 6:2 5 3 5:4 | 1:2 2 3 5:2 3:2 | 2:6 r:2 | 3:2 5 6 8:2 6:2 | 5:2 3 1 2:4 | 3:2 2 1 -1:2 2:2 | 1:6 r:2';
  const bUs = () => song({
    r: 67, m: 'maj', spb: 0.28, ch: [1, 4, 1, 5, 1, 5, 2, 1], M: mel(USTR),
    lead(X, m, d) { violin(X.t, m + 12, d * 0.9, 0.22, X.o); if (X.pass) piano(X.t, m, d, 0.25, X.o); },
    acc(X) {
      const { t, pos, c, md, R, o } = X;
      if (pos === 0 || pos === 4) piano(t, dm(c + (pos ? 4 : 0), md, R - 24), X.spb * 2, 0.24, o);
      if (pos === 2 || pos === 6) chord(t, c, md, R - 12, X.spb, 0.1, o, piano);
      if (X.s === 0) swell(t, 6, 0.06, o, 450);
    },
  });
  const LIQ = '5:4 4:2 3:2 | 2:4 1:4 | 3:4 2:2 1:2 | 0:6 r:2 | 1:4 3:2 5:2 | 6:4 5:2 4:2 | 3:2 2:2 1:2 0:2 | 1:8';
  const bLiq = () => song({
    r: 57, m: 'hmin', spb: 0.38, ch: [1, 5, 1, 5, 1, 4, 5, 1], M: mel(LIQ),
    lead(X, m, d) { piano(X.t, m + 12, d, 0.36, X.o); if (X.pass) choir(X.t, m, d * 0.95, 0.09, X.o, 0.2); },
    acc(X) {
      const { t, pos, c, md, R, o } = X;
      if (pos === 0) { piano(t, dm(c, md, R - 24), X.spb * 4, 0.24, o); piano(t, dm(c + 4, md, R - 24), X.spb * 4, 0.12, o); }
      if (pos === 4) chord(t, c, md, R - 12, X.spb * 3, 0.08, o, piano);
      if (X.s === 0) bellTone(t, 98, 5, 0.06, o, BELLB);
      if (X.s === 32) wind(t, 6, 0.02, o, 500, 3);
    },
  });
  const FIN = {
    K: o => lmSong('K', o), D: o => lmSong('D', o), V: o => lmSong('V', o), Z: o => lmSong('Z', o), R: o => lmSong('R', o),
    S: () => scape({ mood: 'warm' }, true),
    sold: o => hymn(Object.assign({}, S_KOL, { voice: 'quiet', g: 0.8 }))(o),
    soviet: o => hymn(S_INTL)(o),
    white: bWhite, dominion: bDom, dom: bDom, free: bFree, auto: bAuto, corp: bCorp, usterr: bUs, liquid: bLiq,
  };
  TR.final = (opt) => {
    const p = String((opt && opt.path) || ''), f = FIN[p];
    if (f) return f(opt);
    const d = lmSong('Z', opt); return d; /* неизвестный путь - сдержанно-светлая тема */
  };
  /* старые имена треков (африканская версия) -> новые */
  const T_ALIAS = {
    factory: 'city', europe: 'cabinet', aud_euro: 'aud_officer', anthem_FR: 'marseillaise', anthem_FR2: 'anthem', anthem_GB: 'anthem', anthem_GB2: 'anthem',
    aud_waalo: 'aud_people', aud_cayor: 'aud_people', aud_trarza: 'aud_people', aud_futa: 'aud_people', aud_niumi: 'aud_people', aud_fjallon: 'aud_people', aud_koya: 'aud_people', aud_umar: 'aud_people',
    victory: 'menu', grom: 'menu', god: 'anthem', church: 'kolslaven',
  };

  /* ---------- голосок для печатающегося текста ----------
     тембр по ключу портрета: старейшины, монахи и священники - ниже и мягче; офицеры и чиновники -
     чётко; женщины - выше; прочие - от хеша. Слог - от номера буквы */
  const POR_ELDER = /elder|^toyon|^tl_|^herman|^veniaminov|^monk|^priest|^pomo|^haida|synod/;
  const POR_OFFICER = /officer|captain|gov_navy|golovnin|golovin|zagoskin|whiteoff|redcmd|commissar|minister|revizor|hagemeister|yanovsky|muravyov|chistyakov|wrangel|kupreyanov|etolin|tebenkov|rosenberg|rudakov|voevodsky|furuhjelm|maksutov|skipper|japanese|spanish|navy|gos$/;
  const POR_FEMALE = /_f$|widow/;
  function talkAt(t, por, i, o) {
    const k = String(por || '?'), h = hash(k), step = (hash(h + ':' + (i >> 1)) % 9) - 4;
    let base, type, d = 0.04, vol, fmt, span = 1.5;
    if (POR_FEMALE.test(k)) { base = 205 + (h % 60); type = h & 1 ? 'triangle' : 'square'; vol = type === 'triangle' ? 0.6 : 0.4; fmt = 1500 + (h >>> 8) % 700; span = 1.8; }
    else if (POR_ELDER.test(k)) { base = 80 + (h % 28); type = 'triangle'; d = 0.06; vol = 0.75; fmt = 520 + (h >>> 8) % 280; span = 1.0; }
    else if (POR_OFFICER.test(k)) { base = 112 + (h % 40); type = 'square'; d = 0.03; vol = 0.3; fmt = 1150 + (h >>> 8) % 500; span = 1.3; }
    else { base = 95 + (h % 120); type = ['square', 'sawtooth', 'triangle'][(h >>> 16) % 3]; vol = type === 'triangle' ? 0.7 : 0.5; fmt = 650 + ((h >>> 8) % 800); }
    vblip(t, base * Math.pow(2, step * span / 12), d, vol, o, fmt, type);
  }

  /* ---------- движок: граф, планировщик, кроссфейд ---------- */
  function graph(c) {
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -3; comp.knee.value = 2; comp.ratio.value = 20; comp.attack.value = 0.002; comp.release.value = 0.2;
    const pre = c.createGain(), mus = c.createGain(), sfx = c.createGain();
    mus.connect(pre); sfx.connect(pre); pre.connect(comp);
    return { comp, pre, mus, sfx };
  }
  function init() {
    try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { try { ctx = new AC(); } catch (e2) { ctx = null; return; } }
    const g = graph(ctx);
    g.comp.connect(ctx.destination);
    musBus = g.mus; sfxBus = g.sfx;
    musBus.gain.value = musGain(); sfxBus.gain.value = sfxGain();
    mkNoise(ctx);
    st.timer = setInterval(tick, 50);
    if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('visibilitychange', onVis);
  }
  function onVis() {
    try {
      if (!ctx) return;
      if (document.hidden) { if (ctx.state === 'running') { st.hid = true; quiet(ctx.suspend()); } }
      else if (st.hid) { st.hid = false; quiet(ctx.resume()); }
    } catch (e) { /* нет */ }
  }
  const keyOf = (track, o) => {
    let k = track;
    if (track.startsWith('aud_')) k += '|' + (o.mood === 'cold' ? 'cold' : 'warm');
    if (track === 'final' || (track === 'map' && o.path)) k += '|' + (o.path || '');
    if (track === 'peter' && o.tier) k += '|' + o.tier;
    return k;
  };
  function fadeAll(d) {
    const now = ctx.currentTime;
    for (const P of players) {
      if (P.dying) continue;
      P.dying = true;
      const g = P.out.gain;
      if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(now); else { g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); }
      g.linearRampToValueAtTime(0, now + d);
      P.stopAt = now + d; P.killAt = now + d + 0.15;
    }
    st.cur = null;
  }
  function release(P) {
    try { P.out.disconnect(); } catch (e) { /* уже */ }
    if (P.fx) for (const x of P.fx) { try { x.disconnect(); } catch (e) { /* уже */ } }
  }
  function start(w) {
    const now = ctx.currentTime, had = players.some(p => !p.dying);
    fadeAll(XF);
    const def = TR[w.track](w.opt || {}), out = ctx.createGain(), fin = had && !def.once ? XF : 0.06;
    out.gain.setValueAtTime(Z, now); out.gain.linearRampToValueAtTime(def.g || 1, now + fin);
    out.connect(musBus);
    const P = { key: w.key, w, def, out, o: out, fx: null, step: 0, loop: 0, next: now + (had ? 0.25 : 0.06), stopAt: Infinity, killAt: Infinity, dying: false, done: false };
    if (def.init) { try { def.init(P); } catch (e) { P.o = out; } }
    players.push(P); st.cur = P;
  }
  function tick() {
    try {
      if (!ctx || ctx.state !== 'running') return;
      const now = ctx.currentTime, ahead = now + 0.2;
      for (let i = players.length - 1; i >= 0; i--) {
        const P = players[i];
        if (now >= P.killAt) {
          release(P);
          players.splice(i, 1);
          if (st.cur === P) st.cur = null;
          if (P.def.once && st.want === P.w) st.want = null;
          continue;
        }
        if (P.done) continue;
        if (P.next < now - 0.1) P.next = now + 0.03; /* таймер отстал - не сыпать нотами в прошлое */
        while (P.next < ahead && P.next < P.stopAt) {
          try { P.def.fn(P.step, P.next, P); } catch (e) { oops(e); /* одна нота не должна ронять трек */ }
          P.next += P.def.spb;
          if (++P.step >= P.def.len) {
            if (P.def.once) {
              P.done = true; P.killAt = P.next + P.def.tail;
              if (!P.dying) { const g = P.out.gain; g.setValueAtTime(P.def.g || 1, P.killAt - 0.6); g.linearRampToValueAtTime(0, P.killAt - 0.05); }
              break;
            }
            P.step = 0; P.loop++;
          }
        }
      }
    } catch (e) { /* нет */ }
  }
  /* перезапуск текущего трека с кроссфейдом (смена эпохи или пути) */
  function refresh(test) {
    const P = st.cur;
    if (ctx && st.mus && P && !P.dying && !P.done && test(P)) start(P.w);
  }

  SFX.dudka = SFX.whistle; SFX.bells = SFX.bell; SFX.ship = SFX.steam; SFX.seal = SFX.stamp;
  const api = {
    unlock() {
      try {
        if (!AC) return;
        if (!ctx) init();
        if (!ctx) return;
        if (ctx.state === 'suspended' && !(typeof document !== 'undefined' && document.hidden)) quiet(ctx.resume());
        if (st.want && st.mus && !st.cur) start(st.want);
      } catch (e) { oops(e); }
    },
    sfx(name, opt) {
      try {
        if (!st.sfx || !ctx || ctx.state !== 'running') return;
        const f = SFX[name]; if (!f) return;
        const v = opt && opt.vol != null ? +opt.vol : 1;
        if (!(v > 0)) return;
        f(ctx.currentTime + 0.005, Math.min(v, 2), sfxBus, opt || {});
      } catch (e) { oops(e); }
    },
    music(track, opt) {
      try {
        if (track == null || track === false || track === '') { st.want = null; if (ctx) fadeAll(XF); return; }
        track = String(track);
        if (!TR[track] && T_ALIAS[track]) track = T_ALIAS[track];
        if (!TR[track]) return;
        const o = opt && typeof opt === 'object' ? opt : {}, key = keyOf(track, o);
        if (st.cur && st.cur.key === key && !st.cur.done) { st.want = st.cur.w; return; }
        if (!ctx && st.want && st.want.key === key) return;
        st.want = { track, opt: o, key };
        if (ctx && st.mus) start(st.want);
      } catch (e) { oops(e); }
    },
    setSfx(b) {
      try { st.sfx = !!b; if (ctx) sfxBus.gain.setTargetAtTime(sfxGain(), ctx.currentTime, 0.02); } catch (e) { /* нет */ }
    },
    setMusic(b) {
      try {
        b = !!b; if (b === st.mus) return;
        st.mus = b;
        if (!ctx) return;
        if (!b) fadeAll(0.4); else if (st.want && !st.cur) start(st.want);
      } catch (e) { /* нет */ }
    },
    get sfxOn() { return st.sfx; }, set sfxOn(b) { api.setSfx(b); },
    get musicOn() { return st.mus; }, set musicOn(b) { api.setMusic(b); },
    /* два регулятора 0..1; по умолчанию музыка 0.5, звуки 1 - музыка вчетверо тише */
    setVol(mus, sfx) {
      try {
        if (mus != null && isFinite(+mus)) st.vm = clamp(+mus, 0, 1);
        if (sfx != null && isFinite(+sfx)) st.vs = clamp(+sfx, 0, 1);
        if (ctx) { musBus.gain.setTargetAtTime(musGain(), ctx.currentTime, 0.03); sfxBus.gain.setTargetAtTime(sfxGain(), ctx.currentTime, 0.03); }
      } catch (e) { /* нет */ }
    },
    get vol() { return { mus: st.vm, sfx: st.vs }; },
    setEra(n) {
      try {
        const e = clamp(n | 0, 0, 6); if (e === st.era) return;
        st.era = e; refresh(P => P.def.eraDep);
      } catch (e) { oops(e); }
    },
    get era() { return st.era; },
    setPath(p) {
      try {
        p = p == null ? '' : String(p); if (p === st.path) return;
        st.path = p; refresh(P => P.def.pathDep && !(P.w.opt && P.w.opt.path));
      } catch (e) { oops(e); }
    },
    get path() { return st.path; },
    talk(por, i) {
      try {
        if (!st.sfx || !ctx || ctx.state !== 'running') return;
        i = i | 0; if (i & 1) return;
        const now = ctx.currentTime; if (now - st.talkT < 0.055) return;
        st.talkT = now;
        talkAt(now + 0.003, por, i, sfxBus);
      } catch (e) { oops(e); }
    },
    get tracks() { return Object.keys(TR); },
    get sounds() { return Object.keys(SFX); },
    /* только для тестов: офлайн-рендер звука/трека -> { peak (после лимитера), peakPre, rms };
       opt.era, opt.curPath (текущий путь), прочее - как в music()/sfx() */
    _render(kind, name, secs, opt) {
      return new Promise(res => {
        const OAC = W.OfflineAudioContext || W.webkitOfflineAudioContext;
        if (!OAC) return res(null);
        const save = [ctx, musBus, sfxBus], era = st.era, path = st.path;
        try {
          const sr = 32000, oc = new OAC(2, Math.ceil(secs * sr), sr), g = graph(oc), mg = oc.createChannelMerger(2);
          g.comp.connect(mg, 0, 0); g.pre.connect(mg, 0, 1); mg.connect(oc.destination);
          g.mus.gain.value = musGain(); g.sfx.gain.value = SFX_MAX * st.vs;
          ctx = oc; musBus = g.mus; sfxBus = g.sfx; mkNoise(oc);
          opt = opt || {};
          if (opt.era != null) st.era = clamp(opt.era | 0, 0, 6);
          if (opt.curPath != null) st.path = String(opt.curPath);
          if (kind === 'sfx') SFX[name](0.05, opt.vol || 1, sfxBus, opt);
          else if (kind === 'talk') { for (let i = 0; i < 24; i += 2) talkAt(0.05 + i * 0.03, name, i, sfxBus); }
          else {
            const def = TR[TR[name] ? name : T_ALIAS[name]](opt), o = oc.createGain(), P = { o, out: o, fx: null, step: 0, loop: 0 };
            o.gain.value = def.g || 1; o.connect(musBus);
            if (def.init) def.init(P);
            for (let t = 0.05; t < secs; t += def.spb) { def.fn(P.step, t, P); if (++P.step >= def.len) { if (def.once) break; P.step = 0; P.loop++; } }
          }
          [ctx, musBus, sfxBus] = save; st.era = era; st.path = path;
          oc.startRendering().then(buf => {
            const a = buf.getChannelData(0), b = buf.getChannelData(1);
            let pk = 0, pp = 0, sq = 0;
            for (let i = 0; i < a.length; i++) { const x = Math.abs(a[i]), y = Math.abs(b[i]); if (x > pk) pk = x; if (y > pp) pp = y; sq += a[i] * a[i]; }
            res({ peak: pk, peakPre: pp, rms: Math.sqrt(sq / a.length) });
          }, () => res(null));
        } catch (e) { [ctx, musBus, sfxBus] = save; st.era = era; st.path = path; res({ error: String(e && e.stack || e) }); }
      });
    },
  };
  return api;
})();
