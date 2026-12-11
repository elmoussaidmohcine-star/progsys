// ZENQA — post-processing: anti-aliased scene target, bloom on lights, colour grade, vignette.
(function (G) {
  'use strict';
  const PO = G.post = { on: false, ok: false, strength: 0.85, ao: false, aoK: 0.85 };
  let r, rt, ta, tb, rd, aa, ab, cam, quad, scn, mBright, mBlur, mFinal, mAO, mAOB, W = 0, H = 0;
  const size = new THREE.Vector2();
  const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  PO.init = function (renderer) {
    r = renderer;
    try {
      if (!r.capabilities.isWebGL2) return;
      cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); scn = new THREE.Scene();
      quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null); quad.frustumCulled = false; scn.add(quad);
      const mk = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
      mBright = mk('uniform sampler2D t; uniform vec2 px; uniform float thr; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv + px * vec2(-1.0, -1.0)).rgb + texture2D(t, vUv + px * vec2(1.0, -1.0)).rgb + texture2D(t, vUv + px * vec2(-1.0, 1.0)).rgb + texture2D(t, vUv + px * vec2(1.0, 1.0)).rgb; c *= 0.25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(thr, thr + 0.22, l), 1.0); }', { t: { value: null }, px: { value: new THREE.Vector2() }, thr: { value: 0.8 } });
      mBlur = mk('uniform sampler2D t; uniform vec2 d; varying vec2 vUv; void main(){ vec3 c = texture2D(t, vUv).rgb * 0.227; c += (texture2D(t, vUv + d * 1.385).rgb + texture2D(t, vUv - d * 1.385).rgb) * 0.316; c += (texture2D(t, vUv + d * 3.231).rgb + texture2D(t, vUv - d * 3.231).rgb) * 0.0703; gl_FragColor = vec4(c, 1.0); }', { t: { value: null }, d: { value: new THREE.Vector2() } });
      mFinal = mk('uniform sampler2D t; uniform sampler2D b; uniform sampler2D ao; uniform float aoK; uniform float k; uniform float night; uniform float time; varying vec2 vUv;' +
        'float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + time) * 43758.5453); }' +
        'void main(){ vec3 c = texture2D(t, vUv).rgb; if (aoK > 0.0) { float o = texture2D(ao, vUv).r; c *= mix(vec3(1.0), vec3(o, o * 0.97 + 0.03, o * 0.94 + 0.06), aoK); if (aoK > 1.5) c = vec3(o); } vec3 bl = texture2D(b, vUv).rgb; c = 1.0 - (1.0 - min(c, 1.0)) * (1.0 - min(bl * k, 1.0));' +
        ' vec3 s = c * c * (3.0 - 2.0 * c); c = mix(c, s, 0.3);' +                       // gentle contrast
        ' float l = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(vec3(l), c, 1.14);' +      // a little more colour
        ' c *= mix(vec3(1.035, 1.0, 0.955), vec3(0.94, 0.98, 1.08), night);' +            // warm days, cool nights
        ' vec2 q = vUv - 0.5; c *= 1.0 - dot(q, q) * 0.55;' +                             // vignette
        ' c += (hash(gl_FragCoord.xy) - 0.5) / 255.0; gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0); }',
        { t: { value: null }, b: { value: null }, ao: { value: null }, aoK: { value: 0 }, k: { value: 0.85 }, night: { value: 0 }, time: { value: 0 } });
      // ambient occlusion from a half-resolution depth pre-pass (High quality only)
      const POS = 'uniform sampler2D tD; uniform mat4 pInv; vec3 vpos(vec2 uv){ float d = texture2D(tD, uv).x; vec4 v = pInv * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); return v.xyz / v.w; }';
      mAO = mk(POS + 'uniform vec2 px; uniform float fy; uniform float asp; varying vec2 vUv;' +
        'void main(){ float d0 = texture2D(tD, vUv).x; if (d0 >= 0.99999) { gl_FragColor = vec4(1.0); return; }' +
        ' vec3 p = vpos(vUv); vec3 px1 = vpos(vUv + vec2(px.x, 0.0)), px0 = vpos(vUv - vec2(px.x, 0.0)), py1 = vpos(vUv + vec2(0.0, px.y)), py0 = vpos(vUv - vec2(0.0, px.y));' +
        ' vec3 dx = abs(px1.z - p.z) < abs(p.z - px0.z) ? px1 - p : p - px0; vec3 dy = abs(py1.z - p.z) < abs(p.z - py0.z) ? py1 - p : p - py0; vec3 n = normalize(cross(dx, dy));' +
        ' float R = 0.75 + min(-p.z * 0.02, 1.2); float sr = R * fy * 0.5 / -p.z; float a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2832; float occ = 0.0;' +
        ' for (int k = 0; k < 10; k++) { float f = (float(k) + 0.5) / 10.0; float an = a + float(k) * 2.39996; vec2 o = vec2(cos(an), sin(an)) * sr * sqrt(f); o.x /= asp; vec3 v = vpos(vUv + o) - p; float dd = dot(v, v);' +
        '  occ += max(dot(n, v) / (sqrt(dd) + 0.0001) - 0.12, 0.0) * (1.0 - smoothstep(R * R, R * R * 4.0, dd)); }' +
        ' float o = clamp(1.0 - occ / 10.0 * 1.9, 0.0, 1.0); o = mix(1.0, o, exp(p.z / 140.0)); gl_FragColor = vec4(o, -p.z / 1000.0, 0.0, 1.0); }',
        { tD: { value: null }, pInv: { value: new THREE.Matrix4() }, px: { value: new THREE.Vector2() }, fy: { value: 1 }, asp: { value: 1 } });
      mAOB = mk('uniform sampler2D t; uniform vec2 d; varying vec2 vUv; void main(){ vec2 c = texture2D(t, vUv).rg; float s = c.r, w = 1.0; for (int k = -3; k <= 3; k++) { if (k == 0) continue; vec2 q = texture2D(t, vUv + d * float(k)).rg; float g = max(0.0, 1.0 - abs(q.g - c.g) / (c.g * 0.04 + 0.0004)) * (1.0 - abs(float(k)) * 0.2); s += q.r * g; w += g; } gl_FragColor = vec4(s / w, c.g, 0.0, 1.0); }',
        { t: { value: null }, d: { value: new THREE.Vector2() } });
      PO.ok = true;
    } catch (e) { PO.ok = false; }
  };
  function targets() {
    r.getDrawingBufferSize(size); const w = size.x | 0, h = size.y | 0; if (w === W && h === H && rt) return;
    W = w; H = h; if (rt) { rt.dispose(); ta.dispose(); tb.dispose(); }
    rt = new THREE.WebGLMultisampleRenderTarget(w, h, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat }); rt.samples = 4;
    const o = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, depthBuffer: false };
    ta = new THREE.WebGLRenderTarget(Math.max(2, w >> 2), Math.max(2, h >> 2), o); tb = new THREE.WebGLRenderTarget(Math.max(2, w >> 2), Math.max(2, h >> 2), o);
    if (rd) { rd.depthTexture.dispose(); rd.dispose(); aa.dispose(); ab.dispose(); rd = null; }
  }
  function aoTargets() {
    if (rd) return; const w = Math.max(2, W >> 1), h = Math.max(2, H >> 1);
    rd = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, format: THREE.RGBAFormat });
    rd.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); rd.depthTexture.minFilter = rd.depthTexture.magFilter = THREE.NearestFilter;
    const o = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, type: THREE.HalfFloatType, depthBuffer: false };
    aa = new THREE.WebGLRenderTarget(w, h, o); ab = new THREE.WebGLRenderTarget(w, h, o);
  }
  function occlusion(scene, camera) {
    aoTargets();
    const au = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setRenderTarget(rd); r.render(scene, camera); r.shadowMap.autoUpdate = au;
    const u = mAO.uniforms; u.tD.value = rd.depthTexture; u.pInv.value.copy(camera.projectionMatrixInverse); u.px.value.set(1 / rd.width, 1 / rd.height); u.fy.value = camera.projectionMatrix.elements[5]; u.asp.value = camera.aspect; pass(mAO, aa);
    mAOB.uniforms.t.value = aa.texture; mAOB.uniforms.d.value.set(1 / aa.width, 0); pass(mAOB, ab);
    mAOB.uniforms.t.value = ab.texture; mAOB.uniforms.d.value.set(0, 1 / aa.height); pass(mAOB, aa);
  }
  function pass(mat, out) { quad.material = mat; r.setRenderTarget(out); r.render(scn, cam); }
  PO.render = function (scene, camera) {
    if (!PO.on || !PO.ok) { r.render(scene, camera); return; }
    try {
      targets();
      const night = G.sky ? G.sky.night : 0;
      r.setRenderTarget(rt); r.render(scene, camera);
      const ao = PO.ao && mAO; if (ao) occlusion(scene, camera);
      mFinal.uniforms.ao.value = ao ? aa.texture : null; mFinal.uniforms.aoK.value = ao ? PO.aoK : 0;
      mBright.uniforms.t.value = rt.texture; mBright.uniforms.px.value.set(1 / W, 1 / H); mBright.uniforms.thr.value = 0.86 - night * 0.3; pass(mBright, ta);
      for (let k = 0; k < 2; k++) {
        const s = k ? 2.2 : 1.1;
        mBlur.uniforms.t.value = ta.texture; mBlur.uniforms.d.value.set(s / ta.width, 0); pass(mBlur, tb);
        mBlur.uniforms.t.value = tb.texture; mBlur.uniforms.d.value.set(0, s / ta.height); pass(mBlur, ta);
      }
      mFinal.uniforms.t.value = rt.texture; mFinal.uniforms.b.value = ta.texture; mFinal.uniforms.k.value = PO.strength * (0.5 + night * 0.35); mFinal.uniforms.night.value = night; mFinal.uniforms.time.value = (G.now || 0) % 10;
      pass(mFinal, null);
    } catch (e) { PO.ok = false; r.setRenderTarget(null); r.render(scene, camera); }
  };
})(window.G);
