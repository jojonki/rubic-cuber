// 手順に出てくるすべての手の姿勢を解いて hand-poses.js に書き出す: node tools/solve-hands.mjs
// 末尾に 3 か 2 を付けると、3×3 か 2×2 の分だけを解き直す（もう片方は今の hand-poses.js のまま）
// 可動域の中だけを探し、(1) 指の腹が接点に当たる (2) キューブにめり込まない (3) 無理のない角度、を満たす姿勢を求める。
import fs from 'node:fs';
for (const f of ['cube', 'algs', 'train', 'fingers', 'vendor/hand-mesh', 'hand-rig']) await import(`../${f}.js`);
const { solve, pad, spin, chain, FINGERS, LIMITS, NEUTRAL, SLOT, SIZE } = HandRig;
const ALL = ['thumb', ...FINGERS];
const lo = [], hi = [], mid = [];
for (const f of ALL) (f === 'thumb' ? LIMITS.thumb : LIMITS.finger).forEach(([a, b], i) => { const k = SLOT[f] + i; lo[k] = a; hi[k] = b; mid[k] = (f === 'thumb' ? NEUTRAL.thumb : NEUTRAL.finger)[i]; });
const RADII = { thumb: [.62, .5, .42, .36], finger: [.42, .4, .36, .33, .3] };

const slab = (p, axis, lo, hi) => { const d = p.map((v, i) => i === axis ? Math.max(lo - v, v - hi) : Math.abs(v) - 1.5), o = d.map(v => Math.max(v, 0)); return Math.hypot(...o) + Math.min(0, Math.max(...d)); };
// キューブの表面までの距離。turn があれば、その層だけ途中まで回った形で測る
const cubeDist = (p, t) => {
  if (!t || !t.angle) return slab(p, 0, -1.5, 1.5);
  const parts = [slab(Cube.rotate(p, t.axis, -t.angle), t.axis, t.lo, t.hi)];
  if (t.lo > -1.4) parts.push(slab(p, t.axis, -1.5, t.lo));
  if (t.hi < 1.4) parts.push(slab(p, t.axis, t.hi, 1.5));
  return Math.min(...parts);
};
// 回っている層は角が半径2.12まで張り出す
const sweepDist = (p, s) => {
  const r = Math.hypot(...p.filter((_, i) => i !== s.axis)) - 2.13, h = Math.max(s.lo - p[s.axis], p[s.axis] - s.hi);
  return Math.min(Math.max(r, h), 0) + Math.hypot(Math.max(r, 0), Math.max(h, 0));
};

function residuals(x, job) {
  const J = solve(x), out = [];
  for (const [f, t] of Object.entries(job.touch)) {
    const c = pad(J, f, t.nail);
    for (let i = 0; i < 3; i++) out.push((c.p[i] - t.p[i]) * t.w);
    out.push(Math.max(0, .8 - c.n.reduce((s, v, i) => s - v * t.n[i], 0)) * (t.a ?? 1.6));
  }
  const body = {};
  for (const f of ALL) {
    const c = chain(f), R = RADII[f === 'thumb' ? 'thumb' : 'finger'];
    body[f] = c.map((n, i) => ({ p: J[n].p, r: R[i] }));
    for (let i = 0; i < c.length; i++) {
      const pts = [body[f][i]];
      if (i) for (const t of [.33, .67]) pts.push({ p: J[c[i - 1]].p.map((v, k) => v + (J[c[i]].p[k] - v) * t), r: R[i - 1] + (R[i] - R[i - 1]) * t });
      for (const q of pts) {
        out.push(Math.max(0, q.r - cubeDist(q.p, job.turn)) * 9);
        if (job.sweep && f !== job.pusher) out.push(Math.max(0, q.r * .8 - sweepDist(q.p, job.sweep)) * 4);
      }
    }
  }
  for (let i = 0; i < 3; i++) for (const k of [2, 3, 4]) { // となりの指と重ならない
    const a = body[FINGERS[i]][k], b = body[FINGERS[i + 1]][k];
    out.push(Math.max(0, (a.r + b.r) * .92 - Math.hypot(...a.p.map((v, j) => v - b.p[j]))) * 5);
  }
  for (const f of FINGERS) for (const k of [2, 3]) { // 親指とほかの指
    const a = body.thumb[3], b = body[f][k + 1];
    out.push(Math.max(0, (a.r + b.r) * .9 - Math.hypot(...a.p.map((v, j) => v - b.p[j]))) * 5);
  }
  const from = job.from;
  for (let k = 0; k < SIZE; k++) {
    if (k < 3) out.push((x[k] - from[k]) * job.wristPos);
    else if (k < 6) out.push((x[k] - from[k]) * job.wristRot);
    else { out.push((x[k] - mid[k]) / (hi[k] - lo[k]) * .55); if (job.stay) out.push((x[k] - from[k]) / 60 * job.stay); }
  }
  for (const f of FINGERS) out.push((x[SLOT[f] + 3] - x[SLOT[f] + 2] * .62) / 60 * 1.5); // 第1関節は第2関節につられて曲がる
  out.push((x[SLOT.pinky] - x[SLOT.ring]) / 60, (x[SLOT.pinky + 2] - x[SLOT.ring + 2]) / 60); // 小指は薬指につられる
  return out;
}
function optimize(x0, job, rounds = 120) {
  const clamp = x => x.map((v, k) => k < 6 ? v : Math.min(hi[k], Math.max(lo[k], v)));
  let x = clamp(x0), r = residuals(x, job), cost = r.reduce((s, v) => s + v * v, 0), lam = .1;
  for (let it = 0; it < rounds; it++) {
    const cols = x.map((v, k) => { const h = k < 6 ? 1e-4 : 1e-2, y = x.slice(); y[k] += h; return residuals(y, job).map((q, i) => (q - r[i]) / h); });
    const A = cols.map(a => cols.map(b => a.reduce((s, v, i) => s + v * b[i], 0))), g = cols.map(a => a.reduce((s, v, i) => s + v * r[i], 0));
    let ok = false;
    for (let tries = 0; tries < 8 && !ok; tries++) {
      const M = A.map((row, i) => [...row.map((v, k) => i === k ? v * (1 + lam) + 1e-9 : v), -g[i]]);
      for (let i = 0; i < SIZE; i++) for (let k = i + 1; k < SIZE; k++) { const f = M[k][i] / M[i][i]; for (let c = i; c <= SIZE; c++) M[k][c] -= f * M[i][c]; }
      const d = new Array(SIZE); for (let i = SIZE - 1; i >= 0; i--) { d[i] = M[i][SIZE]; for (let k = i + 1; k < SIZE; k++) d[i] -= M[i][k] * d[k]; d[i] /= M[i][i]; }
      const y = clamp(x.map((v, k) => v + d[k])), r2 = residuals(y, job), c2 = r2.reduce((s, v) => s + v * v, 0);
      if (c2 < cost) { ok = true; const gain = cost - c2; x = y; r = r2; cost = c2; lam = Math.max(1e-5, lam / 4); if (gain < 1e-7) it = rounds; } else lam *= 5;
    }
    if (!ok) break;
  }
  return { x, cost };
}

const flip = v => [-v[0], v[1], v[2]];
// 接点は右手で考える（左手は反転して渡す）
const restOf = size => Fingers.grip(0, 0, size).filter(f => f.hand === 'L').map(f => ({ ...f, tip: flip(f.tip), n: flip(f.n) }));
const W = { thumb: 11, index: 7, middle: 11, ring: 10, pinky: 4 };
const T0 = [2.9, -.6, 1.7]; // 手首の最初の位置
const gripFor = (rest, pinkyWeight) => {
  const touch = Object.fromEntries(rest.map(f => [f.finger, { p: f.tip, n: f.n, w: f.finger === 'pinky' ? pinkyWeight : W[f.finger], a: f.finger === 'pinky' ? .3 : 1.6 }]));
  let best;
  for (const pitch of [0, .25, .5]) for (const yaw of [0, .3]) {
    const x0 = [...T0, pitch, yaw, 0, ...mid.slice(6)];
    const s = optimize(x0, { touch, from: x0, wristPos: .15, wristRot: .5 }, 250);
    if (!best || s.cost < best.cost) best = s;
  }
  return best;
};
const report = (name, s, touch) => {
  const J = solve(s.x), e = Object.entries(touch).filter(([, t]) => t.w > 3).map(([f, t]) => `${f}:${Math.hypot(...pad(J, f, t.nail).p.map((v, i) => v - t.p[i])).toFixed(2)}`);
  console.log(name.padEnd(30), 'cost', s.cost.toFixed(2), e.join(' '));
};
// 手順に出てくる「手ごとの状態」を集めて解く。キーは Fingers.handKeys と共有
const ONLY = +process.argv[2] || 0, SIZES = ONLY ? [ONLY] : [3, 2], poses = {};
if (ONLY) { await import('../hand-poses.js'); for (const [k, x] of Object.entries(HandPoses)) if (k.startsWith('2:') !== (ONLY === 2)) poses[k] = x; }
for (const size of SIZES) {
  const rest = restOf(size), touch = Object.fromEntries(rest.map(f => [f.finger, { p: f.tip, n: f.n, w: W[f.finger] }]));
  for (const [hand, pinky] of [['R', 0], ['L', 4]]) { const s = gripFor(rest, pinky), key = Fingers.gripKey(hand, size); poses[key] = s.x; report(key, s, touch); }
}
const singles = Object.keys(Algs.MOVE_TEXT).flatMap(f => [f, f + "'"]);
const algs = [...Algs.PATTERNS.map(Algs.algOf), ...Algs.TRIGGERS.map(t => t.alg), ...singles, 'R2'].map(a => [a, 3]);
const turns = [...'0xz'].flatMap(a => [...'0xz'].flatMap(b => [...'0xz'].flatMap(c => [...'0xz'].map(d => Train.turnItem(a + b + c + d))))).filter(Boolean); // 形しらべの答え
algs.push(...[...Train.ITEMS.filter(p => Fingers.plan(Cube.parse(Train.algOf(p)), 2)), ...turns].map(p => [Train.algOf(p), 2]), ...['R', 'U', 'F'].flatMap(f => [[f, 2], [f + "'", 2]]), ['U2', 2]);
let worst = 0;
for (const [alg, size] of algs.filter(a => SIZES.includes(a[1]))) for (const step of Fingers.plan(Cube.parse(alg), size)) for (const hand of ['L', 'R']) {
  if (step.wrist === hand) continue;
  const w = hand === 'R' ? step.w : step.lw, base = spin(poses[Fingers.gripKey(hand, size)], -w * Math.PI / 2);
  let prev = base;
  for (const [key, e] of Fingers.handKeys(step, hand)) {
    if (poses[key]) { prev = poses[key]; continue; }
    const touch = {}, now = Fingers.pose(step, e).filter(f => f.hand === hand);
    let pusher;
    for (const f of now) {
      const tip = f.tip.map((v, i) => v + f.n[i] * f.up * .55), sgn = v => hand === 'L' ? flip(v) : v;
      if (f.heat > .99) pusher = f.finger;
      touch[f.finger] = { p: sgn(tip), n: sgn(f.n), w: f.heat > .99 || f.firm ? 12 : f.up > .5 ? 2.5 : f.finger === 'pinky' ? 3 : W[f.finger], a: f.up > .5 || f.finger === 'pinky' ? .3 : 1.6, nail: !!f.nail };
    }
    const m = step.move, angle = m.dir * m.times * Math.PI / 2 * e * (hand === 'L' && m.axis !== 0 ? -1 : 1), sweep = { axis: m.axis, ...(size === 2 ? { lo: m.layers[0] > 0 ? 0 : -1.5, hi: m.layers[0] > 0 ? 1.5 : 0 } : { lo: Math.min(...m.layers) - .5, hi: Math.max(...m.layers) + .5 }) };
    if (m.axis === 0 && hand === 'L') [sweep.lo, sweep.hi] = [-sweep.hi, -sweep.lo];
    const job = { touch, from: base, wristPos: 2.2, wristRot: 3, stay: 1, pusher, sweep: e > 0 && e < 1 ? sweep : null, turn: { ...sweep, angle } };
    const a = optimize(prev, job, 80), b = optimize(base, job, 80); let tight = a.cost < b.cost * 1.15 ? a : b;
    const nail = now.find(f => f.nail);
    if (nail) { // つめで押す: 指を深く曲げた形から探す
      const x0 = base.slice(); x0.splice(SLOT[nail.finger], 4, 0, 0, 100, 60);
      const c = optimize(x0, job, 200); if (c.cost < tight.cost) tight = c;
    }
    // 届きにくいときは、実際と同じように手ごと少しずらし、指の腹でなく指先や側面が当たるのも許す
    let s = tight;
    if (tight.cost > 9) {
      const loose = { ...job, wristPos: .7, wristRot: 1, touch: Object.fromEntries(Object.entries(touch).map(([f, t]) => [f, { ...t, a: .3 }])) };
      const c = [prev, base].map(x => optimize(x, loose, 120)).sort((p, q) => p.cost - q.cost)[0];
      if (c.cost < tight.cost * .7) s = c;
    }
    poses[key] = prev = s.x; worst = Math.max(worst, s.cost);
    report(key, s, touch);
  }
}
fs.writeFileSync(new URL('../hand-poses.js', import.meta.url), `// tools/solve-hands.mjs が生成。手で編集しない
(typeof window === 'undefined' ? globalThis : window).HandPoses = {
${Object.entries(poses).map(([k, x]) => `  ${JSON.stringify(k)}: [${x.map((v, i) => +v.toFixed(i < 6 ? 3 : 1)).join(', ')}],`).join('\n')}\n};\n`);
console.log(Object.keys(poses).length, 'poses, worst cost', worst.toFixed(2));
