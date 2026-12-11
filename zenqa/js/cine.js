'use strict';
// ZENQA — cutscenes: letterboxed shots with scripted cameras, actors and subtitles.
// A scene is a list of shots: { cam:[x,y,z], to:[x,y,z]?, look:[x,y,z] | ped, fov?, who?, line?, t?, run?() }.
(function (G) {
  const game = G.game, hud = G.hud, P = G.peds, I = G.input;
  const C = G.cine = { on: false, off: false };
  let shots = null, k = -1, t = 0, dur = 0, onEnd = null, actors = [], hold = 0, hour0 = null, hid = false; const acting = [];
  const v3 = (a, y) => Array.isArray(a) ? a : [a.x, (a.y || 0) + (y == null ? 1.5 : y), a.z];
  const ease = x => x * x * (3 - 2 * x);

  const clear = (x0, z0, x1, z1) => !G.col || !G.col.los || G.col.los(x0, z0, x1, z1);
  const TMP = { hit: false, x: 0, z: 0 };
  // a camera position on a circle around a point, turned away from walls that would hide it
  C.around = function (c, r, y, a0) {
    for (let k = 0; k < 8; k++) { const a = a0 + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 0.785, x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r; if (clear(x, z, c.x, c.z) && !(G.col.resolve && G.col.resolve(x, z, 1.3, TMP, y))) return [x, y, z]; }
    return [c.x + Math.sin(a0) * r, y, c.z + Math.cos(a0) * r];
  };
  // spawn a scene actor (removed when the scene ends)
  C.actor = function (x, z, th, look, o) {
    const p = P.add(x, z, 'civ', Object.assign({ skin: G.hex(0xc98f62), top: G.hex(0x2a2a30), bot: G.hex(0x1a1a1e), robe: null, hat: 0, hatCol: null, s: 1, fem: false }, look || {}), Object.assign({ keep: true, npc: true, state: 'idle', th: th || 0 }, o || {}));
    if (p) actors.push(p); return p;
  };
  const face = (a, b) => { a.th = Math.atan2(b.x - a.x, b.z - a.z); };
  C.faceEach = (a, b) => { face(a, b); face(b, a); };
  // over-the-shoulder shot: the camera sits behind `from`, looking at `at`
  C.over = function (at, from, who, line, side, o) {
    const li0 = from;
    const dx = at.x - from.x, dz = at.z - from.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d; let s = side || 1;
    if (d < 1.5) from = { x: at.x - ux * 1.5, z: at.z - uz * 1.5 };   // too close: pull the camera back
    let cx = from.x - ux * 0.95 + uz * 0.48 * s, cz = from.z - uz * 0.95 - ux * 0.48 * s;
    if (!clear(cx, cz, at.x, at.z)) { s = -s; cx = from.x - ux * 0.95 + uz * 0.48 * s; cz = from.z - uz * 0.95 - ux * 0.48 * s; }   // a wall is in the way: other shoulder
    return Object.assign({ cam: [cx, 1.68, cz], to: [cx + ux * 0.18, 1.66, cz + uz * 0.18], look: [at.x - uz * 0.1 * s, (at.y || 0) + 1.52, at.z + ux * 0.1 * s], fov: 36, who, line, sp: at, li: li0 }, o || {});
  };
  // two people seen from the side
  C.two = function (a, b, who, line, side, o) {
    const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1, r = Math.max(3.2, d * 1.5); let s = side || 1;
    if (!clear(mx + dz / d * r * s, mz - dx / d * r * s, mx, mz)) s = -s;
    const cx = mx + dz / d * r * s, cz = mz - dx / d * r * s;
    return Object.assign({ cam: [cx, 1.5, cz], to: [cx - dz / d * 0.5 * s, 1.5, cz + dx / d * 0.5 * s], look: [mx, 1.3, mz], fov: 42, who, line }, o || {});
  };
  // a conversation: lines = [[speakerKey, name, text], …] between two peds {a, b}
  C.talk = function (a, b, lines, first) {
    C.faceEach(a, b); const out = [];
    lines.forEach((l, n) => {
      const sp = l[0] === 'a' ? a : b, li = l[0] === 'a' ? b : a;
      out.push(n === 0 && first !== false ? C.two(a, b, l[1], l[2], 1) : C.over(sp, li, l[1], l[2], l[0] === 'a' ? 1 : -1));
    });
    return out;
  };

  function show(n) {
    k = n; t = 0; const s = shots[k]; hud.clearSay();
    for (const p of acting) p.act = null; acting.length = 0;
    if (s.sp && s.line) { s.sp.act = 'talk'; acting.push(s.sp); if (s.li) { s.li.act = 'listen'; acting.push(s.li); } }
    if (s.run) s.run();
    dur = s.t || (s.line ? Math.max(2.8, s.line.split('|')[0].length * 0.066) + 0.5 : 3);
    if (s.line) hud.say(s.who || '', s.line, dur - 0.25);
    G.camera.fov = s.fov || 45; G.camera.updateProjectionMatrix();
  }
  function end() {
    if (!C.on) return; C.on = false; hud.clearSay();
    for (const p of acting) p.act = null; acting.length = 0;
    for (const p of actors) if (!p.gone) P.remove(p); actors = [];
    if (hid) { G.player.hide = false; hid = false; }
    for (const m of G.markers.list) { m.mesh.visible = true; if (m.beam) m.beam.visible = true; }
    document.body.classList.remove('cine'); G.cam.cine = null; game.focus = null;
    if (hour0 != null) { game.hour = hour0; hour0 = null; }
    G.camera.fov = 60; G.camera.updateProjectionMatrix();
    game.state = 'play'; if (game.camSnap) game.camSnap();
    const f = onEnd; onEnd = null; shots = null; if (f) f();
  }
  C.skip = end;
  C.next = force => { if (C.on && (force === true || hold <= 0)) { hold = 0.25; if (k + 1 < shots.length) show(k + 1); else end(); } };

  // opt: { hour } temporarily sets the time of day; the callback runs when the scene is over or skipped
  C.play = function (list, done, opt) {
    list = (list || []).filter(Boolean);
    if (C.off || !list.length || game.state !== 'play') { if (done) done(); return false; }
    shots = list; onEnd = done || null; C.on = true; game.state = 'cine'; hold = 0.4;
    const pl = G.player; pl.speed = 0; pl.aim = false; if (pl.veh) { pl.veh.in.thr = 0; pl.veh.in.steer = 0; }
    if (opt && opt.hour != null) { hour0 = game.hour; game.hour = opt.hour; }
    if (actors.some(a => a.hero)) { pl.hide = true; hid = true; }
    for (const m of G.markers.list) { m.mesh.visible = false; if (m.beam) m.beam.visible = false; }
    document.body.classList.add('cine');
    G.cam.cine = (dt, c) => {
      const s = shots && shots[k]; if (!s) return;
      const u = ease(Math.min(1, t / Math.max(0.1, dur))), a = s.cam, b = s.to || s.cam, L = typeof s.look === 'function' ? s.look() : v3(s.look);
      c.position.set(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u); c.lookAt(L[0], L[1], L[2]);
      game.focus = { x: L[0], z: L[2] };
    };
    show(0); return true;
  };
  C.update = function (dt) {
    if (!C.on) return;
    t += dt; hold -= dt;
    if (I.anyHit('Enter', 'Space', 'KeyE')) C.next(); else if (I.anyHit('Backspace', 'Tab')) { end(); return; }
    if (C.on && t >= dur) { if (k + 1 < shots.length) show(k + 1); else end(); }
  };
  addEventListener('DOMContentLoaded', () => {
    const b = document.getElementById('cine-skip'); if (b) b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); end(); });
    const n = document.getElementById('cine-next'); if (n) n.addEventListener('pointerdown', e => { e.preventDefault(); C.next(false); });
  });
})(window.G);
