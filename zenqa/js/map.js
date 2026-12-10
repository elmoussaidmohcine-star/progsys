'use strict';
// ZENQA — the city plan: a 72×72 grid of 20 m cells, districts, roads, landmarks,
// traffic rules, static colliders and ground height. No rendering here.
(function (root) {
  const G = root.G;
  const N = G.N, C = G.CELL;
  const T = G.T = { GROUND: 0, LOT: 1, AVE: 2, STREET: 3, MSTREET: 4, ALLEY: 5, DIRT: 6, PLAZA: 7, PARK: 8, WATER: 9, SPECIAL: 10 };
  const Z = G.Z = { OUT: 0, GUELIZ: 1, HIVERNAGE: 2, MEDINA: 3, PALMERAIE: 4, MENARA: 5, AGDAL: 6, INDUSTRIAL: 7, KASBAH: 8, SOUK: 9, JEMAA: 10, KOUTOUBIA: 11 };
  G.ZONE_NAMES = ['Outskirts', 'Guéliz', 'Hivernage', 'Medina', 'Palmeraie', 'Menara Gardens', 'Agdal Gardens', 'Sidi Ghanem', 'Kasbah', 'The Souks', 'Jemaa el-Fnaa', 'Koutoubia'];

  const M = G.map = {
    type: new Uint8Array(N * N), zone: new Uint8Array(N * N),
    flow: new Uint8Array(N * N),        // bitmask of permitted travel dirs on avenue cells (0 = two-way)
    junc: new Uint8Array(N * N),        // 1 = turning/crossing permitted here
    special: new Array(N * N).fill(null),
    patch: new Uint8Array(N * N * 9),   // 3×3 surface patches per road cell: 0 road 1 sidewalk 2 median
    split: new Float32Array(N * N * 4), // x0,x1,z0,z1 split offsets from the cell centre
    specials: {}, gates: [], poi: {}
  };
  const idx = (i, j) => i + j * N;
  const inb = (i, j) => i >= 0 && j >= 0 && i < N && j < N;
  M.idx = idx; M.inb = inb;
  const typeAt = (i, j) => inb(i, j) ? M.type[idx(i, j)] : T.GROUND;
  M.typeAt = typeAt;

  function fill(i0, j0, i1, j1, t, z) {
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      if (t !== null && t !== undefined) M.type[idx(i, j)] = t;
      if (z !== null && z !== undefined) M.zone[idx(i, j)] = z;
    }
  }
  function special(name, i0, j0, i1, j1, t) {
    M.specials[name] = { name, i0, j0, i1, j1, x0: G.cellX(i0) - C / 2, z0: G.cellZ(j0) - C / 2, x1: G.cellX(i1) + C / 2, z1: G.cellZ(j1) + C / 2 };
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { M.type[idx(i, j)] = t === undefined ? T.SPECIAL : t; M.special[idx(i, j)] = name; }
  }
  function hroad(j, i0, i1, t) { for (let i = i0; i <= i1; i++) if (!G.isRoadT(M.type[idx(i, j)]) || t < M.type[idx(i, j)]) M.type[idx(i, j)] = t; }
  function vroad(i, j0, j1, t) { for (let j = j0; j <= j1; j++) if (!G.isRoadT(M.type[idx(i, j)]) || t < M.type[idx(i, j)]) M.type[idx(i, j)] = t; }
  // avenues: pairs of one-way cells, driving on the right
  function avenueH(j, i0, i1) { for (let i = i0; i <= i1; i++) { M.type[idx(i, j)] = T.AVE; M.flow[idx(i, j)] |= 8; M.type[idx(i, j + 1)] = T.AVE; M.flow[idx(i, j + 1)] |= 2; } }
  function avenueV(i, j0, j1) { for (let j = j0; j <= j1; j++) { M.type[idx(i, j)] = T.AVE; M.flow[idx(i, j)] |= 4; M.type[idx(i + 1, j)] = T.AVE; M.flow[idx(i + 1, j)] |= 1; } }
  G.isRoadT = t => t >= T.AVE && t <= T.DIRT;

  // ------------------------------------------------------------------ zones
  fill(0, 0, N - 1, N - 1, T.GROUND, Z.OUT);
  fill(4, 3, 33, 27, T.LOT, Z.GUELIZ);
  fill(4, 30, 33, 46, T.LOT, Z.HIVERNAGE);
  fill(36, 21, 64, 46, T.PARK, Z.OUT);                 // palm belt under the ramparts
  fill(38, 22, 63, 45, T.LOT, Z.MEDINA);
  fill(43, 22, 53, 27, T.LOT, Z.SOUK);
  fill(46, 36, 63, 45, T.LOT, Z.KASBAH);
  fill(36, 2, 69, 17, T.GROUND, Z.PALMERAIE);
  fill(4, 49, 30, 69, T.PARK, Z.MENARA);
  fill(31, 49, 50, 69, T.PARK, Z.AGDAL);
  fill(51, 49, 67, 64, T.LOT, Z.INDUSTRIAL);

  // ------------------------------------------------------------------ landmarks / special lots
  special('majorelle', 28, 3, 33, 6);
  special('gplaza', 16, 25, 20, 27, T.PLAZA);
  special('garage', 12, 25, 13, 27);
  special('police', 22, 21, 24, 23);
  special('bodyshop1', 28, 21, 29, 22);
  special('station', 4, 30, 10, 35);
  special('theatre', 13, 31, 17, 34);
  special('cyberpark', 28, 30, 33, 35, T.PARK);
  special('casino', 20, 37, 26, 41);
  special('clinic', 13, 43, 17, 45);
  special('koutoubia', 38, 32, 41, 35);
  fill(42, 31, 42, 35, T.PLAZA, Z.KOUTOUBIA); fill(38, 31, 41, 31, T.PLAZA, Z.KOUTOUBIA);
  fill(38, 36, 42, 36, T.PARK, Z.KOUTOUBIA); fill(38, 32, 41, 35, null, Z.KOUTOUBIA);
  fill(43, 28, 48, 33, T.PLAZA, Z.JEMAA);
  special('riad', 42, 27, 42, 28);
  special('badi', 47, 37, 51, 39);
  special('palacegarden', 54, 41, 57, 42, T.PARK);
  special('tannery', 62, 28, 63, 30);
  special('pavilion', 15, 64, 17, 65);
  fill(11, 58, 21, 63, T.WATER); fill(14, 56, 18, 57, T.PLAZA);
  fill(37, 59, 43, 63, T.WATER); fill(39, 58, 41, 58, T.PLAZA);
  special('bodyshop2', 55, 55, 56, 56);
  special('lockup', 63, 61, 64, 62);
  special('camp', 49, 9, 51, 11);

  // ------------------------------------------------------------------ roads
  avenueV(2, 2, 48); avenueV(34, 2, 48); avenueV(65, 19, 48);
  avenueH(19, 2, 66); avenueH(28, 2, 35); avenueH(47, 2, 66);
  hroad(2, 4, 33, T.STREET); hroad(2, 36, 52, T.STREET);
  for (const c of [9, 15, 21, 27]) { vroad(c, 3, 18, T.STREET); vroad(c, 21, 27, T.STREET); }
  for (const r of [7, 11, 15, 24]) hroad(r, 4, 33, T.STREET);
  for (const c of [11, 19, 27]) vroad(c, 30, 46, T.STREET);
  for (const r of [36, 42]) hroad(r, 4, 33, T.STREET);
  vroad(52, 3, 18, T.STREET);                                    // Route de la Palmeraie
  hroad(6, 38, 64, T.DIRT); hroad(14, 38, 64, T.DIRT); vroad(38, 6, 14, T.DIRT); vroad(64, 6, 14, T.DIRT);
  vroad(16, 49, 54, T.STREET);                                   // Menara approach
  hroad(55, 8, 24, T.DIRT); hroad(67, 8, 24, T.DIRT); vroad(8, 55, 67, T.DIRT); vroad(24, 55, 67, T.DIRT);
  vroad(40, 49, 57, T.STREET);                                   // Agdal approach
  for (const c of [54, 62]) vroad(c, 49, 60, T.STREET);
  for (const r of [54, 60]) hroad(r, 52, 66, T.STREET);
  // medina: main streets
  hroad(30, 36, 42, T.MSTREET); vroad(45, 34, 46, T.MSTREET); hroad(31, 49, 64, T.MSTREET);
  vroad(47, 21, 27, T.MSTREET); hroad(40, 46, 58, T.MSTREET); vroad(58, 32, 46, T.MSTREET); vroad(56, 21, 30, T.MSTREET);
  // medina: alleys
  vroad(41, 22, 29, T.ALLEY); vroad(41, 37, 43, T.ALLEY); vroad(44, 22, 27, T.ALLEY); vroad(50, 22, 30, T.ALLEY);
  vroad(53, 32, 39, T.ALLEY); vroad(61, 23, 44, T.ALLEY);
  hroad(25, 39, 62, T.ALLEY); hroad(43, 39, 62, T.ALLEY); hroad(27, 49, 62, T.ALLEY); hroad(36, 46, 57, T.ALLEY); hroad(37, 38, 44, T.ALLEY);
  hroad(34, 49, 57, T.ALLEY);

  // medina gates (wall openings): side, cell coordinate along the wall, name
  M.wall = { i0: 38, j0: 22, i1: 63, j1: 45 };
  M.gates = [
    { side: 'w', c: 30, name: 'Bab Jdid' }, { side: 'n', c: 47, name: 'Bab Doukkala' }, { side: 'n', c: 56, name: 'Bab el-Khemis' },
    { side: 'e', c: 31, name: 'Bab Debbagh' }, { side: 's', c: 45, name: 'Bab Agnaou' }, { side: 's', c: 58, name: 'Bab Ahmar' }
  ];

  // ------------------------------------------------------------------ derived road data
  const isRoad = (i, j) => G.isRoadT(typeAt(i, j));
  const isDriveSurf = (i, j) => { const t = typeAt(i, j); return G.isRoadT(t) || t === T.PLAZA; };
  M.isRoad = isRoad;
  function bits(f) { let n = 0; for (let d = 0; d < 4; d++) if (f & (1 << d)) n++; return n; }
  // junction flags
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = idx(i, j), t = M.type[k];
    if (!G.isRoadT(t)) continue;
    if (t === T.AVE) {
      const f = M.flow[k];
      if (bits(f) >= 2) { M.junc[k] = 1; continue; }
      const d = Math.log2(f) | 0, r = (d + 1) % 4, l = (d + 3) % 4;
      const outer = typeAt(i + G.DX[r], j + G.DZ[r]);
      const ti = i + G.DX[l], tj = j + G.DZ[l];
      const twinOuter = typeAt(ti + G.DX[l], tj + G.DZ[l]);
      const ahead = typeAt(i + G.DX[d], j + G.DZ[d]), behind = typeAt(i - G.DX[d], j - G.DZ[d]);
      if ((G.isRoadT(outer) && outer !== T.AVE) || (G.isRoadT(twinOuter) && twinOuter !== T.AVE) || ahead !== T.AVE || behind !== T.AVE) M.junc[k] = 1;
    } else {
      let n = 0; for (let d = 0; d < 4; d++) if (isRoad(i + G.DX[d], j + G.DZ[d])) n++;
      if (n >= 3) M.junc[k] = 1;
    }
  }
  // surface patches (road / sidewalk / median) and split lines
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k = idx(i, j), t = M.type[k];
    let sx0 = -5, sx1 = 5, sz0 = -5, sz1 = 5;
    const P = M.patch, b = k * 9;
    if (t === T.STREET) {
      for (let q = 0; q < 9; q++) P[b + q] = 1;
      P[b + 4] = 0;
      if (isDriveSurf(i, j - 1)) P[b + 1] = 0;
      if (isDriveSurf(i + 1, j)) P[b + 5] = 0;
      if (isDriveSurf(i, j + 1)) P[b + 7] = 0;
      if (isDriveSurf(i - 1, j)) P[b + 3] = 0;
    } else if (t === T.AVE) {
      const f = M.flow[k];
      if (f & 2) { sz0 = -7; sz1 = 5; } if (f & 8) { sz0 = -5; sz1 = 7; }
      if (f & 4) { sx0 = -5; sx1 = 7; } if (f & 1) { sx0 = -7; sx1 = 5; }
      if (bits(f) >= 2) {
        // crossing: all road except the outer corner
        const cx = (f & 4) ? 0 : 2, cz = (f & 2) ? 2 : 0;
        P[b + cx + cz * 3] = 1;
      } else {
        const d = Math.log2(f) | 0, horiz = (d === 1 || d === 3);
        const r = (d + 1) % 4;
        const outerRoad = isDriveSurf(i + G.DX[r], j + G.DZ[r]);
        const open = M.junc[k];
        for (let q = 0; q < 9; q++) {
          const px = q % 3, pz = (q / 3) | 0;
          const lat = horiz ? pz : px, along = horiz ? px : pz;
          // which lateral index is outer / median?
          const outerIdx = (d === 1 || d === 3) ? (d === 1 ? 2 : 0) : (d === 2 ? 0 : 2);
          const medIdx = 2 - outerIdx;
          let v = 0;
          if (lat === outerIdx) v = (along === 1 && outerRoad) ? 0 : 1;
          else if (lat === medIdx) v = (along === 1 && open) ? 0 : 2;
          P[b + q] = v;
        }
      }
    }
    M.split[k * 4] = sx0; M.split[k * 4 + 1] = sx1; M.split[k * 4 + 2] = sz0; M.split[k * 4 + 3] = sz1;
  }

  // ------------------------------------------------------------------ traffic rules
  G.MASK = {
    car: (1 << T.AVE) | (1 << T.STREET) | (1 << T.MSTREET),
    small: (1 << T.AVE) | (1 << T.STREET) | (1 << T.MSTREET) | (1 << T.ALLEY),
    medina: (1 << T.MSTREET) | (1 << T.ALLEY) | (1 << T.STREET),
    offroad: (1 << T.AVE) | (1 << T.STREET) | (1 << T.DIRT),
    ped: (1 << T.AVE) | (1 << T.STREET) | (1 << T.MSTREET) | (1 << T.ALLEY) | (1 << T.PLAZA) | (1 << T.DIRT),
    any: (1 << T.AVE) | (1 << T.STREET) | (1 << T.MSTREET) | (1 << T.ALLEY) | (1 << T.DIRT) | (1 << T.PLAZA)
  };
  function enterOK(i, j, m, mask) {
    if (!inb(i, j)) return false;
    const k = idx(i, j), t = M.type[k];
    if (!(mask & (1 << t))) return false;
    const f = M.flow[k];
    if (f) {
      if (f & (1 << m)) return true;
      if (f & (1 << ((m + 2) % 4))) return false;
      return !!M.junc[k];
    }
    return true;
  }
  function countNb(i, j, mask) { let n = 0; for (let d = 0; d < 4; d++) { const a = i + G.DX[d], b = j + G.DZ[d]; if (inb(a, b) && (mask & (1 << M.type[idx(a, b)]))) n++; } return n; }
  // legal moves from cell (i,j) with heading h; h0 = heading before entering the current junction
  M.moves = function (i, j, h, h0, mask) {
    const out = [];
    for (let m = 0; m < 4; m++) {
      if (m === (h + 2) % 4) continue;
      if (h0 >= 0 && m === (h0 + 2) % 4) continue;
      const a = i + G.DX[m], b = j + G.DZ[m];
      if (!enterOK(a, b, m, mask)) continue;
      // one-step lookahead so we never enter a cell we cannot legally leave
      let ok = countNb(a, b, mask) <= 1;
      const nh0 = M.junc[idx(a, b)] ? h0 : m;
      for (let m2 = 0; m2 < 4 && !ok; m2++) {
        if (m2 === (m + 2) % 4) continue;
        if (nh0 >= 0 && m2 === (nh0 + 2) % 4) continue;
        if (enterOK(a + G.DX[m2], b + G.DZ[m2], m2, mask)) ok = true;
      }
      if (ok) out.push(m);
    }
    if (!out.length) {     // relaxed: allow anything physically connected, finally a U-turn
      for (let m = 0; m < 4; m++) { if (m === (h + 2) % 4) continue; if (enterOK(i + G.DX[m], j + G.DZ[m], m, mask)) out.push(m); }
      if (!out.length) out.push((h + 2) % 4);
    }
    return out;
  };
  // lane offset (to the right of travel) at the boundary between cell A and its neighbour in direction m
  M.laneOff = function (i, j, m, lane) {
    const a = typeAt(i, j), b = typeAt(i + G.DX[m], j + G.DZ[m]);
    const has = t => a === t || b === t;
    if (has(T.ALLEY)) return 1.15;
    if (has(T.MSTREET)) return 1.9;
    if (has(T.DIRT)) return 2.0;
    if (has(T.PLAZA)) return 2.5;
    if (has(T.STREET)) return 2.5;
    const fa = M.flow[idx(i, j)], fb = inb(i + G.DX[m], j + G.DZ[m]) ? M.flow[idx(i + G.DX[m], j + G.DZ[m])] : 0;
    if ((fa & (1 << m)) && (fb & (1 << m))) return lane;
    return 2.5;
  };
  M.walkOff = function (i, j, m) {
    const a = typeAt(i, j), b = typeAt(i + G.DX[m], j + G.DZ[m]);
    const has = t => a === t || b === t;
    if (has(T.ALLEY)) return 1.7;
    if (has(T.MSTREET)) return 3.1;
    if (has(T.DIRT)) return 4.6;
    return 7.6;
  };
  M.speedLimit = function (t) { return t === T.AVE ? 15 : t === T.STREET ? 11 : t === T.MSTREET ? 6.5 : t === T.ALLEY ? 5 : t === T.DIRT ? 9 : 5; };

  // ------------------------------------------------------------------ ground
  // surface kind at a world point: 0 road, 1 sidewalk, 2 median, 3 paved (plaza/medina), 4 soft (sand, grass, dirt)
  M.surfaceAt = function (x, z) {
    const i = G.toCell(x), j = G.toCell(z);
    if (!inb(i, j)) return 4;
    const k = idx(i, j), t = M.type[k];
    if (t === T.STREET || t === T.AVE) {
      const lx = x - G.cellX(i), lz = z - G.cellZ(j);
      const px = lx < M.split[k * 4] ? 0 : lx < M.split[k * 4 + 1] ? 1 : 2;
      const pz = lz < M.split[k * 4 + 2] ? 0 : lz < M.split[k * 4 + 3] ? 1 : 2;
      return M.patch[k * 9 + px + pz * 3];
    }
    if (t === T.MSTREET || t === T.ALLEY || t === T.PLAZA || t === T.LOT || t === T.SPECIAL) return 3;
    if (t === T.DIRT) { return 4; }
    return 4;
  };
  M.groundY = function (x, z) { const s = M.surfaceAt(x, z); return s === 1 ? 0.15 : s === 2 ? 0.2 : 0; };
  M.zoneAt = function (x, z) { const i = G.toCell(x), j = G.toCell(z); return inb(i, j) ? M.zone[idx(i, j)] : 0; };

  // ------------------------------------------------------------------ static colliders
  const col = G.col = { boxes: [], circles: [], grid: new Array(N * N), cgrid: new Array(N * N) };
  for (let q = 0; q < N * N; q++) { col.grid[q] = []; col.cgrid[q] = []; }
  col.addBox = function (x0, z0, x1, z1, h, tag) {
    if (x1 < x0) { const t = x0; x0 = x1; x1 = t; } if (z1 < z0) { const t = z0; z0 = z1; z1 = t; }
    const b = { x0, z0, x1, z1, h: h === undefined ? 10 : h, tag: tag || null };
    col.boxes.push(b);
    const i0 = G.clamp(G.toCell(x0), 0, N - 1), i1 = G.clamp(G.toCell(x1), 0, N - 1), j0 = G.clamp(G.toCell(z0), 0, N - 1), j1 = G.clamp(G.toCell(z1), 0, N - 1);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) col.grid[idx(i, j)].push(b);
    return b;
  };
  col.addCircle = function (x, z, r, h) {
    const c = { x, z, r, h: h || 3 };
    const i = G.toCell(x), j = G.toCell(z);
    if (inb(i, j)) { col.circles.push(c); col.cgrid[idx(i, j)].push(c); }
    return c;
  };
  // highest box top under (x,z) that is not above yMax — what you can stand on
  col.floor = function (x, z, yMax) {
    const i = G.toCell(x), j = G.toCell(z); if (!inb(i, j)) return 0; const bs = col.grid[idx(i, j)]; let f = 0;
    for (let q = 0; q < bs.length; q++) { const b = bs[q]; if (b.h <= yMax && b.h > f && x > b.x0 - 0.22 && x < b.x1 + 0.22 && z > b.z0 - 0.22 && z < b.z1 + 0.22) f = b.h; }
    return f;
  };
  // nearest wall within reach whose top is between y0 and y1 — for climbing. Fills out {x,z,h}
  col.ledge = function (x, z, reach, y0, y1, out) {
    let best = reach * reach, ok = false;
    for (let j = G.toCell(z - reach); j <= G.toCell(z + reach); j++) for (let i = G.toCell(x - reach); i <= G.toCell(x + reach); i++) {
      if (!inb(i, j)) continue; const bs = col.grid[idx(i, j)];
      for (let q = 0; q < bs.length; q++) { const b = bs[q]; if (b.h <= y0 || b.h > y1) continue;
        const cx = x < b.x0 ? b.x0 : x > b.x1 ? b.x1 : x, cz = z < b.z0 ? b.z0 : z > b.z1 ? b.z1 : z, d2 = (x - cx) * (x - cx) + (z - cz) * (z - cz);
        if (d2 < best) { best = d2; ok = true; out.x = cx; out.z = cz; out.h = b.h; } }
    }
    return ok;
  };
  // push a circle (x,z,r) out of static geometry. Returns hit normal info in `out` {x,z,nx,nz,hit}
  col.resolve = function (x, z, r, out, minH) {
    out.hit = false; out.nx = 0; out.nz = 0; out.pen = 0;
    const i0 = G.toCell(x - r - 1), i1 = G.toCell(x + r + 1), j0 = G.toCell(z - r - 1), j1 = G.toCell(z + r + 1);
    for (let pass = 0; pass < 2; pass++) {
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        if (!inb(i, j)) continue;
        const k = idx(i, j), bs = col.grid[k];
        for (let q = 0; q < bs.length; q++) {
          const b = bs[q];
          if (minH && b.h < minH) continue;
          const cx = x < b.x0 ? b.x0 : x > b.x1 ? b.x1 : x, cz = z < b.z0 ? b.z0 : z > b.z1 ? b.z1 : z;
          let dx = x - cx, dz = z - cz, d2 = dx * dx + dz * dz;
          if (d2 >= r * r) continue;
          let nx, nz, pen;
          if (d2 > 1e-8) { const d = Math.sqrt(d2); nx = dx / d; nz = dz / d; pen = r - d; }
          else { // centre inside the box: push through nearest face
            const l = x - b.x0, rr = b.x1 - x, t = z - b.z0, bb = b.z1 - z, m = Math.min(l, rr, t, bb);
            if (m === l) { nx = -1; nz = 0; pen = l + r; } else if (m === rr) { nx = 1; nz = 0; pen = rr + r; }
            else if (m === t) { nx = 0; nz = -1; pen = t + r; } else { nx = 0; nz = 1; pen = bb + r; }
          }
          x += nx * pen; z += nz * pen;
          if (pen > out.pen) { out.pen = pen; out.nx = nx; out.nz = nz; }
          out.hit = true;
        }
        if (pass === 0) {
          const cs = col.cgrid[k];
          for (let q = 0; q < cs.length; q++) {
            const c = cs[q]; if (c.dead) continue;
            const dx = x - c.x, dz = z - c.z, rr = r + c.r, d2 = dx * dx + dz * dz;
            if (d2 >= rr * rr || d2 < 1e-8) continue;
            const d = Math.sqrt(d2), pen = rr - d, nx = dx / d, nz = dz / d;
            x += nx * pen; z += nz * pen;
            if (pen > out.pen) { out.pen = pen; out.nx = nx; out.nz = nz; }
            out.hit = true; out.circle = c;
          }
        }
      }
      if (!out.hit) break;
    }
    out.x = x; out.z = z;
    return out.hit;
  };
  // segment vs boxes: returns fraction t in (0..1] of first hit against boxes taller than minH, or 1 if clear
  col.ray = function (x0, z0, x1, z1, minH) {
    let best = 1;
    const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
    if (len < 1e-6) return 1;
    const steps = Math.ceil(len / (C * 0.5)) + 1;
    const seen = col._seen || (col._seen = new Set()); seen.clear();
    let li = -999, lj = -999;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps, i = G.toCell(x0 + dx * t), j = G.toCell(z0 + dz * t);
      if (i === li && j === lj) continue; li = i; lj = j;
      for (let b2 = j - 1; b2 <= j + 1; b2++) for (let a2 = i - 1; a2 <= i + 1; a2++) {
        if (!inb(a2, b2)) continue;
        const k = idx(a2, b2); if (seen.has(k)) continue; seen.add(k);
        const bs = col.grid[k];
        for (let q = 0; q < bs.length; q++) {
          const b = bs[q]; if (b.h < (minH || 2)) continue;
          let t0 = 0, t1 = best;
          if (Math.abs(dx) < 1e-9) { if (x0 < b.x0 || x0 > b.x1) continue; }
          else { let a = (b.x0 - x0) / dx, c = (b.x1 - x0) / dx; if (a > c) { const w = a; a = c; c = w; } if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1) continue; }
          if (Math.abs(dz) < 1e-9) { if (z0 < b.z0 || z0 > b.z1) continue; }
          else { let a = (b.z0 - z0) / dz, c = (b.z1 - z0) / dz; if (a > c) { const w = a; a = c; c = w; } if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1) continue; }
          if (t0 < best) best = t0;
        }
      }
    }
    return best;
  };
  col.los = (x0, z0, x1, z1) => col.ray(x0, z0, x1, z1, 3) >= 1;

  // ------------------------------------------------------------------ BFS distance field over drivable cells
  M.bfs = function (ti, tj, mask, out) {
    out = out || new Int16Array(N * N); out.fill(-1);
    if (!inb(ti, tj)) return out;
    const q = M._q || (M._q = new Int32Array(N * N)); let qh = 0, qt = 0;
    out[idx(ti, tj)] = 0; q[qt++] = idx(ti, tj);
    while (qh < qt) {
      const k = q[qh++], i = k % N, j = (k / N) | 0, d = out[k];
      for (let m = 0; m < 4; m++) {
        const a = i + G.DX[m], b = j + G.DZ[m];
        if (!inb(a, b)) continue;
        const k2 = idx(a, b);
        if (out[k2] >= 0 || !(mask & (1 << M.type[k2]))) continue;
        out[k2] = d + 1; q[qt++] = k2;
      }
    }
    return out;
  };
  // nearest cell matching mask to a world point (spiral search)
  M.nearestRoad = function (x, z, mask, maxR) {
    const ci = G.toCell(x), cj = G.toCell(z);
    for (let r = 0; r <= (maxR || 12); r++) {
      let best = null, bd = 1e9;
      for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) {
        if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== r || !inb(i, j)) continue;
        if (!(mask & (1 << M.type[idx(i, j)]))) continue;
        const d = G.dist(x, z, G.cellX(i), G.cellZ(j)); if (d < bd) { bd = d; best = [i, j]; }
      }
      if (best) return best;
    }
    return null;
  };

  // ------------------------------------------------------------------ points of interest (world coords)
  const cx = G.cellX, cz = G.cellZ;
  M.poi = {
    start: { x: cx(12) + 10, z: cz(27) + 4, th: 0 },
    hamza: { x: cx(12) + 10, z: cz(27) + 1 },
    omar: { x: cx(8), z: cz(31) - 2 },
    zineb: { x: cx(46) + 3, z: cz(26) },
    karim: { x: cx(51) + 4, z: cz(10) },
    juice: { x: cx(45) + 10, z: cz(29) + 6 },
    stationCab: { x: cx(7), z: cz(30) - 4 },
    hotel: { x: cx(27), z: cz(39) },
    majorelleGate: { x: cx(27), z: cz(5) },
    casinoLot: { x: cx(23), z: cz(41) - 2 },
    lockup: { x: cx(63) + 10, z: cz(61) - 6 },
    pavilion: { x: cx(16), z: cz(57) - 6 },
    riad: { x: cx(43) - 6, z: cz(28) - 10 },
    police: { x: cx(23), z: cz(21) - 14 },
    clinic: { x: cx(15), z: cz(46) + 14 },
    bodyshop1: { x: cx(27) + 2, z: cz(22) - 10 },
    bodyshop2: { x: cx(56) - 10, z: cz(54) + 2 }
  };
})(typeof window !== 'undefined' ? window : globalThis);
