'use strict';
// ZENQA — realistic vegetation: textured bark, alpha-cut palm fronds and leaf clusters.
(function (G) {
  const R = { frond: [0.006, 0.506, 0.494, 0.994], leaf: [0.506, 0.506, 0.994, 0.994], bark: [0.01, 0.01, 0.49, 0.49], dense: [0.52, 0.02, 0.98, 0.48] };
  function atlas() {
    const S = 1024, H = S / 2, cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d');
    let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    // frond (top-left): rachis along x with leaflets
    c.lineCap = 'round';
    for (let pass = 0; pass < 2; pass++) for (let k = 0; k < 74; k++) {
      const t = k / 73, x = 14 + t * (H - 34), env = Math.pow(Math.sin(Math.PI * (0.1 + 0.9 * t)), 0.55), len = (H * 0.46) * env * (0.86 + rnd() * 0.14), g = 150 + rnd() * 95 | 0;
      for (const sd of [-1, 1]) { c.strokeStyle = pass ? `rgba(${g * 0.86 | 0},${g},${g * 0.7 | 0},1)` : 'rgba(60,80,40,1)'; c.lineWidth = pass ? 4.2 : 6.5; c.beginPath(); c.moveTo(x, H / 2); c.quadraticCurveTo(x + len * 0.25, H / 2 + sd * len * 0.6, x + len * 0.5 + rnd() * 6, H / 2 + sd * len); c.stroke(); }
    }
    c.strokeStyle = '#c9c79a'; c.lineWidth = 5; c.beginPath(); c.moveTo(4, H / 2); c.lineTo(H - 16, H / 2); c.stroke();
    // leaf cluster (top-right)
    for (let k = 0; k < 520; k++) {
      const a = rnd() * 6.283, rr = Math.sqrt(rnd()) * (H * 0.47), x = H + H / 2 + Math.cos(a) * rr, y = H / 2 + Math.sin(a) * rr, g = 120 + rnd() * 135 | 0, l = 13 + rnd() * 12, rot = rnd() * 3.14;
      c.fillStyle = `rgb(${g * 0.9 | 0},${g},${g * 0.82 | 0})`; c.beginPath(); c.ellipse(x, y, l, l * 0.42, rot, 0, 6.283); c.fill();
      c.strokeStyle = 'rgba(40,50,30,.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - Math.cos(rot) * l, y - Math.sin(rot) * l); c.lineTo(x + Math.cos(rot) * l, y + Math.sin(rot) * l); c.stroke();
    }
    // bark (bottom-left): ringed palm bark
    c.fillStyle = '#9a9a9a'; c.fillRect(0, H, H, H);
    for (let y = H; y < S; y += 22) { c.fillStyle = 'rgba(40,40,40,.55)'; c.fillRect(0, y, H, 5); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(0, y + 5, H, 4); for (let x = 0; x < H; x += 26) { c.fillStyle = 'rgba(30,30,30,.4)'; c.beginPath(); c.moveTo(x + ((y / 22) % 2) * 13, y + 22); c.lineTo(x + 13 + ((y / 22) % 2) * 13, y + 6); c.lineTo(x + 16 + ((y / 22) % 2) * 13, y + 22); c.fill(); } }
    for (let k = 0; k < 900; k++) { c.fillStyle = `rgba(${rnd() < 0.5 ? 0 : 255},${rnd() < 0.5 ? 0 : 255},0,${rnd() * 0.07})`; c.fillRect(rnd() * H, H + rnd() * H, 2 + rnd() * 3, 6 + rnd() * 14); }
    // dense foliage (bottom-right): opaque
    c.fillStyle = '#5a6a52'; c.fillRect(H, H, H, H);
    for (let k = 0; k < 1500; k++) { const x = H + rnd() * H, y = H + rnd() * H, g = 70 + rnd() * 160 | 0, l = 8 + rnd() * 10; c.fillStyle = `rgb(${g * 0.88 | 0},${g},${g * 0.8 | 0})`; c.beginPath(); c.ellipse(x, y, l, l * 0.45, rnd() * 3.14, 0, 6.283); c.fill(); }
    const t = new THREE.CanvasTexture(cv); t.anisotropy = 4; return t;
  }
  class TB {
    constructor() { this.p = []; this.n = []; this.c = []; this.u = []; }
    vert(q, nrm, col, uv) { this.p.push(q[0], q[1], q[2]); this.n.push(nrm[0], nrm[1], nrm[2]); this.c.push(col[0], col[1], col[2]); this.u.push(uv[0], uv[1]); }
    quad(a, b, c, d, n, col, reg, uvs) {
      const [u0, v0, u1, v1] = reg, U = uvs || [[0, 0], [1, 0], [1, 1], [0, 1]], m = q => [u0 + (u1 - u0) * q[0], v0 + (v1 - v0) * q[1]];
      const N = k => Array.isArray(n[0]) ? n[k] : n, C = k => Array.isArray(col[0]) ? col[k] : col;
      const P = [a, b, c, d]; for (const k of [0, 1, 2, 0, 2, 3]) this.vert(P[k], N(k), C(k), m(U[k]));
    }
    tube(pts, radii, sides, col, reg) {
      for (let s = 0; s < pts.length - 1; s++) for (let k = 0; k < sides; k++) {
        const a0 = k / sides * 6.2832, a1 = (k + 1) / sides * 6.2832, P = (i, a) => [pts[i][0] + Math.cos(a) * radii[i], pts[i][1], pts[i][2] + Math.sin(a) * radii[i]], N = a => [Math.cos(a), 0.15, Math.sin(a)];
        this.quad(P(s, a0), P(s, a1), P(s + 1, a1), P(s + 1, a0), [N(a0), N(a1), N(a1), N(a0)], col, reg, [[k / sides, 0], [(k + 1) / sides, 0], [(k + 1) / sides, 1], [k / sides, 1]]);
      }
    }
    blob(cx, cy, cz, rx, ry, rz, col, seg) {
      const rn = 5; for (let j = 0; j < rn; j++) for (let k = 0; k < seg; k++) {
        const P = (jj, kk) => { const ph = jj / rn * Math.PI, a = kk / seg * 6.2832, s = Math.sin(ph); return [[cx + Math.cos(a) * s * rx, cy + Math.cos(ph) * ry, cz + Math.sin(a) * s * rz], [Math.cos(a) * s, Math.cos(ph), Math.sin(a) * s]]; };
        const a = P(j, k), b = P(j, k + 1), c = P(j + 1, k + 1), d = P(j + 1, k);
        this.quad(a[0], b[0], c[0], d[0], [a[1], b[1], c[1], d[1]], col, R.dense, [[k / seg, j / rn], [(k + 1) / seg, j / rn], [(k + 1) / seg, (j + 1) / rn], [k / seg, (j + 1) / rn]]);
      }
    }
    // leaf cards scattered on an ellipsoid shell, facing outward
    cards(cx, cy, cz, rx, ry, rz, n, size, rnd, shade) {
      for (let k = 0; k < n; k++) {
        const y = 1 - (k + 0.5) / n * 1.75, r = Math.sqrt(Math.max(0, 1 - y * y)), a = k * 2.39996 + rnd() * 0.5, nx = Math.cos(a) * r, nz = Math.sin(a) * r, ny = y;
        const px = cx + nx * rx, py = cy + ny * ry, pz = cz + nz * rz, s = size * (0.75 + rnd() * 0.5) / 2;
        let ux = -nz, uz = nx, ul = Math.hypot(ux, uz) || 1; ux /= ul; uz /= ul; if (ul < 0.01) { ux = 1; uz = 0; }
        const vx = ny * uz, vy = nz * ux - nx * uz, vz = -ny * ux, ro = rnd() * 6.28, cr = Math.cos(ro), sr = Math.sin(ro);
        const ax = (ux * cr + vx * sr) * s, ay = (vy * sr) * s, az = (uz * cr + vz * sr) * s, bx = (-ux * sr + vx * cr) * s, by = (vy * cr) * s, bz = (-uz * sr + vz * cr) * s;
        const tl = 0.3, ox = nx * tl * s, oy = ny * tl * s, oz = nz * tl * s, g = (shade || 1) * (0.72 + 0.28 * (ny * 0.5 + 0.5)) * (0.9 + rnd() * 0.2), col = [g, g, g], N = [nx * 0.8, ny * 0.8 + 0.35, nz * 0.8];
        this.quad([px - ax - bx + ox, py - ay - by + oy, pz - az - bz + oz], [px + ax - bx + ox, py + ay - by + oy, pz + az - bz + oz], [px + ax + bx - ox * 0.5, py + ay + by, pz + az + bz - oz * 0.5], [px - ax + bx - ox * 0.5, py - ay + by, pz - az + bz - oz * 0.5], N, col, R.leaf);
      }
    }
    build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); return g; }
  }
  G.buildTreeAssets = function () {
    const tex = atlas();
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, map: tex, alphaTest: 0.45 });
    const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.45, side: THREE.DoubleSide });
    let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const BARK = [0.62, 0.5, 0.38], WOOD = [0.5, 0.4, 0.32];
    // ---- date palm
    const pb = new TB(), Hh = 8.5, tp = [], tr = [];
    for (let k = 0; k <= 7; k++) { const t = k / 7; tp.push([0.55 * t * t, Hh * t, 0]); tr.push(k === 0 ? 0.42 : 0.3 - t * 0.09 + (k === 7 ? 0.1 : 0)); }
    pb.tube(tp, tr, 8, BARK, R.bark);
    pb.tube([[0.55, Hh, 0], [0.55, Hh + 0.45, 0], [0.55, Hh + 0.8, 0]], [0.3, 0.36, 0.08], 7, [0.5, 0.42, 0.26], R.bark);
    const top = [0.55, Hh + 0.5, 0];
    for (let f = 0; f < 22; f++) {
      const ring = f % 3, az = f / 22 * 6.2832 + rnd() * 0.25, el0 = [1.05, 0.55, 0.08][ring] + (rnd() - 0.5) * 0.2, L = [3.6, 4.4, 4.2][ring] * (0.9 + rnd() * 0.2), droop = [1.5, 1.7, 1.5][ring];
      const ca = Math.cos(az), sa = Math.sin(az), px = -sa, pz = ca, seg = 6, W = 0.95;
      let p = [top[0] + ca * 0.15, top[1], top[2] + sa * 0.15], prev = null;
      const g0 = ring === 2 ? [0.5, 0.56, 0.3] : ring === 1 ? [0.42, 0.6, 0.3] : [0.5, 0.7, 0.36];
      for (let s = 0; s <= seg; s++) {
        const t = s / seg, el = el0 - t * t * droop, d = [ca * Math.cos(el), Math.sin(el), sa * Math.cos(el)];
        const hw = W * Math.pow(Math.sin(Math.PI * (0.08 + 0.92 * t)), 0.5) + 0.05, lift = hw * 0.32;
        const cur = { c: p.slice(), l: [p[0] + px * hw, p[1] + lift, p[2] + pz * hw], r: [p[0] - px * hw, p[1] + lift, p[2] - pz * hw], t, n: [ca * 0.35 - d[0] * 0.2, 1, sa * 0.35 - d[2] * 0.2] };
        if (prev) { const sh = 0.8 + 0.2 * t, col = [g0[0] * sh, g0[1] * sh, g0[2] * sh];
          pb.quad(prev.c, cur.c, cur.l, prev.l, [prev.n, cur.n, cur.n, prev.n], col, R.frond, [[prev.t, 0.5], [cur.t, 0.5], [cur.t, 1], [prev.t, 1]]);
          pb.quad(prev.c, cur.c, cur.r, prev.r, [prev.n, cur.n, cur.n, prev.n], col, R.frond, [[prev.t, 0.5], [cur.t, 0.5], [cur.t, 0], [prev.t, 0]]); }
        prev = cur; p = [p[0] + d[0] * L / seg, p[1] + d[1] * L / seg, p[2] + d[2] * L / seg];
      }
    }
    for (let k = 0; k < 3; k++) { const a = k * 2.1 + 0.4; pb.blob(top[0] + Math.cos(a) * 0.45, top[1] - 0.45, top[2] + Math.sin(a) * 0.45, 0.2, 0.34, 0.2, [1.5, 0.75, 0.2], 5); }
    // ---- broadleaf tree (olive / orange): white foliage, tinted per instance
    const tb = new TB();
    tb.tube([[0, 0, 0], [0.06, 1.0, 0.03], [0.02, 1.9, -0.04]], [0.26, 0.19, 0.16], 7, WOOD, R.bark);
    for (const b of [[1.0, 3.0, 0.3], [-0.8, 3.1, 0.6], [-0.1, 3.2, -0.95], [0.2, 3.6, 0.1]]) tb.tube([[0.02, 1.8, -0.04], [b[0] * 0.55, 2.5, b[2] * 0.55], b], [0.14, 0.1, 0.04], 5, WOOD, R.bark);
    tb.blob(0, 3.2, 0, 1.45, 1.1, 1.45, [0.5, 0.5, 0.5], 8);
    tb.cards(0, 3.25, 0, 1.75, 1.3, 1.75, 30, 2.0, rnd, 1); tb.cards(0, 3.1, 0, 1.2, 0.95, 1.2, 10, 1.7, rnd, 0.8);
    // ---- cypress
    const cb = new TB(), CG = [0.36, 0.56, 0.38];
    cb.tube([[0, 0, 0], [0, 0.9, 0]], [0.17, 0.15], 6, WOOD, R.bark);
    cb.tube([[0, 0.6, 0], [0, 1.6, 0], [0, 3.6, 0], [0, 6.2, 0], [0, 8.3, 0]], [0.45, 0.95, 0.9, 0.55, 0.03], 9, CG, R.dense);
    for (let k = 0; k < 26; k++) { const y = 1.0 + rnd() * 6.4, rr = (y < 1.6 ? 0.9 : 0.98 - (y - 1.6) / 6.7 * 0.9), a = rnd() * 6.28; cb.cards(Math.cos(a) * rr * 0.7, y, Math.sin(a) * rr * 0.7, 0.3, 0.5, 0.3, 2, 0.95, rnd, 0.62); }
    for (let k = 0; k < cb.c.length; k += 3) if (cb.c[k] === cb.c[k + 1] && cb.c[k] < 0.9) { const g = cb.c[k]; cb.c[k] = g * 0.62; cb.c[k + 1] = g * 0.95; cb.c[k + 2] = g * 0.66; }
    // ---- bush
    const bb = new TB(); bb.blob(0, 0.42, 0, 0.78, 0.5, 0.78, [0.5, 0.5, 0.5], 7); bb.cards(0, 0.45, 0, 0.95, 0.62, 0.95, 16, 1.0, rnd, 1);
    return { mat, depth, palm: pb.build(), tree: tb.build(), cypress: cb.build(), bush: bb.build() };
  };
})(window.G);
