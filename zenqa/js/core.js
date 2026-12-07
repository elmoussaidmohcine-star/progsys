'use strict';
// ZENQA — core helpers: namespace, math, RNG, geometry builder.
(function (root) {
  const G = root.G = root.G || {};
  G.CELL = 20;            // metres per map cell
  G.N = 72;               // cells per side
  G.HALF = G.N * G.CELL / 2;

  // ---------- math ----------
  G.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  G.lerp = (a, b, t) => a + (b - a) * t;
  G.damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  G.wrapAng = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
  G.angDiff = (a, b) => G.wrapAng(b - a);
  G.smooth = t => t * t * (3 - 2 * t);
  G.dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);

  // deterministic RNG (mulberry32)
  G.rng = function (seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  // stateless hash → [0,1)
  G.hash = function (i, j, k) {
    let h = (i * 374761393 + j * 668265263 + (k || 0) * 2147483647) | 0;
    h = (h ^ (h >>> 13)) * 1274126177 | 0;
    h = h ^ (h >>> 16);
    return (h >>> 0) / 4294967296;
  };

  // directions: 0=N(-z) 1=E(+x) 2=S(+z) 3=W(-x)
  G.DX = [0, 1, 0, -1];
  G.DZ = [-1, 0, 1, 0];
  G.DIR_ANG = [Math.PI, Math.PI / 2, 0, -Math.PI / 2];   // heading angle (forward = sin,cos)
  G.cellX = i => (i - G.N / 2) * G.CELL + G.CELL / 2;
  G.cellZ = j => (j - G.N / 2) * G.CELL + G.CELL / 2;
  G.toCell = v => Math.floor((v + G.HALF) / G.CELL);

  // colour helpers -------------------------------------------------------
  G.hex = function (h) { return [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255]; };
  G.mul = (c, f) => [c[0] * f, c[1] * f, c[2] * f];
  G.mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  G.jitter = function (c, amt, r) { const f = 1 + (r - 0.5) * 2 * amt; return [c[0] * f, c[1] * f, c[2] * f]; };

  // ---------- geometry builder ----------
  // Accumulates flat-shaded, vertex-coloured triangles. Optional UVs.
  class GB {
    constructor(useUV) {
      this.pos = []; this.nor = []; this.col = []; this.uv = []; this.idx = [];
      this.n = 0; this.useUV = !!useUV; this.m = null; this.botShade = 1;
    }
    setM(m) { this.m = m; return this; }
    _v(p, nx, ny, nz, c, u, v) {
      this.pos.push(p[0], p[1], p[2]); this.nor.push(nx, ny, nz); this.col.push(c[0], c[1], c[2]);
      if (this.useUV) this.uv.push(u || 0, v || 0);
      return this.n++;
    }
    _tp(p) {
      if (!this.m) return p;
      const e = this.m.elements, x = p[0], y = p[1], z = p[2];
      return [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]];
    }
    // quad a,b,c,d counter-clockwise seen from the front. c may be colour or [ca,cb,cc,cd].
    quad(a, b, c, d, col, uvs, hint) {
      a = this._tp(a); b = this._tp(b); c = this._tp(c); d = this._tp(d);
      let ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      let vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
      if (Math.abs(ux) + Math.abs(uy) + Math.abs(uz) < 1e-9) { ux = c[0] - b[0]; uy = c[1] - b[1]; uz = c[2] - b[2]; }
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      let flip = false;
      if (hint && (nx * hint[0] + ny * hint[1] + nz * hint[2]) < 0) { flip = true; nx = -nx; ny = -ny; nz = -nz; }
      const per = Array.isArray(col[0]);
      const ca = per ? col[0] : col, cb = per ? col[1] : col, cc = per ? col[2] : col, cd = per ? col[3] : col;
      const u = uvs || [0, 0, 1, 0, 1, 1, 0, 1];
      const i0 = this._v(a, nx, ny, nz, ca, u[0], u[1]);
      const i1 = this._v(b, nx, ny, nz, cb, u[2], u[3]);
      const i2 = this._v(c, nx, ny, nz, cc, u[4], u[5]);
      const i3 = this._v(d, nx, ny, nz, cd, u[6], u[7]);
      if (flip) this.idx.push(i0, i2, i1, i0, i3, i2); else this.idx.push(i0, i1, i2, i0, i2, i3);
    }
    tri(a, b, c, col, hint) {
      a = this._tp(a); b = this._tp(b); c = this._tp(c);
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      let flip = false;
      if (hint && (nx * hint[0] + ny * hint[1] + nz * hint[2]) < 0) { flip = true; nx = -nx; ny = -ny; nz = -nz; }
      const i0 = this._v(a, nx, ny, nz, col), i1 = this._v(b, nx, ny, nz, col), i2 = this._v(c, nx, ny, nz, col);
      if (flip) this.idx.push(i0, i2, i1); else this.idx.push(i0, i1, i2);
    }
    // axis-aligned box. o: {top:false,bottom:false,sides:'nesw', colTop, uvW, uvH (tile size in m), shade:true}
    box(x0, y0, z0, x1, y1, z1, col, o) {
      o = o || {};
      const sides = o.sides || 'nesw';
      const tw = o.uvW || 1, th = o.uvH || 1;
      const bs = o.botShade !== undefined ? o.botShade : this.botShade;
      const cb = bs !== 1 ? G.mul(col, bs) : col;
      const cs = [cb, cb, col, col];
      const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
      const uvx = [0, 0, dx / tw, 0, dx / tw, dy / th, 0, dy / th];
      const uvz = [0, 0, dz / tw, 0, dz / tw, dy / th, 0, dy / th];
      if (sides.indexOf('e') >= 0) this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], cs, uvz);
      if (sides.indexOf('w') >= 0) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], cs, uvz);
      if (sides.indexOf('s') >= 0) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], cs, uvx);
      if (sides.indexOf('n') >= 0) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], cs, uvx);
      if (o.top !== false) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], o.colTop || col, [0, 0, dx / tw, 0, dx / tw, dz / tw, 0, dz / tw]);
      if (o.bottom) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], cb);
    }
    // box centred at (cx,cz) on y0..y1
    cbox(cx, y0, cz, w, h, d, col, o) { this.box(cx - w / 2, y0, cz - d / 2, cx + w / 2, y0 + h, cz + d / 2, col, o); }
    // vertical prism / frustum with n sides (r0 bottom radius, r1 top radius)
    cyl(cx, y0, cz, r0, r1, h, n, col, o) {
      o = o || {};
      const a0 = o.rot || 0;
      for (let k = 0; k < n; k++) {
        const a = a0 + k / n * Math.PI * 2, b = a0 + (k + 1) / n * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
        const p0 = [cx + ca * r0, y0, cz + sa * r0], p1 = [cx + cb * r0, y0, cz + sb * r0];
        const p2 = [cx + cb * r1, y0 + h, cz + sb * r1], p3 = [cx + ca * r1, y0 + h, cz + sa * r1];
        const hint = [ca + cb, 0.0001, sa + sb];
        if (r1 < 1e-6) this.tri(p0, p1, [cx, y0 + h, cz], col, hint);
        else this.quad(p0, p1, p2, p3, col, null, hint);
        if (o.cap !== false && r1 > 1e-6) this.tri([cx, y0 + h, cz], p3, p2, o.colTop || col, [0, 1, 0]);
        if (o.capBottom) this.tri([cx, y0, cz], p0, p1, col, [0, -1, 0]);
      }
    }
    // horizontal cylinder along x (for wheels etc.)
    cylX(cx, cy, cz, r, w, n, col, colCap) {
      for (let k = 0; k < n; k++) {
        const a = k / n * Math.PI * 2, b = (k + 1) / n * Math.PI * 2;
        const ya = cy + Math.cos(a) * r, za = cz + Math.sin(a) * r, yb = cy + Math.cos(b) * r, zb = cz + Math.sin(b) * r;
        this.quad([cx - w / 2, ya, za], [cx + w / 2, ya, za], [cx + w / 2, yb, zb], [cx - w / 2, yb, zb], col, null, [0, Math.cos(a) + Math.cos(b), Math.sin(a) + Math.sin(b)]);
        this.tri([cx + w / 2, cy, cz], [cx + w / 2, ya, za], [cx + w / 2, yb, zb], colCap || col, [1, 0, 0]);
        this.tri([cx - w / 2, cy, cz], [cx - w / 2, ya, za], [cx - w / 2, yb, zb], colCap || col, [-1, 0, 0]);
      }
    }
    // 4-sided pyramid roof on a rectangle
    pyramid(x0, y0, z0, x1, z1, h, col) {
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, t = [cx, y0 + h, cz];
      this.tri([x0, y0, z1], [x1, y0, z1], t, col, [0, 1, 1]);
      this.tri([x1, y0, z1], [x1, y0, z0], t, col, [1, 1, 0]);
      this.tri([x1, y0, z0], [x0, y0, z0], t, col, [0, 1, -1]);
      this.tri([x0, y0, z0], [x0, y0, z1], t, col, [-1, 1, 0]);
    }
    // gable roof, ridge along x if alongX
    gable(x0, y0, z0, x1, z1, h, col, alongX, colEnd) {
      if (alongX) {
        const cz = (z0 + z1) / 2;
        this.quad([x0, y0, z1], [x1, y0, z1], [x1, y0 + h, cz], [x0, y0 + h, cz], col, null, [0, 1, 1]);
        this.quad([x1, y0, z0], [x0, y0, z0], [x0, y0 + h, cz], [x1, y0 + h, cz], col, null, [0, 1, -1]);
        this.tri([x0, y0, z0], [x0, y0, z1], [x0, y0 + h, cz], colEnd || col, [-1, 0, 0]);
        this.tri([x1, y0, z1], [x1, y0, z0], [x1, y0 + h, cz], colEnd || col, [1, 0, 0]);
      } else {
        const cx = (x0 + x1) / 2;
        this.quad([x1, y0, z1], [x1, y0, z0], [cx, y0 + h, z0], [cx, y0 + h, z1], col, null, [1, 1, 0]);
        this.quad([x0, y0, z0], [x0, y0, z1], [cx, y0 + h, z1], [cx, y0 + h, z0], col, null, [-1, 1, 0]);
        this.tri([x0, y0, z1], [x1, y0, z1], [cx, y0 + h, z1], colEnd || col, [0, 0, 1]);
        this.tri([x1, y0, z0], [x0, y0, z0], [cx, y0 + h, z0], colEnd || col, [0, 0, -1]);
      }
    }
    // low-poly sphere / dome (lat-long). hemi=true gives upper half only
    sphere(cx, cy, cz, r, seg, rings, col, hemi, sy) {
      sy = sy || 1;
      const r0 = hemi ? 0 : -rings;
      for (let a = r0; a < rings; a++) {
        const p0 = a / rings * Math.PI / 2, p1 = (a + 1) / rings * Math.PI / 2;
        for (let b = 0; b < seg; b++) {
          const t0 = b / seg * Math.PI * 2, t1 = (b + 1) / seg * Math.PI * 2;
          const P = (p, t) => [cx + Math.cos(p) * Math.cos(t) * r, cy + Math.sin(p) * r * sy, cz + Math.cos(p) * Math.sin(t) * r];
          const hint = [Math.cos((p0 + p1) / 2) * Math.cos((t0 + t1) / 2), Math.sin((p0 + p1) / 2) + 0.0001, Math.cos((p0 + p1) / 2) * Math.sin((t0 + t1) / 2)];
          if (a === rings - 1) this.tri(P(p0, t0), P(p0, t1), P(p1, t0), col, hint);
          else if (a === -rings) this.tri(P(p1, t0), P(p1, t1), P(p0, t0), col, hint);
          else this.quad(P(p0, t0), P(p0, t1), P(p1, t1), P(p1, t0), col, null, hint);
        }
      }
    }
    // extrude a (z,y) profile across x in [-hw, hw]. pts go around the outline.
    extrude(pts, hw, col, colSide, x0) {
      x0 = x0 || 0;
      let cy = 0, cz = 0; for (const p of pts) { cz += p[0]; cy += p[1]; } cz /= pts.length; cy /= pts.length;
      const n = pts.length;
      for (let k = 0; k < n; k++) {
        const a = pts[k], b = pts[(k + 1) % n];
        const hint = [0, (a[1] + b[1]) / 2 - cy, (a[0] + b[0]) / 2 - cz];
        // outward hint: use edge normal in the profile plane instead of centroid for concave-safe result
        const ez = b[0] - a[0], ey = b[1] - a[1];
        let nz = ey, ny = -ez; if (nz * hint[2] + ny * hint[1] < 0) { nz = -nz; ny = -ny; }
        const c = (a[2] || b[2]) ? (a[2] || col) : col;
        this.quad([x0 - hw, a[1], a[0]], [x0 + hw, a[1], a[0]], [x0 + hw, b[1], b[0]], [x0 - hw, b[1], b[0]], c, null, [0, ny, nz]);
      }
      for (let k = 1; k < n - 1; k++) {
        this.tri([x0 + hw, pts[0][1], pts[0][0]], [x0 + hw, pts[k][1], pts[k][0]], [x0 + hw, pts[k + 1][1], pts[k + 1][0]], colSide || col, [1, 0, 0]);
        this.tri([x0 - hw, pts[0][1], pts[0][0]], [x0 - hw, pts[k][1], pts[k][0]], [x0 - hw, pts[k + 1][1], pts[k + 1][0]], colSide || col, [-1, 0, 0]);
      }
    }
    // wall with an arched opening. Wall runs along axis ('x' or 'z') from a0..a1 at fixed coord c,
    // thickness t (centred), from y0 to y1. Opening centred at ac, width ow, spring height oh (arch adds ow/2*k).
    archWall(axis, a0, a1, c, t, y0, y1, ac, ow, oh, col, o) {
      o = o || {};
      const k = o.pointed ? 1.25 : 1.0, seg = o.seg || 8, hw = ow / 2;
      const P = (a, y, s) => axis === 'x' ? [a, y, c + s * t / 2] : [c + s * t / 2, y, a];
      const fh = s => axis === 'x' ? [0, 0, s] : [s, 0, 0];
      const colIn = o.colIn || G.mul(col, 0.7);
      const arcPts = [];
      for (let q = 0; q <= seg; q++) {
        const ang = Math.PI - q / seg * Math.PI;      // from left spring to right spring
        let ax = Math.cos(ang) * hw, ay = Math.sin(ang) * hw * k;
        if (o.horseshoe) { ax *= 1.0 + 0.12 * Math.sin(ang); }
        arcPts.push([ac + ax, y0 + oh + ay]);
      }
      for (const s of [1, -1]) {
        // side piers
        this.quad(P(a0, y0, s), P(ac - hw, y0, s), P(ac - hw, y1, s), P(a0, y1, s), col, null, fh(s));
        this.quad(P(ac + hw, y0, s), P(a1, y0, s), P(a1, y1, s), P(ac + hw, y1, s), col, null, fh(s));
        // spandrel between arch and top
        for (let q = 0; q < seg; q++) {
          const p = arcPts[q], n = arcPts[q + 1];
          this.quad(P(p[0], p[1], s), P(n[0], n[1], s), P(n[0], y1, s), P(p[0], y1, s), col, null, fh(s));
        }
      }
      // intrados
      const cyA = y0 + oh;
      this.quad(P(ac - hw, y0, -1), P(ac - hw, y0, 1), P(ac - hw, cyA, 1), P(ac - hw, cyA, -1), colIn, null, axis === 'x' ? [1, 0, 0] : [0, 0, 1]);
      this.quad(P(ac + hw, y0, -1), P(ac + hw, y0, 1), P(ac + hw, cyA, 1), P(ac + hw, cyA, -1), colIn, null, axis === 'x' ? [-1, 0, 0] : [0, 0, -1]);
      for (let q = 0; q < seg; q++) {
        const p = arcPts[q], n = arcPts[q + 1];
        const hx = ac - (p[0] + n[0]) / 2, hy = cyA - (p[1] + n[1]) / 2 - 0.001;
        this.quad(P(p[0], p[1], -1), P(p[0], p[1], 1), P(n[0], n[1], 1), P(n[0], n[1], -1), colIn, null, axis === 'x' ? [hx, hy, 0] : [0, hy, hx]);
      }
      // top and ends
      if (o.top !== false) this.quad(P(a0, y1, 1), P(a1, y1, 1), P(a1, y1, -1), P(a0, y1, -1), col, null, [0, 1, 0]);
      if (o.ends !== false) {
        this.quad(P(a0, y0, -1), P(a0, y0, 1), P(a0, y1, 1), P(a0, y1, -1), col, null, axis === 'x' ? [-1, 0, 0] : [0, 0, -1]);
        this.quad(P(a1, y0, -1), P(a1, y0, 1), P(a1, y1, 1), P(a1, y1, -1), col, null, axis === 'x' ? [1, 0, 0] : [0, 0, 1]);
      }
    }
    append(o) {   // merge another builder (same layout)
      const base = this.n;
      for (let i = 0; i < o.pos.length; i++) this.pos.push(o.pos[i]);
      for (let i = 0; i < o.nor.length; i++) this.nor.push(o.nor[i]);
      for (let i = 0; i < o.col.length; i++) this.col.push(o.col[i]);
      if (this.useUV) for (let i = 0; i < o.uv.length; i++) this.uv.push(o.uv[i]);
      for (let i = 0; i < o.idx.length; i++) this.idx.push(o.idx[i] + base);
      this.n += o.n;
    }
    build() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
      if (this.useUV) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
      g.setIndex(this.n > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
      g.computeBoundingSphere();
      return g;
    }
  }
  G.GB = GB;
})(typeof window !== 'undefined' ? window : globalThis);
