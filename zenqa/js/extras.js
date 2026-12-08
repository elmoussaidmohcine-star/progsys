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
    initTalk();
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
    const pl = G.player; pl.weapon = 0; pl.aim = false; if (!pl.guns) pl.guns = { 0: true, 1: true }; if (!pl.am) pl.am = { 1: 24, 2: 0, 3: 0, 4: 0 };
  };
  const W = X.weapons = [
    { name: 'Fists' },
    { name: 'Pistol', dmg: 40, cool: 0.26, spread: 0.006, pellets: 1, range: 120, len: 0.24, pack: 12, packCost: 80, snd: 1 },
    { name: 'Mitraillette', dmg: 17, cool: 0.085, spread: 0.028, pellets: 1, range: 100, len: 0.46, auto: true, pack: 40, packCost: 150, price: 900, snd: 0.8 },
    { name: 'Shotgun', dmg: 15, cool: 0.85, spread: 0.07, pellets: 8, range: 45, len: 0.8, pack: 8, packCost: 120, price: 1500, snd: 1.5 },
    { name: 'Carabine', dmg: 95, cool: 1.1, spread: 0.0, pellets: 1, range: 260, len: 0.98, pack: 6, packCost: 140, price: 2500, snd: 1.3 }
  ];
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
    const pl = G.player, w = W[pl.weapon]; if (pl.am[pl.weapon] <= 0) { hud.toast('No ammo', 'Ask moul l’hanout'); X.cool = 0.5; return; }
    pl.am[pl.weapon]--; X.cool = w.cool;
    G.camera.getWorldDirection(dir); pl.th = Math.atan2(dir.x, dir.z);
    const ox = pl.x + Math.sin(pl.th) * 0.5, oz = pl.z + Math.cos(pl.th) * 0.5, oy = pl.y + 1.42;
    // aim at what the camera centre sees
    const ch = cast(G.cam.px, G.cam.py, G.cam.pz, dir.x, dir.y, dir.z, w.range + 20, pl);
    let ax = ch.x - ox, ay = ch.y - oy, az = ch.z - oz; const al = Math.hypot(ax, ay, az) || 1; ax /= al; ay /= al; az /= al;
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
    if (I.hit('KeyX')) X.toggle(); for (let k = 0; k < W.length; k++) if (I.hit('Digit' + (k + 1))) X.setWeapon(k);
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
      if (s.greet <= 0) { s.greet = 40; hud.say('Moul l’hanout', GREET[Math.floor(Math.random() * GREET.length)]); }
      X.near = s; return;
    }
    X.near = null;
  };
  // after the controller: prompts and purchases
  X.update = function (dt) {
    const pl = G.player;
    talk(dt);
    if (X.near && !game.prompt) {
      const gk = pl.weapon || 1, gw = W[gk]; let nx = 0; for (let k = 2; k < W.length; k++) if (!pl.guns[k]) { nx = k; break; }
      game.prompt = 'E  Khobz & raïb 15 DH   ·   B  ' + gw.name + ' ammo ×' + gw.pack + ' ' + gw.packCost + ' DH' + (nx ? '   ·   N  ' + W[nx].name + ' ' + W[nx].price + ' DH' : '');
      if (I.hit('KeyE') || I.touch.btn.actHit) { I.touch.btn.actHit = false; if (pl.hp >= 100) hud.say('Moul l’hanout', 'Ma fik walou a sahbi. Rje3 mlli tjou3.|ما فيك والو أ صاحبي. رجع ملي تجوع'); else if (pl.cash < 15) hud.say('Moul l’hanout', 'Bla flous, bla khobz.|بلا فلوس بلا خبز'); else { game.addCash(-15); pl.hp = Math.min(100, pl.hp + 40); hud.toast('Bssaha!', '+40 health'); if (G.audio) G.audio.pickup(); } }
      if (I.hit('KeyB')) { if (pl.cash < gw.packCost) hud.say('Moul l’hanout', gw.packCost + ' dirham. Ana machi jam3iya khayriya.|أنا ماشي جمعية خيرية'); else { game.addCash(-gw.packCost); pl.am[gk] += gw.pack; hud.say('Moul l’hanout', 'Ma khditihomch men 3andi, yak?|ما خديتيهمش من عندي، ياك؟'); if (G.audio) G.audio.pickup(); } }
      if (nx && I.hit('KeyN')) { if (pl.cash < W[nx].price) hud.say('Moul l’hanout', W[nx].price + ' dirham, w ma kayn la kridi.|ما كاين لا كريدي'); else { game.addCash(-W[nx].price); pl.guns[nx] = true; pl.am[nx] += W[nx].pack * 2; X.setWeapon(nx); hud.say('Moul l’hanout', 'Hak. W 3endak tgoul chi wahed.|هاك. وعنداك تگول شي واحد'); if (G.audio) G.audio.pickup(); } }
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
  // ---------------------------------------------------------------- Darija street talk
  // each line: latin Darija shown in the bubble | Arabic script for the (optional) device voice
  const BARK = {
    amb: ['Salam a khouya!|السلام أ خويا', 'Labas 3lik?|لاباس عليك؟', 'Fin ghadi a sahbi?|فين غادي أ صاحبي؟', 'Skhoun l-hal l-youm!|سخون الحال اليوم', 'Yallah, zid!|يالله زيد', 'Bchhal hadi?|بشحال هادي؟', 'Wa fin a l-3chir!|وا فين أ العشير', 'Lah y3awn.|الله يعاون', 'Atay b na3na3, a zin!|أتاي بالنعناع أ الزين', 'Ghali bzaf!|غالي بزاف', 'Balak! Balak!|بالاك بالاك', 'Sir, Lah yster.|سير الله يستر', 'Kolchi mzyan, hamdoullah.|كلشي مزيان الحمد لله', 'Ach had z-zham!|آش هاد الزحام', 'Ma3lich, daba nji.|ماعليش دابا نجي', 'Wakha a sidi.|واخا أ سيدي', 'Chouf chouf!|شوف شوف', 'Lbarh kan l-match zwin.|البارح كان الماتش زوين', 'Bghit ghir qhiwa.|بغيت غير قهيوة', 'Tbarkellah 3lik!|تبارك الله عليك', 'Safi, nmchiw.|صافي نمشيو', 'Mrrakch zwina, walakin skhouna!|مراكش زوينة ولكن سخونة'],
    flee: ['Wili wili!|ويلي ويلي', 'Hrbo! Hrbo!|هربو هربو', '3ta9o rrouh!|عتقو الروح', 'Ya latif!|يا لطيف', 'Fin l-boulis?!|فين البوليس؟', 'A 3ibad Llah!|أ عباد الله', 'Mchi, mchi!|مشي مشي'],
    hurt: ['Ay! Mal had l-hmar?|آي، مال هاد الحمار؟', 'Wach hmaqti?!|واش حماقتي؟', 'Ay ay ay, dhri!|آي آي آي ضهري', 'Lah ykhalik, baraka!|الله يخليك باراكا', 'Ghadi n3iyet l-boulis!|غادي نعيط للبوليس', 'Hchouma 3lik!|حشومة عليك'],
    jack: ['Tomobilti! Chffar!|طوموبيلتي، شفار', 'Rje3 a wld l-hram!|رجع أ ولد الحرام', 'Wa l-chffar! Chddouh!|وا الشفار، شدوه', 'Rah ba9i ma khlesstha!|راه باقي ما خلصتها'],
    cop: ['Wqef! Boulis!|وقف، بوليس', 'Hbes tomobil!|حبس الطوموبيل', 'Yddik l-fouq!|يديك لفوق', 'Ma tharrekch!|ما تحركش', 'Ghadi tkhless ghali!|غادي تخلص غالي'],
    crash: ['Chouf qddamek!|شوف قدامك', 'Wach 3ma?!|واش عمى؟', 'Fin t3llemti tsoug?|فين تعلمتي تسوق؟', 'Tomobilti jdida a sahbi!|طوموبيلتي جديدة أ صاحبي', 'Zid a sidi, zid!|زيد أ سيدي زيد']
  };
  const BUB = [], bv = new THREE.Vector3();
  let ambT = 3, copT = 2, crashT = 0, arVoice = null, voiceT = 0;
  X.voice = true;
  function findVoice() { try { const vs = speechSynthesis.getVoices(); arVoice = vs.find(v => /^ar[-_]MA/i.test(v.lang)) || vs.find(v => /^ar/i.test(v.lang)) || null; } catch (e) { arVoice = null; } return arVoice; }
  try { if (window.speechSynthesis) { findVoice(); speechSynthesis.addEventListener('voiceschanged', findVoice); } } catch (e) { }
  X.hasVoice = () => !!(arVoice || findVoice());
  X.speak = function (ar, pitch, vol, force) {
    if (!X.voice || !ar || !X.hasVoice()) return;
    try {
      if (speechSynthesis.speaking || speechSynthesis.pending) { if (!force) return; speechSynthesis.cancel(); }
      const u = new SpeechSynthesisUtterance(ar); u.voice = arVoice; u.lang = arVoice.lang; u.pitch = pitch || 1; u.rate = 1.08; u.volume = G.clamp((vol === undefined ? 1 : vol) * (G.audio ? G.audio.vol : 0.8), 0, 1);
      speechSynthesis.speak(u); voiceT = 1.5;
    } catch (e) { }
  };
  X.bark = function (p, cat, force) {
    if (!X.bubRoot || !p || (p.sayT > 0 && !force)) return;
    const pl = G.player, d = G.dist(p.x, p.z, pl.x, pl.z); if (d > 42) return;
    let b = BUB.find(o => o.t <= 0); if (!b) { if (!force) return; b = BUB[0]; }
    const L = BARK[cat], q = L[(Math.random() * L.length) | 0].split('|');
    b.p = p; b.t = 2.6; b.el.textContent = q[0]; b.el.className = 'zb ' + cat; p.sayT = 5;
    if (p.vp === undefined) p.vp = 0.7 + Math.random() * 0.9;
    if (d < 26 && (force || voiceT <= 0)) X.speak(q[1], p.vp, 1 - d / 34, false);
  };
  X.jacked = function (v) { let best = null, bd = 9; for (const p of P.list) { if (p.kind === 'player' || p.npc || p.state === 'dead') continue; const d = G.dist(p.x, p.z, v.x, v.z); if (d < bd) { bd = d; best = p; } } if (best) X.bark(best, best.kind === 'cop' ? 'cop' : 'jack', true); };
  function initTalk() {
    if (X.bubRoot) return;
    const st = document.createElement('style');
    st.textContent = '.zb{position:absolute;left:0;top:0;transform:translate(-50%,-100%);padding:5px 11px 6px;border-radius:13px;background:rgba(253,246,232,.94);color:#1b1730;font:600 14px/1.2 Alexandria,system-ui,sans-serif;white-space:nowrap;box-shadow:0 3px 10px rgba(0,0,0,.35);opacity:0;transition:opacity .18s;will-change:transform}.zb:after{content:"";position:absolute;left:50%;bottom:-6px;margin-left:-6px;border:6px solid transparent;border-bottom:0;border-top-color:rgba(253,246,232,.94)}.zb.flee,.zb.hurt,.zb.jack,.zb.crash{background:rgba(214,74,52,.95);color:#fff}.zb.flee:after,.zb.hurt:after,.zb.jack:after,.zb.crash:after{border-top-color:rgba(214,74,52,.95)}.zb.cop{background:rgba(31,60,160,.96);color:#fff}.zb.cop:after{border-top-color:rgba(31,60,160,.96)}';
    document.head.appendChild(st);
    X.bubRoot = document.createElement('div'); X.bubRoot.style.cssText = 'position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:3';
    document.body.appendChild(X.bubRoot);
    for (let k = 0; k < 7; k++) { const el = document.createElement('div'); el.className = 'zb'; X.bubRoot.appendChild(el); BUB.push({ el, t: 0, p: null }); }
    // reactions
    const scare0 = P.scare; P.scare = function (x, z, r, strong) { scare0(x, z, r, strong); let n = 0; for (const p of P.list) { if (n >= 2) break; if (p.kind === 'civ' && p.state === 'flee' && !p.npc && G.dist(p.x, p.z, x, z) < r && Math.random() < 0.5) { X.bark(p, 'flee'); n++; } } };
    const hurt0 = G.onPedHurt; G.onPedHurt = function (p, dmg, by) { if (hurt0) hurt0(p, dmg, by); if (p.kind !== 'player' && p.hp > 0 && by === G.player) X.bark(p, p.kind === 'cop' ? 'cop' : 'hurt', true); };
    const imp0 = G.onVehicleImpact; G.onVehicleImpact = function (v, imp, other) { if (imp0) imp0(v, imp, other); if (crashT <= 0 && imp > 3 && other && other.ai && other.ai.mode === 'traffic' && v.driver === 'player') { crashT = 2.5; X.bark(other, 'crash', true); } };
  }
  function talk(dt) {
    const pl = G.player; voiceT -= dt; crashT -= dt;
    for (const p of P.list) if (p.sayT > 0) p.sayT -= dt;
    for (const v of V.list) if (v.sayT > 0) v.sayT -= dt;
    ambT -= dt;
    if (ambT <= 0) {
      ambT = 1.1 + Math.random() * 2.2; let n = 0, pick = null;
      for (const p of P.list) { if (p.kind !== 'civ' || p.npc || p.veh || p.state === 'dead' || p.state === 'down' || p.state === 'flee' || p.sayT > 0) continue; if (G.dist(p.x, p.z, pl.x, pl.z) > 24) continue; n++; if (Math.random() * n < 1) pick = p; }
      if (pick) X.bark(pick, 'amb');
    }
    copT -= dt;
    if (copT <= 0 && POL.heat > 0) { copT = 2.5 + Math.random() * 2; for (const p of P.list) if (p.kind === 'cop' && !p.veh && p.state !== 'dead' && p.state !== 'down' && G.dist(p.x, p.z, pl.x, pl.z) < 32) { X.bark(p, 'cop'); break; } }
  }
  function bubbles(dt) {
    const w = innerWidth, h = innerHeight, show = game.state === 'play';
    for (const b of BUB) {
      if (b.t <= 0) continue; b.t -= dt; const p = b.p;
      const gone = !show || b.t <= 0 || p.gone || (p.kind && p.state === 'dead');
      if (gone) { b.t = 0; b.el.style.opacity = 0; continue; }
      bv.set(p.x, (p.y || 0) + (p.def ? p.def.H + 0.6 : 2.05), p.z).project(G.camera);
      if (bv.z > 1 || bv.z < -1) { b.el.style.opacity = 0; continue; }
      b.el.style.opacity = b.t < 0.3 ? b.t / 0.3 : 1;
      b.el.style.transform = 'translate(' + ((bv.x * 0.5 + 0.5) * w).toFixed(1) + 'px,' + ((-bv.y * 0.5 + 0.5) * h).toFixed(1) + 'px) translate(-50%,-100%)';
    }
  }
  X.frame = function (dt) {
    const pl = G.player, play = game.state === 'play';
    bubbles(dt);
    for (let k = X.tracers.length - 1; k >= 0; k--) { const t = X.tracers[k]; for (let q = 1; q <= 7; q++) { const f = q / 7.5; G.fx.light(t.x0 + (t.x1 - t.x0) * f, t.y0 + (t.y1 - t.y0) * f, t.z0 + (t.z1 - t.z0) * f, 1, 0.85, 0.45, 0.8, 0.28); } G.fx.light(t.x0, t.y0, t.z0, 1, 0.8, 0.4, 1, 1.3); t.t -= dt; if (t.t <= 0) X.tracers.splice(k, 1); }
    const armed = play && pl.aim && !pl.hide;
    X.gun.visible = !!armed; X.cross.style.display = armed ? 'block' : 'none';
    if (armed) { const s = Math.sin(pl.th), c = Math.cos(pl.th); const gl = W[pl.weapon].len || 0.24, fw = 0.5 + gl * 0.5; X.gun.scale.set(gl > 0.5 ? 1.3 : 1, gl > 0.5 ? 0.7 : 1, gl / 0.24); X.gun.position.set(pl.x - c * 0.24 + s * fw, pl.y + 1.42, pl.z + s * 0.24 + c * fw); X.gun.rotation.y = pl.th; }
    const txt = pl.weapon ? W[pl.weapon].name.toUpperCase() + ' · ' + pl.am[pl.weapon] : 'FISTS · X'; if (X.ammoEl.textContent !== txt) X.ammoEl.textContent = txt;
  };
})(window.G);
