'use strict';
// ZENQA — people: one instanced box-figure renderer for everyone (player included) and pedestrian behaviour.
(function (G) {
  const hex = G.hex, clamp = G.clamp, M = G.map, T = G.T, Z = G.Z;
  const P = G.peds = { list: [], MAX: 230, free: [] };
  const PARTS = ['torso', 'head', 'armL', 'armR', 'foreL', 'foreR', 'handL', 'handR', 'legL', 'legR', 'shinL', 'shinR', 'robe', 'hat1', 'hat2', 'hat3', 'hat5', 'hair', 'hairL', 'beard'];
  const HAIRS = [[0.07, 0.06, 0.06], [0.07, 0.06, 0.06], [0.13, 0.09, 0.07], [0.22, 0.14, 0.09], [0.45, 0.44, 0.43], [0.8, 0.8, 0.78]];
  const SKIN = [0xe0b08a, 0xc98f62, 0xa8754f, 0x8a5a3a, 0xf0c8a8].map(hex);
  const ROBES = [0xe9e2d0, 0x8a6a4a, 0x4a5a6a, 0x9a3a3a, 0x3a6a5a, 0xd9c7a0, 0x2a2a35, 0xb8b0a0].map(hex);
  const KAFTAN = [0xd9487a, 0x2f9a94, 0x7a3a9a, 0xe2b93b, 0x2f5fb3, 0xe9e2d0, 0xc9482a].map(hex);
  const TOPS = [0xf2ede4, 0x2f5fb3, 0xb8322a, 0x3a3a3a, 0x6a8f5a, 0xe2b93b, 0x8a8f94, 0x5a3a7a, 0xd9662a, 0x1f7a6a].map(hex);
  const BOTS = [0x2a3a5a, 0x3a3a3a, 0x7a6a4a, 0x1f2f4f, 0x5a5a5a].map(hex);

  // part meshes are modelled in a unit box (±0.5) and stretched per instance; vertex colours shade hair, shoes, faces
  function partGeos() {
    const MB = G.carModels.MB, W = [1, 1, 1], g = {}, D = 2;
    const ell = (y, rx, rz, n, zo) => { const o = []; for (let k = 0; k < n; k++) { const a = k / n * 6.2832; o.push([Math.sin(a) * rx, y, Math.cos(a) * rz + (zo || 0)]); } return o; };
    const SHOE = [0.17, 0.15, 0.14], SOLE = [0.08, 0.08, 0.08];
    const limb = (r0, r1, n, shoe, top) => {
      const mb = new MB(), ys = [0.5, 0.47, 0.4, 0.1, -0.3, -0.44, -0.5], rs = [r0 * 0.5, r0 * 0.86, r0 * (top || 1.0), (r0 + r1) / 2 * 1.04, r1 * 1.02, r1, r1 * 0.6];
      mb.rings(ys.map((y, k) => ell(y, rs[k], rs[k], n)), W, D, { cap0: true, cap1: true, colAt: shoe ? (ri) => ri >= 5 ? SHOE : W : (ri) => ri === 0 ? [0.86, 0.86, 0.86] : W });
      if (shoe) {
        // shoe: upper, toe cap and a flat sole
        mb.ball(0, -0.44, 0.34, 0.43, 0.085, 0.86, SHOE, D, 10);
        mb.ball(0, -0.425, 0.02, 0.4, 0.1, 0.5, SHOE, D, 8);
        mb.rings([ell(-0.475, 0.44, 0.9, 12, 0.34), ell(-0.5, 0.44, 0.9, 12, 0.34)], SOLE, D, { cap0: true, cap1: true });
      }
      return mb.build();
    };
    g.armL = g.armR = limb(0.5, 0.4, 10, false, 1.0); g.foreL = g.foreR = limb(0.44, 0.33, 10); g.legL = g.legR = limb(0.5, 0.42, 12); g.shinL = g.shinR = limb(0.46, 0.31, 12, true);
    // torso: neck opening, sloped shoulders, chest, waist, hips; a little shading under the arms and at the collar
    let mb = new MB();
    {
      const T = [[0.5, 0.17, 0.22, 0, 0.8], [0.475, 0.36, 0.34, 0, 0.9], [0.435, 0.48, 0.43, 0, 1], [0.36, 0.5, 0.48, 0, 1], [0.24, 0.5, 0.5, 0.03, 1], [0.1, 0.47, 0.5, 0.04, 0.97], [-0.06, 0.43, 0.47, 0.03, 0.94], [-0.2, 0.42, 0.46, 0.01, 0.94], [-0.34, 0.44, 0.48, 0, 0.97], [-0.45, 0.46, 0.5, 0, 1], [-0.5, 0.4, 0.44, 0, 0.9]];
      mb.rings(T.map(q => ell(q[0], q[1], q[2], 16, q[3])), W, D, { cap0: true, cap1: true, colAt: (ri, qi) => { const sh = T[ri][4], side = Math.abs(Math.sin(qi / 16 * 6.2832)); const k = sh * (ri >= 3 && ri <= 6 ? 1 - side * 0.1 : 1); return [k, k, k]; } });
    }
    g.torso = mb.build();

    // ---- head. One surface function gives the skull + face; hair, beard and scarf are shells around it.
    const gauss = (a, y, a0, y0, sa, sy) => { const da = Math.atan2(Math.sin(a - a0), Math.cos(a - a0)); return Math.exp(-(da * da) / (2 * sa * sa) - ((y - y0) * (y - y0)) / (2 * sy * sy)); };
    const surf = (a, y, off, plain) => {
      const pw = y > 0 ? 2.2 : 2.5, s = 0.5 * Math.pow(Math.max(0, 1 - Math.pow(2 * Math.abs(y), pw)), 1 / pw);
      const front = Math.cos(a), side = Math.sin(a), low = y < -0.05 ? -0.05 - y : 0;
      let rx = s * (1 - low * 0.66) * 0.97, rz = s * (front > 0 ? (1 - low * 0.2) * 0.95 : 1.04 - low * 0.5);
      let b = off || 0;
      if (!plain) {
        b += 0.05 * gauss(a, y, 0, 0.0, 0.13, 0.1) + 0.15 * gauss(a, y, 0, -0.125, 0.16, 0.055);        // nose bridge + tip
        b += 0.028 * gauss(a, y, 0, 0.115, 0.6, 0.035);                                                   // brow
        b -= 0.045 * (gauss(a, y, 0.43, 0.025, 0.19, 0.05) + gauss(a, y, -0.43, 0.025, 0.19, 0.05));      // eye sockets
        b += 0.022 * (gauss(a, y, 0.8, -0.09, 0.25, 0.08) + gauss(a, y, -0.8, -0.09, 0.25, 0.08));        // cheekbones
        b += 0.04 * gauss(a, y, 0, -0.275, 0.3, 0.04) + 0.035 * gauss(a, y, 0, -0.41, 0.35, 0.06);        // lips, chin
      }
      return [side * (rx + b), y, front * (rz + b)];
    };
    // grid of quads over (angle, height) where keep() is true
    const shell = (mb, AS, YS, pos, colAt, keep) => {
      const id = YS.map(y => AS.map(a => mb.v(...pos(a, y), colAt(a, y))));
      for (let j = 0; j < YS.length - 1; j++) for (let k = 0; k < AS.length - 1; k++) {
        if (keep && !keep((AS[k] + AS[k + 1]) / 2, (YS[j] + YS[j + 1]) / 2)) continue;
        const cy = (YS[j] + YS[j + 1]) / 2;
        mb.tri(id[j][k], id[j][k + 1], id[j + 1][k + 1], D, 0, cy, 0); mb.tri(id[j][k], id[j + 1][k + 1], id[j + 1][k], D, 0, cy, 0);
      }
    };
    const NS = 36, ANG = []; for (let k = 0; k <= NS; k++) ANG.push(-Math.PI + k / NS * 6.28319);
    const YH = [0.497, 0.47, 0.42, 0.35, 0.27, 0.2, 0.15, 0.125, 0.1, 0.07, 0.045, 0.02, -0.005, -0.04, -0.08, -0.12, -0.155, -0.19, -0.225, -0.255, -0.275, -0.295, -0.33, -0.37, -0.41, -0.45, -0.485, -0.499];
    const BROW = [0.2, 0.15, 0.13], LIP = [0.84, 0.6, 0.6], MOUTH = [0.42, 0.24, 0.24];
    mb = new MB();
    shell(mb, ANG, YH, (a, y) => surf(a, y, 0), (a, y) => {
      const aa = Math.abs(a);
      if (y > 0.085 && y < 0.14 && aa > 0.2 && aa < 0.66) return BROW;
      if (Math.abs(y + 0.275) < 0.008 && aa < 0.27) return MOUTH;
      if (y < -0.24 && y > -0.31 && aa < 0.3 - Math.abs(y + 0.275) * 1.5) return LIP;
      let k = 1 - 0.14 * gauss(aa, y, 0.43, 0.03, 0.2, 0.05) - 0.07 * gauss(a, y, 0, -0.19, 0.2, 0.03);   // socket and under-nose shade
      if (y > 0.3) k *= 0.93;
      const warm = 0.05 * gauss(aa, y, 0.75, -0.12, 0.3, 0.08);
      return [k + warm, k - warm * 0.4, k - warm * 0.5];
    });
    // neck
    mb.rings([ell(-0.36, 0.25, 0.27, 12, -0.06), ell(-0.6, 0.23, 0.25, 12, -0.06), ell(-0.8, 0.27, 0.28, 12, -0.05)], [0.9, 0.9, 0.9], D, {});
    // eyes: white, iris, upper lid; ears; nostrils
    const EW = [1.18, 1.62, 2.2], IRIS = [0.2, 0.15, 0.13];
    for (const sd of [-1, 1]) {
      const e0 = surf(sd * 0.43, 0.025, 0);
      mb.ball(e0[0], 0.025, e0[2] - 0.012, 0.075, 0.036, 0.03, EW, D, 8);
      mb.ball(e0[0] + sd * 0.004, 0.025, e0[2] + 0.012, 0.034, 0.034, 0.014, IRIS, D, 8);
      mb.ball(e0[0], 0.052, e0[2] - 0.004, 0.085, 0.022, 0.034, [0.9, 0.9, 0.9], D, 8);
      mb.ball(sd * 0.47, -0.03, -0.02, 0.05, 0.1, 0.07, [0.93, 0.88, 0.88], D, 8);
      mb.ball(sd * 0.05, -0.185, surf(0.1, -0.185, 0)[2] - 0.035, 0.022, 0.012, 0.02, [0.3, 0.2, 0.2], D, 6);
    }
    g.head = mb.build();
    // short hair: cap with a hairline, sideburns and nape
    const hairline = a => { const aa = Math.abs(a); return aa < 0.9 ? 0.27 - 0.05 * Math.cos(aa * 3.5) : aa < 1.5 ? 0.27 - (aa - 0.9) * 0.6 : aa < 1.75 ? -0.09 - (aa - 1.5) * 0.2 : -0.3; };
    const YHA = [0.497, 0.47, 0.42, 0.35, 0.3, 0.25, 0.2, 0.12, 0.04, -0.05, -0.14, -0.22, -0.3];
    mb = new MB();
    shell(mb, ANG, YHA, (a, y) => { const h = hairline(a), yy = Math.max(y, h); const q = surf(a, yy, yy <= h + 0.001 ? 0.008 : 0.04 + 0.02 * Math.sin(a * 9 + y * 30) * (y < 0.4 ? 1 : 0), true); return q; }, (a, y) => { const k = 0.9 + 0.1 * Math.sin(a * 13 + y * 40); return [k, k, k]; }, (a, y) => y > hairline(a) - 0.04);
    g.hair = mb.build();
    // long hair: the cap plus a fall over the back and shoulders
    mb = new MB();
    shell(mb, ANG, YHA, (a, y) => { const h = Math.min(hairline(a), Math.abs(a) > 1.2 ? -0.3 : 1), yy = Math.max(y, h); return surf(a, yy, yy <= h + 0.001 ? 0.008 : 0.055, true); }, (a, y) => { const k = 0.9 + 0.1 * Math.sin(a * 13 + y * 40); return [k, k, k]; }, (a, y) => y > Math.min(hairline(a), Math.abs(a) > 1.2 ? -0.3 : 1) - 0.04);
    {
      const AB = [], YB = [-0.26, -0.45, -0.7, -0.95, -1.2, -1.42];
      for (let k = 0; k <= 16; k++) AB.push(1.25 + k / 16 * (6.28319 - 2.5));
      shell(mb, AB, YB, (a, y) => { const t = (-0.26 - y) / 1.16, r = 0.52 + 0.1 * Math.sin(t * 3.0) - t * 0.06; return [Math.sin(a) * r * (1 - t * 0.12), y, Math.cos(a) * r * (0.95 - t * 0.1) - t * 0.1]; }, (a, y) => { const k = 0.86 + 0.1 * Math.sin(a * 13 + y * 9); return [k, k, k]; });
    }
    g.hairL = mb.build();
    // beard and moustache
    mb = new MB();
    shell(mb, ANG, [-0.135, -0.17, -0.21, -0.245, -0.275, -0.305, -0.34, -0.38, -0.42, -0.46, -0.5, -0.53], (a, y) => { const q = surf(a, Math.max(y, -0.497), 0.03, false); if (y < -0.497) q[1] = y; return q; }, (a, y) => { const k = 0.88 + 0.12 * Math.sin(a * 17 + y * 60); return [k, k, k]; },
      (a, y) => { const aa = Math.abs(a); if (aa > 1.75) return false; if (y > -0.21) return aa < 0.36 && y < -0.165 || (aa > 1.15 && aa < 1.75); if (y > -0.31 && aa < 0.3) return false; if (y > -0.3) return aa > 0.28 && (aa < 0.5 || aa > 0.75 - (-0.2 - y)); return true; });
    g.beard = mb.build();
    // hand: palm, four fingers and a thumb
    mb = new MB();
    mb.ball(0, 0.14, 0, 0.3, 0.36, 0.46, W, D, 10);
    mb.ball(0.03, -0.2, -0.02, 0.24, 0.3, 0.4, [0.97, 0.95, 0.95], D, 10);
    mb.tube([0, 0.2, 0.3], [0.06, -0.1, 0.52], 0.12, 0.09, [0.96, 0.94, 0.94], D, 6);
    g.handL = g.handR = mb.build();
    // djellaba / kaftan skirt with a front seam and a hem
    mb = new MB(); mb.rings([ell(0.5, 0.4, 0.36, 18), ell(0.2, 0.44, 0.42, 18), ell(-0.2, 0.47, 0.46, 18), ell(-0.44, 0.515, 0.515, 18), ell(-0.5, 0.52, 0.52, 18)], W, D, { cap0: true, cap1: true, colAt: (ri, qi) => ri === 4 ? [0.78, 0.78, 0.78] : qi === 0 ? [0.8, 0.8, 0.8] : (qi % 3 === 1 ? [0.95, 0.95, 0.95] : W) }); g.robe = mb.build();
    // cap with a peak
    mb = new MB(); { const R = []; for (let j = 0; j <= 4; j++) { const t = j / 4; R.push(ell(0.5 - t * t * 1.0, 0.16 + 0.36 * Math.sqrt(t), 0.14 + 0.36 * Math.sqrt(t), 16)); } mb.rings(R, W, D, { cap0: true, cap1: true }); mb.box(-0.36, -0.5, 0.3, 0.36, -0.36, 0.92, [0.8, 0.8, 0.8], D, true); } g.hat1 = mb.build();
    // tarbouche
    mb = new MB(); mb.rings([ell(0.5, 0.4, 0.4, 16), ell(-0.5, 0.5, 0.5, 16)], W, D, { cap0: true, cap1: true }); mb.tube([0, 0.5, 0], [0.3, 0.3, -0.3], 0.03, 0.03, [0.1, 0.1, 0.1], D, 4); g.hat2 = mb.build();
    // head scarf / hood: a shell around the head with an opening for the face, draped onto the shoulders
    mb = new MB(); {
      const n = 18, R = [], lat = [[0.53, 0.002, 0], [0.5, 0.14, 0], [0.42, 0.33, 0], [0.3, 0.44, 0.5], [0.2, 0.48, 0.8], [0.0, 0.5, 0.95], [-0.25, 0.47, 0.9], [-0.45, 0.42, 0.55], [-0.62, 0.5, 0.25], [-0.82, 0.62, 0.0]];
      for (const [y, r, open] of lat) { const ring = []; for (let k = 0; k <= n; k++) { const a = open + (6.2832 - 2 * open) * k / n; ring.push([Math.sin(a) * r, y, Math.cos(a) * r * 0.98 - (y > 0.3 ? 0.06 : 0)]); } R.push(ring); }
      mb.rings(R, W, D, { open: true });
      const inner = R.map(r => r.map(q => [q[0] * 0.93, q[1] - 0.012, q[2] * 0.93])); mb.rings(inner.reverse(), [0.55, 0.55, 0.55], D, { open: true });
    } g.hat3 = mb.build();
    // straw hat
    mb = new MB(); mb.rings([ell(0.5, 0.2, 0.2, 16), ell(0.3, 0.26, 0.26, 16), ell(-0.3, 0.27, 0.27, 16), ell(-0.4, 0.5, 0.5, 16), ell(-0.5, 0.5, 0.5, 16)], W, D, { cap0: true, cap1: true, colAt: ri => ri === 2 ? [0.35, 0.22, 0.15] : W }); g.hat5 = mb.build();
    return g;
  }
  P.init = function (scene) {
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const geos = partGeos();
    P.mesh = {};
    const z = new THREE.Matrix4().makeScale(0, 0, 0), c = new THREE.Color(1, 1, 1);
    for (const n of PARTS) {
      const im = new THREE.InstancedMesh(geos[n], mat, P.MAX); im.frustumCulled = false; im.castShadow = true;
      for (let k = 0; k < P.MAX; k++) { im.setMatrixAt(k, z); im.setColorAt(k, c); }
      scene.add(im); P.mesh[n] = im;
    }
    for (let k = P.MAX - 1; k >= 0; k--) P.free.push(k);
    if (G.pedModels) G.pedModels.init(scene, P.MAX);
  };
  P.makeLook = function (kind, zone, r) {
    r = r || Math.random;
    const L = { skin: SKIN[Math.floor(r() * SKIN.length)], top: null, bot: null, robe: null, hat: 0, hatCol: null, s: 0.94 + r() * 0.12 };
    if (kind === 'cop') { L.top = hex(0x1c2748); L.bot = hex(0x1c2748); L.hat = 1; L.hatCol = hex(0x141c36); L.s = 1.02; return P.finishLook(L, r); }
    const trad = zone === Z.MEDINA || zone === Z.SOUK || zone === Z.KASBAH || zone === Z.JEMAA || zone === Z.KOUTOUBIA ? 0.55 : 0.2;
    const q = r();
    if (q < trad * 0.55) { L.robe = ROBES[Math.floor(r() * ROBES.length)]; L.top = L.robe; L.bot = G.mul(L.robe, 0.8); const h = r(); if (h < 0.3) { L.hat = 4; L.hatCol = L.robe; } else if (h < 0.42) { L.hat = 2; L.hatCol = hex(0xa81f1f); } else if (h < 0.6) { L.hat = 1; L.hatCol = hex(0xe9e2d0); } }
    else if (q < trad * 0.72) { L.robe = KAFTAN[Math.floor(r() * KAFTAN.length)]; L.top = L.robe; L.bot = G.mul(L.robe, 0.8); L.hat = 3; L.hatCol = r() < 0.5 ? L.robe : KAFTAN[Math.floor(r() * KAFTAN.length)]; L.s *= 0.95; }
    else {
      L.top = TOPS[Math.floor(r() * TOPS.length)]; L.bot = BOTS[Math.floor(r() * BOTS.length)];
      const h = r(); if (h < 0.18) { L.hat = 1; L.hatCol = TOPS[Math.floor(r() * TOPS.length)]; } else if (h < 0.3 && (zone === Z.JEMAA || zone === Z.MENARA || zone === Z.GUELIZ)) { L.hat = 5; L.hatCol = hex(0xe8d9a8); } else if (h < 0.33) { L.hat = 3; L.hatCol = KAFTAN[Math.floor(r() * KAFTAN.length)]; }
    }
    return P.finishLook(L, r);
  };
  // gender, hair and beard from the outfit
  P.finishLook = function (L, r) {
    r = r || Math.random;
    if (L.fem === undefined) L.fem = L.hat === 3 || (!L.robe && !L.hat && r() < 0.1);
    if (L.fem && L.hat !== 3) L.s *= 0.95;
    if (L.hair === undefined) L.hair = L.hat === 3 || L.hat === 4 ? 0 : L.fem ? 2 : r() < 0.1 ? 0 : 1;
    if (!L.hairCol) L.hairCol = HAIRS[Math.floor(r() * r() * HAIRS.length * 1.25) % HAIRS.length];
    if (L.beard === undefined) L.beard = !L.fem && r() < (L.robe ? 0.5 : 0.25);
    return L;
  };
  P.add = function (x, z, kind, look, o) {
    if (!P.free.length) return null;
    const p = Object.assign({
      slot: P.free.pop(), x, z, y: M.groundY(x, z), th: Math.random() * 6.28, vx: 0, vz: 0, vy: 0, state: 'idle', t: 0, phase: Math.random() * 6, speed: 0,
      kind: kind || 'civ', look: look || P.makeLook(kind, M.zoneAt(x, z)), hp: kind === 'cop' ? 60 : 30, nav: null, veh: null, sit: false, hide: false, punchT: 0, handsUp: false,
      walkSp: 1.25 + Math.random() * 0.6, grab: 0, stun: 0, tilt: 0, keep: false
    }, o || {});
    P.list.push(p); P.paint(p);
    return p;
  };
  P.remove = function (p) {
    const k = P.list.indexOf(p); if (k < 0) return;
    P.list.splice(k, 1);
    const z = new THREE.Matrix4().makeScale(0, 0, 0);
    for (const n of PARTS) { P.mesh[n].setMatrixAt(p.slot, z); P.mesh[n].instanceMatrix.needsUpdate = true; }
    P.free.push(p.slot); p.gone = true;
    if (p.veh && p.veh.rider === p) p.veh.rider = null;
  };
  const col = new THREE.Color();
  P.paint = function (p) {
    const L = p.look; if (L.hair === undefined || !L.hairCol) P.finishLook(L);
    const set = (n, c) => { col.setRGB(c[0], c[1], c[2]); P.mesh[n].setColorAt(p.slot, col); P.mesh[n].instanceColor.needsUpdate = true; };
    if (L.short === undefined) L.short = !L.robe && p.kind === 'civ' && (p.slot * 7 % 10) < 4;
    set('torso', L.top); set('head', L.skin); set('armL', L.top); set('armR', L.top); set('foreL', L.short ? L.skin : L.top); set('foreR', L.short ? L.skin : L.top);
    set('handL', L.skin); set('handR', L.skin); set('legL', L.bot); set('legR', L.bot); set('shinL', L.bot); set('shinR', L.bot);
    set('robe', L.robe || L.top); const hc = L.hatCol || L.top; set('hat1', hc); set('hat2', hc); set('hat3', hc); set('hat5', hc);
    set('hair', L.hairCol); set('hairL', L.hairCol); set('beard', L.hairCol);
  };

  // ---------------------------------------------------------------- posing
  const root = new THREE.Matrix4(), m = new THREE.Matrix4(), t = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const HATS = ['hat1', 'hat2', 'hat3', 'hat5'];
  function part(name, slot, px, py, pz, ax, az, w, len, d, oy) {
    e.set(ax, 0, az || 0); q.setFromEuler(e); v.set(px, py, pz); s.set(1, 1, 1); m.compose(v, q, s);
    v.set(0, oy === undefined ? -len / 2 : oy, 0); q.set(0, 0, 0, 1); s.set(w, len, d); t.compose(v, q, s);
    m.multiply(t); m.premultiply(root);
    P.mesh[name].setMatrixAt(slot, m);
  }
  // upper + lower segment + optional hand, hinged at the joint
  function limb(up, lo, hand, slot, px, py, pz, ax, az, bend, w, l1, l2) {
    part(up, slot, px, py, pz, ax, az, w, l1 + 0.03, w * 1.05);
    const ca = Math.cos(az), jx = px + l1 * Math.sin(az), jy = py - l1 * ca * Math.cos(ax), jz = pz - l1 * ca * Math.sin(ax), a2 = ax + bend;
    part(lo, slot, jx, jy + 0.015, jz, a2, az * 0.5, w * 0.92, l2 + 0.03, w * 0.98);
    if (hand) { const c2 = Math.cos(az * 0.5); part(hand, slot, jx + l2 * Math.sin(az * 0.5), jy - l2 * c2 * Math.cos(a2), jz - l2 * c2 * Math.sin(a2), a2, az * 0.5, 0.075, 0.13, 0.095, -0.045); }
  }
  // which motion-capture clips a pedestrian uses, and how they blend with speed
  const FAM = { m: ['idle', 'walk', 'jog', 'run'], f: ['fidle', 'fwalk', 'fjog', 'run'], hero: ['idle', 'cool', 'jog', 'run'] }, LO = { a: null, b: null, w: 0, len: 1.9 };
  const IDLE_M = ['idle', 'idle_look', 'idle_wait', 'idle_phone'], IDLE_F = ['fidle', 'fidle_look', 'fidle_wait', 'fidle'];
  function loco(p, sp) {
    const F = p.look.fem ? FAM.f : (p.kind === 'player' || p.thug) ? FAM.hero : FAM.m, C = G.pedModels && G.pedModels.clips;
    let a = 1, b = 0, w = 0;
    if (sp < 1.9) a = 1; else if (sp < 2.7) { a = 1; b = 2; w = (sp - 1.9) / 0.8; } else if (sp < 4.3) a = 2; else if (sp < 5.2) { a = 2; b = 3; w = (sp - 4.3) / 0.9; } else a = 3;
    LO.a = F[a]; LO.b = b ? F[b] : null; LO.w = w; LO.idle = F[0];
    if (F !== FAM.hero && C) { const v = (F === FAM.f ? IDLE_F : IDLE_M)[p.slot % 4]; if (C[v]) LO.idle = v; }   // standing people do not all stand the same way
    const ca = C && C[F[a]], cb = b && C && C[F[b]]; LO.len = ca ? (cb ? ca.len + (cb.len - ca.len) * w : ca.len) : 1.45 + 0.2 * sp;
    return LO;
  }
  P.gait = (sp, p) => 6.283 / (p ? loco(p, sp).len : 1.45 + 0.2 * sp);   // radians of walk cycle per metre
  P.pose = function (p) {
    const k = p.slot, L = p.look;
    if (p.hide) { for (const n of PARTS) P.mesh[n].setMatrixAt(k, ZERO); p.pmOn = false; return; }
    const down = p.state === 'down' || p.state === 'dead';
    // gait: stride length grows with speed, the swinging leg folds at the knee, arms counter-swing
    const sp = p.speed, run = clamp((sp - 2.2) / 4.4, 0, 1), mv = clamp(sp / 0.9, 0, 1);
    const amp = mv * (0.4 + 0.07 * Math.min(sp, 2.2) + run * 0.36), sw = Math.sin(p.phase), cw = Math.cos(p.phase), fwd = run * 0.24 * mv;
    const kS = mv * (0.8 + run * 1.05), kF = mv * (0.1 + run * 0.2), c2 = Math.cos(p.phase + 0.4);
    let la = sw * amp - fwd, lb = -sw * amp - fwd, ka = kS * Math.pow(Math.max(0, -c2), 0.8) + kF + 0.04, kb = kS * Math.pow(Math.max(0, c2), 0.8) + kF + 0.04;
    let aa = -sw * amp * (0.75 + run * 0.2), ab = sw * amp * (0.75 + run * 0.2), ea = -(0.16 + run * 1.2) - Math.max(0, -aa) * 0.45, eb = -(0.16 + run * 1.2) - Math.max(0, -ab) * 0.45;
    let tilt = run * 0.2 + mv * 0.03, bob = 0, rootY = 0, lean = sw * 0.035 * mv * (1 - run), az = 0.07 + run * 0.05, gait = true;
    if (p.sit) { gait = false; la = lb = -1.35; ka = kb = 1.45; aa = ab = -0.95; ea = eb = -0.5; tilt = 0.12; rootY = p.sitY || 0; lean = p.lean || 0; bob = 0; az = 0.14; }
    if (p.jump > 0) { la = -0.6; lb = 0.3; ka = 0.9; kb = 0.7; aa = -2.3; ab = -2.3; ea = eb = -0.3; }
    if (p.punchT > 0) { const f = Math.sin(clamp(p.punchT / 0.3, 0, 1) * Math.PI); ab = -1.55 * f; eb = -1.2 * (1 - f) - 0.05; aa = -0.5; ea = -1.6; tilt += 0.12 * f; }
    if (p.aim) { ab = -1.5; eb = -0.06; tilt *= 0.5; }
    if (p.handsUp) { aa = ab = Math.PI * 0.92; ea = eb = 0.25; }
    if (p.state === 'flee' && !p.handsUp) { aa *= 1.3; ab *= 1.3; }
    if (down) { gait = false; tilt = -Math.PI / 2 * clamp(p.tilt, 0, 1); la = 0.15; lb = -0.25; ka = 0.3; kb = 0.1; aa = -0.6; ab = 0.5; ea = eb = -0.4; az = 0.55; bob = 0; rootY = 0.13 * clamp(p.tilt, 0, 1); }
    // keep the lower foot on the ground: the hips sink as the legs open and rise at mid-stance
    if (gait && !(p.jump > 0)) rootY = -(0.8 - Math.max(0.4 * Math.cos(la) + 0.4 * Math.cos(la + ka), 0.4 * Math.cos(lb) + 0.4 * Math.cos(lb + kb))) + run * mv * 0.05 * Math.abs(Math.sin(p.phase * 2 + 0.6));
    const PM = G.pedModels; let mi = null;
    if (PM && PM.on) { if (L.m == null) L.m = PM.pick(p); mi = L.m; }
    const sc = mi != null ? 0.955 * clamp(L.fem ? L.s / 0.95 : L.s, 0.96, 1.04) : L.s;
    e.set(tilt, p.th, lean, 'YXZ'); q.setFromEuler(e); v.set(p.x, p.y + bob + rootY, p.z); s.set(sc, sc, sc); root.compose(v, q, s);
    if (mi != null) {
      if (!p.pmOn) { p.pmOn = true; for (const n of PARTS) P.mesh[n].setMatrixAt(k, ZERO); }
      if (gait && !(p.jump > 0) && PM.clips.walk) {
        // motion capture drives the body; hands-up / aiming / punching keep their own arm poses
        e.set(0, p.th, 0, 'YXZ'); q.setFromEuler(e); v.set(p.x, p.y, p.z); root.compose(v, q, s);
        const lo = loco(p, sp), C = PM.clips, fr = p.phase / 6.283, own = p.handsUp || p.aim || p.punchT > 0;
        const act = p.act && C[(L.fem ? 'fidle_' : 'idle_') + p.act] ? (L.fem ? 'fidle_' : 'idle_') + p.act : null;   // talking / listening in cutscenes
        const iw = 1 - clamp((sp - 0.12) / 0.5, 0, 1), ic = C[act || lo.idle];
        if (iw >= 1) PM.clip(k, mi, root, act || lo.idle, (G.now + k * 1.7) / ic.dur, null, 0, 0, !own);
        else if (iw > 0) PM.clip(k, mi, root, lo.a, fr + C[lo.a].off, lo.idle, (G.now + k * 1.7) / ic.dur, iw, !own);
        else PM.clip(k, mi, root, lo.a, fr + C[lo.a].off, lo.b, lo.b ? fr + C[lo.b].off : 0, lo.w, !own);
        if (own) PM.arms(k, mi, root, aa, ab, ea, eb, az);
        return;
      }
      PM.write(k, mi, root, aa, ab, ea, eb, la, lb, ka, kb, az); return;
    }
    const fw = L.fem ? 0.9 : 1;
    part('torso', k, 0, 1.46, 0, 0, 0, 0.45 * fw, 0.62, 0.25);
    part('head', k, 0, 1.49, 0.005, 0, 0, 0.205, 0.25, 0.225, 0.125);
    limb('armL', 'foreL', 'handL', k, 0.238 * fw, 1.395, 0, aa, az, ea, 0.115 * (L.fem ? 0.88 : 1), 0.29, 0.26);
    limb('armR', 'foreR', 'handR', k, -0.238 * fw, 1.395, 0, ab, -az, eb, 0.115 * (L.fem ? 0.88 : 1), 0.29, 0.26);
    limb('legL', 'shinL', null, k, 0.1, 0.9, 0, la, 0, ka, 0.165, 0.44, 0.46);
    limb('legR', 'shinR', null, k, -0.1, 0.9, 0, lb, 0, kb, 0.165, 0.44, 0.46);
    if (L.robe && !p.sit) part('robe', k, 0, 0.98, 0, tilt * -0.3, 0, 0.47, 0.86, 0.33 + amp * 0.1); else P.mesh.robe.setMatrixAt(k, ZERO);
    for (const h of HATS) P.mesh[h].setMatrixAt(k, ZERO);
    if (L.hair === 1) part('hair', k, 0, 1.49, 0.005, 0, 0, 0.205, 0.25, 0.225, 0.125); else P.mesh.hair.setMatrixAt(k, ZERO);
    if (L.hair === 2) part('hairL', k, 0, 1.49, 0.005, 0, 0, 0.205, 0.25, 0.225, 0.125); else P.mesh.hairL.setMatrixAt(k, ZERO);
    if (L.beard) part('beard', k, 0, 1.49, 0.005, 0, 0, 0.205, 0.25, 0.225, 0.125); else P.mesh.beard.setMatrixAt(k, ZERO);
    switch (L.hat) {
      case 1: part('hat1', k, 0, 1.668, 0.0, 0, 0, 0.245, 0.105, 0.265, 0.05); break;
      case 2: part('hat2', k, 0, 1.7, 0, 0, 0, 0.175, 0.15, 0.175, 0.075); break;
      case 3: case 4: part('hat3', k, 0, 1.49, 0, 0, 0, 0.275, 0.3, 0.29, 0.13); break;
      case 5: part('hat5', k, 0, 1.69, 0, 0, 0, 0.52, 0.14, 0.52, 0.06); break;
    }
  };
  P.flush = function () { for (const n of PARTS) P.mesh[n].instanceMatrix.needsUpdate = true; if (G.pedModels) G.pedModels.flush(P.list); };

  // ---------------------------------------------------------------- navigation on the pavement network
  function navStart(p, i, j, h) {
    p.nav = { i, j, h, h0: h, pts: [], side: Math.random() < 0.5 ? 1 : -1 };
    navPlan(p);
  }
  function boundary(i, j, m, off) {       // point on the edge of cell (i,j) in direction m, shifted right of travel
    const r = (m + 1) % 4;
    return { x: G.cellX(i) + G.DX[m] * 10 + G.DX[r] * off, z: G.cellZ(j) + G.DZ[m] * 10 + G.DZ[r] * off };
  }
  function navPlan(p) {
    const n = p.nav, mv = M.moves(n.i, n.j, n.h, n.h0, G.MASK.ped);
    let m = mv[Math.floor(Math.random() * mv.length)];
    if (mv.indexOf(n.h) >= 0 && Math.random() < 0.6) m = n.h;
    const ta = M.typeAt(n.i, n.j), tb = M.typeAt(n.i + G.DX[m], n.j + G.DZ[m]);
    let off = M.walkOff(n.i, n.j, m);
    if (ta === T.PLAZA || tb === T.PLAZA) off = (Math.random() - 0.5) * 16;
    const b = boundary(n.i, n.j, m, off);
    if (m !== n.h) { const horiz = n.h === 1 || n.h === 3; n.pts.push(horiz ? { x: b.x, z: p.z } : { x: p.x, z: b.z }); }
    n.pts.push(b);
    n.i += G.DX[m]; n.j += G.DZ[m]; n.h = m; if (!M.junc[M.idx(n.i, n.j)]) n.h0 = m;
  }
  P.navStart = navStart;
  P.resume = p => resume(p); P.moveToward = (p, x, z, sp, dt, tr) => moveToward(p, x, z, sp, dt, tr);

  // ---------------------------------------------------------------- behaviour
  const OUT = { hit: false, x: 0, z: 0, nx: 0, nz: 0, pen: 0 };
  P.knock = function (p, vx, vz, dmg, by) {
    if (p.state === 'dead') return;
    if (p.look && p.look.fem && p.kind !== 'player') { if (!p.npc && !p.veh) { p.state = 'flee'; p.t = 5; p.fx = p.x - vx; p.fz = p.z - vz; p.nav = null; } return; }
    if (p.veh) P.dismount(p);
    p.hp -= dmg; p.state = p.hp <= 0 ? 'dead' : 'down'; p.t = p.hp <= 0 ? 22 : 3 + Math.random() * 3;
    p.vx = vx; p.vz = vz; p.vy = 2.5 + Math.min(6, Math.hypot(vx, vz) * 0.25); p.tilt = 0.01; p.handsUp = false; p.sit = false; p.nav = null;
    if (G.onPedHurt) G.onPedHurt(p, dmg, by);
  };
  P.scare = function (x, z, r, strong) {
    for (const p of P.list) {
      if (p.kind !== 'civ' || p.state === 'down' || p.state === 'dead' || p.veh || p.npc) continue;
      const d = G.dist(p.x, p.z, x, z); if (d > r) continue;
      p.state = 'flee'; p.t = 4 + Math.random() * 5; p.fx = x; p.fz = z; p.handsUp = strong && Math.random() < 0.3; p.nav = null;
    }
  };
  P.dismount = function (p) {
    const vh = p.veh; if (!vh) return;
    if (vh.rider === p) vh.rider = null;
    p.veh = null; p.sit = false; p.hide = false;
    const d = G.veh.doorPos(vh, 1); p.x = d.x; p.z = d.z; p.y = M.groundY(p.x, p.z);
  };
  function resume(p) {
    const c = M.nearestRoad(p.x, p.z, G.MASK.ped, 4);
    if (!c) { p.state = 'idle'; p.t = 3; return; }
    p.state = 'walk'; p.handsUp = false;
    let best = 0, bd = -1; for (let m = 0; m < 4; m++) { const a = c[0] + G.DX[m], b = c[1] + G.DZ[m]; if (M.inb(a, b) && (G.MASK.ped & (1 << M.type[M.idx(a, b)])) && Math.random() > bd) { bd = Math.random(); best = m; } }
    navStart(p, c[0], c[1], best);
  }
  function moveToward(p, tx, tz, spd, dt, turn) {
    const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
    if (d > 0.01) { const want = Math.atan2(dx, dz); p.th += G.angDiff(p.th, want) * Math.min(1, (turn || 8) * dt); }
    const sn = Math.sin(p.th), cs = Math.cos(p.th);
    p.vx = sn * spd; p.vz = cs * spd; p.x += p.vx * dt; p.z += p.vz * dt; p.speed = spd; p.phase += spd * dt * P.gait(spd, p);
    return d;
  }
  P.update = function (dt) {
    const veh = G.veh.list, pl = G.player;
    for (let n = P.list.length - 1; n >= 0; n--) {
      const p = P.list[n];
      if (p.kind === 'player') continue;
      p.t -= dt; if (p.punchT > 0) p.punchT -= dt; if (p.stun > 0) p.stun -= dt;
      if (p.veh) { const vh = p.veh; p.x = vh.x - Math.sin(vh.th) * 0.25; p.z = vh.z - Math.cos(vh.th) * 0.25; p.y = vh.y; p.th = vh.th; p.lean = vh.roll; p.speed = 0; continue; }
      switch (p.state) {
        case 'walk': {
          if (!p.nav) { resume(p); break; }
          const tp = p.nav.pts[0];
          if (!tp) { navPlan(p); break; }
          // watch out for traffic
          let wait = false;
          for (let k = 0; k < veh.length; k++) {
            const vh = veh[k], dx = p.x - vh.x, dz = p.z - vh.z, d2 = dx * dx + dz * dz;
            if (d2 > 144) continue;
            const sp = Math.hypot(vh.vx, vh.vz); if (sp < 2.5) continue;
            const ux = vh.vx / sp, uz = vh.vz / sp, along = dx * ux + dz * uz, lat = Math.abs(dx * uz - dz * ux);
            if (along > 0 && lat < vh.def.W / 2 + 0.9 && along / sp < 1.0) {
              if (sp > 7) { p.state = 'flee'; p.t = 2.5 + Math.random() * 2; p.fx = vh.x; p.fz = vh.z; p.dodge = 0.45; p.dx = (dx * uz - dz * ux) > 0 ? uz : -uz; p.dz = (dx * uz - dz * ux) > 0 ? -ux : ux; p.nav = null; }
              else wait = true;
              break;
            }
          }
          if (p.state !== 'walk') break;
          if (wait) { p.speed = 0; break; }
          if (moveToward(p, tp.x, tp.z, p.walkSp, dt, 5) < 0.6) { p.nav.pts.shift(); if (!p.nav.pts.length) { if (Math.random() < 0.04 && !p.cop) { p.state = 'idle'; p.t = 3 + Math.random() * 9; } navPlan(p); } }
          p.y = G.damp(p.y, M.groundY(p.x, p.z), 12, dt);
          break;
        }
        case 'idle': {
          p.speed = 0; p.vx = p.vz = 0;
          if (p.face) p.th += G.angDiff(p.th, Math.atan2(p.face.x - p.x, p.face.z - p.z)) * Math.min(1, 4 * dt);
          if (p.t <= 0 && !p.npc) { if (p.nav) p.state = 'walk'; else resume(p); }
          break;
        }
        case 'flee': {
          let dx = p.x - p.fx, dz = p.z - p.fz; const d = Math.hypot(dx, dz) || 1;
          if (p.dodge > 0) { p.dodge -= dt; dx = p.dx; dz = p.dz; } else { dx /= d; dz /= d; }
          const spd = p.dodge > 0 ? 6.5 : (p.fleeSp || 4.6);
          moveToward(p, p.x + dx * 5, p.z + dz * 5, spd, dt, 10);
          if (G.col.resolve(p.x, p.z, 0.3, OUT, 0.5)) { p.x = OUT.x; p.z = OUT.z; p.fx -= OUT.nz * 3; p.fz += OUT.nx * 3; }
          p.y = G.damp(p.y, M.groundY(p.x, p.z), 12, dt);
          if (p.t <= 0) resume(p);
          break;
        }
        case 'down': case 'dead': {
          p.tilt = Math.min(1, p.tilt + dt * 5); p.speed = 0;
          p.vy -= 20 * dt; p.y += p.vy * dt; const gy = M.groundY(p.x, p.z);
          if (p.y <= gy) { p.y = gy; p.vy = 0; const f = Math.exp(-5 * dt); p.vx *= f; p.vz *= f; }
          p.x += p.vx * dt; p.z += p.vz * dt;
          if (G.col.resolve(p.x, p.z, 0.3, OUT, 0.5)) { p.x = OUT.x; p.z = OUT.z; p.vx *= 0.3; p.vz *= 0.3; }
          if (p.t <= 0) {
            if (p.state === 'dead') { if (G.dist(p.x, p.z, pl.x, pl.z) > 30 || p.t < -20) { P.remove(p); } }
            else { p.tilt = 0; if (p.kind === 'cop') { p.state = 'cop'; } else if (p.thug) { p.state = 'thug'; } else if (p.npc) { p.state = 'idle'; } else { p.state = 'flee'; p.t = 5; p.fx = pl.x; p.fz = pl.z; } }
          }
          break;
        }
        case 'cop': G.police.footCop(p, dt, OUT); break;
        case 'thug': if (G.thugAI) G.thugAI(p, dt, OUT); break;
        case 'board': {           // walking to a vehicle (mission passengers)
          const d = moveToward(p, p.tx, p.tz, 3.2, dt, 9);
          if (G.col.resolve(p.x, p.z, 0.3, OUT, 0.5)) { p.x = OUT.x; p.z = OUT.z; }
          if (d < 1.9 && p.onArrive) { const f = p.onArrive; p.onArrive = null; f(p); }
          break;
        }
      }
      // run over?
      if (p.state !== 'down' && p.state !== 'dead' && !p.veh) {
        for (let k = 0; k < veh.length; k++) {
          const vh = veh[k], R = vh.def.rad + 0.4, dx = p.x - vh.x, dz = p.z - vh.z;
          if (dx * dx + dz * dz > R * R) continue;
          const sn = Math.sin(vh.th), cs = Math.cos(vh.th), dd = vh.def;
          for (let c = 0; c < dd.circ.length; c++) {
            const px = vh.x + sn * dd.circ[c], pz = vh.z + cs * dd.circ[c], ex = p.x - px, ez = p.z - pz, rr = dd.cr + 0.3, d2 = ex * ex + ez * ez;
            if (d2 >= rr * rr) continue;
            const sp = Math.hypot(vh.vx, vh.vz), d = Math.sqrt(d2) || 0.01, nx = ex / d, nz = ez / d;
            const closing = -(vh.vx * -nx + vh.vz * -nz);
            if (sp > 3.5 && (vh.vx * nx + vh.vz * nz) > 2) {
              P.knock(p, vh.vx * 0.7 + nx * 2, vh.vz * 0.7 + nz * 2, sp > 14 ? 100 : sp * 2.2, vh);
              vh.vx *= 0.97; vh.vz *= 0.97; if (G.audio) G.audio.thud(p.x, p.z);
            } else { p.x += nx * (rr - d); p.z += nz * (rr - d); }
            break;
          }
        }
      }
    }
  };
})(window.G);
