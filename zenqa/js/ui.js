'use strict';
// ZENQA — HUD, minimap, map screen, menus, touch controls.
(function (G) {
  const M = G.map, T = G.T, Z = G.Z, game = G.game, I = G.input, POL = G.police;
  const $ = id => document.getElementById(id);
  const hud = G.hud = {}, ui = G.ui = {};
  let el = {}, mapCv, mctx, bctx, PXC = 8, toastT = 0, bannerT = 0, zoneT = 0, lastZone = -1, cashT = 0, subQ = [], subT = 0, flashT = 0, shownCash = -1, lastHeat = -1;
  const BL = { home: '#1f8f8a', spray: '#d9662a', clinic: '#d6336c', police: '#2f5fb3', food: '#b8860b', gun: '#7a1616', contact: '#c1121f', dest: '#0fa89c', target: '#e01e1e', cop: '#2f5fb3' };
  const GLYPH = { home: 'H', spray: 'S', clinic: '+', police: 'P', food: 'F', gun: 'A' };

  function star(n, rin) { const p = []; for (let k = 0; k < n * 2; k++) { const a = k * Math.PI / n - Math.PI / 2, r = k % 2 ? rin : 1; p.push((50 + Math.cos(a) * r * 50).toFixed(1) + '% ' + (50 + Math.sin(a) * r * 50).toFixed(1) + '%'); } return 'polygon(' + p.join(',') + ')'; }

  // One-ink parchment map: zellige tiling behind, sepia streets, faint district lettering.
  const INK = '#3d2a18', PAPER = '#e6d5ae';
  function zellige(c, W) {
    const t = 48; c.strokeStyle = 'rgba(120,88,48,.30)'; c.lineWidth = 1.2;
    for (let y = 0; y <= W; y += t) for (let x = 0; x <= W; x += t) {
      c.beginPath(); for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, r = k % 2 ? t * 0.27 : t * 0.5; const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; if (k) c.lineTo(px, py); else c.moveTo(px, py); } c.closePath(); c.stroke();
      c.strokeRect(x + t / 2 - t * 0.15, y + t / 2 - t * 0.15, t * 0.3, t * 0.3);
      c.save(); c.translate(x + t / 2, y + t / 2); c.rotate(Math.PI / 4); c.strokeRect(-t * 0.15, -t * 0.15, t * 0.3, t * 0.3); c.restore();
    }
  }
  const NAMES = [['GUÉLIZ', -360, -400], ['HIVERNAGE', -360, 70], ['MEDINA', 300, -40], ['PALMERAIE', 380, -560], ['MENARA', -400, 420], ['AGDAL', 120, 500], ['SIDI GHANEM', 440, 400], ['KASBAH', 300, 170]];
  function buildMap() {
    PXC = 12; const N = G.N, W = N * PXC; mapCv = document.createElement('canvas'); mapCv.width = mapCv.height = W; const c = mapCv.getContext('2d');
    c.fillStyle = PAPER; c.fillRect(0, 0, W, W); zellige(c, W);
    const tint = { [Z.GUELIZ]: 0.10, [Z.HIVERNAGE]: 0.07, [Z.MEDINA]: 0.17, [Z.SOUK]: 0.21, [Z.KASBAH]: 0.15, [Z.INDUSTRIAL]: 0.12, [Z.JEMAA]: 0.05, [Z.KOUTOUBIA]: 0.05 };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = M.idx(i, j), t = M.type[k], z = M.zone[k]; let col = null, inset = 0;
      if (t === T.AVE) col = 'rgba(61,42,24,.92)'; else if (t === T.STREET) { col = INK; inset = 3; } else if (t === T.MSTREET) { col = 'rgba(61,42,24,.85)'; inset = 4; } else if (t === T.ALLEY) { col = 'rgba(61,42,24,.7)'; inset = 5; }
      else if (t === T.DIRT) { col = 'rgba(61,42,24,.45)'; inset = 4; } else if (t === T.PLAZA) col = 'rgba(150,105,55,.35)'; else if (t === T.PARK) col = 'rgba(96,112,58,.38)'; else if (t === T.WATER) col = 'rgba(70,110,120,.5)';
      else if (t === T.LOT || t === T.SPECIAL) col = tint[z] ? 'rgba(110,74,36,' + tint[z] + ')' : null; else if (z >= Z.PALMERAIE && z <= Z.AGDAL) col = 'rgba(96,112,58,.16)';
      if (!col) continue;
      if (inset) { let h = false, v = false; if (G.isRoadT(M.typeAt(i - 1, j)) || G.isRoadT(M.typeAt(i + 1, j))) h = true; if (G.isRoadT(M.typeAt(i, j - 1)) || G.isRoadT(M.typeAt(i, j + 1))) v = true; c.fillStyle = t === T.DIRT ? 'rgba(61,42,24,.5)' : t === T.ALLEY ? 'rgba(61,42,24,.75)' : INK; if (h || !v) c.fillRect(i * PXC, j * PXC + inset, PXC, PXC - inset * 2); if (v) { if (h || !v) { c.fillRect(i * PXC + inset, j * PXC, PXC - inset * 2, inset); c.fillRect(i * PXC + inset, j * PXC + PXC - inset, PXC - inset * 2, inset); } else c.fillRect(i * PXC + inset, j * PXC, PXC - inset * 2, PXC); } }
      else { c.fillStyle = col; c.fillRect(i * PXC, j * PXC, PXC, PXC); }
    }
    // big faint district names, printed into the paper
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(61,42,24,.26)';
    for (const n of NAMES) { const txt = n[0].split('').join('  '); c.font = '800 ' + (n[0].length > 8 ? 46 : 60) + 'px Alexandria, Georgia, serif'; c.fillText(txt, w2m0(n[1]), w2m0(n[2])); }
    c.strokeStyle = INK; c.lineWidth = 6; c.strokeRect(3, 3, W - 6, W - 6);
  }
  const w2m0 = v => (v + G.HALF) / G.CELL * 12;
  const w2m = v => (v + G.HALF) / G.CELL * PXC;
  function allBlips() {
    const out = [];
    for (const b of G.blips || []) out.push(b);
    for (const mk of G.markers.list) if (mk.blip) out.push({ x: mk.x, z: mk.z, kind: mk.blip, label: mk.label, big: true });
    if (G.missions && G.missions.blips) for (const b of G.missions.blips()) out.push(b);
    return out;
  }
  function blip(c, x, y, b, s) {
    const col = BL[b.kind] || '#fff';
    c.fillStyle = '#0b0e24'; c.strokeStyle = '#0b0e24'; c.lineWidth = 2;
    if (b.kind === 'contact') {
      const st = (r0, r1) => { c.beginPath(); for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8 - Math.PI / 2, r = k % 2 ? r1 : r0; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); c.fill(); };
      const R = s * 1.9; c.fillStyle = '#fff8e0'; st(R + 2.5, R * 0.72 + 2.5); c.fillStyle = col; st(R, R * 0.72);
      c.fillStyle = '#fff8e0'; c.font = '800 ' + Math.round(s * 1.7) + 'px Alexandria, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(b.letter || 'M', x, y + 0.5); return;
    }
    if (b.kind === 'dest' || b.kind === 'target') { c.save(); c.translate(x, y); c.rotate(Math.PI / 4); c.fillRect(-s - 1.5, -s - 1.5, s * 2 + 3, s * 2 + 3); c.fillStyle = col; c.fillRect(-s, -s, s * 2, s * 2); c.restore(); }
    else { c.beginPath(); c.arc(x, y, s + 1.5, 0, 7); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(x, y, s, 0, 7); c.fill(); }
    if (GLYPH[b.kind] && s >= 4) { c.fillStyle = '#fff8e0'; c.font = '800 ' + Math.round(s * 1.45) + 'px Alexandria, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(GLYPH[b.kind], x, y + 0.5); }
    if (b.letter) { c.fillStyle = '#0b0e24'; c.font = '800 ' + Math.round(s * 1.5) + 'px Alexandria, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(b.letter, x, y + 0.5); }
  }
  function drawMini() {
    const c = mctx, S = el.mini.width, R = S / 2, pl = G.player, yaw = G.cam.yaw, a = yaw - Math.PI;
    const sp = pl.veh ? Math.abs(pl.veh.vf) : 0, range = 95 + Math.min(70, sp * 2.2), sc = R / (range / G.CELL * PXC);
    c.fillStyle = PAPER; c.fillRect(0, 0, S, S);
    c.save(); c.translate(R, R); c.rotate(a); c.scale(sc, sc); c.translate(-w2m(pl.x), -w2m(pl.z)); c.imageSmoothingEnabled = true; c.drawImage(mapCv, 0, 0); c.restore();
    const ca = Math.cos(a), sa = Math.sin(a), k = R / range;
    const put = (b, s) => { const dx = (b.x - pl.x) * k, dz = (b.z - pl.z) * k; let x = dx * ca - dz * sa, y = dx * sa + dz * ca; const d = Math.hypot(x, y), mx = R - 12; if (d > mx) { if (!b.big && b.kind !== 'contact' && b.kind !== 'home') return; x *= mx / d; y *= mx / d; } blip(c, R + x, R + y, b, s); };
    for (const b of allBlips()) put(b, b.big ? 5 : 4);
    if (POL.heat > 0) for (const v of G.veh.list) if (v.def.cop && v.ai && v.ai.mode === 'police') put({ x: v.x, z: v.z, kind: (G.now * 3 | 0) % 2 ? 'cop' : 'target' }, 3.2);
    // player arrow
    const pa = (pl.veh ? pl.veh.th : pl.th) - yaw;
    c.save(); c.translate(R, R); c.rotate(-pa); c.fillStyle = '#0b0e24'; c.beginPath(); c.moveTo(0, -9); c.lineTo(7, 7); c.lineTo(0, 3.5); c.lineTo(-7, 7); c.closePath(); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, -6.5); c.lineTo(4.6, 4.6); c.lineTo(0, 2); c.lineTo(-4.6, 4.6); c.closePath(); c.fill(); c.restore();
    // north tick
    const nx = R + Math.sin(-a + Math.PI) * 0, ny = 0; void nx; void ny;
    const na = a - Math.PI / 2; c.fillStyle = '#7a1616'; c.font = '800 11px Alexandria, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('N', R + Math.cos(na) * (R - 22), R + Math.sin(na) * (R - 22));
  }
  function drawBig() {
    const c = bctx, S = el.big.width, k = S / mapCv.width, pl = G.player;
    c.imageSmoothingEnabled = true; c.drawImage(mapCv, 0, 0, S, S);
    for (const b of allBlips()) { const x = w2m(b.x) * k, y = w2m(b.z) * k; blip(c, x, y, b, b.big ? 8 : 6); if (b.label && (b.big || b.kind === 'contact')) { const tx = b.kind === 'contact' ? 'Mission · ' + b.label : b.label; c.font = (b.kind === 'contact' ? '800 17px' : '700 14px') + ' Alexandria, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.lineWidth = 4; c.strokeStyle = 'rgba(230,213,174,.9)'; c.strokeText(tx, x + (b.kind === 'contact' ? 20 : 12), y); c.fillStyle = b.kind === 'contact' ? '#8a0e18' : INK; c.fillText(tx, x + (b.kind === 'contact' ? 20 : 12), y); } }
    const th = pl.veh ? pl.veh.th : pl.th;
    c.save(); c.translate(w2m(pl.x) * k, w2m(pl.z) * k); c.rotate(Math.PI - th); c.fillStyle = '#0b0e24'; c.beginPath(); c.moveTo(0, -13); c.lineTo(10, 10); c.lineTo(0, 5); c.lineTo(-10, 10); c.closePath(); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, -10); c.lineTo(7, 7); c.lineTo(0, 3); c.lineTo(-7, 7); c.closePath(); c.fill(); c.restore();
  }

  // ---------------------------------------------------------------- HUD api
  hud.show = on => el.hud.classList.toggle('on', !!on);
  hud.toast = (t, s) => { el.toast.querySelector('.t').textContent = t || ''; el.toast.querySelector('.s').textContent = s || ''; el.toast.classList.add('on'); toastT = 3.2; el.zone.classList.remove('on'); zoneT = 0; };
  hud.banner = (t, s, kind, dur) => { el.banner.className = 'sh on ' + (kind || ''); el.banner.querySelector('.t').textContent = t; el.banner.querySelector('.s').textContent = s || ''; bannerT = dur || 3.6; };
  hud.cash = n => { if (!n) return; el.cashd.textContent = (n > 0 ? '+' : '−') + Math.abs(n).toLocaleString('en') + ' DH'; el.cashd.style.color = n > 0 ? 'var(--mint)' : 'var(--clay)'; el.cashd.style.opacity = 1; cashT = 2.2; };
  hud.flash = () => { el.flash.style.transition = 'none'; el.flash.style.opacity = 1; flashT = 0.08; };
  hud.fade = (on, cb) => { el.fade.classList.toggle('on', !!on); if (cb) setTimeout(cb, 480); };
  hud.heat = () => { };
  hud.objective = t => { if (!t) { el.obj.classList.add('hidden'); return; } el.obj.innerHTML = t; el.obj.classList.remove('hidden'); };
  hud.timer = s => { if (s == null) { el.timer.classList.add('hidden'); return; } const m = Math.floor(s / 60), ss = Math.floor(s % 60); el.timer.textContent = m + ':' + (ss < 10 ? '0' : '') + ss; el.timer.classList.toggle('low', s < 15); el.timer.classList.remove('hidden'); };
  hud.meter = (label, v, col) => { if (label == null) { el.meter.classList.add('hidden'); return; } el.meter.classList.remove('hidden'); el.meter.querySelector('span').textContent = label; const b = el.meter.querySelector('i'); b.style.width = Math.round(G.clamp(v, 0, 1) * 100) + '%'; b.style.background = col || (v < 0.3 ? 'var(--clay)' : 'var(--mint)'); };
  hud.say = (who, text, dur) => { const q = text.split('|'); subQ.push({ who, text: q[0], ar: q[1], dur: dur || Math.max(2.6, q[0].length * 0.062) }); };
  hud.clearSay = () => { subQ.length = 0; subT = 0; el.sub.textContent = ''; };
  hud.update = function (dt) {
    const pl = G.player; if (!pl || game.state === 'title') return;
    if (toastT > 0) { toastT -= dt; if (toastT <= 0) el.toast.classList.remove('on'); }
    if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) el.banner.classList.remove('on'); }
    if (cashT > 0) { cashT -= dt; if (cashT <= 0) el.cashd.style.opacity = 0; }
    if (flashT > 0) { flashT -= dt; if (flashT <= 0) { el.flash.style.transition = 'opacity .5s'; el.flash.style.opacity = 0; } }
    if (subT > 0) { subT -= dt; if (subT <= 0) el.sub.textContent = ''; }
    if (subT <= 0 && subQ.length) { const s = subQ.shift(); el.sub.innerHTML = ''; if (s.who) { const b = document.createElement('b'); b.textContent = s.who + ':'; el.sub.appendChild(b); } el.sub.appendChild(document.createTextNode(s.text)); subT = s.dur; if (s.ar && G.extras && G.extras.speak) G.extras.speak(s.ar, s.who === 'Sfayga' ? 0.9 : 1.1, 1, true); }
    if (shownCash !== pl.cash) { const d = pl.cash - shownCash, stp = Math.abs(d) < 3 || shownCash < 0 ? d : Math.sign(d) * Math.ceil(Math.abs(d) * 0.2); shownCash += stp; if (shownCash < 0) shownCash = pl.cash; el.cash.firstChild.textContent = shownCash.toLocaleString('en'); }
    const h = Math.floor(game.hour), m = Math.floor((game.hour % 1) * 60); el.clock.textContent = 'Day ' + game.day + ' · ' + (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
    el.hp.style.width = Math.max(0, pl.hp) + '%';
    if (POL.heat !== lastHeat) { lastHeat = POL.heat; for (let k = 0; k < 5; k++) el.heat.children[k].classList.toggle('on', k < POL.heat); }
    el.heat.classList.toggle('lost', POL.heat > 0 && !POL.seen);
    const v = pl.veh;
    el.car.classList.toggle('hidden', !v);
    if (v) { el.speed.firstChild.textContent = Math.round(Math.abs(v.vf) * 3.6 * 1.1); el.carname.textContent = v.def.name; const f = G.clamp(v.hp / v.def.hp, 0, 1); el.carbar.style.width = Math.round(f * 100) + '%'; el.carbar.style.background = f < 0.3 ? 'var(--clay)' : 'var(--mint)'; }
    if (game.prompt && game.state === 'play') { if (el.prompt.textContent !== game.prompt) el.prompt.textContent = game.prompt; el.prompt.classList.remove('hidden'); } else el.prompt.classList.add('hidden');
    const z = M.zoneAt(pl.x, pl.z);
    if (z !== lastZone && z !== Z.OUT) { if (lastZone >= 0 && toastT <= 0) { el.zone.textContent = G.ZONE_NAMES[z] || ''; el.zone.classList.add('on'); zoneT = 3; } lastZone = z; }
    if (zoneT > 0) { zoneT -= dt; if (zoneT <= 0) el.zone.classList.remove('on'); }
    if (game.state !== 'map') drawMini();
  };

  // ---------------------------------------------------------------- screens
  function show(id, on) { $(id).classList.toggle('hidden', !on); }
  function unlock() { try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { } }
  ui.pause = function (on) {
    if (on && game.state === 'play') { game.state = 'pause'; unlock(); refreshPause(); show('pause', true); $('b-resume').focus(); }
    else if (!on && (game.state === 'pause' || game.state === 'map')) { show('pause', false); show('mapscr', false); game.state = 'play'; el.view.focus(); }
  };
  ui.map = function (on) {
    if (on && (game.state === 'play' || game.state === 'pause')) { show('pause', false); game.state = 'map'; unlock(); drawBig(); show('mapscr', true); $('b-mapclose').focus(); }
    else if (!on && game.state === 'map') ui.pause(false);
  };
  const PEDK = [0.5, 1, 2.2, 4];
  ui.set = { ped: 1, foot: false, voice: true, amb: false, station: 0 };
  try { const o = JSON.parse(localStorage.getItem('zenqa-settings') || 'null'); if (o) Object.assign(ui.set, o); } catch (e) { }
  ui.applySettings = function () { if (ui.set.diff === undefined) ui.set.diff = 1; POL.setLevel(ui.set.diff); G.traffic.pedDensity = PEDK[ui.set.ped] || 1; if (G.audio) G.audio.everywhere = !!ui.set.foot; if (G.extras) G.extras.voice = !!ui.set.voice; if (G.audio) G.audio.ambience = !!ui.set.amb; };
  ui.saveSettings = function () { if (G.audio) ui.set.station = G.audio.station; try { localStorage.setItem('zenqa-settings', JSON.stringify(ui.set)); } catch (e) { } };
  function refreshPause() {
    for (const b of $('q-seg').children) b.classList.toggle('on', +b.dataset.q === game.quality);
    for (const b of $('p-seg').children) b.classList.toggle('on', +b.dataset.p === ui.set.ped);
    for (const b of $('d-seg').children) b.classList.toggle('on', +b.dataset.d === (ui.set.diff === undefined ? 1 : ui.set.diff));
    for (const b of $('m-seg').children) b.classList.toggle('on', +b.dataset.m === (ui.set.foot ? 1 : 0));
    for (const b of $('v-seg').children) b.classList.toggle('on', +b.dataset.v === (ui.set.voice ? 1 : 0));
    for (const b of $('a-seg').children) b.classList.toggle('on', +b.dataset.a === (ui.set.amb ? 1 : 0));
    if (G.audio) $('s-name').textContent = G.audio.stations[G.audio.station];
    const st = game.stats, done = G.missions ? G.missions.done.length : 0, tot = G.missions ? G.missions.total : 7;
    const ch = Object.keys(game.flags).filter(k => k.indexOf('charm') === 0).length;
    $('stats').textContent = 'Story missions ' + done + ' / ' + tot + '  ·  Khamsa charms ' + ch + ' / 24  ·  ' + st.km.toFixed(1) + ' km driven  ·  ' + st.fares + ' taxi fares  ·  arrested ' + st.busted + '×';
  }
  ui.title = function () {
    show('pause', false); show('mapscr', false); hud.show(false); hud.objective(null); hud.timer(null); hud.meter(null); hud.clearSay();
    game.pending = game.loadData(); show('b-cont', !!game.pending); show('title', true);
    (game.pending ? $('b-cont') : $('b-new')).focus();
  };
  function begin(cont) {
    if (G.audio) G.audio.unlock();
    hud.fade(true, () => { show('title', false); shownCash = -1; lastZone = -1; game.start(cont); hud.fade(false); el.view.focus(); });
  }
  ui.keys = function () {
    if (game.state === 'title') { I.hits = {}; return; }
    if (I.anyHit('Escape', 'KeyP')) { if (game.state === 'cine') G.cine.skip(); else if (game.state === 'play') ui.pause(true); else ui.pause(false); }
    if (I.hit('KeyM')) { if (game.state === 'map') ui.map(false); else ui.map(true); }
    if (I.hit('KeyR') && G.audio && game.state === 'play') G.audio.nextStation();
    // drop stale edge presses so they do not fire later
    for (const k in I.hits) if (I.hits[k]) { I.age = I.age || {}; I.age[k] = (I.age[k] || 0) + 1; if (I.age[k] > 20) { I.hits[k] = false; I.age[k] = 0; } } else if (I.age) I.age[k] = 0;
  };

  // ---------------------------------------------------------------- touch
  function bindTouch() {
    const t = I.touch; t.cx = 0; t.cy = 0;
    const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
    if (!isTouch) return;
    const enable = () => { if (t.on) return; t.on = true; show('touch', true); document.body.classList.add('touch'); };
    if (matchMedia('(pointer: coarse)').matches && !matchMedia('(hover: hover)').matches) enable();
    // go full screen and ask the phone for landscape when a game starts (ignored where not allowed)
    const land = () => { if (!t.on) return; try { const d = document.documentElement, f = d.requestFullscreen || d.webkitRequestFullscreen; const r = f && !document.fullscreenElement ? f.call(d) : null; const lock = () => { try { const q = screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape'); if (q && q.catch) q.catch(() => { }); } catch (e) { } }; if (r && r.then) r.then(lock, lock); else lock(); } catch (e) { } };
    for (const id of ['b-new', 'b-cont', 'b-resume']) $(id).addEventListener('click', land);
    $('b-anyway').addEventListener('click', () => document.body.classList.add('anyway'));
    addEventListener('touchstart', enable, { passive: true, once: true });
    const stick = $('stick'), knob = $('knob'); let sid = null, lid = null, lx = 0, ly = 0;
    const setStick = (e) => { const r = stick.getBoundingClientRect(); let x = (e.clientX - r.left - 65) / 50, y = (e.clientY - r.top - 65) / 50; const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } t.sx = x; t.sy = -y; knob.style.left = (40 + x * 40) + 'px'; knob.style.top = (40 + y * 40) + 'px'; };
    stick.addEventListener('pointerdown', e => { sid = e.pointerId; stick.setPointerCapture(sid); setStick(e); e.preventDefault(); });
    stick.addEventListener('pointermove', e => { if (e.pointerId === sid) setStick(e); });
    const endS = e => { if (e.pointerId === sid) { sid = null; t.sx = t.sy = 0; knob.style.left = '40px'; knob.style.top = '40px'; } };
    stick.addEventListener('pointerup', endS); stick.addEventListener('pointercancel', endS);
    const hold = (id, down, up) => { const b = $(id); b.addEventListener('pointerdown', e => { b.classList.add('down'); down(); e.preventDefault(); }); const u = () => { b.classList.remove('down'); if (up) up(); }; b.addEventListener('pointerup', u); b.addEventListener('pointercancel', u); b.addEventListener('pointerleave', u); };
    const veh = () => !!(G.player && G.player.veh);
    // big button: gas in a vehicle; on foot hit / fire / talk (E when a prompt is shown)
    hold('tb-gas', () => { if (veh()) t.gas = 1; else if (game.prompt && game.prompt[0] === 'E') t.btn.actHit = true; else { t.btn.punchHit = true; t.btn.fireHold = true; } }, () => { t.gas = 0; t.btn.fireHold = false; });
    hold('tb-brake', () => { if (veh()) t.brk = 1; else t.btn.jumpHit = true; }, () => { t.brk = 0; });
    hold('tb-hb', () => { if (veh()) t.btn.hb = true; else t.btn.sprint = true; }, () => { t.btn.hb = false; t.btn.sprint = false; });
    hold('tb-enter', () => { t.btn.enterHit = true; });
    hold('tb-act', () => { if (veh()) t.btn.hornHit = true; else I.hits.KeyX = true; });
    hold('tb-map', () => { ui.map(game.state !== 'map'); });
    hold('tb-menu', () => { ui.pause(game.state === 'play'); });
    el.view.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' || lid !== null) return; lid = e.pointerId; lx = e.clientX; ly = e.clientY; });
    el.view.addEventListener('pointermove', e => { if (e.pointerId !== lid) return; I.mx += (e.clientX - lx) * 2.2; I.my += (e.clientY - ly) * 2.2; lx = e.clientX; ly = e.clientY; I.lastMouse = G.now; });
    const endL = e => { if (e.pointerId === lid) lid = null; }; el.view.addEventListener('pointerup', endL); el.view.addEventListener('pointercancel', endL);
    const lab = (id, x) => { const b = $(id); if (b.textContent !== x) b.textContent = x; };
    ui.touchTick = () => { const v = veh(); t.x = t.sx || 0; t.y = v ? ((t.gas || 0) - (t.brk || 0) || (Math.abs(t.sy || 0) > 0.55 ? t.sy : 0)) : (t.sy || 0);
      const e = !v && game.prompt && game.prompt[0] === 'E', armed = !v && G.player && G.player.weapon > 0;
      lab('tb-gas', v ? 'Gas' : e ? 'Use' : armed ? 'Fire' : 'Hit'); lab('tb-brake', v ? 'Brake' : 'Jump'); lab('tb-hb', v ? 'Drift' : 'Run'); lab('tb-act', v ? 'Horn' : 'Gun'); };
    setInterval(() => { if (t.on) ui.touchTick(); }, 50);
  }

  ui.init = function () {
    el = { hud: $('hud'), mini: $('mini'), zone: $('zone'), toast: $('toast'), clock: $('clock'), cash: $('cash'), cashd: $('cashd'), hp: $('hpbar').firstChild, heat: $('heat'), car: $('car'), speed: $('speed'), carname: $('carname'), carbar: $('carbar').firstChild, obj: $('obj'), timer: $('timer'), meter: $('meter'), prompt: $('prompt'), sub: $('sub'), banner: $('banner'), flash: $('flash'), fade: $('fade'), big: $('bigmap'), view: $('view') };
    mctx = el.mini.getContext('2d'); bctx = el.big.getContext('2d');
    const cp = star(8, 0.78); $('mini-rim').style.clipPath = cp; el.mini.style.clipPath = cp;
    buildMap();
    $('b-new').addEventListener('click', () => begin(false));
    $('b-cont').addEventListener('click', () => begin(true));
    $('b-resume').addEventListener('click', () => ui.pause(false));
    $('b-map').addEventListener('click', () => ui.map(true));
    $('b-mapclose').addEventListener('click', () => ui.map(false));
    $('b-quit').addEventListener('click', () => { hud.fade(true, () => { if (G.missions) G.missions.fail(null, true); G.traffic.clear(false); G.police.setHeat(0); game.toTitle(); ui.title(); hud.fade(false); }); });
    $('q-seg').addEventListener('click', e => { const q = e.target.dataset.q; if (q === undefined) return; game.autoQ = false; game.setQuality(+q); refreshPause(); });
    $('d-seg').addEventListener('click', e => { const q = e.target.dataset.d; if (q === undefined) return; ui.set.diff = +q; ui.applySettings(); ui.saveSettings(); refreshPause(); });
    $('p-seg').addEventListener('click', e => { const q = e.target.dataset.p; if (q === undefined) return; ui.set.ped = +q; ui.applySettings(); ui.saveSettings(); refreshPause(); });
    $('m-seg').addEventListener('click', e => { const q = e.target.dataset.m; if (q === undefined) return; ui.set.foot = q === '1'; ui.applySettings(); ui.saveSettings(); refreshPause(); });
    $('v-seg').addEventListener('click', e => { const q = e.target.dataset.v; if (q === undefined) return; ui.set.voice = q === '1'; ui.applySettings(); ui.saveSettings(); refreshPause(); });
    $('a-seg').addEventListener('click', e => { const q = e.target.dataset.a; if (q === undefined) return; ui.set.amb = q === '1'; ui.applySettings(); ui.saveSettings(); refreshPause(); });
    $('s-seg').addEventListener('click', e => { const q = e.target.dataset.s; if (q === undefined || !G.audio) return; if (q === '2') G.audio.nextTrack(); else if (q !== '0') G.audio.setStation(G.audio.station + (+q), true); ui.saveSettings(); refreshPause(); });
    $('vol').addEventListener('input', e => { if (G.audio) G.audio.setVol(e.target.value / 100); });
    addEventListener('blur', () => { if (game.state === 'play') ui.pause(true); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && game.state === 'play') ui.pause(true); });
    if (G.audio && ui.set.station >= 0 && ui.set.station < G.audio.stations.length) G.audio.station = ui.set.station;
    ui.applySettings();
    bindTouch();
    ui.title();
  };
})(window.G);
