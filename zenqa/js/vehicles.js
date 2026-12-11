'use strict';
// ZENQA — vehicles: definitions, low-poly bodies, arcade physics, collisions, damage.
(function (G) {
  const hex = G.hex, mul = G.mul, clamp = G.clamp;
  const V = G.veh = { list: [], MAXW: 360, freeW: [] };
  const GLASS = [0.16, 0.22, 0.27], DARK = [0.11, 0.11, 0.12], CHROME = [0.72, 0.73, 0.75];
  const PAINTS = [0xf2f2ee, 0xc9ccd0, 0x2a2d33, 0x9a1f1f, 0x1f4f8f, 0x6a7f6a, 0xd9c7a0, 0x7a7f86, 0x3a2a22, 0xb8b0a0].map(hex);

  const DEF = V.defs = {
    hatch: { name: 'Sidi Compact', L: 3.8, W: 1.66, H: 1.46, wb: 2.4, wr: 0.3, mass: 950, maxSp: 33, acc: 8.5, grip: 9.5, lat: 15, hp: 100, paints: PAINTS },
    taxi: { name: 'Petit Taxi', L: 3.8, W: 1.66, H: 1.46, wb: 2.4, wr: 0.3, mass: 980, maxSp: 34, acc: 9, grip: 9.5, lat: 15, hp: 110, paints: [hex(0xd8c08a)] },
    grand: { name: 'Grand Taxi', L: 4.8, W: 1.8, H: 1.48, wb: 2.9, wr: 0.33, mass: 1500, maxSp: 34, acc: 7, grip: 8, lat: 13, hp: 130, paints: [hex(0xe9e0c8), hex(0xd9d2bc)] },
    sedan: { name: 'Atlas Berline', L: 4.5, W: 1.78, H: 1.44, wb: 2.7, wr: 0.32, mass: 1250, maxSp: 38, acc: 9, grip: 9, lat: 15, hp: 110, paints: PAINTS },
    suv: { name: 'Toubkal 4×4', L: 4.6, W: 1.92, H: 1.86, wb: 2.75, wr: 0.42, mass: 1900, maxSp: 36, acc: 8.5, grip: 8.5, lat: 13, hp: 150, offroad: true, paints: [0xf2f2ee, 0x2a2d33, 0x6a5a3a, 0x8a1f1f, 0x4a5a4a].map(hex) },
    pickup: { name: 'Souss Pickup', L: 5.0, W: 1.84, H: 1.72, wb: 3.1, wr: 0.38, mass: 1700, maxSp: 33, acc: 7.5, grip: 8, lat: 13, hp: 140, offroad: true, paints: [0xf2f2ee, 0x2f5f9a, 0xb8b0a0, 0x8a1f1f].map(hex) },
    sport: { name: 'Simoun GT', L: 4.3, W: 1.86, H: 1.2, wb: 2.6, wr: 0.33, mass: 1250, maxSp: 54, acc: 15, grip: 11, lat: 19, hp: 90, paints: [0xc1121f, 0xf2c230, 0xf2f2ee, 0x1a1a1e].map(hex) },
    van: { name: 'Fourgon Kasbah', L: 4.9, W: 1.9, H: 2.15, wb: 3.0, wr: 0.36, mass: 2000, maxSp: 31, acc: 6.5, grip: 7.5, lat: 12, hp: 160, paints: [0xf2f2ee, 0xd9d2bc, 0x9aa7ae].map(hex) },
    bus: { name: 'Bus de Ville', L: 10.4, W: 2.5, H: 3.0, wb: 5.6, wr: 0.5, mass: 9000, maxSp: 24, acc: 4, grip: 7, lat: 9, hp: 400, paints: [hex(0xe9e2d0)] },
    m103: { name: '103', L: 1.85, W: 0.62, H: 1.1, wb: 1.18, wr: 0.31, mass: 150, maxSp: 27, acc: 10.5, grip: 12, lat: 17, hp: 75, bike: true, offroad: true, paints: [0x1f3f7a].map(hex) },
    moped: { name: 'Zitouna 49', L: 1.8, W: 0.62, H: 1.1, wb: 1.2, wr: 0.28, mass: 160, maxSp: 25, acc: 9.5, grip: 12, lat: 17, hp: 60, bike: true, offroad: true, paints: [0x1f4f8f, 0x9a1f1f, 0x2a2d33, 0x6a7f6a, 0xe2b93b].map(hex) },
    trike: { name: 'Triporteur', L: 3.0, W: 1.36, H: 1.5, wb: 2.0, wr: 0.28, mass: 420, maxSp: 19, acc: 6, grip: 9, lat: 11, hp: 90, bike: true, paints: [0x2f5f9a, 0xb8322a, 0x2f7f5a].map(hex) },
    police: { name: 'Police Berline', L: 4.5, W: 1.78, H: 1.44, wb: 2.7, wr: 0.32, mass: 1400, maxSp: 44, acc: 12, grip: 10, lat: 17, hp: 170, paints: [hex(0xf2f2ee)], cop: true },
    police4: { name: 'Police 4×4', L: 4.6, W: 1.92, H: 1.86, wb: 2.75, wr: 0.42, mass: 2300, maxSp: 42, acc: 11, grip: 9.5, lat: 15, hp: 240, offroad: true, paints: [hex(0x1f2f4f)], cop: true },
    gang: { name: 'Toubkal 4×4', L: 4.6, W: 1.92, H: 1.86, wb: 2.75, wr: 0.42, mass: 2000, maxSp: 41, acc: 11, grip: 9.5, lat: 15, hp: 200, offroad: true, paints: [hex(0x141416)] }
  };
  for (const k in DEF) {
    const d = DEF[k]; d.key = k; d.brake = 22; d.steer = d.bike ? 0.62 : 0.58;
    d.cr = d.W / 2 + 0.06; const half = d.L / 2 - d.cr, n = d.L > 7 ? 5 : d.L > 3 ? 3 : 2;
    d.circ = []; for (let q = 0; q < n; q++) d.circ.push(n === 1 ? 0 : -half + q * (2 * half) / (n - 1));
    d.rad = d.L / 2 + 0.3;
    d.two = k === 'moped' || k === 'm103';
    d.wheels = d.two ? [[0, d.wb / 2, 1], [0, -d.wb / 2, 0]] : k === 'trike' ? [[0, d.wb / 2, 1], [d.W / 2 - 0.1, -d.wb / 2 + 0.2, 0], [-d.W / 2 + 0.1, -d.wb / 2 + 0.2, 0]]
      : [[d.W / 2 - 0.12, d.wb / 2, 1], [-d.W / 2 + 0.12, d.wb / 2, 1], [d.W / 2 - 0.12, -d.wb / 2, 0], [-d.W / 2 + 0.12, -d.wb / 2, 0]];
    if (k === 'bus') d.wheels[2][1] = d.wheels[3][1] = -d.wb / 2 - 0.4;
    d.ww = k === 'm103' ? 0.065 : d.bike ? 0.1 : k === 'bus' ? 0.3 : d.wr > 0.4 ? 0.27 : 0.22;
    if (!d.bike) for (const w of d.wheels) w[0] = Math.sign(w[0]) * (d.W / 2 - d.ww / 2 - 0.015);
  }

  // ---------------------------------------------------------------- bodies
  function carBody(g, d, paint, o) {
    const L = d.L, W = d.W, H = d.H, hw = W / 2, c = o.clear, belt = o.belt, hood = o.hood, trunk = o.trunk === undefined ? belt - 0.04 : o.trunk;
    const [zrb, zrt, zft, zfb] = o.cab, lo = mul(paint, 0.78);
    g.extrude([[-L / 2 + 0.12, c], [-L / 2, c + 0.22], [-L / 2, trunk], [zrb, belt], [zfb, belt], [L / 2 - 0.28, hood], [L / 2, hood - 0.16], [L / 2, c + 0.22], [L / 2 - 0.12, c]], hw, paint, lo);
    if (!o.noCab) {
      g.extrude([[zrb, belt], [zrt, H], [zft, H], [zfb, belt]], hw - 0.1, GLASS, GLASS);
      g.box(-hw + 0.06, H - 0.03, zrt - 0.06, hw - 0.06, H + 0.05, zft + 0.06, paint, { botShade: 1 });
      const zm = (zrt + zft) / 2 - 0.05;
      for (const s of [-1, 1]) g.box(s * (hw - 0.1) - 0.02, belt, zm - 0.06, s * (hw - 0.1) + 0.02, H, zm + 0.06, paint, { botShade: 1 });
    }
    // bumpers, grille, lamps, plates
    g.box(-hw - 0.02, c, L / 2 - 0.1, hw + 0.02, c + 0.26, L / 2 + 0.07, DARK); g.box(-hw - 0.02, c, -L / 2 - 0.07, hw + 0.02, c + 0.26, -L / 2 + 0.1, DARK);
    const ly = hood - 0.3;
    g.box(-hw * 0.5, ly - 0.08, L / 2 - 0.02, hw * 0.5, ly + 0.1, L / 2 + 0.03, DARK, { botShade: 1 });
    for (const s of [-1, 1]) {
      g.box(s * (hw - 0.38) - 0.17, ly - 0.07, L / 2 - 0.02, s * (hw - 0.38) + 0.17, ly + 0.1, L / 2 + 0.04, [1, 0.96, 0.8], { botShade: 1 });
      g.box(s * (hw - 0.34) - 0.17, trunk - 0.3, -L / 2 - 0.04, s * (hw - 0.34) + 0.17, trunk - 0.14, -L / 2 + 0.02, [0.85, 0.1, 0.08], { botShade: 1 });
    }
    g.box(-0.26, c + 0.3, L / 2 + 0.03, 0.26, c + 0.43, L / 2 + 0.075, [0.95, 0.95, 0.9], { botShade: 1 }); g.box(-0.26, c + 0.3, -L / 2 - 0.075, 0.26, c + 0.43, -L / 2 - 0.03, [0.95, 0.95, 0.9], { botShade: 1 });
    // dark sills / wheel arches
    for (const s of [-1, 1]) for (const wz of [d.wb / 2, -d.wb / 2]) { const xa = s * (hw - 0.02), xb = s * (hw + 0.015); g.box(Math.min(xa, xb), c - 0.02, wz - d.wr - 0.08, Math.max(xa, xb), d.wr * 2 + 0.06, wz + d.wr + 0.08, mul(DARK, 0.8), { botShade: 1 }); }
  }
  function bodyGeo(type, paint) {
    const d = DEF[type], g = new G.GB(false), L = d.L, W = d.W, H = d.H, hw = W / 2;
    switch (type) {
      case 'hatch': case 'taxi':
        carBody(g, d, paint, { clear: 0.24, belt: 0.92, hood: 0.86, cab: [-1.82, -1.45, 0.3, 0.95] });
        if (type === 'taxi') { g.box(-0.3, H + 0.05, -0.45, 0.3, H + 0.26, -0.2, [0.95, 0.85, 0.2], { botShade: 1 }); g.box(-hw - 0.012, 0.5, -0.9, hw + 0.012, 0.62, 0.9, [0.2, 0.2, 0.2], { botShade: 1 }); }
        break;
      case 'grand':
        carBody(g, d, paint, { clear: 0.26, belt: 0.95, hood: 0.92, trunk: 0.93, cab: [-1.45, -1.0, 0.45, 1.05] });
        g.box(-0.6, H + 0.05, -0.9, 0.6, H + 0.1, 0.35, CHROME, { botShade: 1 }); g.box(-0.5, H + 0.1, -0.8, 0.1, H + 0.38, 0.0, hex(0x7a4a2a)); g.box(0.15, H + 0.1, -0.6, 0.55, H + 0.3, 0.2, hex(0x2f5f9a));
        break;
      case 'sedan': carBody(g, d, paint, { clear: 0.24, belt: 0.9, hood: 0.85, trunk: 0.88, cab: [-1.4, -0.9, 0.42, 1.12] }); break;
      case 'police':
        carBody(g, d, paint, { clear: 0.24, belt: 0.9, hood: 0.85, trunk: 0.88, cab: [-1.4, -0.9, 0.42, 1.12] });
        g.box(-hw - 0.014, 0.5, -1.7, hw + 0.014, 0.72, 1.6, hex(0x1f3f8f), { botShade: 1 });
        g.box(-0.55, H + 0.05, -0.35, 0.55, H + 0.1, -0.05, DARK, { botShade: 1 });
        break;
      case 'suv': case 'gang': case 'police4':
        carBody(g, d, paint, { clear: 0.4, belt: 1.12, hood: 1.1, trunk: 1.12, cab: [-2.24, -2.1, 0.3, 0.92] });
        g.cylX(0, 1.05, -L / 2 - 0.12, 0.38, 0.2, 8, DARK, mul(paint, 0.9));
        g.box(-hw + 0.1, H + 0.05, -1.7, hw - 0.1, H + 0.1, 0.0, DARK, { botShade: 1 });
        if (type === 'police4') { g.box(-hw - 0.014, 0.7, -1.9, hw + 0.014, 0.95, 1.7, hex(0xf2f2ee), { botShade: 1 }); g.box(-0.55, H + 0.1, -0.5, 0.55, H + 0.15, -0.2, DARK, { botShade: 1 }); }
        break;
      case 'pickup':
        carBody(g, d, paint, { clear: 0.36, belt: 1.02, hood: 1.0, trunk: 1.02, cab: [-0.25, -0.15, 0.95, 1.5] });
        g.box(-hw + 0.06, 1.02, -L / 2 + 0.04, hw - 0.06, 1.06, -0.3, mul(DARK, 1.6), { botShade: 1 });
        g.box(-hw, 1.02, -L / 2, -hw + 0.07, 1.36, -0.3, paint, { botShade: 1 }); g.box(hw - 0.07, 1.02, -L / 2, hw, 1.36, -0.3, paint, { botShade: 1 }); g.box(-hw, 1.02, -L / 2, hw, 1.36, -L / 2 + 0.07, paint, { botShade: 1 });
        g.box(-0.6, 1.06, -2.0, 0.1, 1.55, -1.2, hex(0x9a7a4a)); g.box(0.15, 1.06, -1.7, 0.7, 1.4, -0.6, hex(0x8a6a3e));
        break;
      case 'sport':
        carBody(g, d, paint, { clear: 0.18, belt: 0.76, hood: 0.68, trunk: 0.8, cab: [-1.35, -0.55, 0.15, 0.95] });
        g.box(-hw + 0.05, 0.98, -L / 2 + 0.02, hw - 0.05, 1.03, -L / 2 + 0.32, paint, { bottom: true, botShade: 1 }); for (const s of [-1, 1]) g.box(s * (hw - 0.25) - 0.03, 0.8, -L / 2 + 0.1, s * (hw - 0.25) + 0.03, 0.98, -L / 2 + 0.22, DARK);
        g.box(-0.12, 0.2, -L / 2 + 0.2, 0.12, 0.72, L / 2 - 0.5, mul(paint, 0.0), { top: true, sides: '', botShade: 1 });
        break;
      case 'van':
        carBody(g, d, paint, { clear: 0.3, belt: 1.05, hood: 1.0, trunk: 1.05, cab: [0.5, 0.62, 1.25, 2.0] });
        g.box(-hw, 1.05, -L / 2, hw, H, 0.62, paint, { botShade: 1 });
        g.box(-hw - 0.01, 1.2, -L / 2 + 0.3, hw + 0.01, 1.3, 0.3, mul(paint, 0.8), { botShade: 1 });
        break;
      case 'bus': {
        const p2 = hex(0x2f8f6a);
        g.box(-hw, 0.4, -L / 2, hw, 1.25, L / 2, paint); g.box(-hw + 0.06, 1.25, -L / 2 + 0.06, hw - 0.06, 2.4, L / 2 - 0.06, GLASS, { botShade: 1 });
        g.box(-hw, 2.4, -L / 2, hw, H, L / 2, paint, { botShade: 1 }); g.box(-hw - 0.012, 0.7, -L / 2, hw + 0.012, 1.0, L / 2, p2, { botShade: 1 });
        for (let q = -4; q <= 4; q++) for (const s of [-1, 1]) g.box(s * (hw - 0.05) - 0.03, 1.25, q * 1.15 - 0.06, s * (hw - 0.05) + 0.03, 2.4, q * 1.15 + 0.06, paint, { botShade: 1 });
        g.box(-hw + 0.2, 2.5, L / 2, hw - 0.2, 2.85, L / 2 + 0.03, DARK, { botShade: 1 });
        for (const s of [-1, 1]) { g.box(s * (hw - 0.45) - 0.2, 0.6, L / 2, s * (hw - 0.45) + 0.2, 0.8, L / 2 + 0.04, [1, 0.96, 0.8], { botShade: 1 }); g.box(s * (hw - 0.4) - 0.18, 0.7, -L / 2 - 0.04, s * (hw - 0.4) + 0.18, 0.9, -L / 2, [0.85, 0.1, 0.08], { botShade: 1 }); }
        g.box(-hw - 0.02, 0.3, L / 2 - 0.1, hw + 0.02, 0.55, L / 2 + 0.08, DARK); g.box(-hw - 0.02, 0.3, -L / 2 - 0.08, hw + 0.02, 0.55, -L / 2 + 0.1, DARK);
        break;
      }
      case 'm103': case 'moped': {
        const fr = mul(paint, 0.9);
        g.box(-0.04, 0.3, -0.5, 0.04, 0.42, 0.45, DARK, { bottom: true });                       // frame
        g.extrude([[0.4, 0.3], [0.62, 1.0], [0.52, 1.02], [0.3, 0.42]], 0.035, fr, fr);              // fork
        g.box(-0.26, 0.98, 0.5, 0.26, 1.03, 0.56, DARK, { bottom: true });                         // bars
        g.box(-0.07, 0.86, 0.6, 0.07, 1.0, 0.7, [1, 0.96, 0.8], { bottom: true });                  // lamp
        g.box(-0.11, 0.42, -0.2, 0.11, 0.62, 0.3, paint, { bottom: true });                        // tank
        g.box(-0.13, 0.62, -0.62, 0.13, 0.74, 0.02, mul(DARK, 1.4), { bottom: true });             // seat
        g.box(-0.09, 0.3, -0.45, 0.09, 0.5, -0.1, CHROME, { bottom: true });                       // engine
        g.box(-0.16, 0.74, -0.86, 0.16, 0.78, -0.56, CHROME, { bottom: true });                    // rack
        g.box(-0.05, 0.56, -0.9, 0.05, 0.64, -0.82, [0.85, 0.1, 0.08], { bottom: true });
        break;
      }
      case 'trike': {
        g.box(-0.04, 0.3, 0.0, 0.04, 0.42, 1.0, DARK, { bottom: true });
        g.extrude([[1.0, 0.3], [1.22, 1.05], [1.12, 1.07], [0.9, 0.42]], 0.035, paint, paint);
        g.box(-0.3, 1.02, 1.08, 0.3, 1.07, 1.14, DARK, { bottom: true }); g.box(-0.07, 0.9, 1.2, 0.07, 1.04, 1.3, [1, 0.96, 0.8], { bottom: true });
        g.box(-0.12, 0.42, 0.35, 0.12, 0.62, 0.85, paint, { bottom: true }); g.box(-0.16, 0.62, 0.05, 0.16, 0.76, 0.6, mul(DARK, 1.4), { bottom: true });
        g.box(-hw, 0.42, -1.5, hw, 0.5, 0.0, mul(DARK, 1.6), { bottom: true });
        g.box(-hw, 0.5, -1.5, -hw + 0.05, 0.95, 0.0, paint); g.box(hw - 0.05, 0.5, -1.5, hw, 0.95, 0.0, paint); g.box(-hw, 0.5, -1.5, hw, 0.95, -1.45, paint); g.box(-hw, 0.5, -0.05, hw, 0.95, 0.0, paint);
        g.box(-0.5, 0.5, -1.3, 0.0, 0.95, -0.8, hex(0x9a7a4a)); g.box(0.05, 0.5, -1.1, 0.55, 1.05, -0.5, hex(0x8a6a3e));
        for (let q = 0; q < 4; q++) g.cyl(-0.3 + (q % 2) * 0.35, 0.95, -0.35 - (q >> 1) * 0.3, 0.16, 0.0, 0.26, 4, hex(0xf08a1c));
        for (const s of [-1, 1]) g.box(s * 0.4 - 0.05, 0.6, -1.53, s * 0.4 + 0.05, 0.7, -1.5, [0.85, 0.1, 0.08]);
        break;
      }
    }
    return g.build();
  }

  // ---------------------------------------------------------------- setup
  V.init = function (scene) {
    const CM = G.carModels; CM.initMaterials(G.renderer);
    V.mat = CM.detail;
    V.wheelMesh = new THREE.InstancedMesh(CM.wheel(), CM.detail, V.MAXW);
    V.wheelMesh.frustumCulled = false; V.wheelMesh.castShadow = true;
    const z = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let k = 0; k < V.MAXW; k++) { V.wheelMesh.setMatrixAt(k, z); V.freeW.push(V.MAXW - 1 - k); }
    scene.add(V.wheelMesh);
    V.geoCache = {};
  };
  V.spawn = function (type, x, z, th, o) {
    o = o || {};
    const d = DEF[type]; if (!d) throw new Error('vehicle type ' + type);
    if (V.freeW.length < d.wheels.length) return null;
    const paint = o.paint || d.paints[Math.floor(Math.random() * d.paints.length)];
    const v = {
      type, def: d, x, z, y: G.map.groundY(x, z), th: th || 0, vx: 0, vz: 0, spin: 0, steer: 0, gripNow: d.grip, hp: d.hp, paint,
      in: { thr: 0, steer: 0, hb: false, horn: false }, driver: null, ai: null, wheels: [], wrot: 0, roll: 0, pitch: 0, lastVf: 0, slip: 0,
      burn: 0, wreck: false, siren: false, age: 0, stuck: 0, lastHit: 0, rider: null, locked: false, keep: !!o.keep, mission: !!o.mission, vf: 0
    };
    v.group = new THREE.Group(); v.body = new THREE.Mesh(G.carModels.geometry(type), G.carModels.materials(paint)); v.body.castShadow = true; v.body.receiveShadow = true;
    v.group.add(v.body); G.scene.add(v.group);
    for (let k = 0; k < d.wheels.length; k++) v.wheels.push(V.freeW.pop());
    V.list.push(v); V.sync(v, 0);
    return v;
  };
  V.remove = function (v) {
    const k = V.list.indexOf(v); if (k < 0) return;
    V.list.splice(k, 1);
    const z = new THREE.Matrix4().makeScale(0, 0, 0);
    for (const w of v.wheels) { V.wheelMesh.setMatrixAt(w, z); V.freeW.push(w); }
    V.wheelMesh.instanceMatrix.needsUpdate = true;
    G.scene.remove(v.group); v.gone = true;
    if (v.rider && G.peds) G.peds.remove(v.rider);
  };
  V.repaint = function (v, paint) { v.paint = paint; if (!v.wreck) v.body.material = G.carModels.materials(paint); };
  V.speed = v => Math.hypot(v.vx, v.vz);
  V.doorPos = function (v, side) {    // side +1 = left (driver), -1 = right
    const sn = Math.sin(v.th), cs = Math.cos(v.th), o = (v.def.W / 2 + 0.75) * side;
    return { x: v.x + cs * o + sn * 0.1, z: v.z - sn * o + cs * 0.1 };
  };

  // ---------------------------------------------------------------- physics
  const OUT = { hit: false, x: 0, z: 0, nx: 0, nz: 0, pen: 0 };
  V.step = function (v, dt) {
    const d = v.def, inp = v.in; v.age += dt;
    if (v.wreck) { inp.thr = 0; inp.steer = 0; inp.hb = true; }
    const sp0 = Math.abs(v.vf);
    const maxSteer = Math.min(d.steer, Math.atan(d.wb * d.lat / Math.max(sp0 * sp0, 1))) * (inp.hb ? 1.5 : 1);
    v.steer = G.damp(v.steer, clamp(inp.steer, -1, 1) * maxSteer, 9, dt);
    const yaw = v.vf / d.wb * Math.tan(v.steer);
    v.th += (yaw + v.spin) * dt; v.spin *= Math.exp(-3.5 * dt);
    const sn = Math.sin(v.th), cs = Math.cos(v.th);
    let vf = v.vx * sn + v.vz * cs, vl = -v.vx * cs + v.vz * sn;
    const surf = G.map.surfaceAt(v.x, v.z), soft = surf === 4 && !d.offroad;
    let maxSp = d.maxSp, grip = d.grip, acc = d.acc;
    if (soft) { maxSp *= 0.6; grip *= 0.55; acc *= 0.8; }
    if (v.hp < d.hp * 0.3) { maxSp *= 0.75; acc *= 0.7; }
    const thr = v.driver || v.ai ? clamp(inp.thr, -1, 1) : 0;
    if (thr > 0) {
      if (vf < -0.5) vf += d.brake * thr * dt;
      else vf += acc * thr * (1 - Math.pow(clamp(vf / maxSp, 0, 1), 2.2)) * dt;
    } else if (thr < 0) {
      if (vf > 0.5) vf += d.brake * thr * dt;
      else vf += acc * 0.7 * thr * (1 - clamp(-vf / (maxSp * 0.32), 0, 1)) * dt;
    }
    vf -= vf * 0.04 * dt;
    const eb = (thr === 0 ? 1.8 : 0.3) + (!v.driver && !v.ai ? 6 : 0) + (soft ? 1.5 : 0) + (vf > maxSp ? 6 : 0);
    vf -= Math.sign(vf) * Math.min(Math.abs(vf), eb * dt);
    if (inp.hb) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 8 * dt);
    const gT = inp.hb ? grip * 0.16 : (Math.abs(vl) > 7 ? grip * 0.55 : grip);
    v.gripNow = G.damp(v.gripNow, gT, inp.hb ? 25 : 2.6, dt);
    vl *= Math.exp(-v.gripNow * dt);
    v.slip = Math.abs(vl);
    v.vx = sn * vf - cs * vl; v.vz = cs * vf + sn * vl;
    v.x += v.vx * dt; v.z += v.vz * dt;
    // static world
    let imp = 0;
    for (let k = 0; k < d.circ.length; k++) {
      const o = d.circ[k], px = v.x + sn * o, pz = v.z + cs * o;
      if (G.col.resolve(px, pz, d.cr, OUT)) {
        v.x += OUT.x - px; v.z += OUT.z - pz;
        const vn = v.vx * OUT.nx + v.vz * OUT.nz;
        if (vn < 0) {
          v.vx -= 1.22 * vn * OUT.nx; v.vz -= 1.22 * vn * OUT.nz; v.vx *= 0.99; v.vz *= 0.99;
          v.spin += clamp(o * (cs * OUT.nx - sn * OUT.nz) * -vn * 0.05, -2.2, 2.2);
          if (-vn > imp) imp = -vn;
        }
      }
    }
    // props
    G.props.near(v.x, v.z, d.rad, p => {
      for (let pass = 0; pass < (p.x2 !== undefined ? 2 : 1); pass++) {
        const qx = pass ? p.x2 : p.x, qz = pass ? p.z2 : p.z, qr = pass ? p.rr2 : p.r;
        for (let k = 0; k < d.circ.length; k++) {
          const o = d.circ[k], px = v.x + sn * o, pz = v.z + cs * o, dx = px - qx, dz = pz - qz, rr = d.cr + qr, d2 = dx * dx + dz * dz;
          if (d2 >= rr * rr) continue;
          const spd = Math.hypot(v.vx, v.vz);
          if (spd >= p.def.brk && d.mass > 300 || (d.bike && spd >= p.def.brk * 1.6 && p.def.brk < 3)) { G.props.smash(p, v.vx, v.vz); v.vx *= p.def.slow; v.vz *= p.def.slow; V.damage(v, (1 - p.def.slow) * 30, null); if (v.driver === 'player' && G.onPropSmash) G.onPropSmash(p); return; }
          const dd = Math.sqrt(d2) || 0.001, nx = dx / dd, nz = dz / dd, pen = rr - dd;
          v.x += nx * pen; v.z += nz * pen;
          const vn = v.vx * nx + v.vz * nz; if (vn < 0) { v.vx -= 1.1 * vn * nx; v.vz -= 1.1 * vn * nz; if (-vn > imp) imp = -vn; }
        }
      }
    });
    if (imp > 0) V.impact(v, imp, null);
    v.vf = v.vx * Math.sin(v.th) + v.vz * Math.cos(v.th);
    v.y = G.damp(v.y, G.map.groundY(v.x, v.z), 14, dt);
    // fire
    if (v.burn > 0 && !v.wreck) { v.burn -= dt; if (v.burn <= 0) V.explode(v); }
  };

  V.impact = function (v, imp, other) {
    if (imp < 2.5) return;
    const now = G.now || 0;
    if (imp > 4) {
      V.damage(v, (imp - 4) * (v.def.cop ? 1.1 : 1.6) * (v.def.bike ? 1.4 : 1), other);
      if (now - v.lastHit > 0.12) {
        if (G.audio) G.audio.crash(clamp(imp / 26, 0.15, 1), v.x, v.z, 0);
        if (G.fx) G.fx.burst(v.x + Math.sin(v.th) * v.def.L * 0.4, v.y + 0.6, v.z + Math.cos(v.th) * v.def.L * 0.4, [0.9, 0.8, 0.6], Math.min(10, 2 + imp * 0.4 | 0), 2 + imp * 0.15);
      }
    }
    v.lastHit = now;
    if (G.onVehicleImpact) G.onVehicleImpact(v, imp, other);
  };
  V.damage = function (v, amt, by) {
    if (v.wreck || v.invuln) return;
    v.hp -= amt;
    if (v.hp <= 0 && v.burn <= 0) { v.hp = 0; v.burn = v.noExplode ? 0 : 4.5; if (v.noExplode) { v.disabled = true; } }
  };
  V.explode = function (v) {
    if (v.wreck) return;
    v.wreck = true; v.burn = 0; v.siren = false;
    v.body.material = G.carModels.wreckMats();
    v.vx += (Math.random() - 0.5) * 3; v.vz += (Math.random() - 0.5) * 3; v.spin += (Math.random() - 0.5) * 4;
    if (G.fx) { for (let k = 0; k < 26; k++) G.fx.spawn(v.x + (Math.random() - 0.5) * 2, v.y + 0.5 + Math.random(), v.z + (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 9, 2 + Math.random() * 7, (Math.random() - 0.5) * 9, k % 3 ? [0.1, 0.1, 0.1] : [1, 0.55, 0.1], 0.85, 1.2 + Math.random(), 3.5, 1.6 + Math.random(), 1.2, k % 3 ? -0.5 : 2); }
    V.boom = { x: v.x, z: v.z, y: v.y + 1, t: 0.5 };
    if (G.audio) G.audio.boom(v.x, v.z);
    if (G.onExplosion) G.onExplosion(v);
    // blast
    for (const o of V.list) { if (o === v) continue; const dx = o.x - v.x, dz = o.z - v.z, dd = Math.hypot(dx, dz); if (dd < 9) { const f = (9 - dd) / 9; o.vx += dx / (dd || 1) * f * 9; o.vz += dz / (dd || 1) * f * 9; V.damage(o, f * 70, null); } }
  };

  // vehicle ↔ vehicle
  V.collide = function () {
    const L = V.list;
    for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) {
      const A = L[a], B = L[b], dx = B.x - A.x, dz = B.z - A.z, R = A.def.rad + B.def.rad;
      if (dx * dx + dz * dz > R * R) continue;
      const sa = Math.sin(A.th), ca = Math.cos(A.th), sb = Math.sin(B.th), cb = Math.cos(B.th);
      let maxImp = 0;
      for (let i = 0; i < A.def.circ.length; i++) for (let j = 0; j < B.def.circ.length; j++) {
        const oa = A.def.circ[i], ob = B.def.circ[j];
        const ax = A.x + sa * oa, az = A.z + ca * oa, bx = B.x + sb * ob, bz = B.z + cb * ob;
        const ex = bx - ax, ez = bz - az, rr = A.def.cr + B.def.cr, d2 = ex * ex + ez * ez;
        if (d2 >= rr * rr || d2 < 1e-8) continue;
        const dd = Math.sqrt(d2), nx = ex / dd, nz = ez / dd, pen = rr - dd;
        const ma = A.def.mass * (A.wreck ? 1.5 : 1), mb = B.def.mass * (B.wreck ? 1.5 : 1), ia = 1 / ma, ib = 1 / mb, it = ia + ib;
        A.x -= nx * pen * ia / it; A.z -= nz * pen * ia / it; B.x += nx * pen * ib / it; B.z += nz * pen * ib / it;
        const rv = (B.vx - A.vx) * nx + (B.vz - A.vz) * nz;
        if (rv < 0) {
          const jn = -1.25 * rv / it;
          A.vx -= jn * ia * nx; A.vz -= jn * ia * nz; B.vx += jn * ib * nx; B.vz += jn * ib * nz;
          const k = 900;
          A.spin += clamp(oa * (ca * -nx - sa * -nz) * jn * ia * 0.06 * k / 900, -2, 2); B.spin += clamp(ob * (cb * nx - sb * nz) * jn * ib * 0.06, -2, 2);
          if (-rv > maxImp) maxImp = -rv;
        }
      }
      if (maxImp > 0) {
        const ra = B.def.mass / (A.def.mass + B.def.mass), rb = 1 - ra;
        V.impact(A, maxImp * (0.5 + ra * 0.8), B); V.impact(B, maxImp * (0.5 + rb * 0.8), A);
      }
    }
  };

  // ---------------------------------------------------------------- visuals
  const m4 = new THREE.Matrix4(), m5 = new THREE.Matrix4(), q1 = new THREE.Quaternion(), e1 = new THREE.Euler(), v1 = new THREE.Vector3(), s1 = new THREE.Vector3();
  V.sync = function (v, dt) {
    const d = v.def;
    v.group.position.set(v.x, v.y, v.z); v.group.rotation.y = v.th;
    const acc = dt > 0 ? (v.vf - v.lastVf) / dt : 0; v.lastVf = v.vf;
    // lateral acceleration from the yaw rate actually achieved (not from the steering angle)
    let yr = 0; if (dt > 0 && v.lastTh !== undefined) yr = G.angDiff(v.lastTh, v.th) / dt; v.lastTh = v.th;
    v.yawRate = G.damp(v.yawRate || 0, clamp(yr, -3, 3), 10, dt);
    const latA = v.vf * v.yawRate, two = d.two;
    if (two) { v.roll = G.damp(v.roll, v.wreck ? 1.2 : clamp(-Math.atan(latA / 9.8) * 0.9, -0.5, 0.5) + (!v.driver && !v.ai && !v.rider ? 0.2 : 0), 7, dt); v.pitch = 0; }
    else { v.roll = G.damp(v.roll, clamp(latA * 0.006, -0.07, 0.07), 6, dt); v.pitch = G.damp(v.pitch, clamp(-acc * 0.0035, -0.05, 0.05), 5, dt); }
    if (v.rider) v.rider.lean = two ? v.roll : 0;
    v.body.rotation.set(v.pitch, 0, v.roll);
    v.group.updateMatrix(); v.group.matrixWorld.copy(v.group.matrix);
    v.wrot += v.vf / d.wr * dt;
    for (let k = 0; k < d.wheels.length; k++) {
      const w = d.wheels[k];
      e1.set(v.wrot, w[2] ? v.steer * (d.two ? 0.6 : 1) : 0, d.two ? v.roll : 0, 'ZYX'); q1.setFromEuler(e1);
      if (d.two) v1.set(w[0] - Math.sin(v.roll) * d.wr, Math.cos(v.roll) * d.wr, w[1]); else v1.set(w[0], d.wr, w[1]); s1.set(d.ww, d.wr, d.wr);
      m4.compose(v1, q1, s1); m5.multiplyMatrices(v.group.matrix, m4);
      V.wheelMesh.setMatrixAt(v.wheels[k], m5);
    }
  };
  // smoke, fire, lights (called once per frame for vehicles near the camera)
  V.effects = function (v, dt, night) {
    const d = v.def, sn = Math.sin(v.th), cs = Math.cos(v.th), fx = G.fx;
    const hx = v.x + sn * (d.L * 0.36), hz = v.z + cs * (d.L * 0.36), hy = v.y + d.H * 0.62;
    if (!v.wreck) {
      if (v.burn > 0) {
        if (Math.random() < 0.9) fx.spawn(hx, hy, hz, (Math.random() - 0.5), 2 + Math.random() * 2, (Math.random() - 0.5), [0.07, 0.07, 0.07], 0.7, 0.9, 2.6, 1.6, 0.4, 0);
        fx.light(hx, hy + 0.2, hz, 1, 0.55, 0.12, 0.9, 2.2 + Math.random() * 0.8);
        fx.light(hx + (Math.random() - 0.5) * 0.6, hy + 0.7, hz + (Math.random() - 0.5) * 0.6, 1, 0.75, 0.2, 0.8, 1.2);
      } else if (v.hp < d.hp * 0.45 && Math.random() < 0.5) fx.smoke(hx, hy, hz, v.hp < d.hp * 0.22, 0.9);
    } else if (v.age % 1 < 0.2 && Math.random() < 0.3) fx.smoke(hx, hy, hz, true, 0.6);
    const sp = Math.abs(v.vf);
    if (v.slip > 3.2 && sp + v.slip > 6) { const rx = v.x - sn * d.wb * 0.5, rz = v.z - cs * d.wb * 0.5; if (Math.random() < 0.7) fx.dust(rx, v.y + 0.2, rz, G.map.surfaceAt(v.x, v.z) === 4 ? [0.8, 0.68, 0.5] : [0.85, 0.85, 0.85], -v.vx * 0.1, -v.vz * 0.1); }
    else if (sp > 8 && G.map.surfaceAt(v.x, v.z) === 4 && Math.random() < 0.5) fx.dust(v.x - sn * d.L * 0.4, v.y + 0.2, v.z - cs * d.L * 0.4, [0.82, 0.7, 0.52], 0, 0);
    if (v.wreck) return;
    const on = (v.driver || v.ai) && night > 0.2;
    const hw = d.bike ? 0 : d.W / 2 - 0.38, fy = v.y + (d.bike ? 0.93 : d.key === 'suv' || d.key === 'gang' || d.key === 'police4' ? 0.82 : 0.58);
    if (on) {
      for (const s of d.bike ? [0] : [-1, 1]) {
        fx.light(v.x + sn * (d.L / 2 + 0.1) + cs * hw * s, fy, v.z + cs * (d.L / 2 + 0.1) - sn * hw * s, 1, 0.95, 0.75, 0.9 * night, 1.5);
        fx.light(v.x - sn * (d.L / 2 + 0.05) + cs * hw * s, fy + 0.12, v.z - cs * (d.L / 2 + 0.05) - sn * hw * s, 1, 0.08, 0.05, 0.9 * night, v.in.thr < 0 && v.vf > 1 ? 1.5 : 0.8);
      }
    } else if (v.in.thr < 0 && v.vf > 1 && !d.bike) for (const s of [-1, 1]) fx.light(v.x - sn * (d.L / 2 + 0.05) + cs * hw * s, fy + 0.12, v.z - cs * (d.L / 2 + 0.05) - sn * hw * s, 1, 0.08, 0.05, 0.7, 0.9);
    if (v.siren) {
      const ph = (G.now * 3.2) % 1, ry = v.y + d.H + 0.14, rz2 = d.key === 'police4' ? -0.35 : -0.2;
      fx.light(v.x + sn * rz2 + cs * 0.4, ry, v.z + cs * rz2 - sn * 0.4, 1, 0.1, 0.1, ph < 0.5 ? 1 : 0.15, ph < 0.5 ? 3.4 : 1.2);
      fx.light(v.x + sn * rz2 - cs * 0.4, ry, v.z + cs * rz2 + sn * 0.4, 0.15, 0.3, 1, ph >= 0.5 ? 1 : 0.15, ph >= 0.5 ? 3.4 : 1.2);
    }
  };
})(window.G);
