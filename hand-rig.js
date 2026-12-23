// 手の骨格。関節の角度(度)と手首の位置・向きから、各関節の行列と皮膚の頂点を求める。
// すべて右手で計算し、左手は x を反転して使う。単位はキューブの1マス。
(function (root) {
  const RAD = Math.PI / 180, SCALE = 1000 / 19 * .9; // 1マス19mm。見やすさのため手は実寸の9割
  const mm = (A, B) => { const o = new Array(9); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r * 3 + c] = A[r * 3] * B[c] + A[r * 3 + 1] * B[3 + c] + A[r * 3 + 2] * B[6 + c]; return o; };
  const mv = (A, v) => [A[0] * v[0] + A[1] * v[1] + A[2] * v[2], A[3] * v[0] + A[4] * v[1] + A[5] * v[2], A[6] * v[0] + A[7] * v[1] + A[8] * v[2]];
  const tr = A => [A[0], A[3], A[6], A[1], A[4], A[7], A[2], A[5], A[8]];
  const rx = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; };
  const ry = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; };
  const rz = a => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
  // 回転ベクトル → 行列
  const rot = v => {
    const t = Math.hypot(...v); if (t < 1e-9) return [1, 0, 0, 0, 1, 0, 0, 0, 1];
    const [x, y, z] = v.map(a => a / t), c = Math.cos(t), s = Math.sin(t), k = 1 - c;
    return [c + x * x * k, x * y * k - z * s, x * z * k + y * s, y * x * k + z * s, c + y * y * k, y * z * k - x * s, z * x * k - y * s, z * y * k + x * s, c + z * z * k];
  };
  const mul = (A, B) => ({ r: mm(A.r, B.r), p: mv(A.r, B.p).map((v, i) => v + A.p[i]) });
  const inv = A => { const r = tr(A.r); return { r, p: mv(r, A.p).map(v => -v) }; };

  const BIND = Object.fromEntries(Object.entries(HandMesh.joints).map(([k, j]) => [k, { r: j.r, p: j.p.map(v => v * SCALE) }]));
  const FINGERS = ['index', 'middle', 'ring', 'pinky'];
  const chain = f => f === 'thumb' ? ['thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip']
    : ['metacarpal', 'phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip'].map(s => `${f}-finger-${s}`);
  const REL = {};
  for (const f of ['thumb', ...FINGERS]) chain(f).forEach((n, i, c) => { REL[n] = mul(inv(BIND[i ? c[i - 1] : 'wrist']), BIND[n]); });

  // 可動域(度)。人の手の一般的な範囲。指: 付け根の曲げ・開き, 第2関節, 第1関節 / 親指: 根元の曲げ・開き・ひねり, 付け根, 第1関節
  const LIMITS = { finger: [[-20, 88], [-14, 14], [0, 105], [0, 68]], thumb: [[-30, 40], [-35, 35], [-25, 25], [-5, 55], [-12, 70]] };
  const NEUTRAL = { finger: [25, 0, 38, 22], thumb: [0, 0, 0, 12, 14] };
  // 姿勢 = [手首の位置3, 手首の向き(回転ベクトル)3, 親指5, 人4, 中4, 薬4, 小4] = 27個の数
  const SLOT = { thumb: 6, index: 11, middle: 15, ring: 19, pinky: 23 }, SIZE = 27;
  // 基準の向き: 手のひらがキューブ側(-x)、指先が奥(-z)、親指側が上(+y)
  const BASE = rx(90 * RAD);

  function solve(pose) {
    const out = { wrist: { r: mm(mm(rot(pose.slice(3, 6)), BASE), BIND.wrist.r), p: pose.slice(0, 3) } };
    const flex = (f, a) => mm(ry(a * RAD), rx(-f * RAD));
    let t = SLOT.thumb, c = chain('thumb');
    let m = mul(out.wrist, REL[c[0]]); m = out[c[0]] = { r: mm(m.r, mm(mm(ry(pose[t + 1] * RAD), rx(-pose[t] * RAD)), rz(pose[t + 2] * RAD))), p: m.p };
    m = mul(m, REL[c[1]]); m = out[c[1]] = { r: mm(m.r, rx(-pose[t + 3] * RAD)), p: m.p };
    m = mul(m, REL[c[2]]); m = out[c[2]] = { r: mm(m.r, rx(-pose[t + 4] * RAD)), p: m.p };
    out[c[3]] = mul(m, REL[c[3]]);
    for (const f of FINGERS) {
      t = SLOT[f]; c = chain(f);
      m = out[c[0]] = mul(out.wrist, REL[c[0]]);
      m = mul(m, REL[c[1]]); m = out[c[1]] = { r: mm(m.r, flex(pose[t], pose[t + 1])), p: m.p };
      m = mul(m, REL[c[2]]); m = out[c[2]] = { r: mm(m.r, rx(-pose[t + 2] * RAD)), p: m.p };
      m = mul(m, REL[c[3]]); m = out[c[3]] = { r: mm(m.r, rx(-pose[t + 3] * RAD)), p: m.p };
      out[c[4]] = mul(m, REL[c[4]]);
    }
    return out;
  }
  // 指の腹(面に触れる点)と、その向き
  // nail=true なら、つめの面
  const pad = (joints, f, nail) => {
    const T = joints[f === 'thumb' ? 'thumb-tip' : `${f}-finger-tip`], q = f === 'thumb' ? .5 : .37;
    if (nail) return { p: mv(T.r, [0, .24 * SCALE / 47.37, .3]).map((v, i) => v + T.p[i]), n: [T.r[1], T.r[4], T.r[7]] };
    return { p: mv(T.r, [0, -q * SCALE / 47.37, .12]).map((v, i) => v + T.p[i]), n: [-T.r[1], -T.r[4], -T.r[7]] };
  };

  // 回転ベクトルの補間は四元数で行う
  const q = v => { const t = Math.hypot(...v), s = t < 1e-9 ? .5 : Math.sin(t / 2) / t; return [v[0] * s, v[1] * s, v[2] * s, Math.cos(t / 2)]; };
  const unq = ([x, y, z, w]) => { if (w < 0) { x = -x; y = -y; z = -z; w = -w; } const s = Math.hypot(x, y, z), t = 2 * Math.atan2(s, w); return s < 1e-9 ? [0, 0, 0] : [x, y, z].map(v => v / s * t); };
  const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  function mix(a, b, t) {
    const o = a.map((v, i) => v + (b[i] - v) * t); let A = q(a.slice(3, 6)), B = q(b.slice(3, 6));
    let d = A.reduce((s, v, i) => s + v * B[i], 0); if (d < 0) { B = B.map(v => -v); d = -d; }
    const th = Math.acos(Math.min(1, d)), s = Math.sin(th);
    const m = s < 1e-5 ? A : A.map((v, i) => (v * Math.sin((1 - t) * th) + B[i] * Math.sin(t * th)) / s);
    o.splice(3, 3, ...unq(m)); return o;
  }
  // 手全体を x 軸まわりに回す（R の層と一緒に手首ごと回る動き）
  function spin(pose, rad) {
    const o = pose.slice(); o.splice(0, 3, ...mv(rx(rad), pose.slice(0, 3)));
    o.splice(3, 3, ...unq(qmul([Math.sin(rad / 2), 0, 0, Math.cos(rad / 2)], q(pose.slice(3, 6))))); return o;
  }

  const bytes = s => typeof Buffer === 'undefined' ? Uint8Array.from(atob(s), c => c.charCodeAt(0)) : Uint8Array.from(Buffer.from(s, 'base64'));
  const MESH = { position: new Float32Array(bytes(HandMesh.position).buffer).map(v => v * SCALE), index: new Uint16Array(bytes(HandMesh.index).buffer),
    joint: bytes(HandMesh.skinIndex), weight: new Float32Array(bytes(HandMesh.skinWeight).buffer), names: HandMesh.names };
  const UNBIND = MESH.names.map(n => inv(BIND[n]));
  // 皮膚の頂点を計算して out に書く。mirror で左手
  function skin(joints, out, mirror) {
    const M = MESH.names.map((n, i) => mul(joints[n], UNBIND[i])), { position: P, joint: J, weight: W } = MESH;
    for (let i = 0, k = 0; i < P.length; i += 3, k += 4) {
      const x = P[i], y = P[i + 1], z = P[i + 2]; let a = 0, b = 0, c = 0;
      for (let h = 0; h < 4; h++) {
        const w = W[k + h]; if (!w) continue; const { r, p } = M[J[k + h]];
        a += w * (r[0] * x + r[1] * y + r[2] * z + p[0]); b += w * (r[3] * x + r[4] * y + r[5] * z + p[1]); c += w * (r[6] * x + r[7] * y + r[8] * z + p[2]);
      }
      out[i] = mirror ? -a : a; out[i + 1] = b; out[i + 2] = c;
    }
  }
  root.HandRig = { solve, pad, mix, spin, skin, chain, MESH, FINGERS, LIMITS, NEUTRAL, SLOT, SIZE, SCALE, RAD };
})(typeof window === 'undefined' ? globalThis : window);
