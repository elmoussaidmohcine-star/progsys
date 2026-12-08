'use strict';
// ZENQA — all sound is synthesised with WebAudio: engine, tyres, crashes, sirens and a little generative radio.
(function (G) {
  const A = G.audio = { vol: 0.8, ctx: null, station: 0, stations: ['Radio Zenqa — Chaâbi', 'Gnawa FM — Guembri & qraqeb', 'Al-Âla — Oud andalou', 'Ahwach — Atlas', 'Radio off'] };
  let ctx, master, noiseBuf, eng, skid, siren, music, nextNote = 0, stepN = 0, mel = 4, radioOn = false;
  const HIJAZ = [0, 1, 4, 5, 7, 8, 10, 12, 13, 16, 17, 19];
  const hz = n => 146.83 * Math.pow(2, n / 12);
  A.unlock = function () {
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
      setInterval(() => { if (ctx && ctx.state === 'running' && A._si >= 0) { try { schedule(A._si); } catch (e) { } } }, 90);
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
  A.nextStation = function () { A.station = (A.station + 1) % A.stations.length; G.hud.toast(A.stations[A.station], G.player.veh ? 'Radio  ·  R to change' : 'Radio (plays in vehicles)'); };
  for (const ev of ['pointerdown', 'keydown', 'touchend']) addEventListener(ev, () => { if (ctx && ctx.state !== 'running') ctx.resume().catch(() => { }); }, true);

  // --- generative radio: darbuka pattern + plucked melody in Hijaz
  A.shot = (x, z, own) => { const a = own ? 0.9 : att(x, z, 110) * 0.6; noise(a, 0.16, 2400, 'lowpass'); noise(a * 0.5, 0.05, 6000, 'highpass'); tone(a * 0.8, 0.12, 160, 45, 'triangle'); };
  // styles: drum pattern (1 dum, 2 tek, 3 qraqeb), scale in semitones (quarter tones allowed), lead voice
  const STY = [
    { spb: 0.135, pat: [1, 0, 2, 0, 1, 1, 2, 0, 1, 0, 2, 2, 1, 1, 2, 0], sc: HIJAZ, oct: 12, dens: 0.62, dur: 0.3, voice: 'pluck', bass: 0.2 },
    { spb: 0.15, pat: [3, 0, 3, 3, 0, 3, 3, 0, 3, 3, 0, 3], sc: [0, 3, 5, 7, 10, 12, 15, 17], oct: -12, dens: 0.8, dur: 0.34, voice: 'guembri', bass: 0, clap: [0, 6] },
    { spb: 0.2, pat: [1, 0, 0, 2, 0, 0, 1, 0, 2, 0, 0, 0, 1, 0, 2, 0], sc: [0, 2, 3.5, 5, 7, 9, 10.5, 12, 14, 15.5, 17], oct: 0, dens: 0.5, dur: 0.75, voice: 'pluck', bass: 0.22, trem: true },
    { spb: 0.19, pat: [1, 0, 0, 2, 0, 2, 1, 0, 2, 0, 0, 2], sc: [0, 2, 5, 7, 9, 12, 14, 17], oct: 12, dens: 0.42, dur: 0.6, voice: 'flute', bass: 0 }
  ];
  let style = -1;
  function pluck(n, t, vol, dur, kind) {
    const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter(); o.frequency.value = hz(n);
    if (kind === 'flute') { o.type = 'sine'; const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 5.5; lg.gain.value = hz(n) * 0.012; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.1); f.type = 'lowpass'; f.frequency.value = 2400; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol * 1.3, t + 0.06); g.gain.setValueAtTime(vol * 1.1, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.001, t + dur); noiseAt(t, vol * 0.12, 0.08, 4200); }
    else { o.type = kind === 'guembri' ? 'triangle' : 'sawtooth'; f.type = 'lowpass'; f.frequency.setValueAtTime(kind === 'guembri' ? 900 : 2600, t); f.frequency.exponentialRampToValueAtTime(kind === 'guembri' ? 180 : 500, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol * (kind === 'guembri' ? 2.2 : 1), t + 0.006); g.gain.exponentialRampToValueAtTime(0.001, t + dur); if (kind === 'guembri') noiseAt(t, vol * 0.5, 0.03, 900); }
    o.connect(f); f.connect(g); g.connect(music); o.start(t); o.stop(t + dur + 0.05);
  }
  function noiseAt(t, vol, dur, freq, q) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q || 3; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(f); f.connect(g); g.connect(music); s.start(t, Math.random()); s.stop(t + dur + 0.03); }
  function drum(kind, t) {
    if (kind === 1) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.16); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.24); o.connect(g); g.connect(music); o.start(t); o.stop(t + 0.3); }
    else if (kind === 2) noiseAt(t, 0.3, 0.07, 3400);
    else { noiseAt(t, 0.22, 0.05, 6500, 7); const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'square'; o.frequency.value = 2950 + Math.random() * 200; g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.045); o.connect(g); g.connect(music); o.start(t); o.stop(t + 0.06); }
  }
  function schedule(si) {
    const S = STY[si], L = S.pat.length; if (si !== style) { style = si; stepN = 0; mel = 3; nextNote = 0; }
    if (nextNote < ctx.currentTime) nextNote = ctx.currentTime + 0.05;
    while (nextNote < ctx.currentTime + 0.45) {
      const k = stepN % L, bar = Math.floor(stepN / L);
      if (S.pat[k]) drum(S.pat[k], nextNote);
      if (S.clap && S.clap.indexOf(k) >= 0 && bar % 2) noiseAt(nextNote, 0.25, 0.09, 1500, 1.2);
      const on = S.voice === 'guembri' ? (k % 3 !== 1) : (k % 2 === 0);
      if (on && Math.random() < S.dens) {
        mel += [-2, -1, -1, 1, 1, 2, 0][Math.floor(Math.random() * 7)]; if (k === 0 && bar % 4 === 0) mel = [0, 2, 4][Math.floor(Math.random() * 3)];
        mel = G.clamp(mel, 0, S.sc.length - 1); const n = S.sc[mel] + S.oct;
        pluck(n, nextNote, 0.16, S.dur, S.voice); if (S.trem && Math.random() < 0.35) { pluck(n, nextNote + S.spb * 0.5, 0.1, S.dur * 0.5, S.voice); pluck(n, nextNote + S.spb * 0.75, 0.08, S.dur * 0.4, S.voice); }
      }
      if (S.bass && k === 0) pluck(S.sc[bar % 4 === 3 ? 1 : 0] - 12, nextNote, S.bass, 0.9, 'pluck');
      nextNote += S.spb; stepN++;
    }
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
    if (v && !v.def.cop && A.station < STY.length) eg *= 0.45;
    eng.g.gain.setTargetAtTime(eg, t, 0.08); skid.g.gain.setTargetAtTime(sg, t, 0.05); siren.g.gain.setTargetAtTime(sir, t, 0.15);
    // radio in cars; on foot, a gnawa troupe can be heard around Jemaa el-Fnaa
    let si = -1, mg = 0;
    if (play && !paused) {
      if (v && !v.def.cop && A.station < STY.length) { si = A.station; mg = 1.5; }
      else if (!v) { const d = G.dist(pl.x, pl.z, 200, -100); if (d < 120) { si = 1; mg = 1.2 * (1 - d / 120); } }
    }
    if (mg !== radioOn) { radioOn = mg; music.gain.setTargetAtTime(mg, t, 0.3); }
    A._si = si;
  };
})(window.G);
