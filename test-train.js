// トレインキューブ（2×2）の検証。test.js から呼ばれる
const assert = require('node:assert');
require('./train.js');
const { parse, apply } = Cube;
const at = (s, p, n) => s.find(k => String(k.pos) === String(p) && String(k.n) === String(n)).color;
const U = [0, 1, 0], F = [0, 0, 1], B = [0, 0, -1], R = [1, 0, 0], L = [-1, 0, 0];
const FL = [-1, 1, 1], FR = [1, 1, 1], BR = [1, 1, -1], BL = [-1, 1, -1], BLACK = 'yellow'; // 踏切の黒は、3×3 の黄色の位置
const key = s => s.map(k => [k.homeN, k.home, k.pos, k.n].join('|')).sort().join();
const run = (s, alg) => apply(s, parse(alg)), done = key(Train.solved()), item = id => Train.ITEMS.find(p => p.id === id);

// 最後まで通すと必ず完成し、前半の終わりと後半の始まりがつながる
for (const p of Train.ITEMS) {
  const s = Train.startOf(p), rest = (p.after || []).map(c => c.m).join(' ');
  assert.equal(key(run(s, [Train.algOf(p), rest].join(' ').trim())), done, p.id);
  if (p.step >= 2) for (const k of s) if (k.home[1] < 0) assert.deepEqual([k.pos, k.n], [k.home, k.homeN], p.id + ': 完全1面が崩れている');
  for (const st of Fingers.plan(parse(Train.algOf(p)), 2)) for (const e of [0, .3, .7, 1])
    assert(Object.values(Fingers.hands(st, e)).every(h => h.pose && h.pose.every(Number.isFinite)), p.id + ': 手の姿勢がない');
  const go = p.next && p.next[0].startsWith('#/play/') && item(p.next[0].slice(7));
  if (go) assert.equal(key(run(s, Train.algOf(p))), key(Train.startOf(go)), p.id + ': 次の手順につながらない');
}
// 絵の向き: 完成形では6面とも、4枚が1枚の絵になる
for (const k of Train.solved()) assert.deepEqual(Train.art(k).up.map(Math.round), Train.FACES[k.color].up);

// 説明どおりの向きから始まること
for (const [id, ...list] of [['t2-one', [FR, U], [FL, L]], ['t2-one-4', [FR, U], [FL, F]], ['t2-side', [FR, U], [BR, U], [FL, L]], ['t2-side-2', [FR, U], [BR, U], [FL, F]],
  ['t2-cross', [BL, U], [FR, U], [FL, F]], ['t3-left-2', [BL, U], [FR, U], [FL, F]], ['t3-none-2', [BL, U], [FR, U], [FL, F]]])
  for (const [pos, n] of list) assert.equal(at(Train.startOf(item(id)), pos, n), BLACK, id);
const DFR = [1, -1, 1];
for (const [id, pos, n] of [['t1-down-right', DFR, R], ['t1-down-front', DFR, F], ['t1-up-right', FR, R], ['t1-up-top', FR, U], ['t1-up-front', FR, F]]) assert.equal(at(Train.startOf(item(id)), pos, n), 'white', id);
const pair = (s, n, a, b) => at(s, a, n) === at(s, b, n) && at(s, a, n) === at(s, [a[0], -1, a[2]], n);
const anySide = s => [[L, BL, FL], [R, BR, FR], [F, FL, FR], [B, BL, BR]].some(([n, a, b]) => pair(s, n, a, b));
assert(pair(Train.startOf(item('t3-left')), L, BL, FL), 't3-left: 左の面がそろっていない');
for (const u of ['', 'U', 'U2', "U'"]) assert(!anySide(run2(Train.startOf(item('t3-none')), u)), 't3-none: そろう面がある');
function run2(s, alg) { return alg ? run(s, alg) : s; }

// 完全1面ができたあとの全648通りで、画面に書いた回数で必ず解けること
const V = Train.VAR, S3 = Array(3).fill(Train.SEXY).join(' '), T = `${S3} ${V} ${S3}`;
const up = s => [BL, BR, FL, FR].map(p => at(s, p, U) === BLACK), full = s => up(s).every(Boolean), cross = [true, false, false, true];
const reps = (s, n) => { for (let i = 0; i < n; i++) s = run(s, V); return s; };
const all = new Map([[done, Train.solved()]]);
for (const s of all.values()) for (const m of ['U', V, T]) { const t = run(s, m); if (!all.has(key(t))) all.set(key(t), t); }
assert.equal(all.size, 648);
const isDone = s => ['', 'U', 'U2', "U'"].some(u => key(run2(s, u)) === done);
for (const s of all.values()) {
  const b = up(s), n = b.filter(Boolean).length, front = at(s, FL, F) === BLACK;
  if (n === 0) assert([1, 2].some(i => up(reps(s, i)).some(Boolean)));
  if (n === 1 && b[3]) assert(full(reps(s, front ? 4 : 2)));
  if (n === 2 && b[1] && b[3]) front ? assert.deepEqual(up(reps(s, 2)), cross) : assert(full(reps(s, 1)));
  if (n === 2 && b[0] && b[3] && front) assert(full(reps(s, 3)));
  if (n === 4) {
    const half = run(s, T), end = reps(half, 3), can = ['', 'U', 'U2', "U'"].some(u => anySide(run2(s, u)));
    assert.deepEqual(up(half), cross); assert(full(end));
    if (pair(s, L, BL, FL) && !isDone(s)) assert(isDone(end));
    if (!can) assert(['', 'U', 'U2', "U'"].some(u => anySide(run2(end, u)))); // 「そろわない」の次は必ず「そろう」になる
  }
}
