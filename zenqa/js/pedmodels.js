// Realistic pedestrians: textured, skinned avatars (Microsoft Rocketbox, MIT licence) drawn as GPU-instanced crowds.
// Each avatar is one draw call; a float texture carries 12 bone matrices per pedestrian (people.js drives the pose).
(function () {
  'use strict';
  const G = window.G, PM = G.pedModels = { on: false, defs: G.PEDDEFS || [], NB: 12 };
  const NB = 12, TW = NB * 3;
  let data, tex, MAX = 0;
  const UP = new THREE.Vector3(0, -1, 0), v1 = new THREE.Vector3(), q1 = new THREE.Quaternion(), e1 = new THREE.Euler();
  const mA = new THREE.Matrix4(), mB = new THREE.Matrix4(), mC = new THREE.Matrix4();

  function patch(mat, lit) {
    mat.onBeforeCompile = sh => {
      sh.uniforms.uBones = { value: tex };
      const head = 'attribute float aRow;\nattribute vec4 aBone;\nuniform sampler2D uBones;\n' +
        'mat4 pmBone(float b){ int x=int(b+0.5)*3; int y=int(aRow+0.5); vec4 r0=texelFetch(uBones,ivec2(x,y),0), r1=texelFetch(uBones,ivec2(x+1,y),0), r2=texelFetch(uBones,ivec2(x+2,y),0);\n' +
        ' return mat4(r0.x,r1.x,r2.x,0., r0.y,r1.y,r2.y,0., r0.z,r1.z,r2.z,0., r0.w,r1.w,r2.w,1.); }\n';
      const calc = 'float pmW = aBone.z/255.; mat4 pmM = pmBone(aBone.x)*pmW + pmBone(aBone.y)*(1.-pmW);\n';
      let vs = head + sh.vertexShader;
      if (lit) vs = vs.replace('#include <beginnormal_vertex>', calc + '#include <beginnormal_vertex>\nobjectNormal = mat3(pmM) * objectNormal;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = (pmM * vec4(transformed, 1.)).xyz;');
      else vs = vs.replace('#include <begin_vertex>', calc + '#include <begin_vertex>\ntransformed = (pmM * vec4(transformed, 1.)).xyz;');
      sh.vertexShader = vs;
    };
  }

  // constant part of a limb bone: undo the bind pose so the game's "hanging straight down" convention applies
  function bindInv(from, to) {
    v1.set(to[0] - from[0], to[1] - from[1], to[2] - from[2]); const len = v1.length(); v1.multiplyScalar(1 / len);
    q1.setFromUnitVectors(UP, v1).invert();
    const m = new THREE.Matrix4().makeRotationFromQuaternion(q1); m.multiply(mA.makeTranslation(-from[0], -from[1], -from[2]));
    return { m, len };
  }
  const mir = p => [-p[0], p[1], p[2]];
  function prep(d) {
    const J = d.J; d.limb = [];
    for (const s of [0, 1]) {
      const f = s ? mir : (p => p);
      const sh = f(J.sh), el = f(J.el), wr = f(J.wr), hip = f(J.hip), kn = f(J.knee), an = f(J.ankle);
      d.limb.push({ arm: { p: sh, up: bindInv(sh, el), lo: bindInv(el, wr) }, leg: { p: hip, up: bindInv(hip, kn), lo: bindInv(kn, an) } });
    }
  }

  PM.init = function (scene, max) {
    const r = G.renderer; if (!r || !r.capabilities.isWebGL2 || !PM.defs.length) return;
    MAX = max; data = new Float32Array(TW * MAX * 4);
    tex = new THREE.DataTexture(data, TW, MAX, THREE.RGBAFormat, THREE.FloatType); tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
    PM.on = true;
    const tl = new THREE.TextureLoader();
    for (const d of PM.defs) {
      prep(d); d.ok = false; d.n = 0;
      fetch('peds/' + (d.bin || d.id) + '.json').then(x => { if (!x.ok) throw 0; return x.json(); }).then(js => {
        const bs = atob(js.d), u8 = new Uint8Array(bs.length); for (let i = 0; i < bs.length; i++) u8[i] = bs.charCodeAt(i); const buf = u8.buffer;
        const h = new Uint32Array(buf, 0, 2), n = h[0], ni = h[1]; let o = 8;
        const g = new THREE.InstancedBufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(buf, o, n * 3), 3)); o += n * 12;
        g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(buf, o, n * 4), 4, true)); o += n * 4;
        g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(buf, o, n * 2), 2, true)); o += n * 4;
        const bn = new Uint8Array(buf, o, n * 4);
        if (!d.trad && !d.veil) { // give the feet their own bones (10, 11): everything on the shin below the ankle
          const pos = new Float32Array(buf, 8, n * 3), ay = d.J.ankle[1];
          for (let i = 0; i < n; i++) { const b0 = bn[i * 4], y = pos[i * 3 + 1]; if ((b0 === 8 || b0 === 9) && bn[i * 4 + 2] > 127 && y < ay + 0.03) { const t = Math.min(1, (ay + 0.03 - y) / 0.045); bn[i * 4] = b0 + 2; bn[i * 4 + 1] = b0; bn[i * 4 + 2] = Math.round(255 * t * t * (3 - 2 * t)); } }
        }
        g.setAttribute('aBone', new THREE.BufferAttribute(bn, 4, false)); o += n * 4;
        g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, o, ni), 1));
        d.rows = new Float32Array(MAX); d.rowAttr = new THREE.InstancedBufferAttribute(d.rows, 1); d.rowAttr.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aRow', d.rowAttr);
        g.instanceCount = 0;
        tl.load('peds/' + d.id + '.webp', t => {
          t.anisotropy = 4;
          const mat = new THREE.MeshLambertMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide }); patch(mat, true);
          const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: 0.5 }); patch(dm, false);
          const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.castShadow = true; mesh.customDepthMaterial = dm; mesh.visible = false;
          scene.add(mesh); d.geo = g; d.mesh = mesh; d.ok = true;
        });
      }).catch(() => { d.fail = true; });
    }
  };

  // choose an avatar that fits the pedestrian (kind, gender, traditional dress); null until one is loaded
  PM.pick = function (p) {
    const L = p.look, kind = p.kind === 'cop' ? 'cop' : p.kind === 'player' ? 'player' : L.fem ? 'f' : 'm';
    if (L.av) { for (let i = 0; i < PM.defs.length; i++) if (PM.defs[i].id === L.av) return PM.defs[i].ok ? i : null; }
    let c = [], c2 = [];
    for (let i = 0; i < PM.defs.length; i++) {
      const d = PM.defs[i]; if (!d.ok || d.kind !== kind) continue;
      c2.push(i);
      if (kind === 'f' ? (L.hat === 3) === !!d.veil : kind === 'm' ? !!L.robe === !!d.trad : true) c.push(i);
    }
    if (!c.length) c = c2;
    return c.length ? c[(Math.random() * c.length) | 0] : null;
  };

  function put(slot, b, m) {
    const e = m.elements, o = (slot * TW + b * 3) * 4;
    data[o] = e[0]; data[o + 1] = e[4]; data[o + 2] = e[8]; data[o + 3] = e[12];
    data[o + 4] = e[1]; data[o + 5] = e[5]; data[o + 6] = e[9]; data[o + 7] = e[13];
    data[o + 8] = e[2]; data[o + 9] = e[6]; data[o + 10] = e[10]; data[o + 11] = e[14];
  }
  function limb(slot, b1, b2, root, L, ax, az, bend) {
    // upper: T(p) R(ax,0,az) bindInv
    e1.set(ax, 0, az); mB.makeRotationFromEuler(e1);
    v1.set(0, -L.up.len, 0).applyMatrix4(mB); const jx = L.p[0] + v1.x, jy = L.p[1] + v1.y, jz = L.p[2] + v1.z;
    mB.setPosition(L.p[0], L.p[1], L.p[2]); mB.multiply(L.up.m); mC.multiplyMatrices(root, mB); put(slot, b1, mC);
    e1.set(ax + bend, 0, az * 0.5); mB.makeRotationFromEuler(e1); mB.setPosition(jx, jy, jz); mB.multiply(L.lo.m); mC.multiplyMatrices(root, mB); put(slot, b2, mC);
  }
  // arms: aa/ab swing, ea/eb elbow, az spread; legs: la/lb swing, ka/kb knee
  PM.write = function (slot, mi, root, aa, ab, ea, eb, la, lb, ka, kb, az) {
    const d = PM.defs[mi];
    put(slot, 0, root); put(slot, 1, root);
    limb(slot, 2, 4, root, d.limb[0].arm, aa, az, ea); limb(slot, 3, 5, root, d.limb[1].arm, ab, -az, eb);
    limb(slot, 6, 8, root, d.limb[0].leg, la, 0, ka); limb(slot, 7, 9, root, d.limb[1].leg, lb, 0, kb);
    const o = slot * TW * 4; data.copyWithin(o + 120, o + 96, o + 120);   // feet follow the shins
  };
  // analytic arms on top of a motion-capture body (aiming, punching, hands up)
  PM.arms = function (slot, mi, root, aa, ab, ea, eb, az) { const d = PM.defs[mi]; limb(slot, 2, 4, root, d.limb[0].arm, aa, az, ea); limb(slot, 3, 5, root, d.limb[1].arm, ab, -az, eb); };

  // ---------------------------------------------------------------- motion-capture clips (js/pedclips.js)
  // frame layout: pelvis xyz (in hip heights), then 13 quaternions: chest, head, upper arm L/R, forearm L/R, thigh L/R, calf L/R, foot L/R, pelvis
  const FR = 55, CL = PM.clips = {};
  (function () {
    const src = window.G_CLIPS || {};
    for (const k in src) { const c = src[k], bs = atob(c.d), u8 = new Uint8Array(bs.length); for (let i = 0; i < bs.length; i++) u8[i] = bs.charCodeAt(i); CL[k] = { n: c.n, fps: c.fps, speed: c.speed, off: c.off || 0, dur: c.dur, len: c.speed * c.dur, loop: c.speed > 0, f: new Float32Array(u8.buffer) }; }
  })();
  const QA = new Float32Array(FR), QB = new Float32Array(FR);
  function sample(c, frac, out) {
    frac = frac - Math.floor(frac); const x = frac * c.n, i0 = Math.floor(x) % c.n, i1 = (i0 + 1) % c.n, t = x - Math.floor(x), f = c.f, a = i0 * FR, b = i1 * FR;
    for (let k = 0; k < 3; k++) out[k] = f[a + k] + (f[b + k] - f[a + k]) * t;
    for (let q = 3; q < FR; q += 4) { const dot = f[a + q] * f[b + q] + f[a + q + 1] * f[b + q + 1] + f[a + q + 2] * f[b + q + 2] + f[a + q + 3] * f[b + q + 3], s = dot < 0 ? -t : t; for (let k = 0; k < 4; k++) out[q + k] = f[a + q + k] * (1 - t) + f[b + q + k] * s; }
  }
  function mix(A, B, w) {
    for (let k = 0; k < 3; k++) A[k] += (B[k] - A[k]) * w;
    for (let q = 3; q < FR; q += 4) { const dot = A[q] * B[q] + A[q + 1] * B[q + 1] + A[q + 2] * B[q + 2] + A[q + 3] * B[q + 3], s = dot < 0 ? -w : w; for (let k = 0; k < 4; k++) A[q + k] = A[q + k] * (1 - w) + B[q + k] * s; }
  }
  const qT = new THREE.Quaternion(), pv = new THREE.Vector3(), jp = new THREE.Vector3(), j2 = new THREE.Vector3(), j3 = new THREE.Vector3(), P0 = new THREE.Vector3();
  const quat = (Q, i) => { const o = 3 + i * 4; qT.set(Q[o], Q[o + 1], Q[o + 2], Q[o + 3]).normalize(); return qT; };
  // bone = T(at) R(q) T(-pivot), then into the pedestrian's root frame
  function bone(slot, b, root, at, piv) { mB.makeRotationFromQuaternion(qT); pv.set(piv[0], piv[1], piv[2]).applyQuaternion(qT); mB.setPosition(at.x - pv.x, at.y - pv.y, at.z - pv.z); mC.multiplyMatrices(root, mB); put(slot, b, mC); }
  const rel = (out, base, a, b, sx) => out.set((a[0] - b[0]) * sx, a[1] - b[1], a[2] - b[2]).applyQuaternion(qT).add(base);
  // write a pose: clip a at phase fa, optionally blended with clip b (weight w), body only when arms === false
  PM.clip = function (slot, mi, root, a, fa, b, fb, w, arms) {
    const d = PM.defs[mi], J = d.J, ca = CL[a]; if (!ca) return false;
    sample(ca, fa, QA); if (b && w > 0.001 && CL[b]) { sample(CL[b], fb, QB); mix(QA, QB, w); }
    const hy = J.hip[1], pel = [0, hy, J.hip[2]]; P0.set(QA[0] * hy, QA[1] * hy, QA[2] * hy);
    quat(QA, 0); bone(slot, 0, root, P0, pel);
    const neck = rel(jp, P0, J.neck, pel, 1); quat(QA, 1); bone(slot, 1, root, neck, J.neck);
    for (let s = 0; s < 2; s++) {
      const sx = s ? -1 : 1, m = p => [p[0] * sx, p[1], p[2]];
      if (arms !== false) {
        quat(QA, 0); rel(jp, P0, J.sh, pel, sx); quat(QA, 2 + s); bone(slot, 2 + s, root, jp, m(J.sh));
        rel(j2, jp, J.el, J.sh, sx); quat(QA, 4 + s); bone(slot, 4 + s, root, j2, m(J.el));
      }
      quat(QA, 12); rel(jp, P0, J.hip, pel, sx); quat(QA, 6 + s); bone(slot, 6 + s, root, jp, m(J.hip));
      rel(j2, jp, J.knee, J.hip, sx); quat(QA, 8 + s); bone(slot, 8 + s, root, j2, m(J.knee));
      rel(j3, j2, J.ankle, J.knee, sx); quat(QA, 10 + s); bone(slot, 10 + s, root, j3, m(J.ankle));
    }
    return true;
  };
  PM.zero = function (slot) { if (data) data.fill(0, slot * TW * 4, (slot + 1) * TW * 4); };
  PM.flush = function (list) {
    if (!PM.on) return;
    for (const d of PM.defs) d.n = 0;
    for (let i = 0; i < list.length; i++) { const p = list[i], m = p.look.m; if (m == null || p.hide) continue; const d = PM.defs[m]; if (d.ok) d.rows[d.n++] = p.slot; }
    for (const d of PM.defs) if (d.ok) { d.geo.instanceCount = d.n; d.mesh.visible = d.n > 0; d.rowAttr.needsUpdate = true; }
    tex.needsUpdate = true;
  };
})();
