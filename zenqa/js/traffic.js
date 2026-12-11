'use strict';
// ZENQA — life on the streets: traffic and parked vehicles, AI drivers, pedestrians, police and heat.
(function (G) {
  const M = G.map, T = G.T, Z = G.Z, clamp = G.clamp, V = G.veh, P = G.peds;
  const TR = G.traffic = { t: 0, tp: 0, moving: 0, density: 1, pedDensity: 1 };
  const POL = G.police = { heat: 0, pts: 0, unseen: 0, seen: false, t: 0, spawnT: 0, bfsT: 0, field: null, last: { x: 0, z: 0 }, lock: 0 };
  const LEVELS = [0, 8, 28, 60, 105, 160], EVADE = [0, 10, 15, 21, 28, 36];

  function boundary(i, j, m, off) { const r = (m + 1) % 4; return { x: G.cellX(i) + G.DX[m] * 10 + G.DX[r] * off, z: G.cellZ(j) + G.DZ[m] * 10 + G.DZ[r] * off }; }
  function pickW(tbl) { let s = 0; for (const k in tbl) s += tbl[k]; let r = Math.random() * s; for (const k in tbl) { r -= tbl[k]; if (r <= 0) return k; } }
  const MIX = {
    road: { hatch: 24, sedan: 16, taxi: 15, grand: 6, moped: 15, suv: 7, pickup: 6, van: 5, bus: 3, sport: 2, trike: 3 },
    medina: { moped: 46, trike: 20, taxi: 18, hatch: 8, pickup: 4 },
    alley: { moped: 80, trike: 20 },
    dirt: { suv: 40, pickup: 30, moped: 30 },
    ind: { pickup: 26, van: 22, trike: 12, hatch: 14, sedan: 8, moped: 10, suv: 8 }
  };

  // ---------------------------------------------------------------- AI path following
  function aiInit(v, i, j, h, mode, o) {
    const d = v.def;
    const mask = mode === 'traffic' || mode === 'fleeing' ? (d.two || d.key === 'trike' ? G.MASK.small : M.typeAt(i, j) === T.DIRT ? G.MASK.offroad : G.MASK.car) : G.MASK.any;
    v.ai = Object.assign({ mode, i, j, h, h0: h, lane: [-5, -1, 3][Math.floor(Math.random() * 3)], pts: [], last: { x: v.x, z: v.z }, wait: 0, creep: 0, k: 0.85 + Math.random() * 0.3, mask, panic: 0, rev: 0, slow: 0, honk: 0 }, o || {});
    if (d.key === 'bus' || d.key === 'van') v.ai.lane = 3;
  }
  function aiPlan(v) {
    const a = v.ai, mv = M.moves(a.i, a.j, a.h, a.h0, a.mask);
    let m = mv[Math.floor(Math.random() * mv.length)];
    if (mv.indexOf(a.h) >= 0 && Math.random() < 0.55) m = a.h;
    const off = M.laneOff(a.i, a.j, m, a.lane), b = boundary(a.i, a.j, m, off);
    const ni = a.i + G.DX[m], nj = a.j + G.DZ[m], lim = M.speedLimit(M.typeAt(ni, nj));
    if (m !== a.h) {
      const horiz = a.h === 1 || a.h === 3, c = horiz ? { x: b.x, z: a.last.z } : { x: a.last.x, z: b.z };
      for (const t of [0.3, 0.55, 0.8]) { const u = 1 - t; a.pts.push({ x: u * u * a.last.x + 2 * u * t * c.x + t * t * b.x, z: u * u * a.last.z + 2 * u * t * c.z + t * t * b.z, sp: Math.min(lim, 5.5) }); }
    }
    a.pts.push({ x: b.x, z: b.z, sp: lim }); a.last = b;
    a.i = ni; a.j = nj; a.h = m; if (!M.junc[M.idx(ni, nj)]) a.h0 = m;
  }
  function blockedAhead(v, range) {
    const sn = Math.sin(v.th), cs = Math.cos(v.th), d = v.def, L = V.list;
    for (let k = 0; k < L.length; k++) {
      const o = L[k]; if (o === v) continue;
      const dx = o.x - v.x, dz = o.z - v.z; if (dx * dx + dz * dz > 900) continue;
      const along = dx * sn + dz * cs - o.def.L * 0.5, lat = Math.abs(-dx * cs + dz * sn);
      if (along > -1 && along < range + d.L * 0.5 && lat < d.W / 2 + o.def.W / 2 + 0.35) {
        // ignore traffic clearly moving away faster
        return o;
      }
    }
    const pl = G.player;
    const chk = (x, z) => { const dx = x - v.x, dz = z - v.z, along = dx * sn + dz * cs, lat = Math.abs(-dx * cs + dz * sn); return along > 0 && along < range * 0.75 + d.L * 0.5 + 1 && lat < d.W / 2 + 0.7; };
    if (!pl.veh && chk(pl.x, pl.z)) return pl;
    const Q = P.list;
    for (let k = 0; k < Q.length; k++) { const p = Q[k]; if (p.veh || p.state === 'dead' || p.kind === 'player') continue; if (Math.abs(p.x - v.x) < 16 && Math.abs(p.z - v.z) < 16 && chk(p.x, p.z)) return p; }
    return null;
  }
  function driveTo(v, tx, tz, tgtSp, dt) {
    const dx = tx - v.x, dz = tz - v.z, err = G.angDiff(v.th, Math.atan2(dx, dz));
    v.in.steer = clamp(err * 2.4, -1, 1);
    const turnSlow = Math.abs(err) > 0.5 ? Math.max(4, tgtSp * 0.5) : tgtSp;
    const sp = v.vf;
    if (sp < turnSlow - 0.6) v.in.thr = clamp((turnSlow - sp) * 0.5, 0.25, 1); else if (sp > turnSlow + 1.2) v.in.thr = -0.5; else v.in.thr = 0.12;
    v.in.hb = false;
    return err;
  }
  function aiTraffic(v, dt) {
    const a = v.ai;
    while (a.pts.length < 5) aiPlan(v);
    let tp = a.pts[0];
    const sn = Math.sin(v.th), cs = Math.cos(v.th);
    for (let guard = 0; guard < 4; guard++) {
      const dx = tp.x - v.x, dz = tp.z - v.z, d = Math.hypot(dx, dz), along = dx * sn + dz * cs;
      if (d < 3.4 + Math.abs(v.vf) * 0.28 || (along < 0 && d < 9)) { a.pts.shift(); while (a.pts.length < 5) aiPlan(v); tp = a.pts[0]; } else break;
    }
    if (a.panic > 0) a.panic -= dt;
    const fast = a.mode === 'fleeing' ? (a.fleeK || 2.0) : a.panic > 0 ? 1.7 : 1;
    let tgt = tp.sp * a.k * fast * (G.sky.night > 0.8 ? 0.95 : 1);
    if (a.creep > 0) a.creep -= dt;
    const range = 3.5 + Math.max(0, v.vf) * (fast > 1 ? 0.45 : 0.95);
    const blk = a.creep > 0 ? null : blockedAhead(v, range);
    if (blk && !(fast > 1 && blk.kind)) {
      tgt = 0; a.wait += dt;
      if (a.wait > 3 && a.honk <= 0 && Math.random() < 0.02) { a.honk = 4; if (G.audio) G.audio.horn(v.x, v.z, v.def.bike); }
      if (a.wait > 8) { a.creep = 2.2; a.wait = 4; }
    } else a.wait = Math.max(0, a.wait - dt * 2);
    if (a.honk > 0) a.honk -= dt;
    driveTo(v, tp.x, tp.z, tgt, dt);
    if (tgt === 0) { v.in.thr = v.vf > 0.4 ? -1 : 0; }
    // lost the lane entirely (shoved): re-anchor
    if (G.dist(v.x, v.z, tp.x, tp.z) > 34) { const c = M.nearestRoad(v.x, v.z, a.mask, 4); if (c) { a.i = c[0]; a.j = c[1]; a.pts.length = 0; a.last = { x: v.x, z: v.z }; a.h = dirOf(v.th); a.h0 = a.h; } }
    stuckCheck(v, dt, tgt > 1);
  }
  function dirOf(th) { const s = Math.sin(th), c = Math.cos(th); return Math.abs(s) > Math.abs(c) ? (s > 0 ? 1 : 3) : (c > 0 ? 2 : 0); }
  function stuckCheck(v, dt, trying) {
    const a = v.ai;
    if (a.rev > 0) { a.rev -= dt; v.in.thr = -0.8; v.in.steer = -v.in.steer; return true; }
    if (trying && Math.abs(v.vf) < 0.8) { a.slow += dt; if (a.slow > 1.6) { a.rev = 1.1 + Math.random() * 0.6; a.slow = 0; } } else a.slow = Math.max(0, a.slow - dt);
    return false;
  }
  // chase: police and hunters
  function aiChase(v, dt) {
    const a = v.ai, pl = G.player, tx0 = pl.x, tz0 = pl.z;
    const dist = G.dist(v.x, v.z, tx0, tz0);
    let tx = tx0, tz = tz0;
    const los = dist < 24 || G.col.los(v.x, v.z, tx0, tz0);
    if (los) { const lead = clamp(dist / 34, 0, 0.9); tx += pl.vx * lead; tz += pl.vz * lead; }
    else if (POL.field) {
      let i = G.toCell(v.x), j = G.toCell(v.z);
      if (!M.inb(i, j) || POL.field[M.idx(i, j)] < 0) { const c = M.nearestRoad(v.x, v.z, G.MASK.any, 5); if (c) { i = c[0]; j = c[1]; } }
      for (let step = 0; step < 2; step++) {
        let bi = i, bj = j, bd = M.inb(i, j) ? POL.field[M.idx(i, j)] : 9999; if (bd < 0) bd = 9999;
        for (let m = 0; m < 4; m++) { const p = i + G.DX[m], q = j + G.DZ[m]; if (!M.inb(p, q)) continue; const d = POL.field[M.idx(p, q)]; if (d >= 0 && d < bd) { bd = d; bi = p; bj = q; } }
        if (step === 1 && !G.col.los(v.x, v.z, G.cellX(bi), G.cellZ(bj))) break;
        i = bi; j = bj;
      }
      tx = G.cellX(i); tz = G.cellZ(j);
    }
    const plSp = Math.hypot(pl.vx, pl.vz);
    const hunter = a.mode === 'hunter';
    let tgt = v.def.maxSp * (hunter ? 0.95 : 1) * POL.D.sp;
    if (!hunter && dist < 9 && plSp < 3.5) tgt = 0;
    else if (dist < 30) tgt = Math.max(plSp + 9, 14);
    const err = driveTo(v, tx, tz, tgt, dt);
    if (Math.abs(err) > 1.0 && v.vf > 11) { v.in.thr = -0.6; v.in.hb = Math.abs(err) > 1.4; }
    if (tgt === 0) v.in.thr = v.vf > 0.5 ? -1 : 0;
    if (!stuckCheck(v, dt, tgt > 1)) {
      // deploy an officer when the suspect is slow or on foot
      if (!hunter && !a.deployed && dist < 13 && plSp < 5 && Math.abs(v.vf) < 3) {
        a.deployed = true; const d = V.doorPos(v, 1);
        const c = P.add(d.x, d.z, 'cop', null, { state: 'cop', th: v.th }); if (c) { c.home = v; a.officer = c; }
      }
      if (a.deployed && a.officer && (a.officer.gone || (dist > 40 && G.dist(a.officer.x, a.officer.z, v.x, v.z) > 45))) { if (!a.officer.gone) P.remove(a.officer); a.deployed = false; a.officer = null; }
    }
    if (a.deployed && dist < 13 && plSp < 5) { v.in.thr = v.vf > 0.5 ? -1 : 0; }
  }
  TR.aiInit = aiInit; TR.aiPlan = aiPlan;

  // ---------------------------------------------------------------- spawning
  function nearVeh(x, z, r) { for (const o of V.list) if (Math.abs(o.x - x) < r && Math.abs(o.z - z) < r) return true; return false; }
  function candidateCell(mask, rMin, rMax) {
    const pl = G.player;
    for (let tries = 0; tries < 10; tries++) {
      let ang = Math.random() * 6.283;
      const sp = Math.hypot(pl.vx, pl.vz);
      if (sp > 8 && Math.random() < 0.7) ang = Math.atan2(pl.vx, pl.vz) + (Math.random() - 0.5) * 1.6;
      const r = rMin + Math.random() * (rMax - rMin), x = pl.x + Math.sin(ang) * r, z = pl.z + Math.cos(ang) * r;
      const c = M.nearestRoad(x, z, mask, 2); if (!c) continue;
      const cx = G.cellX(c[0]), cz = G.cellZ(c[1]), d = G.dist(cx, cz, pl.x, pl.z);
      if (d < rMin * 0.85 || d > rMax * 1.25) continue;
      return c;
    }
    return null;
  }
  function headingFor(i, j, mask) {
    const f = M.flow[M.idx(i, j)], opts = [];
    for (let m = 0; m < 4; m++) {
      if (f && !(f & (1 << m))) continue;
      const a = i + G.DX[m], b = j + G.DZ[m];
      if (M.inb(a, b) && (mask & (1 << M.type[M.idx(a, b)]))) opts.push(m);
    }
    return opts.length ? opts[Math.floor(Math.random() * opts.length)] : -1;
  }
  TR.spawnAt = function (type, i, j, h, mode, o) {
    const lane = [-5, -1, 3][Math.floor(Math.random() * 3)];
    const t = M.typeAt(i, j), f = M.flow[M.idx(i, j)];
    const off = t === T.AVE && (f & (1 << h)) ? lane : t === T.ALLEY ? 1.15 : t === T.MSTREET ? 1.9 : t === T.DIRT ? 2 : 2.5;
    const r = (h + 1) % 4, x = G.cellX(i) + G.DX[r] * off, z = G.cellZ(j) + G.DZ[r] * off;
    if (nearVeh(x, z, 9)) return null;
    const v = V.spawn(type, x, z, G.DIR_ANG[h], o); if (!v) return null;
    aiInit(v, i, j, h, mode || 'traffic'); v.ai.lane = lane; v.ai.last = { x, z };
    v.vx = Math.sin(v.th) * 6; v.vz = Math.cos(v.th) * 6; v.vf = 6;
    if (v.def.bike) TR.addRider(v);
    return v;
  };
  TR.addRider = function (v, kind) {
    const p = P.add(v.x, v.z, kind || 'civ', null, { state: 'rider', sit: true, sitY: v.def.key === 'trike' ? -0.08 : -0.1 });
    if (p) { p.veh = v; v.rider = p; }
    return p;
  };
  function spawnTraffic() {
    const pl = G.player, zone = M.zoneAt(pl.x, pl.z);
    const c = candidateCell(G.MASK.small | (1 << T.DIRT), 105, 170); if (!c) return;
    const i = c[0], j = c[1], t = M.type[M.idx(i, j)], cz = M.zone[M.idx(i, j)];
    const mix = t === T.ALLEY ? MIX.alley : t === T.MSTREET ? MIX.medina : t === T.DIRT ? MIX.dirt : cz === Z.INDUSTRIAL ? MIX.ind : MIX.road;
    let type = pickW(mix);
    if (POL.heat === 0 && t !== T.ALLEY && t !== T.MSTREET && t !== T.DIRT && Math.random() < 0.04) type = 'police';
    const mask = type === 'moped' || type === 'm103' || type === 'trike' ? G.MASK.small : t === T.DIRT ? G.MASK.offroad : G.MASK.car;
    if (!(mask & (1 << t))) return;
    const h = headingFor(i, j, mask); if (h < 0) return;
    const v = TR.spawnAt(type, i, j, h, 'traffic');
    if (v && type === 'police') v.ai.cop = true;
  }
  function managePark(dt) {
    const pl = G.player;
    for (const s of G.parkSpots) {
      const d = G.dist(s.x, s.z, pl.x, pl.z);
      if (s.v && (s.v.gone || s.v.touched)) { s.v = null; s.cool = 90; }
      if (s.cool > 0) { s.cool -= dt * 4; continue; }
      if (!s.v && d < 150 && d > 45 || (!s.v && s.keep && d < 150 && !s.once)) {
        if (nearVeh(s.x, s.z, 3)) continue;
        const type = s.types[Math.floor(Math.random() * s.types.length)];
        if (type === 'police' && POL.heat > 0) continue;
        s.v = V.spawn(type, s.x, s.z, s.th); s.once = true; if (s.v) s.v.parked = true;
      } else if (s.v && d > 210) { V.remove(s.v); s.v = null; }
    }
  }
  function spawnPed() {
    const pl = G.player;
    const hi = TR.pedDensity > 1.2, c = candidateCell(G.MASK.ped, hi ? 14 : 38, hi ? 68 : 115); if (!c) return;
    const i = c[0], j = c[1], t = M.type[M.idx(i, j)], zone = M.zone[M.idx(i, j)];
    const h = Math.floor(Math.random() * 4);
    let mm = -1; for (let q = 0; q < 4; q++) { const m = (h + q) % 4, a = i + G.DX[m], b = j + G.DZ[m]; if (M.inb(a, b) && (G.MASK.ped & (1 << M.type[M.idx(a, b)])) && !(M.flow[M.idx(i, j)] && !(M.flow[M.idx(i, j)] & (1 << m)))) { mm = m; break; } }
    if (mm < 0) return;
    const off = t === T.PLAZA ? (Math.random() - 0.5) * 16 : M.walkOff(i, j, mm), r = (mm + 1) % 4;
    const along = (Math.random() - 0.5) * 14;
    const x = G.cellX(i) + G.DX[r] * off + G.DX[mm] * along, z = G.cellZ(j) + G.DZ[r] * off + G.DZ[mm] * along;
    const d = G.dist(x, z, pl.x, pl.z);
    if (d < (hi ? 34 : 60) && G.col.los(x, z, pl.x, pl.z) && G.inView && G.inView(x, z)) return;
    const cop = (zone === Z.GUELIZ || zone === Z.JEMAA || zone === Z.HIVERNAGE || zone === Z.KOUTOUBIA) && Math.random() < 0.05 && POL.heat === 0;
    const p = P.add(x, z, cop ? 'cop' : 'civ', null, { state: 'walk', th: G.DIR_ANG[mm] }); if (!p) return;
    if (cop) p.cop = true;
    P.navStart(p, i, j, mm);
    if (t === T.PLAZA && Math.random() < 0.35) { p.state = 'idle'; p.t = 4 + Math.random() * 14; }
  }
  const PED_TARGET = [8, 22, 13, 26, 5, 10, 6, 7, 22, 30, 36, 20];
  TR.update = function (dt) {
    const pl = G.player, zone = M.zoneAt(pl.x, pl.z), night = G.sky.night;
    TR.t -= dt; TR.tp -= dt;
    // counts and despawn
    let moving = 0;
    for (let k = V.list.length - 1; k >= 0; k--) {
      const v = V.list[k], d = G.dist(v.x, v.z, pl.x, pl.z);
      if (v === pl.veh || v.keepAlive || v.mission) continue;
      if (v.ai && (v.ai.mode === 'traffic')) { moving++; if (d > 215 || (v.ai.wait > 3.9 && d > 70 && !(G.inView && G.inView(v.x, v.z)))) { V.remove(v); continue; } }
      else if (v.ai && (v.ai.mode === 'police' || v.ai.mode === 'hunter')) { if (d > 280) V.remove(v); }
      else if (v.wreck) { if (d > 130 || v.age > 400) V.remove(v); }
      else if (!v.driver && !v.parked && d > 260 && v !== pl.lastVeh) V.remove(v);
      else if (!v.driver && v === pl.lastVeh && d > 320) V.remove(v);
    }
    TR.moving = moving;
    const want = Math.round((zone === Z.MEDINA || zone === Z.SOUK || zone === Z.KASBAH || zone === Z.JEMAA ? 10 : zone === Z.PALMERAIE || zone === Z.MENARA || zone === Z.AGDAL ? 7 : 16) * (1 - night * 0.4) * TR.density);
    if (TR.t <= 0) { TR.t = 0.22; if (moving < want) spawnTraffic(); managePark(0.22); }
    // pedestrians
    let civ = 0;
    for (let k = P.list.length - 1; k >= 0; k--) {
      const p = P.list[k]; if (p.kind === 'player' || p.npc || p.keep || p.veh) continue;
      const d = G.dist(p.x, p.z, pl.x, pl.z);
      if (p.state !== 'cop') civ++;
      if (d > (TR.pedDensity > 1.2 ? 92 : 150) || (p.state === 'cop' && POL.heat === 0 && d > 60)) P.remove(p);
    }
    const pw = Math.round(PED_TARGET[zone] * (zone === Z.JEMAA ? 1 + night * 0.15 : 1 - night * 0.45) * TR.density * TR.pedDensity);
    if (TR.tp <= 0) { TR.tp = 0.12; for (let q = 0; q < Math.ceil(TR.pedDensity) && civ + q < pw && P.free.length > 8; q++) spawnPed(); }
    // drive AI
    for (let k = 0; k < V.list.length; k++) {
      const v = V.list[k], a = v.ai; if (!a || v.wreck || v.driver === 'player') continue;
      if (v.disabled) { v.in.thr = v.vf > 0.5 ? -1 : 0; v.in.steer = 0; continue; }
      if (a.mode === 'traffic' || a.mode === 'fleeing') {
        if (a.cop && POL.heat > 0 && G.dist(v.x, v.z, pl.x, pl.z) < 90) { a.mode = 'police'; a.mask = G.MASK.any; v.siren = true; }
        else aiTraffic(v, dt);
      }
      if (a.mode === 'police' || a.mode === 'hunter') {
        if (a.mode === 'police' && POL.heat === 0) { // stand down
          v.siren = false; const c = M.nearestRoad(v.x, v.z, G.MASK.car, 6);
          if (c) { a.mode = 'traffic'; a.mask = G.MASK.car; a.cop = true; a.i = c[0]; a.j = c[1]; a.h = dirOf(v.th); a.h0 = a.h; a.pts.length = 0; a.last = { x: v.x, z: v.z }; a.deployed = false; a.officer = null; } else v.in.thr = 0;
        } else aiChase(v, dt);
      }
    }
  };
  TR.clear = function (keepPlayer) {
    for (let k = V.list.length - 1; k >= 0; k--) { const v = V.list[k]; if (keepPlayer && v === G.player.veh) continue; V.remove(v); }
    for (let k = P.list.length - 1; k >= 0; k--) { const p = P.list[k]; if (p.kind === 'player' || p.npc) continue; P.remove(p); }
    for (const s of G.parkSpots) { s.v = null; s.cool = 0; s.once = false; }
  };

  // ---------------------------------------------------------------- police & heat
  // difficulty: 0 easy, 1 medium, 2 hard
  const DIFF = [
    { need: 4, lvl: 2.0, units: [0, 1, 1, 2, 2, 3], rMin: 150, rMax: 230, every: 6.0, sp: 0.8, foot: 4.7, dmg: 0.5, evade: 0.6 },
    { need: 3, lvl: 1.4, units: [0, 1, 2, 2, 3, 4], rMin: 125, rMax: 195, every: 3.8, sp: 0.9, foot: 5.4, dmg: 0.75, evade: 0.8 },
    { need: 1, lvl: 1.0, units: [0, 1, 2, 3, 5, 6], rMin: 95, rMax: 150, every: 2.2, sp: 1.0, foot: 6.3, dmg: 1.0, evade: 1.0 }
  ];
  POL.level = 1; POL.D = DIFF[1]; POL.count = 0; POL.lastCrime = -9;
  POL.setLevel = function (k) { POL.level = clamp(k | 0, 0, 2); POL.D = DIFF[POL.level]; };
  POL.crime = function (pts, x, z, quiet) {
    if (G.missions && G.missions.noHeat) return;
    if (POL.lock < 0) return;
    const now = G.now || 0; if (now - POL.lastCrime > 1.2) { POL.count++; POL.lastCrime = now; }
    let wit = 0.6;
    for (const v of V.list) if (v.def.cop && !v.wreck && (v.ai || v.driver) && v.driver !== 'player' && G.dist(v.x, v.z, x, z) < 70) wit = 1;
    if (wit < 1) for (const p of P.list) if (p.kind === 'cop' && p.state !== 'dead' && G.dist(p.x, p.z, x, z) < 45) wit = 1;
    if (POL.heat > 0) wit = 1;
    POL.pts += pts * wit;
    let lvl = 0; for (let k = 1; k < LEVELS.length; k++) if (POL.pts >= LEVELS[k] * POL.D.lvl) lvl = k;
    if (POL.heat === 0 && POL.count < POL.D.need) { lvl = 0; if (POL.count === POL.D.need - 1 && G.hud && !POL.warned) { POL.warned = true; G.hud.toast('People are calling the police', 'One more and they come for you'); } }
    if (lvl === 0 && POL.heat === 0 && POL.count >= POL.D.need && POL.pts >= 6) lvl = 1;
    if (lvl > POL.heat) POL.setHeat(lvl);
  };
  POL.setHeat = function (n) {
    n = clamp(n, 0, 5);
    if (n > POL.heat) { POL.unseen = 0; POL.pts = Math.max(POL.pts, LEVELS[n]); if (G.audio) G.audio.sting(1); }
    if (n === 0) { POL.pts = 0; POL.count = 0; POL.warned = false; if (POL.heat > 0 && G.onHeatLost) G.onHeatLost(); }
    POL.heat = n; POL.last.x = G.player.x; POL.last.z = G.player.z;
    if (G.hud) G.hud.heat(n);
  };
  POL.update = function (dt) {
    const pl = G.player;
    if (POL.heat === 0) { POL.pts = Math.max(0, POL.pts - dt * 0.8); if (POL.count && (G.now || 0) - POL.lastCrime > 45) { POL.count = 0; POL.warned = false; } POL.seen = false; return; }
    POL.t -= dt;
    if (POL.t <= 0) {
      POL.t = 0.25; let seen = false, units = 0;
      for (const v of V.list) {
        if (!v.ai || v.ai.mode !== 'police' || v.wreck) continue; units++;
        const d = G.dist(v.x, v.z, pl.x, pl.z); if (d < 20 || (d < 95 && G.col.los(v.x, v.z, pl.x, pl.z))) seen = true;
      }
      for (const p of P.list) { if (p.kind !== 'cop' || p.state === 'dead' || p.state === 'down') continue; const d = G.dist(p.x, p.z, pl.x, pl.z); if (d < 12 || (d < 60 && G.col.los(p.x, p.z, pl.x, pl.z))) { seen = true; if (p.state === 'walk' || p.state === 'idle') { p.state = 'cop'; p.nav = null; } } }
      POL.seen = seen; POL.units = units;
      if (seen) { POL.last.x = pl.x; POL.last.z = pl.z; }
    }
    if (POL.seen) POL.unseen = 0; else POL.unseen += dt;
    if (POL.unseen > EVADE[POL.heat] * POL.D.evade && !POL.lockMin) { POL.setHeat(0); return; }
    // pathfinding field toward the suspect (or the last place they were seen)
    POL.bfsT -= dt;
    if (POL.bfsT <= 0) {
      POL.bfsT = 0.5;
      const tx = POL.unseen > 4 ? POL.last.x : pl.x, tz = POL.unseen > 4 ? POL.last.z : pl.z;
      let c = [G.toCell(tx), G.toCell(tz)];
      if (!M.inb(c[0], c[1]) || !(G.MASK.any & (1 << M.type[M.idx(c[0], c[1])]))) c = M.nearestRoad(tx, tz, G.MASK.any, 8) || c;
      POL.field = M.bfs(c[0], c[1], G.MASK.any, POL.field);
    }
    // reinforcements
    POL.spawnT -= dt;
    const wantU = POL.D.units[POL.heat];
    if (POL.spawnT <= 0 && (POL.units || 0) < wantU) {
      POL.spawnT = POL.D.every;
      const c = candidateCell(G.MASK.car, POL.D.rMin, POL.D.rMax);
      if (c) {
        const h = headingFor(c[0], c[1], G.MASK.car);
        if (h >= 0 && !(G.inView && G.inView(G.cellX(c[0]), G.cellZ(c[1])) && G.dist(G.cellX(c[0]), G.cellZ(c[1]), pl.x, pl.z) < 110)) {
          const v = TR.spawnAt(POL.heat >= 4 && Math.random() < 0.5 ? 'police4' : 'police', c[0], c[1], h, 'police');
          if (v) { v.siren = true; v.ai.mask = G.MASK.any; }
        }
      }
    }
  };
  POL.footCop = function (p, dt, OUT) {
    const pl = G.player;
    if (POL.heat === 0) { p.grab = 0; P.resume(p); return; }
    let tx = pl.x, tz = pl.z;
    if (pl.veh) { const d = V.doorPos(pl.veh, 1); tx = d.x; tz = d.z; }
    const d0 = G.dist(p.x, p.z, tx, tz);
    if (p.stun > 0) { p.speed = 0; return; }
    const d = P.moveToward(p, tx, tz, d0 > 1.3 ? POL.D.foot : 0, dt, 10);
    if (G.col.resolve(p.x, p.z, 0.3, OUT, 0.5)) { p.x = OUT.x; p.z = OUT.z; }
    p.y = G.damp(p.y, M.groundY(p.x, p.z), 12, dt);
    const plSp = Math.hypot(pl.vx, pl.vz);
    if (d < 1.9 && plSp < 4.5 && !pl.down) p.grab += dt; else p.grab = Math.max(0, p.grab - dt * 0.6);
    p.hitT = (p.hitT || 0) - dt;
    if (!pl.veh && POL.heat >= 2 && d < 1.7 && p.hitT <= 0) { p.punchT = 0.3; p.hitT = 1.2; G.game.hurt(8, p); }
    if (p.grab > 1.15 && G.game.arrest) G.game.arrest();
  };
})(window.G);
