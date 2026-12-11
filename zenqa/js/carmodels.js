'use strict';
// ZENQA — detailed vehicle models: bevelled extruded shells with wheel arches, glazing, trim, lamps,
// clear-coat paint with environment reflections, and lathed alloy wheels.
(function (G) {
  const hex = G.hex, clamp = G.clamp;
  const CM = G.carModels = { cache: {} };
  const PAINT = 0, GLASS = 1, DETAIL = 2, LIGHT = 3;
  const WHITE = [1, 1, 1], DARK = [0.05, 0.05, 0.055], TRIM = [0.09, 0.09, 0.1], CHROME = [0.82, 0.83, 0.86], HEAD = [1, 0.97, 0.86], TAIL = [0.95, 0.07, 0.05], AMBER = [1, 0.55, 0.08], PLATE = [0.93, 0.93, 0.88], RUBBER = [0.045, 0.045, 0.05];

  class MB {
    constructor() { this.p = []; this.c = []; this.idx = [[], [], [], []]; }
    v(x, y, z, col) { this.p.push(x, y, z); this.c.push(col[0], col[1], col[2]); return this.p.length / 3 - 1; }
    // triangle wound to face away from the reference point (cx,cy,cz)
    tri(a, b, c, m, cx, cy, cz) {
      const p = this.p, ax = p[a * 3], ay = p[a * 3 + 1], az = p[a * 3 + 2], ux = p[b * 3] - ax, uy = p[b * 3 + 1] - ay, uz = p[b * 3 + 2] - az, vx = p[c * 3] - ax, vy = p[c * 3 + 1] - ay, vz = p[c * 3 + 2] - az;
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const mx = (ax + p[b * 3] + p[c * 3]) / 3 - cx, my = (ay + p[b * 3 + 1] + p[c * 3 + 1]) / 3 - cy, mz = (az + p[b * 3 + 2] + p[c * 3 + 2]) / 3 - cz;
      if (nx * mx + ny * my + nz * mz < 0) this.idx[m].push(a, c, b); else this.idx[m].push(a, b, c);
    }
    // flat polygon (own vertices), facing away from ref
    poly(pts, col, m, ref) {
      const i0 = pts.map(q => this.v(q[0], q[1], q[2], col));
      for (let k = 1; k < pts.length - 1; k++) this.tri(i0[0], i0[k], i0[k + 1], m, ref[0], ref[1], ref[2]);
    }
    box(x0, y0, z0, x1, y1, z1, col, m, smooth) {
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2, C = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
      const F = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [3, 2, 6, 7], [0, 3, 7, 4], [1, 2, 6, 5]];
      if (smooth) { const id = C.map(q => this.v(q[0], q[1], q[2], col)); for (const f of F) { this.tri(id[f[0]], id[f[1]], id[f[2]], m, cx, cy, cz); this.tri(id[f[0]], id[f[2]], id[f[3]], m, cx, cy, cz); } }
      else for (const f of F) this.poly(f.map(k => C[k]), col, m, [cx, cy, cz]);
    }
    // smooth surface through rings of points (all rings same length); closed loops; optional end caps
    rings(R, col, m, o) {
      o = o || {}; const n = R[0].length; let cx = 0, cy = 0, cz = 0, N = 0;
      for (const r of R) for (const q of r) { cx += q[0]; cy += q[1]; cz += q[2]; N++; } cx /= N; cy /= N; cz /= N;
      const colAt = o.colAt || (() => col);
      const id = R.map((r, ri) => r.map((q, qi) => this.v(q[0], q[1], q[2], colAt(ri, qi))));
      for (let a = 0; a < R.length - 1; a++) {
        let rx = 0, ry = 0, rz = 0; for (const q of R[a]) { rx += q[0]; ry += q[1]; rz += q[2]; } for (const q of R[a + 1]) { rx += q[0]; ry += q[1]; rz += q[2]; } rx /= 2 * n; ry /= 2 * n; rz /= 2 * n;
        const lim = o.open ? n - 1 : n;
        for (let k = 0; k < lim; k++) { const k2 = (k + 1) % n, mm = o.matAt ? o.matAt(a, k) : m; this.tri(id[a][k], id[a][k2], id[a + 1][k2], mm, rx, ry, rz); this.tri(id[a][k], id[a + 1][k2], id[a + 1][k], mm, rx, ry, rz); }
      }
      for (const e of [o.cap0 ? 0 : -1, o.cap1 ? R.length - 1 : -1]) {
        if (e < 0) continue; let ex = 0, ey = 0, ez = 0; for (const q of R[e]) { ex += q[0]; ey += q[1]; ez += q[2]; } ex /= n; ey /= n; ez /= n;
        const c = this.v(ex, ey, ez, colAt(e, 0)), ids = R[e].map((q, qi) => this.v(q[0], q[1], q[2], colAt(e, qi)));
        for (let k = 0; k < n; k++) this.tri(c, ids[k], ids[(k + 1) % n], m, cx, cy, cz);
      }
    }
    tube(a, b, r0, r1, col, m, n, caps) {
      n = n || 8; const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || 1, tx = dx / l, ty = dy / l, tz = dz / l;
      let ux = -tz, uy = 0, uz = tx; let ul = Math.hypot(ux, uz); if (ul < 0.01) { ux = 1; uz = 0; ul = 1; } ux /= ul; uz /= ul;
      const vx = ty * uz - tz * uy, vy = tz * ux - tx * uz, vz = tx * uy - ty * ux;
      const ring = (p, r) => { const o = []; for (let k = 0; k < n; k++) { const an = k / n * 6.2832, cs = Math.cos(an) * r, sn = Math.sin(an) * r; o.push([p[0] + ux * cs + vx * sn, p[1] + uy * cs + vy * sn, p[2] + uz * cs + vz * sn]); } return o; };
      this.rings([ring(a, r0), ring(b, r1 === undefined ? r0 : r1)], col, m, { cap0: caps !== false, cap1: caps !== false });
    }
    ball(cx, cy, cz, rx, ry, rz, col, m, seg, colAt) {
      seg = seg || 10; const R = [], rn = Math.max(4, seg >> 1);
      for (let j = 1; j < rn; j++) { const ph = j / rn * Math.PI, y = Math.cos(ph), s = Math.sin(ph), r = []; for (let k = 0; k < seg; k++) { const a = k / seg * 6.2832; r.push([cx + Math.cos(a) * s * rx, cy + y * ry, cz + Math.sin(a) * s * rz]); } R.push(r); }
      this.rings(R, col, m, { cap0: true, cap1: true, colAt });
      // pull the cap centres out to the poles
      const pl = this.p.length; void pl;
    }
    // import a THREE geometry: map(gx,gy,gz)->[x,y,z]; weld for smooth shading
    add(geo, m, col, map, flip, weld) {
      const g = geo.index ? geo.toNonIndexed() : geo, a = g.attributes.position.array, seen = new Map(), ids = [];
      for (let k = 0; k < a.length; k += 3) {
        const q = map(a[k], a[k + 1], a[k + 2]);
        if (weld === false) { ids.push(this.v(q[0], q[1], q[2], col)); continue; }
        const key = Math.round(q[0] * 2000) + '_' + Math.round(q[1] * 2000) + '_' + Math.round(q[2] * 2000);
        let id = seen.get(key); if (id === undefined) { id = this.v(q[0], q[1], q[2], col); seen.set(key, id); } ids.push(id);
      }
      for (let k = 0; k < ids.length; k += 3) { if (ids[k] === ids[k + 1] || ids[k + 1] === ids[k + 2] || ids[k] === ids[k + 2]) continue; if (flip) this.idx[m].push(ids[k], ids[k + 2], ids[k + 1]); else this.idx[m].push(ids[k], ids[k + 1], ids[k + 2]); }
      geo.dispose(); if (g !== geo) g.dispose();
    }
    build(deform) {
      const p = this.p; if (deform) for (let k = 0; k < p.length; k += 3) { const q = deform(p[k], p[k + 1], p[k + 2]); p[k] = q[0]; p[k + 1] = q[1]; p[k + 2] = q[2]; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
      let all = [], st = 0; for (let m = 0; m < 4; m++) { const ix = this.idx[m]; if (ix.length) g.addGroup(st, ix.length, m); st += ix.length; all = all.concat(ix); }
      g.setIndex(all); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
    }
  }
  CM.MB = MB;

  // side-profile extrusion across the car: shape in (z, y), centred on x
  function slab(mb, shape, width, bevel, m, col, segs) {
    const geo = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.01, width - 2 * bevel), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: segs || 3, curveSegments: 10, steps: 1 });
    const half = (width - 2 * bevel) / 2;
    mb.add(geo, m, col, (x, y, z) => [z - half, y, x], true, bevel > 0);
  }

  // ---------------------------------------------------------------- four-wheeled cars
  function car(d, o) {
    const mb = new MB(), L = d.L, hw = d.W / 2, H = d.H, c = o.clear, belt = o.belt, hood = o.hood, trunk = o.trunk === undefined ? belt : o.trunk;
    const [zrb, zrt, zft, zfb] = o.cab, ra = d.wr + 0.075, zf = L / 2, zr = -L / 2, bev = o.bev || 0.09;
    const arches = [...new Set(d.wheels.filter(w => w[0] > 0).map(w => w[1]))].sort((a, b) => a - b);
    // lower body with arches
    const s = new THREE.Shape(), th0 = Math.asin(clamp((c - d.wr) / ra, -1, 1));
    s.moveTo(zr + 0.16, c);
    for (const az of arches) { s.lineTo(az - Math.cos(th0) * ra, c); s.absarc(az, d.wr, ra, Math.PI - th0, th0, true); }
    s.lineTo(zf - 0.2, c); s.quadraticCurveTo(zf, c, zf, c + 0.2);
    const noseY = hood - (o.nose === undefined ? 0.2 : o.nose);
    s.lineTo(zf, noseY - 0.1); s.quadraticCurveTo(zf, noseY + 0.04, zf - 0.22, hood - 0.03);
    s.lineTo(zfb + 0.25, belt - 0.015); s.lineTo(zfb, belt); s.lineTo(zrb, belt);
    if (zrb - zr > 0.3) { s.lineTo(zr + 0.2, trunk); s.quadraticCurveTo(zr, trunk, zr, trunk - 0.16); } else s.lineTo(zr, belt - 0.04);
    s.lineTo(zr, c + 0.2); s.quadraticCurveTo(zr, c, zr + 0.16, c);
    slab(mb, s, d.W, bev, PAINT, WHITE, 4);
    // wheel-well liners and underbody
    for (const az of arches) mb.box(-hw + 0.24, c + 0.02, az - ra - 0.05, hw - 0.24, d.wr + ra + 0.03, az + ra + 0.05, DARK, DETAIL);
    mb.box(-hw + 0.1, c - 0.04, zr + 0.3, hw - 0.1, c + 0.03, zf - 0.3, DARK, DETAIL);
    // greenhouse shell (painted) + glazing overlays
    const hc = hw - (o.inset === undefined ? 0.07 : o.inset), cb = 0.06;
    if (!o.noCab) {
      const g = new THREE.Shape(); g.moveTo(zrb, belt - 0.05); g.lineTo(zrt, H); g.lineTo(zft, H); g.lineTo(zfb, belt - 0.05); g.lineTo(zrb, belt - 0.05);
      slab(mb, g, hc * 2, cb, PAINT, WHITE, 3);
      const yb = belt + 0.05, yt = H - 0.1, T = y => (y - belt) / (H - belt), zR = y => zrb + (zrt - zrb) * T(y), zF = y => zfb + (zft - zfb) * T(y);
      const pill = o.pillars || [(zrt + zft) / 2 - 0.05], pw = o.pillarW || 0.045, wr0 = o.sideFrom === undefined ? -1e9 : o.sideFrom;
      for (const sd of [-1, 1]) {
        const x = sd * (hc + 0.012), ref = [0, (yb + yt) / 2, 0];
        const edges = [null, ...pill, null];
        for (let k = 0; k < edges.length - 1; k++) {
          const a = edges[k], b = edges[k + 1];
          const a0 = a === null ? zR(yb) + 0.1 : a + pw, a1 = a === null ? zR(yt) + 0.1 : a + pw, b0 = b === null ? zF(yb) - 0.1 : b - pw, b1 = b === null ? zF(yt) - 0.1 : b - pw;
          if (Math.min(b0, b1) < wr0) continue;
          const A0 = Math.max(a0, wr0), A1 = Math.max(a1, wr0); if (b0 - A0 < 0.12) continue;
          mb.poly([[x, yb, A0], [x, yb, b0], [x, yt, Math.max(b1, A1 + 0.02)], [x, yt, A1]], WHITE, GLASS, ref);
        }
      }
      // windscreen and rear glass, laid just proud of the sloped faces
      const screen = (z0, y0, z1, y1, out, rear) => {
        const dz = z1 - z0, dy = y1 - y0, l = Math.hypot(dz, dy), nz = -dy / l * out, ny = Math.abs(dz) / l, off = 0.014, w = hc - 0.09;
        const q = t => [z0 + dz * t + nz * off * (rear ? 1 : 1), y0 + dy * t + ny * off];
        const a = q(0.1), b = q(0.9);
        mb.poly([[-w, a[1], a[0]], [w, a[1], a[0]], [w, b[1], b[0]], [-w, b[1], b[0]]], WHITE, GLASS, [0, belt, (zrt + zft) / 2]);
      };
      if (zfb - zft > 0.02) screen(zfb, belt, zft, H, -1); else mb.poly([[-hc + 0.1, belt + 0.06, zfb + 0.014], [hc - 0.1, belt + 0.06, zfb + 0.014], [hc - 0.1, H - 0.12, zfb + 0.014], [-hc + 0.1, H - 0.12, zfb + 0.014]], WHITE, GLASS, [0, belt, 0]);
      if (o.rearGlass !== false) { if (zrt - zrb > 0.02) screen(zrb, belt, zrt, H, 1, true); else mb.poly([[-hc + 0.1, belt + 0.1, zrb - 0.014], [hc - 0.1, belt + 0.1, zrb - 0.014], [hc - 0.1, H - 0.14, zrb - 0.014], [-hc + 0.1, H - 0.14, zrb - 0.014]], WHITE, GLASS, [0, belt, 0]); }
      // mirrors
      for (const sd of [-1, 1]) { mb.box(sd * (hc + 0.03) - 0.02, belt + 0.02, zfb - 0.2, sd * (hc + 0.03) + 0.02, belt + 0.07, zfb - 0.14, TRIM, DETAIL); mb.box(sd * (hw + 0.1) - 0.09, belt + 0.02, zfb - 0.25, sd * (hw + 0.1) + 0.07, belt + 0.15, zfb - 0.15, WHITE, PAINT, true); }
      // door seams and handles
      if (!o.noDoors) for (const sd of [-1, 1]) {
        const x0 = sd * (hw + 0.004), xs = Math.min(x0, x0 - sd * 0.02), xe = Math.max(x0, x0 - sd * 0.02);
        const seams = o.seams || [zfb - 0.05, pill[pill.length - 1], zrt + 0.1];
        for (const sz of seams) mb.box(xs, c + 0.2, sz - 0.008, xe, belt - 0.03, sz + 0.008, DARK, DETAIL);
        for (let k = 0; k < seams.length - 1; k++) { const hz = seams[k + (seams[0] > seams[1] ? 1 : 0)] + 0.1; mb.box(Math.min(x0, x0 + sd * 0.016), belt - 0.16, hz, Math.max(x0, x0 + sd * 0.016), belt - 0.125, hz + 0.16, CHROME, DETAIL); }
      }
    }
    // sills
    for (const sd of [-1, 1]) for (let k = 0; k < arches.length - 1; k++) mb.box(sd * (hw - 0.03) - 0.04, c - 0.01, arches[k] + ra + 0.04, sd * (hw - 0.03) + 0.04, c + 0.09, arches[k + 1] - ra - 0.04, TRIM, DETAIL);
    // front: grille, lower intake, lamps, plate
    const ly = noseY - 0.13, lw = o.lampW || 0.42, lh = o.lampH || 0.13;
    mb.box(-hw + 0.5, ly - 0.02, zf - 0.03, hw - 0.5, ly + lh, zf + 0.012, DARK, DETAIL);
    mb.box(-hw + 0.52, ly + lh * 0.45, zf, hw - 0.52, ly + lh * 0.6, zf + 0.02, CHROME, DETAIL);
    mb.box(-hw + 0.3, c + 0.05, zf - 0.03, hw - 0.3, c + 0.2, zf + 0.012, DARK, DETAIL);
    for (const sd of [-1, 1]) {
      const xa = sd * (hw - 0.11), xb = sd * (hw - 0.11 - lw);
      mb.box(Math.min(xa, xb), ly, zf - 0.1, Math.max(xa, xb), ly + lh, zf + 0.014, HEAD, LIGHT);
      mb.box(Math.min(sd * (hw - 0.03), sd * (hw + 0.005)), ly + 0.02, zf - 0.3, Math.max(sd * (hw - 0.03), sd * (hw + 0.005)), ly + lh - 0.02, zf - 0.14, AMBER, LIGHT);
      mb.box(sd * (hw - 0.34) - 0.09, c + 0.08, zf - 0.02, sd * (hw - 0.34) + 0.09, c + 0.15, zf + 0.016, [0.9, 0.9, 0.82], LIGHT);
      // tail lamps
      const ty = (zrb - zr > 0.3 ? trunk : belt) - 0.3, tw = o.tailW || 0.36;
      const ta = sd * (hw - 0.1), tb = sd * (hw - 0.1 - tw);
      mb.box(Math.min(ta, tb), ty, zr - 0.012, Math.max(ta, tb), ty + 0.13, zr + 0.1, TAIL, LIGHT);
      mb.box(Math.min(sd * (hw - 0.03), sd * (hw + 0.005)), ty + 0.015, zr + 0.1, Math.max(sd * (hw - 0.03), sd * (hw + 0.005)), ty + 0.115, zr + 0.26, TAIL, LIGHT);
    }
    mb.box(-0.26, c + 0.24, zf, 0.26, c + 0.36, zf + 0.02, PLATE, DETAIL); mb.box(-0.26, c + 0.3, zr - 0.02, 0.26, c + 0.42, zr, PLATE, DETAIL);
    mb.box(-hw + 0.25, c + 0.02, zr - 0.012, hw - 0.25, c + 0.16, zr + 0.03, DARK, DETAIL);
    mb.tube([hw - 0.45, c + 0.03, zr + 0.25], [hw - 0.45, c + 0.03, zr - 0.04], 0.04, 0.04, CHROME, DETAIL, 7);
    // wipers
    if (!o.noCab && zfb - zft > 0.2) for (const sd of [-0.5, 0.25]) mb.box(sd * hc, belt + 0.01, zfb - 0.03, sd * hc + 0.42, belt + 0.03, zfb, DARK, DETAIL);
    if (o.extra) o.extra(mb, { hc, zf, zr, hw, H, belt, c });
    const tum = o.tumble === undefined ? 0.13 : o.tumble, tz0 = L / 2 - (o.taperLen || 0.75), tk = o.taper === undefined ? 0.1 : o.taper;
    return mb.build((x, y, z) => {
      let k = 1; if (y > belt) k -= tum * Math.min(1, (y - belt) / (H - belt + 0.001));
      const e = (Math.abs(z) - tz0) / (L / 2 - tz0); if (e > 0) k -= tk * e * e;
      const crown = y > belt - 0.2 && y <= belt + 0.02 ? 0 : 0;
      return [x * k, y + crown, z];
    });
  }

  // ---------------------------------------------------------------- per-type models
  const stripe = (mb, hw, y0, y1, z0, z1, col) => { for (const sd of [-1, 1]) mb.box(Math.min(sd * hw, sd * (hw + 0.006)), y0, z0, Math.max(sd * hw, sd * (hw + 0.006)), y1, z1, col, DETAIL); };
  const lightbar = (mb, H, z) => { mb.box(-0.5, H + 0.0, z - 0.14, 0.5, H + 0.05, z + 0.14, TRIM, DETAIL); mb.box(-0.48, H + 0.05, z - 0.11, -0.04, H + 0.15, z + 0.11, [0.9, 0.1, 0.1], LIGHT, true); mb.box(0.04, H + 0.05, z - 0.11, 0.48, H + 0.15, z + 0.11, [0.15, 0.3, 1], LIGHT, true); };
  const rack = (mb, H, hc, z0, z1) => { for (const sd of [-1, 1]) mb.tube([sd * (hc - 0.22), H + 0.07, z0], [sd * (hc - 0.22), H + 0.07, z1], 0.022, 0.022, TRIM, DETAIL, 6); for (const z of [z0 + 0.15, z1 - 0.15]) mb.tube([-(hc - 0.2), H + 0.07, z], [hc - 0.2, H + 0.07, z], 0.02, 0.02, TRIM, DETAIL, 6); };
  function build(type) {
    const d = G.veh.defs[type], L = d.L, hw = d.W / 2, H = d.H;
    switch (type) {
      case 'hatch': return car(d, { clear: 0.2, belt: 0.9, hood: 0.85, cab: [-1.84, -1.42, 0.28, 1.0] });
      case 'taxi': return car(d, {
        clear: 0.2, belt: 0.9, hood: 0.85, cab: [-1.84, -1.42, 0.28, 1.0], extra: (mb, q) => {
          mb.box(-0.26, H + 0.0, -0.42, 0.26, H + 0.045, -0.2, TRIM, DETAIL); mb.box(-0.24, H + 0.045, -0.4, 0.24, H + 0.2, -0.22, [1, 0.86, 0.25], LIGHT, true);
          stripe(mb, hw, 0.5, 0.58, -1.0, 0.95, [0.12, 0.12, 0.12]); rack(mb, H, q.hc, -1.3, -0.55);
        }
      });
      case 'grand': return car(d, {
        clear: 0.22, belt: 0.94, hood: 0.9, trunk: 0.9, nose: 0.14, cab: [-1.5, -1.0, 0.45, 1.1], bev: 0.07, extra: (mb, q) => {
          rack(mb, H, q.hc, -0.95, 0.4); mb.box(-0.45, H + 0.09, -0.8, 0.05, H + 0.36, -0.1, hex(0x7a4a2a), DETAIL, true); mb.box(0.1, H + 0.09, -0.55, 0.5, H + 0.28, 0.2, hex(0x2f5f9a), DETAIL, true);
          for (const z of [L / 2 - 0.02, -L / 2 - 0.0]) mb.box(-hw - 0.01, 0.4, z - 0.03, hw + 0.01, 0.47, z + 0.03, CHROME, DETAIL);
        }
      });
      case 'sedan': return car(d, { clear: 0.2, belt: 0.9, hood: 0.84, trunk: 0.88, cab: [-1.45, -0.85, 0.42, 1.18] });
      case 'police': return car(d, { clear: 0.2, belt: 0.9, hood: 0.84, trunk: 0.88, cab: [-1.45, -0.85, 0.42, 1.18], extra: (mb) => { stripe(mb, hw, 0.52, 0.74, -1.9, 1.75, hex(0x1f3f8f)); stripe(mb, hw, 0.76, 0.79, -1.9, 1.75, hex(0xc1121f)); lightbar(mb, H, -0.15); } });
      case 'suv': case 'gang': case 'police4': return car(d, {
        clear: 0.36, belt: 1.1, hood: 1.06, nose: 0.12, cab: [-2.22, -2.02, 0.28, 0.98], bev: 0.08, tumble: 0.1, lampH: 0.16, pillars: [-1.1, -0.1], extra: (mb, q) => {
          mb.tube([-0.14, 1.0, -L / 2 - 0.02], [0.14, 1.0, -L / 2 - 0.02], 0.36, 0.36, RUBBER, DETAIL, 16); mb.tube([-0.15, 1.0, -L / 2 - 0.02], [0.15, 1.0, -L / 2 - 0.02], 0.2, 0.2, CHROME, DETAIL, 10);
          rack(mb, H, q.hc, -1.8, 0.1);
          mb.box(-hw + 0.2, 0.36, L / 2 - 0.05, hw - 0.2, 0.5, L / 2 + 0.06, [0.4, 0.4, 0.42], DETAIL, true);
          for (const sd of [-1, 1]) mb.box(sd * (hw - 0.02) - 0.07, 0.34, -0.9, sd * (hw - 0.02) + 0.07, 0.4, 0.9, TRIM, DETAIL);
          if (type === 'police4') { stripe(mb, hw, 0.72, 0.96, -2.0, 1.8, hex(0xf2f2ee)); stripe(mb, hw, 0.98, 1.01, -2.0, 1.8, hex(0xc1121f)); lightbar(mb, H + 0.06, -0.3); }
        }
      });
      case 'pickup': return car(d, {
        clear: 0.34, belt: 1.02, hood: 1.0, trunk: 1.02, nose: 0.12, cab: [-0.3, -0.15, 0.92, 1.55], bev: 0.07, tumble: 0.1, lampH: 0.15, pillars: [0.38], seams: [1.5, 0.38, -0.25], extra: (mb) => {
          mb.box(-hw + 0.1, 0.7, -L / 2 + 0.1, hw - 0.1, 1.03, -0.36, [0.1, 0.1, 0.11], DETAIL);                       // bed (dark recess drawn as raised liner)
          mb.box(-hw + 0.02, 1.0, -L / 2 + 0.02, -hw + 0.1, 1.07, -0.34, TRIM, DETAIL); mb.box(hw - 0.1, 1.0, -L / 2 + 0.02, hw - 0.02, 1.07, -0.34, TRIM, DETAIL); mb.box(-hw + 0.02, 1.0, -L / 2 + 0.02, hw - 0.02, 1.07, -L / 2 + 0.1, TRIM, DETAIL);
          mb.box(-0.6, 1.03, -2.0, 0.1, 1.5, -1.2, hex(0x9a7a4a), DETAIL, true); mb.box(0.15, 1.03, -1.7, 0.68, 1.36, -0.6, hex(0x8a6a3e), DETAIL, true);
          for (const sd of [-1, 1]) mb.tube([sd * (hw - 0.14), 1.05, -0.4], [sd * (hw - 0.14), 1.6, -0.4], 0.03, 0.03, TRIM, DETAIL, 6); mb.tube([-(hw - 0.14), 1.6, -0.4], [hw - 0.14, 1.6, -0.4], 0.03, 0.03, TRIM, DETAIL, 6);
        }
      });
      case 'sport': return car(d, {
        clear: 0.15, belt: 0.74, hood: 0.66, trunk: 0.78, nose: 0.26, cab: [-1.4, -0.5, 0.1, 1.0], bev: 0.11, tumble: 0.2, taper: 0.14, lampH: 0.09, lampW: 0.46, tailW: 0.5, pillars: [-0.38], seams: [0.95, -0.38], extra: (mb) => {
          for (const sd of [-1, 1]) mb.box(sd * (hw - 0.28) - 0.03, 0.74, -L / 2 + 0.12, sd * (hw - 0.28) + 0.03, 0.95, -L / 2 + 0.24, TRIM, DETAIL);
          mb.box(-hw + 0.06, 0.94, -L / 2 + 0.02, hw - 0.06, 0.985, -L / 2 + 0.34, WHITE, PAINT, true);
          mb.box(-hw + 0.12, 0.13, L / 2 - 0.2, hw - 0.12, 0.17, L / 2 + 0.1, TRIM, DETAIL);
          for (const sd of [-1, 1]) { mb.box(sd * 0.3 - 0.16, 0.662, 0.9, sd * 0.3 + 0.16, 0.676, 1.4, DARK, DETAIL); mb.tube([sd * 0.3, 0.2, -L / 2 + 0.2], [sd * 0.3, 0.2, -L / 2 - 0.05], 0.055, 0.055, CHROME, DETAIL, 8); }
        }
      });
      case 'van': return car(d, {
        clear: 0.26, belt: 1.05, hood: 1.0, nose: 0.14, cab: [-L / 2 + 0.03, -L / 2 + 0.12, 1.28, 2.02], bev: 0.07, tumble: 0.06, inset: 0.03, lampH: 0.16, rearGlass: false, sideFrom: 0.42, pillars: [0.42], seams: [2.0, 0.42, -0.9], extra: (mb, q) => {
          stripe(mb, hw - 0.035, 1.16, 1.2, -L / 2 + 0.3, 0.3, [0.2, 0.2, 0.22]);
          mb.box(-0.01, 1.1, -L / 2 - 0.005, 0.01, H - 0.15, -L / 2 + 0.03, DARK, DETAIL);
          for (const sd of [-1, 1]) mb.poly([[sd * 0.12, 1.45, -L / 2 + 0.012], [sd * (q.hc - 0.2), 1.45, -L / 2 + 0.012], [sd * (q.hc - 0.2), H - 0.3, -L / 2 + 0.012], [sd * 0.12, H - 0.3, -L / 2 + 0.012]], WHITE, GLASS, [0, 1.5, 0]);
        }
      });
      case 'bus': {
        const pill = []; for (let z = -L / 2 + 1.2; z < L / 2 - 1.2; z += 1.25) pill.push(z);
        return car(d, {
          clear: 0.36, belt: 1.3, hood: 1.3, nose: 0.5, cab: [-L / 2 + 0.03, -L / 2 + 0.1, L / 2 - 0.2, L / 2 - 0.04], bev: 0.1, tumble: 0.03, taper: 0.04, inset: 0.02, pillars: pill, pillarW: 0.05, noDoors: true, lampW: 0.5, lampH: 0.16, tailW: 0.3, extra: (mb, q) => {
            stripe(mb, hw, 0.62, 0.98, -L / 2 + 0.15, L / 2 - 0.15, hex(0x2f8f6a)); stripe(mb, hw, 1.0, 1.04, -L / 2 + 0.15, L / 2 - 0.15, hex(0xe2b93b));
            mb.box(-hw + 0.3, H - 0.42, L / 2 - 0.06, hw - 0.3, H - 0.16, L / 2 - 0.02, [1, 0.72, 0.2], LIGHT);
            for (const z of [L / 2 - 1.7, -0.6]) { mb.box(-hw - 0.006, 0.42, z - 0.5, -hw, 2.5, z + 0.5, TRIM, DETAIL); mb.poly([[-hw - 0.012, 0.9, z - 0.42], [-hw - 0.012, 0.9, z + 0.42], [-hw - 0.012, 2.4, z + 0.42], [-hw - 0.012, 2.4, z - 0.42]], WHITE, GLASS, [0, 1.5, z]); }
            mb.box(-hw + 0.5, H, -2.5, hw - 0.5, H + 0.16, -0.5, [0.75, 0.75, 0.74], DETAIL, true); mb.box(-hw + 0.5, H, 1.0, hw - 0.5, H + 0.16, 2.6, [0.75, 0.75, 0.74], DETAIL, true);
          }
        });
      }
      case 'moped': return moped(d);
      case 'm103': return m103(d);
      case 'trike': return trike(d);
    }
    throw new Error('model ' + type);
  }

  function bikeFront(mb, zAxle, zHead, yBar, wr) {
    for (const sd of [-1, 1]) mb.tube([sd * 0.07, wr, zAxle], [sd * 0.07, yBar - 0.12, zHead], 0.022, 0.026, CHROME, DETAIL, 7);
    mb.tube([0, yBar - 0.22, zHead + 0.03], [0, yBar, zHead - 0.03], 0.035, 0.035, TRIM, DETAIL, 7);
    mb.tube([-0.3, yBar + 0.02, zHead - 0.07], [0.3, yBar + 0.02, zHead - 0.07], 0.018, 0.018, CHROME, DETAIL, 6);
    for (const sd of [-1, 1]) { mb.tube([sd * 0.2, yBar + 0.02, zHead - 0.07], [sd * 0.32, yBar + 0.02, zHead - 0.07], 0.027, 0.027, RUBBER, DETAIL, 6); mb.tube([sd * 0.22, yBar + 0.03, zHead - 0.07], [sd * 0.27, yBar + 0.2, zHead - 0.1], 0.008, 0.008, CHROME, DETAIL, 4); mb.ball(sd * 0.28, yBar + 0.22, zHead - 0.1, 0.05, 0.04, 0.015, TRIM, DETAIL, 6); }
    mb.ball(0, yBar - 0.1, zHead + 0.1, 0.085, 0.085, 0.07, CHROME, DETAIL, 10); mb.ball(0, yBar - 0.1, zHead + 0.135, 0.07, 0.07, 0.045, HEAD, LIGHT, 10);
    // front mudguard
    const R = []; for (let k = 0; k <= 7; k++) { const a = 0.35 + k / 7 * 2.1, y = wr + Math.sin(a) * (wr + 0.035), z = zAxle + Math.cos(a) * (wr + 0.035); R.push([[-0.06, y - 0.02, z], [-0.04, y, z], [0.04, y, z], [0.06, y - 0.02, z]]); }
    mb.rings(R, WHITE, PAINT, { open: true });
  }
  function moped(d) {
    const mb = new MB(), wr = d.wr, zf = d.wb / 2, zr = -d.wb / 2;
    bikeFront(mb, zf, zf - 0.22, 1.0, wr);
    mb.tube([0, 0.86, zf - 0.24], [0, 0.4, 0.12], 0.035, 0.035, WHITE, PAINT, 8);                 // down tube
    mb.tube([0, 0.4, 0.14], [0, 0.36, zr + 0.1], 0.04, 0.04, WHITE, PAINT, 8);
    mb.tube([0, 0.62, 0.05], [0, 0.42, 0.1], 0.03, 0.03, WHITE, PAINT, 6);
    mb.ball(0, 0.62, 0.12, 0.12, 0.1, 0.26, WHITE, PAINT, 12);                                    // tank
    mb.ball(0, 0.7, 0.24, 0.035, 0.02, 0.035, CHROME, DETAIL, 6);
    mb.ball(0, 0.73, -0.3, 0.15, 0.06, 0.36, [0.12, 0.09, 0.07], DETAIL, 12);                     // saddle
    mb.box(-0.09, 0.26, -0.22, 0.09, 0.46, 0.1, [0.35, 0.35, 0.37], DETAIL, true);                // engine
    mb.tube([-0.1, 0.36, -0.05], [0.1, 0.36, -0.05], 0.09, 0.09, CHROME, DETAIL, 10);
    mb.tube([0.1, 0.3, 0.0], [0.12, 0.3, zr - 0.12], 0.035, 0.045, CHROME, DETAIL, 8);            // exhaust
    for (const sd of [-1, 1]) { mb.tube([sd * 0.07, wr, zr], [sd * 0.05, 0.68, -0.2], 0.018, 0.018, CHROME, DETAIL, 6); mb.tube([sd * 0.06, wr, zr], [sd * 0.05, 0.4, -0.1], 0.02, 0.02, TRIM, DETAIL, 6); }
    const R = []; for (let k = 0; k <= 7; k++) { const a = 0.5 + k / 7 * 2.0, y = wr + Math.sin(a) * (wr + 0.035), z = zr + Math.cos(a) * (wr + 0.035); R.push([[-0.07, y - 0.02, z], [-0.045, y, z], [0.045, y, z], [0.07, y - 0.02, z]]); }
    mb.rings(R, WHITE, PAINT, { open: true });
    for (const sd of [-1, 1]) mb.tube([sd * 0.11, 0.76, -0.55], [sd * 0.11, 0.76, -0.9], 0.012, 0.012, CHROME, DETAIL, 5); mb.tube([-0.11, 0.76, -0.9], [0.11, 0.76, -0.9], 0.012, 0.012, CHROME, DETAIL, 5); mb.tube([-0.11, 0.76, -0.7], [0.11, 0.76, -0.7], 0.012, 0.012, CHROME, DETAIL, 5);
    mb.box(-0.05, 0.6, -0.93, 0.05, 0.67, -0.88, TAIL, LIGHT, true); mb.box(-0.09, 0.46, -0.94, 0.09, 0.58, -0.925, PLATE, DETAIL);
    for (const sd of [-1, 1]) mb.tube([sd * 0.09, 0.3, 0.0], [sd * 0.2, 0.3, 0.0], 0.016, 0.016, RUBBER, DETAIL, 5);
    return mb.build();
  }
  // the classic pedal moped of Moroccan streets: pressed-steel spine frame, long flat saddle, pedals, tall spoked wheels
  function m103(d) {
    const mb = new MB(), wr = d.wr, zf = d.wb / 2, zr = -d.wb / 2, ALU = [0.62, 0.63, 0.65], SEAT = [0.07, 0.06, 0.06];
    bikeFront(mb, zf, zf - 0.2, 1.02, wr);
    // spine: steering head down to the engine, then the box section that carries the saddle
    mb.tube([0, 0.9, zf - 0.22], [0, 0.56, 0.02], 0.06, 0.075, WHITE, PAINT, 10);
    mb.ball(0, 0.75, zf - 0.36, 0.085, 0.07, 0.17, WHITE, PAINT, 12);                              // fuel tank blended into the spine
    mb.ball(0, 0.835, zf - 0.34, 0.03, 0.016, 0.03, CHROME, DETAIL, 6);                            // filler cap
    mb.box(-0.075, 0.47, -0.52, 0.075, 0.66, 0.06, WHITE, PAINT, true);                            // body under the saddle
    for (const sd of [-1, 1]) { mb.box(sd * 0.078 - 0.004, 0.5, -0.46, sd * 0.078 + 0.004, 0.63, -0.02, [0.92, 0.92, 0.9], DETAIL); mb.box(sd * 0.083 - 0.003, 0.545, -0.4, sd * 0.083 + 0.003, 0.585, -0.08, WHITE, PAINT); }   // side covers with a colour flash
    mb.box(-0.12, 0.66, -0.66, 0.12, 0.7, 0.02, SEAT, DETAIL, true); mb.ball(0, 0.72, -0.32, 0.125, 0.045, 0.35, SEAT, DETAIL, 12);   // long two-up saddle
    // engine, variator cover, pedals and chain
    mb.tube([-0.07, 0.34, 0.06], [0.07, 0.34, 0.06], 0.085, 0.085, ALU, DETAIL, 10);
    mb.tube([0, 0.34, 0.1], [0, 0.42, 0.3], 0.055, 0.06, ALU, DETAIL, 8);                           // cylinder, finned
    for (let k = 0; k < 4; k++) mb.tube([0, 0.355 + k * 0.02, 0.14 + k * 0.045], [0, 0.36 + k * 0.02, 0.152 + k * 0.045], 0.075, 0.075, [0.5, 0.5, 0.52], DETAIL, 8);
    mb.tube([-0.1, 0.36, -0.12], [-0.075, 0.36, -0.12], 0.12, 0.12, ALU, DETAIL, 14); mb.tube([-0.1, 0.34, 0.06], [-0.1, 0.36, -0.12], 0.03, 0.03, [0.2, 0.2, 0.2], DETAIL, 5);
    mb.tube([-0.13, 0.3, -0.03], [0.13, 0.3, -0.03], 0.014, 0.014, CHROME, DETAIL, 5);
    for (const sd of [-1, 1]) { mb.tube([sd * 0.13, 0.3, -0.03], [sd * 0.13, 0.3 - sd * 0.11, -0.03 + sd * 0.1], 0.012, 0.012, CHROME, DETAIL, 5); mb.box(sd * 0.13 - 0.01, 0.29 - sd * 0.11, -0.07 + sd * 0.1, sd * 0.13 + sd * 0.09 + 0.01, 0.31 - sd * 0.11, 0.01 + sd * 0.1, RUBBER, DETAIL); }
    mb.tube([0.085, 0.3, -0.03], [0.07, wr, zr], 0.012, 0.012, [0.18, 0.18, 0.18], DETAIL, 4);       // chain
    mb.tube([0.1, 0.3, 0.2], [0.11, 0.26, -0.1], 0.022, 0.03, CHROME, DETAIL, 8); mb.tube([0.11, 0.26, -0.1], [0.12, 0.3, zr - 0.08], 0.045, 0.04, CHROME, DETAIL, 8);   // exhaust
    // rear: swing arm, shocks, mudguard, rack, light, plate
    for (const sd of [-1, 1]) { mb.tube([sd * 0.07, wr, zr], [sd * 0.06, 0.4, -0.1], 0.018, 0.018, TRIM, DETAIL, 6); mb.tube([sd * 0.075, wr, zr], [sd * 0.075, 0.64, zr + 0.14], 0.022, 0.022, CHROME, DETAIL, 6); mb.tube([sd * 0.075, wr + 0.06, zr + 0.025], [sd * 0.075, 0.5, zr + 0.1], 0.03, 0.03, [0.15, 0.15, 0.15], DETAIL, 6); }
    const R = []; for (let k = 0; k <= 8; k++) { const a = 0.35 + k / 8 * 2.2, y = wr + Math.sin(a) * (wr + 0.03), z = zr + Math.cos(a) * (wr + 0.03); R.push([[-0.065, y - 0.02, z], [-0.04, y, z], [0.04, y, z], [0.065, y - 0.02, z]]); }
    mb.rings(R, WHITE, PAINT, { open: true });
    for (const sd of [-1, 1]) mb.tube([sd * 0.1, 0.71, -0.62], [sd * 0.1, 0.71, -0.97], 0.011, 0.011, CHROME, DETAIL, 5);
    for (const z of [-0.97, -0.8]) mb.tube([-0.1, 0.71, z], [0.1, 0.71, z], 0.011, 0.011, CHROME, DETAIL, 5);
    for (const sd of [-1, 1]) mb.tube([sd * 0.1, 0.71, -0.95], [sd * 0.07, wr + 0.05, zr], 0.009, 0.009, CHROME, DETAIL, 4);
    mb.box(-0.045, 0.56, -0.99, 0.045, 0.64, -0.94, TAIL, LIGHT, true); mb.box(-0.085, 0.42, -1.0, 0.085, 0.54, -0.985, PLATE, DETAIL);
    mb.tube([0, 0.3, -0.2], [0.02, 0.05, -0.28], 0.012, 0.012, [0.2, 0.2, 0.2], DETAIL, 4);            // centre stand
    return mb.build();
  }
  function trike(d) {
    const mb = new MB(), wr = d.wr, zf = d.wb / 2, hw = d.W / 2;
    bikeFront(mb, zf, zf - 0.22, 1.05, wr);
    mb.tube([0, 0.9, zf - 0.24], [0, 0.42, 0.42], 0.04, 0.04, WHITE, PAINT, 8); mb.tube([0, 0.42, 0.44], [0, 0.4, 0.0], 0.045, 0.045, WHITE, PAINT, 8);
    mb.ball(0, 0.64, 0.5, 0.13, 0.1, 0.25, WHITE, PAINT, 12); mb.ball(0, 0.76, 0.2, 0.17, 0.06, 0.3, [0.12, 0.09, 0.07], DETAIL, 12);
    mb.box(-0.1, 0.26, 0.15, 0.1, 0.48, 0.5, [0.35, 0.35, 0.37], DETAIL, true); mb.tube([0.11, 0.3, 0.4], [0.14, 0.3, -0.3], 0.035, 0.045, CHROME, DETAIL, 8);
    // cargo box
    const y0 = 0.42, y1 = 0.98, z0 = -1.5, z1 = -0.02;
    mb.box(-hw, y0 - 0.06, z0, hw, y0, z1, TRIM, DETAIL);
    mb.box(-hw, y0, z0, -hw + 0.045, y1, z1, WHITE, PAINT, true); mb.box(hw - 0.045, y0, z0, hw, y1, z1, WHITE, PAINT, true); mb.box(-hw, y0, z0, hw, y1, z0 + 0.045, WHITE, PAINT, true); mb.box(-hw, y0, z1 - 0.045, hw, y1 + 0.25, z1, WHITE, PAINT, true);
    for (const sd of [-1, 1]) { mb.box(sd * hw - 0.012, y1 - 0.05, z0, sd * hw + 0.012, y1 + 0.012, z1, CHROME, DETAIL); for (const z of [z0 + 0.4, z0 + 0.9]) mb.box(sd * hw - 0.01, y0, z - 0.02, sd * hw + 0.01, y1, z + 0.02, [0.8, 0.8, 0.8], DETAIL); }
    mb.box(-hw + 0.05, y0, z0 + 0.05, hw - 0.05, y0 + 0.03, z1 - 0.05, [0.3, 0.25, 0.2], DETAIL);
    mb.box(-0.52, y0 + 0.03, -1.35, -0.02, y0 + 0.42, -0.85, hex(0x9a7a4a), DETAIL); mb.box(0.04, y0 + 0.03, -1.2, 0.56, y0 + 0.5, -0.6, hex(0x8a6a3e), DETAIL);
    let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 14; k++) mb.ball(-0.45 + rnd() * 0.9, y0 + 0.5 + rnd() * 0.12, -0.5 + rnd() * 0.3 - (k % 2) * 0.55, 0.075, 0.075, 0.075, [0.98, 0.52, 0.08], DETAIL, 7);
    for (const sd of [-1, 1]) { mb.box(sd * 0.45 - 0.07, 0.56, z0 - 0.012, sd * 0.45 + 0.07, 0.66, z0 + 0.01, TAIL, LIGHT); const R = []; for (let k = 0; k <= 6; k++) { const a = 0.3 + k / 6 * 2.5, y = wr + Math.sin(a) * (wr + 0.04), z = -d.wb / 2 + 0.2 + Math.cos(a) * (wr + 0.04), x = sd * (hw - 0.1); R.push([[x - 0.09, y, z], [x + 0.09, y, z]]); } mb.rings(R, TRIM, DETAIL, { open: true }); }
    mb.box(-0.14, 0.5, z0 - 0.014, 0.14, 0.62, z0, PLATE, DETAIL);
    return mb.build();
  }

  // ---------------------------------------------------------------- wheel (unit: radius 1, width 1 along x)
  CM.wheel = function () {
    const mb = new MB(), n = 22, prof = [[-0.5, 0.6, 0], [-0.5, 0.86, 0], [-0.42, 0.97, 0], [-0.2, 1, 0], [0.2, 1, 0], [0.42, 0.97, 0], [0.5, 0.86, 0], [0.5, 0.6, 0]];
    const R = []; for (let k = 0; k < n; k++) { const a = k / n * 6.2832; R.push(prof.map(q => [q[0], Math.cos(a) * q[1], Math.sin(a) * q[1]])); } R.push(R[0]);
    // rings() expects loops; here each "ring" is a profile, so build strips by hand
    for (let k = 0; k < n; k++) { const A = R[k], B = R[k + 1]; for (let j = 0; j < prof.length - 1; j++) { const i0 = mb.v(...A[j], RUBBER), i1 = mb.v(...A[j + 1], RUBBER), i2 = mb.v(...B[j + 1], RUBBER), i3 = mb.v(...B[j], RUBBER); const cx = (A[j][0] + A[j + 1][0]) / 2, r = 0.5; mb.tri(i0, i1, i2, DETAIL, cx * 0.2, (A[j][1] + B[j][1]) * 0.5 * r, (A[j][2] + B[j][2]) * 0.5 * r); mb.tri(i0, i2, i3, DETAIL, cx * 0.2, (A[j][1] + B[j][1]) * 0.5 * r, (A[j][2] + B[j][2]) * 0.5 * r); } }
    for (const sd of [-1, 1]) {
      const x = sd * 0.5, xi = sd * 0.34, RIM = [0.8, 0.81, 0.84], DISH = [0.2, 0.2, 0.22];
      // rim lip, dish, hub
      const circ = (r, xx) => { const o = []; for (let k = 0; k < n; k++) { const a = k / n * 6.2832; o.push([xx, Math.cos(a) * r, Math.sin(a) * r]); } return o; };
      mb.rings([circ(0.62, x), circ(0.56, sd * 0.47), circ(0.52, xi)], RIM, DETAIL, {});
      const c0 = mb.v(xi, 0, 0, DISH), cc = circ(0.53, xi).map(q => mb.v(q[0], q[1], q[2], DISH)); for (let k = 0; k < n; k++) mb.tri(c0, cc[k], cc[(k + 1) % n], DETAIL, 0, 0, 0);
      for (let k = 0; k < 5; k++) { const a = k / 5 * 6.2832, ca = Math.cos(a), sa = Math.sin(a), w = 0.075; const P = (r, t, xx) => [xx, ca * r - sa * t, sa * r + ca * t]; mb.poly([P(0.1, -w, sd * 0.46), P(0.56, -w * 0.8, sd * 0.47), P(0.56, w * 0.8, sd * 0.47), P(0.1, w, sd * 0.46)], RIM, DETAIL, [0, 0, 0]); }
      mb.rings([circ(0.17, sd * 0.36), circ(0.15, sd * 0.49)], RIM, DETAIL, { cap1: true });
    }
    return mb.build();
  };

  // ---------------------------------------------------------------- materials
  CM.initMaterials = function (renderer) {
    // a tiny painted sky to reflect in paint and glass
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const c = cv.getContext('2d');
    const g = c.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#5f8fd0'); g.addColorStop(0.4, '#a9c6e6'); g.addColorStop(0.495, '#f3e6cf'); g.addColorStop(0.505, '#8a6f58'); g.addColorStop(0.62, '#6a5546'); g.addColorStop(1, '#3a302a');
    c.fillStyle = g; c.fillRect(0, 0, 256, 128);
    const sun = c.createRadialGradient(70, 34, 0, 70, 34, 26); sun.addColorStop(0, 'rgba(255,250,235,1)'); sun.addColorStop(0.25, 'rgba(255,244,214,.75)'); sun.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = sun; c.fillRect(0, 0, 256, 128);
    c.fillStyle = 'rgba(190,120,90,.8)'; for (let k = 0; k < 26; k++) { const w = 6 + (k * 37 % 13), h = 3 + (k * 53 % 9); c.fillRect(k * 10, 64 - h, w, h); }
    const tex = new THREE.CanvasTexture(cv); tex.mapping = THREE.EquirectangularReflectionMapping;
    let env = null; try { const pm = new THREE.PMREMGenerator(renderer); env = pm.fromEquirectangular(tex).texture; pm.dispose(); } catch (e) { env = null; }
    tex.dispose(); CM.env = env;
    CM.glass = new THREE.MeshStandardMaterial({ color: 0x0c1116, metalness: 0.95, roughness: 0.06, envMap: env, envMapIntensity: 1.5 });
    CM.detail = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.35, roughness: 0.42, envMap: env, envMapIntensity: 0.8 });
    CM.light = new THREE.MeshBasicMaterial({ vertexColors: true });
    CM.burnt = new THREE.MeshStandardMaterial({ color: 0x15120f, metalness: 0.2, roughness: 0.95 });
    CM.paints = {};
  };
  CM.paint = function (rgb) {
    const key = rgb.map(v => Math.round(v * 255)).join(',');
    let m = CM.paints[key];
    if (!m) {
      const o = { color: new THREE.Color(rgb[0], rgb[1], rgb[2]), metalness: 0.3, roughness: 0.36, envMap: CM.env, envMapIntensity: 0.85 };
      m = THREE.MeshPhysicalMaterial ? new THREE.MeshPhysicalMaterial(Object.assign(o, { clearcoat: 1, clearcoatRoughness: 0.06 })) : new THREE.MeshStandardMaterial(o);
      CM.paints[key] = m;
    }
    return m;
  };
  CM.materials = paint => [CM.paint(paint), CM.glass, CM.detail, CM.light];
  CM.wreckMats = () => [CM.burnt, CM.burnt, CM.burnt, CM.burnt];
  CM.geometry = function (type) { const t = type === 'gang' ? 'gang' : type; return CM.cache[t] || (CM.cache[t] = build(t)); };
  // dim reflections at night
  CM.setNight = function (n) {
    const k = 0.85 * (1 - n * 0.82); if (Math.abs(k - CM._k) < 0.01) return; CM._k = k;
    CM.glass.envMapIntensity = 1.5 * k; CM.detail.envMapIntensity = 0.8 * k; for (const key in CM.paints) CM.paints[key].envMapIntensity = k;
  };
})(window.G);
