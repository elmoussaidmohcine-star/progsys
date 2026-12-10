'use strict';
// ZENQA — corner shops (moul l'hanout) and firearms.
(function (G) {
  const M = G.map, P = G.peds, V = G.veh, POL = G.police, game = G.game, I = G.input, hud = G.hud;
  const X = G.extras = { shops: [], tracers: [], cool: 0 };
  const OUT = { hit: false, x: 0, z: 0, nx: 0, nz: 0, pen: 0 };
  const WANT = [[-438, -196], [-250, -330], [-130, -470], [-560, -300], [-300, 120], [-520, 250], [240, -190], [420, 60], [300, 180], [150, -20], [520, 440], [-330, 330], [60, 300], [420, -470]];
  const GREET = ['Salam a khouya! Ach khassek?|السلام أ خويا، آش خاصك؟', 'Marhba! Khobz skhoun, daba daba.|مرحبا، خبز سخون دابا دابا', 'Ahlan a sat! Kolchi mojoud.|أهلا أ سات، كلشي موجود', 'Tfeddel a weld l-houma.|تفضل أ ولد الحومة', 'Salam! Bghiti l-kridi? La la, l-youm la.|السلام، بغيتي الكريدي؟ لا لا، اليوم لا'];

  function findSpot(wx, wz) {
    for (let r = 0; r <= 44; r += 2) for (let a = 0; a < (r ? 16 : 1); a++) {
      const x = wx + Math.cos(a / 16 * 6.283) * r, z = wz + Math.sin(a / 16 * 6.283) * r;
      if (M.surfaceAt(x, z) !== 1) continue;
      for (let d = 0; d < 4; d++) {
        const dx = G.DX[d], dz = G.DZ[d];
        if (M.surfaceAt(x + dx * 2.6, z + dz * 2.6) !== 0 || M.surfaceAt(x - dx * 1.2, z - dz * 1.2) !== 1) continue;
        if (M.surfaceAt(x + dz * 1.8, z + dx * 1.8) !== 1 || M.surfaceAt(x - dz * 1.8, z - dx * 1.8) !== 1) continue;
        const cx = x - dx * 0.5, cz = z - dz * 0.5;
        if (G.col.resolve(cx, cz, 2.1, OUT)) continue;
        if (X.shops.some(s => G.dist(s.x, s.z, cx, cz) < 60)) continue;
        return { x: cx, z: cz, d, th: G.DIR_ANG[d] };
      }
    }
    return null;
  }
  function kioskGeo() {
    const g = new G.GB(false), hex = G.hex, wall = hex(0xe8d8b8), wood = hex(0x7a5a3a), teal = hex(0x1f8f8a);
    g.box(-1.5, 0, -1.0, 1.5, 0.08, 1.0, hex(0x8a8a86));
    g.box(-1.5, 0, -1.0, 1.5, 2.5, -0.9, wall); g.box(-1.5, 0, -1.0, -1.4, 2.5, 1.0, wall); g.box(1.4, 0, -1.0, 1.5, 2.5, 1.0, wall);
    g.box(-1.6, 2.5, -1.1, 1.6, 2.62, 1.1, hex(0xc9b48a));
    g.box(-1.4, 0, 0.62, 1.4, 0.95, 0.98, teal); g.box(-1.45, 0.95, 0.56, 1.45, 1.02, 1.04, wood);                // counter
    const goods = [0xd9482a, 0xf2c230, 0x2f5fb3, 0x3a9a5a, 0xf2f2ee, 0xc1121f, 0xe28a2a, 0x7a3a9a];
    for (let sh = 0; sh < 3; sh++) { const y = 0.9 + sh * 0.5; g.box(-1.38, y, -0.9, 1.38, y + 0.04, -0.58, wood); for (let k = 0; k < 11; k++) { const x = -1.3 + k * 0.245, h = 0.18 + ((k * 7 + sh * 3) % 5) * 0.045; g.box(x, y + 0.04, -0.86, x + 0.19, y + 0.04 + h, -0.64, hex(goods[(k + sh * 3) % goods.length])); } }
    for (let k = 0; k < 5; k++) g.box(-1.3 + k * 0.2, 1.02, 0.66, -1.16 + k * 0.2, 1.22, 0.8, hex(goods[(k * 3) % goods.length]));    // jars on the counter
    g.box(0.5, 1.02, 0.62, 1.25, 1.3, 0.95, hex(0xf2f2ee)); g.box(0.55, 1.3, 0.66, 1.2, 1.34, 0.9, hex(0xb8873a));              // bread tray
    g.box(1.6, 0, 0.2, 2.25, 0.5, 0.95, hex(0xc1121f)); g.box(1.6, 0.5, 0.2, 2.25, 0.95, 0.95, hex(0x2f5fb3));                  // drink crates
    g.box(-2.2, 0, 0.3, -1.6, 0.7, 0.9, hex(0x3a6ea8)); g.cyl(-1.9, 0.7, 0.6, 0.2, 0.2, 0.45, 8, hex(0x2f5fb3));                 // gas bottles
    for (let k = 0; k < 8; k++) g.quad([-1.6 + k * 0.4, 2.48, 1.0], [-1.2 + k * 0.4, 2.48, 1.0], [-1.2 + k * 0.4, 2.1, 2.0], [-1.6 + k * 0.4, 2.1, 2.0], k % 2 ? hex(0xf2f2ee) : teal);
    for (const sx of [-1.58, 1.55]) g.box(sx, 0, 1.92, sx + 0.04, 2.12, 1.96, hex(0x3a3a3a));
    return g.build();
  }
  X.build = function (scene) {
    initTalk(); X.buildArms(scene);
    const geo = kioskGeo(), mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    const names = ['HANOUT EL BARAKA', 'HANOUT SI LHOUCINE', 'EPICERIE ATLAS', 'HANOUT EL KHEIR', 'CHEZ BA HASSAN'];
    WANT.forEach((w, k) => {
      const s = findSpot(w[0], w[1]); if (!s) return;
      const grp = new THREE.Group(); grp.position.set(s.x, M.groundY(s.x, s.z), s.z); grp.rotation.y = s.th;
      const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; grp.add(m);
      const sign = G.makeSign(['حانوت  ·  ' + names[k % names.length]], 3.1, 0.5, '#1f8f8a', '#fff8e0', { border: '#f5b82e' }); sign.position.set(0, 2.88, 1.08); grp.add(sign);
      scene.add(grp); grp.updateMatrixWorld(true);
      const ew = s.d % 2 === 1, hx = ew ? 1.0 : 1.5, hz = ew ? 1.5 : 1.0; G.col.addBox(s.x - hx, s.z - hz, s.x + hx, s.z + hz, 2.6);
      const dx = G.DX[s.d], dz = G.DZ[s.d];
      X.shops.push({ x: s.x, z: s.z, th: s.th, cx: s.x + dx * 1.9, cz: s.z + dz * 1.9, kx: s.x + dx * 0.05, kz: s.z + dz * 0.05, ped: null, greet: 0 });
    });
    // weapon in hand, crosshair, ammo read-out
    X.gun = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.13, 0.24), new THREE.MeshLambertMaterial({ color: 0x1a1a1c })); X.gun.visible = false; scene.add(X.gun);
    const ch = X.cross = document.createElement('div'); ch.style.cssText = 'position:fixed;left:50%;top:50%;width:22px;height:22px;margin:-11px 0 0 -11px;pointer-events:none;display:none;border:2px solid rgba(244,234,214,.9);border-radius:50%;box-shadow:0 0 0 1px rgba(10,12,34,.7)';
    const dot = document.createElement('div'); dot.style.cssText = 'position:absolute;left:8px;top:8px;width:2px;height:2px;background:#f5b82e'; ch.appendChild(dot); document.body.appendChild(ch);
    const am = X.ammoEl = document.createElement('button'); am.style.cssText = 'pointer-events:auto;background:rgba(15,20,48,.6);border:2px solid rgba(244,234,214,.6);border-radius:14px;padding:3px 12px;font-weight:800;font-size:13px;letter-spacing:.5px;color:inherit'; am.title = 'Switch weapon (X)'; am.style.fontSize = '14px'; am.style.padding = '6px 14px';
    am.addEventListener('click', () => X.toggle()); document.getElementById('stat').appendChild(am);
  };
  X.reset = function () {
    for (const s of X.shops) {
      if (s.ped && !s.ped.gone) P.remove(s.ped);
      s.ped = P.add(s.kx, s.kz, 'civ', { skin: G.hex(0xc98f62), top: G.hex(0x3a6ea8), bot: G.hex(0x3a3a3a), robe: G.hex(0x3a6ea8), hat: 1, hatCol: G.hex(0xf2f2ee), s: 1 }, { keep: true, npc: true, th: s.th, state: 'idle' });
      if (G.blips) G.blips.push({ x: s.x, z: s.z, kind: 'food', label: 'Hanout' });
    }
    const pl = G.player; pl.weapon = 0; pl.aim = false; if (!pl.guns) pl.guns = { 0: true, 1: true }; if (!pl.am) pl.am = { 1: 24, 2: 0, 3: 0, 4: 0, 5: 0 }; if (pl.am[5] === undefined) pl.am[5] = 0; X.rockets.length = 0; X.closeShop();
    for (const a of X.arms) { if (a.ped && !a.ped.gone) P.remove(a.ped); a.ped = P.add(a.kx, a.kz, 'civ', { skin: G.hex(0xb98558), top: G.hex(0x2a2d33), bot: G.hex(0x1f1f22), robe: null, hat: 0, hatCol: null, s: 1.02, fem: false }, { keep: true, npc: true, th: a.th, state: 'idle' }); if (G.blips) G.blips.push({ x: a.x, z: a.z, kind: 'gun', label: 'Armurerie', big: true }); }
    X.hintT = 6;
  };
  const W = X.weapons = [
    { name: 'Fists' },
    { name: 'Pistol', dmg: 40, cool: 0.26, spread: 0.006, pellets: 1, range: 120, len: 0.24, pack: 12, packCost: 80, snd: 1 },
    { name: 'Mitraillette', dmg: 17, cool: 0.085, spread: 0.028, pellets: 1, range: 100, len: 0.46, auto: true, pack: 40, packCost: 150, price: 900, snd: 0.8 },
    { name: 'Shotgun', dmg: 15, cool: 0.85, spread: 0.07, pellets: 8, range: 45, len: 0.8, pack: 8, packCost: 120, price: 1500, snd: 1.5 },
    { name: 'Carabine', dmg: 95, cool: 1.1, spread: 0.0, pellets: 1, range: 260, len: 0.98, pack: 6, packCost: 140, price: 2500, snd: 1.3 },
    { name: 'Lance-roquettes', rocket: true, dmg: 300, cool: 1.8, spread: 0, pellets: 1, range: 220, len: 1.15, pack: 2, packCost: 700, price: 6000, snd: 1.6 }
  ];
  W[0].desc = ''; W[1].desc = 'light, accurate'; W[2].desc = 'automatic'; W[3].desc = 'close range'; W[4].desc = 'long range'; W[5].desc = 'destroys vehicles';
  X.setWeapon = function (k, quiet) { const pl = G.player; if (pl.veh || !pl.guns[k]) return; pl.weapon = k; if (!quiet) hud.toast(W[k].name, k ? pl.am[k] + ' rounds' : ''); };
  X.toggle = function () { const pl = G.player; let k = pl.weapon; for (let q = 0; q < W.length; q++) { k = (k + 1) % W.length; if (pl.guns[k]) break; } X.setWeapon(k); };

  function tracer(x0, y0, z0, x1, y1, z1) { X.tracers.push({ x0, y0, z0, x1, y1, z1, t: 0.07 }); }
  // hitscan from (ox,oy,oz) along unit dir; returns hit description
  function cast(ox, oy, oz, dx, dy, dz, range, skipPed) {
    const hl = Math.hypot(dx, dz) || 1e-6, hx = dx / hl, hz = dz / hl, slope = dy / hl;
    let best = range * hl, hit = { kind: null };
    const tw = G.col.ray(ox, oz, ox + hx * best, oz + hz * best, 1.0) * best; if (tw < best) { best = tw; hit = { kind: 'wall' }; }
    if (slope < -0.001) { const sg = (oy - M.groundY(ox, oz)) / -slope; if (sg < best) { best = sg; hit = { kind: 'ground' }; } }
    for (const p of P.list) {
      if (p === skipPed || p.state === 'dead' || p.hide || (p.look && p.look.fem)) continue;
      const rx = p.x - ox, rz = p.z - oz, s = rx * hx + rz * hz; if (s < 0.4 || s > best) continue;
      if (Math.abs(rx * hz - rz * hx) > 0.36) continue; const y = oy + slope * s; if (y < p.y - 0.1 || y > p.y + 1.9) continue;
      best = s; hit = { kind: 'ped', p };
    }
    for (const v of V.list) {
      const d = v.def, rx0 = v.x - ox, rz0 = v.z - oz; if (rx0 * hx + rz0 * hz < -d.rad) continue;
      const sn = Math.sin(v.th), cs = Math.cos(v.th);
      for (const c of d.circ) { const rx = rx0 + sn * c, rz = rz0 + cs * c, s = rx * hx + rz * hz, pp = Math.abs(rx * hz - rz * hx); if (pp > d.cr || s < 0) continue; const s2 = s - Math.sqrt(d.cr * d.cr - pp * pp); if (s2 < 0.3 || s2 > best) continue; const y = oy + slope * s2; if (y < v.y || y > v.y + d.H + 0.2) continue; best = s2; hit = { kind: 'veh', v }; }
    }
    hit.x = ox + hx * best; hit.z = oz + hz * best; hit.y = oy + slope * best; hit.hx = hx; hit.hz = hz; return hit;
  }
  const dir = new THREE.Vector3();
  function fire() {
    const pl = G.player, w = W[pl.weapon]; if (pl.am[pl.weapon] <= 0) { hud.toast('No ammo', 'Ask moul l’hanout'); X.cool = 0.5; return; }
    pl.am[pl.weapon]--; X.cool = w.cool;
    G.camera.getWorldDirection(dir); pl.th = Math.atan2(dir.x, dir.z);
    const ox = pl.x + Math.sin(pl.th) * 0.5, oz = pl.z + Math.cos(pl.th) * 0.5, oy = pl.y + 1.42;
    // aim at what the camera centre sees
    const ch = cast(G.cam.px, G.cam.py, G.cam.pz, dir.x, dir.y, dir.z, w.range + 20, pl);
    let ax = ch.x - ox, ay = ch.y - oy, az = ch.z - oz; const al = Math.hypot(ax, ay, az) || 1; ax /= al; ay /= al; az /= al;
    if (w.rocket) {
      X.rockets.push({ x: ox, y: oy, z: oz, dx: ax, dy: ay, dz: az, t: 4 });
      G.cam.shake = Math.min(1, G.cam.shake + 0.2); if (G.audio) G.audio.shot(pl.x, pl.z, true, w.snd); POL.crime(10, pl.x, pl.z); P.scare(pl.x, pl.z, 40, true); return;
    }
    for (let q = 0; q < w.pellets; q++) {
      const sx = ax + (Math.random() - 0.5) * 2 * w.spread, sy = ay + (Math.random() - 0.5) * 2 * w.spread, sz = az + (Math.random() - 0.5) * 2 * w.spread, sl = Math.hypot(sx, sy, sz);
      const h = cast(ox, oy, oz, sx / sl, sy / sl, sz / sl, w.range, pl);
      if (q < 3) tracer(ox, oy, oz, h.x, h.y, h.z);
      if (h.kind === 'ped') { const p = h.p; if (p.npc) { p.stun = 1; } else P.knock(p, h.hx * 2.5, h.hz * 2.5, p.kind === 'cop' ? w.dmg * 0.8 : w.dmg, pl); G.fx.spawn(h.x, h.y, h.z, 0, 1, 0, [0.6, 0.05, 0.05], 0.9, 0.25, 0.6, 0.4, 2, -6); }
      else if (h.kind === 'veh') { V.damage(h.v, w.dmg * 0.4, pl); if (h.v.ai && h.v.ai.mode === 'traffic') h.v.ai.panic = 8; for (let k = 0; k < 3; k++) G.fx.spawn(h.x, h.y, h.z, (Math.random() - 0.5) * 4, 1 + Math.random() * 3, (Math.random() - 0.5) * 4, [1, 0.8, 0.3], 1, 0.12, 0, 0.3, 1, -9); POL.crime(2, pl.x, pl.z); }
      else if (h.kind) for (let k = 0; k < 2; k++) G.fx.spawn(h.x, h.y, h.z, (Math.random() - 0.5) * 2, 1 + Math.random() * 2, (Math.random() - 0.5) * 2, [0.75, 0.68, 0.58], 0.8, 0.3, 1.2, 0.5, 2, -3);
    }
    G.cam.shake = Math.min(1, G.cam.shake + 0.08 * w.snd);
    if (G.audio) G.audio.shot(pl.x, pl.z, true, w.snd);
    POL.crime(w.auto ? 2.5 : 7, pl.x, pl.z); P.scare(pl.x, pl.z, 34, true);
  }
  // runs before the player controller so an armed click shoots instead of punching
  X.pre = function (dt) {
    const pl = G.player; if (X.cool > 0) X.cool -= dt;
    if (I.hit('KeyX') || I.hit('Tab')) X.toggle(); for (let k = 0; k < W.length; k++) if (I.hit('Digit' + (k + 1))) { if (X.shopOpen) X.buy(k); else X.setWeapon(k); }
    const armed = pl.weapon > 0 && !pl.veh && pl.down <= 0; pl.aim = armed;
    if (armed) {
      const auto = W[pl.weapon].auto && (I.keys.KeyK || (I.drag && I.locked) || I.touch.btn.fireHold); const trig = auto || I.keys.KeyK || I.anyHit('Mouse0', 'ControlLeft') || I.touch.btn.punchHit; I.touch.btn.punchHit = false; I.hits.KeyK = false;
      if (trig && X.cool <= 0) fire();
      G.camera.getWorldDirection(dir); pl.th += G.angDiff(pl.th, Math.atan2(dir.x, dir.z)) * Math.min(1, 14 * dt);
    }
    // corner shops
    if (!pl.veh && pl.down <= 0) for (const s of X.shops) {
      if (s.greet > 0) s.greet -= dt;
      if (G.dist(s.cx, s.cz, pl.x, pl.z) > 2.3) continue;
      if (s.greet <= 0) { s.greet = 40; hud.say('Moul l’hanout', GREET[Math.floor(Math.random() * GREET.length)]); if (s.ped) { s.ped.vox = 'M1'; X.say(s.ped, 'busy'); } }
      X.near = s; X.nearArm = null; return;
    }
    X.near = null; X.nearArm = null;
    if (!pl.veh && pl.down <= 0) for (const a of X.arms) {
      if (a.greet > 0) a.greet -= dt;
      if (G.dist(a.cx, a.cz, pl.x, pl.z) > 2.6) continue;
      if (a.greet <= 0) { a.greet = 45; hud.say('Jawad', 'Salam a Sfeygua. Hna l-hdid, machi l-khobz.|السلام أ سفيگة. هنا الحديد، ماشي الخبز'); }
      X.nearArm = a; break;
    }
    if (!X.nearArm && X.shopOpen) X.closeShop();
  };
  // ---------------------------------------------------------------- weapon shop (armurerie)
  X.arms = []; X.rockets = []; X.shopOpen = false;
  X.closeShop = function () { X.shopOpen = false; if (X.shopEl) X.shopEl.style.display = 'none'; };
  X.openShop = function () { X.shopOpen = true; X.shopEl.style.display = 'block'; X.drawShop(); };
  X.drawShop = function () {
    const pl = G.player; let h = '<div style="font-weight:800;font-size:17px;letter-spacing:1px;margin-bottom:2px">ARMURERIE JAWAD <span style="float:right;color:#f5b82e">' + pl.cash + ' DH</span></div><div style="opacity:.7;font-size:12px;margin-bottom:8px">Press the number or tap a line · E to close</div>';
    for (let k = 1; k < W.length; k++) {
      const w = W[k], own = pl.guns[k], cost = own ? w.packCost : w.price, ok = pl.cash >= cost;
      h += '<button data-k="' + k + '" style="display:flex;width:100%;gap:10px;align-items:center;text-align:left;margin:3px 0;padding:7px 10px;border-radius:10px;border:1px solid rgba(244,234,214,.25);background:rgba(244,234,214,' + (own ? '.10' : '.04') + ');color:inherit;font:inherit;pointer-events:auto;opacity:' + (ok ? 1 : .55) + '"><b style="width:20px;color:#f5b82e">' + (k + 1) + '</b><span style="flex:1"><b>' + w.name + '</b> <span style="opacity:.65;font-size:12px">' + w.desc + (own ? ' · ' + pl.am[k] + ' rounds' : '') + '</span></span><span style="font-weight:700">' + (own ? 'Ammo ×' + w.pack + ' · ' : 'Buy · ') + cost + ' DH</span></button>';
    }
    X.shopEl.innerHTML = h;
    X.shopEl.querySelectorAll('button').forEach(b => b.addEventListener('click', () => X.buy(+b.dataset.k)));
  };
  X.buy = function (k) {
    const pl = G.player, w = W[k]; if (!w || k < 1) return;
    const own = pl.guns[k], cost = own ? w.packCost : w.price;
    if (pl.cash < cost) { hud.say('Jawad', cost + ' dirham. Hna ma kaynch l-kridi.|هنا ما كاينش الكريدي'); return; }
    game.addCash(-cost);
    if (own) pl.am[k] += w.pack; else { pl.guns[k] = true; pl.am[k] += w.pack * 2; X.setWeapon(k, true); hud.toast(w.name, 'X or ' + (k + 1) + ' to draw it'); }
    if (G.audio) G.audio.pickup(); game.save && game.save(); X.drawShop();
  };
  function armsGeo() {
    const g = new G.GB(false), hex = G.hex, wall = hex(0x3a3d44), dark = hex(0x1f2126), red = hex(0x9a1f1f), steel = hex(0x8a8f98);
    g.box(-1.7, 0, -1.1, 1.7, 0.08, 1.1, hex(0x6a6a66));
    g.box(-1.7, 0, -1.1, 1.7, 2.7, -1.0, wall); g.box(-1.7, 0, -1.1, -1.6, 2.7, 1.1, wall); g.box(1.6, 0, -1.1, 1.7, 2.7, 1.1, wall);
    g.box(-1.8, 2.7, -1.2, 1.8, 2.84, 1.2, dark);
    g.box(-1.6, 0, 0.66, 1.6, 1.0, 1.04, dark); g.box(-1.65, 1.0, 0.6, 1.65, 1.06, 1.1, steel);
    for (let k = 0; k < 6; k++) { const x = -1.35 + k * 0.52, y = 1.25 + (k % 2) * 0.55; g.box(x, y, -0.98, x + 0.42, y + 0.06, -0.9, dark); g.box(x + 0.3, y - 0.14, -0.98, x + 0.38, y, -0.9, hex(0x5a3a22)); }   // rifles on the wall
    for (let k = 0; k < 4; k++) g.box(-1.3 + k * 0.42, 1.06, 0.7, -1.02 + k * 0.42, 1.2, 0.95, k % 2 ? hex(0x4a5a3a) : hex(0x6a5a3a));                      // ammo boxes
    g.box(-1.75, 2.2, 1.1, 1.75, 2.3, 1.9, red);
    for (const sx of [-1.72, 1.68]) g.box(sx, 0, 1.84, sx + 0.04, 2.24, 1.88, dark);
    g.box(1.8, 0, 0.1, 2.5, 0.6, 0.9, hex(0x4a5a3a)); g.box(1.85, 0.6, 0.15, 2.45, 1.0, 0.85, hex(0x5a6a4a));
    return g.build();
  }
  X.buildArms = function (scene) {
    const geo = armsGeo(), mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    const want = [M.poi.lockupDoor ? [M.poi.lockupDoor.x, M.poi.lockupDoor.z + 30] : [-600, -100], [-60, -120], [330, 320], [-380, 380]];
    for (const w of want) {
      const s = findSpot(w[0], w[1]); if (!s) continue;
      const grp = new THREE.Group(); grp.position.set(s.x, M.groundY(s.x, s.z), s.z); grp.rotation.y = s.th;
      const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; grp.add(m);
      const sign = G.makeSign(['سلاح  ·  ARMURERIE JAWAD'], 3.3, 0.5, '#7a1616', '#fff8e0', { border: '#f5b82e' }); sign.position.set(0, 3.1, 1.18); grp.add(sign);
      scene.add(grp); grp.updateMatrixWorld(true);
      const ew = s.d % 2 === 1, hx = ew ? 1.1 : 1.7, hz = ew ? 1.7 : 1.1; G.col.addBox(s.x - hx, s.z - hz, s.x + hx, s.z + hz, 2.8);
      const dx = G.DX[s.d], dz = G.DZ[s.d];
      const a = { x: s.x, z: s.z, th: s.th, cx: s.x + dx * 2.0, cz: s.z + dz * 2.0, kx: s.x + dx * 0.05, kz: s.z + dz * 0.05, ped: null, greet: 0 };
      X.arms.push(a); X.shops.push({ x: s.x, z: s.z, arm: true });
    }
    X.shops = X.shops.filter(q => !q.arm);
    if (X.arms.length) { const a0 = X.arms[0], sx = Math.cos(a0.th), sz = -Math.sin(a0.th); M.poi.jawad = { x: a0.cx + sx * 3.4, z: a0.cz + sz * 3.4 }; }
    const el = X.shopEl = document.createElement('div'); el.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(92vw,470px);background:rgba(15,20,48,.93);border:2px solid #f5b82e;border-radius:16px;padding:14px 16px;color:#f4ead6;font-family:inherit;display:none;z-index:30;pointer-events:auto';
    document.body.appendChild(el);
  };
  function blast(x, y, z) {
    const pl = G.player;
    for (let k = 0; k < 30; k++) G.fx.spawn(x + (Math.random() - 0.5) * 2, y + Math.random(), z + (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 10, 2 + Math.random() * 8, (Math.random() - 0.5) * 10, k % 3 ? [0.1, 0.1, 0.1] : [1, 0.55, 0.1], 0.85, 1.2 + Math.random(), 3.5, 1.6 + Math.random(), 1.2, k % 3 ? -0.5 : 2);
    V.boom = { x, z, y: y + 0.5, t: 0.5 }; if (G.audio) G.audio.boom(x, z);
    G.cam.shake = Math.min(1.5, G.cam.shake + G.clamp(1.6 - G.dist(x, z, pl.x, pl.z) / 30, 0, 1.5));
    for (const o of V.list) { const dx = o.x - x, dz = o.z - z, dd = Math.hypot(dx, dz); if (dd < 8.5) { const f = (8.5 - dd) / 8.5; o.vx += dx / (dd || 1) * f * 10; o.vz += dz / (dd || 1) * f * 10; o.touched = true; V.damage(o, 80 + f * 320, pl); if (o.ai && o.ai.mode === 'traffic') o.ai.panic = 8; } }
    for (const p of P.list) { if (p === pl || p.veh) continue; const dd = G.dist(p.x, p.z, x, z); if (dd < 7) { if (p.npc) p.stun = 1; else P.knock(p, (p.x - x) * 1.5, (p.z - z) * 1.5, 130, pl); } }
    const d = G.dist(x, z, pl.x, pl.z); if (d < 6 && !pl.veh) { game.hurt((6 - d) * 12); pl.down = 1.2; pl.tilt = 0.01; }
    POL.crime(16, x, z); P.scare(x, z, 45, true);
  }
  X.blast = blast;
  function rockets(dt) {
    const pl = G.player;
    for (let k = X.rockets.length - 1; k >= 0; k--) {
      const r = X.rockets[k], step = 75 * dt;
      const h = cast(r.x, r.y, r.z, r.dx, r.dy, r.dz, step, pl);
      for (let q = 0; q < 3; q++) G.fx.spawn(r.x - r.dx * q * 0.6, r.y - r.dy * q * 0.6, r.z - r.dz * q * 0.6, (Math.random() - 0.5), 0.6, (Math.random() - 0.5), [0.75, 0.75, 0.75], 0.6, 0.35, 1.6, 0.7, 0.5, 0);
      G.fx.light(r.x, r.y, r.z, 1, 0.7, 0.3, 1, 1.6);
      r.t -= dt;
      if (h.kind || r.t <= 0) { blast(h.x, Math.max(h.y, M.groundY(h.x, h.z) + 0.3), h.z); X.rockets.splice(k, 1); continue; }
      r.x += r.dx * step; r.y += r.dy * step; r.z += r.dz * step;
    }
  }
  // armed mission enemies on foot
  G.thugAI = function (p, dt, OUT) {
    const pl = G.player, d = G.dist(p.x, p.z, pl.x, pl.z);
    p.y = G.damp(p.y, M.groundY(p.x, p.z), 12, dt);
    if (p.passive) { p.speed = 0; p.aim = false; return; }
    if (p.melee) {
      if (d > 75) { p.speed = 0; return; }
      if (d > 1.5) { P.moveToward(p, pl.x, pl.z, 3.8, dt, 8); if (G.col.resolve(p.x, p.z, 0.3, OUT, 0.5)) { p.x = OUT.x; p.z = OUT.z; } } else p.speed = 0;
      p.shootT = (p.shootT === undefined ? 0.8 : p.shootT) - dt;
      if (d < 1.7 && p.shootT <= 0 && !pl.veh && pl.down <= 0) { p.shootT = 1.1 + Math.random() * 0.5; p.punchT = 0.34; game.hurt(6 * POL.D.dmg, p); if (G.audio) G.audio.thud(pl.x, pl.z); }
      if (p.punchT > 0) p.punchT -= dt;
      return;
    }
    if (d > 75 || pl.down > 0 && d < 3) { p.speed = 0; p.aim = false; return; }
    const los = G.col.los(p.x, p.z, pl.x, pl.z);
    if (d > (p.hold || 11) || !los) { P.moveToward(p, pl.x, pl.z, 3.4, dt, 8); if (G.col.resolve(p.x, p.z, 0.3, OUT, 0.5)) { p.x = OUT.x; p.z = OUT.z; } }
    else { p.speed = 0; p.th += G.angDiff(p.th, Math.atan2(pl.x - p.x, pl.z - p.z)) * Math.min(1, 8 * dt); }
    p.aim = los && d < 32;
    p.shootT = (p.shootT === undefined ? 1 + Math.random() * 1.5 : p.shootT) - dt;
    if (p.shootT <= 0 && p.aim) {
      p.shootT = 1.3 + Math.random() * 1.1;
      const hitP = Math.random() < (pl.veh ? 0.45 : pl.speed > 5 ? 0.13 : 0.28), ty = pl.y + 1.1 + (hitP ? 0 : 1.2), jx = hitP ? 0 : (Math.random() - 0.5) * 3;
      tracer(p.x, p.y + 1.4, p.z, pl.x + jx, ty, pl.z + jx); if (G.audio) G.audio.shot(p.x, p.z, false);
      if (hitP) { if (pl.veh) V.damage(pl.veh, 6 * POL.D.dmg, p); else game.hurt(6 * POL.D.dmg, p); }
    }
  };
  // after the controller: prompts and purchases
  X.update = function (dt) {
    const pl = G.player;
    talk(dt);
    if (X.near && !game.prompt) {
      const gk = pl.weapon || 1, gw = W[gk]; const nx = 0;
      game.prompt = 'E  Khobz & raïb 15 DH   ·   B  ' + gw.name + ' ammo ×' + gw.pack + ' ' + gw.packCost + ' DH' + '';
      if (I.hit('KeyE') || I.touch.btn.actHit) { I.touch.btn.actHit = false; if (pl.hp >= 100) hud.say('Moul l’hanout', 'Ma fik walou a sahbi. Rje3 mlli tjou3.|ما فيك والو أ صاحبي. رجع ملي تجوع'); else if (pl.cash < 15) hud.say('Moul l’hanout', 'Bla flous, bla khobz.|بلا فلوس بلا خبز'); else { game.addCash(-15); pl.hp = Math.min(100, pl.hp + 40); hud.toast('Bssaha!', '+40 health'); if (G.audio) G.audio.pickup(); } }
      if (I.hit('KeyB')) { if (pl.cash < gw.packCost) hud.say('Moul l’hanout', gw.packCost + ' dirham. Ana machi jam3iya khayriya.|أنا ماشي جمعية خيرية'); else { game.addCash(-gw.packCost); pl.am[gk] += gw.pack; hud.say('Moul l’hanout', 'Ma khditihomch men 3andi, yak?|ما خديتيهمش من عندي، ياك؟'); if (G.audio) G.audio.pickup(); } }
      if (nx && I.hit('KeyN')) { if (pl.cash < W[nx].price) hud.say('Moul l’hanout', W[nx].price + ' dirham, w ma kayn la kridi.|ما كاين لا كريدي'); else { game.addCash(-W[nx].price); pl.guns[nx] = true; pl.am[nx] += W[nx].pack * 2; X.setWeapon(nx); hud.say('Moul l’hanout', 'Hak. W 3endak tgoul chi wahed.|هاك. وعنداك تگول شي واحد'); if (G.audio) G.audio.pickup(); } }
    }
    if (X.nearArm && !game.prompt) { game.prompt = X.shopOpen ? 'E  Close' : 'E  Open the weapon shop'; if (I.hit('KeyE') || I.touch.btn.actHit) { I.touch.btn.actHit = false; if (X.shopOpen) X.closeShop(); else X.openShop(); } }
    rockets(dt);
    if (X.hintT > 0 && game.state === 'play') { X.hintT -= dt; if (X.hintT <= 0) hud.toast('X — draw / change weapon', 'Click to shoot · weapon shops are marked on the map'); }
    // police return fire
    if (POL.heat >= 2) for (const p of P.list) {
      if (p.kind !== 'cop' || p.state !== 'cop' || p.veh) continue;
      p.shootT = (p.shootT === undefined ? 1 + Math.random() : p.shootT) - dt; if (p.shootT > 0) continue; p.shootT = 1.1 + Math.random() * 0.9;
      const d = G.dist(p.x, p.z, pl.x, pl.z); if (d > 30 || d < 2 || !G.col.los(p.x, p.z, pl.x, pl.z)) continue;
      const hitP = Math.random() < (pl.veh ? 0.5 : pl.speed > 5 ? 0.16 : 0.34), ty = pl.y + 1.1 + (hitP ? 0 : 1.2), jx = hitP ? 0 : (Math.random() - 0.5) * 3;
      tracer(p.x, p.y + 1.4, p.z, pl.x + jx, ty, pl.z + jx); if (G.audio) G.audio.shot(p.x, p.z, false);
      if (hitP) { if (pl.veh) V.damage(pl.veh, 7 * POL.D.dmg, p); else game.hurt(8 * POL.D.dmg, p); }
    }
  };
  // ---------------------------------------------------------------- Darija street talk
  // One voice at a time. Roughly one passer-by in seven is a talker: walk up to them and they answer
  // (they never start a conversation). Each talker keeps one recorded voice (see voices/CREDITS.md).
  const VOX = G.VOX || {}, FEM = ['F1', 'F2', 'F3', 'F4'], MASC = ['M1', 'M2', 'M3'];
  let lastNear = null;
  X.voice = true;
  function voiceOf(p) { if (!p.vox) { const L = p.look && p.look.fem ? FEM : MASC; p.vox = L[(Math.random() * L.length) | 0]; } return p.vox; }
  X.say = function (p, cat) {
    if (!X.voice || !G.audio || !G.audio.voice || G.audio.voiceBusy()) return false;
    const set = (VOX[voiceOf(p)] || {})[cat]; if (!set || !set.length) return false;
    const h = game.hour, ok = set.filter(l => !l[1] || (l[1] === 'am' && h >= 5 && h < 12) || (l[1] === 'pm' && h >= 17 && h < 22) || (l[1] === 'n' && (h >= 22 || h < 4)));
    if (!ok.length) return false;
    let l = ok[(Math.random() * ok.length) | 0]; if (l[0] === p.lastLine && ok.length > 1) l = ok[(ok.indexOf(l) + 1) % ok.length];
    p.lastLine = l[0]; G.audio.voice('voices/' + l[0] + '.mp3', p.x, p.z);
    return true;
  };
  X.bark = function () { };
  X.jacked = function (v) { let best = null, bd = 9; for (const p of P.list) { if (p.kind !== 'civ' || p.npc || p.state === 'dead') continue; const d = G.dist(p.x, p.z, v.x, v.z); if (d < bd) { bd = d; best = p; } } if (best) X.say(best, 'angry'); };
  function initTalk() {
    if (X.talkOn) return; X.talkOn = true;
    const hurt0 = G.onPedHurt; G.onPedHurt = function (p, dmg, by) { if (hurt0) hurt0(p, dmg, by); if (p.kind === 'civ' && !p.npc && p.hp > 0 && by === G.player && Math.random() < 0.6) X.say(p, 'angry'); };
  }
  function talk(dt) {
    const pl = G.player; if (pl.veh || pl.down > 0) { lastNear = null; return; }
    let best = null, bd = 2.3;
    for (const p of P.list) {
      if (p.saidT > 0) p.saidT -= dt;
      if (p.kind !== 'civ' || p.npc || p.veh || (p.state !== 'walk' && p.state !== 'idle')) continue;
      const d = G.dist(p.x, p.z, pl.x, pl.z); if (d < bd) { bd = d; best = p; }
    }
    if (best && best !== lastNear) {
      if (best.talker === undefined) best.talker = Math.random() < 1 / 7;
      if (best.talker && !(best.saidT > 0) && !pl.aim && X.say(best, best.greeted ? 'busy' : 'greet')) {
        best.greeted = true; best.saidT = 60;
        // stop and turn to the player while answering
        best.th = Math.atan2(pl.x - best.x, pl.z - best.z); if (best.state === 'walk') { best.state = 'idle'; best.t = 2.2; }
      }
    }
    lastNear = best;
  }
  X.frame = function (dt) {
    const pl = G.player, play = game.state === 'play';
    for (let k = X.tracers.length - 1; k >= 0; k--) { const t = X.tracers[k]; for (let q = 1; q <= 7; q++) { const f = q / 7.5; G.fx.light(t.x0 + (t.x1 - t.x0) * f, t.y0 + (t.y1 - t.y0) * f, t.z0 + (t.z1 - t.z0) * f, 1, 0.85, 0.45, 0.8, 0.28); } G.fx.light(t.x0, t.y0, t.z0, 1, 0.8, 0.4, 1, 1.3); t.t -= dt; if (t.t <= 0) X.tracers.splice(k, 1); }
    const armed = play && pl.aim && !pl.hide;
    X.gun.visible = !!armed; X.cross.style.display = armed ? 'block' : 'none';
    if (armed) { const s = Math.sin(pl.th), c = Math.cos(pl.th); const gl = W[pl.weapon].len || 0.24, fw = 0.5 + gl * 0.5; X.gun.scale.set(gl > 0.5 ? 1.3 : 1, gl > 0.5 ? 0.7 : 1, gl / 0.24); X.gun.position.set(pl.x - c * 0.24 + s * fw, pl.y + 1.42, pl.z + s * 0.24 + c * fw); X.gun.rotation.y = pl.th; }
    const txt = pl.weapon ? W[pl.weapon].name.toUpperCase() + ' · ' + pl.am[pl.weapon] : 'FISTS · X = WEAPON'; if (X.ammoEl.textContent !== txt) X.ammoEl.textContent = txt;
  };
})(window.G);
