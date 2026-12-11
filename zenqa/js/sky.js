'use strict';
// ZENQA — sky dome, High Atlas backdrop, sun/moon, time of day, night glows, particles.
(function (G) {
  const hexc = h => new THREE.Color(h);
  const KF = [
    // hour, sky top, horizon, sun colour, sun strength, ambient strength, night
    [0.0, 0x0a1030, 0x222a5a, 0x9fb4f0, 0.26, 0.58, 1],
    [4.8, 0x0a1030, 0x222a5a, 0x9fb4f0, 0.26, 0.58, 1],
    [5.8, 0x2a3a6e, 0xb86a6a, 0xffa070, 0.22, 0.48, 0.7],
    [6.8, 0x5c8fd6, 0xffc79a, 0xffc890, 0.62, 0.56, 0],
    [9.0, 0x3f86dc, 0xd9d2c4, 0xfff1d6, 0.80, 0.60, 0],
    [16.0, 0x3f86dc, 0xdccdb6, 0xffedcc, 0.80, 0.60, 0],
    [18.0, 0x4a78c4, 0xffbf85, 0xffb261, 0.78, 0.55, 0],
    [19.2, 0x3b4a8e, 0xff8a55, 0xff7a3d, 0.45, 0.5, 0.35],
    [20.0, 0x161d4e, 0x6a3f6e, 0x9aa6e0, 0.2, 0.52, 0.85],
    [21.0, 0x0a1030, 0x222a5a, 0x9fb4f0, 0.26, 0.58, 1],
    [24.0, 0x0a1030, 0x222a5a, 0x9fb4f0, 0.26, 0.58, 1]
  ].map(k => [k[0], hexc(k[1]), hexc(k[2]), hexc(k[3]), k[4], k[5], k[6]]);
  const S = G.sky = { top: new THREE.Color(), hor: new THREE.Color(), sun: new THREE.Color(), sunI: 1, amb: 1, night: 0, dir: new THREE.Vector3(0, 1, 0), fog: new THREE.Color() };

  function sample(t) {
    t = ((t % 24) + 24) % 24;
    let a = KF[0], b = KF[1];
    for (let k = 0; k < KF.length - 1; k++) if (t >= KF[k][0] && t <= KF[k + 1][0]) { a = KF[k]; b = KF[k + 1]; break; }
    const f = b[0] === a[0] ? 0 : (t - a[0]) / (b[0] - a[0]);
    S.top.copy(a[1]).lerp(b[1], f); S.hor.copy(a[2]).lerp(b[2], f); S.sun.copy(a[3]).lerp(b[3], f);
    S.sunI = G.lerp(a[4], b[4], f); S.amb = G.lerp(a[5], b[5], f); S.night = G.lerp(a[6], b[6], f);
    if (S.night < 0.62) { const an = G.clamp((t - 5.8) / 14.2, 0.02, 0.98) * Math.PI; S.dir.set(Math.cos(an), Math.sin(an) * 0.95 + 0.06, 0.42).normalize(); }
    else S.dir.set(-0.38, 0.72, -0.45).normalize();
    S.sunI *= G.clamp(Math.abs(S.night - 0.62) / 0.3, 0.25, 1);
  }

  G.buildSky = function (scene) {
    // dome
    const dome = new THREE.Mesh(new THREE.SphereGeometry(4200, 24, 12), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() }, glow: { value: 1 }, night: { value: 0 } },
      vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: [
        'uniform vec3 top; uniform vec3 hor; uniform vec3 sunDir; uniform vec3 sunCol; uniform float glow; uniform float night; varying vec3 vD;',
        'float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }',
        'void main(){ vec3 d = normalize(vD); float h = clamp(d.y, 0.0, 1.0);',
        ' vec3 c = mix(hor, top, pow(h, 0.42));',
        ' float s = max(dot(d, sunDir), 0.0);',
        ' c += sunCol * (smoothstep(0.9993, 0.9997, s) * 1.6 + pow(s, 40.0) * 0.30 * glow + pow(s, 6.0) * 0.14 * glow);',
        ' if (night > 0.3 && d.y > 0.0) { vec2 q = d.xz / (d.y + 0.35) * 150.0; vec2 g = floor(q); vec2 f = fract(q) - 0.5; float st = step(0.985, hash(g)) * smoothstep(0.32, 0.05, length(f)); c += vec3(st * (night - 0.3) * 1.4 * (0.4 + 0.6 * hash(g + 3.0)) * smoothstep(0.02, 0.25, d.y)); }',
        ' gl_FragColor = vec4(c, 1.0); }'].join('\n')
    }));
    dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome); S.dome = dome;

    // High Atlas: two ridges to the south
    const mats = [];
    function ridge(R, hMax, seed, snow, dark) {
      const pos = [], hh = [], idx = [], seg = 150, a0 = -0.15 * Math.PI, a1 = 1.15 * Math.PI;
      const r = G.rng(seed); const ph = [r() * 6, r() * 6, r() * 6, r() * 6];
      for (let k = 0; k <= seg; k++) {
        const f = k / seg, a = a0 + (a1 - a0) * f;
        const env = Math.pow(Math.sin(f * Math.PI), 0.7);
        let h = 0.42 + 0.22 * Math.sin(f * 11 + ph[0]) + 0.16 * Math.sin(f * 27 + ph[1]) + 0.1 * Math.sin(f * 61 + ph[2]) + 0.07 * Math.sin(f * 131 + ph[3]) + (r() - 0.5) * 0.08;
        h = Math.max(0.08, h) * hMax * (0.25 + 0.75 * env);
        const x = Math.cos(a) * R, z = Math.sin(a) * R;
        pos.push(x, -20, z, x, h, z); hh.push(0, h / hMax);
        if (k < seg) { const b = k * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('hh', new THREE.Float32BufferAttribute(hh, 1)); g.setIndex(idx);
      const m = new THREE.ShaderMaterial({
        side: THREE.DoubleSide, fog: false,
        uniforms: { hor: { value: new THREE.Color() }, rock: { value: new THREE.Color(dark) }, light: { value: new THREE.Color() }, snow: { value: snow } },
        vertexShader: 'attribute float hh; varying float vH; void main(){ vH = hh; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: 'uniform vec3 hor; uniform vec3 rock; uniform vec3 light; uniform float snow; varying float vH; void main(){ vec3 r = rock * light; vec3 sn = vec3(0.96,0.97,1.0) * light; vec3 c = mix(r, sn, smoothstep(snow - 0.08, snow + 0.1, vH)); c = mix(hor, c, smoothstep(0.0, 0.5, vH) * 0.82 + 0.06); gl_FragColor = vec4(c,1.0); }'
      });
      const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = -9; scene.add(mesh); mats.push(m); return mesh;
    }
    S.ridges = [ridge(3600, 760, 11, 0.5, 0x6a6f9a), ridge(3000, 420, 23, 0.9, 0x8a6f7a)];
    S.ridgeMats = mats;

    // lights
    S.hemi = new THREE.HemisphereLight(0xffffff, 0xd8b287, 0.6); scene.add(S.hemi);
    S.sunL = new THREE.DirectionalLight(0xffffff, 0.8); scene.add(S.sunL); scene.add(S.sunL.target);
    const sh = S.sunL.shadow; sh.mapSize.set(2048, 2048); sh.camera.near = 10; sh.camera.far = 700; sh.bias = -0.0004; sh.normalBias = 0.24;
    const c = sh.camera; c.left = -115; c.right = 115; c.top = 115; c.bottom = -115; c.updateProjectionMatrix();
    scene.fog = new THREE.Fog(0xd9d2c4, 120, 950);
  };

  // night glows ------------------------------------------------------------
  const GLOW_COL = [[1.0, 0.82, 0.5], [1.0, 0.62, 0.25], [1.0, 0.86, 0.6], [1.0, 0.9, 0.7]], GLOW_SIZE = [7, 4, 3.4, 12];
  function pointsMat(additive) {
    return new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false,
      uniforms: { scale: { value: 600 }, opacity: { value: 1 } },
      vertexShader: 'attribute vec4 acol; attribute float size; uniform float scale; varying vec4 vC; void main(){ vC = acol; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = min(size * scale / max(-mv.z, 0.1), 220.0); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform float opacity; varying vec4 vC; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = clamp(1.0 - d, 0.0, 1.0); a = a * a * (3.0 - 2.0 * a); gl_FragColor = vec4(vC.rgb, vC.a * a * opacity); }'
    });
  }
  G.pointsMat = pointsMat;
  G.buildGlows = function (scene) {
    const n = G.lamps.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 4), size = new Float32Array(n);
    G.lamps.forEach((l, k) => { pos[k * 3] = l[0]; pos[k * 3 + 1] = l[1]; pos[k * 3 + 2] = l[2]; const c = GLOW_COL[l[3] || 0]; col[k * 4] = c[0]; col[k * 4 + 1] = c[1]; col[k * 4 + 2] = c[2]; col[k * 4 + 3] = 1; size[k] = GLOW_SIZE[l[3] || 0]; });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('acol', new THREE.BufferAttribute(col, 4)); g.setAttribute('size', new THREE.BufferAttribute(size, 1));
    const m = pointsMat(true); const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 5; scene.add(p); S.glows = p;
    // pools of light on the ground under the street lamps
    const pp = [], pc = [], pu = [], pi = [], slot = [];
    G.lamps.forEach((l, k) => {
      if (l[1] < 1.5 || l[1] > 9) { slot.push(-1); return; }
      const c = GLOW_COL[l[3] || 0], rad = Math.min(11, 2.6 + l[1] * 1.15), b = pp.length / 3; slot.push(b);
      for (let q = 0; q < 4; q++) { const sx = q & 1 ? 1 : -1, sz = q & 2 ? 1 : -1; pp.push(l[0] + sx * rad, 0.17, l[2] + sz * rad); pu.push(sx, sz); pc.push(c[0], c[1] * 0.92, c[2] * 0.8, 1); }
      pi.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
    });
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); pg.setAttribute('uv', new THREE.Float32BufferAttribute(pu, 2)); pg.setAttribute('acol', new THREE.Float32BufferAttribute(pc, 4)); pg.setIndex(pi);
    const pm = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, uniforms: { opacity: { value: 0 } },
      vertexShader: 'attribute vec4 acol; varying vec4 vC; varying vec2 vU; varying float vD; void main(){ vC = acol; vU = uv; vec4 mv = modelViewMatrix * vec4(position,1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform float opacity; varying vec4 vC; varying vec2 vU; varying float vD; void main(){ float d = length(vU); float a = clamp(1.0 - d, 0.0, 1.0); a = a * a * (0.35 + 0.65 * a); gl_FragColor = vec4(vC.rgb, 1.0) * (a * vC.a * opacity * 0.42 * clamp(1.0 - vD / 420.0, 0.0, 1.0)); }'
    });
    S.pools = new THREE.Mesh(pg, pm); S.pools.frustumCulled = false; S.pools.renderOrder = 4; scene.add(S.pools);
    G.killGlow = k => { g.attributes.size.array[k] = 0; g.attributes.size.needsUpdate = true; const b = slot[k]; if (b >= 0) { const a = pg.attributes.acol; for (let q = 0; q < 4; q++) a.array[(b + q) * 4 + 3] = 0; a.needsUpdate = true; } };
  };

  // particles: one pooled point cloud for smoke/dust/sparks/fire -----------------
  const FX = G.fx = { n: 420, p: [], head: 0 };
  G.buildFx = function (scene) {
    const n = FX.n, g = new THREE.BufferGeometry();
    FX.pos = new Float32Array(n * 3); FX.col = new Float32Array(n * 4); FX.size = new Float32Array(n);
    g.setAttribute('position', new THREE.BufferAttribute(FX.pos, 3)); g.setAttribute('acol', new THREE.BufferAttribute(FX.col, 4)); g.setAttribute('size', new THREE.BufferAttribute(FX.size, 1));
    for (let k = 0; k < n; k++) FX.p.push({ life: 0, max: 1, vx: 0, vy: 0, vz: 0, grow: 0, a: 1, drag: 0, g: 0 });
    FX.mesh = new THREE.Points(g, pointsMat(false)); FX.mesh.frustumCulled = false; FX.mesh.renderOrder = 6; scene.add(FX.mesh); FX.geo = g;
    // additive layer for fire / sparks / vehicle lights
    const m = 260, g2 = new THREE.BufferGeometry();
    FX.lpos = new Float32Array(m * 3); FX.lcol = new Float32Array(m * 4); FX.lsize = new Float32Array(m); FX.lm = m; FX.ln = 0;
    g2.setAttribute('position', new THREE.BufferAttribute(FX.lpos, 3)); g2.setAttribute('acol', new THREE.BufferAttribute(FX.lcol, 4)); g2.setAttribute('size', new THREE.BufferAttribute(FX.lsize, 1));
    FX.lights = new THREE.Points(g2, pointsMat(true)); FX.lights.frustumCulled = false; FX.lights.renderOrder = 7; scene.add(FX.lights); FX.lgeo = g2;
  };
  FX.spawn = function (x, y, z, vx, vy, vz, col, a, size, grow, life, drag, grav) {
    const k = FX.head; FX.head = (FX.head + 1) % FX.n;
    const p = FX.p[k]; p.life = p.max = life; p.vx = vx; p.vy = vy; p.vz = vz; p.grow = grow; p.a = a; p.drag = drag || 0; p.g = grav || 0;
    FX.pos[k * 3] = x; FX.pos[k * 3 + 1] = y; FX.pos[k * 3 + 2] = z; FX.col[k * 4] = col[0]; FX.col[k * 4 + 1] = col[1]; FX.col[k * 4 + 2] = col[2]; FX.col[k * 4 + 3] = a; FX.size[k] = size;
  };
  FX.burst = function (x, y, z, col, n, sp) { for (let k = 0; k < n; k++) FX.spawn(x, y, z, (Math.random() - 0.5) * sp * 2, Math.random() * sp, (Math.random() - 0.5) * sp * 2, col, 0.7, 0.5 + Math.random() * 0.6, 1.5, 0.6 + Math.random() * 0.5, 2, 6); };
  FX.smoke = function (x, y, z, dark, amt) { FX.spawn(x + (Math.random() - 0.5) * 0.4, y, z + (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.6, 1.2 + Math.random(), (Math.random() - 0.5) * 0.6, dark ? [0.08, 0.08, 0.08] : [0.75, 0.75, 0.75], 0.5 * (amt || 1), 0.7, 2.2, 1.6, 0.5, 0); };
  FX.dust = function (x, y, z, col, vx, vz) { FX.spawn(x, y, z, vx + (Math.random() - 0.5), 0.6 + Math.random() * 0.6, vz + (Math.random() - 0.5), col, 0.32, 0.8, 2.6, 1.1, 1.5, 0); };
  // per-frame additive light sprite (headlights, sirens, fire)
  FX.light = function (x, y, z, r, g, b, a, size) {
    if (FX.ln >= FX.lm) return; const k = FX.ln++;
    FX.lpos[k * 3] = x; FX.lpos[k * 3 + 1] = y; FX.lpos[k * 3 + 2] = z; FX.lcol[k * 4] = r; FX.lcol[k * 4 + 1] = g; FX.lcol[k * 4 + 2] = b; FX.lcol[k * 4 + 3] = a; FX.lsize[k] = size;
  };
  FX.update = function (dt) {
    for (let k = 0; k < FX.n; k++) {
      const p = FX.p[k]; if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) { FX.size[k] = 0; FX.col[k * 4 + 3] = 0; continue; }
      const d = Math.exp(-p.drag * dt); p.vx *= d; p.vz *= d; p.vy = p.vy * d - p.g * dt;
      FX.pos[k * 3] += p.vx * dt; FX.pos[k * 3 + 1] += p.vy * dt; FX.pos[k * 3 + 2] += p.vz * dt;
      if (FX.pos[k * 3 + 1] < 0.05) { FX.pos[k * 3 + 1] = 0.05; p.vy = 0; }
      FX.size[k] += p.grow * dt; FX.col[k * 4 + 3] = p.a * Math.min(1, p.life / p.max * 1.6);
    }
    FX.geo.attributes.position.needsUpdate = true; FX.geo.attributes.acol.needsUpdate = true; FX.geo.attributes.size.needsUpdate = true;
  };
  FX.flushLights = function () {
    for (let k = FX.ln; k < FX.lm; k++) FX.lsize[k] = 0;
    FX.lgeo.attributes.position.needsUpdate = true; FX.lgeo.attributes.acol.needsUpdate = true; FX.lgeo.attributes.size.needsUpdate = true;
    FX.ln = 0;
  };

  // ---------------------------------------------------------------- per-frame
  const tmpC = new THREE.Color();
  G.updateSky = function (hour, camera, focus, renderer) {
    sample(hour);
    const u = S.dome.material.uniforms;
    u.top.value.copy(S.top); u.hor.value.copy(S.hor); u.sunDir.value.copy(S.dir); u.sunCol.value.copy(S.sun); u.glow.value = 1 - S.night * 0.6; u.night.value = S.night;
    S.dome.position.copy(camera.position);
    for (const r of S.ridges) r.position.set(camera.position.x * 0.9, 0, camera.position.z * 0.9);
    tmpC.copy(S.sun).lerp(new THREE.Color(1, 1, 1), 0.5).multiplyScalar(0.35 + 0.65 * (1 - S.night) + S.night * 0.12);
    for (const m of S.ridgeMats) { m.uniforms.hor.value.copy(S.hor); m.uniforms.light.value.copy(tmpC); }
    S.fog.copy(S.hor).lerp(S.top, 0.12);
    G.scene.fog.color.copy(S.fog);
    S.sunL.color.copy(S.sun); S.sunL.intensity = S.sunI;
    S.hemi.intensity = S.amb + (G.cine && G.cine.on ? 0.22 * S.night : 0);   // a little fill light on faces in night scenes S.hemi.color.copy(S.top).lerp(new THREE.Color(1, 1, 1), 0.62 - S.night * 0.3); S.hemi.groundColor.setRGB(0.82, 0.68, 0.52).lerp(S.hor, 0.4).multiplyScalar(1 - S.night * 0.35);
    S.sunL.target.position.set(focus.x, 0, focus.z);
    S.sunL.position.set(focus.x + S.dir.x * 320, S.dir.y * 320, focus.z + S.dir.z * 320);
    const e = G.smooth(G.clamp((S.night - 0.15) / 0.6, 0, 1));
    for (const m of G.facadeMats) m.emissiveIntensity = e * 0.95;
    if (G.signMats) for (const m of G.signMats) m.emissiveIntensity = 0.12 + e * 0.75;
    const sc = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360));
    if (S.pools) { S.pools.material.uniforms.opacity.value = e; S.pools.visible = e > 0.01; }
    if (S.glows) { S.glows.material.uniforms.opacity.value = e; S.glows.material.uniforms.scale.value = sc; S.glows.visible = e > 0.01; }
    FX.mesh.material.uniforms.scale.value = sc; FX.lights.material.uniforms.scale.value = sc;
    G.mats.water.m.emissive.setRGB(0.04 + 0.1 * (1 - S.night), 0.16 + 0.1 * (1 - S.night), 0.18 + 0.08 * (1 - S.night));
  };
})(window.G);
