// WebXR の generic-hand (MIT) の right.glb から、形と骨格だけを取り出して hand-mesh.js を作る
// 使い方: node tools/extract-hand.mjs path/to/generic-hand/right.glb
import fs from 'node:fs';
const b = fs.readFileSync(process.argv[2]), jl = b.readUInt32LE(12), j = JSON.parse(b.slice(20, 20 + jl)), bin = b.slice(20 + jl + 8);
const T = { 5126: [Float32Array, 4], 5123: [Uint16Array, 2], 5121: [Uint8Array, 1] }, N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const read = i => {
  const a = j.accessors[i], v = j.bufferViews[a.bufferView], [C, size] = T[a.componentType], n = N[a.type];
  const at = (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || n * size, out = new C(a.count * n);
  for (let k = 0; k < a.count; k++) out.set(new C(bin.buffer.slice(bin.byteOffset + at + k * stride, bin.byteOffset + at + k * stride + n * size)), k * n);
  return out;
};
const p = j.meshes[0].primitives[0], skin = j.skins[0];
const inv = read(skin.inverseBindMatrices), names = skin.joints.map(i => j.nodes[i].name);
const quat = i => j.nodes[i].rotation || [0, 0, 0, 1];
const joints = Object.fromEntries(skin.joints.map((n, k) => {
  // 逆バインド行列(列優先)から、基準姿勢での関節の向きと位置を求める
  const m = inv.slice(k * 16, k * 16 + 16), R = [[m[0], m[1], m[2]], [m[4], m[5], m[6]], [m[8], m[9], m[10]]];
  const t = [m[12], m[13], m[14]], pos = R.map(r => -(r[0] * t[0] + r[1] * t[1] + r[2] * t[2]));
  return [names[k], { r: R.flat().map(v => +v.toFixed(6)), p: pos.map(v => +v.toFixed(6)) }];
}));
const b64 = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
const data = { names, joints, position: b64(read(p.attributes.POSITION)), index: b64(new Uint16Array(read(p.indices))),
  skinIndex: b64(new Uint8Array(read(p.attributes.JOINTS_0))), skinWeight: b64(read(p.attributes.WEIGHTS_0)) };
fs.writeFileSync(new URL('../vendor/hand-mesh.js', import.meta.url),
  '// 手の3Dモデル: @webxr-input-profiles/assets generic-hand (right). MIT License, Copyright (c) 2019 Amazon\n' +
  `(typeof window === 'undefined' ? globalThis : window).HandMesh = ${JSON.stringify(data)};\n`);
const q = joints['index-finger-phalanx-proximal'], node = j.nodes.find(n => n.name === 'index-finger-phalanx-proximal');
console.log(names.length, 'joints; check', q.p, node.translation, quat(j.nodes.indexOf(node)));
