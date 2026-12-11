'use strict';
// ZENQA — the game itself: input, player, camera, world interactions, saving, main loop.
(function (G) {
  const M = G.map, T = G.T, clamp = G.clamp, V = G.veh, P = G.peds, POL = G.police, TR = G.traffic;
  const game = G.game = { state: 'boot', hour: 8.5, day: 1, timeScale: 1, stats: { km: 0, jacks: 0, smashed: 0, fares: 0, busted: 0, ko: 0 }, flags: {}, cut: 0, quality: 2 };
  const SAVE_KEY = 'zenqa-save-v1';

  // ---------------------------------------------------------------- input
  const I = G.input = { keys: {}, hits: {}, x: 0, y: 0, mx: 0, my: 0, wheel: 0, locked: false, drag: false, touch: { on: false, x: 0, y: 0, btn: {} }, lastMouse: -10 };
  I.hit = c => { if (I.hits[c]) { I.hits[c] = false; return true; } return false; };
  I.any = (...cs) => cs.some(c => I.keys[c]);
  I.anyHit = (...cs) => { let r = false; for (const c of cs) if (I.hit(c)) r = true; return r; };
  function bindInput(canvas) {
    addEventListener('keydown', e => {
      if (e.repeat) { if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault(); return; }
      I.keys[e.code] = true; I.hits[e.code] = true;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
    });
    addEventListener('keyup', e => { I.keys[e.code] = false; });
    addEventListener('blur', () => { I.keys = {}; });
    canvas.addEventListener('mousedown', e => {
      I.drag = true; I.lastMouse = G.now;
      if (e.button === 0) I.hits.Mouse0 = true;
      if (game.state === 'play' && !I.locked && !I.touch.on && canvas.requestPointerLock) { try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => { }); } catch (err) { } }
    });
    addEventListener('mouseup', () => { I.drag = false; });
    addEventListener('mousemove', e => { if (I.locked || I.drag) { I.mx += e.movementX || 0; I.my += e.movementY || 0; I.lastMouse = G.now; } });
    document.addEventListener('pointerlockchange', () => { I.locked = document.pointerLockElement === canvas; });
    canvas.addEventListener('wheel', e => { I.wheel += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
  }
  function readAxes() {
    let x = 0, y = 0;
    if (I.any('KeyA', 'ArrowLeft')) x -= 1; if (I.any('KeyD', 'ArrowRight')) x += 1;
    if (I.any('KeyW', 'ArrowUp')) y += 1; if (I.any('KeyS', 'ArrowDown')) y -= 1;
    if (I.touch.on) { x += I.touch.x; y += I.touch.y; }
    I.x = clamp(x, -1, 1); I.y = clamp(y, -1, 1);
  }

  // ---------------------------------------------------------------- player
  const OUT = { hit: false, x: 0, z: 0, nx: 0, nz: 0, pen: 0 };
  let pl;
  function makePlayer() {
    const s = M.poi.zineb ? { x: M.poi.zineb.x - 3, z: M.poi.zineb.z + 7, th: 0 } : M.poi.start;
    pl = G.player = P.add(s.x, s.z, 'player', { skin: G.hex(0xc98f62), top: G.hex(0x1f8f8a), bot: G.hex(0x22283a), robe: null, hat: 0, hatCol: null, s: 1.03 }, { state: 'idle', th: s.th });
    Object.assign(pl, { veh: null, lastVeh: null, hp: 100, cash: 250, down: 0, jump: 0, stam: 1, enterCool: 0, inv: 0 });
  }
  game.hurt = function (amt, by) {
    if (pl.inv > 0 || game.state !== 'play') return;
    pl.hp -= amt; G.cam.shake = Math.min(1, G.cam.shake + amt / 40);
    if (G.hud) G.hud.flash();
    if (G.audio) G.audio.thud(pl.x, pl.z);
    if (pl.hp <= 0) { pl.hp = 0; game.knockedOut(); }
  };
  function playerFoot(dt) {
    if (pl.down > 0) {
      pl.down -= dt; pl.state = 'down'; pl.tilt = Math.min(1, pl.tilt + dt * 6);
      const f = Math.exp(-4 * dt); pl.vx *= f; pl.vz *= f; pl.x += pl.vx * dt; pl.z += pl.vz * dt;
      if (G.col.resolve(pl.x, pl.z, 0.32, OUT, Math.max(0.5, pl.y + 0.4))) { pl.x = OUT.x; pl.z = OUT.z; }
      pl.y = M.groundY(pl.x, pl.z); pl.speed = 0;
      if (pl.down <= 0) { pl.state = 'idle'; pl.tilt = 0; }
      return;
    }
    const cy = G.cam.yaw, fx = Math.sin(cy), fz = Math.cos(cy), rx = -Math.cos(cy), rz = Math.sin(cy);
    let dx = fx * I.y + rx * I.x, dz = fz * I.y + rz * I.x; const dl = Math.hypot(dx, dz);
    const sprint = I.any('ShiftLeft', 'ShiftRight') || I.touch.btn.sprint;
    let sp = 0;
    if (dl > 0.1) { dx /= dl; dz /= dl; sp = (sprint && pl.stam > 0.05 ? 6.6 : 3.6) * Math.min(1, dl); pl.th += G.angDiff(pl.th, Math.atan2(dx, dz)) * Math.min(1, 12 * dt); }
    if (sprint && dl > 0.1) pl.stam = Math.max(0, pl.stam - dt * 0.09); else pl.stam = Math.min(1, pl.stam + dt * 0.2);
    pl.vx = G.damp(pl.vx, dx * sp, 12, dt); pl.vz = G.damp(pl.vz, dz * sp, 12, dt);
    pl.x += pl.vx * dt; pl.z += pl.vz * dt;
    pl.speed = Math.hypot(pl.vx, pl.vz); pl.phase += pl.speed * dt * P.gait(pl.speed, pl);
    if (G.col.resolve(pl.x, pl.z, 0.32, OUT, Math.max(0.5, pl.y + 0.4))) { pl.x = OUT.x; pl.z = OUT.z; }
    G.props.near(pl.x, pl.z, 1, p => {
      if (!p.def.solid) return;
      for (let q = 0; q < (p.x2 !== undefined ? 2 : 1); q++) { const qx = q ? p.x2 : p.x, qz = q ? p.z2 : p.z, rr = (q ? p.rr2 : Math.min(p.r, 1.9)) + 0.3, ex = pl.x - qx, ez = pl.z - qz, d = Math.hypot(ex, ez); if (d < rr && d > 0.001) { pl.x += ex / d * (rr - d); pl.z += ez / d * (rr - d); } }
    });
    // vehicles: solid, and dangerous when moving
    for (const vh of V.list) {
      const R = vh.def.rad + 0.5, ex0 = pl.x - vh.x, ez0 = pl.z - vh.z; if (ex0 * ex0 + ez0 * ez0 > R * R) continue;
      const sn = Math.sin(vh.th), cs = Math.cos(vh.th), dd = vh.def;
      for (let c = 0; c < dd.circ.length; c++) {
        const px = vh.x + sn * dd.circ[c], pz = vh.z + cs * dd.circ[c], ex = pl.x - px, ez = pl.z - pz, rr = dd.cr + 0.3, d = Math.hypot(ex, ez);
        if (d >= rr || d < 0.001) continue;
        const nx = ex / d, nz = ez / d, vs = Math.hypot(vh.vx, vh.vz), closing = vh.vx * nx + vh.vz * nz;
        pl.x += nx * (rr - d); pl.z += nz * (rr - d);
        if (vs > 4.5 && closing > 3 && pl.inv <= 0) { pl.down = 1.4 + vs * 0.04; pl.tilt = 0.01; pl.vx = vh.vx * 0.8 + nx * 2; pl.vz = vh.vz * 0.8 + nz * 2; game.hurt(clamp(vs * 2.4, 8, 90), vh); break; }
      }
    }
    // jump
    const gy = Math.max(M.groundY(pl.x, pl.z), G.col.floor(pl.x, pl.z, pl.y + 0.4));
    if (pl.mant) { // climbing a wall: go up hand over hand, then step onto the top
      const m = pl.mant; m.t -= dt; pl.jump = 1; pl.vx = pl.vz = 0; pl.th += G.angDiff(pl.th, Math.atan2(m.dx, m.dz)) * Math.min(1, 14 * dt);
      if (pl.y < m.h + 0.08) { pl.y = Math.min(m.h + 0.08, pl.y + (2.6 + (m.h - m.y0) * 0.9) * dt); pl.vy = 0; pl.handsUp = true; }
      else { pl.handsUp = false; pl.x += m.dx * 3.2 * dt; pl.z += m.dz * 3.2 * dt; m.in += 3.2 * dt; }
      if (m.in > 0.75 || m.t <= 0 || pl.down > 0) { pl.mant = null; pl.handsUp = false; pl.vy = 0; }
    }
    else if (pl.jump > 0 || pl.y > gy + 0.01) {
      pl.vy -= 16 * dt; pl.y += pl.vy * dt; pl.jump = 1;
      if (pl.y <= gy) { if (pl.vy < -13 && pl.inv <= 0) game.hurt((-pl.vy - 13) * 9, null); pl.y = gy; pl.vy = 0; pl.jump = 0; }
      else if (pl.vy > -6 && (I.hit('Space') || I.touch.btn.jumpHit)) { I.touch.btn.jumpHit = false; grab(); }
    }
    else {
      pl.y = G.damp(pl.y, gy, 18, dt);
      if (I.hit('Space') || I.touch.btn.jumpHit) { I.touch.btn.jumpHit = false; if (!grab()) { pl.vy = 5.6; pl.y += 0.02; pl.jump = 1; } }
    }
    pl.state = 'idle';
    // punch
    if (pl.punchT > 0) pl.punchT -= dt;
    if (!pl.aim && (I.anyHit('Mouse0', 'KeyK', 'ControlLeft') || I.touch.btn.punchHit) && pl.punchT <= 0) {
      I.touch.btn.punchHit = false; pl.punchT = 0.34;
      const hx = pl.x + Math.sin(pl.th) * 0.9, hz = pl.z + Math.cos(pl.th) * 0.9;
      let hit = null, bd = 1.25;
      for (const p of P.list) { if (p === pl || p.state === 'dead' || p.state === 'down' || p.veh || (p.look && p.look.fem)) continue; const d = G.dist(p.x, p.z, hx, hz); if (d < bd) { bd = d; hit = p; } }
      if (hit) {
        if (G.audio) G.audio.thud(hit.x, hit.z);
        hit.hp -= 12; hit.stun = 0.7;
        const kx = Math.sin(pl.th), kz = Math.cos(pl.th);
        if (hit.npc) { hit.hp = 30; }
        else if (hit.hp <= 6) { hit.hp = 20; P.knock(hit, kx * 3.5, kz * 3.5, 0, pl); if (!hit.robbed && hit.kind === 'civ') { hit.robbed = true; G.pickups.add(hit.x + kx, hit.z + kz, 'cash', 5 + Math.floor(Math.random() * 40)); } }
        else { hit.x += kx * 0.3; hit.z += kz * 0.3; if (hit.kind === 'civ') { hit.state = 'flee'; hit.t = 6; hit.fx = pl.x; hit.fz = pl.z; hit.nav = null; } }
        POL.crime(hit.kind === 'cop' ? 26 : 6, pl.x, pl.z); P.scare(pl.x, pl.z, 12, false);
      }
    }
  }
  function playerDrive(dt) {
    const v = pl.veh;
    v.in.steer = -I.x; v.in.thr = I.y; v.in.hb = I.any('Space') || !!I.touch.btn.hb;
    if (v.disabled || v.wreck) { v.in.thr = 0; }
    pl.x = v.x; pl.z = v.z; pl.y = v.y; pl.th = v.th; pl.vx = v.vx; pl.vz = v.vz; pl.speed = 0;
    if (v.def.bike) { pl.sit = true; pl.hide = false; pl.x = v.x - Math.sin(v.th) * 0.25; pl.z = v.z - Math.cos(v.th) * 0.25; pl.sitY = v.def.key === 'trike' ? -0.08 : -0.1; pl.lean = v.def.key === 'moped' ? v.roll : 0; }
    if (I.anyHit('KeyH') || I.touch.btn.hornHit) { I.touch.btn.hornHit = false; if (G.audio) G.audio.horn(v.x, v.z, v.def.bike, true); P.scare(v.x + Math.sin(v.th) * 8, v.z + Math.cos(v.th) * 8, 7, false); }
    if (v.def.cop && I.hit('KeyG')) v.siren = !v.siren;
    game.stats.km += Math.abs(v.vf) * dt / 1000;
    if (v.wreck && game.state === 'play') { game.hurt(200); }
  }
  game.enterVehicle = function (v, quiet) {
    if (!v || v.wreck) return false;
    if (v.ai && v.ai.mode !== 'parked') {
      // someone is driving: pull them out
      const d = V.doorPos(v, 1);
      if (v.rider) { const r = v.rider; P.dismount(r); P.knock(r, Math.cos(v.th) * 2.5, -Math.sin(v.th) * 2.5, 0, pl); }
      else { const cop = v.def.cop; const p = P.add(d.x + Math.cos(v.th) * 0.8, d.z - Math.sin(v.th) * 0.8, cop ? 'cop' : 'civ', null, { state: cop ? 'cop' : 'flee', t: 9, fx: v.x, fz: v.z }); if (p && !cop && Math.random() < 0.5) p.handsUp = true; }
      game.stats.jacks++; POL.crime(v.def.cop ? 30 : 8, v.x, v.z); P.scare(v.x, v.z, 14, true); if (G.extras && G.extras.jacked) G.extras.jacked(v);
      if (v.ai.officer && !v.ai.officer.gone) v.ai.officer.home = null;
    } else if (v.def.cop && POL.heat === 0 && !quiet) POL.crime(9, v.x, v.z);
    if (v.rider) { P.dismount(v.rider); }
    v.ai = null; v.driver = 'player'; v.touched = true; v.parked = false; v.siren = false;
    pl.veh = v; pl.lastVeh = v; pl.hide = !v.def.bike; pl.sit = !!v.def.bike; pl.down = 0; pl.state = 'idle'; pl.tilt = 0; pl.jump = 0; pl.mant = null; pl.handsUp = false;
    pl.enterCool = 0.4;
    if (G.hud && !quiet) G.hud.toast(v.def.name, G.audio && !v.def.cop ? '♪ ' + G.audio.stations[G.audio.station] + '  ·  R' : '');
    if (G.audio) G.audio.door();
    if (G.onEnterVehicle) G.onEnterVehicle(v);
    return true;
  };
  game.exitVehicle = function (force) {
    const v = pl.veh; if (!v) return;
    const sp = Math.hypot(v.vx, v.vz);
    let spot = null;
    for (const side of [1, -1]) { const d = V.doorPos(v, side); if (!G.col.resolve(d.x, d.z, 0.32, OUT, 0.5) || OUT.pen < 0.25) { spot = { x: OUT.hit ? OUT.x : d.x, z: OUT.hit ? OUT.z : d.z }; break; } }
    if (!spot) { const bx = v.x - Math.sin(v.th) * (v.def.L / 2 + 0.8), bz = v.z - Math.cos(v.th) * (v.def.L / 2 + 0.8); G.col.resolve(bx, bz, 0.32, OUT, 0.5); spot = { x: OUT.hit ? OUT.x : bx, z: OUT.hit ? OUT.z : bz }; }
    v.driver = null; v.in.thr = 0; v.in.steer = 0; v.in.hb = false;
    pl.veh = null; pl.hide = false; pl.sit = false; pl.lean = 0; pl.x = spot.x; pl.z = spot.z; pl.y = M.groundY(pl.x, pl.z); pl.enterCool = 0.4;
    if (sp > 7 && !force) { pl.down = 1.2 + sp * 0.03; pl.tilt = 0.01; pl.vx = v.vx * 0.7; pl.vz = v.vz * 0.7; game.hurt(clamp((sp - 5) * 1.6, 3, 60)); }
    else { pl.vx = pl.vz = 0; }
    if (G.audio) G.audio.door();
    if (G.onExitVehicle) G.onExitVehicle(v);
  };
  function nearestVehicle() {
    let best = null, bd = 3.3;
    for (const v of V.list) { if (v.wreck || v.locked) continue; const d = G.dist(v.x, v.z, pl.x, pl.z) - v.def.rad * 0.72; if (d < bd) { bd = d; best = v; } }
    return best;
  }

  // ---------------------------------------------------------------- camera
  const cam = G.cam = { yaw: 0, pitch: 0.3, dist: 6, zoom: 1, shake: 0, mode: 0, px: 0, py: 5, pz: 0, tx: 0, ty: 1, tz: 0, cine: null };
  const frustum = new THREE.Frustum(), pm = new THREE.Matrix4(), tv = new THREE.Vector3();
  G.inView = function (x, z) { tv.set(x, 1.2, z); return frustum.containsPoint(tv); };
  function updateCamera(dt, snap) {
    const c = G.camera, v = pl.veh;
    if (cam.cine) { cam.cine(dt, c); c.updateMatrixWorld(); pm.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); frustum.setFromProjectionMatrix(pm); return; }
    const sens = 0.0026;
    cam.yaw -= I.mx * sens; cam.pitch = clamp(cam.pitch + I.my * sens, -0.12, 1.25); I.mx = 0; I.my = 0;
    if (I.touch.on) { cam.yaw -= I.touch.cx * dt * 2.2; cam.pitch = clamp(cam.pitch + I.touch.cy * dt * 1.2, -0.12, 1.25); }
    if (I.any('KeyQ')) { cam.yaw += dt * 2.2; I.lastMouse = G.now; } if (I.any('KeyE') && !game.prompt) { /* E is interact */ }
    cam.zoom = clamp(cam.zoom + I.wheel * 0.1, 0.6, 2.2); I.wheel = 0;
    if (I.anyHit('KeyC', 'KeyV')) cam.mode = (cam.mode + 1) % 3;
    const idle = G.now - I.lastMouse;
    let tx, ty, tz, dist, sp = 0;
    if (v) {
      sp = Math.abs(v.vf);
      const back = v.vf < -2 && I.y < 0;
      if (idle > 1.1 && sp > 1.5) cam.yaw += G.angDiff(cam.yaw, v.th + (back ? Math.PI : 0)) * Math.min(1, (2.2 + sp * 0.06) * dt);
      if (idle > 2.5) cam.pitch = G.damp(cam.pitch, cam.mode === 2 ? 0.12 : 0.24, 1.5, dt);
      tx = v.x; tz = v.z; ty = v.y + v.def.H * 0.75 + 0.5; dist = (5.2 + v.def.L * 0.62 + sp * 0.035) * [1, 1.6, 0.72][cam.mode];
    } else {
      if (idle > 2.2 && pl.speed > 1 && pl.down <= 0) cam.yaw += G.angDiff(cam.yaw, pl.th) * Math.min(1, 1.1 * dt) * (Math.abs(G.angDiff(cam.yaw, pl.th)) > 2.5 ? 0.15 : 1);
      tx = pl.x; tz = pl.z; ty = pl.y + 1.55; dist = 4.4 * [1, 1.7, 0.7][cam.mode];
      if (pl.aim) { tx -= Math.cos(cam.yaw) * 0.62; tz += Math.sin(cam.yaw) * 0.62; ty += 0.08; dist *= 0.72; }
    }
    dist *= cam.zoom;
    const cp = Math.cos(cam.pitch), spi = Math.sin(cam.pitch);
    let ox = -Math.sin(cam.yaw) * cp, oz = -Math.cos(cam.yaw) * cp;
    // keep the camera out of buildings
    const t = G.col.ray(tx, tz, tx + ox * (dist + 0.6), tz + oz * (dist + 0.6), 2.6);
    let dd = dist; if (t < 1) dd = Math.max(0.9, (dist + 0.6) * t - 0.5);
    cam.dist = snap ? dd : (dd < cam.dist ? dd : G.damp(cam.dist, dd, 4, dt));
    let wx = tx + ox * cam.dist, wy = ty + spi * cam.dist + (cam.dist < dist * 0.6 ? (dist * 0.6 - cam.dist) * 0.5 : 0), wz = tz + oz * cam.dist;
    if (wy < 0.5) wy = 0.5;
    const k = snap ? 1 : 1 - Math.exp(-18 * dt);
    cam.px += (wx - cam.px) * k; cam.py += (wy - cam.py) * k; cam.pz += (wz - cam.pz) * k;
    cam.tx += (tx - cam.tx) * k; cam.ty += (ty - cam.ty) * k; cam.tz += (tz - cam.tz) * k;
    let sx = 0, sy = 0;
    if (cam.shake > 0.001) { sx = (Math.random() - 0.5) * cam.shake * 0.5; sy = (Math.random() - 0.5) * cam.shake * 0.5; cam.shake *= Math.exp(-5 * dt); }
    c.position.set(cam.px + sx, cam.py + sy, cam.pz);
    c.lookAt(cam.tx, cam.ty + 0.1, cam.tz);
    const fov = 60 + Math.min(16, sp * 0.3);
    if (Math.abs(c.fov - fov) > 0.05) { c.fov = G.damp(c.fov, fov, 3, dt || 1); c.updateProjectionMatrix(); }
    c.updateMatrixWorld(); pm.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); frustum.setFromProjectionMatrix(pm);
  }

  // ---------------------------------------------------------------- markers and pickups
  const MK = G.markers = { list: [] };
  MK.init = function () {
    MK.geo = new THREE.CylinderGeometry(1, 1, 1, 20, 1, true); MK.geo.translate(0, 0.5, 0);
    MK.make = col => new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
      uniforms: { col: { value: new THREE.Color(col) }, t: { value: 0 }, a: { value: 1 } },
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 col; uniform float t; uniform float a; varying vec2 vU; void main(){ float f = pow(1.0 - vU.y, 2.2); float st = 0.75 + 0.25 * sin(vU.x * 50.265 + t * 3.0); float band = smoothstep(0.0, 0.04, vU.y) ; gl_FragColor = vec4(col, (f * st * 0.85 + (1.0 - band) * 0.6) * a); }'
    });
  };
  MK.add = function (x, z, r, col, o) {
    o = o || {};
    const m = new THREE.Mesh(MK.geo, MK.make(col)); const h = o.h || 2.4;
    m.position.set(x, M.groundY(x, z) + 0.03, z); m.scale.set(r, h, r); m.renderOrder = 4; G.scene.add(m);
    const mk = { x, z, r, mesh: m, col, beam: null, blip: o.blip || null, label: o.label, on: true, h };
    if (o.beam) { const b = new THREE.Mesh(MK.geo, MK.make(col)); b.position.copy(m.position); b.scale.set(0.35, 70, 0.35); b.material.uniforms.a.value = 0.5; b.renderOrder = 4; G.scene.add(b); mk.beam = b; }
    MK.list.push(mk); return mk;
  };
  MK.remove = function (mk) { if (!mk) return; const k = MK.list.indexOf(mk); if (k >= 0) MK.list.splice(k, 1); G.scene.remove(mk.mesh); mk.mesh.material.dispose(); if (mk.beam) { G.scene.remove(mk.beam); mk.beam.material.dispose(); } mk.on = false; };
  MK.move = function (mk, x, z) { mk.x = x; mk.z = z; mk.mesh.position.set(x, M.groundY(x, z) + 0.03, z); if (mk.beam) mk.beam.position.copy(mk.mesh.position); };
  const PK = G.pickups = { list: [] };
  PK.init = function () {
    const g = new G.GB(false);
    g.box(-0.3, 0, -0.16, 0.3, 0.1, 0.16, G.hex(0x3a9a5a)); g.box(-0.26, 0.1, -0.13, 0.26, 0.16, 0.13, G.hex(0x58c07a));
    PK.cashGeo = g.build();
    const c = new G.GB(false), gold = G.hex(0xf2c230);                 // khamsa charm
    c.box(-0.26, 0, -0.05, 0.26, 0.42, 0.05, gold, { bottom: true }); for (let k = -1; k <= 1; k++) c.box(k * 0.17 - 0.065, 0.42, -0.05, k * 0.17 + 0.065, 0.8 - Math.abs(k) * 0.1, 0.05, gold);
    c.box(-0.4, 0.1, -0.05, -0.26, 0.36, 0.05, gold, { bottom: true }); c.box(0.26, 0.1, -0.05, 0.4, 0.36, 0.05, gold, { bottom: true }); c.box(-0.08, 0.16, -0.07, 0.08, 0.3, 0.07, G.hex(0x2f9a94), { bottom: true });
    PK.charmGeo = c.build();
    const b = new G.GB(false); b.box(-0.4, 0, -0.3, 0.4, 0.5, 0.3, G.hex(0x9a7a4a)); b.box(-0.42, 0.2, -0.32, 0.42, 0.28, 0.32, G.hex(0x6b4a2f)); PK.boxGeo = b.build();
    const s = new G.GB(false); s.cyl(0, 0, 0, 0.32, 0.38, 0.6, 7, G.hex(0xc9b48a), { cap: false }); s.cyl(0, 0.58, 0, 0.33, 0, 0.4, 7, G.hex(0xe2a020)); PK.sackGeo = s.build();
    const l = new G.GB(false); l.box(-0.22, 0, -0.04, 0.22, 0.6, 0.04, G.hex(0x5a2f1f), { bottom: true }); l.box(-0.18, 0.05, -0.06, 0.18, 0.55, 0.06, G.hex(0xe8dcc0), { bottom: true }); PK.bookGeo = l.build();
    PK.mat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x443311 });
  };
  PK.add = function (x, z, kind, val, fn) {
    const geo = kind === 'cash' ? PK.cashGeo : kind === 'charm' ? PK.charmGeo : kind === 'sack' ? PK.sackGeo : kind === 'book' ? PK.bookGeo : PK.boxGeo;
    const m = new THREE.Mesh(geo, PK.mat); m.position.set(x, M.groundY(x, z) + 0.5, z); m.castShadow = true; G.scene.add(m);
    const p = { x, z, kind, val, fn, mesh: m, r: kind === 'cash' ? 1.2 : 2.2, t: Math.random() * 6 }; PK.list.push(p); return p;
  };
  PK.remove = function (p) { const k = PK.list.indexOf(p); if (k >= 0) PK.list.splice(k, 1); G.scene.remove(p.mesh); p.gone = true; };
  PK.update = function (dt) {
    for (let k = PK.list.length - 1; k >= 0; k--) {
      const p = PK.list[k]; p.t += dt; p.mesh.rotation.y = p.t * 2; p.mesh.position.y = M.groundY(p.x, p.z) + 0.55 + Math.sin(p.t * 2.5) * 0.12;
      const reach = p.r + (pl.veh ? pl.veh.def.rad * 0.6 : 0);
      if (G.dist(p.x, p.z, pl.x, pl.z) < reach && (!p.footOnly || !pl.veh)) {
        if (p.kind === 'cash') { game.addCash(p.val); }
        if (p.fn) p.fn(p);
        if (G.audio) G.audio.pickup();
        PK.remove(p);
      }
    }
  };
  game.addCash = function (n) { pl.cash = Math.max(0, pl.cash + n); if (G.hud) G.hud.cash(n); };

  // ---------------------------------------------------------------- world services: food, body shops, safehouse, charms
  const CHARMS = [[-470, -640], [-110, -598], [-350, -190], [-628, -40], [-250, 60], [-410, 172], [104, -92], [200, -100], [330, -252], [270, 50], [540, -130], [470, 190], [-390, 610], [-470, 500], [90, 440], [560, 520], [400, 400], [290, -510], [560, -420], [150, -330], [-640, 228], [640, -300], [-20, -110], [-150, -280]];
  function setupServices() {
    game.shopCool = 0; game.bodyCool = 0;
    G.blips = [];
    const B = (x, z, kind, label) => { const b = { x, z, kind, label }; G.blips.push(b); return b; };
    for (const b of G.bodyshops) { b.mk = MK.add(b.x, b.z, 3.2, 0xffc22e, { h: 1.6 }); B(b.x, b.z, 'spray', 'Tôlerie (respray)'); }
    B(M.poi.clinic.x, M.poi.clinic.z, 'clinic', 'Clinic'); B(M.poi.police.x, M.poi.police.z, 'police', 'Police');
    B(M.poi.juice.x, M.poi.juice.z, 'food', 'Food & juice');
    game.riadMk = MK.add(M.poi.riad.x, M.poi.riad.z, 1.3, 0x4ee0c8, { h: 2.0 }); B(M.poi.riad.x, M.poi.riad.z, 'home', 'Riad (save)');
    if (G.extras) G.extras.reset();
    game.charms = [];
    CHARMS.forEach((c, k) => { if (game.flags['charm' + k]) return; let x = c[0], z = c[1]; if (G.col.resolve(x, z, 1.2, OUT)) { x = OUT.x; z = OUT.z; } const p = PK.add(x, z, 'charm', 0, () => { game.flags['charm' + k] = 1; const n = CHARMS.filter((q, i) => game.flags['charm' + i]).length; game.addCash(100); G.hud.toast('Khamsa charm ' + n + ' / ' + CHARMS.length, '+100 DH'); if (n === CHARMS.length) { game.addCash(5000); G.hud.banner('ALL CHARMS FOUND', 'Baraka! +5,000 DH', 'good'); } }); p.r = 1.8; });
  }
  function services(dt) {
    game.prompt = null;
    if (game.shopCool > 0) game.shopCool -= dt;
    const v = pl.veh;
    if (!v && pl.down <= 0) {
      for (const s of G.shops) {
        if (G.dist(s.x, s.z, pl.x, pl.z) > 2.4) continue;
        game.prompt = 'E  ' + s.label + ' — ' + s.price + ' DH';
        if (I.hit('KeyE') || I.touch.btn.actHit) {
          I.touch.btn.actHit = false;
          if (pl.hp >= 100) G.hud.toast('You are not hungry');
          else if (pl.cash < s.price) G.hud.toast('Not enough dirhams');
          else { game.addCash(-s.price); pl.hp = Math.min(100, pl.hp + s.heal); G.hud.toast(s.kind === 'juice' ? 'Bssaha! Fresh and cold.' : 'Bssaha!', '+' + s.heal + ' health'); if (G.audio) G.audio.pickup(); }
        }
        break;
      }
      // safehouse
      if (G.dist(M.poi.riad.x, M.poi.riad.z, pl.x, pl.z) < 1.5 && !game.riadIn) {
        game.riadIn = true;
        if (POL.heat > 0) G.hud.toast('Not with the police on your tail');
        else if (G.missions && G.missions.active) G.hud.toast('Finish the job first');
        else G.hud.fade(true, () => { game.hour = (game.hour + 6) % 24; pl.hp = 100; game.save(); G.hud.fade(false); G.hud.toast('Game saved', 'Rested at Riad Zenqa'); });
      } else if (G.dist(M.poi.riad.x, M.poi.riad.z, pl.x, pl.z) > 3) game.riadIn = false;
      const nv = pl.enterCool <= 0 ? nearestVehicle() : null;
      if (nv && !game.prompt) game.prompt = 'F  ' + (nv.ai && nv.ai.mode !== 'parked' ? 'Take the ' : 'Drive the ') + nv.def.name;
      if ((I.anyHit('KeyF', 'Enter') || I.touch.btn.enterHit) && nv) { I.touch.btn.enterHit = false; game.enterVehicle(nv); }
    } else if (v) {
      if (pl.enterCool <= 0 && (I.anyHit('KeyF', 'Enter') || I.touch.btn.enterHit)) { I.touch.btn.enterHit = false; game.exitVehicle(); return; }
      // body shop
      let inBay = false;
      for (const b of G.bodyshops) {
        if (G.dist(b.x, b.z, v.x, v.z) > 3.6) continue; inBay = true;
        if (game.bodyCool > 0 || Math.abs(v.vf) > 2.5) break;
        game.bodyCool = 1;
        if (v.def.cop) { G.hud.toast('“I am not touching a police car.”'); break; }
        if (POL.heat > 0 && POL.seen) { G.hud.toast('Lose the police first — they can see you'); break; }
        if (pl.cash < 150) { G.hud.toast('A respray is 150 DH', 'Come back with the money'); break; }
        game.state = 'cut';
        G.hud.fade(true, () => {
          game.addCash(-150); v.hp = v.def.hp; v.burn = 0; v.vx = v.vz = 0; v.th = b.th; v.x = b.x; v.z = b.z;
          const ps = v.def.paints.length > 1 ? v.def.paints : [[0.75, 0.1, 0.1], [0.1, 0.3, 0.6], [0.9, 0.9, 0.88], [0.15, 0.15, 0.17], [0.85, 0.65, 0.15]];
          let np = ps[Math.floor(Math.random() * ps.length)]; if (np === v.paint) np = ps[(ps.indexOf(np) + 1) % ps.length];
          V.repaint(v, np); POL.setHeat(0); if (G.audio) G.audio.spray();
          setTimeout(() => { G.hud.fade(false); game.state = 'play'; G.hud.toast('Fresh paint, clean record', '−150 DH'); if (G.onRespray) G.onRespray(v); }, 900);
        });
        break;
      }
      if (!inBay) game.bodyCool = 0;
    }
    if (pl.enterCool > 0) pl.enterCool -= dt;
  }

  // ---------------------------------------------------------------- failure states
  function respawn(where, th) {
    if (pl.veh) { const v = pl.veh; v.driver = null; pl.veh = null; }
    pl.hide = false; pl.sit = false; pl.down = 0; pl.tilt = 0; pl.state = 'idle'; pl.hp = 100; pl.x = where.x; pl.z = where.z; pl.y = M.groundY(pl.x, pl.z); pl.vx = pl.vz = 0; pl.th = th || 0; pl.inv = 3; pl.lastVeh = null;
    TR.clear(false); POL.setHeat(0); POL.pts = 0; cam.yaw = pl.th; updateCamera(0, true);
  }
  game.knockedOut = function () {
    if (game.state !== 'play') return;
    game.state = 'cut'; game.stats.ko++; pl.down = 99; pl.tilt = 0.01;
    if (pl.veh) { const v = pl.veh; v.driver = null; pl.veh = null; pl.hide = false; pl.sit = false; }
    if (G.missions) G.missions.fail('You were knocked out');
    G.hud.banner('KNOCKED OUT', 'The clinic kept 150 DH for the stitches', 'bad');
    if (G.audio) G.audio.sting(0);
    setTimeout(() => G.hud.fade(true, () => { game.addCash(-Math.min(pl.cash, 150)); game.hour = (game.hour + 5) % 24; respawn(M.poi.clinic, Math.PI); setTimeout(() => { G.hud.fade(false); game.state = 'play'; }, 500); }), 2200);
  };
  game.arrest = function () {
    if (game.state !== 'play') return;
    game.state = 'cut'; game.stats.busted++; pl.handsUp = true;
    if (pl.veh) game.exitVehicle(true);
    pl.handsUp = true; pl.vx = pl.vz = 0;
    if (G.missions) G.missions.fail('You were arrested');
    const fine = Math.min(pl.cash, Math.max(100, Math.round(pl.cash * 0.1)));
    G.hud.banner('ARRESTED', 'The commissariat fined you ' + fine + ' DH', 'bad');
    if (G.audio) G.audio.sting(0);
    setTimeout(() => G.hud.fade(true, () => { game.addCash(-fine); pl.handsUp = false; game.hour = (game.hour + 3) % 24; respawn(M.poi.police, Math.PI / 2); setTimeout(() => { G.hud.fade(false); game.state = 'play'; }, 500); }), 2200);
  };

  // hooks from other systems
  G.onVehicleImpact = function (v, imp, other) {
    if (v.driver === 'player') {
      cam.shake = Math.min(1, cam.shake + imp / 30);
      if (imp > 24) game.hurt((imp - 24) * 1.4);
      if (v.def.bike && imp > 8.5 && pl.veh === v) { game.exitVehicle(true); pl.down = 1.6; pl.tilt = 0.01; pl.vx = v.vx * 0.6; pl.vz = v.vz * 0.6; game.hurt(clamp((imp - 6) * 2.2, 4, 70)); }
      if (other && other.def.cop && other.driver !== 'player' && imp > 5) POL.crime(7, v.x, v.z);
      else if (other && other.ai && imp > 7) { POL.crime(2, v.x, v.z); }
    }
    if (other && other.driver === 'player' && v.ai && v.ai.mode === 'traffic' && imp > 5) { v.ai.panic = 7; if (v.rider && imp > 6) { const r = v.rider; P.knock(r, v.vx * 0.5, v.vz * 0.5, imp > 14 ? 40 : 6, other); v.ai = null; } }
    if (G.missions && G.missions.onImpact) G.missions.onImpact(v, imp, other);
  };
  G.onPedHurt = function (p, dmg, by) {
    if (p.thug) return;
    if (by === pl || (by && by.driver === 'player')) { POL.crime(p.kind === 'cop' ? 30 : p.state === 'dead' ? 20 : 9, p.x, p.z); P.scare(p.x, p.z, 18, true); }
  };
  G.onExplosion = function (v) {
    P.scare(v.x, v.z, 40, true); cam.shake = Math.min(1.5, cam.shake + clamp(1.6 - G.dist(v.x, v.z, pl.x, pl.z) / 30, 0, 1.5));
    const d = G.dist(v.x, v.z, pl.x, pl.z);
    if (v === pl.veh) game.hurt(200); else if (d < 8 && !pl.veh) { game.hurt((8 - d) * 12); pl.down = 1.5; pl.tilt = 0.01; }
    for (const p of P.list) { if (p === pl || p.veh) continue; const dd = G.dist(p.x, p.z, v.x, v.z); if (dd < 7) P.knock(p, (p.x - v.x) * 1.5, (p.z - v.z) * 1.5, 60, v.touched ? pl : null); }
    if (v.touched) POL.crime(14, v.x, v.z);
    if (G.missions && G.missions.onExplosion) G.missions.onExplosion(v);
  };
  G.onPropSmash = function () { game.stats.smashed++; if (game.stats.smashed % 6 === 0) POL.crime(3, pl.x, pl.z); P.scare(pl.x, pl.z, 10, false); };

  // ---------------------------------------------------------------- save / load
  game.save = function () {
    const s = { v: 1, am: pl.am, guns: pl.guns, cash: pl.cash, hour: game.hour, day: game.day, flags: game.flags, stats: game.stats, done: G.missions ? G.missions.done : [], quality: game.quality, vol: G.audio ? G.audio.vol : 0.8 };
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch (e) { }
    game.snapshot = s; return s;
  };
  game.loadData = function () { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); return s && s.v === 1 ? s : null; } catch (e) { return null; } };
  game.apply = function (s) {
    if (!s) return;
    pl.cash = s.cash | 0; pl.am = Object.assign({ 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }, s.am || { 1: s.ammo === undefined ? 24 : s.ammo }); pl.guns = s.guns || { 0: true, 1: true }; game.hour = s.hour || 8.5; game.day = s.day || 1; game.flags = s.flags || {}; Object.assign(game.stats, s.stats || {});
    if (G.missions) G.missions.done = s.done || [];
  };

  // ---------------------------------------------------------------- start / loop
  game.start = function (cont) {
    const s = cont ? (game.pending || game.loadData()) : null;
    game.flags = {}; pl.cash = 250; pl.am = { 1: 24, 2: 0, 3: 0, 4: 0, 5: 0 }; pl.guns = { 0: true, 1: true }; game.hour = 8.5;
    if (s) game.apply(s); else if (G.missions) G.missions.done = [];
    for (const p of PK.list.slice()) PK.remove(p);
    for (const m of MK.list.slice()) MK.remove(m);
    setupServices();
    const sp = s && s.done && s.done.length ? M.poi.riad : (M.poi.zineb ? { x: M.poi.zineb.x - 3, z: M.poi.zineb.z + 7, th: 0 } : M.poi.start);
    respawn({ x: sp.x + (s && s.done && s.done.length ? 2.5 : 0), z: sp.z }, sp === M.poi.riad ? Math.PI / 2 : 0); pl.inv = 0;
    if (G.missions) G.missions.reset();
    cam.cine = null; cam.pitch = 0.3; cam.yaw = pl.th; updateCamera(0, true);
    game.state = 'play'; G.hud.show(true);
    if (!s) setTimeout(() => { if (game.state === 'play' && G.missions && G.missions.scene && !game.flags.sc_open) G.missions.scene('open'); }, 700);
  };
  const LEDGE = { x: 0, z: 0, h: 0 };
  // jump next to a wall you can reach: climb it
  function grab() {
    if (!G.col.ledge(pl.x, pl.z, 1.15, pl.y + 0.4, pl.y + 4.6, LEDGE)) return false;
    let dx = LEDGE.x - pl.x, dz = LEDGE.z - pl.z; const d = Math.hypot(dx, dz);
    if (d < 0.05) { dx = Math.sin(pl.th); dz = Math.cos(pl.th); } else { dx /= d; dz /= d; }
    if (pl.speed > 0.5 && (pl.vx * dx + pl.vz * dz) < -0.3 * pl.speed) return false;   // running away from it: plain jump
    pl.mant = { dx, dz, h: LEDGE.h, y0: pl.y, in: 0, t: 4 }; pl.jump = 1; pl.vy = 0; if (G.audio && G.audio.thud) G.audio.thud(pl.x, pl.z);
    return true;
  }
  let last = 0, acc = 0, fpsT = 0, fpsN = 0;
  game.camSnap = () => { cam.yaw = pl.th; updateCamera(0, true); };
  function step(dt) {
    readAxes();
    game.hour += dt / 60 * game.timeScale; if (game.hour >= 24) { game.hour -= 24; game.day++; }
    if (pl.inv > 0) pl.inv -= dt;
    if (game.state === 'play') { if (G.extras) G.extras.pre(dt); if (pl.veh) playerDrive(dt); else playerFoot(dt); services(dt); if (G.extras) G.extras.update(dt); }
    else if (game.state === 'cut' || game.state === 'cine') { if (pl.veh) { pl.veh.in.thr = 0; pl.veh.in.hb = true; } else if (pl.down > 0) playerFoot(dt); }
    TR.update(dt); POL.update(dt);
    for (let k = 0; k < V.list.length; k++) V.step(V.list[k], dt);
    V.collide();
    P.update(dt);
    PK.update(dt); G.props.update(dt);
    if (G.missions) G.missions.update(dt);
  }
  game.sim = function (sec) { for (let k = 0; k < sec * 60; k++) { G.now += 1 / 60; step(1 / 60); } };
  function frame(tms) {
    requestAnimationFrame(frame);
    const now = tms / 1000; let dt = Math.min(0.1, now - last); last = now;
    if (!(dt > 0)) dt = 0.016;
    G.now = now;
    if (game.state === 'boot') return;
    const paused = game.state === 'pause' || game.state === 'map';
    if (game.state === 'title') {
      readAxes();
      game.hour = 17.9; TR.update(dt); for (let k = 0; k < V.list.length; k++) V.step(V.list[k], dt); V.collide(); P.update(dt);
    } else if (!paused) {
      // one simulation step per displayed frame (split only when a frame is long), so the picture
      // never repeats or skips a step on screens that are not exactly 60 Hz
      const n = Math.max(1, Math.ceil(dt / 0.021)); for (let k = 0; k < n; k++) step(dt / n);
    }
    if (G.ui) G.ui.keys();
    // visuals
    const night = G.sky.night; G.carModels.setNight(night);
    for (let k = 0; k < V.list.length; k++) { const v = V.list[k]; V.sync(v, paused ? 0 : dt); if (!paused && G.dist(v.x, v.z, pl.x, pl.z) < 150) V.effects(v, dt, night); }
    V.wheelMesh.instanceMatrix.needsUpdate = true;
    for (let k = 0; k < P.list.length; k++) P.pose(P.list[k]); P.flush();
    if (!paused) { G.fx.update(dt); for (const mk of MK.list) { mk.mesh.material.uniforms.t.value = now; mk.mesh.rotation.y = now * 0.5; } }
    if (V.boom) { V.boom.t -= dt; G.fx.light(V.boom.x, V.boom.y, V.boom.z, 1, 0.7, 0.3, V.boom.t * 2, 26); if (V.boom.t <= 0) V.boom = null; }
    if (G.extras) G.extras.frame(dt);
    if (G.cine && G.cine.on && !paused) G.cine.update(dt);
    updateCamera(paused ? 0 : dt);
    const focus = game.focus || pl.veh || pl;
    G.updateSky(game.hour, G.camera, focus, G.renderer);
    G.fx.flushLights();
    if (G.audio) G.audio.update(dt, paused);
    if (G.hud) G.hud.update(dt);
    if (G.post) G.post.render(G.scene, G.camera); else G.renderer.render(G.scene, G.camera);
    // adaptive quality
    fpsT += dt; fpsN++;
    if (fpsT > 4) { const fps = fpsN / fpsT; fpsT = 0; fpsN = 0; game.fps = fps; if (game.autoQ && fps < 27 && game.quality > 0) game.setQuality(game.quality - 1); }
  }
  game.setQuality = function (q) {
    game.quality = q; const r = G.renderer;
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, [1.5, 1.75, 2][q]));
    G.sky.sunL.castShadow = q > 0; r.shadowMap.enabled = q > 0;
    const ms = q === 2 ? 2048 : 1024; if (G.sky.sunL.shadow.mapSize.x !== ms) { G.sky.sunL.shadow.mapSize.set(ms, ms); if (G.sky.sunL.shadow.map) { G.sky.sunL.shadow.map.dispose(); G.sky.sunL.shadow.map = null; } }
    TR.density = [0.7, 0.9, 1][q];
    if (G.post) { G.post.on = q > 0; G.post.ao = q > 1; }
    G.scene.traverse(o => { if (o.material && o.material.isMeshLambertMaterial) o.material.needsUpdate = true; });
    r.setSize(innerWidth, innerHeight);
  };
  G.boot = function () {
    const canvas = document.getElementById('view');
    const r = G.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    if (G.post) G.post.init(r);
    G.scene = new THREE.Scene();
    G.camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.4, 6000);
    G.buildMaterials(); G.buildSky(G.scene); G.buildWorld(G.scene); G.buildProps(G.scene); G.buildGlows(G.scene); G.buildFx(G.scene);
    V.init(G.scene); P.init(G.scene); MK.init(); PK.init(); if (G.extras) G.extras.build(G.scene);
    makePlayer();
    game.autoQ = true; game.setQuality(2);
    addEventListener('resize', () => { r.setSize(innerWidth, innerHeight); G.camera.aspect = innerWidth / innerHeight; G.camera.updateProjectionMatrix(); });
    bindInput(canvas);
    if (G.ui) G.ui.init();
    game.pending = game.loadData();
    // title flyover around the Koutoubia and the square
    let a = 0.6;
    cam.cine = (dt, c) => { a += dt * 0.045; const cx = 150, cz = -90, R = 150; c.position.set(cx + Math.sin(a) * R, 46 + Math.sin(a * 0.7) * 8, cz + Math.cos(a) * R); c.lookAt(cx - 20, 14, cz + 10); };
    pl.hide = true; pl.x = 150; pl.z = -90;
    game.state = 'title';
    requestAnimationFrame(frame);
  };
})(window.G);
(function (G) {
  // return to the title flyover
  G.game.toTitle = function () {
    const pl = G.player, cam = G.cam; let a = 0.6;
    if (pl.veh) { pl.veh.driver = null; pl.veh = null; }
    pl.hide = true; pl.x = 150; pl.z = -90; pl.down = 0;
    cam.cine = (dt, c) => { a += dt * 0.045; const cx = 150, cz = -90, R = 150; c.position.set(cx + Math.sin(a) * R, 46 + Math.sin(a * 0.7) * 8, cz + Math.cos(a) * R); c.lookAt(cx - 20, 14, cz + 10); };
    G.game.state = 'title';
  };
})(window.G);
