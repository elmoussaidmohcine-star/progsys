'use strict';
// ZENQA — story jobs, taxi fares.
(function (G) {
  const M = G.map, T = G.T, V = G.veh, P = G.peds, POL = G.police, TR = G.traffic, MK = G.markers, PK = G.pickups, game = G.game, hud = G.hud, I = G.input;
  const MS = G.missions = { done: [], total: 7, active: null, contacts: {}, fare: null };
  const pl = () => G.player;
  const MINT = 0x4ee0c8, SAFF = 0xf5b82e;
  const WHO = {
    zahra: { name: 'Mi Zahra', letter: 'Z', pos: 'zineb', look: { av: 'Female_Adult_06', robe: G.hex(0x2f9a94), top: G.hex(0x2f9a94), bot: G.hex(0x257a75), hat: 3, hatCol: G.hex(0xf2ead8), fem: true } },
    hamza: { name: 'Hamza', letter: 'H', pos: 'hamzaSpot', look: { av: 'Male_Adult_08', top: G.hex(0x2f5f9a), bot: G.hex(0x2a2a30), hat: 0, hatCol: null, fem: false } },
    salma: { name: 'Salma', letter: 'S', pos: 'hamza', look: { av: 'Female_Adult_09', top: G.hex(0x3a6ea8), bot: G.hex(0x2a2a30), hat: 0, hatCol: null, fem: true } },
    lahcen: { name: 'Ba Lahcen', letter: 'L', pos: 'pavilion', look: { av: 'Male_Adult_15', robe: G.hex(0xd8c9a8), top: G.hex(0xd8c9a8), bot: G.hex(0xb0a080), hat: 1, hatCol: G.hex(0xe9e2d0), fem: false } }
  };

  // --- helpers
  let S = null;                       // running mission state
  const say = (who, t) => hud.say(who, t);
  function roadNear(x, z, minD, maxD, mask) {
    for (let k = 0; k < 60; k++) {
      const a = Math.random() * 6.283, d = minD + Math.random() * (maxD - minD), c = M.nearestRoad(x + Math.sin(a) * d, z + Math.cos(a) * d, mask || G.MASK.car, 4);
      if (!c) continue; const cx = G.cellX(c[0]), cz = G.cellZ(c[1]), dd = G.dist(cx, cz, x, z); if (dd < minD * 0.7 || dd > maxD * 1.3) continue;
      const f = M.flow[M.idx(c[0], c[1])]; let h = -1; for (let q = 0; q < 4; q++) if (f & (1 << q)) h = q;
      if (h < 0) for (let q = 0; q < 4; q++) if (G.isRoadT(M.typeAt(c[0] + G.DX[q], c[1] + G.DZ[q]))) h = q;
      if (h >= 0) return { i: c[0], j: c[1], h, x: cx, z: cz };
    }
    return null;
  }
  function target(x, z, r, label, o) { clearTarget(); S.mk = MK.add(x, z, r, MINT, { beam: true, blip: 'dest', label, h: 2.2 }); S.tgt = Object.assign({ x, z, r }, o || {}); }
  function clearTarget() { if (S && S.mk) { MK.remove(S.mk); S.mk = null; } if (S) S.tgt = null; }
  const atTarget = () => S.tgt && G.dist(pl().x, pl().z, S.tgt.x, S.tgt.z) < S.tgt.r + (pl().veh ? 1.5 : 0.3);
  const stopped = () => !pl().veh || Math.abs(pl().veh.vf) < 2.5;
  const inVeh = v => pl().veh === v;
  function mveh(type, at, o) { const v = V.spawn(type, at.x, at.z, at.th || 0, Object.assign({ keep: true, mission: true }, o || {})); if (v) { v.keepAlive = true; S.vehs.push(v); } return v; }
  function vehBlip(v) { S.dyn = v ? [{ get x() { return v.x; }, get z() { return v.z; }, kind: 'dest', big: true }] : []; }
  const lost = v => !v || v.gone || v.wreck;
  // armed enemy on foot (always a man)
  function thug(x, z, hold) {
    const O = { hit: false, x: 0, z: 0 }; if (G.col.resolve(x, z, 0.5, O, 0.5)) { x = O.x; z = O.z; }
    const tops = [0x22252b, 0x3a2a22, 0x2a3340, 0x40342a];
    const p = P.add(x, z, 'thug', { skin: G.hex(0xb07a52), top: G.hex(tops[(Math.random() * 4) | 0]), bot: G.hex(0x1a1a1e), robe: null, hat: 0, hatCol: null, s: 1, fem: false }, { keep: true, state: 'thug', thug: true, hp: 55, hold: hold || 11 });
    if (p) S.thugs.push(p); return p;
  }
  const alive = () => S.thugs.filter(p => !p.gone && p.state !== 'dead');
  const thugBlips = () => alive().map(p => ({ x: p.x, z: p.z, kind: 'target' }));
  function give(k, ammo) { const q = pl(); q.guns[k] = true; q.am[k] = (q.am[k] || 0) + ammo; if (G.extras) G.extras.setWeapon(k, true); hud.toast(G.extras.weapons[k].name, 'Press ' + (k + 1) + ' or X to draw it'); }
  function hunters(dt, max, every) {
    S.wave -= dt; S.gang = S.gang.filter(v => !v.gone);
    if (S.wave <= 0 && S.gang.filter(v => !v.wreck).length < max) { S.wave = every; const c = roadNear(pl().x, pl().z, 70, 120, G.MASK.car); if (c) { const v = TR.spawnAt('gang', c.i, c.j, c.h, 'hunter', { mission: true }); if (v) { S.gang.push(v); return v; } } }
    return null;
  }
  const gangBlips = () => S.gang.filter(v => !v.gone && !v.wreck).map(v => ({ x: v.x, z: v.z, kind: 'target' }));
  const calmGang = () => { for (const v of S.gang) if (!v.gone && v.ai) { v.ai.mode = 'traffic'; v.ai.mask = G.MASK.car; } };

  // ------------------------------------------------------------------ SFEYGUA — Les nuits de Marrakech
  const WALK = [T.ALLEY, T.MSTREET, T.PLAZA, T.STREET];
  function cellsNear(pos, rMin, rMax, n, sep, types) {
    const out = []; types = types || WALK;
    for (let k = 0; k < 900 && out.length < n; k++) {
      const a = Math.random() * 6.283, d = rMin + Math.random() * (rMax - rMin), i = G.toCell(pos.x + Math.sin(a) * d), j = G.toCell(pos.z + Math.cos(a) * d);
      if (!M.inb(i, j) || types.indexOf(M.typeAt(i, j)) < 0) continue; const x = G.cellX(i), z = G.cellZ(j);
      if (out.some(u => G.dist(u.x, u.z, x, z) < sep)) continue; out.push({ x, z });
    }
    while (out.length < n) { const a = out.length * 2.1; out.push({ x: pos.x + Math.sin(a) * rMin, z: pos.z + Math.cos(a) * rMin }); }
    return out;
  }
  function flames(x, z) {
    const y = M.groundY(x, z);
    if (Math.random() < 0.7) G.fx.spawn(x + (Math.random() - 0.5) * 2.4, y + 0.3 + Math.random() * 1.6, z + (Math.random() - 0.5) * 2.4, (Math.random() - 0.5), 2 + Math.random() * 2, (Math.random() - 0.5), Math.random() < 0.55 ? [1, 0.5, 0.1] : [0.08, 0.08, 0.08], 0.8, 1.0, 2.8, 1.4, 0.6, 1);
    G.fx.light(x, y + 1.2, z, 1, 0.55, 0.12, 0.9, 3 + Math.random());
  }
  function npc(x, z, look, o) { const p = P.add(x, z, 'civ', look || null, Object.assign({ keep: true, npc: true, state: 'idle', th: Math.random() * 6.28 }, o || {})); if (p) S.npcs.push(p); return p; }
  // guards that have not noticed you yet; k = how fast they notice
  function stealth(dt, k) {
    let seen = false; const q = pl();
    for (const t of alive()) { if (!t.passive) continue; const d = G.dist(t.x, t.z, q.x, q.z); if (d < 13 && G.col.los(t.x, t.z, q.x, q.z)) { seen = true; S.sus += dt * k * (d < 5 ? 2.5 : 1) * (q.speed > 4.2 ? 2 : 1); } }
    if (!seen) S.sus = Math.max(0, S.sus - dt * 0.12);
    hud.meter('Suspicion', Math.min(1, S.sus), 'var(--clay)'); return S.sus;
  }
  // a standing place near a point that is not inside a wall or a kiosk
  function freeSpot(c) {
    const O = { hit: false, x: 0, z: 0 }, sh = (G.extras && G.extras.shops) || [];
    for (let k = 0; k < 40; k++) { const r = k ? 3 + Math.floor((k - 1) / 8) * 2.5 : 0, a = k * 0.785, x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r; if (!G.col.resolve(x, z, 1.5, O, 0.5) && !sh.some(q => G.dist(q.x, q.z, x, z) < 5)) return { x, z }; }
    return { x: c.x, z: c.z };
  }
  // play a scene inside a mission; the mission ends (S.fin) when it is over. Falls back to plain subtitles.
  function staged(shots, lines) { const st = S; if (!(G.cine && shots && G.cine.play(shots, () => { st.fin = true; }))) { if (!(G.cine && G.cine.off)) for (const l of lines) say(l[1], l[2]); st.fin = true; } }
  const wake = () => { for (const t of S.thugs) t.passive = false; };
  const ring = (c, n, r0, r1, o) => { for (let k = 0; k < n; k++) { const a = k / n * 6.283 + 0.4, r = r0 + (k % 3) / 2 * (r1 - r0); const t = thug(c.x + Math.sin(a) * r, c.z + Math.cos(a) * r, 9 + k * 2); if (t) Object.assign(t, o || {}); } };
  const derb = () => M.poi.zineb, away = (c, d) => G.dist(pl().x, pl().z, c.x, c.z) > d;
  const ZH = 'Mi Zahra', BR = 'Haj Kaddour', TZ = 'Commissaire Tazi', LH = 'Ba Lahcen', ME = 'Sfeygua';

  const JOBS = [
    { // 1
      id: 'sfenj', who: 'zahra', title: 'Sfenj skhoun', pay: 200,
      intro: ['Sfeygua! S-sfenj skhoun w l-klyan kaytsennaw. Khoud l-motor.|سفيگة! السفنج سخون والكليان كيتسناو. خود الموطور', 'Khamsa d l-komandat. Ila berdou, 3emmer ma tgoul liya jeddatk ma werratekch.|خمسة د الكوماندات. إلا بردو، عمر ما تگول ليا جداتك ما وراتكش'],
      start() {
        const z = derb(); S.v = mveh('m103', { x: z.x + 3, z: z.z + 2, th: 1 }); vehBlip(S.v); S.step = 0; S.left = 0; S.sacks = []; const used = [];
        for (let k = 0; k < 500 && S.sacks.length < 5; k++) {
          const i = 39 + Math.floor(Math.random() * 24), j = 23 + Math.floor(Math.random() * 22), t = M.typeAt(i, j); if (t !== T.ALLEY && t !== T.MSTREET) continue;
          const x = G.cellX(i), zz = G.cellZ(j); if (G.dist(x, zz, z.x, z.z) < 60 || used.some(u => G.dist(u[0], u[1], x, zz) < 70)) continue;
          used.push([x, zz]); S.sacks.push(PK.add(x, zz, 'sack', 0, () => { S.left--; hud.toast((5 - S.left) + ' / 5 delivered'); })); S.left++;
        }
        hud.objective('Take your <b>103</b>');
      },
      blips() { return S.sacks.filter(p => !p.gone).map(p => ({ x: p.x, z: p.z, kind: 'dest', big: true })); },
      update() {
        if (lost(S.v)) return 'Your 103 is wrecked';
        if (S.step === 0 && inVeh(S.v)) { S.step = 1; S.dyn = []; S.time = 55 + S.left * 34; hud.objective('Deliver the <b>5 orders</b> before the sfenj go cold'); }
        if (S.step === 1 && S.left <= 0) { S.step = 2; S.time = null; hud.timer(null); target(derb().x, derb().z + 3, 3, ZH); hud.objective('Go back to <b>Mi Zahra</b>'); }
        if (S.step === 2 && atTarget()) { say(ZH, 'Chouf had l-bra… ghadi ykhwiw d-derb kamel f tlatin youm.|شوف هاد البرا… غادي يخويو الدرب كامل فتلاتين يوم'); say(ZH, 'Bghaw l-hyout dyalna. Ma 3arfinch belli l-hyout, hiya hna.|بغاو الحيوط ديالنا. ما عارفينش بلي الحيوط، هي حنا'); return true; }
      },
      end() { for (const p of S.sacks) if (!p.gone) PK.remove(p); }
    },
    { // 2
      id: 'salma', who: 'salma', title: 'L-motor d Salma', pay: 300,
      intro: ['L-motor dyalek mat a Sfeygua. Nsawbou lik… ila rbe7ti liya wahed s-sbaq.|الموطور ديالك مات أ سفيگة. نصاوبو ليك… إلا ربحتي ليا واحد السباق', 'Wahed l-kliane ma bghach ykhellesni. Ila sbeqtih, ykhelles. Yallah.|واحد الكليان ما بغاش يخلصني. إلا سبقتيه، يخلص. يالله'],
      start() {
        const g = M.poi.garageTrike || M.poi.hamza; S.step = 0; S.v = mveh('m103', { x: g.x, z: g.z, th: g.th || 0 }); vehBlip(S.v);
        S.gates = []; let px = S.v.x, pz = S.v.z;
        for (let k = 0; k < 6; k++) { let best = null; for (let q = 0; q < 8; q++) { const c = roadNear(px, pz, 120, 180); if (!c || S.gates.some(u => G.dist(u[0], u[1], c.x, c.z) < 90)) continue; best = c; break; } if (!best) break; S.gates.push([best.x, best.z]); px = best.x; pz = best.z; }
        S.n = 0; hud.objective('Get on your <b>103</b>');
      },
      update() {
        if (lost(S.v)) return 'Your 103 is wrecked';
        if (!S.gates.length) return true;
        if (S.step === 0 && inVeh(S.v)) { S.step = 1; S.dyn = []; const g = S.gates[0]; S.time = 14 + G.dist(g[0], g[1], S.v.x, S.v.z) / 9; target(g[0], g[1], 7, 'Gate'); hud.objective('Beat his time — <b>' + S.gates.length + ' gates</b>'); }
        if (S.step === 1 && atTarget() && inVeh(S.v)) { S.n++; if (G.audio) G.audio.pickup(); if (S.n >= S.gates.length) { say('Salma', 'Khellesni! Daba nta sahbi a Sfeygua. Ach ma khassek, aji.|خلصني! دابا نتا صاحبي أ سفيگة. آش ما خاصك، أجي'); return true; } const g = S.gates[S.n], o = S.gates[S.n - 1]; target(g[0], g[1], 7, 'Gate'); S.time += G.dist(g[0], g[1], o[0], o[1]) / 10.5; hud.objective('Beat his time — <b>' + (S.gates.length - S.n) + ' gates</b> left'); }
      }
    },
    { // 3
      id: 'colis', who: 'hamza', title: 'L-kolia', pay: 700,
      intro: ['Khoya Sfeygua! 3endi lik khedma mkhellsa mzyan. Wessel had l-kolia l Guéliz, l wahed r-rajel mohim.|خويا سفيگة! عندي ليك خدمة مخلصة مزيان. وصل هاد الكولية لگيليز، لواحد الراجل مهم', 'Ma t7ellhach a khoya. Ghir had l-merra.|ما تحلهاش أ خويا. غير هاد المرة'],
      start() { S.step = 0; const g = M.poi.majorelleGate; target(g.x, g.z, 5, 'Drop-off'); hud.objective('Take the parcel to <b>Guéliz</b>'); },
      update() {
        const g = M.poi.majorelleGate;
        if (S.step === 0 && (S.t > 28 || G.dist(pl().x, pl().z, g.x, g.z) < 280)) { S.step = 1; clearTarget(); POL.setHeat(2); POL.crime(1, pl().x, pl().z); say(TZ, 'Wqef! Ach hadchi lli hazz? Hbet mn l-motor!|وقف! آش هادشي لي هاز؟ هبط من الموطور'); hud.objective('It’s Tazi — <b>lose the police</b>, keep the parcel'); }
        if (S.step === 1 && POL.heat === 0) { S.step = 2; target(M.poi.riad.x, M.poi.riad.z, 4, 'Home'); hud.objective('Hide the parcel at <b>home</b> in the medina'); }
        if (S.step === 2) { if (POL.heat > 0) { S.step = 1; clearTarget(); hud.objective('<b>Lose the police</b> first'); } else if (atTarget()) { say(ME, 'Tazi kan kaytsennani. Chkoun goul lih?|التازي كان كيتسناني. شكون گال ليه؟'); return true; } }
      }
    },
    { // 4
      id: 'nuit', who: 'zahra', title: 'Lila f Jam3 l-Fna', pay: 400,
      intro: ['Sfeygua! Jaw chi brahech kayherrsou l-hanout! Bghaw ykhel3ou d-derb.|سفيگة! جاو شي براهش كيهرسو الحانوت! بغاو يخلعو الدرب', 'Ma tkhellihomch ych3lou l-3afya f l-kontwar!|ما تخليهمش يشعلو العافية فالكونطوار'],
      start() { S.step = 0; S.stall = 1; S.w = 0; S.gap = 2; game.hour = 22; hud.objective('Protect <b>Mi Zahra’s stall</b> — drive the thugs away'); },
      blips() { return thugBlips(); },
      update(dt) {
        const z = derb(), n = alive().length;
        S.stall -= dt * (0.006 * n + (away(z, 90) ? 0.05 : 0)); hud.meter('Stall', Math.max(0, S.stall), 'var(--clay)');
        if (S.stall <= 0) return 'They burned the counter';
        if (n) { if (S.stall < 0.45) flames(z.x, z.z - 2.5); return; }
        if (S.w >= 2) { say(ZH, 'Hrebou. Walakin ghadi yrej3ou a wldi.|هربو. ولكن غادي يرجعو أ ولدي'); return true; }
        S.gap -= dt; if (S.gap > 0) return;
        S.w++; S.gap = 4; const pts = cellsNear(z, 22, 38, 2 + S.w, 3);
        for (const c of pts) { const t = thug(c.x, c.z, 1.4); if (t) { t.melee = true; t.hp = 34; } }
        hud.objective('Protect the stall — <b>wave ' + S.w + ' of 2</b>'); if (G.audio) G.audio.sting(1);
      }
    },
    { // 5
      id: 'riad', who: 'zahra', title: 'Ach kan f l-kolia', pay: 600,
      intro: ['7ellit l-kolia a jedda. Wraq mzowrin — l-mlk dyal d-derb kamel, b smiyt Haj Kaddour.|حليت الكولية أ جدة. وراق مزورين، الملك ديال الدرب كامل، بسمية الحاج قدور', 'Ghadi ndkhol l r-riad dyalou f Hivernage. Khassni nfhem.|غادي ندخل للرياض ديالو فليفرناج. خاصني نفهم'],
      start() { S.step = 0; S.sus = 0; const h = M.poi.hotel; S.c = { x: h.x, z: h.z }; target(h.x, h.z, 12, 'Kaddour’s riad'); hud.objective('Sneak into <b>Haj Kaddour’s riad</b> in Hivernage'); },
      blips() { return thugBlips(); },
      update(dt) {
        const c = S.c;
        if (S.step === 0 && !away(c, 75)) { S.step = 1; clearTarget(); ring(c, 5, 9, 17, { passive: true }); S.book = PK.add(c.x, c.z, 'book', 0, () => { S.step = 2; }); S.book.footOnly = true; target(c.x, c.z, 2, 'Office'); hud.objective('Reach the <b>office</b> on foot — stay out of the guards’ sight, don’t run'); }
        if (S.step === 1 && stealth(dt, 0.45) >= 1 && !S.alarm) { S.alarm = true; wake(); hud.objective('Spotted! Grab what you can in the <b>office</b>'); say(BR, 'Chkoun hada? Chedouh!|شكون هادا؟ شدوه'); }
        if (S.step === 2) { S.step = 3; wake(); hud.meter(null); clearTarget(); say(ME, 'L-maquette d l-hotel… fo9 d-derb dyalna.|الماكيط د الأوطيل… فوق الدرب ديالنا'); say(ME, 'W had t-teswira… Hamza kaysellem 3la Kaddour.|وهاد التصويرة… حمزة كيسلم على قدور'); hud.objective('<b>Get out</b> of Hivernage'); }
        if (S.step === 3 && away(c, 120)) return true;
      },
      end() { if (S.book && !S.book.gone) PK.remove(S.book); }
    },
    { // 6
      id: 'pompier', who: 'zahra', title: 'L-pompier l-qdim', pay: 800,
      intro: ['Bbak mat hadi khemstach l-3am, f l-3afya d souq z-zrabi. Goulou “accident”.|باك مات هادي خمسطاش لعام، فالعافية د سوق الزرابي. گالو أكسيدون', 'Qelleb 3la Ba Lahcen f l-Menara. Kan pompier dak n-nhar. Rjal Kaddour tab3inou.|قلب على با لحسن فالمنارة. كان بومبيي داك النهار. رجال قدور تابعينو'],
      start() { S.step = 0; S.wave = 6; const c = roadNear(derb().x, derb().z, 20, 70, G.MASK.car) || { x: derb().x + 20, z: derb().z, h: 0 }; S.v = mveh('sedan', { x: c.x, z: c.z, th: G.DIR_ANG[c.h || 0] }); vehBlip(S.v); hud.objective('Take the <b>car</b>'); },
      blips() { return gangBlips(); },
      update(dt) {
        if (lost(S.v)) return 'The car is wrecked';
        const p = M.poi.pavilion, r = M.poi.riad;
        if (S.step === 0 && inVeh(S.v)) { S.step = 1; S.dyn = []; target(p.x, p.z, 6, LH); hud.objective('Find <b>Ba Lahcen</b> at the Menara'); }
        else if (S.step === 1 && atTarget() && stopped() && inVeh(S.v)) { S.step = 2; target(r.x, r.z, 5, 'Home'); hud.objective('Drive him <b>home</b> to the medina — Kaddour’s men are coming'); say(LH, 'Dik l-3afya kan 3endha moulaha a wldi. Houwa houwa dyal l-youm.|ديك العافية كان عندها مولاها أ ولدي. هو هو ديال اليوم'); }
        else if (S.step === 2) { hunters(dt, 2, 11); hud.meter('Car', S.v.hp / S.v.def.hp, 'var(--clay)'); if (!inVeh(S.v)) hud.objective('Get back in the <b>car</b>'); else if (atTarget() && stopped()) return true; }
      },
      end() { calmGang(); }
    },
    { // 7
      id: 'boite', who: 'lahcen', title: 'S-sendouq d l-hdid', pay: 800,
      intro: ['Khebbit t-tsawer d l-3afya f dari l-qdima f n-Nkhil. F wahed s-sendouq d l-hdid.|خبيت التصاور د العافية فداري القديمة فالنخيل. فواحد الصندوق د الحديد', 'Zreb! Rjal Kaddour 3erfou — ghadi ywslou qbel mnnek.|زرب! رجال قدور عرفو، غادي يوصلو قبل منك'],
      start() { S.step = 0; S.wave = 3; const k = M.poi.karim; S.c = { x: k.x + 5, z: k.z + 5 }; S.time = 45 + G.dist(pl().x, pl().z, k.x, k.z) / 8.5; S.box = PK.add(S.c.x, S.c.z, 'box', 0, () => { S.step = 1; }); target(S.c.x, S.c.z, 3, 'Old house'); hud.objective('Reach the <b>old house</b> in the Palmeraie before Kaddour’s men'); },
      blips() { return gangBlips(); },
      update(dt) {
        if (S.step === 1) { S.step = 2; S.time = null; hud.timer(null); target(derb().x, derb().z + 3, 4, ZH); hud.objective('You have the photos — bring them to <b>Mi Zahra</b>'); say(ME, 'T-tsawer… l-bidounat d l-essence, w tomobil Kaddour.|التصاور… البيدونات د ليسانس، وطوموبيل قدور'); }
        if (S.step === 2) { hunters(dt, 2, 9); if (atTarget()) return true; }
      },
      end() { if (S.box && !S.box.gone) PK.remove(S.box); calmGang(); }
    },
    { // 8
      id: 'tazi', who: 'salma', title: 'L-koumissir', pay: 900,
      intro: ['Tazi kayqelleb 3lik — kaygoul belli sreqti. Ila mchiti b rjlik, ana ndir lik chi haja.|التازي كيقلب عليك، كيگول بلي سرقتي. إلا مشيتي برجليك، أنا ندير ليك شي حاجة', 'Mlli tsme3 l-boum, khoud l-fourgonette d l-boulis w hreb l l-mdina.|ملي تسمع البوم، خود الفورگونيط د البوليس وهرب للمدينة'],
      start() { S.step = 0; const c = M.poi.police; target(c.x, c.z + 8, 5, 'Commissariat'); hud.objective('Go to the <b>commissariat</b>'); },
      update(dt) {
        const c = M.poi.police;
        if (S.step === 0 && atTarget()) { S.step = 1; S.w = 4; clearTarget(); say(TZ, 'Sfeygua. Nta mchdoud b s-serqa. Haj Kaddour kaysellem 3lik.|سفيگة. نتا مشدود بالسرقة. الحاج قدور كيسلم عليك'); hud.objective('Wait for <b>Salma’s signal</b>…'); }
        if (S.step === 1) { S.w -= dt; if (S.w <= 0) { S.step = 2; V.boom = { x: c.x + 25, z: c.z + 25, y: 1.5, t: 0.5 }; if (G.audio) G.audio.boom(c.x + 25, c.z + 25); G.cam.shake = 0.8; const r = roadNear(pl().x, pl().z, 8, 40, G.MASK.car) || { x: pl().x + 6, z: pl().z, h: 0 }; S.v = mveh('police4', { x: r.x, z: r.z, th: G.DIR_ANG[r.h || 0] }); vehBlip(S.v); hud.objective('Now! Steal the <b>police van</b>'); } }
        if (S.step === 2) { if (lost(S.v)) return 'The van is wrecked'; if (inVeh(S.v)) { S.step = 3; S.dyn = []; POL.setHeat(3); hud.objective('<b>Lose them</b> in the alleys of the medina'); } }
        if (S.step === 3 && POL.heat === 0) { S.step = 4; target(M.poi.riad.x, M.poi.riad.z, 5, 'Home'); hud.objective('Lie low at <b>home</b>'); }
        if (S.step === 4) { if (POL.heat > 0) { S.step = 3; clearTarget(); } else if (atTarget()) return true; }
      }
    },
    { // 9
      id: 'hamza', who: 'salma', title: 'Hamza', pay: 500,
      intro: ['Cheft Hamza f Jam3 l-Fna. Mlli chafni, dar b7al ila ma 3refnich.|شفت حمزة فجامع الفنا. ملي شافني، دار بحال إلا ما عرفنيش', 'Sir tkellem m3ah. W ila hreb… jri.|سير تكلم معاه. وإلا هرب… جري'],
      start() { S.step = 0; const j = M.poi.juice; S.c = { x: j.x, z: j.z + 9 }; target(S.c.x, S.c.z, 14, 'Hamza'); hud.objective('Find <b>Hamza</b> on Jemaa el-Fna'); },
      update() {
        if (S.step === 0 && !away(S.c, 26)) {
          S.step = 1; clearTarget(); const c = MS.contacts.hamza; if (c && c.ped && !c.ped.gone) { P.remove(c.ped); c.ped = null; }
          S.run = P.add(S.c.x, S.c.z, 'civ', Object.assign({ skin: G.hex(0xc98f62), robe: null, hat: 0, hatCol: null, s: 1, fem: false }, WHO.hamza.look), { keep: true, state: 'flee', t: 99, fx: pl().x, fz: pl().z, fleeSp: 5.8 });
          if (S.run) S.npcs.push(S.run); S.time = 80; S.dyn = [{ get x() { return S.run.x; }, get z() { return S.run.z; }, kind: 'target', big: true }];
          say(ME, 'Hamza! Wqef!|حمزة! وقف'); hud.objective('<b>Catch Hamza</b> on foot');
        }
        if (S.step === 9) return S.fin ? true : undefined;
        if (S.step === 1) {
          const r = S.run; if (!r || r.gone || r.state === 'dead') return 'Hamza is gone';
          const d = G.dist(r.x, r.z, pl().x, pl().z); if (d > 120) return 'Hamza got away';
          if (r.state !== 'down') { r.state = 'flee'; r.t = 99; r.fx = pl().x; r.fz = pl().z; r.fleeSp = Math.max(4.4, 5.8 - S.t * 0.025); }
          if (d < 1.8 && !pl().veh) { r.npc = true; r.state = 'idle'; r.t = 999; r.handsUp = true; r.face = pl(); S.dyn = [];
            const L = [['a', 'Hamza', 'Kaddour chad liya d-dyoun, w kayhedded mmi. Be3t darek bach nsellek dari.|قدور شاد ليا الديون، وكيهدد مي. بعت دارك باش نسلك داري'], ['a', 'Hamza', 'Drebni ila bghiti. Hak — USB, fiha l-hsabat dyalou kamlin.|ضربني إلا بغيتي. هاك، يو إس بي، فيها الحسابات ديالو كاملين'], ['b', ME, 'Lla. 3awenni nrejje3ha.|لا. عاوني نرجعها']];
            r.handsUp = false; S.step = 9; hud.timer(null); S.time = null; staged(G.cine && G.cine.talk(r, pl(), L, false), L); }
        }
      }
    },
    { // 10
      id: 'feu', who: 'hamza', title: 'L-3afya, 3awd tani', pay: 600,
      intro: ['Sfeygua! D-derb kaytehreq! Kaddour darha — b7al hadi khemstach l-3am!|سفيگة! الدرب كيتحرق! قدور دارها، بحال هادي خمسطاش لعام', 'Jri! J-jiran mazal ldakhel… w Mi Zahra!|جري! الجيران مازال لداخل… ومي زهرة'],
      start() { S.step = 0; game.hour = 23; const z = derb(); S.people = cellsNear(z, 22, 70, 5, 13).map(c => ({ x: c.x, z: c.z, p: null })); for (const n of S.people) n.p = npc(n.x, n.z, null, { handsUp: true }); S.time = 60 + G.dist(pl().x, pl().z, z.x, z.z) / 7 + 75; hud.objective('The derb is burning — get the <b>5 neighbours</b> out'); },
      blips() { return S.people.filter(n => !n.saved).map(n => ({ x: n.x, z: n.z, kind: 'dest', big: true })); },
      update() {
        const z = derb(); flames(z.x, z.z - 2.5); for (const n of S.people) if (!away(n, 90)) flames(n.x + 2.5, n.z + 1.5);
        if (S.step === 0) { let left = 0; for (const n of S.people) { if (n.saved) continue; if (!away(n, 2.4) && !pl().veh) { n.saved = true; if (n.p && !n.p.gone) { n.p.npc = false; n.p.handsUp = false; n.p.keep = false; n.p.state = 'flee'; n.p.t = 8; n.p.fx = n.x + 2.5; n.p.fz = n.z + 1.5; } if (G.audio) G.audio.pickup(); } else left++; } if (left !== S.left) { S.left = left; if (left) hud.objective('Get the neighbours out — <b>' + left + ' left</b> (on foot)'); } if (!left) { S.step = 1; target(z.x, z.z + 3, 3, ZH); hud.objective('Find <b>Mi Zahra</b>!'); } }
        if (S.step === 1 && atTarget()) { say(ZH, 'Ana bikhir a wldi… walakin l-hanout mcha. Koulchi rmad.|أنا بخير أ ولدي… ولكن الحانوت مشى. كلشي رماد'); return true; }
      }
    },
    { // 11
      id: 'cendres', who: 'zahra', title: 'R-rmad', pay: 300,
      intro: ['J-jiran khayfin. Kaddour 3ta l koull wahed chwiya d l-flous bach ysniw.|الجيران خايفين. قدور عطى لكل واحد شوية د الفلوس باش يسنيو', 'Sir hder m3ahoum a Sfeygua. Ila snaw, d-derb mcha.|سير هدر معاهم أ سفيگة. إلا سناو، الدرب مشى'],
      start() { S.step = 0; S.n = 0; game.hour = 9; S.people = cellsNear(derb(), 18, 65, 4, 13); for (const n of S.people) npc(n.x + 1.2, n.z); const n = S.people[0]; target(n.x, n.z, 2, 'Neighbour'); hud.objective('Talk to the <b>4 neighbours</b> — convince them not to sign'); },
      update() {
        const L = [['L-jar', 'Dari tehrqet a Sfeygua. B ach ghadi nbqa?|داري تحرقت أ سفيگة. باش غادي نبقى؟'], ['L-jara', 'Bbak kan ygoul: d-derb ma kaytba3ch. Ana m3ak.|باك كان يگول: الدرب ما كيتباعش. أنا معاك'], ['L-jar', 'Ila bqiti nta, nbqa ana. Ma nsnich.|إلا بقيتي نتا، نبقى أنا. ما نسنيش'], ['L-jara', 'Goul l Mi Zahra: ghadi nbniw l-hanout kamlin.|گول لمي زهرة: غادي نبنيو الحانوت كاملين']];
        if (S.step === 0 && atTarget() && !pl().veh) { say(L[S.n][0], L[S.n][1]); S.n++; if (G.audio) G.audio.pickup(); if (S.n >= S.people.length) { S.step = 1; target(derb().x, derb().z + 3, 3, ZH); hud.objective('Go back to <b>Mi Zahra</b>'); } else { const n = S.people[S.n]; target(n.x, n.z, 2, 'Neighbour'); hud.objective('Talk to the neighbours — <b>' + (S.people.length - S.n) + ' left</b>'); } }
        if (S.step === 1 && atTarget()) { say(ZH, 'Hak t-tablier d bbak. Kan kaydir a7san sfenj f l-mdina.|هاك الطابليي د باك. كان كيدير أحسن سفنج فالمدينة'); say(ZH, 'Nta kat dir akhyeb wahed. Walakin bqiti.|نتا كتدير أخيب واحد. ولكن بقيتي'); return true; }
      }
    },
    { // 12
      id: 'serveur', who: 'salma', title: 'Serveur d lila', pay: 1000,
      intro: ['Kaddour dayer hefla f l-villa dyalou f n-Nkhil. Dkhkheltek serveur.|قدور داير حفلة فالفيلا ديالو فالنخيل. دخلتك سيرڤور', 'D-dftar dyalou f l-bureau — fih l-khlas dyal Tazi. Koppih. W ma tjrich!|الدفتر ديالو فالبيرو، فيه الخلاص ديال التازي. كوبيه. وما تجريش'],
      start() { S.step = 0; S.sus = 0; S.copy = 6; game.hour = 21.5; const k = M.poi.karim; S.c = { x: k.x + 6, z: k.z + 6 }; target(S.c.x, S.c.z, 14, 'Villa'); hud.objective('Go to <b>Kaddour’s villa</b> in the Palmeraie'); },
      blips() { return thugBlips(); },
      update(dt) {
        const c = S.c;
        if (S.step === 0 && !away(c, 70)) { S.step = 1; ring(c, 6, 8, 18, { passive: true }); target(c.x, c.z, 2.2, 'Ledger'); hud.objective('Reach the <b>ledger</b> — walk, you are a waiter'); }
        if (S.step >= 1 && S.step < 3 && stealth(dt, 0.2) >= 1) return 'You were spotted';
        if (S.step === 1 && atTarget() && !pl().veh) { S.copy -= dt; hud.timer(Math.max(0, S.copy)); hud.objective('<b>Copying</b> the ledger — stay here'); if (S.copy <= 0) { S.step = 2; hud.timer(null); clearTarget(); say(ME, 'Tazi… koull chher. Hna koulchi.|التازي… كل شهر. هنا كلشي'); hud.objective('Walk <b>out of the villa</b>'); } }
        if (S.step === 2 && away(c, 85)) { hud.meter(null); return true; }
      }
    },
    { // 13
      id: 'chantier', who: 'salma', title: 'L-chantier', pay: 1500,
      intro: ['Kaddour 3ref belli Hamza 3tak l-USB. Khtfouh — rah f l-chantier d l-hotel.|قدور عرف بلي حمزة عطاك اليو إس بي. خطفوه، راه فالشانطي د الأوطيل', 'Hak hadi w l-qertas. Jibou a Sfeygua.|هاك هادي والقرطاس. جيبو أ سفيگة'],
      start() { S.step = 0; give(2, 180); pl().am[1] += 36; const d = M.poi.lockupDoor || M.poi.lockup; S.c = { x: d.x, z: d.z }; target(S.c.x, S.c.z, 12, 'Construction site'); hud.objective('Go to the <b>hotel construction site</b>'); },
      blips() { return thugBlips(); },
      update() {
        const c = S.c;
        if (S.step === 0 && !away(c, 60)) { S.step = 1; clearTarget(); ring(c, 7, 6, 18); const hp = freeSpot(c); S.h = npc(hp.x, hp.z, Object.assign({ skin: G.hex(0xc98f62), robe: null, hat: 0, hatCol: null, s: 1, fem: false }, WHO.hamza.look), { handsUp: true }); hud.objective('Free Hamza — <b>7 guards</b>'); }
        if (S.step === 1) { const n = alive().length; if (n !== S.n) { S.n = n; if (n) hud.objective('Free Hamza — <b>' + n + ' guards</b> left'); } if (!n) { S.step = 2; target(S.h && !S.h.gone ? S.h.x : c.x, S.h && !S.h.gone ? S.h.z : c.z, 2.2, 'Hamza'); hud.objective('Reach <b>Hamza</b>'); } }
        if (S.step === 2 && atTarget()) { if (G.audio) G.audio.shot(c.x + 8, c.z, false); if (S.h && !S.h.gone) { S.h.handsUp = false; S.h.state = 'down'; S.h.t = 999; S.h.tilt = 0.01; } const h = S.h && !S.h.gone ? S.h : { x: c.x, z: c.z }, q = pl(), CI = G.cine; h.th = Math.atan2(h.x - q.x, h.z - q.z);   // he falls towards you, into the open
          const a0 = Math.atan2(q.x - h.x, q.z - h.z) + 0.7, bx = h.x - Math.sin(h.th || 0) * 0.8, bz = h.z - Math.cos(h.th || 0) * 0.8;
          const L = [['b', ME, 'Hamza! Lla lla lla… dik r-rsasa kant dyali!|حمزة! لا لا لا… ديك الرصاصة كانت ديالي'], ['a', 'Hamza', 'Goul l jeddatk… bghit wahed s-sfenja. Khayba.|گول لجداتك… بغيت واحد السفنجة. خايبة']];
          S.step = 9; const up = CI && CI.around(h, 2.2, 3.6, a0);   // high angles: street furniture cannot hide him
          staged(CI && [
            { cam: CI.around(h, 2.6, 3.4, a0), to: CI.around(h, 2.2, 3.0, a0), look: [bx, 0.3, bz], fov: 42, who: ME, line: L[0][2] },
            { cam: CI.around(h, 1.7, 2.5, a0 + 1.6), to: CI.around(h, 1.5, 2.2, a0 + 1.6), look: [bx, 0.25, bz], fov: 38, who: 'Hamza', line: L[1][2] },
            { cam: up, to: [h.x + (up[0] - h.x) * 1.6, 13, h.z + (up[2] - h.z) * 1.6], look: [bx, 0.3, bz], fov: 42, t: 5 }
          ], L); }
        if (S.step === 9) return S.fin ? true : undefined;
      }
    },
    { // 14
      id: 'traversee', who: 'salma', title: 'L-3bour', pay: 1500,
      intro: ['L-journaliste katsennak f Guéliz. Walakin Tazi sedd l-mdina kamla.|الجورناليست كتسناك فگيليز. ولكن التازي سد المدينة كاملة', 'Khoud l-motor — ana b t-tomobil n7ell lik t-triq. Ma tw9efch!|خود الموطور، أنا بالطوموبيل نحل ليك الطريق. ما توقفش'],
      start() { S.step = 0; const z = derb(); S.v = mveh('m103', { x: z.x + 3, z: z.z + 2, th: 1 }); vehBlip(S.v); if (away(z, 120)) { const r = roadNear(pl().x, pl().z, 6, 40, G.MASK.small); if (r) { S.v.x = r.x; S.v.z = r.z; } } hud.objective('Get on your <b>103</b>'); },
      update() {
        const g = M.poi.majorelleGate;
        if (S.step === 0 && (pl().veh)) { S.step = 1; S.dyn = []; POL.setHeat(3); POL.lockMin = true; target(g.x, g.z, 6, 'Journalist'); hud.objective('Cross the whole city to the <b>journalist</b> in Guéliz'); }
        if (S.step === 1) { if (POL.heat < 3) POL.setHeat(3); if (atTarget()) { POL.lockMin = false; POL.setHeat(0); say('Journaliste', 'Hadchi kamel s7i7? Ghedda f s-sba7, Mrrakch kamla ghadi t3ref.|هادشي كامل صحيح؟ غدا فالصباح، مراكش كاملة غادي تعرف'); return true; } }
      },
      end() { POL.lockMin = false; }
    },
    { // 15
      id: 'aube', who: 'zahra', title: 'Sfenj f l-fjer', pay: 3000,
      intro: ['L-jarida khrjat. Kaddour hareb l l-matar a wldi.|الجريدة خرجات. قدور هارب للمطار أ ولدي', 'Sir. Walakin ma tkounch b7alou.|سير. ولكن ما تكونش بحالو'],
      start() { S.step = 0; game.hour = 5.3; const h = M.poi.hotel; target(h.x, h.z, 30, 'Kaddour'); hud.objective('Kaddour is leaving his riad — <b>catch him</b> in Hivernage'); },
      update() {
        const h = M.poi.hotel;
        if (S.step === 0 && !away(h, 170)) {
          const c = roadNear(h.x, h.z, 20, 90) || roadNear(pl().x, pl().z, 40, 150); S.boss = c ? TR.spawnAt('gang', c.i, c.j, c.h, 'fleeing', { keep: true, mission: true, paint: G.hex(0x5a0f14) }) : null;
          if (!S.boss) return true;
          S.step = 1; clearTarget(); S.boss.noExplode = true; S.boss.keepAlive = true; S.boss.hp = 260; S.boss.ai.fleeK = 1.1; S.vehs.push(S.boss); vehBlip(S.boss); S.dyn[0].kind = 'target'; hud.objective('<b>Stop Kaddour’s 4×4</b> before the airport road');
        }
        if (S.step === 1) { if (S.boss.gone || G.dist(S.boss.x, S.boss.z, pl().x, pl().z) > 750) return 'Kaddour reached the airport'; hud.meter('Kaddour', Math.max(0, S.boss.hp / 260), 'var(--clay)'); if (S.boss.disabled || S.boss.hp <= 0 || S.boss.wreck) { S.step = 2; hud.meter(null); S.dyn = []; S.boss.ai = null; target(S.boss.x + 2.5, S.boss.z, 2.5, 'Kaddour'); hud.objective('Walk up to <b>Kaddour</b>'); } }
        if (S.step === 2 && !pl().veh && G.dist(pl().x, pl().z, S.boss.x, S.boss.z) < 5) { say(BR, 'Tiri! Yallah, tiri a wld s-sfenji!|تيري! يالله، تيري أ ولد السفناجي'); say(ME, 'Lla. Bba ma kanch b7alek. W ana tani.|لا. با ما كانش بحالك. وأنا تاني'); if (G.audio) G.audio.sting(2); return true; }
      }
    }
  ];
  const ORDER = JOBS.map(j => j.id);
  JOBS.sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
  MS.total = JOBS.length; MS.jobs = JOBS;
  MS.next = () => JOBS.find(j => MS.done.indexOf(j.id) < 0) || null;

  // --- contacts
  function nextFor(who) { const j = MS.next(); return j && j.who === who ? j : undefined; }
  const posOf = who => { if (!M.poi.hamzaSpot && M.poi.juice) M.poi.hamzaSpot = { x: M.poi.juice.x, z: M.poi.juice.z + 9 }; return M.poi[WHO[who].pos]; };
  function refreshContacts() {
    for (const who in WHO) {
      const c = MS.contacts[who], job = nextFor(who), pos = posOf(who); if (!pos) continue;
      if (!(S && S.job.id === 'hamza' && who === 'hamza') && (!c.ped || c.ped.gone)) c.ped = P.add(pos.x, pos.z - 1.6, 'civ', Object.assign({ skin: G.hex(0xc98f62), robe: null, hat: 0, hatCol: null, s: 1 }, WHO[who].look), { keep: true, npc: true, th: 0, state: 'idle' });
      if (job && !MS.active) { if (!c.mk) { c.mk = MK.add(pos.x, pos.z, 1.4, SAFF, { h: 2.2, beam: true }); } }
      else if (c.mk) { MK.remove(c.mk); c.mk = null; }
    }
  }
  MS.blips = function () {
    const out = [];
    if (!MS.active) for (const who in WHO) { const c = MS.contacts[who]; if (c && c.mk) out.push({ x: c.mk.x, z: c.mk.z, kind: 'contact', letter: WHO[who].letter, label: WHO[who].name, big: true }); }
    if (S) { for (const b of S.dyn || []) out.push(b); if (S.job.blips) for (const b of S.job.blips()) out.push(b); }
    if (MS.fare && MS.fare.mk) out.push({ x: MS.fare.x, z: MS.fare.z, kind: 'dest', big: true });
    return out;
  };
  MS.reset = function () {
    if (S) finish(null, true);
    for (const who in WHO) { const c = MS.contacts[who]; if (c) { if (c.mk) MK.remove(c.mk); if (c.ped && !c.ped.gone) P.remove(c.ped); } MS.contacts[who] = { mk: null, ped: null }; }
    MS.done = MS.done.filter(id => ORDER.indexOf(id) >= 0); MS.fare = null; refreshContacts();
  };
  function begin(job) {
    S = { job, step: 0, vehs: [], dyn: [], thugs: [], gang: [], npcs: [], sus: 0, time: null, mk: null, tgt: null, t: 0 }; MS.active = job.id;
    refreshContacts(); hud.banner(job.title, 'Mission ' + (JOBS.indexOf(job) + 1) + ' / ' + JOBS.length + '  ·  ' + WHO[job.who].name, '', 3.5);
    job.start();
    const c = MS.contacts[job.who], np = c && c.ped && !c.ped.gone ? c.ped : null, CI = G.cine;
    if (!(np && CI && !pl().veh && CI.play(CI.talk(np, pl(), job.intro.map(l => ['a', WHO[job.who].name, l]))))) for (const l of job.intro) say(WHO[job.who].name, l);
  }
  function finish(reason, silent) {
    const job = S.job; clearTarget(); if (job.end) job.end();
    for (const v of S.vehs) if (!v.gone) { v.keep = false; v.keepAlive = false; v.mission = false; }
    if (S.ped && !S.ped.gone) P.remove(S.ped);
    for (const t of S.thugs || []) if (!t.gone) { if (t.state === 'dead') t.keep = false; else P.remove(t); }
    MS.noHeat = false; POL.lockMin = false;
    for (const n of S.npcs || []) if (!n.gone) P.remove(n);
    hud.objective(null); hud.timer(null); hud.meter(null);
    S = null; MS.active = null;
    if (reason === true) {
      MS.done.push(job.id); game.addCash(job.pay); hud.banner(MS.done.length >= JOBS.length ? 'STORY COMPLETE' : 'MISSION PASSED', job.title + '  ·  +' + job.pay.toLocaleString('en') + ' DH', 'good', 4.5); if (G.audio) G.audio.sting(2);
      if (SCENES[job.id] && !(G.cine && G.cine.off)) MS.pend = { id: job.id, t: job.id === 'aube' ? 4.5 : 6 };
      else if (job.id === 'aube') { hud.clearSay(); for (const l of EPI) say('', l); }
      game.save();
    } else if (!silent && reason) { hud.banner('MISSION FAILED', reason, 'bad', 4); if (G.audio) G.audio.sting(0); }
    MS.cool = 3; refreshContacts();
    if (reason === true) { const nx = MS.next(); if (nx) hud.toast('Next: ' + nx.title, 'See ' + WHO[nx.who].name + ' — marked on the map'); }
  }
  // --- scenes between the missions (played once, a few seconds after the mission that unlocks them)
  const EPI = ['S-sirinat wslou. Had l-merra, boulis dyal bse7.|السيرينات وصلو. هاد المرة، بوليس ديال بصح',
    'F l-fjer, qeddam hanout jdid, Sfeygua kayqli s-sfenja l-oula dyalou. Khayba b7al dima.|فالفجر، قدام حانوت جديد، سفيگة كيقلي السفنجة الأولى ديالو. خايبة بحال ديما',
    'Hett tebsil qeddam korsi khawi. Dyal Hamza.|حط طبسيل قدام كرسي خاوي. ديال حمزة'];
  const HERO = { av: 'Sfeygua' }, BOSS = { av: 'Business_Male_04' }, SUIT = { av: 'Business_Male_03' };
  const cast = (who, x, z, th) => G.cine.actor(x, z, th, Object.assign({ skin: G.hex(0xc98f62), robe: null, hat: 0, hatCol: null, s: 1 }, WHO[who].look));
  const hero = (x, z, th) => { const p = G.cine.actor(x, z, th, HERO); if (p) p.hero = true; return p; };
  // the stall in the derb: Mi Zahra is the contact ped when she is there, otherwise a stand-in
  function stall() { const z = derb(), c = MS.contacts.zahra, zp = c && c.ped && !c.ped.gone ? c.ped : cast('zahra', z.x, z.z - 1.6, 0); return { z, zp }; }
  const SCENES = {
    // Opening — dawn in the derb
    open() {
      const CI = G.cine, { z, zp } = stall(), me = hero(z.x - 0.9, z.z + 0.7, 0); if (!me) return null; CI.faceEach(zp, me);
      return [
        { cam: [z.x + 30, 26, z.z + 60], to: [z.x + 14, 9, z.z + 26], look: [z.x, 2, z.z], fov: 45, t: 5.5, who: '', line: 'Mrrakch, l-mdina l-qdima — d-derb|مراكش، المدينة القديمة — الدرب' },
        CI.two(zp, me, ZH, 'Sfeygua! Had s-sfenja ke7la b7al l-fa7m. Bbak kan kaytiyyebha b 3inih mghemmdin.|سفيگة! هاد السفنجة كحلة بحال الفحم. باك كان كيطيبها بعينيه مغمضين', -1),
        CI.over(me, zp, ME, 'Bba kan sfenji a jedda. Ana ghir kan3awnek.|با كان سفناجي أ جدة. أنا غير كنعاونك', 1),
        CI.over(zp, me, ZH, 'Had l-hanout houwa lli kebbrek a wldi. Wahed n-nhar ghadi tefhem.|هاد الحانوت هو لي كبرك أ ولدي. واحد النهار غادي تفهم', -1)
      ];
    },
    // Act I — the man behind the eviction, seen once before he is only a name
    sfenj() {
      const CI = G.cine, h = M.poi.hotel, b = CI.actor(h.x - 1, h.z + 9, 0, BOSS), t = CI.actor(h.x + 0.6, h.z + 9.4, 0, SUIT); if (!b || !t) return null; CI.faceEach(b, t);
      return [
        { cam: [h.x + 14, 7, h.z + 30], to: [h.x + 8, 3.2, h.z + 20], look: [h.x, 2.2, h.z + 6], fov: 40, t: 4.2, who: '', line: 'Hivernage — riad d Haj Kaddour|الحي الشتوي — رياض الحاج قدور' },
        CI.over(b, t, BR, 'Tlatin youm a Tazi. Men be3d, had l-hyout l-qdam ghadi ywelliw piscine.|تلاتين يوم أ التازي. من بعد، هاد الحيوط القدام غادي يوليو پيسين', 1),
        CI.over(t, b, TZ, 'W ila ma bghawch ykherjou a l-Haj?|وإلا ما بغاوش يخرجو أ الحاج؟', -1),
        CI.over(b, t, BR, 'Koull wahed 3endou t-taman dyalou. W lli ma 3endouch… 3endou l-khouf.|كل واحد عندو الثمن ديالو. ولي ما عندوش… عندو الخوف', 1),
        CI.two(b, t, TZ, 'W dak l-3goza d s-sfenj?|وداك العگوزة د السفنج؟', -1),
        CI.over(b, t, BR, 'Khelli liya hadik. 3endi m3aha hsab qdim.|خلي ليا هاديك. عندي معاها حساب قديم', 1)
      ];
    },
    // Act I — Hamza, before anything goes wrong
    salma() {
      const CI = G.cine, { z, zp } = stall(), me = hero(z.x - 1.4, z.z + 1.5, 0), hm = cast('hamza', z.x + 1.5, z.z + 1.7, 0); if (!me || !hm) return null;
      CI.faceEach(hm, zp); me.th = Math.atan2(hm.x - me.x, hm.z - me.z);
      return [
        CI.two(me, hm, 'Hamza', 'Mi Zahra! Wahed s-sfenja l wldek Hamza. Men dak lli kaytiyyeb Sfeygua — l-khayba.|مي زهرة! واحد السفنجة لولدك حمزة. من داك لي كيطيب سفيگة — الخايبة', 1, { to: null }),
        CI.over(zp, hm, ZH, 'Nta w houwa kbertou f had l-3etba. Kount kan3tikoum sfenja wehda, tqesmouha.|نتا وهو كبرتو فهاد العتبة. كنت كنعطيكم سفنجة وحدة، تقسموها', 1),
        CI.over(hm, me, 'Hamza', 'W houwa dima kayakoul n-noss l-kbir!|وهو ديما كياكل النص الكبير', -1, { run() { CI.faceEach(hm, me); } }),
        CI.over(me, hm, ME, 'Hit nta dima katdiyye3 dyalek.|حيت نتا ديما كتضيع ديالك', 1),
        CI.over(hm, me, 'Hamza', 'Sme3 a khoya… 3endi wahed l-khedma. Flous mzyanin. Douz 3endi l Jam3 l-Fna.|سمع أ خويا… عندي واحد الخدمة. فلوس مزيانين. دوز عندي لجامع الفنا', -1)
      ];
    },
    // Act I — Kaddour comes to the derb himself; first hint that he knew the father
    nuit() {
      const CI = G.cine, { z, zp } = stall(), me = hero(z.x - 1.6, z.z + 0.6, 0), b = CI.actor(z.x + 0.4, z.z + 2.6, 0, BOSS), g = CI.actor(z.x + 2.2, z.z + 4.4, 0, SUIT); if (!me || !b) return null;
      CI.faceEach(b, zp); me.th = Math.atan2(b.x - me.x, b.z - me.z); if (g) g.th = Math.atan2(zp.x - g.x, zp.z - g.z);
      return [
        { cam: [z.x + 7, 2.6, z.z + 11], to: [z.x + 4.5, 1.9, z.z + 7.5], look: [z.x, 1.3, z.z + 1], fov: 40, t: 3.6 },
        CI.over(b, zp, BR, 'Lalla Zahra. Jit b rasi. Hak — hada kter men taman had l-hanout 3chra d l-merrat.|لالة زهرة. جيت براسي. هاك — هادا كتر من ثمن هاد الحانوت عشرة د المرات', -1),
        CI.over(zp, b, ZH, 'Had l-hanout ma kaytba3ch a l-Haj. Fih l-3reg dyal wldi.|هاد الحانوت ما كيتباعش أ الحاج. فيه العرق ديال ولدي', 1),
        CI.over(b, me, BR, 'W nta… wld s-sfenji. 3endek 3inih. W rasou l-qase7.|ونتا… ولد السفنجي. عندك عينيه. وراسو القاسح', -1, { run() { CI.faceEach(b, me); } }),
        CI.over(me, b, ME, 'Kat3ref bba?|كتعرف با؟', 1),
        CI.over(b, me, BR, 'Mrrakch sghira a wldi. Tlatin youm.|مراكش صغيرة أ ولدي. تلاتين يوم', -1)
      ];
    },
    // Act III — after Hamza
    chantier() {
      const CI = G.cine, g = M.poi.hamza, sa = cast('salma', g.x + 0.9, g.z + 2.2, 0), me = hero(g.x - 0.6, g.z + 3.4, 0); if (!sa || !me) return null; CI.faceEach(sa, me);
      return [
        CI.two(me, sa, '', '', 1, { t: 3 }),
        CI.over(sa, me, 'Salma', 'Ma kanch b yeddek a Sfeygua.|ما كانش بيدك أ سفيگة', -1),
        CI.over(me, sa, ME, 'Kan khouya. Ba3ni… w men be3d mat f blasti.|كان خويا. باعني… ومن بعد مات فبلاصتي', 1),
        CI.over(sa, me, 'Salma', 'L-USB w d-dftar 3endna. Ila wqefna daba, mat 3la walou.|اليو إس بي والدفتر عندنا. إلا وقفنا دابا، مات على والو', -1),
        CI.over(me, sa, ME, 'Ma ghadich nwqef.|ما غاديش نوقف', 1)
      ];
    },
    // Epilogue — dawn in the derb
    aube() {
      const CI = G.cine, { z, zp } = stall(), me = hero(z.x + 1.3, z.z - 1.2, 0.2); if (!me) return null; zp.th = 0.3;
      return [
        { cam: [z.x + 16, 9, z.z + 24], to: [z.x + 12, 6, z.z + 18], look: [z.x, 2, z.z], fov: 42, who: '', line: EPI[0] },
        { cam: [z.x - 4.5, 1.7, z.z + 6.5], to: [z.x - 2.5, 1.6, z.z + 4.5], look: [z.x + 0.8, 1.35, z.z - 1.2], fov: 38, who: '', line: EPI[1] },
        { cam: [z.x + 3.2, 1.25, z.z + 3.4], to: [z.x + 2.6, 1.2, z.z + 2.6], look: [z.x + 0.6, 1.0, z.z - 0.6], fov: 34, who: '', line: EPI[2] },
        { cam: [z.x, 2.2, z.z + 9], to: [z.x, 14, z.z + 22], look: [z.x, 2.5, z.z - 2], fov: 45, t: 6, who: '', line: 'SFEYGUA — Les nuits de Marrakech' }
      ];
    }
  };
  const SCENE_OPT = { open: { hour: 7.1 }, sfenj: { hour: 18.4 }, aube: { hour: 6.6 }, chantier: { hour: 20.5 } };
  MS.scene = function (id) { const f = SCENES[id]; if (!f || !G.cine) return false; const sh = f(); return G.cine.play(sh, () => { game.flags['sc_' + id] = 1; game.save(); }, SCENE_OPT[id]); };
  MS.start = id => { if (S) finish(null, true); const j = JOBS.find(q => q.id === id); if (j) begin(j); };
  MS.state = () => S;
  MS.fail = function (reason, silent) { if (S) finish(reason || 'Job abandoned', silent || !reason); if (MS.fare) endFare(false); };
  MS.onImpact = function (v, imp, other) { if (S && S.job.impact) S.job.impact(v, imp, other); if (MS.fare && v === pl().veh) MS.fare.tip = Math.max(0, MS.fare.tip - imp * 0.02); };
  MS.onExplosion = function () { };

  // --- taxi fares (any time you sit in a petit or grand taxi)
  function endFare(ok) { const f = MS.fare; if (!f) return; if (f.mk) MK.remove(f.mk); MS.fare = null; hud.objective(null); hud.timer(null); if (ok) { const pay = Math.round(f.pay * (0.6 + 0.4 * f.tip)); game.addCash(pay); game.stats.fares++; hud.toast('Fare paid', '+' + pay + ' DH'); if (G.audio) G.audio.pickup(); } }
  function fares(dt) {
    const p = pl(), v = p.veh, taxi = v && (v.type === 'taxi' || v.type === 'grand');
    if (MS.fare) {
      const f = MS.fare; if (!taxi) { endFare(false); hud.toast('Fare cancelled'); return; }
      f.time -= dt; hud.timer(Math.max(0, f.time)); if (f.time <= 0) { endFare(false); hud.toast('Too slow — the fare walked off'); return; }
      if (G.dist(p.x, p.z, f.x, f.z) < 6 && Math.abs(v.vf) < 2.5) endFare(true);
    } else if (taxi && !S && game.state === 'play' && POL.heat === 0) {
      if (!game.prompt) game.prompt = 'E  Start a taxi fare';
      if (I.hit('KeyE') || I.touch.btn.actHit) { I.touch.btn.actHit = false; const c = roadNear(p.x, p.z, 220, 520); if (c) { const d = G.dist(c.x, c.z, p.x, p.z); MS.fare = { x: c.x, z: c.z, pay: Math.round(20 + d * 0.22), time: 25 + d / 9, tip: 1, mk: MK.add(c.x, c.z, 5, MINT, { beam: true, h: 2 }) }; hud.objective('Fare: drive to the <b>marker</b> in ' + (G.ZONE_NAMES[M.zoneAt(c.x, c.z)] || 'town')); } }
    }
  }

  MS.update = function (dt) {
    if (game.state !== 'play') return;
    if (MS.cool > 0) MS.cool -= dt;
    if (!S) {
      if (MS.pend && !MS.fare) { MS.pend.t -= dt; if (MS.pend.t <= 0 && POL.heat === 0 && game.state === 'play') { const id = MS.pend.id; MS.pend = null; if (!game.flags['sc_' + id]) { MS.scene(id); return; } } }
      fares(dt);
      if (!pl().veh && !(MS.cool > 0) && !MS.fare) for (const who in WHO) {
        const c = MS.contacts[who]; if (!c || !c.mk) continue;
        if (G.dist(pl().x, pl().z, c.mk.x, c.mk.z) < 1.6) { if (POL.heat > 0) { if (!MS.warn) { hud.toast('Lose the police first'); MS.warn = 3; } } else { begin(nextFor(who)); break; } }
      }
      if (MS.warn > 0) MS.warn -= dt;
      if ((MS.tick = (MS.tick || 0) + dt) > 2) { MS.tick = 0; refreshContacts(); }
      return;
    }
    S.t += dt;
    if (S.time != null) { S.time -= dt; hud.timer(Math.max(0, S.time)); if (S.time <= 0) { finish('Out of time'); return; } }
    const r = S.job.update(dt);
    if (r === true) finish(true); else if (typeof r === 'string') finish(r);
  };
})(window.G);
