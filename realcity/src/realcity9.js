// v24 (Nov 29): procedural Philly fleet + real wheels for every car. Loaded after realcity8.js, before boot().
// Body construction follows MengTo/Skills "model-procedural-3d-cars" (MIT): one measured chassis per design, station rows
// (normalised station, half-beam, centre deck, shoulder, rocker) joined by a shape-preserving cubic, wheel openings cut
// from the lower edge, a glazed greenhouse with pillars, recessed lamps (housing, reflector, emitter), tyres with sidewalls.
// Built with +Z toward the nose, then turned to the game's convention (nose toward -Z).
const R9 = { lo: !!isTouch };
function r9Curve(rows, col) {   // monotone (Fritsch–Carlson style) cubic through the station rows
  const sl = rows.slice(1).map((r, i) => (r[col] - rows[i][col]) / (r[0] - rows[i][0]));
  const tg = rows.map((_, i) => { if (i === 0) return sl[0]; if (i === sl.length) return sl[i - 1]; const a = sl[i - 1], b = sl[i]; return a * b <= 0 ? 0 : 2 / (1 / a + 1 / b); });
  return t => {
    if (t <= rows[0][0]) return rows[0][col]; if (t >= rows.at(-1)[0]) return rows.at(-1)[col];
    let r = 1; while (rows[r][0] <= t) r++; const l = r - 1, sp = rows[r][0] - rows[l][0], u = (t - rows[l][0]) / sp, s = 1 - u;
    return s * s * (1 + 2 * u) * rows[l][col] + u * u * (3 - 2 * u) * rows[r][col] + sp * (s * s * u * tg[l] - s * u * u * tg[r]);
  };
}
// ---------- the fleet (metres; z = station along the car, + = nose). axles: [z, radius, tyre width, half track]
const R9_PAINTS = ['#e9e8e4', '#1a1c20', '#8d9399', '#5d636b', '#2d3a52', '#7a1e1e', '#c9c6bf', '#3b4a3c', '#a8a49a', '#25292e', '#b7b9bc', '#47505c', '#6b2430', '#1f4a6e'];
const R9_SEDAN = [[-1, .78, .96, .92, .40], [-.96, .86, 1.0, .96, .34], [-.85, .90, 1.02, .98, .30], [-.62, .92, 1.0, .97, .28], [-.3, .92, .97, .94, .27], [.1, .92, .95, .92, .27], [.4, .92, .93, .9, .28], [.62, .91, .89, .86, .29], [.82, .88, .82, .79, .30], [.95, .82, .74, .71, .32], [1, .74, .68, .64, .38]];
const R9_SUV = [[-1, .82, 1.12, 1.08, .50], [-.97, .89, 1.15, 1.11, .44], [-.85, .92, 1.16, 1.12, .40], [-.5, .93, 1.14, 1.1, .38], [0, .93, 1.12, 1.08, .38], [.4, .93, 1.11, 1.07, .38], [.65, .92, 1.08, 1.03, .39], [.86, .89, 1.02, .97, .40], [.96, .84, .95, .90, .43], [1, .78, .90, .85, .48]];
const R9_DESIGNS = [
  { id: 'r9_sedan', name: 'Keystone Sedan', len: 4.85, beam: 1.84, axles: [[-1.42, .33, .225, .79], [1.40, .33, .225, .79]], body: R9_SEDAN, bulge: .05,
    cab: { zb: -1.30, rtb: -.62, rtf: .30, zf: .98, roof: 1.45, tf: .80, crown: .03, sail: .14, bp: -.18 }, shut: [.92, -.18, -1.02], accent: '#2a2c30', w: 22 },
  { id: 'r9_hatch', name: 'Fairmount Hatch', len: 4.26, beam: 1.79, axles: [[-1.30, .315, .205, .775], [1.30, .315, .205, .775]], bulge: .05,
    body: [[-1, .80, 1.0, .96, .42], [-.97, .85, 1.02, .98, .35], [-.85, .89, 1.02, .98, .30], [-.55, .895, .99, .96, .28], [0, .895, .96, .93, .27], [.4, .89, .93, .9, .28], [.65, .88, .88, .85, .29], [.85, .85, .8, .77, .30], [.96, .79, .72, .69, .33], [1, .72, .66, .62, .38]],
    cab: { zb: -2.07, rtb: -1.80, rtf: .25, zf: .95, roof: 1.47, tf: .80, crown: .03, sail: .22, bp: -.25 }, shut: [.90, -.25, -1.0], accent: '#2a2c30', w: 14 },
  { id: 'r9_suv', name: 'Wissahickon SUV', len: 4.65, beam: 1.86, axles: [[-1.36, .37, .235, .80], [1.34, .37, .235, .80]], body: R9_SUV, bulge: .04, clad: .16, rails: true,
    cab: { zb: -2.27, rtb: -2.10, rtf: .28, zf: .95, roof: 1.74, tf: .86, crown: .02, sail: .30, bp: -.20 }, shut: [.92, -.20, -1.0], accent: '#2a2c30', w: 22 },
  { id: 'r9_pickup', name: 'Delco Pickup', len: 5.80, beam: 2.0, axles: [[-1.80, .40, .26, .86], [1.85, .40, .26, .86]], bulge: .03, clad: .10, bed: [-2.82, -.72],
    body: [[-1, .96, 1.22, 1.2, .62], [-.97, 1.0, 1.25, 1.23, .55], [-.6, 1.0, 1.25, 1.23, .50], [-.2, 1.0, 1.24, 1.22, .48], [.2, 1.0, 1.22, 1.2, .48], [.55, 1.0, 1.2, 1.17, .49], [.8, .98, 1.16, 1.12, .50], [.95, .94, 1.12, 1.06, .53], [1, .9, 1.08, 1.02, .58]],
    cab: { zb: -.62, rtb: -.58, rtf: .45, zf: 1.20, roof: 1.93, tf: .86, crown: .02, sail: .08, bp: -.05 }, shut: [1.15, -.05, -.66], accent: '#2a2c30', w: 10 },
  { id: 'r9_van', name: 'Port Richmond Van', len: 5.55, beam: 2.04, axles: [[-1.75, .36, .225, .87], [1.72, .36, .225, .87]], bulge: .02, paints: ['#eceeef', '#e6e7e3', '#d9dadb', '#2d3a52', '#8d9399'],
    body: [[-1, .98, 2.30, 2.25, .45], [-.98, 1.02, 2.38, 2.33, .40], [-.7, 1.02, 2.40, 2.35, .38], [.28, 1.02, 2.40, 2.35, .38], [.33, 1.01, 1.30, 1.25, .38], [.70, .99, 1.24, 1.19, .39], [.88, .95, 1.12, 1.06, .40], [.97, .89, .98, .92, .42], [1, .84, .92, .86, .46]],
    cab: { zb: .86, rtb: .87, rtf: 1.20, zf: 1.94, roof: 2.36, tf: .93, crown: .02, sail: 0, bp: null }, shut: [1.92, .95, -.05, -1.25], van: true, accent: '#2a2c30', w: 8 },
  { id: 'r9_taxi', name: 'Yellow Cab', base: 'r9_sedan', paints: ['#f2c230', '#eab52a'], accent: '#f4f1e6', taxi: true, w: 8 },
  { id: 'r9_ppd', name: 'PPD Interceptor', base: 'r9_suv', paints: ['#eef0f2'], accent: '#1d3d8f', police: true, w: 3 },
  { id: 'r9_bus', name: 'SEPTA Bus', len: 12.2, beam: 2.59, axles: [[-3.25, .50, .30, 1.03], [3.55, .50, .30, 1.03]], bulge: .012, paints: ['#e4e6e8', '#d8dadc'], accent: '#c8102e', bus: true,
    body: [[-1, 1.22, 3.02, 2.98, .40], [-.985, 1.28, 3.06, 3.02, .36], [-.95, 1.295, 3.08, 3.04, .34], [.95, 1.295, 3.08, 3.04, .34], [.985, 1.28, 3.06, 3.02, .36], [1, 1.22, 3.02, 2.98, .40]], cab: null, shut: [], w: 4 }
];
for (const d of R9_DESIGNS) if (d.base) { const b = R9_DESIGNS.find(x => x.id === d.base); for (const k in b) if (!(k in d) || k === 'w' && d.w === undefined) d[k] = b[k]; }

// ---------- geometry helpers
function r9Merge(list) {   // [BufferGeometry with position/normal(/color)] -> one indexed geometry
  let nv = 0, ni = 0; const col = list.some(g => g.attributes.color);
  for (const g of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = col ? new Float32Array(nv * 3) : null, I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  let ov = 0, oi = 0;
  for (const g of list) {
    const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color;
    for (let i = 0; i < p.count; i++) { P[(ov + i) * 3] = p.getX(i); P[(ov + i) * 3 + 1] = p.getY(i); P[(ov + i) * 3 + 2] = p.getZ(i); N[(ov + i) * 3] = n.getX(i); N[(ov + i) * 3 + 1] = n.getY(i); N[(ov + i) * 3 + 2] = n.getZ(i);
      if (C) { C[(ov + i) * 3] = c ? c.getX(i) : 1; C[(ov + i) * 3 + 1] = c ? c.getY(i) : 1; C[(ov + i) * 3 + 2] = c ? c.getZ(i) : 1; } }
    if (g.index) for (let i = 0; i < g.index.count; i++) I[oi + i] = g.index.getX(i) + ov; else for (let i = 0; i < p.count; i++) I[oi + i] = ov + i;
    ov += p.count; oi += g.index ? g.index.count : p.count;
  }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  if (C) out.setAttribute('color', new THREE.BufferAttribute(C, 3));
  out.setIndex(new THREE.BufferAttribute(I, 1)); out.computeBoundingSphere(); return out;
}
function r9Raw(pos, nor, idx) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g; }
function r9Tint(g, l) { const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) c[i] = Array.isArray(l) ? l[i % 3] : l; g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }
function r9Flip(g) { const ix = g.index; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, a); } const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); return g; }
const r9Clean = g => { for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'color') g.deleteAttribute(k); if (!g.index) { const a = []; for (let i = 0; i < g.attributes.position.count; i++) a.push(i); g.setIndex(a); } return g; };
// Grid surface: G[i][k] = [x, y, z] (rows along the car, columns around the section). cls(i, k) -> category of quad (i..i+1, k..k+1).
// Smooth normals point away from ctr(i) = [cx, cy] of each section; the triangle winding follows them.
function r9Grid(A, G, cls, ctr) {
  const ni = G.length, nk = G[0].length, NO = [];
  for (let i = 0; i < ni; i++) { NO.push([]); const [cx, cy] = ctr(i);
    for (let k = 0; k < nk; k++) {
      const a = G[Math.min(ni - 1, i + 1)][k], b = G[Math.max(0, i - 1)][k], c = G[i][Math.min(nk - 1, k + 1)], d = G[i][Math.max(0, k - 1)];
      const tz = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], tr = [c[0] - d[0], c[1] - d[1], c[2] - d[2]];
      let n = [tr[1] * tz[2] - tr[2] * tz[1], tr[2] * tz[0] - tr[0] * tz[2], tr[0] * tz[1] - tr[1] * tz[0]], L = Math.hypot(...n);
      const p = G[i][k]; if (L < 1e-9) { n = [p[0] - cx, p[1] - cy, 0]; L = Math.hypot(...n) || 1; }
      if (n[0] * (p[0] - cx) + n[1] * (p[1] - cy) < 0) L = -L;
      NO[i].push([n[0] / L, n[1] / L, n[2] / L]);
    } }
  const out = {};
  for (let i = 0; i < ni - 1; i++) for (let k = 0; k < nk - 1; k++) {
    const cat = cls(i, k); if (!cat) continue;
    const o = out[cat] ||= { p: [], n: [], i: [] }, b0 = o.p.length / 3, Q = [[i, k], [i + 1, k], [i + 1, k + 1], [i, k + 1]];
    for (const [a, b] of Q) { o.p.push(...G[a][b]); o.n.push(...NO[a][b]); }
    const p0 = G[i][k], p1 = G[i + 1][k], p2 = G[i + 1][k + 1], e1 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], e2 = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]];
    let fn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (Math.hypot(...fn) < 1e-12) { const p3 = G[i][k + 1], e3 = [p3[0] - p0[0], p3[1] - p0[1], p3[2] - p0[2]]; fn = [e2[1] * e3[2] - e2[2] * e3[1], e2[2] * e3[0] - e2[0] * e3[2], e2[0] * e3[1] - e2[1] * e3[0]]; }
    const nm = NO[i][k], nm2 = NO[i + 1][k + 1], s = fn[0] * (nm[0] + nm2[0]) + fn[1] * (nm[1] + nm2[1]) + fn[2] * (nm[2] + nm2[2]);
    if (s >= 0) o.i.push(b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 3); else o.i.push(b0, b0 + 2, b0 + 1, b0, b0 + 3, b0 + 2);
  }
  for (const c in out) (A[c] ||= []).push(r9Raw(out[c].p, out[c].n, out[c].i));
}
function r9Fan(A, cat, ring, nz) {   // flat cap over a closed section ring at constant z, facing nz (+1 nose / -1 tail)
  let cx = 0, cy = 0; for (const p of ring) { cx += p[0]; cy += p[1]; } cx /= ring.length; cy /= ring.length;
  const pos = [cx, cy, ring[0][2]], nor = [0, 0, nz], idx = [];
  for (const p of ring) { pos.push(...p); nor.push(0, 0, nz); }
  for (let k = 0; k < ring.length; k++) { const a = 1 + k, b = 1 + (k + 1) % ring.length, p = ring[k], q = ring[(k + 1) % ring.length];
    const z = (p[0] - cx) * (q[1] - cy) - (p[1] - cy) * (q[0] - cx);
    if ((z > 0) === (nz > 0)) idx.push(0, a, b); else idx.push(0, b, a); }
  (A[cat] ||= []).push(r9Raw(pos, nor, idx));
}
const r9Box = (A, cat, w, h, d, x, y, z, ry = 0, rx = 0) => (A[cat] ||= []).push(r9Clean(new THREE.BoxGeometry(w, h, d).rotateX(rx).rotateY(ry).translate(x, y, z)));

// ---------- one design -> { category: geometry }
function r9Build(d, lo) {
  const A = {}, L = d.len, hl = L / 2, [W, D, S, R] = [1, 2, 3, 4].map(i => r9Curve(d.body, i)), bg = d.bulge;
  const T = z => clamp(z / hl, -1, 1);
  const sideX = (z, y) => { const t = T(z), r = R(t), s = S(t), q = (y - (r + 0.48 * (s - r))) / Math.max(0.05, (s - r) / 2); return W(t) * (1 - bg * q * q) - (y < r + 0.06 ? 0.03 * W(t) * (1 - (y - r) / 0.06) : 0); };
  const cut = z => { let c = 0; for (const [az, r] of d.axles) { const ra = r + 0.05, dz = z - az; if (Math.abs(dz) < ra) c = Math.max(c, 0.979 * r + Math.sqrt(ra * ra - dz * dz)); } return c; };
  const bot = z => Math.min(Math.max(R(T(z)), cut(z)), S(T(z)) - 0.1);
  const NE = 2.6;
  const section = z => {   // half ring, bottom-outer to top-centre
    const t = T(z), b = bot(z), s = S(t), dk = Math.max(D(t), s + 0.005), xs = sideX(z, s), pts = [];
    const ns = lo ? 4 : 6, nt = lo ? 4 : 7;
    for (let j = 0; j < ns; j++) { const y = b + (s - b) * j / (ns - 1) * (j === ns - 1 ? 1 : 1); pts.push([sideX(z, y), y]); }
    for (let j = 1; j <= nt; j++) { const a = Math.PI / 2 * j / nt, c = Math.cos(a), sn = Math.sin(a); pts.push([xs * Math.pow(c, 2 / NE), s + (dk - s) * Math.pow(sn, 2 / NE)]); }
    return pts;
  };
  const step = Math.max(lo ? 0.13 : 0.065, L / (lo ? 40 : 90));
  const zs = []; for (let z = -hl; z < hl - step * 0.3; z += step) zs.push(z); zs.push(hl);
  // body shell
  // ring order: right-bottom ... top-centre ... left-bottom (centre shared once)
  const mk = z => { const h = section(z), r = h.map(p => [p[0], p[1], z]), l = h.slice(0, -1).reverse().map(p => [-p[0], p[1], z]); return [...r, ...l]; };
  const G = zs.map(mk), nk = G[0].length, half = (nk - 1) / 2, ns = lo ? 4 : 6;
  r9Grid(A, G, (i, k) => (d.clad && (k < ns - 1 || k >= nk - ns) && Math.min(G[i][k][1], G[i][k + 1][1]) < bot(zs[i]) + d.clad) ? 'dark' : 'paint', i => [0, (bot(zs[i]) + S(T(zs[i]))) / 2]);
  // underbody between the two bottom edges, and the end caps
  { const pos = [], nor = [], idx = [];
    zs.forEach((z, i) => { const b = bot(z), x = sideX(z, b); pos.push(x, b, z, -x, b, z); nor.push(0, -1, 0, 0, -1, 0); if (i) { const a = 2 * i - 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
    (A.dark ||= []).push(r9Raw(pos, nor, idx)); }
  r9Fan(A, 'paint', G[G.length - 1], 1); r9Fan(A, 'paint', G[0], -1);
  // wheel-house liners (seen through the arches)
  for (const [az, r, wd, tr] of d.axles) for (const sx of [-1, 1]) {
    const x0 = tr - wd / 2 - 0.05, x1 = sideX(az, cut(az) - 0.02) - 0.01, len = Math.max(0.05, x1 - x0);
    const g = r9Clean(new THREE.CylinderGeometry(r + 0.045, r + 0.045, len, lo ? 8 : 14, 1, true, -0.35, Math.PI + 0.7).rotateZ(Math.PI / 2).translate(sx * (x0 + len / 2), 0.979 * r, az));
    (A.dark ||= []).push(r9Flip(g));
  }
  // greenhouse: glass, pillars and roof skin on one lofted surface
  const c = d.cab;
  if (c) {
    const zb = Math.max(c.zb, -hl + 0.04), zf = Math.min(c.zf, hl - 0.04), roofY = z => {
      const yb = S(T(z));
      if (z < c.rtb) { const u = (z - zb) / Math.max(0.01, c.rtb - zb); return yb + (c.roof - yb) * Math.sin(u * Math.PI / 2); }
      if (z > c.rtf) { const u = (zf - z) / Math.max(0.01, zf - c.rtf); return yb + (c.roof - yb) * (1 - Math.pow(1 - u, 1.6)); }
      const m = (c.rtb + c.rtf) / 2, hw = (c.rtf - c.rtb) / 2; return c.roof + c.crown * (1 - ((z - m) / hw) ** 2);
    };
    const gz = []; const gs = lo ? 0.12 : 0.05; for (let z = zb; z < zf; z += gs) gz.push(z); gz.push(zf);
    for (const e of [c.rtb, c.rtf, c.bp - 0.05, c.bp + 0.05, c.rtb + c.sail]) if (e !== null && e > zb && e < zf && !Number.isNaN(e)) gz.push(e);
    gz.sort((a, b) => a - b);
    const GH = gz.map(z => {
      const yb = S(T(z)) + 0.004, xb = sideX(z, S(T(z))) * 0.985 - 0.012, ty = Math.max(yb + 0.002, roofY(z)), h = ty - yb, tw = xb * c.tf, rc = Math.min(0.07, h * 0.3);
      const half = [[xb, yb], [xb - (xb - tw) * 0.04, yb + Math.min(0.035, h * 0.15)], [tw + (xb - tw) * 0.1, ty - rc], [tw - rc * 0.4, ty - rc * 0.15], [tw * 0.62, ty + c.crown * 0.45], [0, ty + c.crown * 0.6]];
      return [...half.map(p => [p[0], p[1], z]), ...half.slice(0, -1).reverse().map(p => [-p[0], p[1], z])];
    });
    const nk2 = GH[0].length;
    r9Grid(A, GH, (i, k) => {
      const zm = (gz[i] + gz[i + 1]) / 2, kk = k < nk2 / 2 ? k : nk2 - 2 - k, slope = zm < c.rtb ? -1 : zm > c.rtf ? 1 : 0;
      if (kk === 0) return 'dark';                                    // belt seal
      if (kk === 1) { if (slope) return 'paint';                       // A / D pillars
        if (c.bp !== null && Math.abs(zm - c.bp) < 0.05) return 'dark';  // blacked B pillar
        if (zm < c.rtb + c.sail) return 'paint';                       // C pillar sail
        return 'glass'; }
      if (kk === 2) return 'paint';                                    // drip rail / pillar edge
      return slope ? 'glass' : 'paint';                                // windscreen + backlight, roof
    }, i => [0, S(T(gz[i])) - 0.2]);
    // mirrors on the doors at the A-pillar foot
    if (!lo) for (const sx of [-1, 1]) { const z = zf - 0.2, yb = S(T(z)); r9Box(A, 'paint', 0.2, 0.12, 0.09, sx * (sideX(z, yb) + 0.11), yb + 0.13, z); r9Box(A, 'dark', 0.12, 0.03, 0.05, sx * (sideX(z, yb) + 0.03), yb + 0.08, z); }
    if (d.rails && !lo) for (const sx of [-1, 1]) r9Box(A, 'dark', 0.05, 0.05, c.rtf - c.rtb - 0.1, sx * c.tf * sideX(0, S(0)) * 0.9, c.roof + 0.05, (c.rtb + c.rtf) / 2);
    if (d.taxi) { r9Box(A, 'accent', 0.78, 0.2, 0.26, 0, c.roof + c.crown + 0.12, (c.rtb + c.rtf) / 2 - 0.1); r9Box(A, 'dark', 0.5, 0.05, 0.2, 0, c.roof + c.crown + 0.03, (c.rtb + c.rtf) / 2 - 0.1); }
    if (d.police) { const z = (c.rtb + c.rtf) / 2 + 0.25, y = c.roof + c.crown + 0.08; r9Box(A, 'dark', 1.3, 0.04, 0.34, 0, y - 0.05, z); r9Box(A, 'accent', 0.6, 0.1, 0.3, -0.32, y + 0.02, z); r9Box(A, 'tail', 0.6, 0.1, 0.3, 0.32, y + 0.02, z); }
  }
  // door shut lines: thin dark seams standing 2 mm proud of the side stamping
  if (!lo) for (const z of d.shut) for (const sx of [-1, 1]) {
    const b = bot(z) + 0.03, s = S(T(z)) - 0.015, pos = [], nor = [], idx = [], n = 6;
    for (let j = 0; j <= n; j++) { const y = b + (s - b) * j / n, x = sideX(z, y) + 0.003; pos.push(sx * x, y, z - 0.005, sx * x, y, z + 0.005); nor.push(sx, 0, 0, sx, 0, 0); if (j) { const a = 2 * j - 2; if (sx > 0) idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); else idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    (A.dark ||= []).push(r9Raw(pos, nor, idx));
    if (z < hl * 0.6 && z > -hl * 0.6) { const zz = z - 0.16, y = S(T(zz)) - 0.09; r9Box(A, 'chrome', 0.03, 0.025, 0.14, sx * (sideX(zz, y) + 0.012), y, zz); }   // door handle behind each front seam
  }
  // lamps: dark housing, reflector, emitter (rear: the lit element sits proud of its housing so it reads apart from hatch and bumper)
  const tn = 0.965, zn = hl * tn, hn = W(tn), sn = S(tn);
  const lw = d.bus ? 0.32 : d.van ? 0.3 : 0.36, lh = d.bus ? 0.14 : d.van ? 0.16 : 0.11, ly = d.bus ? 0.78 : sn - (d.van ? 0.12 : 0.07), lx = d.bus ? hn - 0.32 : hn * 0.68;
  for (const sx of [-1, 1]) {
    r9Box(A, 'dark', lw + 0.05, lh + 0.05, 0.16, sx * lx, ly, zn + 0.01);
    r9Box(A, 'chrome', lw * 0.34, lh * 0.82, 0.02, sx * (lx - lw * 0.22), ly, zn + 0.098);
    r9Box(A, 'head', lw * 0.58, lh * 0.78, 0.02, sx * (lx + lw * 0.17), ly, zn + 0.1);
    r9Box(A, 'head', lw * 0.95, 0.02, 0.02, sx * lx, ly - lh / 2 - 0.005, zn + 0.102);   // daytime running strip
  }
  const tt = -0.97, zt = -hl * 0.975, ht = W(tt), st = S(tt), tw = d.bus ? 0.22 : d.van ? 0.18 : d.cab && d.cab.zb < -hl * 0.9 ? 0.16 : 0.42, th = d.bus ? 0.42 : d.van ? 0.5 : d.cab && d.cab.zb < -hl * 0.9 ? 0.3 : 0.12;
  const ty = d.bus ? 0.95 : d.van ? 0.85 : st - th / 2 - 0.05, tx = ht - tw / 2 - 0.05;
  for (const sx of [-1, 1]) { r9Box(A, 'dark', tw + 0.04, th + 0.04, 0.12, sx * tx, ty, zt); r9Box(A, 'tail', tw, th, 0.02, sx * tx, ty, zt - 0.063); }
  if (!d.bus && !d.van && d.cab && d.cab.zb > -hl * 0.9) r9Box(A, 'tail', 0.5, 0.025, 0.02, 0, st - 0.03, -hl * 0.99);   // light bar across the boot lid
  // grille, intake, bumper strips, plates
  const nb = R(1), nf = d.bus ? 0.45 : nb + 0.05;
  if (!d.bus) { const gw = hn * (d.van || d.clad ? 1.05 : 0.85), gh = d.van || d.clad ? 0.28 : 0.18, gy = ly - lh / 2 - 0.14;
    r9Box(A, 'chrome', gw + 0.05, gh + 0.05, 0.05, 0, gy, hl - 0.02); r9Box(A, 'dark', gw, gh, 0.06, 0, gy, hl - 0.005);
    for (let k = 1; k < 4; k++) r9Box(A, 'chrome', gw * 0.96, 0.012, 0.02, 0, gy - gh / 2 + gh * k / 4, hl + 0.026); r9Box(A, 'dark', hn * 1.2, 0.09, 0.08, 0, nf + 0.04, hl * 0.995); }
  else { r9Box(A, 'dark', hn * 1.9, 0.22, 0.08, 0, 0.42, hl + 0.01); r9Box(A, 'dark', hn * 1.9, 0.22, 0.08, 0, 0.42, -hl - 0.01); }
  r9Box(A, 'chrome', 0.52, 0.11, 0.015, 0, nf + 0.2, hl + 0.01); r9Box(A, 'chrome', 0.52, 0.11, 0.015, 0, d.bus ? 0.7 : R(-1) + 0.24, -hl - 0.01);
  if (d.bed) {   // open pickup bed: dark floor and inner walls inside the rails, and the tailgate seam
    const [b0, b1] = d.bed, y = D(T((b0 + b1) / 2)) + 0.004, w = sideX((b0 + b1) / 2, S(T((b0 + b1) / 2))) * 0.86;
    (A.dark ||= []).push(r9Raw([-w, y, b0, w, y, b0, w, y, b1, -w, y, b1], [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], [0, 2, 1, 0, 3, 2]));
  }
  if (d.van && !lo) {   // split rear doors, high stop lamp
    (A.dark ||= []).push(r9Raw([-0.006, R(-1) + 0.1, -hl - 0.004, 0.006, R(-1) + 0.1, -hl - 0.004, 0.006, S(-1) - 0.08, -hl - 0.004, -0.006, S(-1) - 0.08, -hl - 0.004], [0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1], [0, 2, 1, 0, 3, 2]));
    r9Box(A, 'tail', 0.3, 0.05, 0.02, 0, S(-1) - 0.03, -hl - 0.01);
  }
  if (d.bus) r9Bus(A, d, sideX, S, T, lo);
  if (d.police && !lo) { // door stripe
    const y0 = S(0) - 0.32; for (const sx of [-1, 1]) { const pos = [], nor = [], idx = []; let j = 0;
      for (let z = -hl * 0.72; z <= hl * 0.62; z += 0.1, j++) { pos.push(sx * (sideX(z, y0) + 0.003), y0, z, sx * (sideX(z, y0 + 0.12) + 0.003), y0 + 0.12, z); nor.push(sx, 0, 0, sx, 0, 0); if (j) { const a = 2 * j - 2; if (sx > 0) idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); else idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
      (A.accent ||= []).push(r9Raw(pos, nor, idx)); } }
  // merge per category, turn the nose to -Z
  const out = {}, rot = new THREE.Matrix4().makeRotationY(Math.PI);
  for (const k in A) { const g = r9Merge(A[k]); g.applyMatrix4(rot); g.computeBoundingSphere(); out[k] = g; }
  return out;
}
function r9Bus(A, d, sideX, S, T, lo) {   // window band with pillars, curbside doors, windscreen, destination sign, livery stripe
  const hl = d.len / 2;
  const sidePanel = (cat, z0, z1, y0, y1, sx, off = 0.004) => { const pos = [], nor = [], idx = []; const n = Math.max(1, Math.ceil((z1 - z0) / 0.5)); for (let j = 0; j <= n; j++) { const z = z0 + (z1 - z0) * j / n;
      pos.push(sx * (sideX(z, y0) + off), y0, z, sx * (sideX(z, y1) + off), y1, z); nor.push(sx, 0, 0, sx, 0, 0); if (j) { const a = 2 * j - 2; if (sx > 0) idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); else idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    (A[cat] ||= []).push(r9Raw(pos, nor, idx)); };
  for (const sx of [-1, 1]) {
    const doors = sx < 0 ? [[hl - 1.85, hl - 0.75], [-0.55, 0.65]] : [];
    let z = -hl + 0.45; const zEnd = hl - 0.55;
    while (z < zEnd) { const z1 = Math.min(zEnd, z + 1.42); if (!doors.some(([a, b]) => z1 > a && z < b)) sidePanel('glass', z + 0.06, z1 - 0.06, 1.28, 2.55, sx); z = z1; }
    for (const [a, b] of doors) { sidePanel('glass', a, b, 0.42, 2.62, sx, 0.006); sidePanel('dark', (a + b) / 2 - 0.02, (a + b) / 2 + 0.02, 0.42, 2.62, sx, 0.008); }
    sidePanel('accent', -hl + 0.05, hl - 0.05, 0.86, 1.0, sx, 0.003); sidePanel('dark', -hl + 0.05, hl - 0.05, 0.34, 0.5, sx, 0.003);
  }
  const cap = (cat, x0, x1, y0, y1, z, nz) => (A[cat] ||= []).push(r9Raw([x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z], [0, 0, nz, 0, 0, nz, 0, 0, nz, 0, 0, nz], nz > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]));
  cap('glass', -1.12, 1.12, 1.05, 2.78, hl + 0.006, 1); cap('head', -0.95, 0.95, 2.82, 3.0, hl + 0.007, 1); cap('glass', -0.9, 0.9, 1.6, 2.6, -hl - 0.006, -1);
  cap('dark', -0.01, 0.01, 1.05, 2.78, hl + 0.008, 1);
}
// ---------- tyre, wheel and brake (unit radius, unit width, axle along X; outboard face toward +X)
function r9WheelGeos() {
  if (R9.wg) return R9.wg;
  const sg = R9.lo ? 18 : 30, V2 = THREE.Vector2;
  const prof = [[0.64, -0.40], [0.71, -0.47], [0.80, -0.5], [0.9, -0.49], [0.965, -0.45], [0.995, -0.36], [1, -0.2], [0.982, -0.18], [0.982, -0.1], [1, -0.08], [1, 0.08], [0.982, 0.1], [0.982, 0.18], [1, 0.2], [0.995, 0.36], [0.965, 0.45], [0.9, 0.49], [0.8, 0.5], [0.71, 0.47], [0.64, 0.4]].map(([r, y]) => new V2(r, y));
  const tire = r9Clean(new THREE.LatheGeometry(prof, sg).rotateZ(-Math.PI / 2));
  // alloy: barrel, five spokes, rotor behind, centre cap; dark back plate stops see-through
  const face = new THREE.Shape(); face.absarc(0, 0, 0.63, 0, Math.PI * 2, false);
  for (let s = 0; s < 5; s++) { const a0 = s * Math.PI * 2 / 5 + 0.2, a1 = (s + 1) * Math.PI * 2 / 5 - 0.2, h = new THREE.Path(); h.absarc(0, 0, 0.56, a0, a1, false); h.absarc(0, 0, 0.21, a1 - 0.08, a0 + 0.08, true); face.holes.push(h); }
  const spokes = r9Tint(r9Clean(new THREE.ExtrudeGeometry(face, { depth: 0.06, bevelEnabled: false, curveSegments: R9.lo ? 4 : 8 }).rotateY(Math.PI / 2).translate(0.24, 0, 0)), 0.8);
  const barrel = r9Tint(r9Clean(new THREE.CylinderGeometry(0.645, 0.645, 0.8, sg, 1, true).rotateZ(Math.PI / 2)), 0.42);
  const rotor = r9Tint(r9Clean(new THREE.CylinderGeometry(0.5, 0.5, 0.12, sg).rotateZ(Math.PI / 2).translate(0.02, 0, 0)), [0.36, 0.35, 0.34]);
  const hub = r9Tint(r9Clean(new THREE.CylinderGeometry(0.14, 0.15, 0.08, 12).rotateZ(Math.PI / 2).translate(0.3, 0, 0)), 0.55);
  const back = r9Tint(r9Clean(new THREE.CircleGeometry(0.64, sg).rotateY(Math.PI / 2).translate(-0.3, 0, 0)), 0.06);
  const rim = r9Merge([spokes, barrel, rotor, hub, back]);
  const cal = r9Clean(new THREE.BoxGeometry(0.16, 0.34, 0.2).translate(0.12, 0, 0.42).rotateX(-0.6));
  return (R9.wg = { tire, rim, cal });
}
function r9WheelMats() {
  if (R9.wm) return R9.wm;
  const tire = new THREE.MeshStandardMaterial({ color: 0x1a1a1b, roughness: 0.9, metalness: 0, side: THREE.DoubleSide });
  tire.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vTx;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTx = abs(position.x);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTx;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vTx > 0.42 ? 1.25 : 0.85;'); };   // sidewall a touch lighter than the tread
  const rim = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, metalness: 0.85, roughness: 0.32, side: THREE.DoubleSide });
  const cal = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.2, roughness: 0.5 });
  return (R9.wm = { tire, rim, cal });
}
// the wheels of any model (AFTERHOURS bodies keep their old track and 0.35 m wheels)
function r9Wheels(m) {
  if (m._wh) return m._wh;
  if (m.proc) return (m._wh = m.d.axles.flatMap(([z, r, w, tr]) => [-1, 1].map(sx => ({ x: -sx * tr, y: r * 0.979, z: -z, r, w, front: z > 0, sx: -sx }))));
  return (m._wh = wheelOffsets(m).map(([x, z]) => ({ x, y: 0.35, z, r: 0.35, w: 0.27, front: z < 0, sx: x < 0 ? -1 : 1 })));
}
// register the fleet as extra MODELS so traffic, the vehicle list and car-taking all pick it up
for (const d of R9_DESIGNS) MODELS.push({ id: d.id, name: d.name, proc: true, d, len: d.len, w: d.beam, h: 2, ext: [1, 1, 1], lod: {} });
for (const d of R9_DESIGNS) MODEL_PAINT[d.id] = (d.paints || ['#2d3a52'])[0];
MODEL_PAINT.r9_sedan = '#7a1e1e'; MODEL_PAINT.r9_suv = '#1a1c20'; MODEL_PAINT.r9_pickup = '#2d3a52'; MODEL_PAINT.r9_hatch = '#c9c6bf';
const _r9Decode = decodeModel;
decodeModel = function (m, lvl) {
  if (!m.proc) return _r9Decode(m, lvl);
  m._geo ||= {}; const k = lvl === 'h' && !R9.lo ? 'h' : 't';
  return m._geo[k] || (m._geo[k] = r9Build(m.d, k === 't'));
};
const _r9WO = wheelOffsets;
wheelOffsets = m => m.proc ? m.d.axles.flatMap(([z, , , tr]) => [[-tr, -z], [tr, -z]]) : _r9WO(m);
const _r9Mats = carMats;
carMats = function () {
  const M = _r9Mats();
  if (!M.r9) { M.r9 = true; M.dark.side = THREE.DoubleSide; M.glass.color.set(0x0a0d12); M.glass.roughness = 0.04; M.glass.metalness = 0.85;
    M.paint.metalness = 0.35; M.paint.roughness = 0.34; }
  return M;
};
// tail lamps whose instance colour scales the glow: 1 = running light, ~3.5 = brake
function r9TailMat() {
  if (R9.tail) return R9.tail;
  const m = new THREE.MeshStandardMaterial({ color: '#4a0808', emissive: '#ff1a0c', emissiveIntensity: 0.5, roughness: 0.35 });
  m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_INSTANCING_COLOR\ntotalEmissiveRadiance *= vColor.r;\n#endif'); };
  return (R9.tail = m);
}
buildCarGroup = function (mi, color, accent) {
  const m = MODELS[mi], geos = decodeModel(m, 'h'), M = carMats(), g = new THREE.Group();
  for (const [cat, geo] of Object.entries(geos)) {
    let mt = M[cat];
    if (cat === 'paint' || cat === 'accent') { mt = M[cat].clone(); mt.color.set(cat === 'paint' ? color : (m.proc ? m.d.accent : accent)); }
    if (cat === 'tail') { mt = M.tail.clone(); g.tailMat = mt; }
    const o = new THREE.Mesh(geo, mt); o.castShadow = cat !== 'head' && cat !== 'tail'; o.receiveShadow = cat === 'paint'; g.add(o);
  }
  const WG = r9WheelGeos(), WM = r9WheelMats(), calM = WM.cal.clone(); calM.color.set(m.proc ? '#5b5f64' : '#b3261e');
  g.wheels = [];
  for (const wh of r9Wheels(m)) {
    const pv = new THREE.Group(); pv.position.set(wh.x, wh.y, wh.z); g.add(pv);
    const w = new THREE.Group(); w.scale.set(wh.sx * wh.w, wh.r, wh.r); pv.add(w);
    const t = new THREE.Mesh(WG.tire, WM.tire), r = new THREE.Mesh(WG.rim, WM.rim); t.castShadow = true; w.add(t, r);
    const c = new THREE.Mesh(WG.cal, calM); c.scale.copy(w.scale); pv.add(c);
    g.wheels.push({ pv, w, front: wh.front });
  }
  g.dims = { len: m.len, w: m.w }; g.carName = m.name;
  return g;
};
// ---------- traffic: mostly the everyday fleet, a few AFTERHOURS cars; real wheels, steering and brake lights
const R9_TW = MODELS.map(m => m.proc ? m.d.w : 0.9);
function r9PickModel() { let tw = 0; for (const w of R9_TW) tw += w; let u = rnd() * tw; for (let i = 0; i < R9_TW.length; i++) { u -= R9_TW[i]; if (u <= 0) return i; } return 0; }
buildTraffic = function () {
  const N = isTouch ? 36 : 72;
  for (let i = 0; i < N; i++) {
    const mi = r9PickModel(), m = MODELS[mi];
    CARS.push({ rd: null, dir: 1, s: 0, v: 0, x: 0, z: -99999, yaw: 0, ryaw: 0, init: false, mi, hx: m.w / 2, hz: m.len / 2,
      kx: 0, kz: 0, kvx: 0, kvz: 0, ky: 0, kvy: 0, stun: 0, spin: 0, cool: rnd() * 2, steer: 0, brk: 0, pv: 0 });
  }
  const M = carMats(), TM = r9TailMat();
  traffic.groups = MODELS.map((m, mi) => ({ m, cars: CARS.filter(c => c.mi === mi), ims: {} }));
  for (const g of traffic.groups) {
    if (!g.cars.length) continue;
    g.cars.forEach((c, k) => { c.slot = k; });
    const pal = g.m.proc ? (g.m.d.paints || R9_PAINTS) : CAR_PAINTS;
    for (const [cat, geo] of Object.entries(decodeModel(g.m, 't'))) {
      const im = new THREE.InstancedMesh(geo, cat === 'tail' ? TM : M[cat], g.cars.length);
      im.frustumCulled = false; im.castShadow = cat === 'paint' || cat === 'glass';
      if (cat === 'paint' || cat === 'accent') g.cars.forEach((c, k) => im.setColorAt(k, tmpC.set(cat === 'paint' ? pick(pal) : g.m.proc ? g.m.d.accent : pick(CAR_ACCENTS))));
      if (cat === 'tail') g.cars.forEach((c, k) => im.setColorAt(k, tmpC.setRGB(1, 1, 1)));
      scene.add(im); g.ims[cat] = im;
    }
  }
  CARS.forEach((c, i) => { c.wi = i * 4; });
  const WG = r9WheelGeos(), WM = r9WheelMats(), n = CARS.length * 4;
  R9.tw = new THREE.InstancedMesh(WG.tire, WM.tire, n); R9.rw = new THREE.InstancedMesh(WG.rim, WM.rim, n); R9.cw = new THREE.InstancedMesh(WG.cal, WM.cal, n);
  for (const im of [R9.tw, R9.rw, R9.cw]) { im.frustumCulled = false; scene.add(im); }
  R9.tw.castShadow = true;
  CARS.forEach((c, i) => { const m = MODELS[c.mi]; for (let k = 0; k < 4; k++) R9.cw.setColorAt(i * 4 + k, tmpC.set(m.proc ? '#55595e' : '#b3261e')); });
  traffic.wheels = { setMatrixAt() {}, instanceMatrix: {} };   // the v20 cylinder wheels are retired
};
const _r9M = new THREE.Matrix4(), _r9W = new THREE.Matrix4(), _r9S = new THREE.Matrix4(), _r9R = new THREE.Matrix4(), _r9Q = new THREE.Quaternion(), _r9E = new THREE.Euler(0, 0, 0, 'YXZ'), _r9P = new THREE.Vector3(), _r9One = new THREE.Vector3(1, 1, 1);
const _r9UT = updateTraffic;
updateTraffic = function (dt, t) {
  _r9UT(dt, t);
  if (!R9.tw || !traffic.groups) return;
  for (const c of CARS) {
    const m = MODELS[c.mi], wl = r9Wheels(m), g = traffic.groups[c.mi];
    if (!c.rd) { for (let k = 0; k < 4; k++) { R9.tw.setMatrixAt(c.wi + k, _hide); R9.rw.setMatrixAt(c.wi + k, _hide); R9.cw.setMatrixAt(c.wi + k, _hide); } continue; }
    // steering from the yaw rate (bicycle model), brake lamps from deceleration or standing still
    const wb = m.proc ? m.d.axles[1][0] - m.d.axles[0][0] : m.len * 0.6, dy = Math.atan2(Math.sin(c.ryaw - (c.pyaw ?? c.ryaw)), Math.cos(c.ryaw - (c.pyaw ?? c.ryaw)));
    c.pyaw = c.ryaw; const tgt = dt > 0 ? clamp(Math.atan(wb * (dy / dt) / Math.max(2, Math.abs(c.v))), -0.55, 0.55) : 0;
    c.steer += (tgt - c.steer) * Math.min(1, dt * 8);
    const acc = dt > 0 ? (c.v - c.pv) / dt : 0; c.pv = c.v; c.brk += ((acc < -0.8 || Math.abs(c.v) < 0.4 ? 1 : 0) - c.brk) * Math.min(1, dt * 10);
    if (g && g.ims.tail) g.ims.tail.setColorAt(c.slot, tmpC.setRGB(1 + c.brk * 2.6, 0, 0));
    _r9P.set(c.x, (c.y ?? 0) + 0.01, c.z); _r9Q.setFromEuler(_r9E.set(c.pitch || 0, c.ryaw, 0, 'YXZ')); _r9M.compose(_r9P, _r9Q, _r9One);
    for (let k = 0; k < 4; k++) {
      const w = wl[k];
      _r9W.makeRotationY(w.front ? c.steer : 0); _r9W.setPosition(w.x, w.y, w.z); _r9W.premultiply(_r9M);
      _r9S.makeScale(w.sx * w.w, w.r, w.r);
      _r9R.makeRotationX(c.spin * 0.35 / w.r).multiply(_r9S); R9.tw.setMatrixAt(c.wi + k, _r9R.premultiply(_r9W));
      R9.rw.setMatrixAt(c.wi + k, _r9R);
      R9.cw.setMatrixAt(c.wi + k, _r9S.premultiply(_r9W));
    }
  }
  for (const im of [R9.tw, R9.rw, R9.cw]) im.instanceMatrix.needsUpdate = true;
  for (const g of traffic.groups) if (g.ims.tail && g.ims.tail.instanceColor) g.ims.tail.instanceColor.needsUpdate = true;
  r9TailMat().emissiveIntensity = 0.45 + 1.6 * (lampLevel || 0);
};
// player car: the procedural Yellow Cab replaces the old box cab as the default; brake lamps when slowing hard or reversing
const _r9UP = updatePlayer;
updatePlayer = function (dt) {
  if (!R9.cab && rigs.drive) { R9.cab = true; if (carIdx < 0) { const i = MODELS.findIndex(m => m.id === 'r9_taxi'); if (i >= 0) setPlayerCar(i, true); } }
  const v0 = P.speed; _r9UP(dt);
  const g = rigs.drive; if (!g || !g.tailMat || P.mode !== 'drive') return;
  const dec = dt > 0 ? (v0 - P.speed) / dt * Math.sign(v0 || 1) : 0;
  g.brk = (g.brk || 0) + (((dec > 2.5 || (keys.KeyS && P.speed > 0.5)) ? 1 : 0) - (g.brk || 0)) * Math.min(1, dt * 12);
  g.tailMat.emissiveIntensity = 3 * (lampLevel || 0) + 0.5 + g.brk * 3.2;
};
window.__r9 = { R9, designs: R9_DESIGNS, build: r9Build, MODELS, MODEL_PAINT, CARS, scene, rcH, car: (...a) => buildCarGroup(...a), rigs: () => rigs, carIdx: () => carIdx, SURF, RAIN, info: () => ({ tri: renderer.info.render.triangles, calls: renderer.info.render.calls, geo: renderer.info.memory.geometries, prog: renderer.info.programs.length }), bytes: () => { let b = 0; const seen = new Set(); scene.traverse(o => { const g = o.geometry; if (!g || seen.has(g)) return; seen.add(g); for (const k in g.attributes) { const a = g.attributes[k]; b += a.count * a.itemSize * a.array.BYTES_PER_ELEMENT; } if (g.index) b += g.index.count * g.index.array.BYTES_PER_ELEMENT; }); return Math.round(b / 1048576); } };

// ================================================================ v24 facades
// Every wall quad now carries aFac = (u along its wall, wall length [negative: front door], ground height, roof height), so windows
// sit square to each wall, centred, and floor lines start at the street. Openings have depth: a parallax reveal (jambs, soffit, sill)
// and a room behind the glass (back/side walls, floor, ceiling, blinds, curtains) lit from inside at night.
// style params: cell width, ground floor, upper floor, window width, sill, head, ground sill, ground head, reveal, texture, frame colour, room depth
const R9_FAC = [
  [2.35, 3.3, 3.1, 0.95, 0.85, 2.55, 0.85, 2.6, 0.2, 0, [0.92, 0.91, 0.87], 4.0],    // 0 brick rowhouse
  [2.35, 3.3, 3.1, 0.95, 0.85, 2.55, 0.85, 2.6, 0.18, 1, [0.95, 0.95, 0.93], 4.0],   // 1 painted / formstone
  [2.5, 3.7, 3.3, 1.0, 0.8, 2.75, 0.8, 2.8, 0.26, 3, [0.16, 0.14, 0.12], 4.5],      // 2 brownstone
  [2.6, 3.2, 3.0, 0.95, 0.85, 2.5, 0.85, 2.5, 0.28, 3, [0.9, 0.89, 0.85], 4.0],     // 3 Wissahickon schist
  [2.3, 3.0, 2.9, 0.9, 0.85, 2.35, 0.85, 2.35, 0.08, 2, [0.95, 0.95, 0.94], 4.0],    // 4 siding
  [3.0, 4.3, 3.4, 1.5, 0.85, 2.75, 0.4, 3.6, 0.18, 0, [0.2, 0.21, 0.22], 5.0],       // 5 mid-rise
  [1.55, 4.5, 3.8, 1.43, 0.95, 3.72, 0.1, 4.3, 0.06, 5, [0.16, 0.18, 0.2], 6.0],     // 6 glass tower
  [3.4, 4.8, 4.2, 1.4, 1.0, 3.4, 1.0, 3.9, 0.36, 3, [0.18, 0.17, 0.15], 6.0],       // 7 civic stone
  [4.0, 4.6, 4.2, 3.0, 1.1, 3.6, 1.1, 3.8, 0.22, 0, [0.22, 0.24, 0.23], 7.0],        // 8 industrial loft
  [2.2, 4.2, 3.5, 1.9, 0.6, 3.1, 0.2, 3.9, 0.14, 4, [0.3, 0.31, 0.32], 5.0]          // 9 modern panel
];
const R9_FACADE_GLSL = `
float r9h(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float r9n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(r9h(i), r9h(i + vec2(1, 0)), f.x), mix(r9h(i + vec2(0, 1)), r9h(i + vec2(1, 1)), f.x), f.y); }
float r9box(vec2 p, vec2 lo, vec2 hi, float aa){ vec2 a = smoothstep(lo - aa, lo + aa, p) * (1.0 - smoothstep(hi - aa, hi + aa, p)); return a.x * a.y; }`;
function r9FacadeMat(si) {
  const [CW, G0, FH, WW, WY0, WY1, GY0, GY1, REV, TEX, FR, RD] = R9_FAC[si], o = RC_STY[si][2] || {};
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.86, metalness: 0.02, ...o });
  const f = v => (Math.round(v * 1000) / 1000).toFixed(3);
  m.customProgramCacheKey = () => 'r9fac' + si + (R9.lo ? 'lo' : '');
  m.onBeforeCompile = sh => {
    sh.uniforms.uNight = U.night; sh.uniforms.uLit = U.lit; sh.uniforms.uLampW = SURF.lamps; sh.uniforms.uWet = SURF.wet;
    sh.uniforms.uSkyTop = SURF.skyTop; sh.uniforms.uSkyHor = SURF.skyHor; sh.uniforms.uReflMix = SURF.reflMix;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 aFac; varying vec4 vFac; varying vec3 vFW; varying vec3 vFN;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vFac = aFac; vFW = (modelMatrix * vec4(transformed, 1.0)).xyz; vFN = normalize(mat3(modelMatrix) * normal);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform float uNight; uniform float uLit; uniform float uLampW; uniform float uWet; uniform vec3 uSkyTop; uniform vec3 uSkyHor; uniform float uReflMix;
varying vec4 vFac; varying vec3 vFW; varying vec3 vFN;
${R9_FACADE_GLSL}
#define CW ${f(CW)}
#define G0 ${f(G0)}
#define FH ${f(FH)}
#define WW ${f(WW)}
#define WY0 ${f(WY0)}
#define WY1 ${f(WY1)}
#define GY0 ${f(GY0)}
#define GY1 ${f(GY1)}
#define REV ${f(REV)}
#define TEX ${TEX}
#define RD ${f(RD)}
${R9.lo ? '#define R9LO' : ''}
const vec3 FRAME = vec3(${FR.map(f).join(',')});`)
      .replace('#include <color_fragment>', `#include <color_fragment>
vec3 fN = normalize(vFN);
float fRoof = step(0.5, abs(fN.y));
float fLen = abs(vFac.y), fDoor = step(vFac.y, -0.5), fWall = step(0.5, fLen) * (1.0 - fRoof);
float hy = vFW.y - vFac.z, topH = vFac.w - vFac.z;
vec3 fT = vec3(fN.z, 0.0, -fN.x);
float fu = fWall > 0.5 ? vFac.x : dot(vFW.xz, fT.xz);
if (fWall < 0.5) hy = vFW.y;
float bId = fract(vFac.z * 0.1373 + vFac.w * 0.0731 + floor(fLen * 3.0) * 0.0137);
vec3 wallC = diffuseColor.rgb;
float fAA = clamp(length(fwidth(vec2(fu, hy))), 0.0005, 0.5);
float fH = 0.0;
// ---- wall material in metres
#if TEX == 0
{ vec2 bq = vec2(fu / 0.215, hy / 0.0762); bq.x += 0.5 * mod(floor(bq.y), 2.0); vec2 bf = fract(bq), bw = fwidth(bq);
  float bAA = clamp(1.0 - max(bw.x, bw.y) * 1.3, 0.0, 1.0), bm = smoothstep(0.04, 0.06 + bw.x, bf.x) * smoothstep(0.1, 0.14 + bw.y, bf.y), bh = r9h(floor(bq) + bId * 71.0);
  wallC *= mix(1.0, 0.82 + 0.34 * bh, bAA * (1.0 - fRoof)); wallC = mix(wallC, vec3(0.62, 0.59, 0.55) * (0.8 + 0.2 * bh), (1.0 - bm) * bAA * 0.55 * (1.0 - fRoof)); fH = bm * bAA * 0.012; }
#elif TEX == 1
{ float st = r9n(vec2(fu, hy) * 3.1) * 0.6 + r9n(vec2(fu, hy) * 0.7) * 0.4; wallC *= 0.92 + st * 0.12; fH = st * 0.004; }
#elif TEX == 2
{ float bd = fract(hy / 0.2), bw = fwidth(hy / 0.2); float lap = smoothstep(0.0, 0.08 + bw, bd); wallC *= mix(0.72, 1.0, lap) * (0.95 + 0.08 * bd); fH = bd * 0.01; }
#elif TEX == 3
{ vec2 aq = vec2(fu / 0.62, hy / 0.34); aq.x += 0.37 * mod(floor(aq.y), 3.0); vec2 af = fract(aq), aw = fwidth(aq); float aAA = clamp(1.0 - max(aw.x, aw.y) * 1.5, 0.0, 1.0);
  float am = smoothstep(0.015, 0.03 + aw.x, af.x) * smoothstep(0.03, 0.06 + aw.y, af.y), ah = r9h(floor(aq) + bId * 13.0);
  wallC *= mix(1.0, 0.86 + 0.24 * ah, aAA) * (0.94 + 0.1 * r9n(vec2(fu, hy) * 2.3)); wallC *= 1.0 - (1.0 - am) * aAA * 0.35 * (1.0 - fRoof); fH = am * aAA * 0.014; }
#else
{ vec2 pq = vec2(fu / 1.5, hy / (FH * 0.5)); vec2 pf = fract(pq), pw = fwidth(pq); float pAA = clamp(1.0 - max(pw.x, pw.y) * 2.0, 0.0, 1.0);
  float pm = smoothstep(0.01, 0.02 + pw.x, pf.x) * smoothstep(0.02, 0.04 + pw.y, pf.y); wallC *= mix(1.0, 0.94 + 0.1 * r9h(floor(pq) + bId * 5.0), pAA); wallC *= 1.0 - (1.0 - pm) * pAA * 0.3; fH = pm * pAA * 0.015; }
#endif
// ---- the opening grid on this wall
float nc = floor(fLen / CW), lu = fu - (fLen - nc * CW) * 0.5;
float inCols = step(0.0, lu) * step(lu, nc * CW) * step(0.5, nc) * fWall;
float ci = floor(lu / CW), wx = (fract(lu / CW) - 0.5) * CW;
float fl = hy < G0 ? 0.0 : 1.0 + floor((hy - G0) / FH), fy = hy < G0 ? hy : mod(hy - G0, FH), fHt = hy < G0 ? G0 : FH;
float flTop = fl < 0.5 ? G0 : G0 + fl * FH;
float inFl = step(flTop, topH - 0.3 + 0.001 * fl) * step(0.0, hy);
float wy0 = fl < 0.5 ? GY0 : WY0, wy1 = fl < 0.5 ? GY1 : WY1, hw = WW * 0.5;
float cellR = r9h(vec2(ci, fl) + bId * 91.0);
float on = inCols * inFl;
// the front door (1.05 m from the wall's far end), and no window in the bay it occupies
float du = fu - (fLen - 1.05), isDoor = 0.0;
if (fDoor > 0.5) { if (fl < 0.5 && abs((ci + 0.5) * CW + (fLen - nc * CW) * 0.5 - (fLen - 1.05)) < CW * 0.75) on = 0.0;
  isDoor = r9box(vec2(du, hy), vec2(-0.5, 0.54), vec2(0.5, 3.2), fAA); }
#if TEX == 5
on *= 1.0; wy0 = fl < 0.5 ? 0.1 : 0.95; wy1 = fHt - 0.1;
#endif
float inWin = on * r9box(vec2(wx, fy), vec2(-hw, wy0), vec2(hw, wy1), fAA);
// ---- surrounds: stone lintel, sill with its shadow and the grime washed down beneath it
#if TEX != 5
float sur = on * (1.0 - inWin);
float lint = sur * r9box(vec2(wx, fy), vec2(-hw - 0.12, wy1), vec2(hw + 0.12, wy1 + (TEX == 0 ? 0.2 : 0.12)), fAA);
float sill = sur * r9box(vec2(wx, fy), vec2(-hw - 0.09, wy0 - 0.08), vec2(hw + 0.09, wy0), fAA);
float sillSh = sur * r9box(vec2(wx, fy), vec2(-hw - 0.06, wy0 - 0.2), vec2(hw + 0.06, wy0 - 0.08), fAA);
float grime = sur * r9box(vec2(wx, fy), vec2(-hw * 0.8, wy0 - 1.3), vec2(hw * 0.8, wy0 - 0.08), fAA) * (1.0 - (wy0 - fy) / 1.3);
vec3 stone = vec3(0.78, 0.75, 0.69) * (0.9 + 0.1 * cellR);
wallC = mix(wallC, stone, (lint + sill) * (TEX == 0 || TEX == 3 ? 0.85 : 0.25));
wallC *= 1.0 - sillSh * 0.28 - grime * 0.1;
#endif
// string courses on mid-rise / civic, rain wash under the roof line, damp base course
#if TEX == 3 || TEX == 4
wallC *= 1.0 - fWall * (1.0 - smoothstep(0.0, 0.06 + fAA, abs(fy - fHt + 0.02))) * 0.25 * step(0.5, fl);
#endif
float wash = fWall * smoothstep(1.6, 0.0, topH - hy) * step(hy, topH) * (0.5 + 0.5 * r9n(vec2(fu * 1.7, 0.0)));
wallC *= 1.0 - wash * 0.18;
wallC *= 1.0 - fWall * 0.34 * exp(-max(hy, 0.0) / 0.9);
wallC *= 1.0 - fWall * step(hy, 0.45) * (0.12 + uWet * 0.2);
wallC *= 1.0 - uWet * 0.12 * fWall * (0.6 + 0.4 * r9n(vec2(fu * 0.5, hy * 0.25)));
// ---- looking into the opening: reveal, glass, room
vec3 Vw = normalize(vFW - cameraPosition);
float vn = max(dot(Vw, -fN), 0.06), vt = dot(Vw, fT), vy = Vw.y;
float gx = wx + vt / vn * REV, gy = fy + vy / vn * REV;
float glass = inWin * r9box(vec2(gx, gy), vec2(-hw, wy0), vec2(hw, wy1), 0.002);
vec3 opening = wallC;
float revSh = gx > hw ? 0.72 : gx < -hw ? 0.82 : gy > wy1 ? 0.5 : 1.05;
opening = (TEX == 5 ? FRAME : wallC) * revSh;
float rr = r9h(vec2(ci * 1.71 + 3.0, fl * 3.13) + bId * 37.0);
float lit = step(1.0 - uLit, rr) * uNight;
vec3 room;
#ifdef R9LO
room = mix(vec3(0.05, 0.055, 0.06), vec3(0.32, 0.27, 0.2), 0.4 + 0.4 * rr);
#else
{ vec3 dr = vec3(vt, vy, vn) / vn; float rw = CW * 0.5;
  float tz = RD, tx = abs(dr.x) < 1e-4 ? 1e4 : (sign(dr.x) * rw - gx) / dr.x, ty = abs(dr.y) < 1e-4 ? 1e4 : (dr.y > 0.0 ? (fHt - 0.1 - gy) / dr.y : (0.05 - gy) / dr.y);
  float t = min(tz, min(tx, ty)); vec3 hp = vec3(gx, gy, 0.0) + dr * t;
  vec3 wcol = mix(vec3(0.78, 0.72, 0.62), vec3(0.6, 0.66, 0.7), step(0.55, fract(rr * 7.3))) * (0.8 + 0.25 * fract(rr * 3.7));
  if (t == tz) { room = wcol; if (hp.y < 0.85 && abs(hp.x - (fract(rr * 11.0) - 0.5) * rw) < rw * 0.45 && fract(rr * 13.0) > 0.35) room = mix(vec3(0.18, 0.15, 0.13), vec3(0.32, 0.22, 0.2), fract(rr * 17.0));
    if (hp.y > 1.2 && hp.y < 1.9 && abs(hp.x + 0.3) < 0.35 && fract(rr * 19.0) > 0.6) room = vec3(0.55, 0.45, 0.3); }
  else if (t == tx) room = wcol * 0.78;
  else if (dr.y > 0.0) room = vec3(0.86, 0.85, 0.82) * (1.0 - 0.5 * smoothstep(0.0, RD, hp.z));
  else room = mix(vec3(0.32, 0.22, 0.14), vec3(0.42, 0.4, 0.38), step(0.5, fract(rr * 5.1))) * (0.8 + 0.2 * step(0.5, fract(hp.z * 2.0)));
  room *= 1.0 - 0.55 * smoothstep(0.0, RD * 1.1, hp.z); }
#endif
// blinds and curtains hang on the glass
float bl = fract(rr * 23.0) < 0.45 ? (wy1 - wy0) * fract(rr * 29.0) * 0.8 : 0.0;
float blind = step(wy1 - bl, gy) * (0.85 + 0.15 * step(0.5, fract(gy * 18.0)));
float cur = fract(rr * 31.0) < 0.35 ? step(hw * (0.55 + 0.25 * fract(rr * 37.0)), abs(gx)) : 0.0;
vec3 hang = mix(vec3(0.85, 0.82, 0.74), vec3(0.55, 0.2, 0.18), step(0.7, fract(rr * 41.0)));
room = mix(room, hang * 0.9, max(blind * step(0.001, bl), cur) * (TEX == 5 ? 0.3 : 1.0));
vec3 R = reflect(Vw, fN); vec3 sky = mix(uSkyHor, uSkyTop, clamp(R.y * 0.55 + 0.45, 0.0, 1.0));
float F = 0.12 + 0.85 * pow(1.0 - vn, 4.0);
float dayIn = (1.0 - uNight) * 0.62 + 0.08;
vec3 glassC = mix(room * dayIn * vec3(0.86, 0.92, 0.95), sky * uReflMix, clamp(F + (TEX == 5 ? 0.35 : 0.1) * (1.0 - uNight), 0.0, 1.0));
// sash frames and glazing bars
float fr = 1.0 - r9box(vec2(gx, gy), vec2(-hw + 0.05, wy0 + 0.05), vec2(hw - 0.05, wy1 - 0.05), fAA);
#if TEX == 5
fr = max(fr, 1.0 - smoothstep(0.02, 0.03 + fAA, abs(gy - wy0 - 0.02)));
#elif TEX == 9
fr = max(fr, 1.0 - smoothstep(0.02, 0.035 + fAA, abs(gx)));
#else
fr = max(fr, 1.0 - smoothstep(0.018, 0.03 + fAA, abs(gy - (wy0 + wy1) * 0.5)));
if (WW > 2.0) fr = max(fr, max(1.0 - smoothstep(0.015, 0.03 + fAA, abs(fract(gx / 0.5) - 0.5) * 0.5 - 0.235), 1.0 - smoothstep(0.015, 0.03 + fAA, abs(fract(gy / 0.6) - 0.5) * 0.6 - 0.285)));
#endif
glassC = mix(glassC, FRAME * (0.85 + 0.15 * (1.0 - uNight)), fr);
float wGlow = glass * (1.0 - fr) * lit;
// ---- the door: panelled leaf in a deep reveal, fanlight above
float dgx = du + vt / vn * 0.25, dgy = hy + vy / vn * 0.25;
float dIn = isDoor * r9box(vec2(dgx, dgy), vec2(-0.48, 0.54), vec2(0.48, 3.2), 0.002);
vec3 dcol = fract(bId * 7.0) < 0.3 ? vec3(0.06, 0.06, 0.07) : fract(bId * 7.0) < 0.5 ? vec3(0.08, 0.2, 0.12) : fract(bId * 7.0) < 0.7 ? vec3(0.35, 0.08, 0.07) : vec3(0.32, 0.2, 0.11);
float dPanel = r9box(vec2(abs(dgx), dgy), vec2(0.1, 0.8), vec2(0.38, 1.6), fAA) + r9box(vec2(abs(dgx), dgy), vec2(0.1, 1.8), vec2(0.38, 2.5), fAA);
vec3 doorC = dcol * (1.0 - 0.25 * dPanel);
float fan = r9box(vec2(dgx, dgy), vec2(-0.44, 2.72), vec2(0.44, 3.15), fAA);
doorC = mix(doorC, mix(room * dayIn, sky * uReflMix, F) * 0.8, fan);
doorC = mix(doorC, vec3(0.75, 0.6, 0.3), r9box(vec2(dgx, dgy), vec2(0.3, 1.45), vec2(0.36, 1.52), fAA));
// ---- compose
vec3 col = wallC;
col = mix(col, opening, inWin);
col = mix(col, glassC, glass);
col = mix(col, wallC * revSh * 0.8, isDoor * (1.0 - dIn));
col = mix(col, doorC, dIn);
float fGlass = glass * (1.0 - fr) + dIn * fan;
diffuseColor.rgb = mix(col, wallC * 0.62, fRoof);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, 0.12, fGlass); roughnessFactor = mix(roughnessFactor, roughnessFactor * 0.6, uWet * fWall * (1.0 - fGlass));`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
metalnessFactor = mix(metalnessFactor, 0.25, fGlass);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ fH *= (1.0 - inWin) * fWall;
  vec3 bpx = dFdx(-vViewPosition), bpy = dFdy(-vViewPosition); float bhx = dFdx(fH), bhy = dFdy(fH);
  vec3 bR1 = cross(bpy, normal), bR2 = cross(normal, bpx); float bDet = dot(bpx, bR1);
  normal = normalize(abs(bDet) * normal - sign(bDet) * (bhx * bR1 + bhy * bR2)); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
vec3 wCol = mix(vec3(1.0, 0.7, 0.4), vec3(0.75, 0.85, 1.0), step(0.75, fract(rr * 13.7)));
totalEmissiveRadiance += room * wCol * wGlow * (0.9 + 1.1 * fract(rr * 7.31)) * (1.0 - 0.5 * blind * step(0.001, bl));
totalEmissiveRadiance += vec3(1.0, 0.75, 0.45) * dIn * fan * uNight * 0.6;
totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.68, 0.4) * uLampW * fWall * (1.0 - fGlass) * (0.5 * exp(-max(hy, 0.0) / 6.0) + 0.05);`);
  };
  return m;
}
rcStyleMats = function () { return RC.smats || (RC.smats = RC_STY.map((_, i) => r9FacadeMat(i))); };
// shop windows: a lit store behind the glass — shelving, counter, ceiling lights — with the street reflected on top
rcStoreMat = function () {
  if (RC.sfMat) return RC.sfMat;
  const m = RC.sfMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.1, metalness: 0.2, emissive: '#ffffff', emissiveIntensity: 1 });
  m.customProgramCacheKey = () => 'r9store';
  m.onBeforeCompile = sh => {
    sh.uniforms.uNight = U.night; sh.uniforms.uSkyTop = SURF.skyTop; sh.uniforms.uSkyHor = SURF.skyHor; sh.uniforms.uReflMix = SURF.reflMix;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFW; varying vec3 vFN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFW = (modelMatrix * vec4(transformed, 1.0)).xyz; vFN = normalize(mat3(modelMatrix) * normal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform float uNight; uniform vec3 uSkyTop; uniform vec3 uSkyHor; uniform float uReflMix; varying vec3 vFW; varying vec3 vFN;
${R9_FACADE_GLSL}`).replace('#include <color_fragment>', `#include <color_fragment>
vec3 sN = normalize(vFN); vec3 sT = vec3(sN.z, 0.0, -sN.x); vec3 Vw = normalize(vFW - cameraPosition);
float vn = max(dot(Vw, -sN), 0.06), u = dot(vFW.xz, sT.xz), hy = fract((vFW.y - 0.45) / 2.55) * 2.55;
float cell = floor(u / 4.0), sr = r9h(vec2(cell, floor(vFW.y / 3.0)) + 0.5);
vec3 dr = vec3(dot(Vw, sT), Vw.y, vn) / vn; float x0 = (fract(u / 4.0) - 0.5) * 4.0;
float D = 4.5, tz = D, tx = abs(dr.x) < 1e-4 ? 1e4 : (sign(dr.x) * 2.0 - x0) / dr.x, ty = abs(dr.y) < 1e-4 ? 1e4 : (dr.y > 0.0 ? (3.0 - hy) / dr.y : (-0.45 - hy) / dr.y);
float t = min(tz, min(tx, ty)); vec3 hp = vec3(x0, hy, 0.0) + dr * t;
vec3 sc;
if (t == tz || t == tx) { float sh = step(0.5, fract(hp.y / 0.45)); vec2 gk = floor(vec2(hp.x + hp.z, hp.y / 0.45) * vec2(2.0, 1.0)); vec3 goods = 0.35 + 0.4 * vec3(r9h(gk + sr), r9h(gk * 1.3 + sr * 3.0), r9h(gk * 0.7 + sr * 7.0));
  sc = mix(vec3(0.8, 0.78, 0.72), mix(goods, vec3(0.55, 0.53, 0.5), 0.55), sh * step(0.0, hp.y) * step(hp.y, 2.1)) * (t == tx ? 0.8 : 1.0); }
else if (dr.y > 0.0) sc = vec3(0.9) + vec3(0.6) * step(0.8, fract(hp.z / 1.2)) * step(0.6, fract(hp.x / 1.5));
else sc = vec3(0.55, 0.53, 0.5) * (0.85 + 0.15 * step(0.5, fract(hp.x) + fract(hp.z) - floor(fract(hp.x) + fract(hp.z))));
if (hp.z > 0.6 && hp.z < 1.4 && hp.y < 0.55 && abs(hp.x - (sr - 0.5) * 2.0) < 1.2) sc = vec3(0.25, 0.2, 0.16);
sc *= 1.0 - 0.45 * smoothstep(0.0, 5.0, hp.z);
float closed = step(0.82, sr) * uNight;
sc = mix(sc, vec3(0.12, 0.12, 0.13) * (0.8 + 0.2 * step(0.5, fract(vFW.y * 6.0))), closed);
vec3 R = reflect(Vw, sN); vec3 sky = mix(uSkyHor, uSkyTop, clamp(R.y * 0.55 + 0.45, 0.0, 1.0));
float F = 0.08 + 0.85 * pow(1.0 - vn, 4.0);
float stoN = abs(sN.y) > 0.5 ? 0.0 : 1.0;
diffuseColor.rgb = mix(vec3(0.05), mix(sc * 0.35, sky * uReflMix, F), stoN);`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance = sc * vec3(1.0, 0.9, 0.75) * stoN * (1.0 - closed) * (1.0 - F) * (0.12 + 0.85 * uNight);`);
  };
  return m;
};

// ================================================================ v24 roads
// Water follows the crown: puddles gather in the gutter pans and the wheel ruts as rain builds; storm-drain inlets at the kerb,
// manhole covers in the lanes. All in the strip's own surface coordinates (lateral position from the atlas column, distance along the way).
function r9PatchRoad(m) {
  const base = m.onBeforeCompile;
  m.customProgramCacheKey = () => 'r9road';
  m.onBeforeCompile = sh => {
    base(sh);
    sh.uniforms.uRainT = RAIN.uT;
    sh.fragmentShader = sh.fragmentShader.replace('uniform float uLamps;', `uniform float uLamps;\nuniform float uRainT;\n${R9_FACADE_GLSL}`)
      .replace('diffuseColor.rgb += vec3(1.0, 0.78, 0.48) * lampPool * (0.22 + ag2 * 0.18);', `diffuseColor.rgb += vec3(1.0, 0.78, 0.48) * lampPool * (0.22 + ag2 * 0.18);
float rPud = 0.0, rMetal = 0.0;
#ifdef USE_MAP
{
  float ac = floor(vMapUv.x * 8.0), at = clamp((fract(vMapUv.x * 8.0) - 0.04) / 0.92, 0.0, 1.0), as_ = vMapUv.y * ${RC_TILEV.toFixed(1)};
  float W = ac < 0.5 ? 17.5 : ac < 1.5 ? 12.0 : ac < 2.5 ? 8.0 : ac < 3.5 ? 5.0 : ac < 4.5 ? 13.0 : ac < 5.5 ? 9.0 : ac < 6.5 ? 6.0 : 8.0;
  float lx = at * W, ed = min(lx, W - lx);
  float gutter = 1.0 - smoothstep(0.0, 0.75, ed);
  float nl = ac < 0.5 ? 4.0 : ac < 1.5 ? 2.0 : ac < 2.5 ? 2.0 : ac < 3.5 ? 1.0 : ac < 4.5 ? 3.0 : ac < 5.5 ? 2.0 : 1.0;
  float lw = W / nl, lp = fract(lx / lw) * lw - lw * 0.5;
  float rut = exp(-pow((abs(lp) - 0.78) / 0.28, 2.0));
  diffuseColor.rgb *= 1.0 - gutter * 0.18;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.125, 0.12), gutter * 0.25 * r9n(vec2(as_ * 0.8, lx)));
  // depressions: gutter pan, ruts and low patches; the water line rises with wetness
  float dep = gutter * 0.75 + rut * 0.35 + r9n(vec2(lx * 0.45, as_ * 0.22)) * 0.55 + r9n(vec2(lx * 1.7, as_ * 1.1)) * 0.15;
  float lvl = 1.2 - uWet * 0.8;
  rPud = smoothstep(lvl, lvl + 0.06, dep) * step(0.05, uWet);
  // manhole covers in the lanes
  float mc = floor(as_ / 29.0), mh = r9h(vec2(mc, ac * 7.0 + floor(vMapUv.x) * 3.0));
  if (ac < 2.5 || (ac > 3.5 && ac < 5.5)) {
    float ms = (mc + 0.25 + 0.5 * fract(mh * 7.0)) * 29.0, ml = (floor(fract(mh * 3.0) * nl) + 0.5) * lw;
    vec2 q = vec2(lx - ml, as_ - ms); float r = length(q);
    if (mh < 0.55 && r < 0.4) {
      float ring = smoothstep(0.31, 0.33, r), grid = step(0.5, fract((q.x + q.y) * 6.0)) * 0.5 + step(0.5, fract((q.x - q.y) * 6.0)) * 0.5;
      diffuseColor.rgb = mix(vec3(0.11, 0.1, 0.095) * (0.75 + 0.35 * grid), vec3(0.2, 0.19, 0.18), ring);
      rMetal = 1.0 - ring; rPud *= ring;
    }
  }
  // storm-drain inlets against the kerb
  float dc = floor(as_ / 47.0), dh = r9h(vec2(dc + 11.0, ac));
  if (ac != 3.0 && dh < 0.7) {
    float ds = (dc + 0.2 + 0.6 * fract(dh * 5.0)) * 47.0, side = fract(dh * 9.0) < 0.5 ? 0.0 : W;
    vec2 q = vec2(abs(lx - side), as_ - ds);
    float frame = r9box(q, vec2(0.0, -0.62), vec2(0.62, 0.62), 0.01), grate = r9box(q, vec2(0.08, -0.48), vec2(0.5, 0.48), 0.01);
    float bars = step(0.45, fract(q.y * 9.0));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.41, 0.39), frame * (1.0 - grate));
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.02), vec3(0.14, 0.13, 0.12), bars), grate);
    rMetal = max(rMetal, grate * bars); rPud *= 1.0 - frame;
  }
  // puddles mirror the sky, with rain rings when it is falling
  vec3 pv = normalize(vViewPosition), pn = normalize(vNormal); float pf = pow(1.0 - max(dot(pn, pv), 0.0), 3.0);
  vec3 pr = reflect(-pv, pn); vec3 psky = mix(uSkyHor, uSkyTop, clamp(pr.y * 0.55 + 0.45, 0.0, 1.0));
  vec2 rc = floor(vec2(lx, as_) * 1.6); float rt = fract(uRainT * 1.3 + r9h(rc) * 7.0); float rd = length(fract(vec2(lx, as_) * 1.6) - 0.5 - (vec2(r9h(rc + 3.0), r9h(rc + 5.0)) - 0.5) * 0.4);
  float ripple = (1.0 - smoothstep(0.0, 0.05, abs(rd - rt * 0.45))) * (1.0 - rt) * step(0.35, uWet);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.35 + psky * uReflMix * (0.35 + 0.65 * pf) + ripple * 0.06, rPud * 0.92);
  diffuseColor.rgb += vec3(1.0, 0.78, 0.48) * smoothstep(0.72, 0.94, lampGrid) * uLamps * rPud * 0.25;
}
#endif`)
      .replace('roughnessFactor = mix(roughnessFactor, roughnessFactor * 0.55, aTar);', 'roughnessFactor = mix(roughnessFactor, roughnessFactor * 0.55, aTar);\nfloat _r9rp = 0.0;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n#ifdef USE_MAP\nnormal = normalize(mix(normal, normalize(vNormal), rPud));\n#endif');
    sh.fragmentShader = sh.fragmentShader.replace('float gF = fwidth(ap.x * 16.0);', 'float gF = fwidth(ap.x * 30.0);')
      .replace('float aGr = surfHash(floor(ap * 16.0));', 'float aGr = surfHash(floor(ap * 30.0 + vec2(surfNoise(ap * 2.7), surfNoise(ap * 2.7 + 5.0)) * 1.5));');
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>', '#ifdef USE_MAP\nmaterial.roughness = mix(material.roughness, 0.04, rPud); material.roughness = mix(material.roughness, 0.35, rMetal);\n#endif\n#include <lights_fragment_begin>');
  };
}
{ const _r9RM = rcMats; rcMats = function () { const first = !RC.mats, M = _r9RM(); if (first) r9PatchRoad(M.asphalt); return M; }; }
