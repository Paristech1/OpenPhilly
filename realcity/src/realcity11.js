// v26 (+ v27 review fixes): techniques from gokayfem/glsl-studies (MIT) ported into the city's facade, roof and road shaders.
//   construction/08 Flemish brick bond + clay finish, wear/06 salt efflorescence, wear/16 water staining, wear/12 rust runoff,
//   wear/13 lichen, construction/10 slate coursing, construction/14 cobblestones with water pooled in the joints.
// The v24 facade material is patched in place: the brick block is replaced, ageing / roof / slate code is spliced in before the
// opening code, and the compose step uses the new roof colour. The asphalt material gains a sett pass for narrow lanes.

const R11 = { lo: !!isTouch, cobAll: { value: 0 } };   // cobAll = 1 forces setts on every strip (QA)

// ---- brick: Flemish bond, per-brick fire, vitrified headers, pitted clay, raked lime mortar --------------------------------
const R11_BRICK = `#if TEX == 0
{
  const float BL = 0.215, HL = 0.102, JT = 0.010, CH = 0.0762;
  const float MD = BL + HL + 2.0 * JT;
  float row = floor(hy / CH);
  float xx = fu + mod(row, 2.0) * MD * 0.5 + bId * 5.3;
  float cl = floor(xx / MD), px = xx - cl * MD;
  float hdr = step(BL + JT, px);
  float bx0 = mix(0.0, BL + JT, hdr), bx1 = mix(BL + JT, MD, hdr);
  float hl = (bx1 - bx0 - JT) * 0.5, hh = (CH - JT) * 0.5;
  vec2 bl = vec2(px - bx0 - hl, hy - (row + 0.5) * CH);
  float s = r9h(vec2(cl * 1.37 + hdr * 0.5, row) + bId * 71.0);
  float aaB = max(fAA, 0.0007);
  vec2 qd = abs(bl) - vec2(hl, hh) + 0.005;
  float bd = length(max(qd, 0.0)) + min(max(qd.x, qd.y), 0.0) - 0.005;
  float bAA = clamp(1.0 - fAA / 0.11, 0.0, 1.0);
  float fire = r9n(bl * vec2(8.0, 22.0) + s * 21.0 + 3.0);
  float tone = 0.72 + 0.5 * s;
  float glaze = hdr * step(0.42, r9h(vec2(cl, row) * 1.9 + bId * 17.0));
  vec3 clayMul = vec3(tone * (0.84 + 0.30 * fire));
  clayMul = mix(clayMul, clayMul * vec3(0.62, 0.60, 0.70), glaze);
  float sandN = 0.5, pit = 0.0;
#ifndef R9LO
  sandN = r9n(vec2(fu, hy) * 150.0);
  pit = smoothstep(0.72, 0.9, r9n(vec2(fu, hy) * 36.0 + s * 9.0));
  clayMul *= 0.93 + 0.14 * sandN - 0.16 * pit;
#endif
  float bm = 1.0 - smoothstep(-aaB, aaB, bd);
  float edgeAO = 0.8 + 0.2 * smoothstep(0.0, 0.012, -bd);
  vec3 brickC = wallC * clayMul * edgeAO;
  float grit = r9n(vec2(fu, hy) * 70.0);
  vec3 mortarC = vec3(0.60, 0.57, 0.50) * (0.78 + 0.28 * grit) * 0.85;
  vec3 texC = mix(mortarC, brickC, bm);
  vec3 farC = mix(wallC * 0.96, vec3(0.60, 0.57, 0.50) * 0.78, 0.2);   // area-weighted brick + mortar, so the fade has no tone step
  wallC = mix(farC, texC, bAA);
  fH = (0.011 * (1.0 - exp(-max(-bd, 0.0) * 260.0)) + 0.002 * (fire - 0.5) - 0.0012 * pit) * bAA;
}
`;

// ---- ageing, roofs and slate, spliced in before the opening code ------------------------------------------------------------
const R11_WEAR = `
// ---- v26: weathering (glsl-studies wear/06, 12, 13, 16), flat roofs, slate slopes
float fSlope = (1.0 - fWall) * (1.0 - fRoof) * step(0.2, fN.y);
#if TEX != 5
{
  float age = 0.35 + 0.65 * fract(bId * 13.7);
  vec2 wp = vec2(fu, hy);
    // rising damp with a tide line; salt gathers on the front and blooms as powder
  float tide = 0.45 + 0.55 * age + 0.5 * (r9n(vec2(fu * 0.9, bId * 40.0)) - 0.5) + 0.12 * sin(fu * 2.1 + bId * 9.0);
  float wetz = tide - hy;
  float front = exp(-pow((wetz - 0.04) / 0.16, 2.0));
#if !defined(R9LO) && (TEX == 0 || TEX == 1 || TEX == 3)
  float saltN = 0.55 * front + 0.4 * r9n(wp * vec2(9.0, 14.0) + bId * 30.0) + 0.25 * r9n(wp * 41.0 + bId * 3.0);
  float veil = smoothstep(0.86, 1.06, saltN) * front * step(0.0, hy) * fWall;
  wallC = mix(wallC, vec3(0.74, 0.72, 0.64), veil * 0.3);
#endif
  wallC *= 1.0 - 0.18 * smoothstep(-0.05, 0.3, wetz) * fWall * step(0.0, hy);
  // rain runs off each sill and leaves ochre streaks down the wall beneath; some sills bleed rust
  float ds = mod(wy0 - fy, fHt);
  float colm = 1.0 - smoothstep(hw * 0.85, hw + 0.18, abs(wx));
  float notWin = 1.0 - step(wy0, fy) * step(fy, wy1);
  float rs = smoothstep(0.5, 0.92, r9n(vec2(fu * 26.0, hy * 0.7 + bId * 50.0)));
  float stain = on * notWin * colm * rs * age * (1.0 - smoothstep(0.1, 1.6, ds));
  wallC *= 1.0 - 0.22 * stain;
  wallC = mix(wallC, wallC * vec3(1.06, 0.96, 0.82), stain * 0.5);
#ifndef R9LO
  float rustCell = step(0.9, cellR) * on * notWin * (1.0 - smoothstep(hw * 0.25, hw * 0.25 + 0.1, abs(wx))) * (1.0 - smoothstep(0.05, 1.1, ds));
  float rustN = smoothstep(0.35, 0.8, r9n(vec2(fu * 40.0, hy * 1.5 + bId * 9.0)));
  wallC = mix(wallC, vec3(0.34, 0.17, 0.08) * (0.8 + 0.4 * rustN), rustCell * rustN * 0.5);
  // lichen colonies on cut stone, thickest high up and in the shade
  float colony = r9n(wp * 1.6 + bId * 20.0) + 0.3 * r9n(wp * 9.0);
  float lichen = (TEX == 3 ? 1.0 : 0.0) * fWall * smoothstep(0.94, 1.04, colony) * smoothstep(2.0, 8.0, hy) * (1.0 - inWin) * age;
  wallC = mix(wallC, vec3(0.45, 0.5, 0.25) * (0.6 + 0.4 * r9n(wp * 30.0)), lichen * 0.35);
  fH += lichen * 0.002;
#endif
}
#endif
// flat roofs: tar membrane with seams, patches, a few reflective coatings, and ponding when it rains
vec3 roofC = wallC * 0.62;
if (fRoof > 0.5) {
  float rr0 = 0.16022 + step(0.5, fract(bId * 3.7)) * 1.5708;
  vec2 rp = vFW.xz, rq = vec2(cos(rr0) * rp.x - sin(rr0) * rp.y, sin(rr0) * rp.x + cos(rr0) * rp.y);
  float rAA = clamp(1.0 - length(fwidth(rq)) * 8.0, 0.0, 1.0);
  vec3 tarC = mix(vec3(0.10, 0.10, 0.105), vec3(0.2, 0.195, 0.19), r9n(rq * 0.35 + bId * 9.0));
  tarC *= 1.0 + (r9h(floor(rq * 18.0)) - 0.5) * 0.28 * rAA;
  float fx = fract(rq.x);
  tarC *= 1.0 + 0.35 * rAA * (1.0 - smoothstep(0.0, 0.02 + fwidth(rq.x) * 1.5, min(fx, 1.0 - fx)));
  tarC *= 1.0 - 0.25 * step(0.8, r9n(rq * 0.12 + 3.0));
  tarC = mix(tarC, vec3(0.5, 0.5, 0.47), step(0.72, bId) * 0.8);
  float pond = smoothstep(0.55, 0.62, r9n(rq * 0.5 + 4.0)) * smoothstep(0.1, 0.7, uWet);
  roofC = mix(tarC, mix(uSkyHor, uSkyTop, 0.6) * uReflMix * 0.55 + tarC * 0.3, pond);
}
// slate coursing on mansards and other steep roof faces
if (fSlope > 0.5) {
  vec2 sp = vec2(dot(vFW.xz, fT.xz), vFW.y / max(0.3, sqrt(max(1.0 - fN.y * fN.y, 0.0))));
  float rowS = floor(sp.y / 0.22), xS = sp.x + 0.14 * mod(rowS, 2.0);
  vec2 cid = vec2(floor(xS / 0.28), rowS);
  vec2 lq = vec2(fract(xS / 0.28) - 0.5, fract(sp.y / 0.22) - 0.5) * vec2(0.28, 0.22);
  float ss = r9h(cid + bId * 33.0);
  vec2 qs = abs(lq) - vec2(0.135, 0.105);
  float sm = 1.0 - smoothstep(-0.003, 0.003 + fAA, max(qs.x, qs.y));
  vec3 slate = mix(vec3(0.10, 0.12, 0.135), vec3(0.27, 0.29, 0.3), ss * 0.8) * (0.85 + 0.3 * r9n(lq * 60.0 + ss * 9.0));
  float sAA = clamp(1.0 - fAA / 0.09, 0.0, 1.0);
  vec3 slAvg = vec3(0.17, 0.185, 0.2) * (0.8 + 0.4 * ss);
  wallC = mix(wallC * 0.3 + slAvg * 0.7, mix(vec3(0.03), slate, sm) * 0.9 + wallC * 0.1, sAA);
  fH = sm * 0.01 * sAA;
}
// ---- looking into the opening: reveal, glass, room`;

function r11PatchFacade(m, si) {
  const base = m.onBeforeCompile;
  m.customProgramCacheKey = () => 'r11fac' + si + (R9.lo ? 'lo' : '');
  m.onBeforeCompile = sh => {
    base(sh);
    let f = sh.fragmentShader;
    const a = f.indexOf('#if TEX == 0'), b = f.indexOf('#elif TEX == 1');
    if (a < 0 || b < 0) { console.warn('r11: brick block not found'); return; }
    f = f.slice(0, a) + R11_BRICK + f.slice(b);
    f = f.replace('// ---- looking into the opening: reveal, glass, room', R11_WEAR)
      .replace('mix(col, wallC * 0.62, fRoof)', 'mix(col, roofC, fRoof)')
      .replace('fH *= (1.0 - inWin) * fWall;', 'fH *= (1.0 - inWin) * clamp(fWall + fSlope, 0.0, 1.0);');
    sh.fragmentShader = f;
  };
}
{ const _s = rcStyleMats; rcStyleMats = function () { const first = !RC.smats, M = _s(); if (first) M.forEach((m, i) => r11PatchFacade(m, i)); return M; }; }

// ---- surface codes per strip ---------------------------------------------------------------------------------------------
// v27 review fix: v26 picked cobbles per pixel (district circle + world noise), so the change from asphalt to setts cut across
// streets at random angles, and the junction end-pieces of major roads (atlas column 3) were cobbled too. Now each strip carries
// its surface in the integer part of uv.x (the atlas repeats, so sampling is unchanged): K = code * 64 + round(width * 2).
//   code 1 = setts; 2..7 = concrete one-way carriageway with code - 1 lanes; 8..11 = concrete two-way, code - 7 lanes each way.
const R11_HOODS = [[1700, 100, 640], [1435, 815, 400]];   // Old City, Society Hill / Queen Village
var rcSurfK = function (o, P, n) {
  if (o.brg || o.tr || (o.cls !== 3 && o.cls !== 4)) return 0;
  const mx = P[(n >> 1) * 2], mz = P[(n >> 1) * 2 + 1], hood = R11_HOODS.some(([x, z, r]) => Math.hypot(mx - x, mz - z) < r);
  const h = rcHash(Math.round(mx * 3.1) * 7919 + Math.round(mz * 1.7));
  const narrow = o.cls === 4 || o.w <= 6.5;
  const p = hood ? (narrow ? 0.85 : o.w <= 9 ? 0.35 : 0) : (o.cls === 4 && o.w <= 6 ? 0.12 : 0);
  return h < p ? 64 + Math.round(o.w * 2) : 0;
};
{ const _st = rcStrip; rcStrip = function (arr, P, n, cum, Yc, o) {
  const u0 = arr.uv.length; _st(arr, P, n, cum, Yc, o);
  if (o.mode !== 'atlas') return;
  const K = rcSurfK(o, P, n); if (!K) return;
  const uv = arr.uv; for (let i = u0; i < uv.length; i += 2) uv[i] += K;
}; }

// ---- cobblestones: setts in running courses, crowned and polished, water standing in the joints -----------------------------
const R11_COBBLE = `float fH = aBig * 0.012 - aTar * 0.003;
float cobM = 0.0, cobCrown = 0.0, rcKind = 0.0, rcW = 0.0, rcU = 0.0;
vec3 rpmE = vec3(0.0);
#ifdef USE_MAP
{ float rk = floor(vMapUv.x); rcKind = floor(rk / 64.0 + 0.001); rcW = mod(rk, 64.0) * 0.5; rcU = fract(vMapUv.x); }
if (abs(rcKind - 1.0) < 0.5 || uCobAll > 0.5) {
  float cc = floor(rcU * 8.0);
  float cW = rcKind > 0.5 ? rcW : (cc < 0.5 ? 17.5 : cc < 1.5 ? 12.0 : cc < 2.5 ? 8.0 : cc < 3.5 ? 5.0 : cc < 4.5 ? 13.0 : cc < 5.5 ? 9.0 : cc < 6.5 ? 6.0 : 8.0);
  float cat = clamp((fract(rcU * 8.0) - 0.04) / 0.92, 0.0, 1.0);
  vec2 cq = vec2(cat * cW, vMapUv.y * ${RC_TILEV.toFixed(1)});
  float rowC = floor(cq.y / 0.15);
  float xC = cq.x + 0.11 * mod(rowC, 2.0);
  vec2 cid = vec2(floor(xC / 0.22), rowC);
  float cs = surfHash(cid + 3.7);
  vec2 cl = vec2(fract(xC / 0.22) - 0.5, fract(cq.y / 0.15) - 0.5) * vec2(0.22, 0.15);
  float ca = (cs - 0.5) * 0.12; cl = mat2(cos(ca), sin(ca), -sin(ca), cos(ca)) * cl;
  vec2 cqd = abs(cl) - vec2(0.098, 0.064) + 0.03;
  float cd = length(max(cqd, 0.0)) + min(max(cqd.x, cqd.y), 0.0) - 0.03;
  float cw = fwidth(cq.y) + fwidth(cq.x);
  float cAA = clamp(1.0 - cw / 0.14, 0.0, 1.0);
  float cm = 1.0 - smoothstep(-0.004, 0.004 + cw * 0.6, cd);
  vec3 st = mix(vec3(0.29, 0.275, 0.27), vec3(0.50, 0.455, 0.41), cs);
  st = mix(st, vec3(0.34, 0.37, 0.39), 0.7 * smoothstep(0.5, 0.78, cs));
  st *= 0.88 + 0.25 * surfNoise(cq * 14.0 + cs * 7.0);
  float crown = 1.0 - exp(-max(-cd, 0.0) * 22.0);
  vec3 bed = vec3(0.12, 0.11, 0.105) + 0.06 * surfHash(floor(cq * 90.0));
  float pool = smoothstep(0.4, 0.62, surfNoise(cq * 1.4 + 5.0) + 0.15 * surfNoise(cq * 7.0)) * smoothstep(0.1, 0.7, uWet);
  bed = mix(bed, mix(uSkyHor, uSkyTop, 0.55) * uReflMix * 0.5 + bed * 0.4, pool);
  vec3 cobC = mix(vec3(0.30, 0.27, 0.26), mix(bed, st * (0.78 + 0.35 * crown), cm), cAA);
  float paint = smoothstep(0.32, 0.55, dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15)));
  cobM = 1.0 - paint * 0.9;
  diffuseColor.rgb = mix(diffuseColor.rgb, cobC, cobM);
  fH = mix(fH, (crown * cm * 0.03 + 0.004 * surfNoise(cq * 30.0)) * cAA, cobM);
  cobCrown = crown * cm * cAA;
}
#endif
// r12-surface`;
{
  const _r11M = rcMats;
  rcMats = function () {
    const first = !RC.mats, M = _r11M();
    if (first) {
      const a = M.asphalt, base = a.onBeforeCompile;
      a.customProgramCacheKey = () => 'r11road';
      a.onBeforeCompile = sh => {
        base(sh);
        sh.uniforms.uCobAll = R11.cobAll;
        sh.fragmentShader = sh.fragmentShader.replace('uniform float uLamps;', 'uniform float uLamps;\nuniform float uCobAll;')
          // the v24 puddle pass reads the atlas column: strip the surface code first
          .replace('float ac = floor(vMapUv.x * 8.0), at = clamp((fract(vMapUv.x * 8.0) - 0.04) / 0.92, 0.0, 1.0)', 'float ac = floor(fract(vMapUv.x) * 8.0), at = clamp((fract(fract(vMapUv.x) * 8.0) - 0.04) / 0.92, 0.0, 1.0)')
          .replace('float fH = aBig * 0.012 - aTar * 0.003;', R11_COBBLE)
          // min(): a puddle's gloss (set just before) wins over the stones' roughness
          .replace('#include <lights_fragment_begin>', 'material.roughness = mix(material.roughness, min(material.roughness, 0.8 - 0.3 * cobCrown), cobM);\n#include <lights_fragment_begin>');
      };
    }
    return M;
  };
}
window.__r11 = { R11 };
