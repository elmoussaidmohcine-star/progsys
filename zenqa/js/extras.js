'use strict';
// ZENQA — corner shops (moul l'hanout) and firearms.
(function (G) {
  const M = G.map, P = G.peds, V = G.veh, POL = G.police, game = G.game, I = G.input, hud = G.hud;
  const X = G.extras = { shops: [], tracers: [], cool: 0 };
  const OUT = { hit: false, x: 0, z: 0, nx: 0, nz: 0, pen: 0 };
  const WANT = [[-438, -196], [-250, -330], [-130, -470], [-560, -300], [-300, 120], [-520, 250], [240, -190], [420, 60], [300, 180], [150, -20], [520, 440], [-330, 330], [60, 300], [420, -470]];
  const GREET = ['Salam a khouya! Ash khassek?', 'Marhba! Khobz skhoun, daba daba.', 'Ahlan a sat! Kolchi mojoud.', 'Tfeddel a weld l-houma.', 'Salam! Bghiti l-kridi? La la, l-youm la.'];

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
    const geo = kioskGeo(), mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    const names = ['HANOUT EL BARAKA', 'HANOUT SI BRAHIM', 'EPICERIE ATLAS', 'HANOUT EL KHEIR', 'CHEZ BA HASSAN'];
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
    const am = X.ammoEl = document.createElement('button'); am.style.cssText = 'pointer-events:auto;background:rgba(15,20,48,.6);border:2px solid rgba(244,234,214,.6);border-radius:14px;padding:3px 12px;font-weight:800;font-size:13px;letter-spacing:.5px;color:inherit'; am.title = 'Switch weapon (X)';
    am.addEventListener('click', () => X.toggle()); document.getElementById('stat').appendChild(am);
  };
  X.reset = function () {
    for (const s of X.shops) {
      if (s.ped && !s.ped.gone) P.remove(s.ped);
      s.ped = P.add(s.kx, s.kz, 'civ', { skin: G.hex(0xc98f62), top: G.hex(0x3a6ea8), bot: G.hex(0x3a3a3a), robe: G.hex(0x3a6ea8), hat: 1, hatCol: G.hex(0xf2f2ee), s: 1 }, { keep: true, npc: true, th: s.th, state: 'idle' });
      if (G.blips) G.blips.push({ x: s.x, z: s.z, kind: 'food', label: 'Hanout' });
    }
    const pl = G.player; pl.weapon = 0; if (pl.ammo === undefined) pl.ammo = 24; pl.aim = false;
  };
  X.toggle = function () { const pl = G.player; if (pl.veh) return; pl.weapon = pl.weapon ? 0 : 1; hud.toast(pl.weapon ? 'Pistol' : 'Fists', pl.weapon ? pl.ammo + ' rounds' : ''); };

  function tracer(x0, y0, z0, x1, y1, z1) { X.tracers.push({ x0, y0, z0, x1, y1, z1, t: 0.07 }); }
  // hitscan from (ox,oy,oz) along unit dir; returns hit description
  function cast(ox, oy, oz, dx, dy, dz, range, skipPed) {
    const hl = Math.hypot(dx, dz) || 1e-6, hx = dx / hl, hz = dz / hl, slope = dy / hl;
    let best = range * hl, hit = { kind: null };
    const tw = G.col.ray(ox, oz, ox + hx * best, oz + hz * best, 1.0) * best; if (tw < best) { best = tw; hit = { kind: 'wall' }; }
    if (slope < -0.001) { const sg = (oy - M.groundY(ox, oz)) / -slope; if (sg < best) { best = sg; hit = { kind: 'ground' }; } }
    for (const p of P.list) {
      if (p === skipPed || p.state === 'dead' || p.hide) continue;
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
    const pl = G.player; if (pl.ammo <= 0) { hud.toast('No ammo', 'Ask moul l’hanout'); X.cool = 0.5; return; }
    pl.ammo--; X.cool = 0.26;
    G.camera.getWorldDirection(dir); pl.th = Math.atan2(dir.x, dir.z);
    const ox = pl.x + Math.sin(pl.th) * 0.5, oz = pl.z + Math.cos(pl.th) * 0.5, oy = pl.y + 1.42;
    // aim at what the camera centre sees
    const ch = cast(G.cam.px, G.cam.py, G.cam.pz, dir.x, dir.y, dir.z, 140, pl);
    let ax = ch.x - ox, ay = ch.y - oy, az = ch.z - oz; const al = Math.hypot(ax, ay, az) || 1; ax /= al; ay /= al; az /= al;
    const h = cast(ox, oy, oz, ax, ay, az, 120, pl);
    tracer(ox, oy, oz, h.x, h.y, h.z); G.cam.shake = Math.min(1, G.cam.shake + 0.12);
    if (G.audio) G.audio.shot(pl.x, pl.z, true);
    if (h.kind === 'ped') { const p = h.p; if (p.npc) { p.stun = 1; } else P.knock(p, h.hx * 2.5, h.hz * 2.5, p.kind === 'cop' ? 32 : 40, pl); G.fx.spawn(h.x, h.y, h.z, 0, 1, 0, [0.6, 0.05, 0.05], 0.9, 0.25, 0.6, 0.4, 2, -6); }
    else if (h.kind === 'veh') { V.damage(h.v, 16, pl); if (h.v.ai && h.v.ai.mode === 'traffic') h.v.ai.panic = 8; for (let k = 0; k < 4; k++) G.fx.spawn(h.x, h.y, h.z, (Math.random() - 0.5) * 4, 1 + Math.random() * 3, (Math.random() - 0.5) * 4, [1, 0.8, 0.3], 1, 0.12, 0, 0.3, 1, -9); POL.crime(5, pl.x, pl.z); }
    else if (h.kind) for (let k = 0; k < 4; k++) G.fx.spawn(h.x, h.y, h.z, (Math.random() - 0.5) * 2, 1 + Math.random() * 2, (Math.random() - 0.5) * 2, [0.75, 0.68, 0.58], 0.8, 0.3, 1.2, 0.5, 2, -3);
    POL.crime(7, pl.x, pl.z); P.scare(pl.x, pl.z, 34, true);
  }
  // runs before the player controller so an armed click shoots instead of punching
  X.pre = function (dt) {
    const pl = G.player; if (X.cool > 0) X.cool -= dt;
    if (I.anyHit('KeyX', 'Digit1', 'Digit2')) X.toggle();
    const armed = pl.weapon === 1 && !pl.veh && pl.down <= 0; pl.aim = armed;
    if (armed) {
      const trig = I.keys.KeyK || I.anyHit('Mouse0', 'ControlLeft') || I.touch.btn.punchHit; I.touch.btn.punchHit = false; I.hits.KeyK = false;
      if (trig && X.cool <= 0) fire();
      G.camera.getWorldDirection(dir); pl.th += G.angDiff(pl.th, Math.atan2(dir.x, dir.z)) * Math.min(1, 14 * dt);
    }
    // corner shops
    if (!pl.veh && pl.down <= 0) for (const s of X.shops) {
      if (s.greet > 0) s.greet -= dt;
      if (G.dist(s.cx, s.cz, pl.x, pl.z) > 2.3) continue;
      if (s.greet <= 0) { s.greet = 40; hud.say('Moul l’hanout', GREET[Math.floor(Math.random() * GREET.length)]); }
      X.near = s; return;
    }
    X.near = null;
  };
  // after the controller: prompts and purchases
  X.update = function (dt) {
    const pl = G.player;
    if (X.near && !game.prompt) {
      game.prompt = 'E  Khobz & raïb — 15 DH     ·     B  Bullets ×12 — 80 DH';
      if (I.hit('KeyE') || I.touch.btn.actHit) { I.touch.btn.actHit = false; if (pl.hp >= 100) hud.say('Moul l’hanout', 'You look fine, a sahbi. Come back hungry.'); else if (pl.cash < 15) hud.say('Moul l’hanout', 'No dirhams, no khobz.'); else { game.addCash(-15); pl.hp = Math.min(100, pl.hp + 40); hud.toast('Bssaha!', '+40 health'); if (G.audio) G.audio.pickup(); } }
      if (I.hit('KeyB')) { if (pl.cash < 80) hud.say('Moul l’hanout', 'Eighty dirhams. I am not a charity.'); else { game.addCash(-80); pl.ammo += 12; hud.say('Moul l’hanout', 'You did not get these from me.'); if (G.audio) G.audio.pickup(); } }
    }
    // police return fire
    if (POL.heat >= 2) for (const p of P.list) {
      if (p.kind !== 'cop' || p.state !== 'cop' || p.veh) continue;
      p.shootT = (p.shootT === undefined ? 1 + Math.random() : p.shootT) - dt; if (p.shootT > 0) continue; p.shootT = 1.1 + Math.random() * 0.9;
      const d = G.dist(p.x, p.z, pl.x, pl.z); if (d > 30 || d < 2 || !G.col.los(p.x, p.z, pl.x, pl.z)) continue;
      const hitP = Math.random() < (pl.veh ? 0.5 : pl.speed > 5 ? 0.16 : 0.34), ty = pl.y + 1.1 + (hitP ? 0 : 1.2), jx = hitP ? 0 : (Math.random() - 0.5) * 3;
      tracer(p.x, p.y + 1.4, p.z, pl.x + jx, ty, pl.z + jx); if (G.audio) G.audio.shot(p.x, p.z, false);
      if (hitP) { if (pl.veh) V.damage(pl.veh, 7, p); else game.hurt(8, p); }
    }
  };
  X.frame = function (dt) {
    const pl = G.player, play = game.state === 'play';
    for (let k = X.tracers.length - 1; k >= 0; k--) { const t = X.tracers[k]; for (let q = 1; q <= 7; q++) { const f = q / 7.5; G.fx.light(t.x0 + (t.x1 - t.x0) * f, t.y0 + (t.y1 - t.y0) * f, t.z0 + (t.z1 - t.z0) * f, 1, 0.85, 0.45, 0.8, 0.28); } G.fx.light(t.x0, t.y0, t.z0, 1, 0.8, 0.4, 1, 1.3); t.t -= dt; if (t.t <= 0) X.tracers.splice(k, 1); }
    const armed = play && pl.aim && !pl.hide;
    X.gun.visible = !!armed; X.cross.style.display = armed ? 'block' : 'none';
    if (armed) { const s = Math.sin(pl.th), c = Math.cos(pl.th); X.gun.position.set(pl.x - c * 0.24 + s * 0.62, pl.y + 1.42, pl.z + s * 0.24 + c * 0.62); X.gun.rotation.y = pl.th; }
    const txt = pl.weapon ? 'PISTOL · ' + pl.ammo : 'FISTS · X'; if (X.ammoEl.textContent !== txt) X.ammoEl.textContent = txt;
  };
})(window.G);
