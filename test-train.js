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
  if (p.step >= 2 && p.page !== 'base') for (const k of p.id === 't3-all' ? run(s, 'y') : s) if (k.home[1] < 0) assert.deepEqual([k.pos, k.n], [k.home, k.homeN], p.id + ': 完全1面が崩れている');
  const plan = Fingers.plan(parse(Train.algOf(p)), 2);
  assert(plan || ['t1-all', 't3-all', 't3-base', 't3-base-2'].includes(p.id), p.id + ': 指使いがない'); // 持ちかえ（y）を含む通しは、キューブだけで見せる
  for (const st of plan || []) for (const e of [0, .3, .7, 1])
    assert(Object.values(Fingers.hands(st, e)).every(h => h.pose && h.pose.every(Number.isFinite)), p.id + ': 手の姿勢がない');
  const go = p.next && p.next[0].startsWith('#/2x2/play/') && item(p.next[0].slice(11));
  if (go) assert.equal(key(run(s, Train.algOf(p))), key(Train.startOf(go)), p.id + ': 次の手順につながらない');
}
// 絵の向き: 完成形では6面とも、4枚が1枚の絵になる
for (const k of Train.solved()) assert.deepEqual(Train.art(k).up.map(Math.round), Train.FACES[k.color].up);

// STEP 1 の絵: 囲んだ場所に、説明しているパーツが本当にいること
const whereIs = (s, i) => s.find(k => String(k.home) === String(Train.HOMES[i - 1]) && k.color === 'white');
for (const g of Train.GUIDES[1].list) for (const p of g.panels) {
  const v = Train.panelView(p), DOWN = '0,-1,0';
  assert.equal(String(whereIs(v.state, 1).n), DOWN);
  for (let i = 1; i < p.lit; i++) assert.equal(String(whereIs(v.state, i).n), DOWN, p.cap); // 前に入れたパーツは崩れない
  if (p.ok) for (let i = 1; i <= p.lit; i++) { const k = whereIs(v.state, i); assert.equal(String(k.n), DOWN, p.cap); assert.equal(k.pos[1], -1, p.cap); }
  if (v.marks.length && !p.cap.includes('ここ<br>')) assert.equal(String(whereIs(v.state, p.lit).pos), String(v.marks[0].pos), p.cap);
  if (v.hint) assert.equal(v.hint.name, p.cap.includes('右の面を手前') ? 'y' : p.cap.includes('上の段') ? 'U' : p.n === 1 ? "R'" : 'R', p.cap);
}
{ // 説明に出てくる色
  const s = n => Train.panelView({ n, lit: 1 }).state, D = [-1, -1, 1];
  assert.equal(at(s(0), D, F), 'blue'); assert.equal(at(s(11), D, F), 'red'); assert.equal(at(s(10), D, F), at(s(10), [1, -1, 1], F));
  assert.equal(key(s(34)).length, done.length);
}

// STEP 3 の絵: 囲んだ2枚が同じ色で、説明どおりにそろっていくこと
{
  const [find, first, last] = Train.GUIDES.pair.list.map(g => g.panels.map(p => ({ ...Train.panelView(p, 'pair'), cap: p.cap })));
  for (const v of [...find, ...first, ...last]) if (v.marks.length) for (const m of v.marks) assert.equal(at(v.state, m.pos, m.n), 'red', v.cap); // 3×3 の red = 黄
  for (const v of find) assert(v.state.every(k => k.pos[1] < 0 || k.n[1] !== 1 || k.color === BLACK), v.cap);
  for (const x of [-1, 1]) for (const y of [-1, 1]) { assert.equal(at(find[3].state, [x, y, 1], F), 'red'); assert.equal(at(find[5].state, [-1, y, x], L), 'red'); }
  assert.equal(key(first[0].state), key(Train.startOf(item('t3-left')))); assert.equal(key(first[3].state), key(Train.startOf(item('t3-left-2'))));
  for (const k of last[2].state) if (k.color === BLACK) assert.equal(k.n[1], 1);
  assert.equal(last[2].hint.name, "U'"); assert.equal(key(last[3].state), done);
}

// 説明どおりの向きから始まること
for (const p of Train.ITEMS.filter(p => p.key)) { assert.equal(Train.keyOf(Train.startOf(p)), p.key, p.id); assert.deepEqual(p.chunks.map(c => c.m), Train.pathOf(p.key), p.id); }
for (const id of ['t3-left-2', 't3-none-2']) for (const [pos, n] of [[BL, U], [FR, U], [FL, F]]) assert.equal(at(Train.startOf(item(id)), pos, n), BLACK, id);
// STEP 3 の見分けと「2枚並んだ面がない」「下の段を直す」の絵: 緑の枠は同じ色、ピンクの枠はちがう色
for (const [step, panels] of [...['none', 'base'].map(k => [k, Train.GUIDES[k].list.flatMap(g => g.panels)]), ...Object.entries(Train.CHOICE).map(([k, p]) => [k, [p]])])
  for (const p of panels) { const v = Train.panelView(p, step); if (v.marks.length) assert.equal(at(v.state, v.marks[0].pos, v.marks[0].n) === at(v.state, v.marks[1].pos, v.marks[1].n), v.ok, step + p.n); }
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
  const k = Train.keyOf(s), path = Train.pathOf(k);
  assert(path && full(run2(s, path.join(' '))), k); assert.equal(Train.keyOf(run(s, 'U')), Train.spinKey(k));
  if (n < 4) { const t = Train.turnItem(k); assert(Train.shapeOf(k)); assert.equal(Train.keyOf(Train.startOf(t)), k); // 形しらべの答え
    for (const st of Fingers.plan(parse(Train.algOf(t)), 2)) for (const e of [0, .5, 1]) assert(Object.values(Fingers.hands(st, e)).every(h => h.pose && h.pose.every(Number.isFinite)), k + ': 手の姿勢がない'); }
  if (n === 4) {
    const half = run(s, T), end = reps(half, 3), can = ['', 'U', 'U2', "U'"].some(u => anySide(run2(s, u)));
    assert.deepEqual(up(half), cross); assert(full(end));
    if (pair(s, L, BL, FL) && !isDone(s)) assert(isDone(end));
    if (!can) assert(['', 'U', 'U2', "U'"].some(u => anySide(run2(end, u)))); // 「そろわない」の次は必ず「そろう」になる
  }
}

// 白い面だけそろって場所がバラバラでも、STEP 3 の見分けどおりに進めば必ず解けること
{
  const SIDES = [[L, BL, FL], [F, FL, FR], [R, FR, BR], [B, BR, BL]], low = p => [p[0], -1, p[2]], HALF = `${T} ${V} ${V} ${V}`;
  const pairs = (s, f = p => p) => SIDES.map(([n, a, b]) => at(s, f(a), n) === at(s, f(b), n));
  const toLeft = s => run2(s, ['', 'y', 'y y', "y'"][Math.max(0, pairs(s).indexOf(true))]); // 2枚並んだ面を左へ。なければそのまま
  const once = s => run(toLeft(s), HALF);
  const states = new Map([[done, Train.solved()]]);
  for (const s of states.values()) for (const m of ['U', HALF, `z2 ${HALF} z2`, 'y']) { const t = run(s, m), k = key(t); if (states.size < 6000 && !states.has(k)) states.set(k, t); }
  // 側面しらべ: 面の数は 4・1・0 しかなく、下を直しても上の数は変わらない
  const num = (s, f) => pairs(s, f).filter(Boolean).length, seen = new Set();
  for (const s of states.values()) {
    const lo = num(s, low), hi = num(s); seen.add(`${lo}${hi}`); assert([0, 1, 4].includes(lo) && [0, 1, 4].includes(hi));
    let t = s;
    if (lo < 4) { t = run(t, 'z2'); if (!lo) { t = once(t); assert.equal(num(t), 1); } t = run(once(t), 'z2'); }
    assert.equal(num(t, low), 4); assert.equal(num(t), hi);
    if (hi < 4) { if (!hi) { t = once(t); assert.equal(num(t), 1); } t = once(t); }
    assert.equal(num(t), 4); assert.equal(num(t, low), 4);
  }
  assert.equal(seen.size, 9);
  let most = 0;
  for (let s of states.values()) {
    let i = 0;
    for (; !pairs(s, low).every(Boolean); i++) { assert(i < 2, '下の段が直らない'); s = run(once(run(s, 'z2')), 'z2'); assert.equal(Train.keyOf(s), '0000'); }
    for (; !pairs(s).every(Boolean); i++) { s = once(s); assert(pairs(s, low).every(Boolean)); assert(i < 4, '上の段が直らない'); }
    assert(['', 'U', 'U2', "U'"].some(u => { const t = run2(s, u); return pairs(t).every(Boolean) && SIDES.every(([n, a]) => at(t, a, n) === at(t, low(a), n)); }));
    most = Math.max(most, i);
  }
  assert(most >= 3 && states.size > 500, `確かめた数 ${states.size}`);
}

// 記号ページの1手ずつの動きにも、手の姿勢がある
for (const m of ['R', "R'", 'U', "U'", 'U2', 'F', "F'"]) for (const st of Fingers.plan(parse(m), 2)) for (const e of [0, .3, .7, 1])
  assert(Object.values(Fingers.hands(st, e)).every(h => h.pose && h.pose.every(Number.isFinite)), m + ': 手の姿勢がない');
