'use strict';
// ZENQA — builds the static city: ground, roads, houses, ramparts, vegetation and props.
(function (G) {
  const N = G.N, C = G.CELL, M = G.map, T = G.T, Z = G.Z;
  const cx = G.cellX, cz = G.cellZ, idx = M.idx, typeAt = M.typeAt, hash = G.hash, hex = G.hex, mul = G.mul, mix = G.mix;
  const CHUNK = 8;

  // palette ---------------------------------------------------------------
  const P = G.PAL = {
    sand: hex(0xd8b287), sandPalm: hex(0xd2a878), dirt: hex(0xc59b6c), asphalt: hex(0x5d5a59), asphaltLight: hex(0x8d877f),
    walk: hex(0xcdb9a5), median: hex(0x9a9a62), medina: hex(0xc49a7e), jemaa: hex(0xd0a78a), plaza: hex(0xd2c4b2),
    earth: hex(0xb8935f), grass: hex(0x86a24e), lotG: hex(0xb9aca0), concrete: hex(0xa39b90), white: hex(0xf2ede4),
    rampart: hex(0xd28a5c), sandstone: hex(0xdba878), green: hex(0x1f7a55), blue: hex(0x2742d6), wood: hex(0x6b4a2f),
    mark: hex(0xe8e4da), markY: hex(0xe2b93b)
  };
  const MEDINA_COLS = [0xd9896a, 0xcf7d5c, 0xe09a78, 0xc8704f, 0xd68f6e, 0xdb9c80, 0xc97a5e, 0xe2a585].map(hex);
  const GUELIZ_COLS = [0xd98a6a, 0xc8714f, 0xe3a987, 0xd9a066, 0xcf8d7b, 0xead2b8, 0xdc9a7a, 0xc98263].map(hex);
  const HOTEL_COLS = [0xe8c9a8, 0xe3a987, 0xf0dcc2, 0xd99578, 0xe6b592].map(hex);
  const IND_COLS = [0xb8b4aa, 0x9aa7ae, 0xc9c1b2, 0x8f9aa0, 0xb39a82].map(hex);

  // chunked geometry builders ------------------------------------------------
  const CH = G.CH = {
    map: new Map(),
    g(mat, x, z) {
      const ci = G.clamp(Math.floor(G.toCell(x) / CHUNK), 0, Math.ceil(N / CHUNK) - 1), cj = G.clamp(Math.floor(G.toCell(z) / CHUNK), 0, Math.ceil(N / CHUNK) - 1);
      const key = mat + '|' + ci + '|' + cj;
      let b = this.map.get(key);
      if (!b) { b = new G.GB(G.mats[mat].uv); b.mat = mat; this.map.set(key, b); }
      return b;
    },
    finalize(scene) {
      G.chunkMeshes = [];
      for (const b of this.map.values()) {
        if (!b.n) continue;
        const md = G.mats[b.mat], mesh = new THREE.Mesh(b.build(), md.m);
        mesh.castShadow = !!md.cast; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false;
        if (b.mat === 'glassy' || b.mat === 'water') mesh.renderOrder = 2;
        scene.add(mesh); G.chunkMeshes.push(mesh);
      }
      this.map.clear();
    }
  };
  const plain = (x, z) => CH.g('plain', x, z);

  // flat ground quad with world-space UVs
  function gq(mat, x0, z0, x1, z1, y, col, s) {
    s = s || 0.125;
    CH.g(mat, (x0 + x1) / 2, (z0 + z1) / 2).quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], col, [x0 * s, -z1 * s, x1 * s, -z1 * s, x1 * s, -z0 * s, x0 * s, -z0 * s]);
  }
  function slab(mat, x0, z0, x1, z1, y, col, s) {
    gq(mat, x0, z0, x1, z1, y, col, s);
    CH.g(mat, (x0 + x1) / 2, (z0 + z1) / 2).box(x0, 0, z0, x1, y, z1, mul(col, 0.8), { top: false, uvW: 4, uvH: 4 });
  }
  G.gq = gq; G.slab = slab;

  // textured wall box. sides subset of 'nesw'
  function facadeBox(x0, z0, x1, z1, y0, y1, matName, col, sides, shade, seed) {
    const md = G.mats[matName], g = CH.g(matName, (x0 + x1) / 2, (z0 + z1) / 2);
    const cb = shade ? mul(col, shade) : col, cs = [cb, cb, col, col];
    sides = sides || 'nesw';
    const fl = md.fh ? Math.max(1, Math.round((y1 - y0) / md.fh)) : 0;
    const V = md.fh ? fl * md.fh / md.th : (y1 - y0) / md.th;
    const v0 = md.fh ? 0 : y0 / md.th;
    const U = (w, k) => {
      if (!md.bay) return [0, w / md.tw];
      const nb = Math.max(1, Math.round(w / md.bay)), per = md.bay / md.tw, tot = Math.round(md.tw / md.bay);
      const u0 = Math.floor(hash(Math.round(x0 * 3), Math.round(z0 * 3), (seed || 0) + k) * tot) * per;
      return [u0, u0 + nb * per];
    };
    for (const sd of sides) {
      let a, b, c, d, w;
      if (sd === 's') { a = [x0, y0, z1]; b = [x1, y0, z1]; c = [x1, y1, z1]; d = [x0, y1, z1]; w = x1 - x0; }
      else if (sd === 'n') { a = [x1, y0, z0]; b = [x0, y0, z0]; c = [x0, y1, z0]; d = [x1, y1, z0]; w = x1 - x0; }
      else if (sd === 'e') { a = [x1, y0, z1]; b = [x1, y0, z0]; c = [x1, y1, z0]; d = [x1, y1, z1]; w = z1 - z0; }
      else { a = [x0, y0, z0]; b = [x0, y0, z1]; c = [x0, y1, z1]; d = [x0, y1, z0]; w = z1 - z0; }
      if (w < 0.05) continue;
      const u = U(w, sd.charCodeAt(0));
      g.quad(a, b, c, d, cs, [u[0], v0, u[1], v0, u[1], v0 + V, u[0], v0 + V]);
    }
  }
  G.facadeBox = facadeBox;

  // generic building: ground floor + upper floors + parapet roof
  function house(x0, z0, x1, z1, o) {
    const gh = o.gh, H = gh + o.floors * o.fh, top = H + (o.parapet === undefined ? 0.9 : o.parapet);
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, pg = plain(mx, mz);
    const col = o.col, pc = mul(col, 0.93);
    const gs = o.gSides === undefined ? 'nesw' : o.gSides;
    if (gs.length) facadeBox(x0, z0, x1, z1, 0, gh, o.styleG, col, gs, 0.74, 1);
    let rest = ''; for (const s of 'nesw') if (gs.indexOf(s) < 0) rest += s;
    if (rest.length) facadeBox(x0, z0, x1, z1, 0, gh, o.styleBack || o.styleU, col, rest, 0.74, 2);
    if (o.floors > 0) facadeBox(x0, z0, x1, z1, gh, H, o.styleU, col, 'nesw', 0, 3);
    // parapet (outer + inner faces) and roof
    pg.box(x0, H, z0, x1, top, z1, pc, { top: false, botShade: 1 });
    const ic = mul(col, 0.72), ry = H + 0.06;
    pg.quad([x1, ry, z1], [x0, ry, z1], [x0, top, z1], [x1, top, z1], ic);
    pg.quad([x0, ry, z0], [x1, ry, z0], [x1, top, z0], [x0, top, z0], ic);
    pg.quad([x1, ry, z0], [x1, ry, z1], [x1, top, z1], [x1, top, z0], ic);
    pg.quad([x0, ry, z1], [x0, ry, z0], [x0, top, z0], [x0, top, z1], ic);
    pg.quad([x0, ry, z1], [x1, ry, z1], [x1, ry, z0], [x0, ry, z0], o.roof || mix(col, [0.86, 0.8, 0.72], 0.55));
    if (o.cornice) pg.box(x0 - 0.3, top - 0.05, z0 - 0.3, x1 + 0.3, top + 0.22, z1 + 0.3, mul(P.white, 0.95), { bottom: true, botShade: 0.8 });
    return top;
  }
  G.house = house;

  // ---------------------------------------------------------------- vegetation & props registries
  const veg = G.veg = { palm: [], tree: [], cypress: [], bush: [] };
  function addPalm(x, z, s, noCol) { veg.palm.push([x, z, s || 1, hash(x | 0, z | 0, 5) * 6.28, 0]); if (!noCol) G.col.addCircle(x, z, 0.35, 6); }
  function addTree(x, z, s, kind, noCol) { veg.tree.push([x, z, s || 1, hash(x | 0, z | 0, 6) * 6.28, kind || 0]); if (!noCol) G.col.addCircle(x, z, 0.28, 3); }
  function addCypress(x, z, s) { veg.cypress.push([x, z, s || 1, 0, 0]); G.col.addCircle(x, z, 0.3, 5); }
  function addBush(x, z, s, kind, y) { veg.bush.push([x, z, s || 1, hash(x | 0, z | 0, 7) * 6.28, kind || 0, y || 0]); }
  G.addPalm = addPalm; G.addTree = addTree; G.addCypress = addCypress; G.addBush = addBush;
  G.lamps = [];           // glow points [x,y,z,kind]
  G.parkSpots = [];       // {x,z,th,types:[..]}
  const props = G.propList = [];   // {type,x,z,rot,s}
  function addProp(type, x, z, rot, s) { props.push({ type, x, z, rot: rot || 0, s: s || 1 }); }
  G.addProp = addProp;

  // ---------------------------------------------------------------- ground + road surface
  function buildGround() {
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = idx(i, j), t = M.type[k], z = M.zone[k];
      const x = cx(i), zz = cz(j), x0 = x - 10, x1 = x + 10, z0 = zz - 10, z1 = zz + 10;
      const v = 0.94 + hash(i, j, 3) * 0.1;
      if (t === T.STREET || t === T.AVE) {
        const sp = [-10, M.split[k * 4], M.split[k * 4 + 1], 10], sq = [-10, M.split[k * 4 + 2], M.split[k * 4 + 3], 10];
        for (let q = 0; q < 9; q++) {
          const px = q % 3, pz = (q / 3) | 0, code = M.patch[k * 9 + q];
          const ax = x + sp[px], bx = x + sp[px + 1], az = zz + sq[pz], bz = zz + sq[pz + 1];
          if (code === 0) gq('asphalt', ax, az, bx, bz, 0, mul(P.asphalt, v), 0.2);
          else if (code === 1) slab('paved', ax, az, bx, bz, 0.15, mul(P.walk, v), 0.5);
          else { slab('paved', ax, az, bx, bz, 0.2, mul(P.walk, 0.9), 0.5); gq('ground', ax + 0.5, az + 0.5, bx - 0.5, bz - 0.5, 0.22, mul(P.median, v)); }
        }
      } else if (t === T.MSTREET || t === T.ALLEY) {
        gq('paved', x0, z0, x1, z1, 0, mul(P.medina, v), 0.4);
      } else if (t === T.DIRT) {
        const c = mul(P.dirt, 1.06 * v);
        gq('ground', x - 4, zz - 4, x + 4, zz + 4, 0.012, c);
        if (M.isRoad(i, j - 1)) gq('ground', x - 4, z0, x + 4, zz - 4, 0.012, c);
        if (M.isRoad(i, j + 1)) gq('ground', x - 4, zz + 4, x + 4, z1, 0.012, c);
        if (M.isRoad(i - 1, j)) gq('ground', x0, zz - 4, x - 4, zz + 4, 0.012, c);
        if (M.isRoad(i + 1, j)) gq('ground', x + 4, zz - 4, x1, zz + 4, 0.012, c);
        if (z === Z.MENARA) gq('ground', x0, z0, x1, z1, 0, mul(P.earth, v));
      } else if (t === T.PLAZA) {
        gq('paved', x0, z0, x1, z1, 0, mul(z === Z.JEMAA || z === Z.KOUTOUBIA ? P.jemaa : P.plaza, v), 0.25);
      } else if (t === T.PARK) {
        const grassy = M.special[k] === 'cyberpark' || z === Z.KOUTOUBIA || M.special[k] === 'palacegarden';
        gq('ground', x0, z0, x1, z1, 0, mul(grassy ? P.grass : (z === Z.MENARA || z === Z.AGDAL) ? P.earth : mix(P.sand, P.grass, 0.25), v));
      } else if (t === T.LOT || t === T.SPECIAL) {
        if (z === Z.HIVERNAGE) gq('ground', x0, z0, x1, z1, 0, mul(P.grass, v));
        else if (z === Z.INDUSTRIAL) gq('asphalt', x0, z0, x1, z1, 0, mul(P.concrete, v), 0.2);
        else if (z === Z.MEDINA || z === Z.SOUK || z === Z.KASBAH || z === Z.KOUTOUBIA) gq('paved', x0, z0, x1, z1, 0, mul(P.medina, v), 0.4);
        else if (z === Z.PALMERAIE || z === Z.MENARA) { /* base sand */ }
        else gq('paved', x0, z0, x1, z1, 0, mul(P.lotG, v), 0.5);
      }
    }
  }

  // ---------------------------------------------------------------- road markings, kerb furniture
  function buildMarkings() {
    const y = 0.025;
    const mq = (x0, z0, x1, z1, c) => CH.g('mark', (x0 + x1) / 2, (z0 + z1) / 2).quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], c || P.mark);
    // oriented helper: along = distance along travel axis from cell centre, lat = to the right
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = idx(i, j), t = M.type[k], x = cx(i), zz = cz(j);
      if (t === T.STREET) {
        const n = M.isRoad(i, j - 1), s = M.isRoad(i, j + 1), w = M.isRoad(i - 1, j), e = M.isRoad(i + 1, j);
        const vert = n && s && !w && !e, horz = w && e && !n && !s;
        if (!vert && !horz) continue;
        const R = (al0, al1, la0, la1, c) => vert ? mq(x + la0, zz + al0, x + la1, zz + al1, c) : mq(x + al0, zz + la0, x + al1, zz + la1, c);
        const jA = vert ? M.junc[idx(i, j - 1)] : M.junc[idx(i - 1, j)], jB = vert ? M.junc[idx(i, j + 1)] : M.junc[idx(i + 1, j)];
        for (let d = -3; d <= 3; d += 3) { if ((d < 0 && jA) || (d > 0 && jB)) continue; R(d * 2.2 - 1.5, d * 2.2 + 1.5, -0.08, 0.08); }
        if (jA) for (let q = 0; q < 8; q++) R(-9, -6, -4.6 + q * 1.2, -4.0 + q * 1.2);
        if (jB) for (let q = 0; q < 8; q++) R(6, 9, -4.6 + q * 1.2, -4.0 + q * 1.2);
        // street furniture
        const side = ((i + j) & 1) ? 1 : -1;
        if (hash(i, j, 20) < 0.55) { const lx = vert ? x + side * 5.9 : x, lz = vert ? zz : zz + side * 5.9; addProp('lamp', lx, lz, vert ? (side > 0 ? Math.PI / 2 : -Math.PI / 2) : (side > 0 ? Math.PI : 0)); }
        const zone = M.zone[k];
        if (zone === Z.GUELIZ || zone === Z.HIVERNAGE || zone === Z.OUT) {
          for (const off of [-5.5, 5.5]) if (hash(i, j, 21 + off) < 0.8) { const tx = vert ? x - side * 6.2 : x + off, tz = vert ? zz + off : zz - side * 6.2; addTree(tx, tz, 0.9 + hash(i, j, 22) * 0.3, 1); }
          if (hash(i, j, 23) < 0.22) addProp('bin', vert ? x + side * 6.1 : x + 4, vert ? zz + 4 : zz + side * 6.1, 0);
          if (hash(i, j, 24) < 0.16) addProp('bench', vert ? x + side * 8.8 : x - 5, vert ? zz - 5 : zz + side * 8.8, vert ? (side > 0 ? -Math.PI / 2 : Math.PI / 2) : (side > 0 ? Math.PI : 0));
        }
      } else if (t === T.AVE) {
        const f = M.flow[k];
        if (f !== 1 && f !== 2 && f !== 4 && f !== 8) continue;
        const d = Math.log2(f) | 0, horiz = d === 1 || d === 3;
        const rx = G.DX[(d + 1) % 4], rz = G.DZ[(d + 1) % 4];
        const R = (al0, al1, la0, la1, c) => {
          let ax, az, bx, bz;
          if (horiz) { ax = x + al0; bx = x + al1; az = zz + la0 * rz; bz = zz + la1 * rz; } else { az = zz + al0; bz = zz + al1; ax = x + la0 * rx; bx = x + la1 * rx; }
          mq(Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz), c);
        };
        if (!M.junc[k]) {
          for (const lat of [-3, 1]) for (let q = -1; q <= 1; q++) R(q * 6.6 - 1.6, q * 6.6 + 1.6, lat - 0.07, lat + 0.07);
          R(-10, 10, -6.75, -6.6, P.markY); R(-10, 10, 4.6, 4.75);
          // palms on the median, lamps on the outer kerb
          if ((i + j) % 2 === 0) addPalm(x + rx * -9.2, zz + rz * -9.2, 0.9 + hash(i, j, 30) * 0.35);
          if ((i + j) % 2 === 1) addProp('lamp', x + rx * 5.9, zz + rz * 5.9, G.DIR_ANG[(d + 1) % 4] + Math.PI);
          if (hash(i, j, 31) < 0.3) addTree(x + rx * 8.9 + (horiz ? 4 : 0), zz + rz * 8.9 + (horiz ? 0 : 4), 1, 1);
        }
      }
    }
  }

  // ---------------------------------------------------------------- lots by district
  function medinaLot(i, j) {
    const x = cx(i), z = cz(j), zone = M.zone[idx(i, j)];
    const ext = t => t === T.ALLEY ? 7.5 : t === T.MSTREET ? 6 : 0;
    const tw = typeAt(i - 1, j), te = typeAt(i + 1, j), tn = typeAt(i, j - 1), ts = typeAt(i, j + 1);
    const x0 = x - 10 - ext(tw), x1 = x + 10 + ext(te), z0 = z - 10 - ext(tn), z1 = z + 10 + ext(ts);
    const open = t => t !== T.LOT && t !== T.SPECIAL;
    const sx = G.lerp(x0, x1, 0.36 + 0.28 * hash(i, j, 1)), sz = G.lerp(z0, z1, 0.36 + 0.28 * hash(i, j, 2));
    const rects = [[x0, z0, sx, sz, 'nw'], [sx, z0, x1, sz, 'ne'], [x0, sz, sx, z1, 'sw'], [sx, sz, x1, z1, 'se']];
    let maxH = 0;
    rects.forEach((r, q) => {
      let floors = Math.floor(hash(i, j, 10 + q) * 2.8);
      if (zone === Z.SOUK) floors = Math.min(floors, 1); if (zone === Z.KASBAH) floors = Math.max(1, floors);
      const col = G.jitter(MEDINA_COLS[Math.floor(hash(i, j, 14 + q) * MEDINA_COLS.length)], 0.06, hash(i, j, 18 + q));
      let gs = '';
      if (r[4][1] === 'w' && open(tw)) gs += 'w'; if (r[4][1] === 'e' && open(te)) gs += 'e';
      if (r[4][0] === 'n' && open(tn)) gs += 'n'; if (r[4][0] === 's' && open(ts)) gs += 's';
      const top = house(r[0], r[1], r[2], r[3], { gh: 3.6, floors, fh: 3.3, styleG: 'plasterG', styleU: 'plaster', col, gSides: gs, parapet: 0.8 + hash(i, j, 30 + q) * 0.5 });
      maxH = Math.max(maxH, top);
      const w = r[2] - r[0], d = r[3] - r[1], mx = (r[0] + r[2]) / 2, mz = (r[1] + r[3]) / 2, H = top - 0.9;
      const pg = plain(mx, mz), hr = hash(i, j, 40 + q);
      if (w > 9 && d > 9 && hr < 0.4) {          // riad courtyard with an orange tree
        pg.quad([mx - 2.2, H + 0.12, mz + 2.2], [mx + 2.2, H + 0.12, mz + 2.2], [mx + 2.2, H + 0.12, mz - 2.2], [mx - 2.2, H + 0.12, mz - 2.2], [0.16, 0.12, 0.1]);
        addBush(mx, mz, 1.5, 2, H - 0.8);
      } else if (hr < 0.7) {                      // stair hut
        const hx = r[0] + 1.2 + hash(i, j, 50 + q) * (w - 4.5), hz = r[1] + 1.2 + hash(i, j, 54 + q) * (d - 4.5);
        pg.box(hx, H, hz, hx + 2.4, H + 2.3, hz + 2.8, mul(col, 0.96), { botShade: 1 });
      }
      if (hash(i, j, 60 + q) < 0.5) {             // satellite dish
        const dx = r[0] + 1 + hash(i, j, 61 + q) * (w - 2), dz = r[1] + 1 + hash(i, j, 62 + q) * (d - 2);
        pg.cyl(dx, H, dz, 0.04, 0.04, 1.1, 4, [0.4, 0.4, 0.4]); pg.cbox(dx, H + 0.95, dz, 0.9, 0.9, 0.12, [0.88, 0.88, 0.86], { bottom: true });
      }
    });
    G.col.addBox(x0, z0, x1, z1, maxH);
    // bougainvillea on some corners
    if (hash(i, j, 70) < 0.22) { const bx = hash(i, j, 71) < 0.5 ? x0 : x1, bz = hash(i, j, 72) < 0.5 ? z0 : z1; addBush(bx, bz, 1.6, 3, 2.6); }
  }

  function guelizLot(i, j) {
    const x = cx(i), z = cz(j);
    const rn = M.isRoad(i, j - 1), rs = M.isRoad(i, j + 1), rw = M.isRoad(i - 1, j), re = M.isRoad(i + 1, j);
    const facing = (rn ? 'n' : '') + (re ? 'e' : '') + (rs ? 's' : '') + (rw ? 'w' : '');
    const h0 = hash(i >> 1, j >> 1, 100), h1 = hash(i, j, 101);
    if (!facing.length) {                      // block interior: courtyard, parking or low annex
      if (h1 < 0.45) { house(x - 8, z - 8, x + 8, z + 8, { gh: 3.6, floors: 1, fh: 3.2, styleG: 'apt', styleU: 'apt', col: GUELIZ_COLS[Math.floor(h0 * 8)], gSides: '' }); G.col.addBox(x - 8, z - 8, x + 8, z + 8, 8); }
      else { addTree(x - 4, z - 3, 1.2, 1); addTree(x + 5, z + 4, 1.1, 1); if (h1 > 0.75) G.parkSpots.push({ x: x + 2, z: z - 5, th: h1 * 6, types: ['hatch', 'sedan', 'moped'] }); }
      return;
    }
    const glass = h0 < 0.07;
    const floors = glass ? 7 + Math.floor(h1 * 4) : 2 + Math.floor(h0 * 4.2) + (h1 < 0.3 ? 1 : 0);
    const col = glass ? hex(0xcfd6d8) : G.jitter(GUELIZ_COLS[Math.floor(hash(i >> 1, j >> 1, 102) * 8)], 0.05, h1);
    const inset = 0.4 + (glass ? 2 : 0);
    const x0 = x - 10 + (rw ? inset : 0), x1 = x + 10 - (re ? inset : 0), z0 = z - 10 + (rn ? inset : 0), z1 = z + 10 - (rs ? inset : 0);
    const top = house(x0, z0, x1, z1, { gh: 4, floors, fh: glass ? 3.5 : 3.2, styleG: glass ? 'glass' : 'shop', styleU: glass ? 'glass' : 'apt', styleBack: glass ? 'glass' : 'apt', col, gSides: facing, cornice: !glass, parapet: 1.0 });
    G.col.addBox(x0, z0, x1, z1, top);
    const pg = plain(x, z), H = top - 1;
    if (h1 < 0.6) pg.box(x - 3 + h1 * 4, H, z - 2, x + h1 * 4, H + 2.6, z + 2, mul(col, 0.9), { botShade: 1 });
    if (h1 > 0.3) { pg.cyl(x + 5, H, z + 5 - h1 * 8, 0.9, 0.9, 1.6, 8, [0.82, 0.82, 0.8]); }
    for (let q = 0; q < 2; q++) if (hash(i, j, 110 + q) < 0.6) pg.cbox(x - 6 + hash(i, j, 112 + q) * 12, H, z - 6 + hash(i, j, 114 + q) * 12, 1.1, 0.8, 0.9, [0.8, 0.8, 0.78]);
    // café terraces on the pavement
    if (!glass) for (const sd of facing) {
      if (hash(i, j, 120 + sd.charCodeAt(0)) > 0.14) continue;
      const dx = sd === 'e' ? 1 : sd === 'w' ? -1 : 0, dz = sd === 's' ? 1 : sd === 'n' ? -1 : 0;
      for (const o of [-4, 4]) addProp('table', x + dx * 12.2 + (dx ? 0 : o), z + dz * 12.2 + (dz ? 0 : o), hash(i, j, o) * 6);
    }
  }

  function hivernageLot(i, j) {
    const x = cx(i), z = cz(j), k = idx(i, j);
    const rn = M.isRoad(i, j - 1), rs = M.isRoad(i, j + 1), rw = M.isRoad(i - 1, j), re = M.isRoad(i + 1, j);
    const facing = (rn ? 'n' : '') + (re ? 'e' : '') + (rs ? 's' : '') + (rw ? 'w' : '');
    const h0 = hash(i >> 1, j >> 1, 200), h1 = hash(i, j, 201);
    const pg = plain(x, z);
    if (h0 < 0.5 && (facing.length || h1 < 0.5)) {              // hotel wing
      const col = G.jitter(HOTEL_COLS[Math.floor(hash(i >> 1, j >> 1, 202) * 5)], 0.04, h1);
      const floors = 2 + Math.floor(h0 * 8);
      const x0 = x - 10 + (rw ? 3 : 0), x1 = x + 10 - (re ? 3 : 0), z0 = z - 10 + (rn ? 3 : 0), z1 = z + 10 - (rs ? 3 : 0);
      const top = house(x0, z0, x1, z1, { gh: 3.5, floors, fh: 3.5, styleG: 'hotel', styleU: 'hotel', col, cornice: true, parapet: 1.1 });
      G.col.addBox(x0, z0, x1, z1, top);
      if (h1 < 0.5) pg.pyramid(x - 4, top, z - 4, x + 4, z + 4, 3, P.green);
      for (const sd of facing) { const dx = sd === 'e' ? 1 : sd === 'w' ? -1 : 0, dz = sd === 's' ? 1 : sd === 'n' ? -1 : 0; addPalm(x + dx * 8.6 + (dx ? 0 : -6), z + dz * 8.6 + (dz ? 0 : -6), 0.8); addBush(x + dx * 8.4 + (dx ? 0 : 5), z + dz * 8.4 + (dz ? 0 : 5), 1.1, 3, 0.6); }
    } else if (h1 < 0.3) {                                        // pool garden
      gq('paved', x - 7, z - 5, x + 7, z + 5, 0.05, P.plaza, 0.5);
      CH.g('water', x, z).quad([x - 5.5, 0.08, z + 3.5], [x + 5.5, 0.08, z + 3.5], [x + 5.5, 0.08, z - 3.5], [x - 5.5, 0.08, z - 3.5], [0.3, 0.75, 0.8]);
      addPalm(x - 8, z - 7, 0.9); addPalm(x + 8, z + 7, 1.0); addProp('parasol', x + 7.5, z - 6, 0); addProp('parasol', x - 7.5, z + 6.5, 0);
    } else if (h1 < 0.62) {                                       // villa
      const col = HOTEL_COLS[Math.floor(h1 * 16) % 5];
      const top = house(x - 6, z - 5, x + 6, z + 5, { gh: 3.5, floors: 1, fh: 3.5, styleG: 'hotel', styleU: 'hotel', col, cornice: true });
      G.col.addBox(x - 6, z - 5, x + 6, z + 5, top);
      addPalm(x - 8, z + 7.5, 0.85); addCypress(x + 8, z - 7.5, 1); addBush(x + 7, z + 6, 1.2, 3, 0.5);
    } else {                                                      // garden
      addPalm(x - 5, z - 4, 1.0); addPalm(x + 4, z + 6, 0.8); addTree(x + 6, z - 5, 1.2, 1); addTree(x - 6, z + 5, 1.1, 0); addBush(x, z, 1.4, 0);
    }
    // low garden wall along the road
    for (const sd of facing) {
      const c = mul(HOTEL_COLS[1], 0.95);
      if (sd === 'n') { pg.box(x - 10, 0, z - 9.9, x + 10, 1.5, z - 9.6, c); G.col.addBox(x - 10, z - 9.9, x + 10, z - 9.6, 1.5); }
      if (sd === 's') { pg.box(x - 10, 0, z + 9.6, x + 10, 1.5, z + 9.9, c); G.col.addBox(x - 10, z + 9.6, x + 10, z + 9.9, 1.5); }
      if (sd === 'w') { pg.box(x - 9.9, 0, z - 10, x - 9.6, 1.5, z + 10, c); G.col.addBox(x - 9.9, z - 10, x - 9.6, z + 10, 1.5); }
      if (sd === 'e') { pg.box(x + 9.6, 0, z - 10, x + 9.9, 1.5, z + 10, c); G.col.addBox(x + 9.6, z - 10, x + 9.9, z + 10, 1.5); }
    }
  }

  function industrialLot(i, j) {
    const x = cx(i), z = cz(j), h0 = hash(i >> 1, j, 300), h1 = hash(i, j, 301);
    const rn = M.isRoad(i, j - 1), rs = M.isRoad(i, j + 1), rw = M.isRoad(i - 1, j), re = M.isRoad(i + 1, j);
    const pg = plain(x, z);
    if (h1 < 0.62) {
      const col = IND_COLS[Math.floor(h0 * 5)], H = 7 + Math.floor(h0 * 3) * 1.5;
      const x0 = x - 10 + (rw ? 2 : 0), x1 = x + 10 - (re ? 2 : 0), z0 = z - 10 + (rn ? 2 : 0), z1 = z + 10 - (rs ? 2 : 0);
      facadeBox(x0, z0, x1, z1, 0, H, 'metal', col, 'nesw', 0.75, 4);
      pg.gable(x0, H, z0, x1, z1, 2.4, mul(col, 0.8), (i & 1) === 0, mul(col, 0.95));
      G.col.addBox(x0, z0, x1, z1, H + 2);
    } else if (h1 < 0.85) {
      const cc = [0xb5452f, 0x2f6fb5, 0x3f8f5a, 0xd9a02a, 0x8a8f94].map(hex);
      for (let q = 0; q < 3; q++) {
        const ox = x - 6 + q * 6, oz = z - 5 + hash(i, j, 310 + q) * 8, c = cc[Math.floor(hash(i, j, 320 + q) * 5)];
        pg.box(ox - 1.25, 0, oz - 3, ox + 1.25, 2.6, oz + 3, c); G.col.addBox(ox - 1.25, oz - 3, ox + 1.25, oz + 3, 2.6);
        if (hash(i, j, 330 + q) < 0.4) pg.box(ox - 1.25, 2.6, oz - 3, ox + 1.25, 5.2, oz + 3, cc[(q + 2) % 5]);
      }
    } else {
      pg.cyl(x - 4, 0, z, 4, 4, 7, 12, [0.85, 0.85, 0.82]); G.col.addCircle(x - 4, z, 4, 7);
      pg.cyl(x + 5, 0, z + 3, 3, 3, 5.5, 12, [0.8, 0.82, 0.84]); G.col.addCircle(x + 5, z + 3, 3, 6);
    }
  }

  function buildLots() {
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = idx(i, j), t = M.type[k], z = M.zone[k];
      const x = cx(i), zz = cz(j);
      if (t === T.LOT) {
        if (z === Z.MEDINA || z === Z.SOUK || z === Z.KASBAH) medinaLot(i, j);
        else if (z === Z.GUELIZ) guelizLot(i, j);
        else if (z === Z.HIVERNAGE) hivernageLot(i, j);
        else if (z === Z.INDUSTRIAL) industrialLot(i, j);
      } else if (t === T.GROUND) {
        if (z === Z.PALMERAIE) {
          const n = Math.floor(hash(i, j, 400) * 3.4);
          for (let q = 0; q < n; q++) addPalm(x - 9 + hash(i, j, 401 + q) * 18, zz - 9 + hash(i, j, 411 + q) * 18, 0.8 + hash(i, j, 421 + q) * 0.6);
          if (hash(i, j, 430) < 0.045 && !M.isRoad(i - 1, j) && !M.isRoad(i + 1, j) && !M.isRoad(i, j - 1) && !M.isRoad(i, j + 1)) {
            const col = HOTEL_COLS[Math.floor(hash(i, j, 431) * 5)];
            const top = house(x - 7, zz - 6, x + 7, zz + 6, { gh: 3.5, floors: 1, fh: 3.5, styleG: 'hotel', styleU: 'hotel', col, cornice: true });
            G.col.addBox(x - 7, zz - 6, x + 7, zz + 6, top);
          }
        } else if (i >= 1 && j >= 1 && i < N - 1 && j < N - 1) {
          if (hash(i, j, 440) < 0.3) addPalm(x - 8 + hash(i, j, 441) * 16, zz - 8 + hash(i, j, 442) * 16, 0.8 + hash(i, j, 443) * 0.5);
          if (hash(i, j, 444) < 0.1) addBush(x + 3, zz - 4, 1.2, 1);
        }
      } else if (t === T.PARK) {
        const sp = M.special[k];
        if (z === Z.MENARA || z === Z.AGDAL) {            // olive groves in regular rows
          for (let a = -1; a <= 1; a += 2) if (hash(i, j, 450 + a) < 0.92) addTree(x + a * 5, zz + a * ((i + j) % 2 ? 5 : -5), 1.1 + hash(i, j, 455 + a) * 0.5, 0, true);
        } else if (sp === 'cyberpark' || sp === 'palacegarden' || z === Z.KOUTOUBIA) {
          addPalm(x - 6, zz - 6, 1); addTree(x + 5, zz - 4, 1.3, 1); addTree(x - 4, zz + 6, 1.2, 1); addBush(x + 6, zz + 6, 1.3, 0); if (hash(i, j, 460) < 0.5) addCypress(x, zz, 1.1);
          if (hash(i, j, 461) < 0.35) addProp('bench', x + 2, zz - 8, 0);
        } else {                                           // rampart palm belt
          if (hash(i, j, 470) < 0.75) addPalm(x - 6 + hash(i, j, 471) * 12, zz - 6 + hash(i, j, 472) * 12, 0.9 + hash(i, j, 473) * 0.4);
          if (hash(i, j, 474) < 0.35) addPalm(x - 6 + hash(i, j, 475) * 12, zz - 6 + hash(i, j, 476) * 12, 0.8);
          if (hash(i, j, 477) < 0.25) addBush(x + 4, zz + 5, 1.2, 1);
        }
      } else if (t === T.DIRT && z === Z.PALMERAIE) {
        if (hash(i, j, 480) < 0.5) addPalm(x + (hash(i, j, 481) < 0.5 ? -8.5 : 8.5), zz + (hash(i, j, 482) < 0.5 ? -8.5 : 8.5), 1);
      }
    }
  }

  // ---------------------------------------------------------------- ramparts and gates
  function buildRamparts() {
    const W = M.wall, xW = cx(W.i0) - 10 - 1.5, xE = cx(W.i1) + 10 + 1.5, zN = cz(W.j0) - 10 - 1.5, zS = cz(W.j1) + 10 + 1.5;
    const Hw = 8.5, th = 2.2, col = P.rampart;
    const gatesOn = s => M.gates.filter(g => g.side === s).map(g => ({ g, c: (s === 'n' || s === 's') ? cx(g.c) : cz(g.c) })).sort((a, b) => a.c - b.c);
    function run(axis, a0, a1, c, out) {     // out: +1/-1 outward direction on the perpendicular axis
      if (a1 - a0 < 0.5) return;
      const m = (a0 + a1) / 2;
      const bx0 = axis === 'x' ? a0 : c - th / 2, bx1 = axis === 'x' ? a1 : c + th / 2, bz0 = axis === 'x' ? c - th / 2 : a0, bz1 = axis === 'x' ? c + th / 2 : a1;
      facadeBox(bx0, bz0, bx1, bz1, 0, Hw, 'rampart', col, 'nesw', 0.78);
      const pg = plain(axis === 'x' ? m : c, axis === 'x' ? c : m);
      pg.quad([bx0, Hw, bz1], [bx1, Hw, bz1], [bx1, Hw, bz0], [bx0, Hw, bz0], mul(col, 0.9));
      G.col.addBox(bx0, bz0, bx1, bz1, Hw);
      for (let a = a0 + 0.8; a < a1 - 1.2; a += 2.6) {       // merlons on the outer edge
        const g2 = plain(axis === 'x' ? a : c, axis === 'x' ? c : a);
        const e0 = c + out * (th / 2 - 0.55), e1 = c + out * th / 2;
        if (axis === 'x') g2.box(a, Hw, Math.min(e0, e1), a + 1.3, Hw + 1.0, Math.max(e0, e1), mul(col, 0.97), { botShade: 1 });
        else g2.box(Math.min(e0, e1), Hw, a, Math.max(e0, e1), Hw + 1.0, a + 1.3, mul(col, 0.97), { botShade: 1 });
      }
      for (let a = a0 + 28; a < a1 - 20; a += 56) tower(axis, a, c, out);
    }
    function tower(axis, a, c, out, w, h) {
      w = w || 7; h = h || 11.5;
      const cc = c + out * 1.8;
      const x0 = axis === 'x' ? a - w / 2 : cc - w / 2, x1 = axis === 'x' ? a + w / 2 : cc + w / 2, z0 = axis === 'x' ? cc - w / 2 : a - w / 2, z1 = axis === 'x' ? cc + w / 2 : a + w / 2;
      facadeBox(x0, z0, x1, z1, 0, h, 'rampart', mul(col, 1.03), 'nesw', 0.78);
      const pg = plain((x0 + x1) / 2, (z0 + z1) / 2);
      pg.quad([x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0], mul(col, 0.88));
      for (const px of [x0, (x0 + x1) / 2 - 0.6, x1 - 1.2]) for (const pz of [z0, (z0 + z1) / 2 - 0.6, z1 - 1.2]) {
        if (px > x0 + 0.1 && px < x1 - 1.3 && pz > z0 + 0.1 && pz < z1 - 1.3) continue;
        pg.box(px, h, pz, px + 1.2, h + 1.1, pz + 1.2, mul(col, 0.98), { botShade: 1 });
      }
      G.col.addBox(x0, z0, x1, z1, h);
    }
    function gate(axis, a, c, out, gd) {
      const span = 4.6;                         // half-distance between gate towers
      tower(axis, a - span - 2.75, c, out, 5.5, 13); tower(axis, a + span + 2.75, c, out, 5.5, 13);
      const pg = plain(axis === 'x' ? a : c, axis === 'x' ? c : a);
      pg.archWall(axis, a - span, a + span, c, 3.0, 0, 11.5, a, 6.4, 4.4, mul(col, 1.05), { pointed: true, horseshoe: true, seg: 10, colIn: mul(col, 0.62) });
      // carved surround and tile band
      const zb = CH.g('zellige', axis === 'x' ? a : c, axis === 'x' ? c : a);
      for (const s of [1, -1]) {
        const cf = c + s * 1.56;
        const q = (u0, u1, y0, y1) => axis === 'x'
          ? zb.quad([u0, y0, cf], [u1, y0, cf], [u1, y1, cf], [u0, y1, cf], [1, 1, 1], [0, 0, (u1 - u0) / 2, 0, (u1 - u0) / 2, (y1 - y0) / 2, 0, (y1 - y0) / 2], [0, 0, s])
          : zb.quad([cf, y0, u0], [cf, y0, u1], [cf, y1, u1], [cf, y1, u0], [1, 1, 1], [0, 0, (u1 - u0) / 2, 0, (u1 - u0) / 2, (y1 - y0) / 2, 0, (y1 - y0) / 2], [s, 0, 0]);
        q(a - span + 0.3, a + span - 0.3, 9.4, 10.6);
      }
      for (let q = -1; q <= 1; q++) {
        const u = a + q * 3.2 - 0.7;
        if (axis === 'x') pg.box(u, 11.5, c - 1.5, u + 1.4, 12.6, c + 1.5, col, { botShade: 1 }); else pg.box(c - 1.5, 11.5, u, c + 1.5, 12.6, u + 1.4, col, { botShade: 1 });
      }
      for (const s of [-1, 1]) {
        const p0 = a + s * 3.2, p1 = a + s * span;
        if (axis === 'x') G.col.addBox(Math.min(p0, p1), c - 1.5, Math.max(p0, p1), c + 1.5, 11); else G.col.addBox(c - 1.5, Math.min(p0, p1), c + 1.5, Math.max(p0, p1), 11);
      }
      gd.x = axis === 'x' ? a : c; gd.z = axis === 'x' ? c : a;
      G.lamps.push([gd.x + (axis === 'x' ? 0 : out * 2.2), 7.5, gd.z + (axis === 'x' ? out * 2.2 : 0), 1]);
    }
    function side(axis, a0, a1, c, out, s) {
      let cur = a0;
      for (const gt of gatesOn(s)) { run(axis, cur, gt.c - 10, c, out); gate(axis, gt.c, c, out, gt.g); cur = gt.c + 10; }
      run(axis, cur, a1, c, out);
    }
    side('x', xW, xE, zN, -1, 'n'); side('x', xW, xE, zS, 1, 's');
    side('z', zN, zS, xW, -1, 'w'); side('z', zN, zS, xE, 1, 'e');
    for (const [tx, tz, ox] of [[xW, zN, -1], [xE, zN, 1], [xW, zS, -1], [xE, zS, 1]]) tower('z', tz, tx, ox, 8, 12.5);
  }

  // ---------------------------------------------------------------- medina street dressing
  function buildSouk() {
    const carpet = [[0xb8322a, 0xe8d9b0, 0x1f3f7a], [0x1f6a5a, 0xe2b93b, 0x7a1f1f], [0xc9662a, 0xf2ede4, 0x2a2a2a], [0x7a2a6a, 0xe8b0a0, 0x2f5fb3]];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = idx(i, j), t = M.type[k], zone = M.zone[k];
      if (t !== T.ALLEY && t !== T.MSTREET) continue;
      if (i < 38 || i > 63 || j < 22 || j > 45) continue;
      const x = cx(i), z = cz(j), hw = t === T.ALLEY ? 2.5 : 4;
      const n = M.isRoad(i, j - 1) || typeAt(i, j - 1) === T.PLAZA, s = M.isRoad(i, j + 1) || typeAt(i, j + 1) === T.PLAZA, w = M.isRoad(i - 1, j) || typeAt(i - 1, j) === T.PLAZA, e = M.isRoad(i + 1, j) || typeAt(i + 1, j) === T.PLAZA;
      const vert = (n || s) && !w && !e, horz = (w || e) && !n && !s;
      if (!vert && !horz) { if (hash(i, j, 500) < 0.5) G.lamps.push([x + hw, 4.2, z + hw, 1]); continue; }
      const souk = zone === Z.SOUK;
      const pg = plain(x, z), ds = CH.g('plainDS', x, z);
      // wall lantern
      if ((i + j) % 2 === 0) { const sgn = hash(i, j, 501) < 0.5 ? -1 : 1; const lx = vert ? x + sgn * (hw - 0.25) : x, lz = vert ? z : z + sgn * (hw - 0.25); pg.cbox(lx, 3.6, lz, 0.3, 0.5, 0.3, [0.85, 0.65, 0.25], { bottom: true, botShade: 1 }); G.lamps.push([lx, 3.8, lz, 1]); }
      for (const sgn of [-1, 1]) {
        const wallOpen = vert ? typeAt(i + sgn, j) : typeAt(i, j + sgn);
        if (wallOpen !== T.LOT) continue;
        for (let q = 0; q < 3; q++) {
          const r = hash(i * 3 + q, j * 3 + sgn, 510), al = -6.5 + q * 6.5 + (hash(i, j, 520 + q) - 0.5) * 2;
          const wx = vert ? x + sgn * hw : x + al, wz = vert ? z + al : z + sgn * hw;        // point on the wall
          const P3 = (along, y, outd) => vert ? [x + sgn * (hw - outd), y, z + al + along] : [x + al + along, y, z + sgn * (hw - outd)];
          const hint = vert ? [-sgn, 0, 0] : [0, 0, -sgn];
          const lim = souk ? 0.75 : 0.3;
          if (r < lim * 0.4) {                 // hanging carpet
            const cs = carpet[Math.floor(hash(i, j, 530 + q + sgn) * 4)].map(hex), w2 = 0.9;
            for (let b = 0; b < 5; b++) { const y0 = 1.3 + b * 0.5, c = b === 2 ? cs[2] : (b % 2 ? cs[1] : cs[0]); pg.quad(P3(-w2, y0, 0.06), P3(w2, y0, 0.06), P3(w2, y0 + 0.5, 0.06), P3(-w2, y0 + 0.5, 0.06), c, null, hint); }
          } else if (r < lim * 0.75) {         // cloth awning
            const c = [0xc9482a, 0xe2b93b, 0x2f7f8a, 0xf2ede4, 0x2f5fb3][Math.floor(hash(i, j, 540 + q) * 5)];
            ds.quad(P3(-1.6, 3.1, 0), P3(1.6, 3.1, 0), P3(1.6, 2.5, 1.5), P3(-1.6, 2.5, 1.5), hex(c));
          } else if (r < lim) {                // goods on the ground
            const px = vert ? x + sgn * (hw - 0.55) : wx, pz = vert ? wz : z + sgn * (hw - 0.55);
            addProp(hash(i, j, 550 + q) < 0.5 ? 'sacks' : 'pots', px, pz, vert ? (sgn > 0 ? -Math.PI / 2 : Math.PI / 2) : (sgn > 0 ? Math.PI : 0));
          }
        }
      }
      // reed lattice over the souk lanes
      if (souk && t === T.ALLEY) {
        for (let q = 0; q < 14; q++) {
          const a = -9.6 + q * 1.42;
          if (vert) ds.box(x - hw - 0.2, 6.6, z + a, x + hw + 0.2, 6.68, z + a + 0.55, [0.62, 0.48, 0.3], { bottom: true, sides: '' });
          else ds.box(x + a, 6.6, z - hw - 0.2, x + a + 0.55, 6.68, z + hw + 0.2, [0.62, 0.48, 0.3], { bottom: true, sides: '' });
        }
        if (vert) { ds.box(x - hw - 0.2, 6.5, z - 10, x - hw + 0.0, 6.7, z + 10, P.wood); ds.box(x + hw, 6.5, z - 10, x + hw + 0.2, 6.7, z + 10, P.wood); }
      }
      // parked mopeds
      if (hash(i, j, 560) < (t === T.MSTREET ? 0.18 : 0.08)) {
        const sgn = hash(i, j, 561) < 0.5 ? -1 : 1;
        G.parkSpots.push({ x: vert ? x + sgn * (hw - 0.9) : x + 3, z: vert ? z + 3 : z + sgn * (hw - 0.9), th: vert ? 0 : Math.PI / 2, types: hash(i, j, 562) < 0.75 ? ['moped'] : ['trike'] });
      }
    }
  }

  // ---------------------------------------------------------------- instanced vegetation
  function buildVegetation(scene) {
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    G.vegMat = mat;
    // palm
    const gp = new G.GB(false);
    const trunk = [0.52, 0.4, 0.28], frond = [0.22, 0.42, 0.16], frond2 = [0.3, 0.5, 0.2];
    let lean = 0; const Hh = 8.5;
    for (let s = 0; s < 3; s++) { const y0 = s * Hh / 3, r0 = 0.3 - s * 0.045; gp.cyl(lean, y0, 0, r0, r0 - 0.045, Hh / 3, 5, mul(trunk, 0.85 + (s % 2) * 0.2), { cap: false }); lean += 0.12 * (s + 1) * 0.5; }
    const tx = lean - 0.12;
    for (let f = 0; f < 7; f++) {
      const a = f / 7 * 6.283 + (f % 2) * 0.2, ca = Math.cos(a), sa = Math.sin(a), px = -sa, pz = ca, w = 0.62;
      const p = (d, y, ww) => [[tx + ca * d + px * ww, Hh + y, sa * d + pz * ww], [tx + ca * d - px * ww, Hh + y, sa * d - pz * ww]];
      const a0 = p(0.1, 0, w * 0.5), a1 = p(1.6, 0.9 - (f % 3) * 0.2, w), a2 = p(3.1, 0.2 - (f % 3) * 0.3, w * 0.8), a3 = p(4.2, -1.3 - (f % 2) * 0.5, 0.05);
      gp.quad(a0[0], a0[1], a1[1], a1[0], f % 2 ? frond : frond2, null, [0, 1, 0]);
      gp.quad(a1[0], a1[1], a2[1], a2[0], f % 2 ? frond2 : frond, null, [0, 1, 0]);
      gp.quad(a2[0], a2[1], a3[1], a3[0], f % 2 ? frond : frond2, null, [0, 1, 0]);
    }
    // round tree (olive / orange)
    const gt = new G.GB(false);
    gt.cyl(0, 0, 0, 0.2, 0.14, 2.0, 4, [0.36, 0.27, 0.2], { cap: false });
    gt.sphere(0, 3.0, 0, 2.0, 5, 1, [1, 1, 1], false, 0.78); gt.cyl(1.1, 1.9, 0.6, 1.0, 0.0, 1.5, 4, [0.88, 0.88, 0.88]);
    const gc = new G.GB(false);
    gc.cyl(0, 0, 0, 0.16, 0.16, 0.8, 5, [0.36, 0.27, 0.2], { cap: false }); gc.cyl(0, 0.7, 0, 1.0, 0.0, 7.5, 7, [0.16, 0.3, 0.18]); gc.cyl(0, 0.7, 0, 1.0, 0.6, 0.01, 7, [0.14, 0.26, 0.16]);
    const gb = new G.GB(false);
    gb.sphere(0, 0.45, 0, 1.0, 5, 1, [1, 1, 1], false, 0.7);
    const kinds = {
      palm: { geo: gp.build(), tint: () => [1, 1, 1] },
      tree: { geo: gt.build(), tint: k => k === 1 ? [0.2, 0.42, 0.18] : [0.42, 0.5, 0.32] },
      cypress: { geo: gc.build(), tint: () => [1, 1, 1] },
      bush: { geo: gb.build(), tint: k => k === 3 ? [0.85, 0.16, 0.5] : k === 2 ? [0.2, 0.42, 0.18] : k === 1 ? [0.5, 0.52, 0.3] : [0.3, 0.5, 0.24] }
    };
    const SECT = 6, sz = G.HALF * 2 / SECT;
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), cc = new THREE.Color();
    G.vegMeshes = [];
    for (const name in kinds) {
      const buckets = new Map();
      for (const it of veg[name]) {
        const si = G.clamp(Math.floor((it[0] + G.HALF) / sz), 0, SECT - 1), sj = G.clamp(Math.floor((it[1] + G.HALF) / sz), 0, SECT - 1), key = si + sj * SECT;
        if (!buckets.has(key)) buckets.set(key, []); buckets.get(key).push(it);
      }
      for (const [key, list] of buckets) {
        const geo = kinds[name].geo.clone();
        const im = new THREE.InstancedMesh(geo, mat, list.length);
        let mx = 0, mz = 0; for (const it of list) { mx += it[0]; mz += it[1]; } mx /= list.length; mz /= list.length;
        let rad = 0;
        list.forEach((it, n) => {
          const s = it[2];
          e.set(name === 'palm' ? (hash(it[0] | 0, it[1] | 0, 9) - 0.5) * 0.12 : 0, it[3], 0); q.setFromEuler(e);
          v.set(it[0], it[5] || 0, it[1]); sc.set(s, name === 'palm' ? s * (0.85 + hash(it[0] | 0, it[1] | 0, 8) * 0.35) : s, s);
          m4.compose(v, q, sc); im.setMatrixAt(n, m4);
          const t = kinds[name].tint(it[4]), jt = 0.88 + hash(it[0] | 0, it[1] | 0, 4) * 0.24;
          cc.setRGB(t[0] * jt, t[1] * jt, t[2] * jt); im.setColorAt(n, cc);
          rad = Math.max(rad, Math.hypot(it[0] - mx, it[1] - mz));
        });
        geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(mx, 5, mz), rad + 14);
        im.castShadow = true; im.receiveShadow = false; im.matrixAutoUpdate = false;
        scene.add(im); G.vegMeshes.push(im);
      }
    }
  }

  // ---------------------------------------------------------------- entry point
  G.buildWorld = function (scene) {
    // base desert plane reaching the horizon
    const base = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), new THREE.MeshLambertMaterial({ color: new THREE.Color(P.sand[0], P.sand[1], P.sand[2]), map: G.mats.ground.m.map.clone() }));
    base.material.map.repeat.set(1125, 1125); base.material.map.needsUpdate = true;
    base.rotation.x = -Math.PI / 2; base.position.y = -0.03; base.receiveShadow = true; scene.add(base);
    buildGround(); buildMarkings(); buildLots(); buildRamparts(); buildSouk();
    G.buildLandmarks(scene);
    // world edge
    const E = G.HALF - 12;
    G.col.addBox(-E - 30, -E - 30, E + 30, -E, 40); G.col.addBox(-E - 30, E, E + 30, E + 30, 40); G.col.addBox(-E - 30, -E, -E, E, 40); G.col.addBox(E, -E, E + 30, E, 40);
    CH.finalize(scene);
    buildVegetation(scene);
  };
})(window.G);
