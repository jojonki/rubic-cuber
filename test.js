// node test.js — 全手順が「下2段を崩さず」「そのSTEPの目的を達成する」ことを確認する
const assert = require('node:assert');
require('./cube.js'); require('./algs.js'); require('./fingers.js');
require('./vendor/hand-mesh.js'); require('./hand-rig.js'); require('./hand-poses.js');
const { parse, invert, solved, apply, isSolved } = Cube;
const at = (s, p, n) => s.find(k => String(k.pos) === String(p) && String(k.n) === String(n)).color;
const start = id => apply(solved(), invert(parse(Algs.algOf(Algs.PATTERNS.find(p => p.id === id)))));
const Y = 'yellow', U = [0, 1, 0], F = [0, 0, 1], Bk = [0, 0, -1], R = [1, 0, 0], L = [-1, 0, 0];

for (const p of Algs.PATTERNS) {
  const s = start(p.id);
  assert(!isSolved(s), p.id);
  assert(isSolved(apply(s, parse(Algs.algOf(p)))), p.id);
  for (const k of s) if (k.home[1] < 1) assert.deepEqual([k.pos, k.n], [k.home, k.homeN], p.id + ': 下2段が崩れる');
  const top = s.filter(k => k.n[1] === 1);
  const edges = top.filter(k => k.pos[0] * k.pos[2] === 0);
  const edgesUp = edges.filter(k => k.color === Y).length;
  const cornersUp = top.filter(k => k.pos[0] * k.pos[2] !== 0 && k.color === Y).length;
  if (p.step === 1) assert(edgesUp < 5, p.id);
  if (p.step === 2) {
    assert.equal(edgesUp, 5, p.id);
    assert.equal(cornersUp, { '黄色い角が1つ': 1, '黄色い角が2つ': 2, '黄色い角がない': 0 }[p.group], p.id);
  }
  if (p.step >= 3) assert(top.every(k => k.color === Y), p.id);
  if (p.step === 4) for (const k of s) if (k.home[0] * k.home[2] !== 0) assert.deepEqual(k.pos, k.home, p.id);
  for (const c of p.chunks) if (c.t) {
    const t = Algs.TRIGGERS.find(t => t.id === c.t);
    assert.equal(c.m.toUpperCase(), t.alg.toUpperCase(), p.id + ': トリガー名と手順が不一致');
  }
}

// 「持ち方」の文章と図の向きが一致していること
const checks = {
  line: [[[-1, 1, 0], U, Y], [[1, 1, 0], U, Y]],
  'l-shape': [[[1, 1, 0], U, Y], [[0, 1, 1], U, Y]],
  sune: [[[-1, 1, 1], U, Y], [[1, 1, 1], F, Y]],
  antisune: [[[1, 1, -1], U, Y], [[-1, 1, 1], F, Y]],
  headlights: [[[-1, 1, -1], U, Y], [[1, 1, -1], U, Y], [[-1, 1, 1], F, Y], [[1, 1, 1], F, Y]],
  't-shape': [[[1, 1, -1], U, Y], [[1, 1, 1], U, Y], [[-1, 1, 1], F, Y]],
  bowtie: [[[-1, 1, -1], U, Y], [[1, 1, 1], U, Y], [[-1, 1, 1], F, Y]],
  'h-shape': [[[-1, 1, 1], F, Y], [[1, 1, 1], F, Y], [[-1, 1, -1], Bk, Y], [[1, 1, -1], Bk, Y]],
  pi: [[[-1, 1, -1], L, Y], [[-1, 1, 1], L, Y]],
};
for (const [id, list] of Object.entries(checks)) for (const [p, n, c] of list) assert.equal(at(start(id), p, n), c, id);
const same = (id, a, b) => assert.equal(at(start(id), ...a), at(start(id), ...b), id);
same('t-perm', [[-1, 1, -1], L], [[-1, 1, 1], L]);
for (const id of ['ua', 'ub']) same(id, [[0, 1, -1], Bk], [[1, 1, -1], Bk]);
same('ua', [[0, 1, 1], F], [[1, 1, 1], R]);
same('ub', [[0, 1, 1], F], [[-1, 1, 1], L]);
same('z-perm', [[0, 1, 1], F], [[-1, 1, 1], L]);
same('h-perm', [[0, 1, 1], F], [[1, 1, -1], Bk]);
// y-perm: ヘッドライトなし
for (const [n, a, b] of [[F, [-1, 1, 1], [1, 1, 1]], [Bk, [-1, 1, -1], [1, 1, -1]], [L, [-1, 1, -1], [-1, 1, 1]], [R, [1, 1, -1], [1, 1, 1]]])
  assert.notEqual(at(start('y-perm'), a, n), at(start('y-perm'), b, n));

assert(isSolved(apply(solved(), parse(Array(6).fill("R U R' U'").join(' ')))));
assert(isSolved(apply(solved(), parse("R U R' U' U R U' R'"))));
// 指使い: 全手順に無理のない計画があり、押す指は動く層に外側から力をかけられる位置にあること
const singles = Object.keys(Algs.MOVE_TEXT).flatMap(f => [f, f + "'"]);
for (const alg of [...Algs.PATTERNS.map(Algs.algOf), ...Algs.TRIGGERS.map(t => t.alg), ...singles, 'R2']) {
  const moves = parse(alg), plan = Fingers.plan(moves);
  assert(plan, alg + ': 指使いが決まらない');
  assert.deepEqual(apply(solved(), plan.map(p => p.move)), apply(solved(), moves), alg);
  plan.forEach((p, i) => {
    if (i && !p.regrip) assert.equal(p.w, plan[i - 1].w2, alg);
    assert(p.wrist || p.by.length, alg);
    for (const b of p.by) {
      assert(p.move.layers.includes(Math.round(b.tip[p.move.axis] * .99)), `${alg}: ${p.move.name} の指が動く層にない`);
      const later = Cube.rotate(b.tip, p.move.axis, p.move.dir * 1e-3);
      assert(later.reduce((s, v, k) => s - (v - b.tip[k]) * b.n[k], 0) >= 0, `${alg}: ${p.move.name} は押す向きが逆`);
    }
  });
}
// 手の姿勢: 全場面ぶんがあり、関節が可動域の中で、動きの途中で指が飛ばないこと
const { LIMITS, SLOT, FINGERS, solve, pad } = HandRig;
for (const [key, p] of Object.entries(HandPoses)) for (const f of ['thumb', ...FINGERS])
  (f === 'thumb' ? LIMITS.thumb : LIMITS.finger).forEach(([lo, hi], i) => assert(p[SLOT[f] + i] >= lo - .1 && p[SLOT[f] + i] <= hi + .1, `${key}: ${f} が可動域を超える`));
for (const alg of [...Algs.PATTERNS.map(Algs.algOf), ...Algs.TRIGGERS.map(t => t.alg), ...singles, 'R2']) {
  const plan = Fingers.plan(parse(alg));
  const tips = h => ['L', 'R'].flatMap(s => { const J = solve(h[s].pose); return ['thumb', ...FINGERS].map(f => pad(J, f).p); });
  const smooth = (at, N, where) => { let a = tips(at(0)); for (let i = 1; i <= N; i++) { const b = tips(at(i / N)); b.forEach((p, k) => assert(Math.hypot(...p.map((v, q) => v - a[k][q])) < .35, `${alg} ${where}: 指が飛ぶ`)); a = b; } };
  plan.forEach((p, i) => {
    for (const hand of ['L', 'R']) if (p.wrist !== hand) for (const [k] of Fingers.handKeys(p, hand)) assert(HandPoses[k], `姿勢がない: ${k}（npm run hands で作り直す）`);
    smooth(e => Fingers.hands(p, e), 60, p.move.name);
    const next = plan[i + 1];
    if (next) smooth(t => Fingers.mixHands(Fingers.hands(p, 1), Fingers.hands(next, 0), t), 60, p.move.name + '→' + next.move.name);
  });
}
// 基本の持ち方では、支える指の腹が面から0.1マス(2mm)以内にあること
for (const f of Fingers.grip()) if (f.finger !== 'pinky') {
  const p = pad(solve(HandPoses['grip' + f.hand]), f.finger).p; if (f.hand === 'L') p[0] *= -1;
  assert(Math.hypot(...p.map((v, i) => v - f.tip[i])) < .1, `${f.hand}${f.finger} が面から離れている`);
}
const sune = Fingers.plan(parse("R U R' U R U2 R'"));
assert.deepEqual(sune.map(p => p.w), [0, 1, 1, 0, 0, 1, 1]); // 右手は手前と奥を持って始め、持ちかえない
assert.deepEqual(sune.filter(p => p.by.length).map(p => p.by.map(b => b.hand + b.finger).join()), ['Lindex', 'Rindex', 'Lindex,Lmiddle']);
assert.equal(sune[5].move.dir, 1); // U2 は左の指で引く向き
// 解説動画で確かめた指使い（右手の向き / 上・横の段を回す指）
for (const [alg, w, by] of [
  ["R U2 R' U' R U' R'", [0, 1, 1, 0, 0, 1, 1], ['Lindex,Lmiddle', 'Lindex', 'Lindex']],
  ["r U R' U' r' F R F'", [-1, 0, 0, -1, 0, -1, -1, 0], ['Rindex', 'Lindex', 'Rindex', 'Rthumb']],
  ["R U2 R2 U' R2 U' R2 U2 R", [0, 1, 1, -1, -1, 1, 1, -1, -1], ['Lindex,Lmiddle', 'Lindex', 'Lindex', 'Lindex,Lmiddle']],
  ["R2 D R' U2 R D' R' U2 R'", [-1, 1, 1, 0, 0, 1, 1, 0, 0], ['Lring', 'Rindex,Rmiddle', 'Lring', 'Rindex,Rmiddle']],
  ["M2 U' M U2 M' U' M2", [0, 0, 0, 0, 0, 0, 0], ['Lring,Lmiddle', 'Rindex', 'Lmiddle', 'Rindex,Rmiddle', 'Lring', 'Rindex', 'Lring,Lmiddle']],
]) {
  const p = Fingers.plan(parse(alg));
  assert.deepEqual(p.map(s => s.w), w, alg);
  assert.deepEqual(p.filter(s => s.by.length).map(s => s.by.map(b => b.hand + b.finger).join()), by, alg);
}
require('./test-train.js');
console.log(`OK: ${Algs.PATTERNS.length}パターン`);
