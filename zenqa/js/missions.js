'use strict';
// ZENQA — story jobs, taxi fares.
(function (G) {
  const M = G.map, T = G.T, V = G.veh, P = G.peds, POL = G.police, TR = G.traffic, MK = G.markers, PK = G.pickups, game = G.game, hud = G.hud, I = G.input;
  const MS = G.missions = { done: [], total: 7, active: null, contacts: {}, fare: null };
  const pl = () => G.player;
  const MINT = 0x4ee0c8, SAFF = 0xf5b82e;
  const WHO = { hamza: { name: 'Hamza', letter: 'H', look: { top: G.hex(0x2f5f9a), bot: G.hex(0x2a2a30), hat: 1, hatCol: G.hex(0x8a1f1f) } }, omar: { name: 'Si Omar', letter: 'O', look: { top: G.hex(0xd8c08a), bot: G.hex(0x3a3a3a), hat: 2, hatCol: G.hex(0xa81f1f) } }, zineb: { name: 'Lalla Zineb', letter: 'Z', look: { robe: G.hex(0x2f9a94), top: G.hex(0x2f9a94), bot: G.hex(0x257a75), hat: 3, hatCol: G.hex(0xe2b93b) } }, karim: { name: 'Karim', letter: 'K', look: { top: G.hex(0xd9662a), bot: G.hex(0x7a6a4a), hat: 5, hatCol: G.hex(0xe8d9a8) } } };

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

  // --- the jobs
  const JOBS = [
    {
      id: 'oranges', who: 'hamza', title: 'Oranges for the Square', pay: 300,
      intro: ['Idir! You want work? Start small.', 'Take the triporteur. Oranges for the juice stalls on Jemaa el-Fnaa — before they turn to jam.'],
      start() { S.v = mveh('trike', M.poi.garageTrike); vehBlip(S.v); hud.objective('Get on the <b>triporteur</b>'); S.step = 0; },
      update() {
        if (lost(S.v)) return 'The oranges are ruined';
        if (S.step === 0 && inVeh(S.v)) { S.step = 1; S.dyn = []; S.time = 170; target(M.poi.juice.x, M.poi.juice.z + 6, 4, 'Juice stalls'); hud.objective('Deliver the oranges to the <b>juice stalls</b> on Jemaa el-Fnaa'); }
        if (S.step === 1) { if (!inVeh(S.v)) hud.objective('Get back on the <b>triporteur</b>'); else if (atTarget() && stopped()) return true; }
      }
    },
    {
      id: 'taxi', who: 'omar', title: 'Petit Taxi', pay: 400,
      intro: ['My back is finished, wld l-blad. Take my taxi for the afternoon.', 'Two fares. Drive like there is a tagine on the back seat — they pay for comfort.'],
      start() { S.v = mveh('taxi', M.poi.stationCab || { x: M.poi.omar.x + 8, z: M.poi.omar.z }); vehBlip(S.v); hud.objective('Get in the <b>petit taxi</b>'); S.step = 0; S.comfort = 1; },
      impact(v, imp) { if (v === S.v && S.step % 2 === 0 && S.step >= 2) { S.comfort -= imp * 0.035; } },
      update(dt) {
        if (lost(S.v)) return 'The taxi is wrecked';
        const sf = M.poi.stationFare || M.poi.omar, legs = [[sf, 'Pick up the fare at the <b>station</b>'], [M.poi.majorelleGate, 'Take her to the <b>Jardin gate</b> — gently'], [M.poi.majorelleGate, ''], [M.poi.hotel, 'Next fare wants the <b>grand hotel</b> in Hivernage']];
        if (S.step === 0 && inVeh(S.v)) { S.step = 1; S.dyn = []; target(sf.x, sf.z, 4, 'Fare'); hud.objective(legs[0][1]); S.ped = P.add(sf.x + 1.5, sf.z - 3, 'civ', null, { keep: true, npc: true, th: 0 }); }
        else if (S.step === 1 && atTarget() && stopped() && inVeh(S.v)) { if (S.ped) P.remove(S.ped); S.step = 2; S.comfort = 1; target(legs[1][0].x, legs[1][0].z, 4, 'Drop-off'); hud.objective(legs[1][1]); say('Passenger', 'Jardin, please. And no rally driving.'); }
        else if (S.step === 2 && atTarget() && stopped()) { S.step = 4; game.addCash(Math.round(60 * S.comfort)); S.comfort = 1; S.time = 120; target(legs[3][0].x, legs[3][0].z, 4, 'Hotel'); hud.objective(legs[3][1]); say('Passenger', 'To the hotel. I have a flight, yallah!'); }
        else if (S.step === 4 && atTarget() && stopped()) return true;
        if (S.step >= 2) { hud.meter('Comfort', S.comfort); if (S.comfort <= 0) return 'Your passenger got out, furious'; if (!inVeh(S.v)) hud.objective('Get back in the <b>taxi</b>'); }
      }
    },
    {
      id: 'souk', who: 'zineb', title: 'Souk Express', pay: 500,
      intro: ['You are Hamza’s boy? Good. My spice sacks are scattered across the Medina.', 'The alleys are too narrow for a car. Take the moped — six sacks, and be quick.'],
      start() {
        S.v = mveh('moped', { x: M.poi.zineb.x + 3, z: M.poi.zineb.z + 2, th: 1 }); vehBlip(S.v); S.step = 0; S.left = 0; S.sacks = [];
        const used = [];
        for (let k = 0; k < 400 && S.sacks.length < 6; k++) {
          const i = 39 + Math.floor(Math.random() * 24), j = 23 + Math.floor(Math.random() * 22), t = M.typeAt(i, j); if (t !== T.ALLEY && t !== T.MSTREET) continue;
          const x = G.cellX(i), z = G.cellZ(j); if (G.dist(x, z, M.poi.zineb.x, M.poi.zineb.z) < 60 || used.some(u => G.dist(u[0], u[1], x, z) < 70)) continue;
          used.push([x, z]); const p = PK.add(x, z, 'sack', 0, () => { S.left--; hud.toast((6 - S.left) + ' / 6 sacks'); }); S.sacks.push(p); S.left++;
        }
        hud.objective('Take the <b>moped</b>');
      },
      blips() { return S.sacks.filter(p => !p.gone).map(p => ({ x: p.x, z: p.z, kind: 'dest', big: true })); },
      update() {
        if (lost(S.v)) return 'The moped is wrecked';
        if (S.step === 0 && inVeh(S.v)) { S.step = 1; S.dyn = []; S.time = 45 + S.left * 32; hud.objective('Collect the <b>spice sacks</b> in the Medina'); }
        if (S.step === 1 && S.left <= 0) { S.step = 2; target(M.poi.zineb.x, M.poi.zineb.z + 3, 3, 'Lalla Zineb'); hud.objective('Bring the sacks back to <b>Lalla Zineb</b>'); }
        if (S.step === 2 && atTarget()) return true;
      },
      end() { for (const p of S.sacks) if (!p.gone) PK.remove(p); }
    },
    {
      id: 'coupe', who: 'hamza', title: 'The Collector’s Coupe', pay: 900, need: ['oranges'],
      intro: ['A notary — Mourad, they call him “Le Notaire” — took my cousin’s riad with a forged deed.', 'He parks a Simoun GT outside the casino. Take it, lose the police, bring it to my lock-up in Sidi Ghanem.'],
      start() { S.v = mveh('sport', M.poi.casinoLot, { paint: G.hex(0xc1121f) }); vehBlip(S.v); S.step = 0; hud.objective('Steal the <b>Simoun GT</b> at the casino'); },
      update() {
        if (lost(S.v)) return 'The coupé is destroyed';
        if (S.step === 0 && inVeh(S.v)) { S.step = 1; S.dyn = []; POL.setHeat(2); POL.crime(1, S.v.x, S.v.z); hud.objective('Lose the <b>police</b> — outrun them or find a body shop'); say('Idir', 'Alarm. Of course there is an alarm.'); }
        if (S.step === 1 && POL.heat === 0) { S.step = 2; target(M.poi.lockup.x, M.poi.lockup.z, 4, 'Lock-up'); hud.objective('Deliver the coupé to the <b>lock-up</b> in Sidi Ghanem'); }
        if (S.step === 2) { if (POL.heat > 0) { S.step = 1; clearTarget(); hud.objective('Lose the <b>police</b> first'); } else if (!inVeh(S.v)) vehBlip(S.v); else { S.dyn = []; if (atTarget() && stopped()) { if (S.v.hp < S.v.def.hp * 0.3) return 'The coupé is too damaged to sell'; return true; } } }
      }
    },
    {
      id: 'rally', who: 'karim', title: 'Palmeraie Rally', pay: 700,
      intro: ['Tourists pay to watch someone throw a 4×4 around the palm grove. Today that is you.', 'Hit every gate before the clock runs out. Do not hit the camels.'],
      start() {
        S.v = mveh('suv', { x: M.poi.karim.x - 8, z: M.poi.karim.z + 6, th: 0 }); vehBlip(S.v); S.step = 0;
        const cells = []; for (let j = 0; j < G.N; j++) for (let i = 0; i < G.N; i++) if (M.typeAt(i, j) === T.DIRT) cells.push([G.cellX(i), G.cellZ(j)]);
        let cx = 0, cz = 0; for (const c of cells) { cx += c[0]; cz += c[1]; } cx /= cells.length || 1; cz /= cells.length || 1;
        cells.sort((a, b) => Math.atan2(a[0] - cx, a[1] - cz) - Math.atan2(b[0] - cx, b[1] - cz));
        S.gates = []; const stp = Math.max(1, Math.floor(cells.length / 12)); for (let k = 0; k < cells.length; k += stp) S.gates.push(cells[k]);
        let s0 = 0, bd = 1e9; S.gates.forEach((g, k) => { const d = G.dist(g[0], g[1], S.v.x, S.v.z); if (d < bd) { bd = d; s0 = k; } }); S.gates = S.gates.slice(s0).concat(S.gates.slice(0, s0)); S.gates.push(S.gates[0]); S.n = 0;
        hud.objective('Get in the <b>Toubkal 4×4</b>');
      },
      update() {
        if (lost(S.v)) return 'You wrecked the rally car';
        if (S.step === 0 && inVeh(S.v)) { S.step = 1; S.dyn = []; S.time = 30 + S.gates.length * 9; const g = S.gates[0]; target(g[0], g[1], 7, 'Gate'); hud.objective('Race through the <b>gates</b> — ' + S.gates.length + ' to go'); }
        if (S.step === 1 && atTarget() && inVeh(S.v)) { S.n++; if (G.audio) G.audio.pickup(); if (S.n >= S.gates.length) return true; const g = S.gates[S.n]; target(g[0], g[1], 7, 'Gate'); S.time += 4; hud.objective('Race through the <b>gates</b> — ' + (S.gates.length - S.n) + ' to go'); }
      }
    },
    {
      id: 'ledger', who: 'zineb', title: 'The Ledger', pay: 1200, need: ['souk', 'coupe'],
      intro: ['Le Notaire keeps the real deeds in a ledger. Today it travels in a white van — he is nervous since his car vanished.', 'Stop the van. I do not care how. Bring me that book.'],
      start() {
        const c = roadNear(pl().x, pl().z, 150, 260); S.step = 0;
        S.v = c ? TR.spawnAt('van', c.i, c.j, c.h, 'fleeing', { keep: true, mission: true, paint: G.hex(0xf2f2ee) }) : null;
        if (!S.v) { const c2 = roadNear(pl().x, pl().z, 90, 320); S.v = c2 ? TR.spawnAt('van', c2.i, c2.j, c2.h, 'fleeing', { keep: true, mission: true }) : null; }
        if (S.v) { S.v.noExplode = true; S.v.keep = true; S.v.keepAlive = true; S.v.mission = true; S.v.hp = 150; S.v.ai.fleeK = 1.15; S.vehs.push(S.v); vehBlip(S.v); S.dyn[0].kind = 'target'; }
        hud.objective('Ram the <b>van</b> until it stops');
      },
      update() {
        if (!S.v || S.v.gone) return 'The van got away';
        if (S.step === 0) {
          hud.meter('Van', S.v.hp / 150, 'var(--clay)');
          if (G.dist(S.v.x, S.v.z, pl().x, pl().z) > 700) return 'The van got away';
          if (S.v.disabled || S.v.hp <= 0 || S.v.wreck) { S.step = 1; hud.meter(null); S.dyn = []; S.v.ai = null; const bx = S.v.x - Math.sin(S.v.th) * 4, bz = S.v.z - Math.cos(S.v.th) * 4; S.book = PK.add(bx, bz, 'book', 0, () => { S.step = 2; POL.setHeat(3); hud.objective('You have the ledger. Lose the <b>police</b>'); say('Idir', 'Got it. And now the whole commissariat knows.'); }); S.book.footOnly = true; target(bx, bz, 2, 'Ledger'); hud.objective('Grab the <b>ledger</b> on foot'); }
        }
        if (S.step === 2) { clearTarget(); S.step = 3; }
        if (S.step === 3 && POL.heat === 0) { S.step = 4; target(M.poi.zineb.x, M.poi.zineb.z + 3, 3, 'Lalla Zineb'); hud.objective('Bring the ledger to <b>Lalla Zineb</b> in the souk'); }
        if (S.step === 4 && atTarget()) return true;
      },
      end() { if (S.book && !S.book.gone) PK.remove(S.book); }
    },
    {
      id: 'run', who: 'hamza', title: 'Red City Run', pay: 2500, need: ['ledger', 'rally', 'taxi'],
      intro: ['The judge will see the ledger tonight — at the Menara pavilion, away from the city’s ears.', 'Le Notaire has sent his men. Whatever you drive, do not stop until you see the water.'],
      start() { S.step = 0; S.wave = 6; S.gang = []; target(M.poi.pavilion.x, M.poi.pavilion.z, 5, 'Menara pavilion'); hud.objective('Get the ledger to the <b>Menara pavilion</b>'); },
      blips() { return S.gang.filter(v => !v.gone && !v.wreck).map(v => ({ x: v.x, z: v.z, kind: 'target' })); },
      update(dt) {
        S.wave -= dt; S.gang = S.gang.filter(v => !v.gone);
        if (S.wave <= 0 && S.gang.filter(v => !v.wreck).length < 3) { S.wave = 9; const c = roadNear(pl().x, pl().z, 70, 120, G.MASK.car); if (c) { const v = TR.spawnAt('gang', c.i, c.j, c.h, 'hunter', { mission: true }); if (v) { S.gang.push(v); if (S.gang.length === 1) say('Idir', 'Black 4×4s. Subtle, Mourad.'); } } }
        if (atTarget()) return true;
      },
      end() { for (const v of S.gang) if (!v.gone && v.ai) { v.ai.mode = 'traffic'; v.ai.mask = G.MASK.car; } }
    }
  ];
  MS.total = JOBS.length;

  // --- contacts
  function nextFor(who) { return JOBS.find(j => j.who === who && MS.done.indexOf(j.id) < 0 && (!j.need || j.need.every(n => MS.done.indexOf(n) >= 0))); }
  function refreshContacts() {
    for (const who in WHO) {
      const c = MS.contacts[who], job = nextFor(who), pos = M.poi[who]; if (!pos) continue;
      if (!c.ped || c.ped.gone) c.ped = P.add(pos.x, pos.z - 1.6, 'civ', Object.assign({ skin: G.hex(0xc98f62), robe: null, hat: 0, hatCol: null, s: 1 }, WHO[who].look), { keep: true, npc: true, th: 0, state: 'idle' });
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
    MS.fare = null; refreshContacts();
  };
  function begin(job) {
    S = { job, step: 0, vehs: [], dyn: [], time: null, mk: null, tgt: null, t: 0 }; MS.active = job.id;
    refreshContacts(); hud.banner(job.title, WHO[job.who].name, '', 3);
    for (const l of job.intro) say(WHO[job.who].name, l);
    job.start();
  }
  function finish(reason, silent) {
    const job = S.job; clearTarget(); if (job.end) job.end();
    for (const v of S.vehs) if (!v.gone) { v.keep = false; v.keepAlive = false; v.mission = false; }
    if (S.ped && !S.ped.gone) P.remove(S.ped);
    hud.objective(null); hud.timer(null); hud.meter(null);
    S = null; MS.active = null;
    if (reason === true) {
      MS.done.push(job.id); game.addCash(job.pay); hud.banner('JOB DONE', job.title + '  ·  +' + job.pay.toLocaleString('en') + ' DH', 'good', 4.5); if (G.audio) G.audio.sting(2);
      if (job.id === 'run') { hud.clearSay(); say('Hamza', 'The judge has the ledger. Le Notaire is finished — and the riad is ours again.'); say('Hamza', 'Marrakech is yours, Idir. Drive it well.'); }
      game.save();
    } else if (!silent && reason) { hud.banner('JOB FAILED', reason, 'bad', 4); if (G.audio) G.audio.sting(0); }
    MS.cool = 3; refreshContacts();
  }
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
