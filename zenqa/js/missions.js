'use strict';
// ZENQA — story jobs, taxi fares.
(function (G) {
  const M = G.map, T = G.T, V = G.veh, P = G.peds, POL = G.police, TR = G.traffic, MK = G.markers, PK = G.pickups, game = G.game, hud = G.hud, I = G.input;
  const MS = G.missions = { done: [], total: 7, active: null, contacts: {}, fare: null };
  const pl = () => G.player;
  const MINT = 0x4ee0c8, SAFF = 0xf5b82e;
  const WHO = { hamza: { name: 'Hamza', letter: 'H', look: { top: G.hex(0x2f5f9a), bot: G.hex(0x2a2a30), hat: 1, hatCol: G.hex(0x8a1f1f) } }, omar: { name: 'Si Omar', letter: 'O', look: { top: G.hex(0xd8c08a), bot: G.hex(0x3a3a3a), hat: 2, hatCol: G.hex(0xa81f1f) } }, zineb: { name: 'Lalla Zineb', letter: 'Z', look: { robe: G.hex(0x2f9a94), top: G.hex(0x2f9a94), bot: G.hex(0x257a75), hat: 3, hatCol: G.hex(0xe2b93b) } }, jawad: { name: 'Jawad', letter: 'J', look: { top: G.hex(0x2a2d33), bot: G.hex(0x1f1f22), hat: 0, hatCol: null, fem: false } }, karim: { name: 'Tarik', letter: 'T', look: { top: G.hex(0xd9662a), bot: G.hex(0x7a6a4a), hat: 5, hatCol: G.hex(0xe8d9a8) } } };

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

  // --- the jobs
  const JOBS = [
    {
      id: 'oranges', who: 'hamza', title: 'Oranges for the Square', pay: 300,
      intro: ['Sfayga! Bghiti tkhdem? Bda b chwiya.|سفايگة، بغيتي تخدم؟ بدا بشوية', 'Khoud triporteur. Limoun l moualin l-3assir f Jam3 l-Fna — qbel ma ywelli confiture.|خود التريبورتور. الليمون لموالين العصير فجامع الفنا، قبل ما يولي كونفيتير'],
      start() { S.v = mveh('trike', M.poi.garageTrike); vehBlip(S.v); hud.objective('Get on the <b>triporteur</b>'); S.step = 0; },
      update() {
        if (lost(S.v)) return 'The oranges are ruined';
        if (S.step === 0 && inVeh(S.v)) { S.step = 1; S.dyn = []; S.time = 170; target(M.poi.juice.x, M.poi.juice.z + 6, 4, 'Juice stalls'); hud.objective('Deliver the oranges to the <b>juice stalls</b> on Jemaa el-Fnaa'); }
        if (S.step === 1) { if (!inVeh(S.v)) hud.objective('Get back on the <b>triporteur</b>'); else if (atTarget() && stopped()) return true; }
      }
    },
    {
      id: 'taxi', who: 'omar', title: 'Petit Taxi', pay: 400,
      intro: ['Dhri mcha a wld l-blad. Khoud taxi dyali had l-3chiya.|ضهري مشى أ ولد البلاد. خود الطاكسي ديالي هاد العشية', 'Jouj d l-klyan. Soug b chwiya b7al ila kayn tajine mn lor — kaykhlsso 3la r-raha.|جوج د الكليان. سوق بشوية بحال إلا كاين طاجين من اللور، كيخلصو على الراحة'],
      start() { S.v = mveh('taxi', M.poi.stationCab || { x: M.poi.omar.x + 8, z: M.poi.omar.z }); vehBlip(S.v); hud.objective('Get in the <b>petit taxi</b>'); S.step = 0; S.comfort = 1; },
      impact(v, imp) { if (v === S.v && S.step % 2 === 0 && S.step >= 2) { S.comfort -= imp * 0.035; } },
      update(dt) {
        if (lost(S.v)) return 'The taxi is wrecked';
        const sf = M.poi.stationFare || M.poi.omar, legs = [[sf, 'Pick up the fare at the <b>station</b>'], [M.poi.majorelleGate, 'Take her to the <b>Jardin gate</b> — gently'], [M.poi.majorelleGate, ''], [M.poi.hotel, 'Next fare wants the <b>grand hotel</b> in Hivernage']];
        if (S.step === 0 && inVeh(S.v)) { S.step = 1; S.dyn = []; target(sf.x, sf.z, 4, 'Fare'); hud.objective(legs[0][1]); S.ped = P.add(sf.x + 1.5, sf.z - 3, 'civ', null, { keep: true, npc: true, th: 0 }); }
        else if (S.step === 1 && atTarget() && stopped() && inVeh(S.v)) { if (S.ped) P.remove(S.ped); S.step = 2; S.comfort = 1; target(legs[1][0].x, legs[1][0].z, 4, 'Drop-off'); hud.objective(legs[1][1]); say('Passenger', 'L-jardin 3afak. W bla rally!|الجردة عفاك، وبلا رالي'); }
        else if (S.step === 2 && atTarget() && stopped()) { S.step = 4; game.addCash(Math.round(60 * S.comfort)); S.comfort = 1; S.time = 120; target(legs[3][0].x, legs[3][0].z, 4, 'Hotel'); hud.objective(legs[3][1]); say('Passenger', 'L l-hotel! 3endi tiyara, yallah!|للأوطيل، عندي طيارة، يالله'); }
        else if (S.step === 4 && atTarget() && stopped()) return true;
        if (S.step >= 2) { hud.meter('Comfort', S.comfort); if (S.comfort <= 0) return 'Your passenger got out, furious'; if (!inVeh(S.v)) hud.objective('Get back in the <b>taxi</b>'); }
      }
    },
    {
      id: 'souk', who: 'zineb', title: 'Souk Express', pay: 500,
      intro: ['Nta dyal Hamza? Mzyan. L-khnachi d l-3triya dyali mchttin f l-Mdina kamla.|نتا ديال حمزة؟ مزيان. الخناشي د العطرية ديالي مشتتين فالمدينة كاملة', 'D-droub dyqin 3la tomobil. Khoud l-motor — stta d l-khnachi, w zrb!|الدروب ضيقين على الطوموبيل. خود الموطور، ستة د الخناشي، وزرب'],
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
      id: 'coupe', who: 'hamza', title: 'The Collector’s Coupe', pay: 900,
      intro: ['Wahed l-3doul — Mourad, kay3iyto lih “Le Notaire” — dda r-riad d wld 3mmi b 3qd mzowwer.|واحد العدول، مراد، كيعيطو ليه لو نوطير، دا الرياض د ولد عمي بعقد مزور', 'Kaygari Simoun GT qddam l-casino. Ddiha, tlef l-boulis, w jibha l l-garage dyali f Sidi Ghanem.|كيگاري سيمون جي تي قدام الكازينو. ديها، تلف البوليس، وجيبها للگاراج ديالي فسيدي غانم'],
      start() { S.v = mveh('sport', M.poi.casinoLot, { paint: G.hex(0xc1121f) }); vehBlip(S.v); S.step = 0; hud.objective('Steal the <b>Simoun GT</b> at the casino'); },
      update() {
        if (lost(S.v)) return 'The coupé is destroyed';
        if (S.step === 0 && inVeh(S.v)) { S.step = 1; S.dyn = []; POL.setHeat(2); POL.crime(1, S.v.x, S.v.z); hud.objective('Lose the <b>police</b> — outrun them or find a body shop'); say('Sfayga', 'L-alarme. Bayna ghatkoun l-alarme.|لالارم. باينة غتكون لالارم'); }
        if (S.step === 1 && POL.heat === 0) { S.step = 2; target(M.poi.lockup.x, M.poi.lockup.z, 4, 'Lock-up'); hud.objective('Deliver the coupé to the <b>lock-up</b> in Sidi Ghanem'); }
        if (S.step === 2) { if (POL.heat > 0) { S.step = 1; clearTarget(); hud.objective('Lose the <b>police</b> first'); } else if (!inVeh(S.v)) vehBlip(S.v); else { S.dyn = []; if (atTarget() && stopped()) { if (S.v.hp < S.v.def.hp * 0.3) return 'The coupé is too damaged to sell'; return true; } } }
      }
    },
    {
      id: 'rally', who: 'karim', title: 'Palmeraie Rally', pay: 700,
      intro: ['T-touristes kaykhlsso bach ychoufo chi wahed kayl3eb b 4×4 f n-nkhil. L-youm nta houwa.|التوريست كيخلصو باش يشوفو شي واحد كيلعب بكاط كاط فالنخيل. اليوم نتا هو', 'Douz mn koull bab qbel ma ysali l-wqt. W ma tqisch j-jmal!|دوز من كل باب قبل ما يسالي الوقت، وما تقيسش الجمال'],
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
      id: 'ledger', who: 'zineb', title: 'The Ledger', pay: 1200,
      intro: ['Le Notaire mkhebbi l-3qoud s-shah f wahed d-dftar. L-youm ghadi f fourgonette bida — mqelleq mn nhar ghbrat tomobiltou.|لو نوطير مخبي العقود الصحاح فواحد الدفتر. اليوم غادي ففورگونيط بيضة، مقلق من نهار غبرات طوموبيلتو', 'Hbes l-fourgonette. Ma3lich kifach. Jib liya dak d-dftar.|حبس الفورگونيط، ماعليش كيفاش. جيب ليا داك الدفتر'],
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
          if (S.v.disabled || S.v.hp <= 0 || S.v.wreck) { S.step = 1; hud.meter(null); S.dyn = []; S.v.ai = null; const bx = S.v.x - Math.sin(S.v.th) * 4, bz = S.v.z - Math.cos(S.v.th) * 4; S.book = PK.add(bx, bz, 'book', 0, () => { S.step = 2; POL.setHeat(3); hud.objective('You have the ledger. Lose the <b>police</b>'); say('Sfayga', 'Ha houwa. W daba l-koumissariya kamla 3arfa.|ها هو. ودابا الكوميسارية كاملة عارفة'); }); S.book.footOnly = true; target(bx, bz, 2, 'Ledger'); hud.objective('Grab the <b>ledger</b> on foot'); }
        }
        if (S.step === 2) { clearTarget(); S.step = 3; }
        if (S.step === 3 && POL.heat === 0) { S.step = 4; target(M.poi.zineb.x, M.poi.zineb.z + 3, 3, 'Lalla Zineb'); hud.objective('Bring the ledger to <b>Lalla Zineb</b> in the souk'); }
        if (S.step === 4 && atTarget()) return true;
      },
      end() { if (S.book && !S.book.gone) PK.remove(S.book); }
    },
    {
      id: 'thief', who: 'hamza', title: 'Moul l-Motor', pay: 600,
      intro: ['Wahed l-berhouch khtef s-sendouq d l-garage w hreb f motor!|واحد البرهوش خطف الصندوق د الگاراج وهرب فموطور', 'Tbe3ou a Sfayga. Tiyhou mn l-motor w jib liya flousi.|تبعو أ سفايگة. طيحو من الموطور وجيب ليا فلوسي'],
      start() {
        S.step = 0; let c = roadNear(pl().x, pl().z, 110, 200, G.MASK.small) || roadNear(pl().x, pl().z, 80, 300);
        S.v = c ? TR.spawnAt('moped', c.i, c.j, c.h, 'fleeing', { keep: true, mission: true }) : null;
        if (S.v) { S.v.noExplode = true; S.v.keepAlive = true; S.v.hp = 45; S.v.ai.fleeK = 1.0; S.vehs.push(S.v); vehBlip(S.v); S.dyn[0].kind = 'target'; if (S.v.rider) { S.v.rider.look.fem = false; S.v.rider.look.m = null; S.v.rider.keep = true; } }
        hud.objective('Catch the <b>thief</b> — knock him off his moped');
      },
      update() {
        if (!S.v || S.v.gone) return 'The thief got away';
        if (S.step === 0) {
          if (G.dist(S.v.x, S.v.z, pl().x, pl().z) > 600) return 'The thief got away';
          if (S.v.disabled || S.v.hp <= 0 || S.v.wreck || !S.v.rider || !S.v.ai) { S.step = 1; S.dyn = []; S.v.ai = null; const bx = S.v.x + 1.5, bz = S.v.z + 1.5; S.book = PK.add(bx, bz, 'box', 0, () => { S.step = 2; }); S.book.footOnly = true; target(bx, bz, 2, 'Cash box'); hud.objective('Pick up the <b>cash box</b> on foot'); }
        }
        if (S.step === 2) { S.step = 3; target(M.poi.hamza.x, M.poi.hamza.z + 3, 3, 'Hamza'); hud.objective('Bring the money back to <b>Hamza</b>'); }
        if (S.step === 3 && atTarget()) return true;
      },
      end() { if (S.book && !S.book.gone) PK.remove(S.book); }
    },
    {
      id: 'range', who: 'jawad', title: 'Lhdid', pay: 800,
      intro: ['Nta houwa Sfayga? Hamza goul liya 3lik. Le Notaire ma kayl3ebch — khassek lhdid.|نتا هو سفايگة؟ حمزة گال ليا عليك. لو نوطير ما كيلعبش، خاصك الحديد', 'Hak mitraillette. Werrini ach katswa: fertek dik t-tomobilat l-khayba.|هاك ميترايات. وريني آش كتسوى: فرتك ديك الطوموبيلات الخايبة'],
      start() {
        S.step = 0; S.cars = []; MS.noHeat = true; give(2, 160);
        const types = ['sedan', 'van', 'pickup'], base = M.poi.jawad || pl();
        for (let k = 0; k < 3; k++) { const c = roadNear(base.x, base.z, 35 + k * 12, 80 + k * 15); if (!c) continue; const v = mveh(types[k], { x: c.x + (k - 1) * 1.5, z: c.z, th: G.DIR_ANG[c.h] }, { paint: G.hex(0x6a5a4a) }); if (v) { v.hp = 70; S.cars.push(v); } }
        hud.objective('Destroy the <b>3 scrap cars</b> — press <b>3</b> to draw the mitraillette');
      },
      blips() { return S.cars.filter(v => !v.gone && !v.wreck).map(v => ({ x: v.x, z: v.z, kind: 'target', big: true })); },
      update() {
        const left = S.cars.filter(v => !v.gone && !v.wreck).length;
        if (left !== S.left) { S.left = left; if (left) hud.objective('Destroy the <b>scrap cars</b> — ' + left + ' left'); }
        if (!left) return true;
      },
      end() { MS.noHeat = false; }
    },
    {
      id: 'tail', who: 'omar', title: 'The Black 4×4', pay: 1000,
      intro: ['Taxi kaychouf koulchi a wldi. L-4×4 l-k7el d Le Notaire kaydouz mn hna koull nhar.|الطاكسي كيشوف كلشي أ ولدي. الكاط كاط الكحل د لو نوطير كيدوز من هنا كل نهار', 'Tbe3ou mn b3id. Ila qrrebti bzaf ghay3iq bik, ila b3edti ghatwddrou.|تبعو من بعيد. إلا قربتي بزاف غيعيق بيك، إلا بعدتي غتوضرو'],
      start() {
        S.step = 0; S.prog = 0; S.sus = 0; const c = roadNear(pl().x, pl().z, 60, 110) || roadNear(pl().x, pl().z, 40, 200);
        S.v = c ? TR.spawnAt('gang', c.i, c.j, c.h, 'traffic', { keep: true, mission: true }) : null;
        if (S.v) { S.v.keepAlive = true; S.vehs.push(S.v); vehBlip(S.v); S.dyn[0].kind = 'target'; }
        hud.objective('Follow the <b>black 4×4</b> — not too close, not too far');
      },
      update(dt) {
        if (lost(S.v)) return 'You lost the 4×4';
        const d = G.dist(S.v.x, S.v.z, pl().x, pl().z);
        if (d > 140) return 'You lost the 4×4';
        if (d < 13) S.sus += dt * 0.3; else S.sus = Math.max(0, S.sus - dt * 0.08);
        if (S.v.hp < S.v.def.hp - 5) S.sus = 1;
        if (d >= 13 && d < 85) S.prog += dt;
        hud.meter('Suspicion', S.sus, 'var(--clay)'); hud.timer(Math.max(0, 75 - S.prog));
        if (S.sus >= 1) return 'He spotted you';
        if (S.prog >= 75) { say('Sfayga', 'Dkhel l depot f Sidi Ghanem. Hna fin mkhebbi koulchi.|دخل للديبو فسيدي غانم. هنا فين مخبي كلشي'); return true; }
      },
      end() { hud.timer(null); }
    },
    {
      id: 'depot', who: 'jawad', title: 'Sidi Ghanem by Night', pay: 1500,
      intro: ['L-depot d Le Notaire fih l-3qoud l-mzowrin kamlin. W fih rjalou tahouma.|الديبو د لو نوطير فيه العقود المزورين كاملين. وفيه رجالو تاهوما', 'Dkhel, saffi m3ahoum, w jib l-wraq. Hak chwiya d l-qertas.|دخل، صافي معاهم، وجيب الوراق. هاك شوية د القرطاس'],
      start() { S.step = 0; S.thugs = []; pl().am[1] += 24; pl().am[2] = (pl().am[2] || 0) + 80; const d = M.poi.lockupDoor || M.poi.lockup; S.c = { x: d.x, z: d.z }; target(S.c.x, S.c.z, 9, 'Depot'); hud.objective('Go to the <b>depot</b> in Sidi Ghanem'); },
      blips() { return thugBlips(); },
      update() {
        const d = G.dist(pl().x, pl().z, S.c.x, S.c.z);
        if (S.step === 0 && d < 55) { S.step = 1; clearTarget(); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; thug(S.c.x + Math.sin(a) * (5 + k % 3 * 4), S.c.z + Math.cos(a) * (5 + k % 3 * 4), 9 + k * 2); } hud.objective('Take out the <b>guards</b> — 6 left'); say('Sfayga', 'Stta. Jawad goul “chwiya”.|ستة. جواد گال شوية'); }
        if (S.step === 1) { const n = alive().length; if (n !== S.n) { S.n = n; if (n) hud.objective('Take out the <b>guards</b> — ' + n + ' left'); } if (!n) { S.step = 2; S.book = PK.add(S.c.x, S.c.z, 'book', 0, () => { S.step = 3; }); S.book.footOnly = true; target(S.c.x, S.c.z, 2, 'Papers'); hud.objective('Grab the <b>forged deeds</b>'); } }
        if (S.step === 3) { S.step = 4; POL.setHeat(2); clearTarget(); hud.objective('Lose the <b>police</b>'); }
        if (S.step === 4 && POL.heat === 0) return true;
      },
      end() { if (S.book && !S.book.gone) PK.remove(S.book); }
    },
    {
      id: 'convoy', who: 'jawad', title: 'RPG', pay: 1800,
      intro: ['Le Notaire 3ref chkoun dkhel l depot dyalou. Sift rb3a d l-4×4 ydouro 3lik.|لو نوطير عرف شكون دخل للديبو ديالو. صيفط ربعة د الكاط كاط يدورو عليك', 'Hak hadi — lance-roquettes. Ma tqerrebch mnhoum, w ma ttirich qrib mn rask!|هاك هادي، لانس روكيط. ما تقربش منهم، وما تيريش قريب من راسك'],
      start() { S.step = 0; S.gang = []; S.wave = 3; S.kills = 0; S.seen = []; give(5, 8); hud.objective('Destroy the <b>4 black 4×4s</b> with the rocket launcher'); },
      blips() { return gangBlips(); },
      update(dt) {
        if (S.kills + S.gang.filter(v => !v.wreck).length < 4) hunters(dt, 2, 7);
        for (const v of S.gang) if (v.wreck && S.seen.indexOf(v) < 0) { S.seen.push(v); S.kills++; if (S.kills < 4) hud.objective('Destroy the <b>black 4×4s</b> — ' + (4 - S.kills) + ' left'); }
        if (pl().am[5] <= 0 && pl().weapon === 5 && !S.gave) { S.gave = true; pl().am[5] += 4; hud.toast('Jawad sent 4 more rockets'); }
        if (S.kills >= 4) return true;
      },
      end() { calmGang(); }
    },
    {
      id: 'witness', who: 'omar', title: 'The Witness', pay: 1600,
      intro: ['Khalti Zhor kanet katkhdem 3end Le Notaire. Chafet koulchi w bghat tchhed.|خالتي زهور كانت كتخدم عند لو نوطير. شافت كلشي وبغات تشهد', 'Khoud l-grand taxi, jibha mn r-riad w wesselha l l-koumissariya. Ghadi ytb3ouk.|خود الگران طاكسي، جيبها من الرياض ووصلها للكوميسارية. غادي يتبعوك'],
      start() { S.step = 0; S.gang = []; S.wave = 8; S.v = mveh('grand', M.poi.stationCab || { x: M.poi.omar.x + 8, z: M.poi.omar.z }); vehBlip(S.v); hud.objective('Get in the <b>grand taxi</b>'); },
      blips() { return gangBlips(); },
      update(dt) {
        if (lost(S.v)) return 'The taxi is wrecked';
        const r = M.poi.riad, c = M.poi.police;
        if (S.step === 0 && inVeh(S.v)) { S.step = 1; S.dyn = []; target(r.x + 6, r.z, 5, 'Khalti Zhor'); hud.objective('Pick up <b>Khalti Zhor</b> near the riad'); }
        else if (S.step === 1 && atTarget() && stopped() && inVeh(S.v)) { S.step = 2; target(c.x, c.z + 8, 5, 'Commissariat'); hud.objective('Drive her to the <b>commissariat</b> — keep the taxi alive'); say('Khalti Zhor', 'Soug a wldi, soug! Hadouk machi nass.|سوق أ ولدي، سوق! هادوك ماشي ناس'); }
        else if (S.step === 2) { hunters(dt, 2, 11); hud.meter('Taxi', S.v.hp / S.v.def.hp, 'var(--clay)'); if (!inVeh(S.v)) hud.objective('Get back in the <b>taxi</b>'); else if (atTarget() && stopped()) return true; }
      },
      end() { calmGang(); }
    },
    {
      id: 'sprint', who: 'karim', title: 'Boulevard Sprint', pay: 1400,
      intro: ['Le Notaire 3endou wahed s-sem3a: hetta wahed ma sbqou f Mrrakch. L-youm ghadi nhchmouh.|لو نوطير عندو واحد السمعة: حتى واحد ما سبقو فمراكش. اليوم غادي نحشموه', 'Khoud Simoun GT dyali. Douz mn l-bibane kamlin qbel l-wqt — l-mdina kamla katfrrej.|خود سيمون جي تي ديالي. دوز من البيبان كاملين قبل الوقت، المدينة كاملة كتفرج'],
      start() {
        S.step = 0; S.v = mveh('sport', { x: M.poi.karim.x - 8, z: M.poi.karim.z + 6, th: 0 }, { paint: G.hex(0xf5b82e) }); vehBlip(S.v);
        S.gates = []; let px = S.v.x, pz = S.v.z;
        for (let k = 0; k < 9; k++) { let best = null; for (let q = 0; q < 6; q++) { const c = roadNear(px, pz, 170, 260); if (!c) continue; if (S.gates.some(g => G.dist(g[0], g[1], c.x, c.z) < 120)) continue; best = c; break; } if (!best) break; S.gates.push([best.x, best.z]); px = best.x; pz = best.z; }
        S.n = 0; hud.objective('Get in the <b>Simoun GT</b>');
      },
      update() {
        if (lost(S.v)) return 'You wrecked the Simoun';
        if (!S.gates.length) return true;
        if (S.step === 0 && inVeh(S.v)) { S.step = 1; S.dyn = []; const g = S.gates[0]; S.time = 16 + G.dist(g[0], g[1], S.v.x, S.v.z) / 13; target(g[0], g[1], 8, 'Gate'); hud.objective('Hit every <b>gate</b> — ' + S.gates.length + ' to go'); }
        if (S.step === 1 && atTarget() && inVeh(S.v)) { S.n++; if (G.audio) G.audio.pickup(); if (S.n >= S.gates.length) return true; const g = S.gates[S.n], o = S.gates[S.n - 1]; target(g[0], g[1], 8, 'Gate'); S.time += G.dist(g[0], g[1], o[0], o[1]) / 15; hud.objective('Hit every <b>gate</b> — ' + (S.gates.length - S.n) + ' to go'); }
      }
    },
    {
      id: 'siege', who: 'hamza', title: 'The Garage', pay: 2000,
      intro: ['Sfayga! Rjal Le Notaire jayin yherqou l-garage. Ma 3endi hetta wahed mn ghirek.|سفايگة! رجال لو نوطير جايين يحرقو الگاراج. ما عندي حتى واحد من غيرك', 'Bqa hna w ma tkhelli hetta wahed ydouz. Tlata d l-mwjat, goulou.|بقا هنا وما تخلي حتى واحد يدوز. تلاتة د الموجات، گالو'],
      start() { S.step = 0; S.thugs = []; S.w = 0; S.gap = 3; pl().am[1] += 36; if (pl().guns[2]) pl().am[2] += 120; if (pl().guns[3]) pl().am[3] += 16; hud.objective('Defend <b>Hamza’s garage</b> — wave 1 of 3'); },
      blips() { return thugBlips(); },
      update(dt) {
        const h = M.poi.hamza; if (G.dist(pl().x, pl().z, h.x, h.z) > 130) return 'You abandoned the garage';
        if (alive().length) return;
        if (S.w >= 3) return true;
        S.gap -= dt; if (S.gap > 0) return;
        S.w++; S.gap = 5; const n = 3 + S.w;
        for (let k = 0; k < n; k++) { const c = roadNear(h.x, h.z, 38, 60) || { x: h.x + 45, z: h.z }; thug(c.x + (Math.random() - 0.5) * 6, c.z + (Math.random() - 0.5) * 6, 8 + k * 2); }
        hud.objective('Defend <b>Hamza’s garage</b> — wave ' + S.w + ' of 3'); if (G.audio) G.audio.sting(1);
      }
    },
    {
      id: 'run', who: 'hamza', title: 'Red City Run', pay: 2500,
      intro: ['L-qadi ghaychouf d-dftar had l-lila — f l-Menara, b3id 3la wdnin l-mdina.|القاضي غيشوف الدفتر هاد الليلة، فالمنارة، بعيد على ودنين المدينة', 'Le Notaire sift rjalou. B ach ma kount ghadi, ma tw9efch htta tchouf l-ma.|لو نوطير صيفط رجالو. باش ما كنت غادي، ما توقفش حتى تشوف الما'],
      start() { S.step = 0; S.wave = 6; S.gang = []; S.thugs = []; target(M.poi.pavilion.x, M.poi.pavilion.z, 5, 'Menara pavilion'); hud.objective('Get the ledger to the <b>Menara pavilion</b>'); },
      blips() { return S.gang.filter(v => !v.gone && !v.wreck).map(v => ({ x: v.x, z: v.z, kind: 'target' })); },
      update(dt) {
        S.wave -= dt; S.gang = S.gang.filter(v => !v.gone);
        if (S.step === 0 && S.wave <= 0 && S.gang.filter(v => !v.wreck).length < 3) { S.wave = 9; const c = roadNear(pl().x, pl().z, 70, 120, G.MASK.car); if (c) { const v = TR.spawnAt('gang', c.i, c.j, c.h, 'hunter', { mission: true }); if (v) { S.gang.push(v); if (S.gang.length === 1) say('Sfayga', '4×4 k7lin. Mstour bzaf a Mourad.|كاط كاط كحلين. مستور بزاف أ مراد'); } } }
        if (S.step === 0 && atTarget()) {
          const c = roadNear(pl().x, pl().z, 50, 110) || roadNear(pl().x, pl().z, 30, 200); S.boss = c ? TR.spawnAt('gang', c.i, c.j, c.h, 'fleeing', { keep: true, mission: true, paint: G.hex(0x5a0f14) }) : null;
          if (!S.boss) return true;
          S.step = 1; clearTarget(); S.boss.noExplode = true; S.boss.keepAlive = true; S.boss.hp = 260; S.boss.ai.fleeK = 1.1; S.vehs.push(S.boss); vehBlip(S.boss); S.dyn[0].kind = 'target';
          hud.objective('Le Notaire is running — <b>stop his 4×4</b>'); say('Hamza', 'L-qadi chaf d-dftar! Le Notaire hareb — ma tkhellihch!|القاضي شاف الدفتر! لو نوطير هارب، ما تخليهش');
        }
        if (S.step === 1) { if (S.boss.gone || G.dist(S.boss.x, S.boss.z, pl().x, pl().z) > 700) return 'Le Notaire escaped'; hud.meter('Le Notaire', S.boss.hp / 260, 'var(--clay)'); if (S.boss.disabled || S.boss.hp <= 0 || S.boss.wreck) return true; }
      },
      end() { calmGang(); }
    }
  ];
  const ORDER = ['oranges', 'taxi', 'souk', 'thief', 'rally', 'coupe', 'range', 'ledger', 'tail', 'depot', 'convoy', 'witness', 'sprint', 'siege', 'run'];
  JOBS.sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
  MS.total = JOBS.length; MS.jobs = JOBS;
  MS.next = () => JOBS.find(j => MS.done.indexOf(j.id) < 0) || null;

  // --- contacts
  function nextFor(who) { const j = MS.next(); return j && j.who === who ? j : undefined; }
  const posOf = who => M.poi[who] || (who === 'jawad' ? (M.poi.lockupDoor || M.poi.hamza) : null);
  function refreshContacts() {
    for (const who in WHO) {
      const c = MS.contacts[who], job = nextFor(who), pos = posOf(who); if (!pos) continue;
      if (who !== 'jawad' && (!c.ped || c.ped.gone)) c.ped = P.add(pos.x, pos.z - 1.6, 'civ', Object.assign({ skin: G.hex(0xc98f62), robe: null, hat: 0, hatCol: null, s: 1 }, WHO[who].look), { keep: true, npc: true, th: 0, state: 'idle' });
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
    S = { job, step: 0, vehs: [], dyn: [], thugs: [], gang: [], time: null, mk: null, tgt: null, t: 0 }; MS.active = job.id;
    refreshContacts(); hud.banner(job.title, 'Mission ' + (JOBS.indexOf(job) + 1) + ' / ' + JOBS.length + '  ·  ' + WHO[job.who].name, '', 3.5);
    for (const l of job.intro) say(WHO[job.who].name, l);
    job.start();
  }
  function finish(reason, silent) {
    const job = S.job; clearTarget(); if (job.end) job.end();
    for (const v of S.vehs) if (!v.gone) { v.keep = false; v.keepAlive = false; v.mission = false; }
    if (S.ped && !S.ped.gone) P.remove(S.ped);
    for (const t of S.thugs || []) if (!t.gone) { if (t.state === 'dead') t.keep = false; else P.remove(t); }
    MS.noHeat = false;
    hud.objective(null); hud.timer(null); hud.meter(null);
    S = null; MS.active = null;
    if (reason === true) {
      MS.done.push(job.id); game.addCash(job.pay); hud.banner(MS.done.length >= JOBS.length ? 'STORY COMPLETE' : 'MISSION PASSED', job.title + '  ·  +' + job.pay.toLocaleString('en') + ' DH', 'good', 4.5); if (G.audio) G.audio.sting(2);
      if (job.id === 'run') { hud.clearSay(); say('Hamza', 'D-dftar 3end l-qadi. Le Notaire sala — w r-riad rje3 lina.|الدفتر عند القاضي. لو نوطير سالا، والرياض رجع لينا'); say('Hamza', 'Mrrakch dyalek a Sfayga. Soug fiha mzyan.|مراكش ديالك أ سفايگة. سوق فيها مزيان'); }
      game.save();
    } else if (!silent && reason) { hud.banner('MISSION FAILED', reason, 'bad', 4); if (G.audio) G.audio.sting(0); }
    MS.cool = 3; refreshContacts();
    if (reason === true) { const nx = MS.next(); if (nx) hud.toast('Next: ' + nx.title, 'See ' + WHO[nx.who].name + ' — marked on the map'); }
  }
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
