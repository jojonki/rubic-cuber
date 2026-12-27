// 手とキューブを本物の3Dで描く。draw.js の CubeView と同じ使い方（state / turn / hint / view / draw）
(function (root) {
  const COLORS = Draw.COLORS, colorOf = Draw.colorOf, V = (a, b, c) => new THREE.Vector3(a, b, c);
  const SKIN = new THREE.Color('#e9b48e'), PUSH = new THREE.Color('#ff3f8a');
  const MESH = HandRig.MESH, COUNT = MESH.position.length / 3;
  // 頂点がどの指に属するか（押す指だけ色を変えるため）
  const FINGER = ['thumb', ...HandRig.FINGERS], OWN = FINGER.map(() => new Float32Array(COUNT));
  for (let i = 0; i < COUNT; i++) for (let h = 0; h < 4; h++) {
    const n = MESH.names[MESH.joint[i * 4 + h]], f = FINGER.findIndex(x => n.startsWith(x));
    const part = /tip|distal/.test(n) ? 1 : /intermediate/.test(n) ? .9 : /thumb-phalanx-proximal/.test(n) ? .7 : /proximal/.test(n) ? .45 : 0;
    if (f >= 0) OWN[f][i] += MESH.weight[i * 4 + h] * part;
  }
  // 同じ場所にある頂点（継ぎ目）は法線をそろえる
  const SEAM = (() => { const m = new Map(), id = new Uint16Array(COUNT); for (let i = 0; i < COUNT; i++) { const k = [0, 1, 2].map(a => MESH.position[i * 3 + a].toFixed(3)).join(); if (!m.has(k)) m.set(k, i); id[i] = m.get(k); } return id; })();

  const [roundRect, roundTile] = [[.43, .1], [.72, .06]].map(([a, r]) => { const s = new THREE.Shape(); s.moveTo(-a + r, -a); s.lineTo(a - r, -a); s.quadraticCurveTo(a, -a, a, -a + r); s.lineTo(a, a - r); s.quadraticCurveTo(a, a, a - r, a); s.lineTo(-a + r, a); s.quadraticCurveTo(-a, a, -a, a - r); s.lineTo(-a, -a + r); s.quadraticCurveTo(-a, -a, -a + r, -a); return new THREE.ShapeGeometry(s, 3); });
  // 2×2: 絵の面ごとに1枚の画像を使い、ステッカーは4分の1ずつ切り出す
  const trainMap = color => (Train.FACES[color].map ||= (() => { const t = new THREE.CanvasTexture(Train.sheet(color)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; })());
  const quarter = (col, row) => {
    const g = roundTile.clone(), p = g.attributes.position, uv = [];
    for (let i = 0; i < p.count; i++) uv.push(.5 + ((col ? .75 : -.75) + p.getX(i)) / 2.94, .5 + ((row ? -.75 : .75) + p.getY(i)) / 2.94); // Train.crop と同じ割り当て
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g;
  };
  const labelTexture = (() => {
    const memo = {};
    return (text, on) => memo[text + on] ||= (() => {
      const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d');
      g.beginPath(); g.arc(48, 48, 42, 0, 7); g.fillStyle = on ? '#c70b56' : '#fffaf5'; g.fill(); g.lineWidth = 5; g.strokeStyle = on ? '#fff' : '#5b3826'; g.stroke();
      g.fillStyle = on ? '#fff' : '#3b2418'; g.font = '800 54px "Hiragino Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 48, 51);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    })();
  })();

  // 爪: 指先の背側の表面を測り、そのカーブに沿わせた薄い板。[幅, 長さ, 先端の位置] は成人の平均的な比率から
  const NAIL = { thumb: [.62, .64, -.43], index: [.46, .54, -.5], middle: [.48, .56, -.54], ring: [.45, .53, -.5], pinky: [.36, .43, -.42] };
  const nailShape = f => {
    const [width, length, tipZ] = NAIL[f], T = HandMesh.joints[HandRig.chain(f).at(-1)], P = MESH.position, pts = [];
    const local = i => { const d = [0, 1, 2].map(a => P[i * 3 + a] - T.p[a] * HandRig.SCALE); return [0, 1, 2].map(c => d[0] * T.r[c] + d[1] * T.r[c + 3] + d[2] * T.r[c + 6]); };
    const tris = []; for (let i = 0; i < MESH.index.length; i += 3) { const t = [0, 1, 2].map(k => local(MESH.index[i + k])); if (t.every(v => Math.hypot(...v) < 1.4)) tris.push(t); }
    const top = (x, z) => { let h = -9; for (const [a, b, c] of tris) { const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]); if (Math.abs(d) < 1e-9) continue; const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d, v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d; if (u >= 0 && v >= 0 && u + v <= 1) h = Math.max(h, u * a[1] + v * b[1] + (1 - u - v) * c[1]); } return h; };
    // 左右の中心をとり、表面の高さを滑らかな曲面(1, x, x², z, z²)で近似する
    let cx = 0; { let lo = 9, hi = -9; for (let x = -.6; x <= .6; x += .02) if (top(x, tipZ + length * .6) > -.05) { lo = Math.min(lo, x); hi = Math.max(hi, x); } cx = (lo + hi) / 2; }
    const basis = (x, z) => [1, x, x * x, z, z * z], A = Array.from({ length: 5 }, () => new Array(6).fill(0));
    for (let i = -6; i <= 6; i++) for (let k = 1; k <= 12; k++) { const x = i / 6 * width / 2, z = k / 12 * length, h = top(cx + x, tipZ + z); if (h < -1) continue; const q = basis(x, z); for (let r = 0; r < 5; r++) { for (let c = 0; c < 5; c++) A[r][c] += q[r] * q[c]; A[r][5] += q[r] * h; } }
    for (let r = 0; r < 5; r++) { A[r][r] += 1e-6; for (let k = 0; k < 5; k++) if (k !== r) { const m = A[k][r] / A[r][r]; for (let c = r; c < 6; c++) A[k][c] -= m * A[r][c]; } }
    const co = A.map((r, i) => r[5] / r[i]), height = (x, z) => basis(x, z).reduce((s, v, i) => s + v * co[i], 0);
    // 輪郭: 根元は丸い甘皮、両脇はほぼまっすぐ、先はゆるい弧
    const U = 16, W = 18, pos = [], rims = [], col = [], idx = [], c = new THREE.Color(), bed = new THREE.Color('#efb3a0'), moon = new THREE.Color('#f8dccd'), edge = new THREE.Color('#fff3ea');
    for (let k = 0; k <= W; k++) for (let i = 0; i <= U; i++) {
      const u = i / U * 2 - 1, v = k / W, half = width / 2 * (.93 + .07 * Math.sin(Math.PI * v));
      const front = length * .1 * u * u, rear = length * (1 - .3 * (1 - Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 2.6)))), z = front + (rear - front) * v, x = u * half;
      const rim = Math.min(1, (1 - Math.abs(u)) * 5, (1 - v) * 6); // 縁は皮膚にもぐらせる
      const fit = height(x, z), skin = top(cx + x, tipZ + z); // 近似した曲面が皮膚より低い所は、皮膚に合わせて持ち上げる
      pos.push(cx + x, Math.max(fit, Math.min(skin, fit + .08)), tipZ + z); rims.push(rim);
      c.copy(bed).lerp(moon, v > .8 ? Math.min(1, (v - .8) * 7) * Math.max(0, 1 - Math.abs(u) * 1.3) : 0).lerp(edge, v < .07 ? .9 : 0); col.push(c.r, c.g, c.b);
      if (k < W && i < U) { const a = k * (U + 1) + i, b = a + U + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    }
    const at = (k, i) => Math.max(0, Math.min(W, k)) * (U + 1) + Math.max(0, Math.min(U, i));
    for (let n = 0; n < 3; n++) { // ならして、つるっとした面にする
      const y = pos.filter((_, i) => i % 3 === 1);
      for (let k = 0; k <= W; k++) for (let i = 0; i <= U; i++) pos[at(k, i) * 3 + 1] = Math.max(y[at(k, i)] - .004, (y[at(k, i)] * 2 + y[at(k - 1, i)] + y[at(k + 1, i)] + y[at(k, i - 1)] + y[at(k, i + 1)]) / 6);
    }
    rims.forEach((r, i) => { pos[i * 3 + 1] += r > 0 ? .008 + .02 * r : -.014; });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  };
  const NAILS = Object.fromEntries(FINGER.map(f => [f, nailShape(f)]));
  class Hand {
    constructor(scene, side) {
      this.side = side; this.sx = side === 'R' ? 1 : -1;
      const g = this.geo = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3));
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3));
      const idx = MESH.index.slice(); if (side === 'L') for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]];
      g.setIndex(new THREE.BufferAttribute(idx, 1));
      const m = this.mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62 }));
      m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m);
      const sleeve = this.sleeve = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.5, 9, 28, 1), new THREE.MeshStandardMaterial({ color: '#55606c', roughness: .9 }));
      sleeve.castShadow = true; scene.add(sleeve);
      this.nails = Object.fromEntries(FINGER.map(f => { const n = new THREE.Mesh(NAILS[f], new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .32, side: THREE.DoubleSide })); n.receiveShadow = true; n.matrixAutoUpdate = false; scene.add(n); return [f, n]; }));
      this.labels = Object.fromEntries(FINGER.map(f => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTexture(Fingers.SHORT[f], false) })); s.scale.setScalar(.56); scene.add(s); return [f, s]; }));
    }
    set(pose, heat, shown) {
      const J = HandRig.solve(pose), P = this.geo.attributes.position, C = this.geo.attributes.color;
      HandRig.skin(J, P.array, this.side === 'L'); P.needsUpdate = true;
      const c = new THREE.Color();
      for (let i = 0; i < COUNT; i++) { let h = 0; FINGER.forEach((f, k) => { if (heat[f]) h += heat[f] * OWN[k][i]; }); c.copy(SKIN).lerp(PUSH, Math.min(1, h)); C.setXYZ(i, c.r, c.g, c.b); }
      C.needsUpdate = true;
      this.geo.computeVertexNormals();
      const N = this.geo.attributes.normal, sum = new Float32Array(COUNT * 3);
      for (let i = 0; i < COUNT; i++) for (let a = 0; a < 3; a++) sum[SEAM[i] * 3 + a] += N.array[i * 3 + a];
      for (let i = 0; i < COUNT; i++) { const s = SEAM[i] * 3, l = Math.hypot(sum[s], sum[s + 1], sum[s + 2]) || 1; N.setXYZ(i, sum[s] / l, sum[s + 1] / l, sum[s + 2] / l); }
      const sx = this.sx, at = p => V(p[0] * sx, p[1], p[2]);
      // 袖: 手首から、体のある手前下へ
      const w = at(J.wrist.p), z = V(J.wrist.r[2] * sx, J.wrist.r[5], J.wrist.r[8]);
      const dir = z.multiplyScalar(.8).add(V(sx * .25, -.42, .75)).normalize();
      this.sleeve.position.copy(w).addScaledVector(dir, 4.5 + .25);
      this.sleeve.quaternion.setFromUnitVectors(V(0, -1, 0), dir);
      for (const f of FINGER) { // 爪は指先の骨と一緒に動く（左手は x を反転）
        const T = J[HandRig.chain(f).at(-1)], r = T.r, p = T.p;
        this.nails[f].matrix.set(sx * r[0], sx * r[1], sx * r[2], sx * p[0], r[3], r[4], r[5], p[1], r[6], r[7], r[8], p[2], 0, 0, 0, 1);
        this.nails[f].matrixWorldNeedsUpdate = true;
        this.nails[f].material.color.set('#fff').lerp(new THREE.Color('#ffd3e6'), heat[f] || 0);
      }
      for (const f of FINGER) {
        const s = this.labels[f], ch = HandRig.chain(f), n = ch.length, a = J[ch[n - 2]], b = J[ch[n - 3]];
        const up = [a.r[1], a.r[4], a.r[7]], k = f === 'thumb' ? .25 : .45;
        s.position.copy(at(a.p.map((v, i) => v + (b.p[i] - v) * k + up[i] * .62)));
        const on = heat[f] > .5; if (s.on !== on) { s.material.map = labelTexture(Fingers.SHORT[f], on); s.on = on; }
        s.visible = shown;
      }
    }
  }

  class View3D {
    constructor(canvas, step, home, size = 3) {
      this.canvas = canvas; this.step = step; this.home = home || Draw.HOME_VIEW; this.view = { ...this.home };
      this.size = size; const two = size === 2; this.state = two ? Train.solved() : Cube.solved(); this.turn = null; this.hint = null; this.hands = null;
      const r = this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
      r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
      const s = this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(24, 1, 1, 100);
      s.add(new THREE.HemisphereLight('#ffffff', '#b9a99c', 2.1));
      const sun = this.sun = new THREE.DirectionalLight('#fff', 2.1); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 5; sun.shadow.bias = -.0006; sun.shadow.normalBias = .04;
      Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 50 }); s.add(sun, sun.target);
      // キューブ: 層ごとに回せるよう、27個の黒い箱と54枚のステッカー（2×2 は8個と24枚）
      this.layer = new THREE.Group(); this.fixed = new THREE.Group(); s.add(this.layer, this.fixed);
      const black = new THREE.MeshStandardMaterial({ color: '#17191c', roughness: .55 }), row = two ? [-1, 1] : [-1, 0, 1], w = two ? .75 : 1, side = two ? 1.485 : .985, box = new THREE.BoxGeometry(side, side, side);
      this.cubies = []; for (const x of row) for (const y of row) for (const z of row) { const m = new THREE.Mesh(box, black); m.position.set(x * w, y * w, z * w); m.castShadow = m.receiveShadow = true; m.pos = [x, y, z]; this.cubies.push(m); }
      this.stickers = this.state.map(k => { const a = two && Train.art(k), m = new THREE.Mesh(two ? quarter(a.col, a.row) : roundRect, new THREE.MeshStandardMaterial({ roughness: .5 })); m.receiveShadow = true; return m; });
      this.arrow = new THREE.Group(); s.add(this.arrow);
      this.handL = new Hand(s, 'L'); this.handR = new Hand(s, 'R');
      this.ro = new ResizeObserver(() => this.draw()); this.ro.observe(canvas);
    }
    destroy() { this.ro.disconnect(); this.renderer.dispose(); this.renderer.forceContextLoss(); }
    drawArrow() {
      this.arrow.clear();
      const m = this.hint; if (!m || this.turn) return;
      const E = 1.53, back = this.home === Draw.BACK_VIEW;
      const base = Draw.arrowPath(m.axis, back);
      for (const layer of m.layers) {
        if (this.size === 2 && !layer) continue;
        const l = this.size === 2 ? layer * .75 : layer;
        let pts = base.map(([a, b]) => m.axis === 0 ? V(l, a, b) : m.axis === 1 ? V(a, l, b) : V(a, b, l));
        if (m.dir > 0) pts.reverse();
        const [a, k, b] = pts, u = b.clone().sub(k).normalize(), n = k.clone().multiply(V(...[0, 1, 2].map(i => Math.abs(k.getComponent(i)) > 1.45 && Math.abs(b.getComponent(i)) > 1.45 ? 1 : 0))).normalize();
        const n0 = k.clone().multiply(V(...[0, 1, 2].map(i => Math.abs(k.getComponent(i)) > 1.45 && Math.abs(a.getComponent(i)) > 1.45 ? 1 : 0))).normalize();
        const bar = (p, q, nn, w, lift, color) => {
          const d = q.clone().sub(p), side = d.clone().normalize().cross(nn).multiplyScalar(w / 2), o = nn.clone().multiplyScalar(lift);
          this.flat([p.clone().add(side), p.clone().sub(side), q.clone().sub(side), q.clone().add(side)].map(v => v.add(o)), color);
        };
        const heads = m.times === 2 ? [0, .5] : [0];
        for (const [w, lift, color, g] of [[.3, .015, '#ffffff', .08], [.15, .03, '#16181b', 0]]) {
          bar(a.clone().addScaledVector(k.clone().sub(a).normalize(), -g), k.clone().addScaledVector(k.clone().sub(a).normalize(), .02), n0, w, lift, color);
          bar(k.clone().addScaledVector(u, -.02), b.clone().addScaledVector(u, -.2), n, w, lift, color);
          for (const h of heads) {
            const tip = b.clone().addScaledVector(u, .28 + g * 1.6 - h), side = u.clone().cross(n).multiplyScalar(.31 + g * 1.5), foot = tip.clone().addScaledVector(u, -(.5 + g * 2.4)), o = n.clone().multiplyScalar(lift + (h ? .002 : .001));
            this.flat([tip, foot.clone().add(side), foot.clone().sub(side)].map(v => v.clone().add(o)), color);
          }
        }
      }
    }
    flat(pts, color) {
      const g = new THREE.BufferGeometry().setFromPoints(pts); g.setIndex(pts.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]);
      this.arrow.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })));
    }
    draw() {
      const r = this.canvas.getBoundingClientRect(); if (!r.width || !r.height) return;
      if (this.w !== r.width || this.h !== r.height) { this.w = r.width; this.h = r.height; this.renderer.setSize(r.width, r.height, false); }
      const t = this.turn;
      this.layer.rotation.set(0, 0, 0); if (t) this.layer.rotation['xyz'[t.move.axis]] = t.angle;
      const home = p => t && t.move.layers.includes(p[t.move.axis]) ? this.layer : this.fixed;
      for (const c of this.cubies) home(c.pos).add(c);
      this.state.forEach((k, i) => {
        const m = this.stickers[i]; home(k.pos).add(m);
        if (this.size === 2) {
          const map = Train.dim(k, this.step) ? null : trainMap(k.color), { right, up } = Train.art(k);
          if (m.material.map !== map) { m.material.map = map; m.material.needsUpdate = true; }
          m.material.color.set(map ? '#fff' : COLORS.dim);
          m.position.set(...k.pos.map((v, a) => v * .75 + k.n[a] * .7465)); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(...right), V(...up), V(...k.n)));
          return;
        }
        m.material.color.set(colorOf(k, this.step));
        m.position.set(...k.pos.map((v, a) => v + k.n[a] * .4965)); m.quaternion.setFromUnitVectors(V(0, 0, 1), V(...k.n));
      });
      this.drawArrow();
      for (const [h, side] of [[this.handL, 'L'], [this.handR, 'R']]) { const d = this.hands && this.hands[side]; h.set(d ? d.pose : HandPoses['grip' + side], d ? d.heat : {}, true); }
      // カメラ: draw.js と同じ回し方
      const eye = Cube.rotate(Cube.rotate([0, 0, 1], 0, -this.view.pitch), 1, -this.view.yaw), a = this.w / this.h;
      const wide = 6.8, tall = 6.8, half = Math.max(tall / 2, wide / 2 / a), dist = half / Math.tan(12 * Math.PI / 180);
      this.camera.aspect = a; this.camera.position.set(...eye.map(v => v * dist)); this.camera.lookAt(0, -.1, 0); this.camera.updateProjectionMatrix();
      this.sun.position.set(eye[0] * 9 - eye[2] * 5, 16, eye[2] * 9 + eye[0] * 5);
      this.renderer.render(this.scene, this.camera);
    }
  }
  const ok = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
  root.View3D = ok ? View3D : null;
})(window);
