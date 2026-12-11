'use strict';
// ZENQA — street furniture: instanced, mostly breakable when a vehicle ploughs through it.
(function (G) {
  const hex = G.hex, mul = G.mul, hash = G.hash, N = G.N;

  // append a sculpted animal (js/animals.js) to a geometry builder
  const ANIM = {};
  function animal(g, name, dx, dz, k) {
    const src = window.G_ANIMALS && window.G_ANIMALS[name]; if (!src) return false;
    let a = ANIM[name];
    if (!a) { const bin = atob(src), buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i); const dv = new DataView(buf.buffer), nv = dv.getUint32(0, true), ni = dv.getUint32(4, true); let o = 8;
      a = ANIM[name] = { nv, pos: new Float32Array(buf.buffer.slice(o, o + nv * 12)), nor: new Int8Array(buf.buffer, o + nv * 12, nv * 3), col: new Uint8Array(buf.buffer, o + nv * 15, nv * 3), idx: new Uint16Array(buf.buffer.slice(o + nv * 18, o + nv * 18 + ni * 2)) }; }
    const base = g.n; k = k || 1;
    for (let i = 0; i < a.nv; i++) { g.pos.push(a.pos[i * 3] * k + dx, a.pos[i * 3 + 1] * k, a.pos[i * 3 + 2] * k + dz); g.nor.push(a.nor[i * 3] / 127, a.nor[i * 3 + 1] / 127, a.nor[i * 3 + 2] / 127); g.col.push(a.col[i * 3] / 255, a.col[i * 3 + 1] / 255, a.col[i * 3 + 2] / 255); }
    for (let i = 0; i < a.idx.length; i++) g.idx.push(a.idx[i] + base);
    g.n += a.nv; return true;
  }

  function defs() {
    const D = {};
    const mk = (name, r, brk, slow, build, o) => { const g = new G.GB(false); build(g); D[name] = Object.assign({ geo: g.build(), r, brk, slow, solid: true }, o || {}); };
    const metal = [0.2, 0.22, 0.2], gold = [0.86, 0.66, 0.24], wood = hex(0x6b4a2f), white = hex(0xf2ede4);
    mk('lamp', 0.22, 7, 0.82, g => {
      g.cyl(0, 0, 0, 0.16, 0.1, 0.8, 6, metal, { cap: false }); g.cyl(0, 0.8, 0, 0.07, 0.055, 4.3, 6, metal, { cap: false });
      g.box(-0.04, 4.9, 0, 0.04, 5.0, 0.9, metal, { bottom: true, botShade: 1 });
      g.cyl(0, 4.35, 0.85, 0.12, 0.26, 0.5, 6, gold, { cap: false, capBottom: true }); g.cyl(0, 4.85, 0.85, 0.3, 0.0, 0.28, 6, metal);
      g.cyl(0, 4.4, 0.85, 0.1, 0.2, 0.42, 6, [1, 0.9, 0.6], { cap: false });
    }, { glow: [0, 4.6, 0.85] });
    mk('bin', 0.35, 1.5, 0.97, g => { g.cyl(0, 0, 0, 0.28, 0.33, 0.9, 8, hex(0x2f6a4a)); g.cyl(0, 0.9, 0, 0.36, 0.36, 0.06, 8, hex(0x1f4a34)); });
    mk('bench', 0.8, 2, 0.95, g => { g.box(-0.9, 0.4, -0.22, 0.9, 0.48, 0.22, wood, { bottom: true, botShade: 1 }); g.box(-0.9, 0.48, -0.22, 0.9, 0.95, -0.16, wood, { botShade: 1 }); for (const a of [-0.75, 0.75]) g.box(a - 0.05, 0, -0.2, a + 0.05, 0.4, 0.2, metal); });
    mk('table', 0.7, 1.5, 0.97, g => {
      g.cyl(0, 0, 0, 0.05, 0.05, 0.72, 4, metal, { cap: false }); g.cyl(0, 0.72, 0, 0.42, 0.42, 0.04, 6, white, { capBottom: true });
      for (const a of [-1, 1]) { g.cbox(a * 0.7, 0.0, 0, 0.36, 0.45, 0.36, hex(0xb8322a)); g.cbox(a * 0.86, 0.45, 0, 0.04, 0.42, 0.36, hex(0xb8322a)); }
    });
    mk('parasol', 0.5, 2, 0.95, g => {
      g.cyl(0, 0, 0, 0.04, 0.04, 2.3, 5, wood, { cap: false });
      for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283, b = (k + 1) / 8 * 6.283; g.tri([Math.cos(a) * 1.7, 2.0, Math.sin(a) * 1.7], [Math.cos(b) * 1.7, 2.0, Math.sin(b) * 1.7], [0, 2.55, 0], k % 2 ? [1, 1, 1] : [0.82, 0.82, 0.82], [0, 1, 0]); g.tri([Math.cos(a) * 1.7, 2.0, Math.sin(a) * 1.7], [Math.cos(b) * 1.7, 2.0, Math.sin(b) * 1.7], [0, 2.5, 0], [0.6, 0.6, 0.6], [0, -1, 0]); }
      g.box(-0.9, 0, -0.9, 0.9, 0.03, 0.9, [0.75, 0.3, 0.25]); g.cyl(0.4, 0.03, 0.3, 0.2, 0.14, 0.3, 6, hex(0xc9662a));
    }, { tints: [0xd9483a, 0xf2ede4, 0xe2b93b, 0x2f7f8a, 0x3a57b8] });
    mk('sacks', 0.9, 1.5, 0.96, g => {
      const sp = [0xe2a020, 0xb8322a, 0xd9662a, 0x6b4a2f, 0x7a8f3a, 0xf0d890].map(hex);
      for (let k = 0; k < 4; k++) { const x = -0.9 + k * 0.6; g.cyl(x, 0, 0, 0.26, 0.3, 0.5, 7, hex(0xc9b48a), { cap: false }); g.cyl(x, 0.48, 0, 0.27, 0.0, 0.34, 7, sp[k]); }
      for (let k = 0; k < 3; k++) { const x = -0.6 + k * 0.6; g.cyl(x, 0, -0.5, 0.26, 0.3, 0.6, 7, hex(0xbfa77c), { cap: false }); g.cyl(x, 0.58, -0.5, 0.27, 0.0, 0.34, 7, sp[k + 3]); }
    });
    mk('pots', 0.9, 1.5, 0.96, g => {
      const c = [0xc9662a, 0x2f5fb3, 0xe8d9b0, 0x1f7a6a].map(hex);
      for (let k = 0; k < 4; k++) { const x = -0.85 + k * 0.56, z = (k % 2) * -0.4; g.cyl(x, 0, z, 0.24, 0.26, 0.12, 8, c[k], { cap: false }); g.cyl(x, 0.12, z, 0.25, 0.04, 0.34, 8, c[k]); }
      g.cyl(0.9, 0, -0.3, 0.2, 0.3, 0.7, 8, c[0], { cap: false }); g.cyl(0.9, 0.7, -0.3, 0.3, 0.16, 0.25, 8, c[0]);
    });
    mk('stall', 2.6, 3, 0.8, g => {
      for (const a of [-2, 2]) for (const b of [-2, 2]) g.cyl(a, 0, b, 0.06, 0.06, 2.7, 5, metal, { cap: false });
      g.pyramid(-2.4, 2.7, -2.4, 2.4, 2.4, 0.9, white); g.box(-2.4, 2.45, -2.4, 2.4, 2.7, 2.4, hex(0xe9e2d0), { top: false, botShade: 1 });
      g.box(-2, 0, 1.3, 2, 0.95, 1.9, hex(0xe9e2d0)); g.box(-2, 0, -1.9, -1.4, 0.95, 1.3, hex(0xe9e2d0)); g.box(1.4, 0, -1.9, 2, 0.95, 1.3, hex(0xe9e2d0));
      const food = [0xc9662a, 0xe2b93b, 0x7a8f3a, 0xb8322a, 0xf2ede4].map(hex);
      for (let k = 0; k < 5; k++) g.cyl(-1.6 + k * 0.8, 0.95, 1.6, 0.26, 0.2, 0.14, 7, food[k]);
      g.box(-0.9, 0, -1.2, 0.9, 0.8, -0.2, [0.3, 0.3, 0.32]); g.cyl(0, 0.8, -0.7, 0.4, 0.36, 0.3, 8, [0.2, 0.2, 0.2]);
      g.box(-2.3, 0.42, 2.5, 2.3, 0.48, 2.9, wood, { bottom: true }); g.box(-2.2, 0, 2.6, -2.1, 0.42, 2.8, wood); g.box(2.1, 0, 2.6, 2.2, 0.42, 2.8, wood);
    }, { glow: [0, 2.3, 0] });
    mk('juice', 1.8, 3, 0.82, g => {
      const gr = hex(0x1f7a4a), or = hex(0xf08a1c);
      g.box(-1.7, 0.45, -0.7, 1.7, 1.25, 0.7, gr, { bottom: true }); g.box(-1.75, 1.25, -0.75, 1.75, 1.32, 0.75, hex(0xe9e2d0));
      for (const a of [-1.6, 1.6]) for (const b of [-0.65, 0.65]) g.cyl(a, 1.3, b, 0.04, 0.04, 1.2, 4, metal, { cap: false });
      g.box(-1.85, 2.5, -0.85, 1.85, 2.62, 0.85, gr, { bottom: true, botShade: 1 }); g.box(-1.85, 2.2, 0.8, 1.85, 2.5, 0.86, hex(0xf2c230), { botShade: 1 });
      for (let k = 0; k < 9; k++) { g.cyl(-1.4 + k * 0.35, 1.32, 0.35, 0.17, 0.0, 0.3, 4, or); if (k < 8) g.cyl(-1.22 + k * 0.35, 1.5, 0.35, 0.17, 0.0, 0.34, 4, mul(or, 1.08)); }
      for (let k = 0; k < 6; k++) g.cyl(-1.3 + k * 0.5, 1.95, 0.6, 0.15, 0.0, 0.26, 4, or, { capBottom: true });
      for (const a of [-1.2, 1.2]) g.cylX(a, 0.36, 0.72, 0.36, 0.08, 8, [0.15, 0.15, 0.15], [0.5, 0.5, 0.5]);
    });
    mk('crate', 0.7, 1.5, 0.95, g => { g.box(-0.5, 0, -0.5, 0.5, 0.7, 0.5, hex(0x9a7a4a)); g.box(-0.35, 0.7, -0.4, 0.45, 1.3, 0.4, hex(0x8a6a3e)); g.box(-0.3, 1.3, -0.3, 0.3, 1.36, 0.3, hex(0xf08a1c)); });
    mk('cone', 0.25, 0.5, 0.99, g => { g.cbox(0, 0, 0, 0.4, 0.04, 0.4, [0.15, 0.15, 0.15]); g.cyl(0, 0.04, 0, 0.16, 0.03, 0.6, 7, hex(0xf06a1c)); }, { solid: false });
    mk('barrier', 1.0, 2, 0.93, g => { for (let k = 0; k < 4; k++) g.box(-1 + k * 0.5, 0.6, -0.04, -0.5 + k * 0.5, 0.95, 0.04, k % 2 ? hex(0xf2ede4) : hex(0xc1272d), { bottom: true, botShade: 1 }); for (const a of [-0.9, 0.9]) g.cbox(a, 0, 0, 0.08, 0.6, 0.5, metal); });
    mk('tyres', 0.55, 2, 0.94, g => { for (let k = 0; k < 4; k++) g.cyl((k % 2) * 0.06, k * 0.24, 0, 0.42, 0.42, 0.22, 9, [0.12, 0.12, 0.13]); });
    mk('caleche', 1.5, 1e9, 1, g => {
      const gr = hex(0x1d5a38), gr2 = hex(0x174a2e), bl = [0.1, 0.1, 0.1], br = hex(0x6b4226), red = hex(0xa8261f), brass = hex(0xd9a02a), hide = [0.13, 0.11, 0.1];
      // spoked wheel in the YZ plane
      const wheel = (x, y, z, R) => {
        const n = 18, w = 0.035, r1 = R - 0.07;
        for (let k = 0; k < n; k++) {
          const a = k / n * 6.2832, b = (k + 1) / n * 6.2832, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
          g.quad([x - w, y + sa * R, z + ca * R], [x + w, y + sa * R, z + ca * R], [x + w, y + sb * R, z + cb * R], [x - w, y + sb * R, z + cb * R], bl);
          g.quad([x - w, y + sa * r1, z + ca * r1], [x + w, y + sa * r1, z + ca * r1], [x + w, y + sb * r1, z + cb * r1], [x - w, y + sb * r1, z + cb * r1], red);
          for (const sd of [-w, w]) g.quad([x + sd, y + sa * r1, z + ca * r1], [x + sd, y + sa * R, z + ca * R], [x + sd, y + sb * R, z + cb * R], [x + sd, y + sb * r1, z + cb * r1], bl);
        }
        for (let k = 0; k < 10; k++) { const a = k / 10 * 6.2832, ca = Math.cos(a), sa = Math.sin(a), t = 0.022; g.quad([x, y - ca * t, z + sa * t], [x, y + ca * t, z - sa * t], [x, y + sa * r1 + ca * t, z + ca * r1 - sa * t], [x, y + sa * r1 - ca * t, z + ca * r1 + sa * t], red); }
        g.cylX(x, y, z, 0.09, 0.07, 8, brass, brass);
      };
      // tub, seats, driver's box
      g.box(-0.72, 0.78, -1.45, 0.72, 0.9, 0.75, gr2, { bottom: true }); g.box(-0.72, 0.9, -1.45, 0.72, 1.28, -1.36, gr); 
      for (const a of [-0.72, 0.66]) g.box(a, 0.9, -1.45, a + 0.06, 1.22, 0.2, gr);
      g.box(-0.73, 1.2, -1.46, 0.73, 1.26, 0.2, red, { bottom: true });
      g.box(-0.64, 0.9, -1.34, 0.64, 1.14, -0.72, hide); g.box(-0.64, 1.14, -1.36, 0.64, 1.62, -1.2, hide);          // rear seat
      g.box(-0.64, 0.9, -0.2, 0.64, 1.08, 0.18, hide);                                                              // facing seat
      g.box(-0.6, 0.9, 0.3, 0.6, 1.5, 0.75, gr, { bottom: true }); g.box(-0.56, 1.5, 0.32, 0.56, 1.6, 0.74, hide);  // driver's box
      g.box(-0.6, 1.6, 0.3, 0.6, 1.95, 0.36, gr);
      g.box(-0.55, 0.62, 0.75, 0.55, 0.68, 1.15, gr2, { bottom: true });                                              // footboard
      // canopy on four posts with a scalloped valance
      g.box(-0.82, 2.38, -1.58, 0.82, 2.44, 0.5, bl, { bottom: true, botShade: 1 }); g.box(-0.84, 2.26, -1.6, 0.84, 2.38, -1.56, red); g.box(-0.84, 2.26, 0.48, 0.84, 2.38, 0.52, red);
      for (const a of [-0.84, 0.8]) g.box(a, 2.26, -1.6, a + 0.04, 2.38, 0.52, red);
      for (const a of [-0.76, 0.76]) for (const b of [-1.5, 0.42]) g.cyl(a, 1.26, b, 0.022, 0.022, 1.12, 5, brass, { cap: false });
      for (const a of [-0.78, 0.78]) { g.cyl(a, 1.55, 0.52, 0.02, 0.02, 0.2, 5, bl, { cap: false }); g.cbox(a, 1.75, 0.52, 0.1, 0.16, 0.1, [1, 0.86, 0.5]); g.pyramid(a - 0.07, 1.91, 0.45, a + 0.07, 0.59, 0.08, brass); }
      // axles, springs, wheels (large rear, small front)
      g.box(-0.86, 0.6, -0.93, 0.86, 0.66, -0.87, bl, { bottom: true }); g.box(-0.82, 0.42, 0.57, 0.82, 0.48, 0.63, bl, { bottom: true });
      for (const a of [-0.6, 0.6]) { g.box(a - 0.03, 0.62, -1.3, a + 0.03, 0.8, -0.5, bl, { bottom: true }); g.box(a - 0.03, 0.46, 0.4, a + 0.03, 0.8, 0.8, bl, { bottom: true }); }
      for (const a of [-0.9, 0.9]) { wheel(a, 0.63, -0.9, 0.63); wheel(a * 0.95, 0.45, 0.6, 0.45); }
      // shafts and traces to the horse
      for (const a of [-0.46, 0.46]) { g.box(a - 0.025, 0.98, 1.1, a + 0.025, 1.03, 3.45, br, { bottom: true }); g.box(a - 0.025, 0.64, 1.1, a + 0.025, 1.0, 1.15, br); }
      if (!animal(g, 'horse', 0, 2.85, 1)) {   // fallback when the sculpted mesh is missing
        g.box(-0.3, 1.0, 1.9, 0.3, 1.65, 3.5, br, { bottom: true }); g.box(-0.2, 1.4, 3.3, 0.2, 2.2, 3.75, br, { bottom: true }); g.box(-0.16, 1.9, 3.6, 0.16, 2.25, 4.25, br, { bottom: true });
        for (const a of [-0.22, 0.22]) for (const b of [2.05, 3.3]) g.box(a - 0.08, 0, b - 0.08, a + 0.08, 1.0, b + 0.08, mul(br, 0.85));
      }
    }, { r2: [0, 2.9, 0.8] });
    mk('donkey', 0.8, 1e9, 1, g => {
      if (!animal(g, 'donkey', 0, 0, 1)) { g.box(-0.25, 0.7, -0.8, 0.25, 1.15, 0.7, hex(0x8a857c), { bottom: true }); for (const a of [-0.18, 0.18]) for (const b of [-0.6, 0.5]) g.box(a - 0.06, 0, b - 0.06, a + 0.06, 0.7, b + 0.06, hex(0x6f6a62)); }
      // pack saddle with two woven panniers
      const straw = hex(0xc9a85a), cloth = hex(0x9a3a2a);
      g.box(-0.3, 1.08, -0.45, 0.3, 1.16, 0.25, cloth, { bottom: true });
      for (const a of [-1, 1]) { g.box(a * 0.28 - 0.17, 0.62, -0.42, a * 0.28 + 0.17, 1.1, 0.22, straw, { bottom: true }); g.box(a * 0.28 - 0.13, 1.1, -0.36, a * 0.28 + 0.13, 1.2, 0.16, hex(a > 0 ? 0xd9782a : 0x6a8a3a)); }
    });
    mk('camel', 1.0, 1e9, 1, g => {
      if (animal(g, 'camel', 0, 0, 1)) return;
      const c = hex(0xc9a36a), d = mul(c, 0.85);
      g.box(-0.4, 1.4, -1.0, 0.4, 2.1, 1.0, c, { bottom: true }); g.pyramid(-0.35, 2.1, -0.5, 0.35, 0.5, 0.55, c);
      g.box(-0.18, 1.9, 0.9, 0.18, 3.0, 1.3, c, { bottom: true }); g.box(-0.16, 2.8, 1.1, 0.16, 3.15, 1.85, c, { bottom: true });
      for (const a of [-0.28, 0.28]) for (const b of [-0.8, 0.8]) g.box(a - 0.09, 0, b - 0.09, a + 0.09, 1.4, b + 0.09, d);
      g.box(-0.42, 2.0, -0.45, 0.42, 2.14, 0.45, hex(0xb8322a), { botShade: 1 });
    });
    return D;
  }

  const P = G.props = { list: [], grid: [], defs: null, debris: [] };
  G.buildProps = function (scene) {
    const D = P.defs = defs();
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    for (let q = 0; q < N * N; q++) P.grid[q] = null;
    const byType = {};
    for (const p of G.propList) (byType[p.type] = byType[p.type] || []).push(p);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), cc = new THREE.Color();
    P.meshes = {};
    for (const type in byType) {
      const d = D[type]; if (!d) { console.warn('unknown prop', type); continue; }
      const list = byType[type], im = new THREE.InstancedMesh(d.geo, mat, list.length);
      im.frustumCulled = false; im.castShadow = true; im.receiveShadow = false;
      list.forEach((p, n) => {
        p.y = G.map.groundY(p.x, p.z);
        e.set(0, p.rot, 0); q.setFromEuler(e); v.set(p.x, p.y, p.z); sc.set(p.s, p.s, p.s); m4.compose(v, q, sc); im.setMatrixAt(n, m4);
        if (d.tints) { const t = hex(d.tints[Math.floor(hash(p.x | 0, p.z | 0, 77) * d.tints.length)]); cc.setRGB(t[0], t[1], t[2]); } else cc.setRGB(1, 1, 1);
        im.setColorAt(n, cc);
        p.n = n; p.mesh = im; p.def = d; p.alive = true; p.r = d.r * p.s;
        const ci = G.toCell(p.x), cj = G.toCell(p.z);
        if (G.map.inb(ci, cj)) { const k = G.map.idx(ci, cj); (P.grid[k] = P.grid[k] || []).push(p); }
        if (d.glow) { const s = Math.sin(p.rot), c = Math.cos(p.rot); p.lamp = G.lamps.length; G.lamps.push([p.x + d.glow[0] * c + d.glow[2] * s, p.y + d.glow[1], p.z - d.glow[0] * s + d.glow[2] * c, type === 'lamp' ? 0 : 2]); }
        if (d.r2) { const s = Math.sin(p.rot), c = Math.cos(p.rot); p.x2 = p.x + d.r2[1] * s; p.z2 = p.z + d.r2[1] * c; p.rr2 = d.r2[2]; }
        P.list.push(p);
      });
      scene.add(im); P.meshes[type] = im;
    }
    // debris pool
    for (let k = 0; k < 20; k++) { const m = new THREE.Mesh(D.crate.geo, mat); m.visible = false; m.castShadow = true; scene.add(m); P.debris.push({ m, life: 0, vx: 0, vy: 0, vz: 0, wx: 0, wz: 0, wy: 0 }); }
  };
  // visit props near a point
  P.near = function (x, z, r, fn) {
    const i0 = G.toCell(x - r - 3), i1 = G.toCell(x + r + 3), j0 = G.toCell(z - r - 3), j1 = G.toCell(z + r + 3);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      if (!G.map.inb(i, j)) continue; const l = P.grid[G.map.idx(i, j)]; if (!l) continue;
      for (let k = 0; k < l.length; k++) { const p = l[k]; if (p.alive) fn(p); }
    }
  };
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  P.smash = function (p, vx, vz) {
    if (!p.alive) return;
    p.alive = false; p.mesh.setMatrixAt(p.n, ZERO); p.mesh.instanceMatrix.needsUpdate = true;
    if (p.lamp !== undefined && G.killGlow) G.killGlow(p.lamp);
    let d = P.debris[0]; for (const o of P.debris) { if (o.life <= 0) { d = o; break; } if (o.life < d.life) d = o; }
    d.m.geometry = p.def.geo; d.m.visible = true; d.m.position.set(p.x, p.y + 0.05, p.z); d.m.rotation.set(0, p.rot, 0); d.m.scale.setScalar(p.s);
    const sp = Math.hypot(vx, vz);
    d.vx = vx * 0.75 + (Math.random() - 0.5) * 2; d.vz = vz * 0.75 + (Math.random() - 0.5) * 2; d.vy = 2.5 + Math.min(sp, 25) * 0.22;
    d.wx = (Math.random() - 0.5) * 7; d.wz = (Math.random() - 0.5) * 7; d.wy = (Math.random() - 0.5) * 4; d.life = 6; d.h = p.type === 'lamp' ? 0.2 : 0.3;
    if (G.audio) G.audio.crash(Math.min(1, 0.25 + sp / 40), p.x, p.z, p.type === 'lamp' || p.type === 'barrier' ? 1 : 2);
    if (G.fx) G.fx.burst(p.x, p.y + 1, p.z, p.type === 'juice' ? [0.95, 0.55, 0.1] : [0.75, 0.68, 0.58], 8, 3);
  };
  P.update = function (dt) {
    for (const d of P.debris) {
      if (d.life <= 0) continue;
      d.life -= dt;
      const m = d.m; d.vy -= 18 * dt;
      m.position.x += d.vx * dt; m.position.y += d.vy * dt; m.position.z += d.vz * dt;
      m.rotation.x += d.wx * dt; m.rotation.z += d.wz * dt; m.rotation.y += d.wy * dt;
      if (m.position.y < d.h) { m.position.y = d.h; if (d.vy < -2) { d.vy = -d.vy * 0.3; d.wx *= 0.5; d.wz *= 0.5; } else { d.vy = 0; d.wx = 0; d.wz = 0; d.wy *= 0.8; } d.vx *= 0.8; d.vz *= 0.8; }
      if (d.life < 1) m.scale.multiplyScalar(Math.max(0, 1 - dt * 3));
      if (d.life <= 0) m.visible = false;
    }
  };
})(window.G);
