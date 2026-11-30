// v28 (Nov 30): lifelike on foot.
// Player: planted feet (foot locking + two-bone leg IK; the hips sink to reach a lower kerb or a slope), smoothed kerb steps and a
// hood that lags behind the body. Gait blend, turn lead and stride length live in realcity5.js (r5Foot / r5Pose).
// Pedestrians: dressed the way Philadelphians dress (project doc claude/npc-wardrobe-spec.md; SEPTA uniforms are not in the street
// crowd), each with their own build, stride, pace and habits; they keep their own line on the sidewalk, sidestep each other and you,
// wait for the walk signal (a few jaywalk), glance at you, look at their phones, walk in pairs and families, carry umbrellas in the rain.
// Ideas from: PabloMesquida/three-procedural-locomotion (MIT), Daniel Holden's foot locking, kaitosawada/crowd-simulator (predictive
// avoidance), wanzaixiaoxin/3dtown (per-NPC cadence), hec-ovi/urbe-population (routines). The code here is new.

// ================================================================ player: planted feet
const R13 = { on: true, L1: 0.44, L2: 0.475, drop: 0, vo: 0, lastY: null, legs: {}, hood: null, hA: 0, hV: 0, hipY0: null };
const _r13p = new V3();
const r13Leg = s => (R13.legs[s] ||= { lock: false, lx: 0, lz: 0, w: 0, ik: false, fk: new V3(), t: new V3() });

function r13Kerb(g, dt) {   // a step up snaps P.pos.y at once; let the body rise over ~0.1 s instead
  const u = g.userData, y = P.pos.y;
  if (R13.lastY !== null && FOOT.ground) { const dy = y - R13.lastY; if (dy > 0.03 && dy < 0.5) R13.vo = Math.max(-0.35, R13.vo - dy); }
  R13.lastY = y; R13.vo *= Math.exp(-dt * 16); if (Math.abs(R13.vo) < 1e-4) R13.vo = 0;
  u.hips.position.y += R13.vo;
}
function r13FootIK(g, dt) {
  const u = g.userData, F = FOOT;
  if (!R13.on || P.mode !== 'walk' || F.down > 0 || !u.r5) { for (const s of [-1, 1]) { const l = r13Leg(s); l.lock = false; l.w = 0; } R13.drop = 0; return; }
  g.updateMatrixWorld(true);
  const reach = R13.L1 + R13.L2 - 0.02, hint = P.pos.y + 0.6; let need = 0;
  for (const s of [-1, 1]) {
    const L = s < 0 ? u.L : u.R, leg = r13Leg(s), ph = P.phase + (s < 0 ? 0 : Math.PI);
    // stance: the half of the cycle where r5Pose doesn't lift the knee; shorter when running (flight phase); standing = both planted
    const fr = clamp(0.45 / (2 * clamp(0.42 + 0.17 * Math.hypot(F.vx, F.vz), 0.55, 1.7)), 0.12, 0.34), thr = -Math.cos(Math.PI * fr) + (leg.lock ? 0.08 : 0);   // lock only as long as the leg can reach
    const stance = F.ground && (F.moveW < 0.15 || Math.cos(ph) < thr);
    const fk = L.kn.localToWorld(leg.fk.set(0, -R13.L2, 0));                      // where the pose puts the sole
    if (stance && !leg.lock) { leg.lock = true; leg.lx = fk.x; leg.lz = fk.z; }
    if (leg.lock && (!stance || Math.hypot(fk.x - leg.lx, fk.z - leg.lz) > 0.3 + 0.25 * F.runW)) leg.lock = false;
    leg.w += ((leg.lock ? 1 : 0) - leg.w) * Math.min(1, dt * (leg.lock ? 24 : 28));   // ease in / out (quick lift-off)
    const gy = groundAt(fk.x, fk.z, hint);
    leg.t.set(leg.lx, groundAt(leg.lx, leg.lz, hint), leg.lz).lerp(fk, 1 - leg.w);
    // swing: between locks the foot travels in an arc clear of the pavement, so it never skates along the ground
    let lift = 0;
    if (F.ground && F.moveW > 0.15) {
      const sw = 2 * Math.PI * (1 - fr), b = (((ph - Math.PI - Math.PI * fr) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
      if (b < sw) lift = (0.05 + 0.08 * F.runW + 0.05 * F.spW) * Math.pow(Math.sin(Math.PI * b / sw), 0.7) * (1 - leg.w);
    }
    if (leg.t.y < gy + lift) leg.t.y = gy + lift;                                    // never through the pavement
    leg.ik = leg.w > 0.01 || fk.y < gy + lift;
    if (leg.ik) need = Math.max(need, leg.t.distanceTo(L.hp.getWorldPosition(_r13p)) - reach);
  }
  // sink the hips so a lower foot can reach (stepping off a kerb, downhill in Germantown)
  R13.drop += (clamp(need, 0, 0.25) - R13.drop) * Math.min(1, dt * 12);
  u.hips.position.y -= R13.drop; g.updateMatrixWorld(true);
  const { L1, L2 } = R13;
  for (const s of [-1, 1]) {
    const L = s < 0 ? u.L : u.R, leg = r13Leg(s); if (!leg.ik) continue;
    const t = u.hips.worldToLocal(_r13p.copy(leg.t));                              // target in the hips' frame
    const dy = t.y - L.hp.position.y, dz = t.z - L.hp.position.z;
    const D = clamp(Math.hypot(dy, dz), 0.1, L1 + L2 - 1e-3);
    const bend = Math.PI - Math.acos(clamp((L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2), -1, 1));
    L.hp.rotation.x = Math.atan2(-dz, -dy) + Math.acos(clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1));
    L.kn.rotation.x = -bend;                                                         // knees only bend backwards
  }
}
function r13Hood(g, dt) {   // the hood is a loose mass: it lags the bounce of the stride and flops on landing
  const u = g.userData;
  if (!R13.hood) { for (const c of u.spine.children) if (c.isMesh && c.geometry.type === 'SphereGeometry' && Math.abs(c.geometry.parameters.radius - 0.12) < 1e-3) R13.hood = c; if (!R13.hood) return; R13.hood.userData.rx = R13.hood.rotation.x; }
  const y = u.hips.position.y, v = R13.hipY0 === null ? 0 : (y - R13.hipY0) / Math.max(dt, 1e-3); R13.hipY0 = y;
  R13.hV += (-90 * R13.hA - 9 * R13.hV - v * 9) * dt; R13.hA = clamp(R13.hA + R13.hV * dt, -0.35, 0.35);
  R13.hood.rotation.x = R13.hood.userData.rx + R13.hA;
}
{ const _p = r5Pose; r5Pose = function (g, dt) { _p(g, dt); if (!g.userData.r5) return; r13Kerb(g, dt); r13FootIK(g, dt); r13Hood(g, dt); }; }

// ================================================================ pedestrians: who they are and what they wear
// SEPTA operators are deliberately absent from the street crowd (Paris, Nov 29): they only drive the buses.
const R13_ARCH = [   // name, weights downtown / university / rowhome / park / nightlife, winter ×, summer ×
  ['office', [22, 6, 4, 3, 6], 1.0, 0.9], ['polished', [4, 20, 1, 4, 6], 1.1, 0.8], ['student', [6, 22, 4, 5, 8], 1.0, 1.0],
  ['street', [12, 10, 22, 6, 12], 1.2, 0.9], ['creative', [6, 5, 6, 4, 18], 1.0, 0.9], ['fan', [6, 4, 12, 4, 10], 1.3, 1.2],
  ['older', [5, 2, 14, 6, 2], 1.0, 0.9], ['parent', [5, 3, 10, 10, 2], 1.0, 1.1], ['scrubs', [9, 14, 7, 2, 1], 1.0, 1.0],
  ['trades', [4, 3, 5, 2, 1], 1.0, 1.0], ['courier', [4, 3, 3, 1, 4], 1.0, 1.0], ['runner', [2, 3, 1, 45, 1], 0.6, 1.4],
  ['tourist', [9, 2, 1, 6, 6], 0.5, 1.6], ['goingout', [3, 2, 1, 1, 20], 1.0, 1.1], ['police', [2, 1, 1, 1, 2], 1.0, 1.0],
];
const R13_TOD = {   // the game's light presets stand in for the clock
  midday: { office: 1.6, tourist: 1.3, goingout: 0, runner: 0.8 },
  golden: { office: 1.4, runner: 2, scrubs: 1.8, goingout: 0.6, tourist: 1.1 },
  blue: { goingout: 2, office: 0.5, tourist: 0.6, parent: 0.6 },
  night: { goingout: 3, office: 0.2, tourist: 0, older: 0.4, parent: 0.3, runner: 0.3, scrubs: 1.2, student: 1.2 },
};
const R13_LOOK = {
  office: { top: ['#FFFFFF', '#A7C7E7', '#E8E4DA', '#36454F', '#1F2A44'], bot: ['#1F2A44', '#36454F', '#111111', '#C19A6B', '#3d3a35'], shoe: ['#2a1c14', '#111111', '#F2F2F2', '#3b2a20'], coat: ['#C19A6B', '#36454F', '#1F2A44', '#111111', '#6b5b4b'], long: 0.45, bag: 0.35, sling: 0.15, umb: 0.6, cap: 0.02, beanie: 0.12, v: [1.4, 1.65], stopR: 0.006, straight: 0.65, phone: 0.15, pair: 0.1 },
  polished: { top: ['#1F2A44', '#F2EBDD', '#556B2F', '#111111', '#990000', '#011F5B'], bot: ['#4A6FA5', '#111111', '#1F2A44', '#2b2b2b', '#D2B48C'], shoe: ['#5C4033', '#111111', '#F2F2F2', '#C19A6B'], coat: ['#111111', '#556B2F', '#1F2A44', '#C19A6B', '#F2EBDD'], long: 0.55, bag: 0.4, sling: 0.3, umb: 0.45, beanie: 0.25, cap: 0.05, v: [1.3, 1.5], phone: 0.25, pair: 0.2 },
  student: { top: ['#2B2B2B', '#6E6E6E', '#8A8D8F', '#F2EBDD', '#0D0D0D', '#4B5320', '#9D2235', '#1F2A44', '#6b4a3a'], bot: ['#6E6E6E', '#0D0D0D', '#4A6FA5', '#2B2B2B', '#4B5320', '#8a7a5a'], shoe: ['#F2F2F2', '#8A8D8F', '#0D0D0D', '#C8A165'], coat: ['#0D0D0D', '#2B2B2B', '#1F2A44', '#4B5320', '#8a7a5a'], long: 0.1, bag: 0.7, umb: 0.25, beanie: 0.4, cap: 0.3, hood: 0.25, v: [1.25, 1.45], phone: 0.35, pair: 0.2, shorts: 0.4, eagles: 1 },
  street: { top: ['#0D0D0D', '#2B2B2B', '#6E6E6E', '#8A8D8F', '#4B5320', '#1F2A44', '#F2EBDD', '#C8A165'], bot: ['#0D0D0D', '#2B2B2B', '#1F2A44', '#4B5320', '#4A6FA5', '#6E6E6E'], shoe: ['#9a9ea3', '#F2F2F2', '#0D0D0D', '#C8A165', '#b31b1b'], coat: ['#0D0D0D', '#0D0D0D', '#2B2B2B', '#1F2A44', '#4B5320', '#C8A165'], long: 0.05, sling: 0.35, bag: 0.2, beanie: 0.4, cap: 0.3, hood: 0.25, umb: 0.15, v: [1.2, 1.45], phone: 0.25, shorts: 0.45, timbs: 0.4, eagles: 1, pair: 0.15 },
  creative: { top: ['#3B3B3B', '#5D76A9', '#A0522D', '#D4A017', '#5B5E3A', '#7A1F1F', '#e9e4d6'], bot: ['#8B5A2B', '#B5835A', '#5D76A9', '#3B3B3B', '#5B5E3A'], shoe: ['#111111', '#7A1F1F', '#e9e4d6', '#9a9ea3'], coat: ['#8B5A2B', '#B5835A', '#5B5E3A', '#3B3B3B'], jacket: 0.7, beanie: 0.45, short: 0.8, cap: 0.15, sling: 0.25, bag: 0.2, umb: 0.2, v: [1.2, 1.4], phone: 0.15, pair: 0.25, eagles: 0.5 },
  fan: { top: ['#004C54', '#004C54', '#000000', '#A5ACAF', '#E81828', '#002D72'], bot: ['#1b1d22', '#4A6FA5', '#2B2B2B', '#6E6E6E'], shoe: ['#F2F2F2', '#0D0D0D', '#9a9ea3'], coat: ['#004C54', '#0D0D0D', '#004C54', '#2B2B2B'], cap: 0.45, beanie: 0.4, umb: 0.2, v: [1.25, 1.45], pair: 0.35, phone: 0.15, shorts: 0.4, eagles: 1.8 },
  older: { top: ['#8B7D6B', '#5C4033', '#1F2A44', '#808080', '#722F37', '#E6C8D6', '#B0C4DE'], bot: ['#5C4033', '#1F2A44', '#808080', '#3a3a3a', '#8B7D6B'], shoe: ['#e8e6e0', '#8a8a8a', '#3b2a20', '#111111'], coat: ['#8B7D6B', '#5C4033', '#1F2A44', '#722F37', '#3a3a3a'], long: 0.6, cap: 0.2, beanie: 0.3, umb: 0.6, v: [0.85, 1.1], stopR: 0.02, phone: 0.03, pair: 0.25, grey: 0.75, eagles: 0.6 },
  parent: { top: ['#2B2B2B', '#1F2A44', '#6E6E6E', '#722F37', '#4B5320', '#e9e4d6'], bot: ['#111111', '#4A6FA5', '#2B2B2B'], shoe: ['#F2F2F2', '#9a9ea3', '#C8A165'], coat: ['#111111', '#1F2A44', '#4B5320', '#722F37'], beanie: 0.35, cap: 0.15, bag: 0.25, umb: 0.4, v: [1.05, 1.25], pair: 0.65, stopR: 0.015, phone: 0.12, shorts: 0.3, eagles: 1 },
  scrubs: { top: ['#1F2A44', '#8AB6D6', '#008C95', '#3FA9B5', '#6D6E71', '#111111', '#5E1224', '#355E3B'], shoe: ['#F2F2F2', '#111111', '#9a9ea3', '#3FA9B5'], coat: ['#111111', '#1F2A44', '#2B2B2B'], bag: 0.3, sling: 0.3, umb: 0.4, beanie: 0.15, v: [1.35, 1.6], straight: 0.6, phone: 0.15, scrubs: 1 },
  trades: { top: ['#4A4A4A', '#C19A6B', '#8B5A2B', '#2B2B2B', '#1F2A44'], bot: ['#4A6FA5', '#C19A6B', '#3B3B3B', '#8B5A2B'], shoe: ['#C8A165', '#5C4033'], coat: ['#8B5A2B', '#C19A6B', '#2B2B2B'], jacket: 0.9, vest: [0.8, ['#CCFF00', '#FF6A13']], hard: [0.6, ['#FFFFFF', '#FFD100']], beanie: 0.35, umb: 0.05, v: [1.2, 1.4], phone: 0.1, pair: 0.3 },
  courier: { top: ['#111111', '#2F2F2F', '#3C3C3C'], bot: ['#111111', '#2F2F2F', '#3C3C3C'], shoe: ['#111111', '#F2F2F2'], coat: ['#111111', '#2F2F2F'], cube: [0.85, ['#00A19A', '#FF5A00', '#111111', '#b31b1b']], beanie: 0.4, hood: 0.2, umb: 0, v: [1.5, 1.75], stopR: 0.004, straight: 0.7, phone: 0.3 },
  runner: { top: ['#111111', '#2E2E2E', '#FFFFFF', '#39FF14', '#FF2E88', '#FF7F11'], bot: ['#111111', '#2E2E2E'], shoe: ['#39FF14', '#FF2E88', '#FF7F11', '#FFFFFF', '#00AEEF'], coat: ['#FF7F11', '#00AEEF', '#111111', '#39FF14'], thin: 1, cap: 0.3, beanie: 0.3, umb: 0, v: [3.1, 3.5], stopR: 0.002, straight: 0.5, phone: 0, shorts: 0.8, pair: 0.15 },
  tourist: { top: ['#FFFFFF', '#E81828', '#1E4D9B', '#F4D03F', '#A8D5BA', '#004C54', '#FF69B4'], bot: ['#4A6FA5', '#C19A6B', '#2B2B2B', '#e9e4d6'], shoe: ['#F2F2F2', '#9a9ea3'], coat: ['#E81828', '#1E4D9B', '#00AEEF', '#F4D03F', '#111111'], jacket: 0.6, bag: 0.6, cap: 0.35, umb: 0.6, v: [0.95, 1.2], stopR: 0.035, stopT: 2, stopT2: 6, phone: 0.35, pair: 0.5, shorts: 0.6, straight: 0 },
  goingout: { top: ['#000000', '#1A1A1A', '#3D2B1F', '#F5F5F5', '#8B0000', '#C0C0C0'], bot: ['#000000', '#1A1A1A', '#4A6FA5', '#3D2B1F'], shoe: ['#000000', '#F5F5F5', '#3D2B1F'], coat: ['#000000', '#1A1A1A', '#3D2B1F'], jacket: 0.9, sling: 0.4, umb: 0.3, v: [1.15, 1.35], phone: 0.3, pair: 0.45 },
  police: { top: ['#1B2338'], bot: ['#141a2a'], shoe: ['#0b0b0b'], coat: ['#0B0F1A'], jacket: 1, vest: [1, ['#0B0F1A']], beanie: 0.3, umb: 0, v: [1.0, 1.2], stopR: 0.025, stopT: 3, straight: 0.4, phone: 0.05, pair: 0.5, police: 1 },
  kid: { top: ['#E81828', '#1E4D9B', '#F4D03F', '#A8D5BA', '#FF69B4', '#2B2B2B', '#004C54'], bot: ['#4A6FA5', '#111111', '#6E6E6E'], shoe: ['#F2F2F2', '#E81828', '#1E4D9B'], coat: ['#E81828', '#1E4D9B', '#FF69B4', '#F4D03F', '#4B5320'], beanie: 0.5, bag: 0.4, umb: 0, v: [1.05, 1.25], phone: 0 },
};
const R13_SKIN = ['#F6D7C3', '#EBC1A3', '#D9A47F', '#C68A62', '#A86F4C', '#8D5638', '#6F4127', '#4F2E1C', '#3A2216'];
const R13_TONE = {   // continuous ramp, weighted by area (broad census shares, not quotas); clothing never depends on it
  cc: [16, 18, 16, 12, 10, 9, 8, 6, 5], mixed: [10, 12, 13, 13, 13, 12, 11, 9, 7],
  west: [5, 6, 8, 11, 14, 16, 16, 13, 11], kens: [8, 12, 17, 18, 15, 11, 9, 6, 4],
};
const R13_HAIR = ['#17120f', '#17120f', '#2b1d14', '#2b1d14', '#4a3524', '#6b4a2f', '#a8865a', '#7a2f1f'];
const R13_PLACES = [   // lat, lon, radius (m), district type, area for the tone weights; first match wins
  [39.9522, -75.1932, 900, 'uni', 'mixed'], [39.9812, -75.1554, 700, 'uni', 'west'], [39.9566, -75.1899, 450, 'uni', 'mixed'],
  [39.9716, -75.1340, 450, 'night', 'cc'], [39.9637, -75.1420, 450, 'night', 'cc'], [39.9510, -75.1440, 400, 'night', 'cc'],
  [39.9418, -75.1530, 350, 'night', 'mixed'], [39.9290, -75.1640, 350, 'night', 'mixed'], [40.0262, -75.2240, 400, 'night', 'cc'],
  [39.9690, -75.1870, 700, 'park', 'mixed'], [39.9480, -75.1800, 350, 'park', 'mixed'], [39.9460, -75.1410, 300, 'park', 'mixed'],
  [39.9020, -75.1890, 600, 'park', 'mixed'], [40.0480, -75.2120, 900, 'park', 'mixed'],
  [39.9524, -75.1636, 1700, 'dt', 'cc'], [40.0730, -75.2070, 1300, 'row', 'cc'],
  [39.9950, -75.1250, 1200, 'row', 'kens'], [39.9580, -75.2250, 2600, 'row', 'west'], [39.9950, -75.1650, 2400, 'row', 'west'], [40.0350, -75.1750, 2000, 'row', 'west'],
];
const R13_COL = { dt: 0, uni: 1, row: 2, park: 3, night: 4 };
const R13_KINDS = ['coat', 'parka', 'vest', 'hood', 'beanie', 'capTop', 'brim', 'hardhat', 'bag', 'sling', 'cube', 'umbrella', 'ushaft'];
const R13_HEADK = new Set(['hood', 'beanie', 'capTop', 'brim', 'hardhat']);
const R13P = { on: true, ctx: null, ctxT: -1e9, places: null, talkT: 0, tmp: [0, 0, 0, 0, 0, 0], act: [], season: null, gameDay: null };
const _r13c = new THREE.Color(), _r13H = new THREE.Matrix4(), _r13A = new THREE.Matrix4(), _r13B = new THREE.Matrix4(), _r13E = new THREE.Euler(0, 0, 0, 'YXZ');
const r13Pk = a => a[Math.floor(Math.random() * a.length)];
const r13W = w => { let t = 0; for (const x of w) t += x; let r = Math.random() * t; for (let i = 0; i < w.length; i++) if ((r -= w[i]) <= 0) return i; return w.length - 1; };

function r13PedGeo() {
  const T = THREE, half = Math.PI * 0.5, G = {
    coat: new T.CapsuleGeometry(0.19, 0.4, 3, 10).scale(1.16, 1, 0.84).translate(0, 1.15, 0),            // puffer / jacket
    parka: new T.CapsuleGeometry(0.19, 0.78, 3, 10).scale(1.14, 1, 0.82).translate(0, 0.98, 0),          // knee-length coat
    vest: new T.CapsuleGeometry(0.174, 0.26, 3, 10).scale(1.12, 1, 0.78).translate(0, 1.25, 0),          // hi-vis / police vest carrier
    hood: new T.SphereGeometry(0.134, 12, 9).scale(1, 1.07, 1.1).translate(0, 1.64, 0.012),               // hood up (also hijab)
    beanie: new T.SphereGeometry(0.121, 12, 7, 0, Math.PI * 2, 0, Math.PI * 0.52).scale(1, 1.15, 1.02).translate(0, 1.652, 0.004),
    capTop: new T.SphereGeometry(0.12, 12, 6, 0, Math.PI * 2, 0, half).scale(0.98, 0.85, 1.03).translate(0, 1.656, 0),
    brim: new T.CylinderGeometry(0.112, 0.112, 0.016, 12, 1, false, half, Math.PI).translate(0, 1.66, -0.085),
    hardhat: new T.SphereGeometry(0.135, 12, 6, 0, Math.PI * 2, 0, half).translate(0, 1.665, 0),
    bag: new T.BoxGeometry(0.27, 0.36, 0.13).translate(0, 1.2, 0.19),                                    // backpack
    sling: new T.BoxGeometry(0.2, 0.12, 0.07).translate(0.04, 1.17, -0.15),                              // chest sling / mini bag
    cube: new T.BoxGeometry(0.4, 0.4, 0.34).translate(0, 1.27, 0.29),                                    // insulated delivery bag
    umbrella: new T.ConeGeometry(0.56, 0.2, 12, 1, true).translate(0.17, 2.12, -0.28),
    ushaft: new T.CylinderGeometry(0.012, 0.012, 1.12, 5).translate(0.17, 1.56, -0.28),
  };
  G.umbrella.userData.mat = () => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.55, metalness: 0, side: THREE.DoubleSide });
  return G;
}
function r13Ctx() {
  const now = performance.now(); if (R13P.ctx && now - R13P.ctxT < 4000) return R13P.ctx;
  const D = new Date(), m = D.getMonth(), day = D.getDate(), wd = D.getDay();
  const season = R13P.season || (m === 11 || m <= 1 ? 'winter' : m <= 4 ? 'spring' : m <= 7 ? 'summer' : m === 10 && day >= 15 ? 'winter' : 'autumn');
  const inSeason = m >= 8 || m <= 1;
  R13P.ctx = { season, inSeason, eagles: R13P.gameDay ?? (inSeason && wd === 0), phillies: m >= 3 && m <= 9, late: wd >= 4 && wd <= 6, tod: timeId };
  R13P.ctxT = now; return R13P.ctx;
}
function r13Place(x, z) {
  if (!R13P.places) R13P.places = R13_PLACES.map(([la, lo, r, t, a]) => { const [px, pz] = llx(la, lo); return [px, pz, r * r, t, a]; });
  for (const [px, pz, r2, t, a] of R13P.places) { const dx = x - px, dz = z - pz; if (dx * dx + dz * dz < r2) return [t, a]; }
  return ['row', 'mixed'];
}
function r13Pick(type, c) {
  const col = R13_COL[type] ?? 2, tm = R13_TOD[c.tod] || {};
  return R13_ARCH[r13W(R13_ARCH.map(a => a[1][col] * (c.season === 'winter' ? a[2] : c.season === 'summer' ? a[3] : 1) * (tm[a[0]] ?? 1) * (a[0] === 'goingout' && c.tod === 'night' && !c.late ? 0.4 : 1)))][0];
}
function r13Paint(p, cl) {   // write this ped's colours into the instanced meshes
  const im = PED.im, i = p.i;
  if (!im || i === undefined) return;
  const set = (k, j, hex) => { if (im[k]) { im[k].setColorAt(j, _r13c.set(hex)); im[k].instanceColor.needsUpdate = true; } };
  set('torso', i, cl.top); set('head', i, cl.skin); set('hair', i, cl.hair);
  for (const j of [0, 1]) { set('thigh', 2 * i + j, cl.bot); set('shin', 2 * i + j, cl.shorts ? cl.skin : cl.bot); set('shoe', 2 * i + j, cl.shoe); set('arm', 2 * i + j, cl.arm); }
  for (const k of R13_KINDS) set(k, i, cl[k] || '#000000');
}
function r13Dress(p, force) {
  if (!R13P.on) return;
  const c = r13Ctx(), R = Math.random, [type, area] = r13Place(p.x, p.z), a = force || r13Pick(type, c), L = R13_LOOK[a] || R13_LOOK.street;
  const winter = c.season === 'winter', summer = c.season === 'summer', mild = !winter && !summer;
  const coatP = winter ? 0.88 : c.season === 'autumn' ? 0.35 : c.season === 'spring' ? 0.2 : 0.02;
  const cl = { skin: R13_SKIN[r13W(R13_TONE[area] || R13_TONE.mixed)], hair: R() < (L.grey || 0.04) ? r13Pk(['#8a8a8a', '#b9b9b9', '#d8d8d8']) : r13Pk(R13_HAIR) };
  const W = {}; for (const k of R13_KINDS) W[k] = 0;
  cl.top = r13Pk(L.top); cl.bot = L.scrubs ? cl.top : r13Pk(L.bot || L.top); cl.shoe = r13Pk(L.shoe);
  if (winter && L.timbs && R() < L.timbs) cl.shoe = '#C8A165';
  cl.shorts = !L.scrubs && !L.police && R() < (L.shorts || 0.1) * (summer ? 1 : mild ? 0.15 : 0);
  const shortSleeve = L.scrubs ? R() > (winter ? 0.6 : 0.2) : summer && R() < 0.7;
  // outerwear
  let coat = null;
  if (L.police) { if (winter && R() < 0.6) coat = 'coat'; }
  else if (L.thin) { if (!summer && R() < (winter ? 0.6 : 0.25)) coat = 'coat'; }
  else if (R() < coatP * (L === R13_LOOK.goingout && !summer ? 1.4 : 1)) coat = R() < (L.long || 0) * (winter ? 1 : 0.5) ? 'parka' : 'coat';
  if (coat) { W[coat] = 1; cl[coat] = r13Pk(L.coat || L.top); p.cS = L.thin ? 0.92 : R() < (L.jacket || (winter ? 0.12 : 0.6)) ? 0.94 : 1; }
  cl.arm = coat ? cl[coat] : shortSleeve ? cl.skin : L.scrubs ? '#FFFFFF' : cl.top;
  if (L.scrubs && !coat && !shortSleeve) cl.arm = '#FFFFFF';   // long-sleeve undershirt
  // the Birds (and the Phils)
  const eg = (L.eagles || 0) * (c.eagles ? 0.4 : c.inSeason ? 0.12 : 0.04);
  const birds = R() < eg, green = R() < 0.25 ? '#00843D' : '#004C54';
  if (birds) { cl.top = green; if (coat) cl[coat] = R() < 0.4 ? green : '#0D0D0D'; if (!coat && R() < 0.5) cl.arm = shortSleeve ? cl.skin : green; }
  // head
  const hs = winter ? 1 : c.season === 'autumn' ? 0.45 : c.season === 'spring' ? 0.2 : 0, cs = summer ? 1.3 : winter ? 0.6 : 1;
  p.hij = !L.police && a !== 'kid' && R() < 0.03;
  if (p.hij) { W.hood = 1; cl.hood = r13Pk(['#1F2A44', '#111111', '#722F37', '#8B7D6B', '#E6C8D6', '#556B2F', '#F2EBDD']); }
  else if (L.hard && R() < L.hard[0]) { W.hardhat = 1; cl.hardhat = r13Pk(L.hard[1]); }
  else if (R() < (L.beanie || 0) * hs) { W.beanie = 1; cl.beanie = birds ? green : r13Pk(['#0D0D0D', '#2B2B2B', '#1F2A44', '#6E6E6E', '#4B5320', '#722F37', '#C8A165', '#B5835A', '#A0522D']); p.beS = L.short && R() < L.short ? 0.72 : 1; }
  else if (R() < (L.cap || 0) * cs) { W.capTop = W.brim = 1; cl.capTop = cl.brim = birds ? green : c.phillies && R() < 0.4 ? '#E81828' : r13Pk(['#0D0D0D', '#1F2A44', '#002D72', '#F2F2F2', '#6E6E6E', '#E81828', '#4B5320']); }
  p.hoodUp = p.hij || !W.hardhat && !W.capTop && R() < (L.hood || 0.08) * (winter ? 1 : 0.3);
  p.hoodRain = !p.hij && !W.hardhat && R() < 0.4;
  if (p.hoodUp || p.hoodRain) cl.hood = cl.hood || (coat ? cl[coat] : cl.top);
  // carried
  if (L.cube && R() < L.cube[0]) { W.cube = 1; cl.cube = r13Pk(L.cube[1]); }
  else if (R() < (L.bag || 0)) { W.bag = 1; cl.bag = r13Pk(['#111111', '#2B2B2B', '#1F2A44', '#4B5320', '#6E6E6E', '#722F37']); }
  else if (R() < (L.sling || 0)) { W.sling = 1; cl.sling = r13Pk(['#111111', '#2B2B2B', '#3D2B1F', '#C0C0C0', '#6E6E6E']); }
  if (L.vest && R() < L.vest[0]) { W.vest = 1; cl.vest = r13Pk(L.vest[1]); }
  if (L.police && R() < 0.15) cl.top = '#FFFFFF';   // supervisors
  if (a === 'courier' && R() < 0.15) { cl.top = cl.bot = '#351C15'; cl.shorts = true; cl.arm = coat ? cl[coat] : cl.skin; }
  p.umb = R() < (L.umb ?? 0.25); cl.umbrella = R() < 0.7 ? '#121214' : R() < 0.5 ? '#1F2A44' : R() < 0.5 ? '#dfe6ea' : r13Pk(['#b31b1b', '#F4D03F', '#1E4D9B']); cl.ushaft = '#1a1a1a';
  // body and habits
  const kid = a === 'kid';
  p.h = kid ? 0.62 + R() * 0.18 : a === 'older' ? 0.92 + R() * 0.08 : 0.92 + R() * 0.15;
  p.bw = kid ? 0.9 + R() * 0.08 : 0.92 + Math.pow(R(), 1.6) * 0.24;
  p.st = 0.9 + R() * 0.2;
  p.v0 = (L.v[0] + R() * (L.v[1] - L.v[0])); if (p.lead) p.v0 = p.lead.v0;
  p.phone = R() < (L.phone ?? 0.12); p.phoneWalk = p.phone && R() < 0.3; if (p.phoneWalk && !p.lead) p.v0 *= 0.85;
  p.v = p.v0; p.stopR = p.lead ? 0 : L.stopR ?? 0.012; p.stopT = L.stopT || 0; p.stopT2 = L.stopT2 || 0; p.straight = L.straight ?? 0.35;
  p.jay = R() < 0.15; p.cur = R() < 0.55; p.wq = R() * 1.2; p.lat0 = p.lead ? clamp((p.lead.lat0 || 0) + (p.lead.lat0 > 0.3 ? -0.62 : 0.62), -0.6, 1.0) : -0.45 + R() * 1.05; p.lat = p.lat0;
  p.arch = a; p.birds = birds; p.wear = W; p.look = 0; p.pitch = 0; p.sigW = false; p.ox = undefined;
  r13Paint(p, cl);
  // company: couples, friends, officers in pairs, parents with kids
  if (!force && !p.lead && p.on && p.rd && PED.im && R() < (L.pair || 0)) {
    const f = PED.list.find(q => !q.on && q !== p && !q.lead);
    if (f) {
      Object.assign(f, { on: true, rd: p.rd, s: clamp(p.s - p.dir * 0.5, 0, p.rd.L), side: p.side, dir: p.dir, x: p.x, z: p.z, y: p.y, yaw: p.yaw, wait: 0, flee: 0, down: 0, kx: 0, kz: 0, cool: 2, lead: p });
      r13Dress(f, a === 'parent' && R() < 0.75 ? 'kid' : a);
    }
  }
}
// ---------- per-frame: what people do
function r13NearCar(x, z) { for (const v of nearbyVehicles(x, z, 22)) if (Math.abs(v.v || 0) > 1.5) return true; return false; }
function r13Signal(p, dt) {   // wait at the corner for the walk signal (same phase as the traffic going your way)
  const rd = p.rd; if (!rd || !rd.sigs || p.down > 0 || p.flee > 0) { p.sigW = false; return; }
  const endS = p.dir > 0 ? rd.L : 0, rem = p.dir > 0 ? rd.L - p.s : p.s;
  for (const sg of rd.sigs) {
    if (Math.abs(sg.s - endS) > 2.5) continue;
    const clear = sg.stop - 4.8, w0 = clear + 0.5 + (p.wq || 0);
    if (rem > w0 + 1.6 || rem < clear - 0.5) continue;
    let go = ST.state[sg.grp] === 0;
    if (!go && p.jay && !r13NearCar(p.x, p.z)) go = true;   // Philly: a few go anyway when the street is clear
    if (go) { if (p.sigW) { p.react -= dt; if (p.react > 0) { p.wait = Math.max(p.wait, 0.05); return; } } p.sigW = false; return; }
    if (rem <= w0 + 0.15) { p.wait = Math.max(p.wait, 0.2); if (!p.sigW) p.react = 0.25 + Math.random() * 0.9; p.sigW = true; }
    return;
  }
}
function r13PedsPre(dt) {
  if (!R13P.on || !PED.im) return;
  for (const p of PED.list) {
    if (!p.on) { if (p.lead) p.lead = null; continue; }
    if (p.lead) { if (!p.lead.on) p.lead = null; else if (p.lead.wait > p.wait && !p.sigW) p.wait = p.lead.wait; }   // stop when your company stops
    r13Signal(p, dt);
  }
}
function r13PedsPost(dt) {
  if (!R13P.on || !PED.im) return;
  const A = R13P.act; A.length = 0; const idt = 1 / Math.max(dt, 1e-3);
  for (const p of PED.list) if (p.on && p.down <= 0) { if (p.ox === undefined) { p.ox = p.x; p.oz = p.z; } p.vx = (p.x - p.ox) * idt; p.vz = (p.z - p.oz) * idt; p.ox = p.x; p.oz = p.z; A.push(p); }
  const walk = P.mode === 'walk', me = walk ? { x: P.pos.x, z: P.pos.z, vx: FOOT.vx, vz: FOOT.vz, i: -1 } : null, now = performance.now() / 1000;
  for (const p of A) {
    if (!p.rd) continue;
    const rp = rcRoadPoint(p.rd, clamp(p.s, 0, p.rd.L), R13P.tmp), nx = -rp[3] * p.side, nz = rp[2] * p.side;   // +lat: away from the kerb
    let dodge = 0;
    const avoid = (o, k) => {   // predictive: where will we be at the closest approach? step aside to widen it
      const dx = p.x - o.x, dz = p.z - o.z; if (dx * dx + dz * dz > 49) return;
      const rvx = p.vx - o.vx, rvz = p.vz - o.vz, tc = clamp(-(dx * rvx + dz * rvz) / (rvx * rvx + rvz * rvz + 0.01), 0, 2.2);
      const fx = dx + rvx * tc, fz = dz + rvz * tc, fd = Math.hypot(fx, fz), safe = 0.85;
      if (fd < safe) { const side = Math.sign(fx * nx + fz * nz) || (p.i < o.i ? 1 : -1); dodge += side * (1 - fd / safe) * (1 - tc / 2.6) * k * 0.9; }
    };
    for (const o of A) if (o !== p && o !== p.lead && o.lead !== p) avoid(o, 1);
    if (me) avoid(me, FOOT.sprint ? 1.8 : 1.2);
    p.lat += (clamp((p.lat0 || 0) + dodge, -0.75, 1.15) - (p.lat || 0)) * Math.min(1, dt * 2.5);
    // eyes: glance at you when you come close in front of them; phones pull heads down
    let lookT = 0;
    if (me && p.cur) { const dx = me.x - p.x, dz = me.z - p.z, d2 = dx * dx + dz * dz; if (d2 < 42) { const ang = r5Ang(Math.atan2(-dx, -dz) - p.yaw); if (Math.abs(ang) < 1.4) lookT = clamp(ang, -1.1, 1.1); } }
    const pitchT = p.phone && (p.wait > 0 || p.phoneWalk) && !lookT ? 0.5 : 0;
    p.look += (lookT - p.look) * Math.min(1, dt * 5); p.pitch += (pitchT - p.pitch) * Math.min(1, dt * 4);
    // a word as you pass
    if (me && now > R13P.talkT) {
      const d = Math.hypot(me.x - p.x, me.z - p.z);
      if (d < 1.3) {
        R13P.talkT = now + 18 + Math.random() * 20;
        if (Math.random() < 0.45) toast(r13Pk(p.birds ? ['Go Birds!', 'Go Birds!', 'E-A-G-L-E-S!'] : Math.hypot(FOOT.vx, FOOT.vz) > 5 ? ['Yo, watch it!', 'Slow down!', 'Easy!'] : ['Excuse me.', 'You good?', 'My bad.', "How you doin'?", 'Hey.']));
      }
    }
  }
}
function r13PedMats(p, n, mB, im) {
  if (!R13P.on || !p.wear) return;
  const look = p.look || 0, pitch = p.pitch || 0;
  if (Math.abs(look) > 0.005 || pitch > 0.005) {   // head (and everything on it) turns about the neck
    _r13A.makeTranslation(0, 1.52, 0).multiply(_r13B.makeRotationFromEuler(_r13E.set(pitch, look, 0))).multiply(_r13B.makeTranslation(0, -1.52, 0));
    _r13H.multiplyMatrices(mB, _r13A); im.head.setMatrixAt(n, _r13H); im.hair.setMatrixAt(n, _r13H);
  } else _r13H.copy(mB);
  const rain = RAIN.on, W = p.wear, umb = rain && p.umb && p.down <= 0, hood = W.hood || p.hoodUp || rain && p.hoodRain && !umb;
  for (const k of R13_KINDS) {
    const m = im[k]; if (!m) continue;
    let on = W[k];
    if (k === 'hood') on = hood; else if (k === 'umbrella' || k === 'ushaft') on = umb; else if ((k === 'capTop' || k === 'brim' || k === 'beanie') && hood && !W.capTop) on = on && !hood;
    if (!on) { m.setMatrixAt(n, _hide); continue; }
    if (R13_HEADK.has(k)) {
      if (k === 'beanie' && p.beS && p.beS !== 1) { _r13A.makeTranslation(0, 1.6, 0).multiply(_r13B.makeScale(1, p.beS, 1)).multiply(_r13B.makeTranslation(0, -1.6, 0)); _r13A.premultiply(_r13H); m.setMatrixAt(n, _r13A); }
      else m.setMatrixAt(n, _r13H);
    } else if ((k === 'coat' || k === 'parka') && p.cS && p.cS !== 1) {
      const cy = k === 'coat' ? 1.15 : 0.98; _r13A.makeTranslation(0, cy, 0).multiply(_r13B.makeScale(p.cS, 1, p.cS)).multiply(_r13B.makeTranslation(0, -cy, 0)); _r13A.premultiply(mB); m.setMatrixAt(n, _r13A);
    } else if (k === 'vest' && (W.coat || W.parka)) {
      _r13A.makeTranslation(0, 1.25, 0).multiply(_r13B.makeScale(1.2, 1, 1.22)).multiply(_r13B.makeTranslation(0, -1.25, 0)); _r13A.premultiply(mB); m.setMatrixAt(n, _r13A);
    } else m.setMatrixAt(n, mB);
  }
  if (umb) {   // hold the umbrella: right arm up and forward
    _r13A.makeRotationZ(-0.15).multiply(_r13B.makeRotationX(0.55)); _r13A.setPosition(0.235, 1.44, 0); _r13B.multiplyMatrices(mB, _r13A); im.arm.setMatrixAt(2 * n + 1, _r13B);
  }
}
// lateral line on the sidewalk: each ped keeps their own, and steps aside from it
{ const _pp0 = r5PedPath; r5PedPath = function (p, s, out) { _pp0(p, s, out); const l = R13P.on ? p.lat || 0 : 0; if (l) { out[0] -= PED.rp[3] * l * p.side; out[1] += PED.rp[2] * l * p.side; } return out; }; }
// at a corner: company follows the leader; commuters and others with somewhere to be carry straight on
{ const _n = r5PedNext; r5PedNext = function (p) {
  const L = p.lead;
  if (L && L.on && L.rd && !L.rd.dead) { if (L.rd !== p.rd || L.dir !== p.dir) { p.rd = L.rd; p.dir = L.dir; p.side = L.side; p.s = clamp(L.s - L.dir * 0.6, 0, L.rd.L); return; } }
  else p.lead = null;
  if (!R13P.on || !(p.straight > 0) || Math.random() > p.straight) return _n(p);
  const rd = p.rd, end = p.dir > 0, key = end ? rd.k1 : rd.k0, P2 = rd.P, n2 = rd.n;
  const ex = end ? P2[2 * n2 - 2] : P2[0], ez = end ? P2[2 * n2 - 1] : P2[1];
  let hx = end ? ex - P2[2 * n2 - 4] : ex - P2[2], hz = end ? ez - P2[2 * n2 - 3] : ez - P2[3]; const hl = Math.hypot(hx, hz) || 1; hx /= hl; hz /= hl;
  let best = null, bd = 0.8, bf = 1;
  for (const r of RC.ends.get(key) || []) {
    if (r === rd || r.dead || r.cls < 1 || r.cls > 3 || r.L <= 12) continue;
    const d0 = Math.hypot(r.P[0] - ex, r.P[1] - ez), d1 = Math.hypot(r.P[2 * r.n - 2] - ex, r.P[2 * r.n - 1] - ez), fw = d0 <= d1;
    const ox = fw ? r.P[2] - r.P[0] : r.P[2 * r.n - 4] - r.P[2 * r.n - 2], oz = fw ? r.P[3] - r.P[1] : r.P[2 * r.n - 3] - r.P[2 * r.n - 1], ol = Math.hypot(ox, oz) || 1, dot = (ox * hx + oz * hz) / ol;
    if (dot > bd) { bd = dot; best = r; bf = fw ? 1 : -1; }
  }
  if (!best) return _n(p);
  p.rd = best; p.dir = bf; p.s = bf > 0 ? Math.min(best.L, rd.w / 2 + 2) : Math.max(0, best.L - rd.w / 2 - 2);
  let bs = 1, bdd = 1e9; for (const sd of [-1, 1]) { p.side = sd; const [x, z] = r5PedPath(p, p.s, _pp), d = Math.hypot(x - p.x, z - p.z); if (d < bdd) { bdd = d; bs = sd; } } p.side = bs;
}; }
{ const _f = r5Peds; r5Peds = function (dt, t) { r13PedsPre(dt); _f(dt, t); r13PedsPost(dt); }; }

// ---------- QA hooks
window.__r13 = {
  R13, R13P, PED: () => PED, P, FOOT, keys, rigs, ST, RAIN, setRain: on => { RAIN.on = on; }, pump: ms => rcPump(ms),
  step(sec, input) { if (input) Object.assign(keys, input); const n = Math.round(sec * 60); for (let i = 0; i < n; i++) { simT += 1 / 60; updateTraffic(1 / 60, simT); updatePlayer(1 / 60); r5Peds(1 / 60, simT); updateRig(1 / 60); updateCamera(1 / 60, simT); } if (input) for (const k in input) keys[k] = false; },
  soles() { const u = rigs.walk.person.userData; rigs.walk.person.updateMatrixWorld(true); return [u.L, u.R].map(L => { const v = L.kn.localToWorld(new V3(0, -R13.L2, 0)); return [v.x, v.y, v.z, groundAt(v.x, v.z, P.pos.y + 0.6)]; }); },
  census() { const o = {}; for (const p of PED.list) if (p.on) o[p.arch] = (o[p.arch] || 0) + 1; return o; },
  redress() { for (const p of PED.list) if (p.on && !p.lead) r13Dress(p); },
};
