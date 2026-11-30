// v27 (Nov 29): freeways, expressways and boulevards.
// Surface: motorways and their ramps (I-95, I-676, I-76) are jointed concrete with their own marking layout: paved shoulders
// with rumble strips, edge lines, 3 m / 9 m skip lines between lanes, raised reflective markers that catch the light at night,
// tyre polish and oil down each lane, sealed transverse joints, patched and cracked slabs. Traffic drives the same lanes.
// Roadside: tall lights on the outer side (on the parapet of the viaduct), W-beam guardrail, girders under the elevated decks,
// grass medians between divided carriageways, kerbed and tree-lined on boulevards.

const R12 = { lo: !!isTouch, mat: null, grass: null };
const R12_COL = { rail: new THREE.Color('#a4a9ae'), post: new THREE.Color('#6d7277'), kerb: new THREE.Color('#b9b3a8'), gird: new THREE.Color('#8f8b84') };

// lane layout of a carriageway, shared by the shader (same arithmetic) and traffic
function r12Layout(w, ow, ln) {
  const W = Math.round(w * 2) / 2, two = !ow;
  if (two) {
    const Wc = W / 2; let n = ln ? Math.max(1, Math.round(ln / 2)) : Math.max(1, Math.floor((Wc - 1.6) / 3.6 + 1e-3)); n = Math.min(4, n);
    const lw = Math.min(3.6, (Wc - 0.6) / n), sp = Wc - n * lw, Rs = Math.min(3, Math.max(0.3, sp * 0.75));
    return { W, two, n, lw, Rs, Ls: sp - Rs };
  }
  let n = ln && ln * 3.3 + 1.0 <= W ? ln : Math.max(1, Math.floor((W - 2.6) / 3.6 + 1e-3)); n = Math.min(6, n);
  const lw = Math.min(3.6, (W - 1.0) / n), sp = W - n * lw, Rs = Math.min(3, Math.max(0.5, sp * 0.62));
  return { W, two, n, lw, Rs, Ls: sp - Rs };
}
{ const _k = rcSurfK; rcSurfK = function (o, P, n) {
  if (o.cls === 0 || (o.cls === 6 && o.ow)) { const L = r12Layout(o.w, o.ow, o.ln); return (L.two ? 7 + L.n : 1 + L.n) * 64 + Math.round(o.w * 2); }
  return _k(o, P, n);
}; }

const R12_CONC = `// r12-surface
float rcConc = step(1.5, rcKind), rcRough = 0.8;
#ifdef USE_MAP
if (rcConc > 0.5) {
  float two = step(7.5, rcKind), nL = two > 0.5 ? rcKind - 7.0 : rcKind - 1.0;
  float W = rcW, t = clamp((fract(rcU * 8.0) - 0.04) / 0.92, 0.0, 1.0), lx = t * W, s = vMapUv.y * ${RC_TILEV.toFixed(1)};
  float Wc = two > 0.5 ? W * 0.5 : W, x = two > 0.5 ? min(lx, W - lx) : lx;                 // metres from this carriageway's right edge
  float lw = two > 0.5 ? min(3.6, (Wc - 0.6) / nL) : min(3.6, (W - 1.0) / nL);
  float sp = Wc - nL * lw, Rs = two > 0.5 ? clamp(sp * 0.75, 0.3, 3.0) : clamp(sp * 0.62, 0.5, 3.0), Ls = sp - Rs;
  float xl = x - Rs, Lt = nL * lw;
  float inL = step(0.0, xl) * step(xl, Lt);
  float li = clamp(floor(xl / lw), 0.0, nL - 1.0), lp = xl - (li + 0.5) * lw;
  float aw = max(max(fwidth(lx), fwidth(s)), 0.002);                                         // metres per pixel
  float side = two > 0.5 && lx > W * 0.5 ? 17.0 : 0.0;
  // ---- jointed concrete slabs, one per lane, joints skewed across the carriageway
  float sk = s + 0.11 * xl, si = floor(sk / 4.6), sf = fract(sk / 4.6) * 4.6;
  float slabH = surfHash(vec2(li + side, si) + 5.3), slabH2 = fract(slabH * 7.31);
  vec3 conc = vec3(0.29, 0.285, 0.265) * (0.84 + 0.22 * slabH) * (0.9 + 0.2 * aBig);
  conc *= 0.96 + 0.08 * surfNoise(ap * 2.3 + slabH * 9.0);
  float wheel = exp(-pow((abs(lp) - 0.9) / 0.32, 2.0)), oil = exp(-pow(lp / 0.32, 2.0));
  conc *= 1.0 - inL * (0.10 * wheel + 0.16 * oil * (0.55 + 0.45 * surfNoise(vec2(s * 0.35, lp * 2.0))));
  float tAA = clamp(1.0 - aw / 0.012, 0.0, 1.0);
  conc *= 1.0 - 0.06 * tAA * step(0.55, fract(lx / 0.019)) * (1.0 - wheel * 0.7);           // tining, polished off in the wheel paths
  float jAA = clamp(1.0 - aw / 0.09, 0.0, 1.0), jW = 0.008 + aw * 0.7;
  float tj = (1.0 - smoothstep(0.0, jW, min(sf, 4.6 - sf))) * inL;
  float lj = (1.0 - smoothstep(0.0, jW, abs(xl - floor(xl / lw + 0.5) * lw))) * step(0.5, xl / lw) * step(xl / lw, nL - 0.5);
  float crk = step(0.86, slabH2) * (1.0 - smoothstep(0.0, 0.006 + aw * 0.8, abs(sf - 2.3 - 1.1 * lp / lw * 2.0 + 0.4 * (surfNoise(vec2(s * 3.0, lp * 3.0)) - 0.5))));
  conc = mix(conc, vec3(0.035, 0.034, 0.036), clamp(tj + lj, 0.0, 1.0) * jAA * 0.85);
  conc = mix(conc, conc * 0.55, crk * inL * jAA);
  float patchA = step(0.985, slabH) * inL;
  vec3 asph = vec3(0.042, 0.041, 0.043) * (0.82 + 0.3 * aBig + 0.12 * ag2) * mix(1.0, 0.8 + aGr * 0.4, gAA * 0.6);
  conc = mix(conc, asph * 2.2 + conc * 0.25, patchA);
  // ---- shoulders: asphalt, with milled rumble strips beside the edge lines
  float shR = 1.0 - step(0.0, xl), shL = step(Lt, xl) * (1.0 - two);
  vec3 col = mix(conc, asph * vec3(0.98, 0.98, 1.0), max(shR, shL));
  float rAA = clamp(1.0 - aw / 0.06, 0.0, 1.0);
  float rum = (step(1.0, Rs) * step(-0.78, xl) * step(xl, -0.32) + shL * step(0.9, Ls) * step(Lt + 0.3, xl) * step(xl, Lt + 0.66)) * step(0.5, fract(s / 0.3));
  col *= 1.0 - 0.45 * rum * rAA;
  // ---- markings: edge lines, skip lines, centre double yellow on a two-way
  vec3 Wp = vec3(0.66, 0.65, 0.6), Yp = vec3(0.6, 0.38, 0.035);
  float pAA = aw * 0.75;
  float eR = (1.0 - smoothstep(0.075, 0.075 + pAA, abs(xl + 0.09)));
  float eL = (1.0 - two) * (1.0 - smoothstep(0.075, 0.075 + pAA, abs(xl - Lt - 0.09)));
  float kk = floor(xl / lw + 0.5), dk = abs(xl - kk * lw), inner = step(0.5, kk) * step(kk, nL - 0.5);
  float dash = step(fract(s / 12.0 + side * 0.01), 0.25);
  float skip = inner * dash * (1.0 - smoothstep(0.06, 0.06 + pAA, dk));
  float dyel = two * (1.0 - smoothstep(0.06, 0.06 + pAA, abs(abs(lx - W * 0.5) - 0.13)));
  float worn = 1.0 - 0.35 * smoothstep(0.4, 0.9, surfNoise(vec2(s * 0.6, lx * 3.0)));
  col = mix(col, Wp * worn, clamp(eR + skip, 0.0, 1.0));
  col = mix(col, Yp * worn, clamp(eL + dyel, 0.0, 1.0));
  // ---- raised reflective markers in the gaps between dashes (white) and along the yellow edge (amber)
  float mS = max(0.05, aw * 0.9);
  float mw = inner * (1.0 - step(mS, dk)) * (1.0 - step(mS, abs(fract(s / 12.0 + side * 0.01) - 0.625) * 12.0));
  float ma = (1.0 - two) * (1.0 - step(mS, abs(xl - Lt - 0.35))) * (1.0 - step(mS, abs(fract(s / 12.0) - 0.125) * 12.0));
  col = mix(col, vec3(0.75), mw); col = mix(col, vec3(0.8, 0.5, 0.05), ma);
  rpmE = (vec3(1.0, 0.97, 0.9) * mw + vec3(1.0, 0.6, 0.08) * ma) * (0.05 + 1.6 * uLamps) * min(1.0, 0.05 / mS);
  diffuseColor.rgb = col;
  fH = (0.02 * (1.0 - rum * rAA) - 0.006 * clamp(tj + lj, 0.0, 1.0) * jAA) + aBig * 0.006;
  rcRough = mix(mix(0.74, 0.62, inL * wheel), 0.9, max(shR, shL));
  rcRough = mix(rcRough, 0.55, clamp(eR + skip + eL + dyel, 0.0, 1.0));
}
#endif`;
{
  const _r12M = rcMats;
  rcMats = function () {
    const first = !RC.mats, M = _r12M();
    if (first) {
      const a = M.asphalt, base = a.onBeforeCompile;
      a.customProgramCacheKey = () => 'r12road';
      a.onBeforeCompile = sh => {
        base(sh);
        let f = sh.fragmentShader;
        const rep = (x, y) => { if (!f.includes(x)) console.warn('r12: anchor missing', x.slice(0, 40)); f = f.replace(x, y); };
        rep('// r12-surface', R12_CONC);
        // the v24 puddle pass: no gutter pans, manholes or kerb inlets on a freeway; true carriageway width
        rep('float lx = at * W, ed = min(lx, W - lx);', 'if (rcKind > 1.5) W = rcW;\n  float lx = at * W, ed = min(lx, W - lx);');
        rep('float gutter = 1.0 - smoothstep(0.0, 0.75, ed);', 'float gutter = (1.0 - smoothstep(0.0, 0.75, ed)) * (1.0 - 0.8 * step(1.5, rcKind));');
        rep('if (ac < 2.5 || (ac > 3.5 && ac < 5.5)) {', 'if (rcKind < 1.5 && (ac < 2.5 || (ac > 3.5 && ac < 5.5))) {');
        rep('if (ac != 3.0 && dh < 0.7) {', 'if (rcKind < 1.5 && ac != 3.0 && dh < 0.7) {');
        rep('#include <lights_fragment_begin>', 'material.roughness = mix(material.roughness, min(material.roughness, rcRough), rcConc);\n#include <lights_fragment_begin>');
        rep('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += rpmE;');
        sh.fragmentShader = f;
      };
    }
    return M;
  };
}

// ---- traffic keeps to the painted lanes, off the shoulders
function r12Pk(EL) {
  for (const e of EL) {
    if (!e.rd || !(e.c === 0 || (e.c === 6 && e.ow))) continue;
    const L = r12Layout(e.w, e.ow, e.ln), h = e.w / 2, k = e.w / L.W;
    e.rd.pk = L.two ? { lo: -h + L.Rs * k, hi: h - L.Rs * k } : { lo: -h + L.Ls * k, hi: h - L.Rs * k };
  }
}

// ---- roadside furniture, per tile
function* r12Roadside(t, EL) {
  const buf = new RCBuf(), K = r5Kit(), rp = [0, 0, 0, 0, 0, 0], lamps = [], pools = [], trees = [];
  const G = { pos: [], nor: [], idx: [] };
  const gquad = (a, b, c, d) => { const o = G.pos.length / 3; G.pos.push(...a, ...b, ...c, ...d); G.nor.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0); G.idx.push(o, o + 2, o + 1, o, o + 3, o + 2); };
  const atJn = (e, s, pad = 2) => e.js && e.js.some(j => Math.abs(j[0] - s) < j[1] + pad);
  let ei = 0;
  for (const e of EL) {
    const c = e.c, h = e.w / 2, hwy = c === 0 || (c === 6 && e.ow);
    if (!(hwy || c === 1 || c === 2) || e.n < 2 || e.L < 25) continue;
    const dir = e.ow < 0 ? -1 : 1;
    const rgt = q => [-q[3] * dir, q[2] * dir];   // right of the direction of travel
    // ---- lights: outer side, every ~52 m; on the viaduct they stand on the parapet
    if (hwy && !e.tr && e.L > 50) {
      for (let s = 8 + rcHash(ei * 97 + t.i * 13 + t.j) * 40; s < e.L - 6; s += 52) {
        if (atJn(e, s, 4)) continue;
        const q = rcRoadPoint(e, s, rp), [rx, rz] = rgt(q), off = e.brg ? h + 0.15 : h + 1.7;
        const x = q[0] + rx * off, z = q[1] + rz * off;
        if (rcTrenchCov(x, z) || (RC.deckFn && RC.deckFn(x, z) !== null)) continue;
        if (!e.brg && (isWater(x, z) || r5Blocked(x, z, rcH(x, z)))) continue;
        if (r5NearOther(x, z, q[4], e, 0.8, 2.5)) continue;
        const y = e.brg ? q[4] + 0.9 : Math.min(rcH(x, z), q[4]) - 0.05, sc = 1.45, tx = -rx, tz = -rz;
        lamps.push([x, y, z, Math.atan2(-tz, tx), sc, '#8d9399']);
        pools.push([x + tx * 2.8 * sc, q[4] + 0.07, z + tz * 2.8 * sc, 24]);
      }
    }
    // ---- W-beam guardrail on the outer edge of at-grade freeway
    if (hwy && !e.brg && !e.tr) {
      const step = R12.lo ? 8 : 4; let prev = null;
      for (let s = 2; s < e.L - 2; s += step) {
        const q = rcRoadPoint(e, s, rp), [rx, rz] = rgt(q), off = h + 0.75, x = q[0] + rx * off, z = q[1] + rz * off;
        const ok = !atJn(e, s, 3) && !isWater(x, z) && !r5NearOther(x, z, q[4], e, 0.9, 2.5) && !rcTrenchCov(x, z);
        if (!ok) { prev = null; continue; }
        const y = q[4], g = Math.min(rcH(x, z), y);
        r5Box(buf, x, z, q[2], q[3], 0.08, 0.075, g - 0.3, y + 0.62, R12_COL.post);
        if (prev && Math.hypot(prev[0] - x, prev[1] - z) < step * 1.6) {
          const ox = rx * 0.12, oz = rz * 0.12, [px, pz, py] = prev;
          buf.quad([px - ox, py + 0.48, pz - oz], [x - ox, y + 0.48, z - oz], [x - ox * 1.6, y + 0.64, z - oz * 1.6], [px - ox * 1.6, py + 0.64, pz - oz * 1.6], R12_COL.rail);
          buf.quad([px - ox * 1.6, py + 0.64, pz - oz * 1.6], [x - ox * 1.6, y + 0.64, z - oz * 1.6], [x - ox, y + 0.8, z - oz], [px - ox, py + 0.8, pz - oz], R12_COL.rail);
        }
        prev = [x, z, y];
      }
    }
    // ---- girders under the elevated decks (the deck slab underside sits 1.05 m below the road surface)
    if (hwy && e.brg && !e.tr) {
      const P = e.P, Y = e.Y, nG = Math.max(3, Math.round(e.w / 3.2)), D = 1.05, GD = 1.25;
      for (let i = 0; i < e.n - 1; i++) {
        const ax = P[2 * i], az = P[2 * i + 1], bx = P[2 * i + 2], bz = P[2 * i + 3], l = Math.hypot(bx - ax, bz - az); if (l < 0.5) continue;
        const ya = Y[i] - D, yb = Y[i + 1] - D;
        if (ya - GD - rcH(ax, az) < 1.2 || yb - GD - rcH(bx, bz) < 1.2) continue;
        if (RC.deckFn && (RC.deckFn(ax, az) !== null || RC.deckFn(bx, bz) !== null)) continue;
        const nx = -(bz - az) / l, nz = (bx - ax) / l;
        for (let k = 0; k < nG; k++) {
          const o = -h + 0.9 + k * (e.w - 1.8) / (nG - 1);
          for (const w of [-0.2, 0.2]) { const oo = o + w;
            r5Wall(buf, [ax + nx * oo, az + nz * oo], [bx + nx * oo, bz + nz * oo], ya - GD, ya, yb - GD, yb, R12_COL.gird); }
          buf.quad([ax + nx * (o - 0.2), ya - GD, az + nz * (o - 0.2)], [bx + nx * (o - 0.2), yb - GD, bz + nz * (o - 0.2)], [bx + nx * (o + 0.2), yb - GD, bz + nz * (o + 0.2)], [ax + nx * (o + 0.2), ya - GD, az + nz * (o + 0.2)], R12_COL.gird);
        }
      }
    }
    // ---- medians between divided carriageways: grass, kerbed and tree-lined on boulevards
    if (e.ow && !e.brg && !e.tr && c <= 2 && e.L > 30) {
      const S = 6, samp = [];
      for (let s = 0; s <= e.L; s += S) {
        const q = rcRoadPoint(e, Math.min(s, e.L), rp).slice(), [rx, rz] = rgt(q), lx = -rx, lz = -rz;
        let g = 0;
        if (!atJn(e, s, 1)) for (let d = 0.8; d < 32; d += 0.7) { if (r5NearOther(q[0] + lx * (h + d), q[1] + lz * (h + d), q[4], e, 0.05, 1.5)) { g = d; break; } }
        samp.push({ q, lx, lz, g: g > 2.2 ? g : 0, s });
      }
      const blvd = c !== 0, inn = blvd ? 0.3 : 0.85;
      for (let i = 0; i < samp.length - 1; i++) {
        const A = samp[i], B = samp[i + 1];
        if (!A.g || !B.g || Math.abs(A.g - B.g) > 4) continue;
        const ya = A.q[4] + (blvd ? 0.14 : -0.03), yb = B.q[4] + (blvd ? 0.14 : -0.03);
        const p = (S0, o) => [S0.q[0] + S0.lx * (h + o), S0.q[1] + S0.lz * (h + o)];
        const a0 = p(A, inn), b0 = p(B, inn), a1 = p(A, A.g / 2 + 0.03), b1 = p(B, B.g / 2 + 0.03);
        if (A.g / 2 - inn > 0.3) gquad([a0[0], ya, a0[1]], [b0[0], yb, b0[1]], [b1[0], yb, b1[1]], [a1[0], ya, a1[1]]);
        if (blvd) {   // kerb: face and a 0.25 m top
          const ka = p(A, 0.05), kb = p(B, 0.05);
          r5Wall(buf, ka, kb, A.q[4] - 0.05, ya + 0.01, B.q[4] - 0.05, yb + 0.01, R12_COL.kerb);
          buf.quad([ka[0], ya + 0.01, ka[1]], [kb[0], yb + 0.01, kb[1]], [b0[0], yb + 0.01, b0[1]], [a0[0], ya + 0.01, a0[1]], R12_COL.kerb);
          if (A.g > 5.5 && i > 0 && samp[i - 1].g && i % 2 === 0) {
            const m = p(A, A.g / 2), reg = RC_REG(m[0], m[1]);
            if (!rcTreeBlocked(m[0], m[1]) && !isWater(m[0], m[1])) trees.push({ x: m[0], z: m[1], y: ya - 0.05, sp: reg === 'ne' || reg === 'north' ? 'locust' : 'plane', sc: 0.95 });
          }
        }
      }
    }
    if ((++ei & 15) === 0 && rcSlice()) { yield; RC._ts = performance.now(); }
  }
  // ---- meshes
  const push = (m, far, x, z) => { scene.add(m); t.meshes.push(m); if (far) ST.chunks.push({ m, x, z, far }); };
  if (buf.nv) { if (!R12.mat) R12.mat = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.55, metalness: 0.35, side: THREE.DoubleSide }); const m = buf.mesh(R12.mat); m.receiveShadow = true; push(m); }
  if (G.pos.length) {
    if (!R12.grass) R12.grass = grassMat('#566a37');
    const uv = new Float32Array(G.pos.length / 3 * 2), m = rcMesh(G.pos, G.idx, R12.grass, false, G.nor, Array.from(uv)); m.receiveShadow = true; push(m);
  }
  const D = new THREE.Object3D(), col = new THREE.Color(), cells = new Map();
  lamps.forEach((L, i) => { const k = Math.floor(L[0] / 400) + ',' + Math.floor(L[2] / 400); let C = cells.get(k); if (!C) cells.set(k, C = { lamp: [], pool: [], x: (Math.floor(L[0] / 400) + 0.5) * 400, z: (Math.floor(L[2] / 400) + 0.5) * 400 }); C.lamp.push(L); C.pool.push(pools[i]); });
  for (const C of cells.values()) {
    const im = new THREE.InstancedMesh(K.lamp, K.lampMat, C.lamp.length);
    C.lamp.forEach((L, i) => { D.position.set(L[0], L[1], L[2]); D.rotation.set(0, L[3], 0); D.scale.setScalar(L[4]); D.updateMatrix(); im.setMatrixAt(i, D.matrix); im.setColorAt(i, col.set(L[5])); });
    im.userData.keepGeo = true; im.computeBoundingSphere(); im.matrixAutoUpdate = false; push(im, 620, C.x, C.z);
    const pm = new THREE.InstancedMesh(K.pool, K.poolMat, C.pool.length);
    C.pool.forEach((L, i) => { D.position.set(L[0], L[1], L[2]); D.rotation.set(0, 0, 0); D.scale.set(L[3], 1, L[3]); D.updateMatrix(); pm.setMatrixAt(i, D.matrix); });
    pm.userData.keepGeo = true; pm.computeBoundingSphere(); pm.matrixAutoUpdate = false; push(pm, 420, C.x, C.z);
    if (typeof r7LampCoronas === 'function') { const cor = r7LampCoronas(C.lamp); if (cor) push(cor, 900, C.x, C.z); }
  }
  if (trees.length) for (const m of rcTreeMeshesG(trees, t.i * 1931 + t.j * 7, [])) { scene.add(m); t.meshes.push(m); yield; RC._ts = performance.now(); }
}
{ const _s = r5Street; r5Street = function* (t, EL) { r12Pk(EL); yield* _s(t, EL); RC.phase = 'roadside'; yield* r12Roadside(t, EL); }; }
window.__r12 = { R12, layout: r12Layout };
