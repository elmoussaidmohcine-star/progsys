'use strict';
// ZENQA — hand-built places: Koutoubia, Jemaa el-Fnaa, Majorelle, Menara, the station, garages…
(function (G) {
  const M = G.map, T = G.T, hex = G.hex, mul = G.mul, hash = G.hash, cx = G.cellX, cz = G.cellZ;

  G.buildLandmarks = function (scene) {
    const P = G.PAL, CH = G.CH, S = M.specials, facadeBox = G.facadeBox, house = G.house, gq = G.gq;
    const plain = (x, z) => CH.g('plain', x, z);
    const addProp = G.addProp, addPalm = G.addPalm, addTree = G.addTree, addBush = G.addBush, addCypress = G.addCypress;
    G.shops = [];        // {x,z,kind,label,price,heal}
    G.signs = [];
    function sign(lines, w, h, bg, fg, x, y, z, ry, o) { const m = G.makeSign(lines, w, h, bg, fg, o); m.position.set(x, y, z); m.rotation.y = ry || 0; m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m); G.signs.push(m); return m; }
    function water(x0, z0, x1, z1, y) { CH.g('water', (x0 + x1) / 2, (z0 + z1) / 2).quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [1, 1, 1]); }
    function basin(x0, z0, x1, z1, rimH, col) {
      const rw = 1.4, pg = plain((x0 + x1) / 2, (z0 + z1) / 2);
      gq('paved', x0, z0, x1, z1, 0.02, mul(P.walk, 0.8), 0.5);
      water(x0 + rw, z0 + rw, x1 - rw, z1 - rw, rimH - 0.25);
      for (const b of [[x0, z0, x1, z0 + rw], [x0, z1 - rw, x1, z1], [x0, z0, x0 + rw, z1], [x1 - rw, z0, x1, z1]]) { plain((b[0] + b[2]) / 2, (b[1] + b[3]) / 2).box(b[0], 0, b[1], b[2], rimH, b[3], col); }
      G.col.addBox(x0, z0, x1, z1, rimH);
    }
    // a building with an open drive-in bay. door on side dir (0 N,1 E,2 S,3 W) centred at (dx,dz) on the facade line
    function bayBuilding(dx, dz, dir, bayW, depth, H, col, sideW) {
      const ux = -G.DX[dir], uz = -G.DZ[dir];       // inward
      const vx = -uz, vz = ux;                      // lateral
      const B = (u0, v0, u1, v1, y0, y1, c, mat, o) => {
        const ax = dx + ux * u0 + vx * v0, az = dz + uz * u0 + vz * v0, bx = dx + ux * u1 + vx * v1, bz = dz + uz * u1 + vz * v1;
        const X0 = Math.min(ax, bx), X1 = Math.max(ax, bx), Z0 = Math.min(az, bz), Z1 = Math.max(az, bz);
        if (mat) facadeBox(X0, Z0, X1, Z1, y0, y1, mat, c, 'nesw', 0.78); else plain((X0 + X1) / 2, (Z0 + Z1) / 2).box(X0, y0, Z0, X1, y1, Z1, c, o);
        return [X0, Z0, X1, Z1];
      };
      const hw = bayW / 2, sw = sideW || 5;
      let r;
      r = B(0, -hw - sw, depth, -hw, 0, H, col, 'metal'); G.col.addBox(r[0], r[1], r[2], r[3], H);
      r = B(0, hw, depth, hw + sw, 0, H, col, 'metal'); G.col.addBox(r[0], r[1], r[2], r[3], H);
      r = B(depth, -hw - sw, depth + 0.8, hw + sw, 0, H, col, 'metal'); G.col.addBox(r[0], r[1], r[2], r[3], H);
      B(0, -hw, depth, hw, H - 0.5, H, mul(col, 0.9), null, { bottom: true });
      B(0, -hw, 0.5, hw, 4.3, H, mul(col, 0.95), null, { bottom: true });
      B(0.05, -hw, depth, hw, 0.0, 0.03, [0.25, 0.25, 0.27], null);
      // inner faces so the bay does not look hollow
      const pg = plain(dx, dz), ic = mul(col, 0.55);
      const Q = (u0, v0, u1, v1, hint) => { const a = [dx + ux * u0 + vx * v0, 0, dz + uz * u0 + vz * v0], b = [dx + ux * u1 + vx * v1, 0, dz + uz * u1 + vz * v1]; pg.quad(a, b, [b[0], H - 0.5, b[2]], [a[0], H - 0.5, a[2]], ic, null, hint); };
      Q(0, -hw + 0.02, depth, -hw + 0.02, [vx, 0, vz]); Q(0, hw - 0.02, depth, hw - 0.02, [-vx, 0, -vz]); Q(depth - 0.02, -hw, depth - 0.02, hw, [-ux, 0, -uz]);
      G.lamps.push([dx + ux * depth * 0.5, H - 1, dz + uz * depth * 0.5, 2]);
      return { x: dx + ux * depth * 0.5, z: dz + uz * depth * 0.5, th: G.DIR_ANG[dir], ox: dx - ux * 0.2, oz: dz - uz * 0.2 };
    }
    G.bodyshops = [];

    // ============================================================ KOUTOUBIA
    {
      G.facadeMat('minaret', G.facade(11, 52, 128, 512, (o) => {
        const pan = '#f1d3a6', dk = '#7a4f33', dk2 = '#5a3824';
        o.arch(3.9, 0, 3.2, 5.6, pan, 1.2); o.arch(4.4, 0, 2.2, 4.8, dk2, 1.2);
        o.r(1.2, 8.5, 8.6, 9.5, pan); o.r(1.5, 8.8, 8.0, 8.9, '#d9a878');
        o.arch(2.2, 9.6, 2.8, 6.8, pan, 1.3); o.arch(2.6, 9.6, 2.0, 6.0, dk, 1.3); o.arch(6.0, 9.6, 2.8, 6.8, pan, 1.3); o.arch(6.4, 9.6, 2.0, 6.0, dk, 1.3);
        o.r(1.2, 20.5, 8.6, 10.5, pan); o.r(1.5, 20.8, 8.0, 9.9, '#d9a878'); o.arch(3.4, 21.6, 4.2, 8.4, pan, 1.25); o.arch(4.0, 21.6, 3.0, 7.4, dk, 1.25);
        for (let k = 0; k < 6; k++) o.line(4.0 + k * 0.6, 21.6, 4.0 + k * 0.6, 28, '#b98a5e', 1);
        o.r(1.2, 33, 8.6, 9.5, pan); o.r(1.5, 33.3, 8.0, 8.9, '#d9a878');
        for (let k = 0; k < 3; k++) { o.arch(1.9 + k * 2.6, 34, 2.0, 6.5, pan, 1.3); o.arch(2.2 + k * 2.6, 34, 1.4, 5.8, dk, 1.3); }
        o.r(0, 45.2, 11, 3.6, '#e9dcc0'); o.r(0, 45.6, 11, 2.8, '#2f9a94');
        for (let k = 0; k < 11; k++) { o.ctx.save(); o.ctx.translate((k + 0.5) / 11 * 128, 512 - 47 * 512 / 52); o.ctx.rotate(Math.PI / 4); o.ctx.fillStyle = '#f2ead6'; o.ctx.fillRect(-4, -4, 8, 8); o.ctx.restore(); }
        o.r(0, 49.6, 11, 0.4, '#e9dcc0');
      }));
      G.mats.minaret.bay = 0; G.mats.minaret.fh = 0;
      G.facadeMat('arcade', G.facade(6, 9, 128, 256, (o) => {
        o.arch(1.2, 0.6, 3.6, 6.8, '#f1d7b0', 1.1); o.arch(1.7, 0.6, 2.6, 6.0, '#c99a6e', 1.1);
        o.r(2.6, 4.2, 0.8, 1.2, '#4a2f20'); o.r(0, 8.4, 6, 0.6, 'rgba(255,255,255,0.3)');
      }));
      G.mats.arcade.bay = 6; G.mats.arcade.fh = 9;
      const col = P.sandstone;
      // prayer hall
      const hx0 = 48, hx1 = 98, hz0 = -60, hz1 = -8;
      facadeBox(hx0, hz0, hx1, hz1, 0, 9, 'arcade', col, 'nesw', 0.78);
      const pg = plain(73, -34);
      pg.quad([hx0, 9, hz1], [hx1, 9, hz1], [hx1, 9, hz0], [hx0, 9, hz0], mul(col, 0.9));
      for (let k = 0; k < 6; k++) { const a = hx0 + 2 + k * 8; pg.gable(a, 9, hz0 + 2, a + 6.4, hz1 - 2, 2.6, P.green, false, mul(col, 0.95)); }
      G.col.addBox(hx0, hz0, hx1, hz1, 11);
      // minaret
      const mx0 = 99, mx1 = 110, mz0 = -75, mz1 = -64, mxc = 104.5, mzc = -69.5;
      facadeBox(mx0, mz0, mx1, mz1, 0, 52, 'minaret', col, 'nesw', 0.82);
      const pm = plain(mxc, mzc);
      pm.quad([mx0, 52, mz1], [mx1, 52, mz1], [mx1, 52, mz0], [mx0, 52, mz0], mul(col, 0.85));
      for (let k = 0; k < 5; k++) for (const s of [0, 1]) {
        const a = k * 2.4;
        pm.box(mx0 + a, 52, s ? mz1 - 0.7 : mz0, mx0 + a + 1.4, 53.6, s ? mz1 : mz0 + 0.7, col, { botShade: 1 });
        pm.box(s ? mx1 - 0.7 : mx0, 52, mz0 + a, s ? mx1 : mx0 + 0.7, 53.6, mz0 + a + 1.4, col, { botShade: 1 });
      }
      pm.box(mxc - 2.8, 52, mzc - 2.8, mxc + 2.8, 62.5, mzc + 2.8, mul(col, 1.03), { botShade: 0.9 });
      for (const s of [-1, 1]) { pm.box(mxc - 0.9, 54, mzc + s * 2.82 - 0.02, mxc + 0.9, 59.5, mzc + s * 2.82 + 0.02, [0.36, 0.22, 0.15], { botShade: 1 }); pm.box(mxc + s * 2.82 - 0.02, 54, mzc - 0.9, mxc + s * 2.82 + 0.02, 59.5, mzc + 0.9, [0.36, 0.22, 0.15], { botShade: 1 }); }
      pm.sphere(mxc, 62.5, mzc, 2.5, 8, 3, mul(col, 1.05), true, 1.1);
      pm.cyl(mxc, 65, mzc, 0.12, 0.08, 6.5, 5, [0.85, 0.68, 0.2]);
      pm.sphere(mxc, 66.6, mzc, 0.95, 6, 2, [0.92, 0.74, 0.22]); pm.sphere(mxc, 68.6, mzc, 0.7, 6, 2, [0.92, 0.74, 0.22]); pm.sphere(mxc, 70.2, mzc, 0.48, 6, 2, [0.92, 0.74, 0.22]);
      G.col.addBox(mx0, mz0, mx1, mz1, 60);
      G.lamps.push([mxc, 57, mz1 + 0.5, 3], [mxc, 57, mz0 - 0.5, 3], [mx0 - 0.5, 57, mzc, 3], [mx1 + 0.5, 57, mzc, 3]);
      // gardens and esplanade
      for (let k = 0; k < 6; k++) { addPalm(44 + k * 11, -4, 1.0); addTree(46, -72 + k * 10, 1.1, 1); }
      for (let k = 0; k < 4; k++) { addBush(60 + k * 9, -70, 1.4, 0); addTree(114, -56 + k * 13, 1.0, 1); }
      // calèche rank on the esplanade
      for (let k = 0; k < 4; k++) addProp('caleche', 131, -86 + k * 17, Math.PI);
      for (let k = 0; k < 5; k++) addProp('lamp', 123, -95 + k * 22, Math.PI / 2);
    }

    // ============================================================ JEMAA EL-FNAA
    {
      const x0 = 140, z0 = -160;
      for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
        const sx = x0 + 28 + c * 11.5, sz = z0 + 26 + r * 10.5;
        addProp('stall', sx, sz, 0);
        if ((r + c) % 2 === 0) G.lamps.push([sx, 3.3, sz, 2]);
        if (c === 2 && r % 2 === 0) G.shops.push({ x: sx, z: sz + 3.2, kind: 'food', label: 'Bowl of harira', price: 25, heal: 60 });
      }
      for (let c = 0; c < 8; c++) {
        const sx = x0 + 18 + c * 11.5, sz = z0 + 102;
        addProp('juice', sx, sz, Math.PI);
        G.lamps.push([sx, 2.9, sz - 0.5, 2]);
        G.shops.push({ x: sx, z: sz - 2.6, kind: 'juice', label: 'Fresh orange juice', price: 10, heal: 30 });
      }
      for (let k = 0; k < 9; k++) { const px = x0 + 10 + hash(k, 1, 600) * 100, pz = z0 + 74 + hash(k, 2, 601) * 20; addProp('parasol', px, pz, hash(k, 3, 602) * 6); }
      for (let k = 0; k < 6; k++) { addProp('lamp', x0 + 10 + k * 20, z0 + 8, 0); addProp('lamp', x0 + 10 + k * 20, z0 + 113, Math.PI); }
      for (let k = 0; k < 5; k++) addProp('crate', x0 + 14 + hash(k, 4, 603) * 90, z0 + 16 + hash(k, 5, 604) * 6, hash(k, 6, 605) * 6);
      addProp('donkey', x0 + 22, z0 + 21, 1.9); addProp('donkey', x0 + 71, z0 + 19, -1.2); addProp('donkey', x0 + 96, z0 + 23, 0.4);
      sign(['CAFÉ DES CONTEURS', 'terrasse panoramique'], 15, 2.6, '#7a1f1f', '#f3e3c0', x0 + 60, 9.2, z0 - 0.3, 0, { border: '#d9a02a' });
      sign(['HÔTEL ALI BABOUCHE'], 14, 1.8, '#1f3f7a', '#f3e3c0', x0 + 120.3, 8.4, z0 + 50, -Math.PI / 2);
      M.poi.juice = { x: x0 + 18 + 4 * 11.5, z: z0 + 96 };
      G.parkSpots.push({ x: x0 + 6, z: z0 + 40, th: 0, types: ['moped'] }, { x: x0 + 6, z: z0 + 44, th: 0.2, types: ['moped'] }, { x: x0 + 112, z: z0 + 20, th: 1.6, types: ['trike'] }, { x: x0 + 8, z: z0 + 112, th: 1.57, types: ['taxi'] });
    }

    // ============================================================ RIAD (safehouse)
    {
      const s = S.riad, col = hex(0xd68f6e);
      const top = house(s.x0, s.z0, s.x1, s.z1, { gh: 3.6, floors: 2, fh: 3.3, styleG: 'plasterG', styleU: 'plaster', col, gSides: 'e' });
      G.col.addBox(s.x0, s.z0, s.x1, s.z1, top);
      const pg = plain(s.x1, -150);
      pg.box(s.x1, 3.0, -153, s.x1 + 1.6, 3.15, -147, hex(0x2f5fb3), { bottom: true });
      pg.cbox(s.x1 + 0.4, 2.2, -153.2, 0.3, 0.5, 0.3, [0.85, 0.65, 0.25], { bottom: true }); G.lamps.push([s.x1 + 0.5, 2.5, -153.2, 1]);
      sign(['RIAD ZENQA'], 4.2, 0.9, '#f2ede4', '#2f5fb3', s.x1 + 0.08, 4.1, -150, Math.PI / 2, { border: '#2f5fb3' });
      M.poi.riad = { x: s.x1 + 3.2, z: -150 };
      G.parkSpots.push({ x: s.x1 + 5.2, z: -147, th: 0.3, types: ['m103'], keep: true });   // Sfeygua's own 103, outside the riad
      addBush(s.x1 + 0.9, -146.4, 1.0, 3, 0.4);
    }

    // ============================================================ GARAGE ATLAS (start)
    {
      const s = S.garage, col = hex(0x8fa3ad);
      facadeBox(s.x0 + 2, s.z0 + 2, s.x1 - 2, s.z1 - 24, 0, 6.6, 'metal', col, 'nesw', 0.78, 7);
      plain(s.x0 + 20, s.z0 + 18).box(s.x0 + 2, 6.6, s.z0 + 2, s.x1 - 2, 7.0, s.z1 - 24, mul(col, 0.8), { botShade: 1 });
      G.col.addBox(s.x0 + 2, s.z0 + 2, s.x1 - 2, s.z1 - 24, 7);
      gq('asphalt', s.x0, s.z1 - 24, s.x1, s.z1, 0.02, mul(P.asphalt, 1.15), 0.2);
      sign(['GARAGE ATLAS', 'mécanique · tôlerie · pneus'], 22, 3.0, '#1f3f7a', '#ffd23a', s.x0 + 20, 8.6, s.z1 - 23.9, 0, { border: '#ffd23a' });
      plain(s.x0 + 20, s.z1 - 24).box(s.x0 + 8.6, 6.6, s.z1 - 24.3, s.x0 + 31.4, 10.4, s.z1 - 24.05, hex(0x16305f), { bottom: true, botShade: 1 });
      addProp('tyres', s.x0 + 5, s.z1 - 21, 0); addProp('tyres', s.x0 + 7.2, s.z1 - 21.5, 1); addProp('crate', s.x1 - 5, s.z1 - 21, 0.3); addProp('cone', s.x1 - 9, s.z1 - 14, 0);
      addProp('lamp', s.x0 + 2, s.z1 - 2, 0); addProp('lamp', s.x1 - 2, s.z1 - 2, 0);
      M.poi.hamza = { x: s.x0 + 14, z: s.z1 - 16 };
      M.poi.start = { x: s.x0 + 20, z: s.z1 - 9, th: 0 };
      M.poi.garageTrike = { x: s.x0 + 28, z: s.z1 - 14, th: 0.3 };
      G.parkSpots.push({ x: s.x0 + 8, z: s.z1 - 8, th: 0.2, types: ['hatch'], keep: true });
    }

    // ============================================================ GUÉLIZ PLAZA
    {
      const s = S.gplaza, mx = (s.x0 + s.x1) / 2, mz = (s.z0 + s.z1) / 2, pg = plain(mx, mz);
      const zb = CH.g('zellige', mx, mz);
      for (let k = 0; k < 8; k++) {
        const a = k / 8 * 6.283, b = (k + 1) / 8 * 6.283, r = 7;
        zb.quad([mx + Math.cos(a) * r, 0, mz + Math.sin(a) * r], [mx + Math.cos(b) * r, 0, mz + Math.sin(b) * r], [mx + Math.cos(b) * r, 0.9, mz + Math.sin(b) * r], [mx + Math.cos(a) * r, 0.9, mz + Math.sin(a) * r], [1, 1, 1], [0, 0, 2.7, 0, 2.7, 0.45, 0, 0.45], [Math.cos(a) + Math.cos(b), 0, Math.sin(a) + Math.sin(b)]);
      }
      pg.cyl(mx, 0.86, mz, 7.3, 6.5, 0.12, 8, P.white, { rot: 0 });
      CH.g('water', mx, mz).quad([mx - 4.6, 0.75, mz + 4.6], [mx + 4.6, 0.75, mz + 4.6], [mx + 4.6, 0.75, mz - 4.6], [mx - 4.6, 0.75, mz - 4.6], [1, 1, 1]);
      pg.cyl(mx, 0, mz, 0.7, 0.5, 2.6, 8, P.white); pg.cyl(mx, 2.6, mz, 1.8, 1.5, 0.3, 8, P.white, { capBottom: true }); pg.cyl(mx, 2.9, mz, 0.3, 0.2, 1.2, 6, P.white);
      G.col.addCircle(mx, mz, 7.2, 1);
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { addPalm(mx + a * 40, mz + b * 22, 1.1); addPalm(mx + a * 20, mz + b * 22, 0.95); addProp('lamp', mx + a * 30, mz + b * 14, 0); addProp('bench', mx + a * 14, mz + b * 9, a > 0 ? Math.PI / 2 : -Math.PI / 2); }
      addProp('parasol', mx - 34, mz - 6, 0); addProp('table', mx - 30, mz - 2, 0); addProp('table', mx + 31, mz + 4, 1); addProp('parasol', mx + 35, mz + 1, 0);
      G.parkSpots.push({ x: mx - 44, z: mz + 26, th: 1.57, types: ['moped'] });
    }

    // ============================================================ POLICE
    {
      const s = S.police, col = hex(0xe9ecee);
      const bx0 = s.x0 + 4, bx1 = s.x1 - 16, bz0 = s.z0 + 4, bz1 = s.z1 - 22;
      const top = house(bx0, bz0, bx1, bz1, { gh: 4, floors: 2, fh: 3.2, styleG: 'apt', styleU: 'apt', col, cornice: true });
      plain(s.x0 + 24, s.z0 + 20).box(bx0 - 0.05, 3.3, bz0 - 0.05, bx1 + 0.05, 4.0, bz1 + 0.05, hex(0x1f3f8f), { top: false, botShade: 1 });
      G.col.addBox(bx0, bz0, bx1, bz1, top);
      gq('asphalt', s.x0, bz1 + 2, s.x1, s.z1, 0.02, mul(P.asphalt, 1.1), 0.2);
      sign(['COMMISSARIAT', 'sûreté nationale'], 14, 2.2, '#1f3f8f', '#ffffff', (bx0 + bx1) / 2, 5.6, bz1 + 0.1, 0);
      const pg = plain(bx1 + 6, bz1);
      pg.cyl(bx1 + 6, 0, bz1 - 4, 0.09, 0.06, 11, 5, [0.8, 0.8, 0.8]); CH.g('plainDS', bx1 + 6, bz1).quad([bx1 + 6.1, 8.6, bz1 - 4], [bx1 + 9.4, 8.6, bz1 - 4], [bx1 + 9.4, 10.8, bz1 - 4], [bx1 + 6.1, 10.8, bz1 - 4], hex(0xc1272d));
      CH.g('plainDS', bx1 + 6, bz1).cyl(bx1 + 7.75, 9.5, bz1 - 3.97, 0.55, 0.55, 0.0, 5, hex(0x006233), { cap: true });
      for (let k = 0; k < 3; k++) G.parkSpots.push({ x: s.x0 + 12 + k * 9, z: s.z1 - 9, th: Math.PI, types: ['police'], keep: true });
      M.poi.police = { x: s.x0 + 40, z: s.z1 - 14 };
      addProp('lamp', s.x1 - 3, s.z1 - 3, 0); addProp('barrier', s.x0 + 2, s.z1 - 18, 1.57);
    }

    // ============================================================ BODY SHOPS + LOCKUP
    {
      const s1 = S.bodyshop1, c1 = hex(0xd9a02a);
      const b1 = bayBuilding(s1.x0 + 3, (s1.z0 + s1.z1) / 2, 3, 9, 16, 6.2, c1, 8);
      sign(['TÔLERIE EXPRESS', 'peinture · 150 DH'], 12, 2.0, '#16181c', '#ffd23a', s1.x0 + 2.9, 7.4, (s1.z0 + s1.z1) / 2, -Math.PI / 2, { border: '#ffd23a' });
      plain(s1.x0 + 3, s1.z0 + 20).box(s1.x0 + 2.95, 6.2, s1.z0 + 13.5, s1.x0 + 3.3, 8.6, s1.z0 + 26.5, hex(0x16181c), { bottom: true, botShade: 1 });
      G.bodyshops.push(b1);
      const s2 = S.bodyshop2, c2 = hex(0x4f8f9a);
      const b2 = bayBuilding((s2.x0 + s2.x1) / 2, s2.z0 + 3, 0, 9, 16, 6.2, c2, 8);
      sign(['TÔLERIE SIDI GHANEM', 'peinture · 150 DH'], 12, 2.0, '#16181c', '#7fe0e0', (s2.x0 + s2.x1) / 2, 7.4, s2.z0 + 2.9, Math.PI, { border: '#7fe0e0' });
      plain(s2.x0 + 20, s2.z0 + 3).box(s2.x0 + 13.5, 6.2, s2.z0 + 2.95, s2.x0 + 26.5, 8.6, s2.z0 + 3.3, hex(0x16181c), { bottom: true, botShade: 1 });
      G.bodyshops.push(b2);
      const s3 = S.lockup, c3 = hex(0x9a8f84);
      const b3 = bayBuilding((s3.x0 + s3.x1) / 2, s3.z0 + 3, 0, 10, 18, 6.8, c3, 9);
      sign(['ENTREPÔT 14'], 6, 1.2, '#2a2a2a', '#e8e4da', (s3.x0 + s3.x1) / 2, 7.6, s3.z0 + 2.9, Math.PI);
      plain(s3.x0 + 20, s3.z0 + 3).box(s3.x0 + 16.5, 6.8, s3.z0 + 2.95, s3.x0 + 23.5, 8.4, s3.z0 + 3.3, hex(0x2a2a2a), { bottom: true, botShade: 1 });
      M.poi.lockup = { x: b3.x, z: b3.z }; M.poi.lockupDoor = { x: b3.ox, z: b3.oz - 6 };
      M.poi.bodyshop1 = { x: b1.x, z: b1.z }; M.poi.bodyshop2 = { x: b2.x, z: b2.z };
    }

    // ============================================================ TRAIN STATION
    {
      const s = S.station, col = hex(0xe6c8a2);
      const bx0 = s.x0 + 10, bx1 = s.x1 - 10, bz0 = s.z0 + 44, bz1 = s.z1 - 6, mx = (bx0 + bx1) / 2;
      gq('paved', s.x0, s.z0, s.x1, s.z0 + 44, 0.02, P.plaza, 0.25);
      facadeBox(bx0, bz0, mx - 14, bz1, 0, 10.5, 'hotel', col, 'nesw', 0.78); facadeBox(mx + 14, bz0, bx1, bz1, 0, 10.5, 'hotel', col, 'nesw', 0.78);
      const pg = plain(mx, bz0);
      pg.quad([bx0, 10.5, bz1], [bx1, 10.5, bz1], [bx1, 10.5, bz0], [bx0, 10.5, bz0], mul(col, 0.85));
      pg.archWall('x', mx - 14, mx + 14, bz0 - 1, 2.2, 0, 16.5, mx, 17, 5.5, mul(col, 1.04), { seg: 12, colIn: mul(col, 0.7) });
      facadeBox(mx - 14, bz0 + 0.1, mx + 14, bz1, 10.5, 16.5, 'hotel', col, 'esw');
      pg.quad([mx - 14, 16.5, bz1], [mx + 14, 16.5, bz1], [mx + 14, 16.5, bz0], [mx - 14, 16.5, bz0], mul(col, 0.85));
      CH.g('glassy', mx, bz0).quad([mx - 8.5, 0, bz0 + 2], [mx + 8.5, 0, bz0 + 2], [mx + 8.5, 14, bz0 + 2], [mx - 8.5, 14, bz0 + 2], [0.35, 0.5, 0.58]);
      for (let k = -3; k <= 3; k++) pg.box(mx + k * 2.6 - 0.08, 0, bz0 + 1.85, mx + k * 2.6 + 0.08, 14, bz0 + 2.0, [0.25, 0.2, 0.16], { botShade: 1 });
      pg.cyl(mx, 0, 0, 0, 0, 0, 3, col);
      sign(['GARE DE MARRAKECH'], 20, 1.9, '#e6c8a2', '#5a2f1f', mx, 15.2, bz0 - 2.15, Math.PI);
      G.col.addBox(bx0, bz0, mx - 8.5, bz1, 12); G.col.addBox(mx + 8.5, bz0, bx1, bz1, 12); G.col.addBox(mx - 8.5, bz0 + 2, mx + 8.5, bz1, 12);
      for (let k = 0; k < 6; k++) { addPalm(s.x0 + 14 + k * 22, s.z0 + 36, 1.0); if (k % 2) addProp('lamp', s.x0 + 25 + k * 22, s.z0 + 30, 0); }
      for (let k = 0; k < 3; k++) G.parkSpots.push({ x: s.x0 + 52 + k * 7, z: s.z0 + 9, th: Math.PI / 2, types: ['taxi'], keep: k === 0 });
      addProp('bench', mx - 22, bz0 - 4, Math.PI); addProp('bench', mx + 22, bz0 - 4, Math.PI); addProp('bin', mx + 12, bz0 - 5, 0);
      M.poi.omar = { x: mx - 14, z: s.z0 + 20 }; M.poi.stationCab = { x: s.x0 + 52, z: s.z0 + 9, th: Math.PI / 2 }; M.poi.stationFare = { x: mx + 6, z: s.z0 + 12 };
    }

    // ============================================================ THÉÂTRE ROYAL
    {
      const s = S.theatre, col = hex(0xe9d3b4), mx = (s.x0 + s.x1) / 2;
      const bx0 = s.x0 + 14, bx1 = s.x1 - 14, bz0 = s.z0 + 22, bz1 = s.z1 - 8;
      facadeBox(bx0, bz0, bx1, bz1, 0, 13, 'hotel', col, 'nesw', 0.78);
      const pg = plain(mx, bz0);
      pg.box(bx0 - 1, 13, bz0 - 1, bx1 + 1, 13.8, bz1 + 1, P.white, { bottom: true, botShade: 1 });
      pg.sphere(mx, 13.8, (bz0 + bz1) / 2 + 4, 13, 12, 3, hex(0xd6c2a0), true, 0.8);
      pg.box(bx0 + 6, 9.5, bz0 - 9, bx1 - 6, 11, bz0, P.white, { bottom: true, botShade: 1 });
      pg.gable(bx0 + 6, 11, bz0 - 9, bx1 - 6, bz0, 2.6, mul(col, 0.95), true, P.white);
      for (let k = 0; k < 7; k++) { const px = bx0 + 8 + k * ((bx1 - bx0 - 16) / 6); pg.cyl(px, 0, bz0 - 7.6, 0.75, 0.65, 9.5, 8, P.white, { cap: false }); G.col.addCircle(px, bz0 - 7.6, 0.8, 9); }
      pg.box(bx0 + 4, 0, bz0 - 11.5, bx1 - 4, 0.5, bz0, mul(P.white, 0.9)); G.col.addBox(bx0, bz0, bx1, bz1, 14);
      sign(['THÉÂTRE ROYAL'], 16, 1.5, '#f2ede4', '#7a1f1f', mx, 10.25, bz0 - 9.06, Math.PI);
      gq('paved', s.x0, s.z0, s.x1, s.z1, 0.02, P.plaza, 0.25);
      for (let k = 0; k < 5; k++) { addPalm(s.x0 + 6, s.z0 + 6 + k * 17, 1.05); addPalm(s.x1 - 6, s.z0 + 6 + k * 17, 1.05); }
    }

    // ============================================================ CASINO
    {
      const s = S.casino, col = hex(0xf0dcc2), mx = (s.x0 + s.x1) / 2;
      const bx0 = s.x0 + 20, bx1 = s.x1 - 20, bz0 = s.z0 + 6, bz1 = s.z0 + 58;
      const top = house(bx0, bz0, bx1, bz1, { gh: 3.5, floors: 5, fh: 3.5, styleG: 'hotel', styleU: 'hotel', col, cornice: true, parapet: 1.2 });
      G.col.addBox(bx0, bz0, bx1, bz1, top);
      const pg = plain(mx, bz1);
      pg.pyramid(mx - 12, top, bz0 + 14, mx + 12, bz1 - 14, 7, P.green);
      pg.box(mx - 11, 5.2, bz1, mx + 11, 6.0, bz1 + 9, P.white, { bottom: true, botShade: 1 });
      for (const a of [-10, 10]) for (const b of [3, 8.2]) { pg.cyl(mx + a, 0, bz1 + b, 0.45, 0.4, 5.2, 8, P.white, { cap: false }); G.col.addCircle(mx + a, bz1 + b, 0.5, 5); }
      sign(['GRAND CASINO', "de l'hivernage"], 16, 2.6, '#12312e', '#f0c040', mx, 7.6, bz1 + 9.05, 0, { border: '#f0c040', glow: 0.6 });
      pg.box(mx - 8.3, 6.0, bz1 + 8.7, mx + 8.3, 9.2, bz1 + 9.0, hex(0x0c2421), { bottom: true, botShade: 1 });
      gq('asphalt', s.x0 + 2, bz1 + 12, s.x1 - 2, s.z1 - 1, 0.02, mul(P.asphalt, 1.12), 0.2);
      const mk = CH.g('mark', mx, s.z1 - 10);
      for (let k = 0; k <= 12; k++) { const px = s.x0 + 16 + k * 9; mk.quad([px - 0.06, 0.05, s.z1 - 2], [px + 0.06, 0.05, s.z1 - 2], [px + 0.06, 0.05, s.z1 - 12], [px - 0.06, 0.05, s.z1 - 12], P.mark); }
      const types = [['sedan'], ['suv'], ['sport'], ['hatch'], ['sedan'], ['sport'], ['suv']];
      for (let k = 0; k < 7; k++) if (k !== 3) G.parkSpots.push({ x: s.x0 + 20.5 + k * 18, z: s.z1 - 7, th: Math.PI, types: types[k] });
      M.poi.casinoLot = { x: s.x0 + 20.5 + 3 * 18, z: s.z1 - 7, th: Math.PI };
      for (let k = 0; k < 7; k++) { addPalm(s.x0 + 8 + k * 21, s.z0 + 62, 1.1); }
      addProp('lamp', s.x0 + 6, s.z1 - 3, 0); addProp('lamp', s.x1 - 6, s.z1 - 3, 0); addProp('lamp', mx, s.z1 - 16, 0);
      M.poi.hotel = { x: mx + 30, z: s.z0 - 4 };
    }

    // ============================================================ CLINIC
    {
      const s = S.clinic, col = hex(0xf1f1ec), mx = (s.x0 + s.x1) / 2;
      const bx0 = s.x0 + 12, bx1 = s.x1 - 12, bz0 = s.z0 + 14, bz1 = s.z1 - 6;
      const top = house(bx0, bz0, bx1, bz1, { gh: 4, floors: 3, fh: 3.2, styleG: 'apt', styleU: 'apt', col, cornice: true });
      G.col.addBox(bx0, bz0, bx1, bz1, top);
      plain(mx, bz0).box(mx - 7, 3.6, bz0 - 5, mx + 7, 4.1, bz0, hex(0x2f8f5a), { bottom: true, botShade: 1 });
      for (const a of [-6.4, 6.4]) { plain(mx, bz0).cyl(mx + a, 0, bz0 - 4.4, 0.25, 0.25, 3.6, 6, P.white, { cap: false }); G.col.addCircle(mx + a, bz0 - 4.4, 0.3, 4); }
      sign(['CLINIQUE DE L’HIVERNAGE', '✚  urgences 24h/24'], 20, 2.4, '#ffffff', '#1f6a3f', mx, 5.6, bz0 - 0.1, Math.PI, { border: '#2f8f5a' });
      gq('paved', s.x0, s.z0, s.x1, bz0, 0.02, P.plaza, 0.25);
      M.poi.clinic = { x: mx, z: s.z0 + 5 };
      addPalm(s.x0 + 6, s.z0 + 8, 1); addPalm(s.x1 - 6, s.z0 + 8, 1); addProp('bench', mx - 12, bz0 - 2, Math.PI); addProp('lamp', mx + 14, s.z0 + 3, 0);
      G.parkSpots.push({ x: s.x0 + 7, z: s.z0 + 30, th: 0, types: ['van'] });
    }

    // ============================================================ MAJORELLE GARDEN
    {
      const s = S.majorelle, wc = hex(0xd58a62), blue = P.blue, yel = hex(0xf2c230);
      const wall = (x0, z0, x1, z1) => { plain((x0 + x1) / 2, (z0 + z1) / 2).box(x0, 0, z0, x1, 3.2, z1, wc); G.col.addBox(x0, z0, x1, z1, 3.2); };
      wall(s.x0, s.z0, s.x1, s.z0 + 0.6); wall(s.x0, s.z1 - 0.6, s.x1, s.z1); wall(s.x1 - 0.6, s.z0, s.x1, s.z1);
      const gz = -610; wall(s.x0, s.z0, s.x0 + 0.6, gz - 3); wall(s.x0, gz + 3, s.x0 + 0.6, s.z1);
      const pg = plain(s.x0 + 60, s.z0 + 40);
      pg.box(s.x0 - 0.2, 3.2, gz - 4, s.x0 + 0.8, 4.3, gz + 4, blue, { bottom: true, botShade: 1 }); pg.box(s.x0 - 0.2, 0, gz - 4, s.x0 + 0.8, 3.2, gz - 3, blue); pg.box(s.x0 - 0.2, 0, gz + 3, s.x0 + 0.8, 3.2, gz + 4, blue);
      sign(['JARDIN MAJORELLE'], 7, 0.9, '#2742d6', '#f2c230', s.x0 - 0.25, 3.75, gz, -Math.PI / 2);
      // paths
      gq('paved', s.x0 + 0.6, gz - 2.5, s.x0 + 70, gz + 2.5, 0.03, hex(0xb8563a), 0.5); gq('paved', s.x0 + 44, s.z0 + 8, s.x0 + 49, s.z1 - 8, 0.03, hex(0xb8563a), 0.5); gq('paved', s.x0 + 44, s.z0 + 14, s.x0 + 100, s.z0 + 19, 0.03, hex(0xb8563a), 0.5);
      // the blue villa
      const vx = s.x0 + 78, vz = s.z0 + 30;
      pg.box(vx, 0, vz, vx + 22, 5.2, vz + 16, blue); pg.box(vx + 3, 5.2, vz + 2, vx + 15, 9.2, vz + 12, blue); pg.box(vx + 22, 0, vz + 3, vx + 28, 3.8, vz + 13, blue);
      G.col.addBox(vx, vz, vx + 28, vz + 16, 9);
      for (let k = 0; k < 4; k++) { pg.box(vx - 0.06, 1.2, vz + 2 + k * 3.6, vx, 3.4, vz + 3.8 + k * 3.6, yel, { botShade: 1 }); pg.box(vx + 2 + k * 5, 1.2, vz + 16, vx + 4.2 + k * 5, 3.6, vz + 16.06, yel, { botShade: 1 }); }
      for (let k = 0; k < 5; k++) { pg.cyl(vx - 5, 0, vz + 1 + k * 3.5, 0.18, 0.18, 3.6, 6, yel, { cap: false }); pg.box(vx - 5.3, 3.6, vz + 0.6 + k * 3.5, vx + 0.2, 3.8, vz + 0.9 + k * 3.5, yel, { bottom: true, botShade: 1 }); }
      // pools and fountain
      const pool = (x0, z0, x1, z1) => { plain(x0, z0).box(x0 - 0.5, 0, z0 - 0.5, x1 + 0.5, 0.45, z1 + 0.5, blue); water(x0, z0, x1, z1, 0.47); G.col.addBox(x0 - 0.5, z0 - 0.5, x1 + 0.5, z1 + 0.5, 0.5); };
      pool(s.x0 + 14, gz - 16, s.x0 + 38, gz - 9); pool(s.x0 + 56, s.z0 + 54, s.x0 + 64, s.z0 + 62);
      for (let k = 0; k < 26; k++) {
        const px = s.x0 + 5 + hash(k, 1, 700) * 110, pz = s.z0 + 5 + hash(k, 2, 701) * 70;
        if (px > vx - 7 && px < vx + 30 && pz > vz - 2 && pz < vz + 18) continue;
        if (Math.abs(pz - gz) < 4 && px < s.x0 + 72) continue;
        const r = hash(k, 3, 702);
        if (r < 0.3) addPalm(px, pz, 0.8 + r); else if (r < 0.5) addCypress(px, pz, 0.7); else if (r < 0.75) { plain(px, pz).cyl(px, 0, pz, 0.35, 0.3, 2.2 + r * 2, 7, [0.25, 0.45, 0.25]); plain(px, pz).cyl(px + 0.5, 1, pz, 0.2, 0.18, 1.4, 6, [0.28, 0.48, 0.27]); G.col.addCircle(px, pz, 0.4, 3); } else addBush(px, pz, 1.3, r < 0.88 ? 0 : 3);
      }
      for (let k = 0; k < 10; k++) { const px = s.x0 + 4 + k * 6.8, c = [yel, blue, hex(0xe0662a)][k % 3]; plain(px, gz).cyl(px, 0, gz + 3.3, 0.45, 0.6, 0.9, 8, c); plain(px, gz).cyl(px, 0, gz - 3.3, 0.45, 0.6, 0.9, 8, [yel, blue, hex(0xe0662a)][(k + 1) % 3]); }
      M.poi.majorelleGate = { x: s.x0 - 6, z: gz + 8 };
    }

    // ============================================================ EL BADI PALACE
    {
      const s = S.badi, col = mul(P.rampart, 0.97), H = 9.5, t = 2.4;
      const W = (x0, z0, x1, z1, h) => { facadeBox(x0, z0, x1, z1, 0, h, 'rampart', col, 'nesw', 0.78); plain((x0 + x1) / 2, (z0 + z1) / 2).quad([x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0], mul(col, 0.85)); G.col.addBox(x0, z0, x1, z1, h); };
      const gx = (s.x0 + s.x1) / 2;
      W(s.x0, s.z0, gx - 4, s.z0 + t, H); W(gx + 4, s.z0, s.x1, s.z0 + t, H - 1.5); W(s.x0, s.z1 - t, s.x1, s.z1, H); W(s.x0, s.z0, s.x0 + t, s.z1, H - 0.8); W(s.x1 - t, s.z0, s.x1, s.z1, H);
      W(s.x0 + 8, s.z0 + 20, s.x0 + 22, s.z0 + 34, 6.5); W(s.x1 - 22, s.z0 + 22, s.x1 - 8, s.z0 + 36, 5);
      const pg = plain(gx, s.z0 + 30);
      plain(gx, s.z0).box(gx - 16, 0, s.z0 + 14, gx + 16, 0.35, s.z1 - 12, mul(P.sandstone, 0.9)); water(gx - 15, s.z0 + 15, gx + 15, s.z1 - 13, 0.37); G.col.addBox(gx - 16, s.z0 + 14, gx + 16, s.z1 - 12, 0.4);
      for (const a of [-1, 1]) for (let k = 0; k < 3; k++) { addTree(gx + a * 26, s.z0 + 14 + k * 12, 1.0, 1); addTree(gx + a * 21, s.z0 + 14 + k * 12, 0.9, 1); }
      // stork nests
      for (const [nx, nz, h] of [[s.x0 + 1.2, s.z0 + 1.2, H - 0.8], [s.x1 - 1.2, s.z1 - 1.2, H], [s.x0 + 30, s.z1 - 1.2, H], [s.x1 - 1.2, s.z0 + 20, H]]) {
        const g2 = plain(nx, nz); g2.cyl(nx, h, nz, 1.0, 1.25, 0.5, 7, [0.33, 0.25, 0.16]); g2.sphere(nx, h + 1.0, nz, 0.36, 5, 2, [0.95, 0.95, 0.95], false, 1.5); g2.cbox(nx + 0.1, h + 1.4, nz + 0.35, 0.08, 0.08, 0.5, [0.9, 0.3, 0.2], { bottom: true });
      }
      sign(['PALAIS EL BADI'], 6, 0.9, '#5a2f1f', '#f1d3a6', gx - 9, 5, s.z0 - 0.05, Math.PI);
    }

    // ============================================================ TANNERIES
    {
      const s = S.tannery, col = hex(0xc9805a), dyes = [0xf2ede4, 0xb8322a, 0xe2b93b, 0x2f5fb3, 0x6b4a2f, 0x8a9a4a, 0xd97a2a].map(hex);
      const wall = (x0, z0, x1, z1) => { plain((x0 + x1) / 2, (z0 + z1) / 2).box(x0, 0, z0, x1, 2.6, z1, col); G.col.addBox(x0, z0, x1, z1, 2.6); };
      wall(s.x0, s.z0, s.x1, s.z0 + 0.6); wall(s.x0, s.z1 - 0.6, s.x1, s.z1); wall(s.x1 - 0.6, s.z0, s.x1, s.z1); wall(s.x0, s.z0, s.x0 + 0.6, s.z0 + 26); wall(s.x0, s.z0 + 34, s.x0 + 0.6, s.z1);
      for (let a = 0; a < 5; a++) for (let b = 0; b < 8; b++) {
        if (a < 2 && (b === 3 || b === 4)) continue;
        const px = s.x0 + 6 + a * 7, pz = s.z0 + 5.5 + b * 7, g2 = plain(px, pz);
        g2.cyl(px, 0, pz, 2.4, 2.4, 0.8, 10, mul(col, 1.08), { colTop: dyes[Math.floor(hash(a, b, 800) * dyes.length)] }); G.col.addCircle(px, pz, 2.4, 0.8);
      }
      for (let k = 0; k < 5; k++) CH.g('plainDS', s.x1, s.z0).quad([s.x1 - 0.7, 0.5, s.z0 + 6 + k * 10], [s.x1 - 0.7, 0.5, s.z0 + 10 + k * 10], [s.x1 - 0.7, 2.4, s.z0 + 10 + k * 10], [s.x1 - 0.7, 2.4, s.z0 + 6 + k * 10], dyes[(k * 2 + 1) % dyes.length]);
    }

    // ============================================================ MENARA
    {
      const col = hex(0xe8d2a8);
      const bx0 = cx(11) - 10, bx1 = cx(21) + 10, bz0 = cz(58) - 10, bz1 = cz(63) + 10;
      basin(bx0, bz0, bx1, bz1, 1.0, mul(P.sandstone, 0.92));
      const s = S.pavilion, mx = (s.x0 + s.x1) / 2, pz0 = bz1 - 3, pz1 = bz1 + 13;
      const pg = plain(mx, pz0);
      pg.box(mx - 11, 0, pz0 - 1, mx + 11, 1.2, pz1 + 2, mul(col, 0.92));
      pg.archWall('x', mx - 8, mx + 8, pz0 + 0.5, 1.0, 1.2, 6.4, mx, 4.2, 2.4, col, { horseshoe: true, colIn: mul(col, 0.6) });
      facadeBox(mx - 8, pz0 + 1, mx + 8, pz1, 1.2, 6.4, 'hotel', col, 'esw');
      pg.box(mx - 9.2, 6.4, pz0 - 0.8, mx + 9.2, 6.8, pz1 + 1.2, P.white, { bottom: true, botShade: 1 });
      facadeBox(mx - 6.5, pz0 + 2, mx + 6.5, pz1 - 1.5, 6.8, 11, 'hotel', col, 'nesw');
      pg.box(mx - 7.4, 11, pz0 + 1.1, mx + 7.4, 11.4, pz1 - 0.6, P.white, { bottom: true, botShade: 1 });
      pg.pyramid(mx - 7.4, 11.4, pz0 + 1.1, mx + 7.4, pz1 - 0.6, 5.6, P.green);
      pg.cyl(mx, 17, (pz0 + pz1) / 2 + 0.25, 0.1, 0.06, 2.2, 5, [0.9, 0.72, 0.2]);
      for (const a of [-8.6, -4.3, 0, 4.3, 8.6]) pg.box(mx + a - 0.12, 6.8, pz0 - 0.7, mx + a + 0.12, 7.8, pz0 - 0.5, [0.2, 0.2, 0.2], { botShade: 1 });
      G.col.addBox(mx - 11, pz0 - 1, mx + 11, pz1 + 2, 12);
      // forecourt
      const fz = cz(56) - 10;
      for (let k = 0; k < 6; k++) { addPalm(cx(14) - 6 + k * 20, fz + 4, 1.0); addProp('lamp', cx(14) + 4 + k * 20, fz + 36, 0); }
      addProp('bench', cx(15), fz + 34, 0); addProp('bench', cx(17), fz + 34, 0); addProp('juice', cx(18) + 2, fz + 14, -Math.PI / 2);
      G.shops.push({ x: cx(18) - 1, z: fz + 14, kind: 'juice', label: 'Fresh orange juice', price: 10, heal: 30 });
      M.poi.pavilion = { x: cx(16), z: fz + 26 };
      // Agdal basin
      basin(cx(37) - 10, cz(59) - 10, cx(43) + 10, cz(63) + 10, 1.0, mul(P.sandstone, 0.92));
      addProp('bench', cx(40) - 6, cz(58) + 4, 0); addProp('bench', cx(40) + 6, cz(58) + 4, 0); addPalm(cx(39) - 6, cz(58), 1); addPalm(cx(41) + 6, cz(58), 1);
    }

    // ============================================================ PALMERAIE CAMP
    {
      const s = S.camp, mx = (s.x0 + s.x1) / 2, mz = (s.z0 + s.z1) / 2;
      const tents = [[s.x0 + 10, s.z0 + 10], [s.x0 + 26, s.z0 + 8], [s.x0 + 9, s.z0 + 30], [s.x0 + 14, s.z1 - 9]];
      tents.forEach(([tx, tz], k) => {
        const g2 = plain(tx, tz), c = k % 2 ? hex(0xf2ede4) : hex(0x3a2a22);
        g2.box(tx - 4, 0, tz - 4, tx + 4, 1.6, tz + 4, mul(c, 0.92)); g2.pyramid(tx - 4.6, 1.6, tz - 4.6, tx + 4.6, tz + 4.6, 2.8, c); G.col.addBox(tx - 4, tz - 4, tx + 4, tz + 4, 4);
      });
      const pg = plain(mx, mz);
      gq('paved', mx - 6, mz - 4, mx + 6, mz + 4, 0.03, hex(0xb8322a), 0.5); gq('paved', mx - 5.4, mz - 3.4, mx + 5.4, mz + 3.4, 0.04, hex(0xe8d9b0), 0.5); gq('paved', mx - 4, mz - 2, mx + 4, mz + 2, 0.05, hex(0x1f3f7a), 0.5);
      pg.cyl(mx + 12, 0, mz + 10, 1.1, 0.9, 0.35, 8, [0.4, 0.38, 0.36]); G.lamps.push([mx + 12, 0.9, mz + 10, 2]);
      for (let k = 0; k < 4; k++) addProp('camel', s.x0 + 40 + k * 5, s.z0 + 6 + (k % 2) * 4, 1.2 + k * 0.4);
      addProp('crate', mx + 8, mz - 12, 0.4); addProp('tyres', mx + 20, mz + 18, 0);
      G.parkSpots.push({ x: s.x1 - 6, z: s.z0 + 26, th: 0, types: ['suv'], keep: true }, { x: s.x1 - 6, z: s.z0 + 36, th: 0, types: ['pickup'] }, { x: s.x1 - 14, z: s.z1 - 5, th: 1.2, types: ['moped'] });
      M.poi.karim = { x: s.x1 - 14, z: s.z0 + 22 };
      sign(['BIVOUAC KARIM', 'quads · 4×4 · chameaux'], 8, 1.6, '#3a2a22', '#f2c230', s.x1 - 1, 3.2, s.z0 + 14, Math.PI / 2, { border: '#f2c230' });
      pg.cyl(s.x1 - 1, 0, s.z0 + 10.2, 0.1, 0.1, 4, 5, P.wood); pg.cyl(s.x1 - 1, 0, s.z0 + 17.8, 0.1, 0.1, 4, 5, P.wood);
    }

    // parked cars around town -------------------------------------------------
    {
      const N = G.N, idx = M.idx;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const k = idx(i, j), t = M.type[k], z = M.zone[k];
        if (t === T.LOT && z === G.Z.INDUSTRIAL && hash(i, j, 900) < 0.12 && M.isRoad(i, j - 1)) G.parkSpots.push({ x: cx(i), z: cz(j) - 8.6, th: Math.PI / 2, types: ['pickup', 'van', 'trike'] });
        if (t === T.PLAZA && z === G.Z.KOUTOUBIA && hash(i, j, 901) < 0.3) G.parkSpots.push({ x: cx(i) - 6, z: cz(j) + 3, th: 0, types: ['moped'] });
      }
      G.parkSpots.push({ x: cx(16) + 7, z: cz(56) + 2, th: 0, types: ['taxi'] }, { x: cx(40) + 6, z: cz(58) - 2, th: 0, types: ['hatch'] }, { x: cx(47) + 2, z: cz(26) + 4, th: 0, types: ['moped'], keep: true });
    }
    M.poi.zineb = { x: cx(47) - 2.6, z: cz(26) - 4 };
    addProp('donkey', M.poi.zineb.x - 9.5, M.poi.zineb.z + 2.5, 0.9);
  };
})(window.G);
