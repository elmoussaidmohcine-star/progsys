'use strict';
// ZENQA — sound effects are synthesised with WebAudio; the radio plays real recordings (music/CREDITS.md).
(function (G) {
  const A = G.audio = { vol: 0.8, ctx: null, station: 0, stations: ['Gnawa — Jemaa el-Fna', 'Guembri & Lila', 'Amazigh — Atlas I', 'Amazigh — Atlas II', 'Aïta 1929 — Casablanca', 'Radio off'] };
  let ctx, master, noiseBuf, eng, skid, siren, music, nextNote = 0, stepN = 0, mel = 4, radioOn = false;
  const HIJAZ = [0, 1, 4, 5, 7, 8, 10, 12, 13, 16, 17, 19];
  const hz = n => 146.83 * Math.pow(2, n / 12);
  A.unlock = function () {
    A.bless();
    if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => { }); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ctx = A.ctx = new AC(); master = ctx.createGain(); master.gain.value = A.vol;
      const comp = ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      // engine
      eng = { o1: ctx.createOscillator(), o2: ctx.createOscillator(), f: ctx.createBiquadFilter(), g: ctx.createGain() };
      eng.o1.type = 'sawtooth'; eng.o2.type = 'square'; eng.f.type = 'lowpass'; eng.f.frequency.value = 500; eng.g.gain.value = 0;
      eng.o1.connect(eng.f); eng.o2.connect(eng.f); eng.f.connect(eng.g); eng.g.connect(master); eng.o1.start(); eng.o2.start();
      // tyres
      skid = { s: ctx.createBufferSource(), f: ctx.createBiquadFilter(), g: ctx.createGain() };
      skid.s.buffer = noiseBuf; skid.s.loop = true; skid.f.type = 'bandpass'; skid.f.frequency.value = 1500; skid.f.Q.value = 2.5; skid.g.gain.value = 0;
      skid.s.connect(skid.f); skid.f.connect(skid.g); skid.g.connect(master); skid.s.start();
      // siren
      siren = { o: ctx.createOscillator(), l: ctx.createOscillator(), lg: ctx.createGain(), g: ctx.createGain() };
      siren.o.type = 'square'; siren.o.frequency.value = 760; siren.l.type = 'square'; siren.l.frequency.value = 1.1; siren.lg.gain.value = 160; siren.g.gain.value = 0;
      siren.l.connect(siren.lg); siren.lg.connect(siren.o.frequency); const sf = ctx.createBiquadFilter(); sf.type = 'lowpass'; sf.frequency.value = 1800;
      siren.o.connect(sf); sf.connect(siren.g); siren.g.connect(master); siren.o.start(); siren.l.start();
      music = ctx.createGain(); music.gain.value = 0; A._an = ctx.createAnalyser(); music.connect(A._an); A._am = ctx.createAnalyser(); master.connect(A._am); const mf = ctx.createBiquadFilter(); mf.type = 'lowpass'; mf.frequency.value = 5200; music.connect(mf); mf.connect(master);
    } catch (e) { ctx = A.ctx = null; }
  };
  A.setVol = v => { A.vol = v; if (master) master.gain.value = v; };
  const att = (x, z, range) => { if (x === undefined) return 1; const p = G.player; return G.clamp(1 - G.dist(x, z, p.x, p.z) / (range || 70), 0, 1); };
  function noise(vol, dur, freq, type, q, dest) {
    if (!ctx || vol <= 0.004) return; const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; s.loop = true; f.type = type || 'lowpass'; f.frequency.value = freq; f.Q.value = q || 0.7;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest || master); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  function tone(vol, dur, f0, f1, type, delay, dest) {
    if (!ctx || vol <= 0.004) return; const t = ctx.currentTime + (delay || 0), o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(dest || master); o.start(t); o.stop(t + dur + 0.05);
  }
  A.crash = (vol, x, z, kind) => { const a = att(x, z, 80) * vol; noise(a * 0.9, 0.35, kind === 'wood' ? 900 : 1600, 'lowpass'); tone(a * 0.6, 0.18, 150, 50, 'triangle'); if (kind === 'glass' || vol > 0.7) noise(a * 0.4, 0.5, 5000, 'highpass'); };
  A.boom = (x, z) => { const a = att(x, z, 260); noise(a * 1.4, 1.6, 420, 'lowpass'); tone(a * 1.2, 1.0, 90, 28, 'sine'); };
  A.thud = (x, z) => { const a = att(x, z, 40); tone(a * 0.7, 0.12, 170, 60, 'sine'); noise(a * 0.3, 0.08, 800, 'lowpass'); };
  A.door = () => { tone(0.3, 0.08, 120, 70, 'square'); noise(0.2, 0.06, 1200, 'lowpass'); };
  A.pickup = () => { tone(0.22, 0.14, 880, 0, 'triangle'); tone(0.22, 0.3, 1318, 0, 'triangle', 0.09); };
  A.spray = () => { noise(0.35, 0.9, 5200, 'highpass'); };
  A.sting = n => {
    if (n === 0) [9, 8, 5, 4, 1, 0].forEach((s, k) => tone(0.22, 0.5, hz(HIJAZ[s] - 0), 0, 'sawtooth', k * 0.16));
    else if (n === 1) { tone(0.2, 0.25, 660, 0, 'square'); tone(0.2, 0.35, 880, 0, 'square', 0.12); }
    else[0, 2, 4, 7, 9, 11].forEach((s, k) => tone(0.2, 0.45, hz(HIJAZ[s] + 12), 0, 'triangle', k * 0.09));
  };
  A.horn = (x, z, bike, own) => { const a = (own ? 0.3 : att(x, z, 60) * 0.2); if (bike) tone(a, 0.28, 620, 600, 'square'); else { tone(a, 0.4, 415, 410, 'square'); tone(a, 0.4, 523, 518, 'square'); } };
  A.everywhere = false;
  A.setStation = function (k, quiet) { const n = A.stations.length; A.station = ((k % n) + n) % n; const st = A.station, tr = st < LISTS.length ? LISTS[st][pos[st].k][1] : ''; if (!quiet) G.hud.toast(A.stations[st], G.player.veh || A.everywhere ? (tr ? '♪ ' + tr : 'Radio') : 'Plays in vehicles — or turn on “Music on foot” in the pause menu'); if (G.ui && G.ui.saveSettings) G.ui.saveSettings(); };
  A.nextStation = function () { A.setStation(A.station + 1); };
  A.nextTrack = function () { const st = A.station; if (st >= LISTS.length) return; pos[st].k = (pos[st].k + 1) % LISTS[st].length; pos[st].t = 0; if (cur === st) load(st, true); };
  for (const ev of ['pointerdown', 'keydown', 'touchend']) addEventListener(ev, () => { if (ctx && ctx.state !== 'running') ctx.resume().catch(() => { }); }, true);

  // --- generative radio: darbuka pattern + plucked melody in Hijaz
  A.shot = (x, z, own, k) => { const a = (own ? 0.9 : att(x, z, 110) * 0.6) * (k || 1); noise(a, 0.16, 2400, 'lowpass'); noise(a * 0.5, 0.05, 6000, 'highpass'); tone(a * 0.8, 0.12, 160, 45, 'triangle'); };
  // --- radio: real recordings (see music/CREDITS.md)
  const LISTS = [
    [['music/gnawa16.mp3', 'Maâlem Kouyou — Jemaa el-Fna (16)'], ['music/gnawa24.mp3', 'Maâlem Kouyou — Jemaa el-Fna (24)'], ['music/gnawa07.mp3', 'Maâlem Kouyou — Jemaa el-Fna (07)']],
    [['music/guembri.mp3', 'Maâlem Amam — Luksa'], ['music/lila11.mp3', 'Maâlem Aziz Arradi — Soyo Kaminala'], ['music/guembri01.mp3', 'Maâlem Amam — Guembri solo'], ['music/lila.mp3', 'Maâlem Aziz Arradi — Tbel']],
    [['music/amazigh11.mp3', 'Amazigh Festival 2 — 11'], ['music/amazigh7.mp3', 'Amazigh Festival 2 — 7'], ['music/amazigh8.mp3', 'Amazigh Festival 2 — 8'], ['music/amazigh10.mp3', 'Amazigh Festival 2 — 10']],
    [['music/amazigh1.mp3', 'Amazigh Festival 1 — 1'], ['music/amazigh3.mp3', 'Amazigh Festival 1 — 3'], ['music/amazigh5.mp3', 'Amazigh Festival 1 — 5']],
    [['music/aita1929.mp3', 'Chikha Aicha El Hertitia — Âaita Baidaouiya']]
  ];
  const pos = LISTS.map(() => ({ k: 0, t: 0 }));
  let el = null, cur = -1, wantVol = 0, failed = false;
  function ensureEl() {
    if (el) return el;
    el = A._el = new Audio(); el.preload = 'auto'; el.volume = 0;
    el.addEventListener('ended', () => { if (cur < 0) return; pos[cur].k = (pos[cur].k + 1) % LISTS[cur].length; pos[cur].t = 0; load(cur, true); });
    el.addEventListener('error', () => { failed = true; });
    return el;
  }
  function load(si, announce) {
    const tr = LISTS[si][pos[si].k]; failed = false; el.src = tr[0];
    const seek = pos[si].t; if (seek > 1) el.addEventListener('loadedmetadata', () => { try { el.currentTime = seek; } catch (e) { } }, { once: true });
    const p = el.play(); if (p && p.catch) p.catch(() => { });
    A.track = tr[1]; if (announce && (G.player.veh || A.everywhere) && G.hud) G.hud.toast(A.stations[si], '♪ ' + tr[1]);
  }
  function radio(si, vol) {
    ensureEl();
    if (si !== cur) {
      if (cur >= 0 && !el.paused) pos[cur].t = el.currentTime || 0;
      cur = si;
      if (si < 0) el.pause(); else load(si, false);
    } else if (si >= 0 && el.paused && !failed) { const p = el.play(); if (p && p.catch) p.catch(() => { }); }
    const v = G.clamp(vol * A.vol, 0, 1); if (Math.abs(el.volume - v) > 0.01) el.volume = v;
  }
  // browsers only let audio start from a click or key press: bless the player element then
  A.bless = function () { if (!ab) { ab = A._ab = new Audio(); ab.loop = true; ab.preload = 'auto'; ab.volume = 0; ab.src = AMB.street; const p = ab.play(); if (p && p.then) p.then(() => { if (!abCur) ab.pause(); }).catch(() => { }); } ensureEl(); if (cur < 0 && !el.src) { el.src = LISTS[0][0][0]; el.volume = 0; const p = el.play(); if (p && p.then) p.then(() => { if (cur < 0) el.pause(); }).catch(() => { }); } };
  // --- real voices: short recordings placed in space (pan + distance)
  const vbuf = {}; let vact = 0;
  A.voice = function (url, x, z, rate, k) {
    if (!ctx || ctx.state !== 'running' || vact >= 4) return;
    const pl = G.player, d = G.dist(x, z, pl.x, pl.z), a = G.clamp(1 - d / 36, 0, 1) * (k || 1); if (a < 0.04) return;
    let pan = 0; if (d > 0.5 && G.camera) { G.camera.getWorldDirection(vd); const fl = Math.hypot(vd.x, vd.z) || 1; pan = G.clamp(((x - pl.x) * -vd.z + (z - pl.z) * vd.x) / (fl * d), -1, 1) * 0.75; }
    const c = vbuf[url];
    if (c === 1) return;
    if (c === 2) { try { const e = new Audio(url); e.volume = G.clamp(a * A.vol, 0, 1); e.playbackRate = rate || 1; vact++; e.onended = e.onerror = () => { vact--; }; const p = e.play(); if (p && p.catch) p.catch(() => { vact--; }); } catch (e) { } return; }
    const go = b => { try { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = rate || 1; g.gain.value = a * 1.5; s.connect(g); if (ctx.createStereoPanner) { const pn = ctx.createStereoPanner(); pn.pan.value = pan; g.connect(pn); pn.connect(master); } else g.connect(master); vact++; s.onended = () => { vact--; }; s.start(); } catch (e) { } };
    if (c) return go(c);
    vbuf[url] = 1;
    fetch(url).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(ab => new Promise((res, rej) => ctx.decodeAudioData(ab, res, rej))).then(b => { vbuf[url] = b; go(b); }).catch(() => { vbuf[url] = 2; });
  };
  const vd = new THREE.Vector3();
  // --- real street ambience recorded in Marrakech, chosen by district
  const AMB = { jemaa: 'voices/amb_jemaa.mp3', market: 'voices/amb_market.mp3', street: 'voices/amb_street.mp3' };
  let ab = null, abCur = '', abVol = 0;
  A.ambience = true;
  function ambience(dt, on) {
    if (!ab) return;
    const pl = G.player, Z = G.Z, z = G.map.zoneAt(pl.x, pl.z);
    let want = '', k = 0;
    if (on && A.ambience) {
      if (z === Z.JEMAA || z === Z.KOUTOUBIA) { want = 'jemaa'; k = 0.6; } else if (z === Z.MEDINA || z === Z.SOUK || z === Z.KASBAH) { want = 'market'; k = 0.55; } else if (z === Z.GUELIZ || z === Z.HIVERNAGE || z === Z.INDUSTRIAL) { want = 'street'; k = 0.4; }
      if (pl.veh) k *= 0.45;
      const h = G.game.hour; if (h < 6 || h > 23) k *= 0.35;
    }
    const target = want === abCur ? k : 0;
    abVol = G.damp(abVol, target, 2.2, dt);
    if (want !== abCur && abVol < 0.03) { abCur = want; if (want) { ab.src = AMB[want]; ab.addEventListener('loadedmetadata', () => { try { ab.currentTime = Math.random() * Math.max(0, (ab.duration || 60) - 30); } catch (e) { } }, { once: true }); const p = ab.play(); if (p && p.catch) p.catch(() => { }); } else ab.pause(); }
    else if (abCur && ab.paused && on) { const p = ab.play(); if (p && p.catch) p.catch(() => { }); }
    const v = G.clamp(abVol * A.vol, 0, 1); if (Math.abs(ab.volume - v) > 0.01) ab.volume = v;
    if (!on && abVol < 0.02 && !ab.paused) ab.pause();
  }
  A.update = function (dt, paused) {
    if (!ctx) return;
    const pl = G.player, v = pl.veh, play = G.game.state === 'play' || G.game.state === 'cut', t = ctx.currentTime;
    let eg = 0, sg = 0, sir = 0;
    if (v && play && !paused && !v.wreck) {
      const sp = Math.abs(v.vf), r = sp / v.def.maxSp, gearR = (r * 4) % 1, base = v.def.bike ? 95 : v.def.mass > 2500 ? 42 : 58;
      const f = base * (1 + 0.55 * gearR + r * 0.9) + Math.abs(v.in.thr) * 8;
      eng.o1.frequency.setTargetAtTime(f, t, 0.05); eng.o2.frequency.setTargetAtTime(f * 0.5, t, 0.05); eng.f.frequency.setTargetAtTime(380 + r * 900 + Math.abs(v.in.thr) * 300, t, 0.08);
      eg = 0.07 + Math.abs(v.in.thr) * 0.05; sg = G.clamp((v.slip - 0.25) * 0.5, 0, 0.22) * (sp > 3 ? 1 : 0);
      if (v.siren) sir = 0.1;
    }
    if (play && !paused) for (const o of G.veh.list) { if (o.siren && o !== v) { const a = att(o.x, o.z, 170) * 0.12; if (a > sir) sir = a; } }
    if (v && !v.def.cop && A.station < LISTS.length) eg *= 0.45;
    eng.g.gain.setTargetAtTime(eg, t, 0.08); skid.g.gain.setTargetAtTime(sg, t, 0.05); siren.g.gain.setTargetAtTime(sir, t, 0.15);
    // radio in vehicles; on foot, the gnawa troupes can be heard around Jemaa el-Fnaa
    let si = -1, mg = 0;
    if (play && !paused) {
      if (v && !v.def.cop && A.station < LISTS.length) { si = A.station; mg = 0.9; }
      else if (!v && A.everywhere && A.station < LISTS.length) { si = A.station; mg = 0.7; }
      else if (!v) { const d = G.dist(pl.x, pl.z, 200, -100); if (d < 130) { si = 0; mg = 0.75 * (1 - d / 130); } }
    }
    radio(si, mg);
    ambience(dt, play && !paused);
  };
})(window.G);
