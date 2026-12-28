// 3x3 キューブのモデル。座標は x=右, y=上, z=手前。ステッカー54枚を回して状態を表す。
(function (root) {
  // 黄色を上・緑を手前に持った配色
  const FACES = [
    { n: [0, 1, 0], color: 'yellow' }, { n: [0, -1, 0], color: 'white' },
    { n: [0, 0, 1], color: 'green' }, { n: [0, 0, -1], color: 'blue' },
    { n: [1, 0, 0], color: 'orange' }, { n: [-1, 0, 0], color: 'red' },
  ];
  // axis: 回転軸, layers: 動く層, dir: 時計回り1回分の符号（-1 = 軸の+側から見て時計回り）
  const MOVES = {
    R: { axis: 0, layers: [1], dir: -1 }, L: { axis: 0, layers: [-1], dir: 1 },
    U: { axis: 1, layers: [1], dir: -1 }, D: { axis: 1, layers: [-1], dir: 1 },
    F: { axis: 2, layers: [1], dir: -1 }, B: { axis: 2, layers: [-1], dir: 1 },
    M: { axis: 0, layers: [0], dir: 1 },
    r: { axis: 0, layers: [0, 1], dir: -1 }, f: { axis: 2, layers: [0, 1], dir: -1 },
    y: { axis: 1, layers: [-1, 0, 1], dir: -1 }, // キューブごと持ちかえる（右の面が手前に来る）
    z: { axis: 2, layers: [-1, 0, 1], dir: -1 }, // z2 = 手前の面はそのまま、上下をひっくり返す
  };

  function parseMove(s) {
    const m = /^([RLUDFBMrfyz])(2?)('?)$/.exec(s);
    if (!m) throw new Error('不明な回転記号: ' + s);
    const base = MOVES[m[1]];
    return { name: s, face: m[1], axis: base.axis, layers: base.layers,
      dir: m[3] ? -base.dir : base.dir, times: m[2] ? 2 : 1 };
  }
  const parse = alg => alg.trim().split(/\s+/).map(parseMove);
  const invert = moves => moves.slice().reverse().map(m => ({ ...m, dir: -m.dir }));

  function solved() {
    const out = [];
    for (const { n, color } of FACES) {
      const a = n.findIndex(v => v !== 0);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const pos = [0, 0, 0];
        pos[a] = n[a]; pos[(a + 1) % 3] = i; pos[(a + 2) % 3] = j;
        out.push({ pos, n: n.slice(), color, home: pos.slice(), homeN: n.slice() });
      }
    }
    return out;
  }

  // 任意角の回転（軸の右ねじ方向が正）
  function rotate(v, axis, rad) {
    const b = (axis + 1) % 3, c = (axis + 2) % 3, r = v.slice();
    const cos = Math.cos(rad), sin = Math.sin(rad);
    r[b] = v[b] * cos - v[c] * sin;
    r[c] = v[b] * sin + v[c] * cos;
    return r;
  }
  const quarter = (v, axis, dir) => rotate(v, axis, dir * Math.PI / 2).map(x => Math.round(x) + 0);

  function apply(state, moves) {
    let s = state;
    for (const m of moves) for (let i = 0; i < m.times; i++) {
      s = s.map(k => m.layers.includes(k.pos[m.axis])
        ? { ...k, pos: quarter(k.pos, m.axis, m.dir), n: quarter(k.n, m.axis, m.dir) } : k);
    }
    return s;
  }
  const isSolved = s => s.every(k => String(k.pos) === String(k.home) && String(k.n) === String(k.homeN));

  root.Cube = { parseMove, parse, invert, solved, rotate, apply, isSolved };
})(typeof window === 'undefined' ? globalThis : window);
