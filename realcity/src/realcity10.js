// v25 (Nov 29): a few parked cars along the kerbs (light: sparse slots, shared merged geometry, only drawn near the camera),
// fuller tree canopies (smooth lumpy lobes instead of faceted polyhedra) and trunks that branch up into them.

// ================================================================ parked cars
// Kerbside parking lanes on collector / residential streets give traffic its lanes (rd.pk, read by r5Lane since v20),
// and a sparse handful of fleet cars sit in them. Each is solid, and can be taken like a traffic car.
const R10 = { park: new Map(), geo: new Map(), mat: null, near: isTouch ? 160 : 240, occ: isTouch ? 0.04 : 0.065 };
const R10_PICK = ['r9_sedan', 'r9_sedan', 'r9_sedan', 'r9_hatch', 'r9_hatch', 'r9_suv', 'r9_suv', 'r9_suv', 'r9_pickup', 'r9_van', 'r9_taxi'];
function r10Mat() {   // vertex-coloured merged car; aTint = 1 marks body paint, which takes the instance colour
  if (R10.mat) return R10.mat;
  const m = new THREE.MeshPhysicalMaterial({ color: '#ffffff', vertexColors: true, metalness: 0.35, roughness: 0.34, clearcoat: 0.8, clearcoatRoughness: 0.1 });
  m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aTint;')
    .replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nvColor.rgb = mix(color.rgb, color.rgb * instanceColor.rgb, aTint);\n#endif'); };
  m.customProgramCacheKey = () => 'r10park';
  return (R10.mat = m);
}
function r10Geo(mi) {   // one design -> one merged geometry (body categories + four static wheels)
  if (R10.geo.has(mi)) return R10.geo.get(mi);
  const m = MODELS[mi], G = decodeModel(m, 't'), parts = [];
  const COL = { paint: [1, 1, 1, 1], accent: [...new THREE.Color(m.d.accent).toArray(), 0], glass: [0.035, 0.045, 0.06, 0], dark: [0.07, 0.072, 0.08, 0], chrome: [0.72, 0.74, 0.77, 0], head: [0.85, 0.87, 0.9, 0], tail: [0.35, 0.03, 0.03, 0] };
  for (const [cat, g0] of Object.entries(G)) { const c = COL[cat] || COL.dark, g = g0.clone(); r9Tint(g, c.slice(0, 3)); g.userData.t = c[3]; parts.push(g); }
  const WG = r9WheelGeos();
  for (const w of r9Wheels(m)) {
    const M4 = new THREE.Matrix4().compose(new THREE.Vector3(w.x, w.y, w.z), new THREE.Quaternion(), new THREE.Vector3(w.sx * w.w, w.r, w.r));
    const t = r9Tint(WG.tire.clone().applyMatrix4(M4), 0.07); t.userData.t = 0; parts.push(t);
    const r = WG.rim.clone().applyMatrix4(M4); r.userData.t = 0; parts.push(r);
    if (w.sx < 0) for (const g of [t, r]) { const ix = g.index; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, a); } }   // mirrored: keep the winding outward
  }
  const out = r9Merge(parts), n = out.attributes.position.count, tint = new Float32Array(n); let o = 0;
  for (const p of parts) { tint.fill(p.userData.t, o, o + p.attributes.position.count); o += p.attributes.position.count; }
  out.setAttribute('aTint', new THREE.BufferAttribute(tint, 1));
  R10.geo.set(mi, out); return out;
}
const _r10Grid = new Map(), _r10K = (x, z) => Math.floor(x / 24) * 100003 + Math.floor(z / 24);
function* r10Park(t, EL) {
  const byMi = new Map(), slots = [], rp = [0, 0, 0, 0, 0, 0];
  for (const e of EL) {
    const rd = e.rd; if (!rd || e.brg || e.tr || e.trEdge || (e.c !== 2 && e.c !== 3) || e.w < 7.5 || e.L < 30) continue;
    const h = e.w / 2, hs = rcHash(Math.floor(e.P[0] * 7) * 92821 + Math.floor(e.P[1] * 7));
    // which kerbs have a parking lane: collectors and one-way streets both sides, two-way residential one side
    const both = e.c === 2 || rd.ow !== 0, right = both || hs < 0.5, left = both || !right;
    rd.pk = { lo: -h + (left ? 2.4 : 0.4), hi: h - (right ? 2.4 : 0.4) };
    if (isWater(e.P[0], e.P[1])) continue;
    for (const side of [1, -1]) {
      if (side > 0 ? !right : !left) continue;
      for (let s = 9 + rcHash(e.n * 31 + side) * 6; s < e.L - 9; s += 6.3 + rcHash(Math.floor(s * 13) + e.n) * 1.4) {
        const hh = rcHash(Math.floor(s * 3.1) * 7919 + Math.floor(e.P[0] * 3) * 131 + side * 17 + Math.floor(e.P[1]));
        if (hh > R10.occ) continue;                                          // sparse: a few cars per street, not a full kerb
        if (e.js && e.js.some(([js, cl]) => Math.abs(s - js) < cl + 6)) continue;   // keep junctions and crosswalks clear
        const q = rcRoadPoint(rd, s, rp), o = side * (h - 1.2 - rcHash(Math.floor(s * 7)) * 0.15), x = q[0] - q[3] * o, z = q[1] + q[2] * o;
        if (rcTreeBlocked(x, z)) continue;
        const dir = rd.ow ? rd.ow : side, fx = q[2] * dir, fz = q[3] * dir, yaw = Math.atan2(-fx, -fz) + (rcHash(Math.floor(s * 5)) - 0.5) * 0.04;
        const id = R10_PICK[Math.floor(rcHash(Math.floor(s * 11) + e.n * 3) * R10_PICK.length) % R10_PICK.length], mi = MODELS.findIndex(mm => mm.id === id), m = MODELS[mi];
        const y = r5RoadY(e, s, o, q) + 0.01, col = new THREE.Color(m.d.paints ? m.d.paints[0] : R9_PAINTS[Math.floor(hh * 977) % R9_PAINTS.length]);
        const S = { x, y, z, yaw, mi, col, hx: m.w / 2, hz: m.len / 2, t, taken: false };
        S.c = rcAddCol(t.cols, x, z, S.hx * 0.95, S.hz * 0.95, yaw, y + 1.5, y - 0.6);
        const gk = mi * 1e6 + (Math.floor(x / 250) + 500) * 1000 + Math.floor(z / 250) + 500;   // per design per 250 m cell, so only nearby cells draw
        let L = byMi.get(gk); if (!L) byMi.set(gk, L = { mi, a: [] }); L.a.push(S); slots.push(S);
      }
    }
    if (rcSlice()) { yield; RC._ts = performance.now(); }
  }
  if (!slots.length) return;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P3 = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), YA = new THREE.Vector3(0, 1, 0);
  t.r10 = [];
  for (const { mi, a: L } of byMi.values()) {
    const im = new THREE.InstancedMesh(r10Geo(mi), r10Mat(), L.length);
    L.forEach((S, k) => { M.compose(P3.set(S.x, S.y, S.z), Q.setFromAxisAngle(YA, S.yaw), ONE); im.setMatrixAt(k, M); im.setColorAt(k, S.col); S.im = im; S.k = k; });
    let cx = 0, cz = 0; for (const S of L) { cx += S.x; cz += S.z; } im.userData.c = [cx / L.length, cz / L.length];
    im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere(); im.userData.keepGeo = true; im.visible = false;
    scene.add(im); t.meshes.push(im); t.r10.push(im);
  }
  for (const S of slots) { const k = _r10K(S.x, S.z); let a = _r10Grid.get(k); if (!a) _r10Grid.set(k, a = []); a.push(S); }
  t.r10s = slots; yield;
}
{ const _s = r5Street; r5Street = function* (t, EL) { yield* _s(t, EL); RC.phase = 'park'; yield* r10Park(t, EL); }; }
{ const _g = r5TileGone; r5TileGone = function (t) { _g(t); if (t.r10s) for (const S of t.r10s) { const a = _r10Grid.get(_r10K(S.x, S.z)); if (a) { const i = a.indexOf(S); if (i >= 0) a.splice(i, 1); } } t.r10s = null; t.r10 = null; }; }
// GTA-style: walk up to a parked car and take it (r5Target already asks r5StreetCars for candidates)
var r5StreetCars = function (x, z, r) {
  const out = [];
  for (let i = Math.floor((x - r) / 24); i <= Math.floor((x + r) / 24); i++) for (let j = Math.floor((z - r) / 24); j <= Math.floor((z + r) / 24); j++) {
    const a = _r10Grid.get(i * 100003 + j); if (!a) continue;
    for (const S of a) if (!S.taken && Math.abs(S.x - x) < r && Math.abs(S.z - z) < r) out.push({ ...S, take: () => { S.taken = true; S.im.setMatrixAt(S.k, _hide); S.im.instanceMatrix.needsUpdate = true; rcDropCols([S.c]); const tc = S.t.cols, ci = tc.indexOf(S.c); if (ci >= 0) tc.splice(ci, 1); } });
  }
  return out;
};
window.r5StreetCars = r5StreetCars;
// only draw parked cars close to the camera (they are small; far ones cost triangles for nothing)
function r10LOD() {
  const cx = camera.position.x, cz = camera.position.z, cy = camera.position.y, lim = R10.near * (cy > 120 ? 0.6 : 1);
  for (const t of RC.tiles.values()) if (t.r10) for (const im of t.r10) { const [x, z] = im.userData.c; im.visible = Math.hypot(x - cx, z - cz) < lim + 125; }
}
{ const _l = rcTreeLOD; rcTreeLOD = function () { _l(); r10LOD(); }; }   // runs every frame, scenic shots and snaps included

// ================================================================ trees
// Near canopies: 5 lobes of a once-subdivided icosahedron, pushed out by a smooth 3-D lump field, with normals blended
// toward the canopy's own sphere so the lighting reads as foliage, not facets (~400 triangles). Far LOD stays the old cheap one.
function r10Canopy(seed, lite) {
  const R = mulberry32(seed), r = (a, b) => a + (b - a) * R(), geos = [];
  const lobes = [[0, 0.08, 0, lite === 2 ? 0.95 : 0.62]];
  for (let i = 0; i < (lite === 2 ? 0 : 4); i++) { const a = i * Math.PI / 2 + r(-0.4, 0.4), yy = r(-0.25, 0.55), rad = Math.sqrt(1 - yy * yy), dd = r(0.36, 0.5); lobes.push([Math.cos(a) * rad * dd, yy * dd * 0.9, Math.sin(a) * rad * dd, r(0.42, 0.55)]); }
  const lump = (x, y, z) => Math.sin(x * 6.1 + seed) * Math.sin(y * 5.3 + seed * 0.7) * Math.sin(z * 6.7 + 1.3) * 0.5 + Math.sin(x * 11.3 + z * 9.1 + y * 4.0 + seed) * 0.25;
  for (const [lx, ly, lz, lr] of lobes) {
    const g = new THREE.IcosahedronGeometry(1, lite ? 0 : 1), p = g.attributes.position, n = g.attributes.normal, ao = [];
    for (let i = 0; i < p.count; i++) {
      const ux = p.getX(i), uy = p.getY(i), uz = p.getZ(i), k = 1 + 0.16 * lump(ux, uy, uz);
      let x = lx + ux * lr * k, y = ly + uy * lr * k, z = lz + uz * lr * k; if (y < -0.32) y = -0.32 + (y + 0.32) * 0.6;
      const sl = Math.hypot(x, (y - 0.05) * 1.1, z) || 1, w0 = lite ? 0.1 : 0.35, nx = ux * w0 + x / sl * (1 - w0), ny = uy * w0 + (y - 0.05) * 1.1 / sl * (1 - w0), nz = uz * w0 + z / sl * (1 - w0), nl = Math.hypot(nx, ny, nz) || 1;
      p.setXYZ(i, x, y, z); n.setXYZ(i, nx / nl, ny / nl, nz / nl);
      const dist = Math.min(1, Math.hypot(x, y, z) / 0.98); ao.push(Math.max(0.2, Math.min(1, 0.22 + 0.78 * dist * dist) * (0.68 + 0.32 * Math.min(1, Math.max(0, y * 0.8 + 0.5)))));
    }
    g.userData.ex = ao; geos.push(g);
  }
  return mergeNI(geos, 'aAO');
}
// trunk with three limbs reaching up into the crown (scaled per tree: x/z by crown radius, y by trunk height)
function r10Trunk() {
  const parts = [new THREE.CylinderGeometry(0.05, 0.085, 1, 7, 1, true).translate(0, 0.5, 0)];
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + 0.4, L = 0.42, g = new THREE.CylinderGeometry(0.018, 0.034, L, 5, 1, true).translate(0, L / 2, 0);
    g.rotateZ(0.75).rotateY(a).translate(0, 0.78 - i * 0.07, 0); parts.push(g);
  }
  return mergeNI(parts.map(g => g.toNonIndexed()));
}
{ const _tg = rcTreeGeos; rcTreeGeos = function () {
  if (RC_TREE.geo) return RC_TREE.geo; const G = _tg();
  G.canopy = isTouch ? [r10Canopy(11, 1), r10Canopy(23, 1), r10Canopy(37, 1)] : [r10Canopy(11), r10Canopy(23), r10Canopy(37)];
  G.canopyLo = r10Canopy(11, 2);   // far: one smooth-shaded lobe, same 20 triangles as before
  G.trunk = r10Trunk(); return G;
}; }
window.__r10 = { R10, grid: _r10Grid, slots: () => { let n = 0, v = 0; for (const t of RC.tiles.values()) if (t.r10s) { n += t.r10s.length; for (const im of t.r10) if (im.visible) v += im.count; } return { parked: n, drawn: v }; } };
