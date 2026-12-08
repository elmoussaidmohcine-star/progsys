// ZENQA — post-processing: anti-aliased scene target, bloom on lights, colour grade, vignette.
(function (G) {
  'use strict';
  const PO = G.post = { on: false, ok: false, strength: 0.85 };
  let r, rt, ta, tb, cam, quad, scn, mBright, mBlur, mFinal, W = 0, H = 0;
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
      mFinal = mk('uniform sampler2D t; uniform sampler2D b; uniform float k; uniform float night; uniform float time; varying vec2 vUv;' +
        'float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + time) * 43758.5453); }' +
        'void main(){ vec3 c = texture2D(t, vUv).rgb; vec3 bl = texture2D(b, vUv).rgb; c = 1.0 - (1.0 - min(c, 1.0)) * (1.0 - min(bl * k, 1.0));' +
        ' vec3 s = c * c * (3.0 - 2.0 * c); c = mix(c, s, 0.3);' +                       // gentle contrast
        ' float l = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(vec3(l), c, 1.14);' +      // a little more colour
        ' c *= mix(vec3(1.035, 1.0, 0.955), vec3(0.94, 0.98, 1.08), night);' +            // warm days, cool nights
        ' vec2 q = vUv - 0.5; c *= 1.0 - dot(q, q) * 0.55;' +                             // vignette
        ' c += (hash(gl_FragCoord.xy) - 0.5) / 255.0; gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0); }',
        { t: { value: null }, b: { value: null }, k: { value: 0.85 }, night: { value: 0 }, time: { value: 0 } });
      PO.ok = true;
    } catch (e) { PO.ok = false; }
  };
  function targets() {
    r.getDrawingBufferSize(size); const w = size.x | 0, h = size.y | 0; if (w === W && h === H && rt) return;
    W = w; H = h; if (rt) { rt.dispose(); ta.dispose(); tb.dispose(); }
    rt = new THREE.WebGLMultisampleRenderTarget(w, h, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat }); rt.samples = 4;
    const o = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, depthBuffer: false };
    ta = new THREE.WebGLRenderTarget(Math.max(2, w >> 2), Math.max(2, h >> 2), o); tb = new THREE.WebGLRenderTarget(Math.max(2, w >> 2), Math.max(2, h >> 2), o);
  }
  function pass(mat, out) { quad.material = mat; r.setRenderTarget(out); r.render(scn, cam); }
  PO.render = function (scene, camera) {
    if (!PO.on || !PO.ok) { r.render(scene, camera); return; }
    try {
      targets();
      const night = G.sky ? G.sky.night : 0;
      r.setRenderTarget(rt); r.render(scene, camera);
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
