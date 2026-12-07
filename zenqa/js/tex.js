'use strict';
// ZENQA — procedural textures and materials (everything is drawn on canvases at load).
(function (G) {
  const R = G.rng(1337);
  function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function tex(c, o) {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
    if (o && o.nearest) { t.magFilter = THREE.NearestFilter; }
    return t;
  }
  G.makeCanvas = cv; G.canvasTex = tex;

  function grain(size, lo, hi, blot, lines) {
    const c = cv(size, size), g = c.getContext('2d');
    const im = g.createImageData(size, size), d = im.data;
    for (let i = 0; i < size * size; i++) {
      const v = (lo + (hi - lo) * R()) * 255;
      d[i * 4] = v; d[i * 4 + 1] = v; d[i * 4 + 2] = v; d[i * 4 + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    for (let k = 0; k < blot; k++) {
      const x = R() * size, y = R() * size, r = 8 + R() * 40;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      const dark = R() < 0.6;
      gr.addColorStop(0, dark ? 'rgba(90,60,40,0.10)' : 'rgba(255,255,255,0.10)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) { g.setTransform(1, 0, 0, 1, ox, oy); g.fillRect(x - r, y - r, r * 2, r * 2); }
      g.setTransform(1, 0, 0, 1, 0, 0);
    }
    if (lines) lines(g, size);
    return c;
  }

  // facade style painter: overlay (RGBA details) + emissive (night lights). Units: metres.
  function facade(wm, hm, pw, ph, draw) {
    const o = cv(pw, ph), e = cv(pw, ph);
    const g = o.getContext('2d'), ge = e.getContext('2d');
    ge.fillStyle = '#000'; ge.fillRect(0, 0, pw, ph);
    const sx = pw / wm, sy = ph / hm;
    // helper: rect in metres with y up from the floor
    const mk = ctx => ({
      r(x, y, w, h, col) { ctx.fillStyle = col; ctx.fillRect(x * sx, ph - (y + h) * sy, w * sx, h * sy); },
      arch(x, y, w, h, col, k) { // rectangle with a round (k=1) or pointed top
        ctx.fillStyle = col; ctx.beginPath();
        const X = x * sx, Y = ph - y * sy, W = w * sx, H = h * sy, rr = W / 2;
        ctx.moveTo(X, Y); ctx.lineTo(X, Y - H + rr * (k || 1));
        ctx.ellipse(X + rr, Y - H + rr * (k || 1), rr, rr * (k || 1), 0, Math.PI, 0);
        ctx.lineTo(X + W, Y); ctx.closePath(); ctx.fill();
      },
      line(x0, y0, x1, y1, col, w) { ctx.strokeStyle = col; ctx.lineWidth = w || 1; ctx.beginPath(); ctx.moveTo(x0 * sx, ph - y0 * sy); ctx.lineTo(x1 * sx, ph - y1 * sy); ctx.stroke(); },
      text(s, x, y, size, col, font, align) { ctx.fillStyle = col; ctx.font = (font || '700') + ' ' + (size * sy) + 'px "Arial Narrow", Arial, sans-serif'; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, x * sx, ph - y * sy); },
      ctx
    });
    draw(mk(g), mk(ge), wm, hm);
    return { overlay: tex(o), emissive: tex(e), w: wm, h: hm };
  }

  G.buildMaterials = function () {
    const mats = G.mats = {};
    const tGrain = tex(grain(256, 0.86, 1.0, 26));
    const tPlaster = tex(grain(256, 0.88, 1.0, 40, (g, s) => {
      g.strokeStyle = 'rgba(80,50,30,0.07)';
      for (let k = 0; k < 14; k++) { g.lineWidth = 1 + R() * 2; g.beginPath(); const x = R() * s; g.moveTo(x, R() * s); g.lineTo(x + (R() - 0.5) * 14, R() * s); g.stroke(); }
    }));
    const tPaved = tex(grain(256, 0.9, 1.0, 16, (g, s) => {
      g.strokeStyle = 'rgba(60,40,30,0.22)'; g.lineWidth = 1.5;
      for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(0, k * 64); g.lineTo(s, k * 64); g.stroke(); }
      for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { const x = k * 64 + (r % 2) * 32; g.beginPath(); g.moveTo(x, r * 64); g.lineTo(x, r * 64 + 64); g.stroke(); }
    }));
    const tRough = tex(grain(256, 0.78, 1.0, 60));

    function lambert(o) { const m = new THREE.MeshLambertMaterial(Object.assign({ vertexColors: true }, o)); return m; }
    mats.ground = { m: lambert({ map: tRough }), uv: true, cast: false };
    mats.asphalt = { m: lambert({ map: tGrain }), uv: true, cast: false };
    mats.paved = { m: lambert({ map: tPaved }), uv: true, cast: false };
    mats.mark = { m: new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), uv: false, cast: false };
    mats.plain = { m: lambert({}), uv: false, cast: true };
    mats.plainDS = { m: lambert({ side: THREE.DoubleSide }), uv: false, cast: true };
    mats.water = { m: new THREE.MeshLambertMaterial({ color: 0x3a9a94, emissive: 0x0a2a2a, transparent: true, opacity: 0.86 }), uv: false, cast: false };
    mats.glassy = { m: new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }), uv: false, cast: false };

    G.facadeMats = [];
    function facadeMat(name, f, base) {
      const m = new THREE.MeshLambertMaterial({ vertexColors: true, map: base || tPlaster, emissiveMap: f.emissive, emissive: 0xffffff, emissiveIntensity: 0 });
      m.onBeforeCompile = sh => {
        sh.uniforms.detailMap = { value: f.overlay };
        sh.fragmentShader = sh.fragmentShader
          .replace('uniform float opacity;', 'uniform float opacity;\nuniform sampler2D detailMap;')
          .replace('#include <map_fragment>', '')
          .replace('#include <color_fragment>', [
            '#ifdef USE_COLOR', '  diffuseColor.rgb *= vColor;', '#endif',
            'vec4 gTex = texture2D( map, vUv * vec2(1.7, 1.0) );',
            'vec4 dTex = texture2D( detailMap, vUv );',
            'diffuseColor.rgb = mix( diffuseColor.rgb * gTex.rgb, dTex.rgb, dTex.a );'
          ].join('\n'));
      };
      mats[name] = { m, uv: true, cast: true, tw: f.w, th: f.h, bay: f.w, fh: f.h };
      G.facadeMats.push(m);
    }

    G.facadeMat = facadeMat; G.facade = facade;
    // --- medina upper floors: 12 m × 3.3 m
    facadeMat('plaster', facade(12, 3.3, 512, 128, (o, e) => {
      o.r(2.0, 1.15, 1.1, 1.45, '#6b4a33'); o.r(2.1, 1.25, 0.9, 1.25, '#2a1c15');
      for (let k = 0; k < 5; k++) o.line(2.1 + k * 0.225, 1.25, 2.1 + k * 0.225, 2.5, '#8a6a4a', 1.5);
      o.line(2.1, 1.9, 3.0, 1.9, '#8a6a4a', 1.5);
      o.r(8.6, 1.9, 0.6, 0.7, '#2a1c15'); o.r(8.55, 1.83, 0.7, 0.08, '#7a5a40');
      o.r(5.4, 2.55, 0.5, 0.35, '#3a2a20');
      o.ctx.fillStyle = 'rgba(70,40,25,0.10)'; o.ctx.fillRect(0, 118, 512, 10);
      e.r(2.1, 1.25, 0.9, 1.25, '#ffb45e'); for (let k = 0; k < 5; k++) e.line(2.1 + k * 0.225, 1.25, 2.1 + k * 0.225, 2.5, '#3a2410', 1.5);
    }));
    // --- medina ground floor: 12 m × 3.6 m
    facadeMat('plasterG', facade(12, 3.6, 512, 128, (o, e) => {
      o.ctx.fillStyle = 'rgba(70,40,25,0.16)'; o.ctx.fillRect(0, 92, 512, 36);
      // studded wooden door with carved frame
      o.arch(1.0, 0, 1.9, 2.9, '#e9dcc8', 1.0); o.arch(1.2, 0, 1.5, 2.6, '#5a3a22', 1.0);
      for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) o.r(1.42 + a * 0.5, 0.35 + b * 0.5, 0.07, 0.07, '#c9a04a');
      o.line(1.95, 0, 1.95, 2.5, '#3a2414', 1.5);
      // shop opening
      o.r(4.3, 0, 2.6, 2.5, '#1d1410'); o.r(4.2, 2.5, 2.8, 0.18, '#6a4a30');
      for (let k = 0; k < 7; k++) o.r(4.45 + k * 0.34, 0.9 + (k % 3) * 0.32, 0.26, 0.3, ['#c8502a', '#e0a030', '#2f7f8a', '#b03050', '#e8e0c8', '#3a5fb0', '#d07a2a'][k]);
      o.r(4.3, 0, 2.6, 0.75, '#4a3020');
      // blue door
      o.arch(8.3, 0, 1.5, 2.6, '#f2ece0', 1.0); o.arch(8.45, 0, 1.2, 2.4, '#2f5fb3', 1.0);
      o.line(9.05, 0, 9.05, 2.3, '#1f3f7a', 1.5); o.r(8.95, 1.15, 0.07, 0.07, '#d8b050');
      o.r(10.7, 2.2, 0.5, 0.5, '#2a1c15'); o.line(10.95, 2.2, 10.95, 2.7, '#8a6a4a', 1.5);
      e.r(4.3, 0.75, 2.6, 1.75, '#ffb860'); e.r(10.7, 2.2, 0.5, 0.5, '#ffb45e');
    }));
    // --- Guéliz upper floors: 16 m × 6.4 m (two storeys, four bays)
    facadeMat('apt', facade(16, 6.4, 1024, 512, (o, e) => {
      const lit = [[1, 0, 0, 1], [0, 1, 0, 0]];
      for (let f = 0; f < 2; f++) {
        const y0 = f * 3.2;
        o.r(0, y0 + 3.08, 16, 0.12, 'rgba(255,255,255,0.35)'); o.r(0, y0 + 3.02, 16, 0.06, 'rgba(60,30,20,0.25)');
        for (let b = 0; b < 2; b++) {
          const x0 = b * 8;
          const sh = (f + b) % 2 ? '#7f9484' : '#e6dccb';
          // window with shutters
          o.r(x0 + 0.75, y0 + 0.85, 0.42, 1.7, sh); o.r(x0 + 2.83, y0 + 0.85, 0.42, 1.7, sh);
          o.r(x0 + 1.15, y0 + 0.8, 1.7, 1.8, '#efe6d8'); o.r(x0 + 1.25, y0 + 0.9, 1.5, 1.6, '#34424e');
          o.line(x0 + 2.0, y0 + 0.9, x0 + 2.0, y0 + 2.5, '#efe6d8', 3); o.r(x0 + 1.1, y0 + 0.72, 1.8, 0.1, '#d8cbb8');
          if (lit[f][b * 2]) e.r(x0 + 1.25, y0 + 0.9, 1.5, 1.6, '#ffc97a');
          // balcony door
          o.r(x0 + 4.9, y0 + 0.1, 1.7, 2.5, '#efe6d8'); o.r(x0 + 5.0, y0 + 0.15, 1.5, 2.35, '#2e3b46');
          o.line(x0 + 5.75, y0 + 0.15, x0 + 5.75, y0 + 2.5, '#efe6d8', 3);
          o.r(x0 + 4.3, y0 + 0.0, 2.9, 0.14, '#cdbfae'); o.r(x0 + 4.3, y0 + 1.0, 2.9, 0.06, '#2a2a2a');
          for (let k = 0; k <= 14; k++) o.line(x0 + 4.33 + k * 0.203, y0 + 0.12, x0 + 4.33 + k * 0.203, y0 + 1.0, '#2a2a2a', 1.5);
          if (lit[f][b * 2 + 1]) e.r(x0 + 5.0, y0 + 1.0, 1.5, 1.5, '#ffd9a0');
          // small AC unit
          if ((f + b) % 2 === 0) o.r(x0 + 3.5, y0 + 0.3, 0.7, 0.5, '#d9d9d4');
        }
      }
    }));
    // --- Guéliz ground floor shops: 16 m × 4 m
    facadeMat('shop', facade(16, 4, 1024, 256, (o, e) => {
      const shops = [['CAFÉ ATLAS', '#7a1f1f', '#e9d9b8', '#b33a2a'], ['PHARMACIE', '#1f6a3f', '#ffffff', '#2f8f5a'], ['TÉLÉBOUTIQUE', '#1f3f8f', '#ffe27a', '#2a57b8'], ['BOULANGERIE', '#8a5a1f', '#fff3d8', '#c98a2a']];
      for (let s = 0; s < 4; s++) {
        const x0 = s * 4, sp = shops[s];
        o.r(x0 + 0.15, 0, 3.7, 0.45, '#5a5048');
        o.r(x0 + 0.3, 0.45, 2.2, 2.25, '#e8e0d2'); o.r(x0 + 0.4, 0.55, 2.0, 2.05, '#27353f');
        o.line(x0 + 0.5, 0.7, x0 + 1.3, 2.4, 'rgba(255,255,255,0.18)', 5);
        o.r(x0 + 2.7, 0, 1.0, 2.7, '#e8e0d2'); o.r(x0 + 2.8, 0, 0.8, 2.55, '#1f2a32');
        // awning
        for (let k = 0; k < 9; k++) o.r(x0 + 0.15 + k * 0.411, 2.72, 0.411, 0.5, k % 2 ? sp[3] : '#f1e6d0');
        o.r(x0 + 0.15, 2.66, 3.7, 0.08, 'rgba(0,0,0,0.35)');
        // sign
        o.r(x0 + 0.2, 3.28, 3.6, 0.58, sp[1]); o.text(sp[0], x0 + 2, 3.57, 0.36, sp[2]);
        e.r(x0 + 0.4, 0.55, 2.0, 2.05, '#ffe2b0'); e.r(x0 + 2.8, 0, 0.8, 2.55, '#c9a060');
        e.r(x0 + 0.2, 3.28, 3.6, 0.58, '#40403a'); e.text(sp[0], x0 + 2, 3.57, 0.36, '#fff4d0');
        if (s === 1) { o.r(x0 + 3.25, 2.95, 0.3, 0.1, '#35d07a'); o.r(x0 + 3.35, 2.85, 0.1, 0.3, '#35d07a'); e.r(x0 + 3.25, 2.95, 0.3, 0.1, '#35ff8a'); e.r(x0 + 3.35, 2.85, 0.1, 0.3, '#35ff8a'); }
      }
    }));
    // --- hotel / riad style: 8 m × 3.5 m
    facadeMat('hotel', facade(8, 3.5, 512, 256, (o, e) => {
      o.r(0, 3.25, 8, 0.25, 'rgba(255,255,255,0.4)');
      for (let k = 0; k < 32; k++) o.r(k * 0.25 + 0.04, 3.05, 0.17, 0.17, ['#1f7a6a', '#e9e2d0', '#2a57b8', '#d9a02a'][k % 4]);
      for (let b = 0; b < 2; b++) {
        const x0 = b * 4;
        o.arch(x0 + 1.05, 0.25, 1.9, 2.55, '#f4ecdf', 1.0); o.arch(x0 + 1.25, 0.3, 1.5, 2.3, '#2d3a45', 1.0);
        o.line(x0 + 2.0, 0.3, x0 + 2.0, 2.5, '#f4ecdf', 3); o.line(x0 + 1.25, 1.75, x0 + 2.75, 1.75, '#f4ecdf', 2);
        o.r(x0 + 0.7, 0.1, 2.6, 0.14, '#d9cdbb'); o.r(x0 + 0.7, 1.05, 2.6, 0.06, '#1e1e1e');
        for (let k = 0; k <= 13; k++) o.line(x0 + 0.72 + k * 0.197, 0.2, x0 + 0.72 + k * 0.197, 1.05, '#1e1e1e', 1.5);
        if (b === 0) e.arch(x0 + 1.25, 1.05, 1.5, 1.55, '#ffcf8a', 1.0);
      }
    }));
    // --- glass curtain wall: 4 m × 3.5 m
    facadeMat('glass', facade(4, 3.5, 128, 128, (o, e) => {
      const gr = o.ctx.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#6fa3b8'); gr.addColorStop(1, '#3d6a82');
      o.ctx.fillStyle = gr; o.ctx.fillRect(0, 0, 128, 128);
      o.r(0, 0, 4, 0.5, '#2f4f62'); o.r(0, 3.35, 4, 0.15, '#d8dde0');
      for (let k = 0; k <= 2; k++) o.r(k * 2 - 0.05, 0, 0.1, 3.5, '#d8dde0');
      e.r(0.1, 0.6, 1.8, 2.7, '#9fc4d0');
    }));
    // --- rampart pisé: 8 m × 8 m
    facadeMat('rampart', facade(8, 8, 256, 256, (o) => {
      for (let y = 0; y < 8; y += 0.85) o.r(0, y, 8, 0.04, 'rgba(90,50,30,0.16)');
      for (let r = 0; r < 6; r++) for (let k = 0; k < 6; k++) {
        const x = k * 1.333 + (r % 2) * 0.66 + 0.3, y = 1.0 + r * 1.2;
        o.ctx.fillStyle = 'rgba(50,25,15,0.85)'; o.ctx.beginPath(); o.ctx.ellipse(x * 32, 256 - y * 32, 3.2, 3.6, 0, 0, 7); o.ctx.fill();
      }
      for (let k = 0; k < 9; k++) { o.ctx.fillStyle = 'rgba(' + (R() < 0.5 ? '255,220,190' : '80,40,20') + ',0.10)'; o.ctx.beginPath(); o.ctx.ellipse(R() * 256, R() * 256, 20 + R() * 30, 10 + R() * 20, R() * 3, 0, 7); o.ctx.fill(); }
    }), tRough);
    // --- corrugated metal: 8 m × 6 m
    facadeMat('metal', facade(8, 6, 256, 256, (o, e) => {
      for (let k = 0; k < 64; k++) o.r(k * 0.125, 0, 0.05, 6, k % 2 ? 'rgba(0,0,0,0.13)' : 'rgba(255,255,255,0.10)');
      o.r(1.0, 0, 3.6, 4.2, '#5e6f7c'); for (let k = 0; k < 14; k++) o.r(1.0, k * 0.3, 3.6, 0.04, '#44525c');
      o.r(5.8, 0, 1.0, 2.2, '#3f4a52'); o.r(5.6, 3.2, 1.6, 0.9, '#2c3840');
      e.r(5.6, 3.2, 1.6, 0.9, '#cfe0e8');
    }));
    // --- zellige tiles: 2 m × 2 m
    facadeMat('zellige', facade(2, 2, 128, 128, (o) => {
      const c = o.ctx; c.fillStyle = '#efe8d6'; c.fillRect(0, 0, 128, 128);
      const cols = ['#1f7a6a', '#2a57b8', '#d9a02a', '#12312e'];
      for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
        const x = a * 64 + 32, y = b * 64 + 32;
        for (let q = 0; q < 2; q++) { c.save(); c.translate(x, y); c.rotate(q * Math.PI / 4); c.fillStyle = cols[(a + b) % 2]; c.fillRect(-19, -19, 38, 38); c.restore(); }
        c.save(); c.translate(x, y); c.rotate(Math.PI / 8); c.fillStyle = '#efe8d6'; c.fillRect(-11, -11, 22, 22); c.restore();
        c.fillStyle = cols[2]; c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill();
        c.fillStyle = cols[3]; c.fillRect(a * 64 - 4, b * 64 - 4, 8, 8); c.fillRect(a * 64 + 60, b * 64 + 60, 8, 8);
      }
    }));
    const meta = { plaster: [4, 3.3], plasterG: [4, 3.6], apt: [4, 3.2], shop: [4, 4], hotel: [4, 3.5], glass: [2, 3.5], rampart: [0, 0], metal: [8, 6], zellige: [0, 0] };
    for (const k in meta) { mats[k].bay = meta[k][0]; mats[k].fh = meta[k][1]; }
    return mats;
  };

  // one-off sign: returns a mesh (plane facing +z) of w×h metres
  G.makeSign = function (lines, w, h, bg, fg, o) {
    o = o || {};
    const pw = 512, ph = Math.max(32, Math.round(512 * h / w));
    const c = cv(pw, ph), g = c.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, pw, ph);
    if (o.border) { g.strokeStyle = o.border; g.lineWidth = 10; g.strokeRect(5, 5, pw - 10, ph - 10); }
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    const n = lines.length;
    lines.forEach((s, k) => {
      const big = k === 0 ? 1 : 0.62;
      const fs = Math.min(ph / n * 0.78 * (n > 1 ? (k === 0 ? 1.15 : 0.8) : 1), pw / Math.max(4, s.length) * 1.55) * (n > 1 ? 1 : big);
      g.font = '800 ' + fs + 'px "Arial Narrow", "Helvetica Neue", Arial, sans-serif';
      g.fillText(s, pw / 2, ph * (k + 0.5) / n + (n > 1 ? (k === 0 ? 2 : -2) : 0));
    });
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: o.glow === undefined ? 0.25 : o.glow }));
    m.userData.sign = true;
    (G.signMats = G.signMats || []).push(m.material);
    return m;
  };

  // radial glow sprite texture
  G.glowTex = function () {
    if (G._glow) return G._glow;
    const c = cv(64, 64), g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    G._glow = new THREE.CanvasTexture(c); return G._glow;
  };
})(window.G);
