// 指使いのモデル。手順から「どの指で押し、どの指で支え、どの指を浮かせるか」を1手ずつ決める。
//   w  = 右手首の向き。0: 親指が手前, 1: 親指が上(R のあと), -1: 親指が下(R' のあと)
//   lw = 左手首の向き(同じ数え方)。L を使う手順だけで動く。
(function (root) {
  const JP = { thumb: '親指', index: '人差し指', middle: '中指', ring: '薬指', pinky: '小指' };
  const SHORT = { thumb: '親', index: '人', middle: '中', ring: '薬', pinky: '小' };
  const HAND = { R: '右', L: '左' };
  const THUMB_AT = { '-1': '下', 0: '手前', 1: '上' };
  // 基本の持ち方での接点（x は右手=+1, 左手=-1 を掛ける）と、その面の外向き
  const REST = {
    thumb: [[1, 0, 1.5], [0, 0, 1]], index: [[1, 1, -1.5], [0, 0, -1]],
    middle: [[1, 0, -1.5], [0, 0, -1]], ring: [[1, -1, -1.5], [0, 0, -1]],
    pinky: [[1, -1.5, 0], [0, -1, 0]], // 小指を添えるのは左手だけ
  };
  // 2×2 は段が2つしかないので、上の段を回すじゃまにならないよう、親指と中指を下の段に当てる（外形は3×3と同じ大きさとして扱う）
  const REST2 = {
    thumb: [[.75, -.7, 1.5], [0, 0, 1]], index: [[.75, .75, -1.5], [0, 0, -1]],
    middle: [[.75, -.4, -1.5], [0, 0, -1]], ring: [[.75, -1.15, -1.5], [0, 0, -1]],
    pinky: [[.75, -1.5, 0], [0, -1, 0]],
  };
  const f = (hand, finger, tip, n) => ({ hand, finger, tip, n });
  const TOP = [0, 1, 0], BOTTOM = [0, -1, 0], FRONT = [0, 0, 1], BACK = [0, 0, -1], LEFT = [-1, 0, 0];

  // その手首の向きで取れる回し方の候補。cost が小さいほど自然
  function options(m, w, lw) {
    const out = [], key = m.face + (m.times === 2 ? '2' : '') + (m.name.includes("'") ? "'" : '');
    const add = (cost, by, text, extra = {}) => out.push({ cost, by, text, w, lw, dir: m.dir, ...extra });
    const wrist = (hand, dw, dir) => {
      const from = hand === 'R' ? w : lw, to = from + dw;
      if (Math.abs(to) > 1) return;
      add(0, [], `${HAND[hand]}手首を${dw > 0 ? '奥' : '手前'}へ返す<br>親指は ${THUMB_AT[from]} → ${THUMB_AT[to]}`,
        { wrist: hand, dir, ...(hand === 'R' ? { w: to } : { lw: to }) });
    };
    if (m.face === 'R' || m.face === 'r') {
      if (m.times === 2) { wrist('R', 2, -1); wrist('R', -2, 1); } else wrist('R', -m.dir, m.dir);
    } else if (m.face === 'L') {
      if (m.times === 2) { wrist('L', 2, -1); wrist('L', -2, 1); } else wrist('L', -m.dir, m.dir);
    }
    const rIdx = f('R', 'index', [1, 1, -1.5], BACK), lIdx = f('L', 'index', [-1, 1, -1.5], BACK);
    switch (key) {
      case 'U':
        if (w >= 0) add(w, [rIdx], '右の人差し指で、奥から手前へ引く');
        if (lw === 0) add(w < 0 ? 1 : 3, [f('L', 'index', [-1, 1, 1.5], FRONT)], '左の人差し指で、手前から奥へ押す');
        break;
      case "U'":
        if (lw >= 0) add(lw, [lIdx], '左の人差し指で、奥から手前へ引く');
        if (w === 0) add(lw < 0 ? 1 : 3, [f('R', 'index', [1, 1, 1.5], FRONT)], '右の人差し指で、手前から奥へ押す');
        break;
      case 'U2':
        if (w >= 0) add(w, [rIdx, f('R', 'middle', [1, 1, -1.5], BACK)], '右の人差し指→中指で、続けて2回引く', { dir: -1 });
        if (lw === 0) add(w < 0 ? 1.5 : 3, [lIdx, f('L', 'middle', [-1, 1, -1.5], BACK)], '左の人差し指→中指で、続けて2回引く', { dir: 1 });
        break;
      case 'F': if (w === -1) add(0, [f('R', 'index', [1, 1.5, 1], TOP)], '右の人差し指で、上から下へ引く'); break;
      case "F'": if (w <= 0) add(w ? 0 : .5, [f('R', 'thumb', [1, -1.5, 1], BOTTOM)], '右の親指で、下から上へはじく'); break;
      case 'f': if (w === -1) add(0, [f('R', 'index', [1, 1.5, 1], TOP), f('R', 'middle', [1, 1.5, 0], TOP)], '右の人差し指と中指をそろえて、2層を上から引く', { together: true }); break;
      case "f'": if (w <= 0) add(w ? 0 : .5, [f('R', 'thumb', [1, -1.5, .5], BOTTOM)], '右の親指を2層にまたがって当て、下から押す'); break;
      case 'D': add(0, [f('L', 'ring', [-1, -1, -1.5], BACK)], '左の薬指で、奥から手前へ引く'); break;
      case "D'":
        if (w === 0) add(0, [f('R', 'ring', [1, -1, -1.5], BACK)], '右の薬指で、奥から手前へ引く');
        add(1, [f('L', 'ring', [-1.5, -1, -1], LEFT)], '左の薬指で、側面から奥へ押し出す');
        break;
      case 'M': add(w ? 1 : 0, [f('L', 'middle', [0, -1.5, -1], BOTTOM)], '左の中指で、裏の列を押し上げる'); break;
      case "M'": add(w ? 1 : 0, [f('L', 'ring', [0, -1, -1.5], BACK)], '左の薬指で、裏の列を下へはじく'); break;
      case 'M2': add(w ? 1 : 0, [f('L', 'ring', [0, -1, -1.5], BACK), f('L', 'middle', [0, -1, -1.5], BACK)], '左の薬指→中指で、裏の列を続けて2回はじく', { dir: -1 }); break;
    }
    return out;
  }

  // 自動で選ばず、決まった指使いで回す手順。左の人差し指の置き場所: 曲=左側面で曲げて、つめを当てる（手前には出さない）, 残=押し出したあと、奥に残す
  const CURL = { id: '曲', tip: [-1.5, 1, -.6], n: LEFT, nail: true }, IN = { id: '残', tip: [-1, 1, -1.5], n: BACK };
  const FIXED = {
    // 右手は手前と奥をはさんだまま。左の人差し指は1回目の U をつめで押し出したら、U2 まで奥に残しておく
    "R U R' U R U2 R'": [
      { w: 0, keep: CURL },
      { w: 1, by: [f('L', 'index', CURL.tip, LEFT)], nail: true, follow: .25, end: IN, tag: 'つめ', text: '左の人差し指のつめで、左側面から奥へ押し出す<br>指は出したまま残す' },
      { w: 1, keep: IN, note: '左の人差し指は残したまま' },
      { w: 0, keep: IN, by: [f('R', 'index', [1, 1, -1.5], BACK)], text: '右の人差し指で、奥から手前へ引く<br>左の人差し指は残したまま' },
      { w: 0, keep: IN, note: '左の人差し指は残したまま' },
      { w: 1, by: [f('L', 'index', [-1, 1, -1.5], BACK), f('L', 'middle', [-1, 1, -1.5], BACK)], dir: 1, text: '残しておいた左の人差し指→中指で、続けて2回引く' },
      { w: 1 },
    ],
  };
  // 自動で選んだ指使いのうち、解説動画に合わせて決め打ちする所。w=その手を始める右手の向き, hand=回す手
  //   だーおか【キューブ教室】 https://www.youtube.com/watch?v=cEtg0IMPVQs
  const RING = { finger: 'ring', id: '薬曲', tip: [-1.5, -1, -.6], n: LEFT, nail: true }, ringStays = { keep: RING, note: '左の薬指は残したまま' };
  const CHOICE = {
    // 親指を手前のまま持ちかえず、上の段は全部左手で回す
    "R U2 R' U' R U' R'": { 0: { w: 0 }, 1: { hand: 'L' }, 3: { hand: 'L' }, 5: { hand: 'L' } },
    "r U R' U' r' F R F'": { 0: { w: -1 }, 4: { w: 0 } },
    // U' は右の人差し指で、手前から押す
    "M2 U' M U2 M' U' M2": { 1: { hand: 'R' }, 5: { hand: 'R' } },
    "R U R' U' R' F R2 U' R' U' R U R' F'": { 0: { w: -1 }, 4: { w: 0 }, 10: { w: -1 } },
    "F R U' R' U' R U R' F' R U R' U' R' F R F'": { 9: { w: -1 }, 13: { w: 0 } },
    "R U2 R2 U' R2 U' R2 U2 R": { 1: { hand: 'L' } }, // 上の段は全部左手。90°と180°のリズムで覚えられる
    // 左の薬指は D で引いたら曲げたまま残し、D' でそのまま押し出す
    "R2 D R' U2 R D' R' U2 R'": {
      1: { set: { end: RING, tag: '残す', note: '指は残しておく' } }, 2: { set: ringStays }, 3: { set: ringStays }, 4: { set: ringStays },
      5: { hand: 'L', set: { by: [f('L', 'ring', RING.tip, LEFT)], nail: true, follow: .25, end: { tip: [-1, -1, -1.5], n: BACK }, tag: 'つめ', text: '残しておいた左の薬指で、奥へ押し出す' } },
    },
  };
  function fixedPlan(moves) {
    const list = FIXED[moves.map(m => m.name).join(' ')];
    return list && list.map((o, i) => {
      const m = moves[i], step = { by: [], together: false, regrip: false, lw: 0, lw2: 0, w2: o.w, ...o, move: { ...m, dir: o.dir || m.dir } };
      if (m.face === 'R') { const t = options(m, o.w, 0)[0]; Object.assign(step, { wrist: 'R', w2: t.w, text: t.text + (o.note ? `<br>${o.note}` : '') }); }
      return step;
    });
  }

  // 持ちかえが少なく、無理のない指使いを動的計画法で選ぶ。無理なら null
  function plan(moves, size = 3) {
    if (size === 3) return plan3(moves, size);
    const near = b => ({ ...b, tip: b.tip.map(v => Math.abs(v) === 1 ? v * .75 : v) }); // 接点を2×2の列の中央へ
    return plan3(moves, size)?.map(s => ({ ...s, size, by: s.by.map(near) }));
  }
  function plan3(moves, size) {
    const fixed = fixedPlan(moves); if (fixed) return fixed;
    const choice = CHOICE[moves.map(m => m.name).join(' ')] || {};
    const useL = moves.some(m => m.face === 'L');
    let front = new Map();
    for (const w of [0, -1, 1]) for (const lw of useL ? [0, -1, 1] : [0]) front.set(`${w},${lw}`, { cost: 0, w, lw, steps: [] });
    moves.forEach((m, i) => {
      const next = new Map(), afterThumb = i > 0 && /^[Ff]'$/.test(moves[i - 1].name);
      for (const s of front.values()) for (const w of [s.w, 0, -1, 1]) {
        const regrip = w !== s.w;
        if (regrip && i === 0) continue;
        const c = choice[i] || {};
        if (c.w !== undefined && w !== c.w) continue;
        for (const o of options(m, w, s.lw)) {
          if (c.hand && o.by.some(b => b.hand !== c.hand)) continue;
          if (size === 2 && m.name === 'U' && o.by[0].hand === 'L') continue; // 2×2 では左の人差し指が手前まで届きにくい
          const cost = s.cost + o.cost + (regrip ? (afterThumb ? 1 : 3) : 0), k = `${o.w},${o.lw}`;
          if (next.has(k) && next.get(k).cost <= cost) continue;
          const step = { move: { ...m, dir: o.dir }, by: o.by, together: !!o.together, wrist: o.wrist, text: o.text, regrip,
            w, lw: s.lw, w2: o.w, lw2: o.lw };
          next.set(k, { cost, w: o.w, lw: o.lw, steps: [...s.steps, step] });
        }
      }
      front = next;
    });
    const best = [...front.values()].sort((a, b) => a.cost - b.cost)[0];
    return best ? best.steps.map((s, i) => {
      const set = choice[i] && choice[i].set, step = { ...s, ...set };
      return set && set.note ? { ...step, text: `${step.text}<br>${set.note}` } : step;
    }) : null;
  }

  const layerOf = (p, axis, size) => size === 2 ? Math.sign(p[axis]) : Math.max(-1, Math.min(1, Math.round(p[axis] * .99)));
  const lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
  function rest(hand, finger, turn, size) {
    const sx = hand === 'R' ? 1 : -1, [p, n] = (size === 2 ? REST2 : REST)[finger], a = -turn * Math.PI / 2;
    return { hand, finger, tip: Cube.rotate([p[0] * sx, p[1], p[2]], 0, a), n: Cube.rotate(n, 0, a), turn, up: 0, heat: 0 };
  }
  // 1本の指を a から b へ動かす。面をまたぐときは、キューブを突き抜けないよう横へふくらませる
  function mixFinger(a, b, t) {
    const far = a.n.reduce((s, v, i) => s + v * b.n[i], 0) < .3, n = a.n.map((v, i) => lerp(v, b.n[i], t));
    const out = far ? 1.1 * Math.sin(Math.PI * t) * (a.hand === 'R' ? 1 : -1) : 0;
    if (far) n[0] += out;
    const l = Math.hypot(...n) || 1, u = n.map(v => v / l);
    let tip = a.tip.map((v, i) => lerp(v, b.tip[i], t) + (i ? 0 : out));
    if (Math.max(...tip.map(Math.abs)) < 1.5) { // 近道がキューブの中を通るなら、表面まで押し出す
      const k = Math.min(...u.map((v, i) => Math.abs(v) < 1e-6 ? Infinity : (1.5 - Math.sign(v) * tip[i]) / Math.abs(v)));
      tip = tip.map((v, i) => v + u[i] * k);
    }
    return { ...b, tip, n: u,
      turn: lerp(a.turn, b.turn, t), up: lerp(a.up, b.up, t), heat: lerp(a.heat, b.heat, t) };
  }

  // 指が層に触れているのは最初の約42°だけ。あとは層が勢いで回り、指は離れて元の場所へ戻る
  const followOf = step => step.follow || 42 / 90; // step.follow があれば、その割合まで触れ続ける
  // 1手の途中 e(0〜1) での全部の指。state: push=押す, hold=支える, turn=手首ごと回る, lift=浮かせる
  //   up = 面からの浮き(0〜1), heat = 押している強さ(0〜1)
  function pose(step, e = 0) {
    const out = [], m = step.move, total = m.dir * m.times * Math.PI / 2;
    for (const hand of ['L', 'R']) for (const finger of Object.keys(REST)) {
      if (hand === 'R' && finger === 'pinky') continue;
      const w0 = hand === 'R' ? step.w : step.lw, w1 = hand === 'R' ? step.w2 : step.lw2;
      const home = rest(hand, finger, w0, step.size);
      const moving = step.wrist !== hand && m.layers.includes(layerOf(home.tip, m.axis, step.size));
      const k = step.by.findIndex(b => b.hand === hand && b.finger === finger);
      if (k < 0 && step.keep && hand === 'L' && finger === (step.keep.finger || 'index')) { out.push({ ...home, tip: step.keep.tip, n: step.keep.n, nail: step.keep.nail, up: moving ? 1 : 0, state: 'keep', firm: !moving }); continue; }
      if (k < 0) {
        const r = rest(hand, finger, lerp(w0, w1, e), step.size);
        out.push({ ...r, up: moving ? 1 : 0, state: moving ? 'lift' : step.wrist === hand ? 'turn' : 'hold' });
        continue;
      }
      const FOLLOW = followOf(step), parts = step.together ? 1 : step.by.length, t = e * parts - (step.together ? 0 : k), b = step.by[k];
      const at = (angle, up, heat) => ({ ...home, tip: Cube.rotate(b.tip, m.axis, angle), n: Cube.rotate(b.n, m.axis, angle), up, heat, nail: step.nail, state: 'push' });
      if (t < 0) out.push({ ...at(0, Math.min(1, -t / .3), Math.max(0, 1 + t / .3)), state: 'lift' }); // 出番待ち
      else if (t <= FOLLOW) out.push(at(total / parts * t, 0, 1));
      else if (step.end) out.push(mixFinger(at(total * FOLLOW, 0, 1), { ...home, ...step.end, up: 0, nail: !!step.end.nail && t >= 1, state: 'hold', firm: true }, ease((t - FOLLOW) / (1 - FOLLOW))));
      // 続けて引くとき、先の指はその手が終わるまで外に逃がしておく（次の構えに移るときに戻る）
      else if (k < parts - 1) out.push({ ...mixFinger(at(total / parts * FOLLOW, 0, 1), at(total / parts * .7, 1, 0), ease(Math.min(1, (t - FOLLOW) / .28))), state: 'lift' });
      else out.push(mixFinger(at(total / parts * FOLLOW, 0, 1), { ...home, up: moving ? 1 : 0, state: moving ? 'lift' : 'hold' }, ease(Math.min(1, (t - FOLLOW) / (1 - FOLLOW)))));
    }
    return out;
  }
  // 3Dの手の姿勢を引くための鍵。[鍵, その時点の e] を時間順に返す。左右それぞれ、手首・押す指・浮かせる指で決まる
  // 手順の途中 e での、左右の手の姿勢と押している強さ。関節の角度どうしを補間する
  function hands(step, e) {
    const out = {}, heats = pose(step, e);
    for (const hand of ['L', 'R']) {
      const heat = Object.fromEntries(heats.filter(f => f.hand === hand).map(f => [f.finger, f.heat]));
      const w0 = hand === 'R' ? step.w : step.lw, w1 = hand === 'R' ? step.w2 : step.lw2;
      if (step.wrist === hand) { out[hand] = { pose: HandRig.spin(HandPoses[gripKey(hand, step.size)], -(w0 + (w1 - w0) * e) * Math.PI / 2), heat }; continue; }
      const keys = handKeys(step, hand); let i = 0;
      while (i < keys.length - 1 && keys[i + 1][1] <= e) i++;
      const [a, ea] = keys[i], [b, eb] = keys[Math.min(i + 1, keys.length - 1)];
      out[hand] = { pose: a === b ? HandPoses[a] : HandRig.mix(HandPoses[a], HandPoses[b], (e - ea) / (eb - ea || 1)), heat };
    }
    return out;
  }
  const gripKey = (hand, size) => (size === 2 ? '2:' : '') + 'grip' + hand;
  const holdHands = (w = 0, lw = 0, size = 3) => ({ R: { pose: HandRig.spin(HandPoses[gripKey('R', size)], -w * Math.PI / 2), heat: {} }, L: { pose: HandRig.spin(HandPoses[gripKey('L', size)], -lw * Math.PI / 2), heat: {} } });
  const mixHands = (a, b, t) => Object.fromEntries(['L', 'R'].map(h => [h, { pose: HandRig.mix(a[h].pose, b[h].pose, ease(t)),
    heat: Object.fromEntries(Object.keys(REST).map(f => [f, lerp(a[h].heat[f] || 0, b[h].heat[f] || 0, t)])) }]));
  function handKeys(step, hand) {
    const w = hand === 'R' ? step.w : step.lw, pre = step.size === 2 ? '2:' : '', mine = step.by.some(b => b.hand === hand);
    const lifts = pose(step, 0).filter(f => f.hand === hand && f.state === 'lift' && !step.by.some(b => b.hand === hand && b.finger === f.finger)).map(f => SHORT[f.finger]).join('');
    const keep = hand === 'L' && step.keep ? step.keep.id + (step.move.axis === 1 ? '浮' : '') : '';
    if (!mine) return [[`${pre}${hand}${w}|${keep}${lifts ? step.move.name.replace(/[2']/g, '') + '浮' + lifts : ''}`, 0]];
    const F = followOf(step), times = step.follow ? [0, F / 4, F / 2, F * 3 / 4, ...(F < 1 ? [F, (F + 1) / 2] : [])] : [0, F / 2, F, .75];
    const id = `${pre}${hand}${w}|${step.move.name}${step.move.dir > 0 ? '+' : '-'}|${step.tag || ''}`, parts = step.together ? 1 : step.by.length, out = [];
    for (let k = 0; k < parts; k++) times.forEach((t, j) => out.push([id + (k * times.length + j), Math.min(1, (k + t) / parts)]));
    out.push([id + 'end', 1]);
    return out;
  }
  const grip = (w = 0, lw = 0, size = 3) => ['L', 'R'].flatMap(h => Object.keys(REST).filter(x => h === 'L' || x !== 'pinky')
    .map(x => ({ ...rest(h, x, h === 'R' ? w : lw, size), state: 'hold' })));

  function summary(step) {
    const list = state => ['L', 'R'].map(h => {
      const n = pose(step).filter(x => x.hand === h && x.state === state && !(state === 'hold' && x.finger === 'index') && !step.by.some(b => b.hand === h && b.finger === x.finger)).map(x => SHORT[x.finger]);
      return n.length ? `${HAND[h]}の${n.join('・')}` : '';
    }).filter(Boolean).join('、');
    return { text: step.text, hold: list('hold'), lift: list('lift'),
      regrip: step.regrip ? `先に持ちかえ：右の親指を${THUMB_AT[step.w]}に` : '' };
  }

  root.Fingers = { plan, pose, grip, handKeys, gripKey, hands, holdHands, mixHands, summary, SHORT, JP, THUMB_AT };
})(typeof window === 'undefined' ? globalThis : window);
