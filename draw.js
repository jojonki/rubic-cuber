// 図の描画: 真上から見た図(SVG)、回転記号アイコン(SVG)、立体キューブ(canvas)
(function (root) {
  const COLORS = { yellow: '#ffd400', white: '#f6f6f1', green: '#00a04a', blue: '#1259d6',
    orange: '#ff7b0f', red: '#d0202b', dim: '#747b83' };
  const PLASTIC = '#16181b';

  // そのSTEPで見なくていいステッカーを灰色にする
  function colorOf(k, step) {
    if (!step || k.home[1] < 1) return COLORS[k.color];
    const corner = k.home[0] !== 0 && k.home[2] !== 0;
    if (k.homeN[1] === 1) return step === 1 && corner ? COLORS.dim : COLORS[k.color];
    return step === 4 || (step === 3 && corner) ? COLORS[k.color] : COLORS.dim;
  }

  // 2×2（トレインキューブ）を真上から見た図。上を向いた面には絵、側面には色の帯
  function trainTop(state, step) {
    const C = 45, parts = [];
    for (const k of state) {
      if (k.pos[1] !== 1) continue;
      const cx = 60 + k.pos[0] * C / 2, cy = 60 + k.pos[2] * C / 2, off = Train.dim(k, step), fill = off ? COLORS.dim : Train.FACES[k.color].bg;
      if (k.n[1] === 1) {
        parts.push(`<rect x="${cx - 21.6}" y="${cy - 21.6}" width="43.2" height="43.2" rx="2.5" fill="${fill}"/>`);
        if (off) continue;
        const { right, col, row } = Train.art(k), turn = Math.round(Math.atan2(right[2], right[0]) * 180 / Math.PI), c = Train.crop(col, row, .7);
        parts.push(`<g transform="translate(${cx} ${cy}) rotate(${turn})"><svg x="-21" y="-21" width="42" height="42" viewBox="${[c.x, c.y, c.size, c.size].map(v => v * 200).join(' ')}"><image href="${Train.url(k.color)}" width="200" height="200"/></svg></g>`);
      } else {
        const nx = k.n[0], nz = k.n[2], w = nx ? 9 : 39, h = nx ? 39 : 9;
        parts.push(`<rect x="${cx + nx * 31 - w / 2}" y="${cy + nz * 31 - h / 2}" width="${w}" height="${h}" rx="2.5" fill="${fill}"${off ? ' opacity=".35"' : fill === Train.FACES.yellow.bg ? ' class="dark"' : ''}/>`);
      }
    }
    return `<svg class="top-view" viewBox="0 0 120 120" aria-hidden="true"><rect x="13" y="13" width="94" height="94" rx="8" fill="${PLASTIC}"/>${parts.join('')}</svg>`;
  }

  function topView(state, step) {
    const C = 30, O = 15, parts = [];
    const center = (x, z) => [O + (x + 1.5) * C, O + (z + 1.5) * C];
    for (const k of state) {
      if (k.pos[1] !== 1) continue;
      const [cx, cy] = center(k.pos[0], k.pos[2]), fill = colorOf(k, step);
      if (k.n[1] === 1) parts.push(`<rect x="${cx - 13.5}" y="${cy - 13.5}" width="27" height="27" rx="4" fill="${fill}"/>`);
      else {
        const nx = k.n[0], nz = k.n[2], w = nx ? 8 : 25, h = nx ? 25 : 8;
        const x = cx + nx * 21.5, y = cy + nz * 21.5;
        parts.push(`<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="2.5" fill="${fill}"${fill === COLORS.dim ? ' opacity=".35"' : ''}/>`);
      }
    }
    if (step >= 3) for (const k of state) {
      const corner = k.home[0] !== 0 && k.home[2] !== 0;
      if (k.homeN[1] !== 1 || String(k.pos) === String(k.home) || corner !== (step === 3)) continue;
      const a = center(k.pos[0], k.pos[2]), b = center(k.home[0], k.home[2]);
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
      const p = [a[0] + u[0] * 5, a[1] + u[1] * 5], q = [b[0] - u[0] * 3, b[1] - u[1] * 3];
      const wing = s => `${q[0] - u[0] * 8 + s * u[1] * 5},${q[1] - u[1] * 8 - s * u[0] * 5}`;
      parts.push(`<path d="M${p}L${q[0] - u[0] * 6},${q[1] - u[1] * 6}" stroke="${PLASTIC}" stroke-width="3"/><path d="M${q}L${wing(1)}L${wing(-1)}Z" fill="${PLASTIC}"/>`);
    }
    return `<svg class="top-view" viewBox="0 0 120 120" aria-hidden="true"><rect x="13" y="13" width="94" height="94" rx="7" fill="${PLASTIC}"/>${parts.join('')}</svg>`;
  }

  // 正面から見た3x3に、動く層と向きを描いたアイコン
  function glyph(name) {
    const f = name[0], prime = name.includes("'"), dbl = name.includes('2');
    const cols = { R: [2], L: [0], M: [1], r: [1, 2] }[f], rows = { U: [0], D: [2], y: [0, 1, 2] }[f];
    let cells = '', arrow;
    for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) {
      const on = cols ? cols.includes(x) : rows ? rows.includes(y) : true;
      cells += `<rect class="${on ? 'on' : 'off'}" x="${3 + x * 10}" y="${3 + y * 10}" width="9" height="9" rx="1.5"/>`;
    }
    const head = (x, y, a) => `<path class="head" transform="translate(${x} ${y}) rotate(${a})" d="M-3.6 3.2L0-3.2 3.6 3.2Z"/>`;
    if (cols) {
      const up = (f === 'R' || f === 'r') !== prime, x = 7.5 + 10 * (cols[0] + cols[cols.length - 1]) / 2;
      arrow = `<path class="line" d="M${x} ${up ? 29 : 6}V${up ? 11 : 24}"/>` + head(x, up ? 8 : 27, up ? 0 : 180) + (dbl ? head(x, up ? 14.5 : 20.5, up ? 0 : 180) : '');
    } else if (rows) {
      const right = (f === 'D') !== prime, y = 7.5 + 10 * rows[rows.length >> 1];
      arrow = `<path class="line" d="M${right ? 6 : 29} ${y}H${right ? 24 : 11}"/>` + head(right ? 27 : 8, y, right ? 90 : -90) + (dbl ? head(right ? 20.5 : 14.5, y, right ? 90 : -90) : '');
    } else {
      const arc = '<path class="line" d="M10.4 24.6A10 10 0 1 1 24.6 24.6"/>' + head(23.4, 25.8, 222) + (dbl ? head(27.2, 19.6, 195) : '');
      arrow = prime ? `<g transform="translate(35 0) scale(-1 1)">${arc}</g>` : arc;
    }
    const back = f === 'f' ? '<path class="depth" d="M6 1H34V29"/>' : '';
    return `<svg class="glyph" viewBox="0 0 36 35" aria-hidden="true">${back}${cells}${arrow}</svg>`;
  }

  // 1手分の立体図。動く層だけ色をつけて矢印を重ねる。HTMLに置いたあと mountMoves で描く
  const moveFigure = (name, size = 3) => `<canvas class="mini" data-move="${name}" data-size="${size}" aria-hidden="true"></canvas>`;
  // 絵つき説明のコマ。step-g-p = train.js の GUIDES[step] の g 番目の p 枚目
  const panelFigure = (step, g, p) => `<canvas class="mini" data-panel="${step}-${g}-${p}" aria-hidden="true"></canvas>`;
  // トレインキューブの置き方の図。id は train.js の ITEMS
  const trainFigure = id => `<canvas class="mini" data-train="${id}" aria-hidden="true"></canvas>`;
  const cubeFigure = () => '<canvas class="mini" data-cube aria-hidden="true"></canvas>'; // そろった 3×3
  const gripFigure = (back, size = 3) => `<canvas class="mini" data-grip="${back ? 'back' : 'front'}" data-size="${size}" aria-hidden="true"></canvas>`;
  function mountMoves(el) {
    const grips = [...el.querySelectorAll('canvas[data-grip]')].map(c => {
      const back = c.dataset.grip === 'back' ? BACK_VIEW : HOME_VIEW, size = +c.dataset.size, v = window.View3D ? new View3D(c, 0, back, size) : new CubeView(c, 0, back, size);
      v.hands = Fingers.holdHands(0, 0, size); v.draw();
      return v;
    });
    const views = [...el.querySelectorAll('canvas[data-move]')].map(c => {
      const v = new CubeView(c, 0, undefined, +c.dataset.size), m = Cube.parseMove(c.dataset.move);
      v.focus = v.hint = m; v.draw();
      return v;
    });
    const cubes = [...el.querySelectorAll('canvas[data-cube]')].map(c => { const v = new CubeView(c, 0); v.draw(); return v; });
    const trains = [...el.querySelectorAll('canvas[data-train]')].map(c => {
      const p = Train.ITEMS.find(p => p.id === c.dataset.train), v = new CubeView(c, p ? p.step : 0, undefined, 2);
      if (p) v.state = Train.startOf(p);
      v.draw();
      return v;
    });
    const panels = [...el.querySelectorAll('canvas[data-panel]')].map(c => {
      const [step, g, i] = c.dataset.panel.split('-'), { view, ...p } = step === 'choice' ? Train.panelView(Train.CHOICE[i], i) : Train.panelView(Train.GUIDES[step].list[g].panels[i], step), v = new CubeView(c, 1, { below: BELOW_VIEW, back: BACK_VIEW, left: LEFT_VIEW }[view], 2);
      Object.assign(v, p); v.draw();
      return v;
    });
    return () => [...grips, ...views, ...cubes, ...trains, ...panels].forEach(v => v.destroy());
  }

  const HOME_VIEW = { yaw: -0.52, pitch: 0.56 };
  const BACK_VIEW = { yaw: Math.PI - 0.52, pitch: 0.5 }; // 奥・左・上が見える
  const LEFT_VIEW = { yaw: 0.52, pitch: 0.56 }; // 手前・左・上が見える
  const BELOW_VIEW = { yaw: -0.52, pitch: -0.72 }; // 手前・右・下が見える
  const CAM = 9;

  // 層に沿う矢印の道すじ（時計回りの R/U/F の向き）
  const arrowPath = (axis, back, E = 1.54) => (back
    ? { 0: [[E, .9], [E, -E], [-.9, -E]], 1: [[-E, .9], [-E, -E], [.9, -E]], 2: [[-E, -.9], [-E, E], [.9, E]] }
    : { 0: [[-.9, E], [E, E], [E, -.9]], 1: [[E, -.9], [E, E], [-.9, E]], 2: [[-.9, E], [E, E], [E, -.9]] })[axis];

  class CubeView {
    constructor(canvas, step, home = HOME_VIEW, size = 3) {
      this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.step = step;
      this.home = home; this.view = { ...home }; this.size = size; this.state = size === 2 ? Train.solved() : Cube.solved(); this.turn = null; this.hint = null;
      this.ro = new ResizeObserver(() => this.draw()); this.ro.observe(canvas);
    }
    destroy() { this.ro.disconnect(); }
    toCam(p) { return Cube.rotate(Cube.rotate(p, 1, this.view.yaw), 0, this.view.pitch); }
    project(p) {
      const v = this.toCam(p), s = this.scale * CAM / (CAM - v[2]);
      return [this.w / 2 + v[0] * s, this.h / 2 - v[1] * s];
    }
    poly(pts, fill, round) {
      const c = this.ctx, q = pts.map(p => this.project(p));
      const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      c.beginPath();
      q.forEach((p, i) => {
        const a = mix(p, q[(i + 3) % 4], round), b = mix(p, q[(i + 1) % 4], round);
        i ? c.lineTo(...a) : c.moveTo(...a);
        c.quadraticCurveTo(...p, ...b);
      });
      c.closePath(); c.fillStyle = fill; c.fill();
    }
    // 絵の4分の1を、傾いた四角形に合わせて貼る（三角形2つに分けてゆがみをなくす）
    image(img, sx, sy, s, pts) {
      const c = this.ctx, q = pts.map(p => this.project(p));
      for (const [i, j, k, flip] of [[0, 1, 3, 0], [2, 3, 1, 1]]) {
        const [o, a, b] = [q[i], q[j], q[k]], g = 1 / s;
        c.save(); c.beginPath(); c.moveTo(...o); c.lineTo(...a); c.lineTo(...b); c.closePath(); c.clip();
        c.transform((a[0] - o[0]) * g, (a[1] - o[1]) * g, (b[0] - o[0]) * g, (b[1] - o[1]) * g, o[0], o[1]);
        if (flip) { c.translate(s, s); c.rotate(Math.PI); }
        c.drawImage(img, sx, sy, s, s, 0, 0, s, s); c.restore();
      }
    }
    draw() {
      const r = this.canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
      if (!r.width || !r.height) return;
      this.w = r.width; this.h = r.height;
      this.canvas.width = Math.round(r.width * dpr); this.canvas.height = Math.round(r.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.scale = Math.min(this.w / 5.2, this.h / 5.3);
      const eye = Cube.rotate(Cube.rotate([0, 0, CAM], 0, -this.view.pitch), 1, -this.view.yaw);
      const axis = this.turn ? this.turn.move.axis : 0;
      // 回転軸に垂直な3枚の層を、カメラから遠い順に描く（各層は凸なので重なりが正しくなる）
      const two = this.size === 2, W = two ? .75 : 1; // W = 段の中心の位置の倍率
      const layers = (two ? [-1, 1] : [-1, 0, 1]).sort((a, b) => Math.abs(eye[axis] - b * W) - Math.abs(eye[axis] - a * W));
      for (const l of layers) {
        const ang = this.turn && this.turn.move.layers.includes(l) ? this.turn.angle : 0;
        const spin = p => ang ? Cube.rotate(p, axis, ang) : p;
        const face = (center, n, hu, hv, fill, round) => {
          const a = n.findIndex(v => v !== 0), u = (a + 1) % 3, v = (a + 2) % 3;
          const cw = spin(center), nw = spin(n);
          if (nw.reduce((s, x, i) => s + x * (eye[i] - cw[i]), 0) <= 0) return;
          this.poly([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => {
            const p = center.slice(); p[u] += i * hu; p[v] += j * hv; return spin(p);
          }), fill, round);
        };
        for (let a = 0; a < 3; a++) for (const sg of [-1, 1]) {
          const n = [0, 0, 0]; n[a] = sg;
          const c = [0, 0, 0]; c[axis] = l * W;
          c[a] = a === axis ? l * W + sg * W * (two ? 1 : .5) : sg * 1.5;
          const half = d => d === axis ? W * (two ? 1 : .5) : 1.5;
          face(c, n, half((a + 1) % 3), half((a + 2) % 3), PLASTIC, 0.02);
        }
        if (two) for (const k of this.state) {
          if (k.pos[axis] !== l) continue;
          const off = this.focus && !this.focus.layers.includes(k.pos[this.focus.axis]), no = this.lit ? !this.lit(k) : Train.dim(k, this.step);
          const at = k.pos.map((v, i) => v * .75 + k.n[i] * .76);
          face(at, k.n, .72, .72, off ? '#b4bbc2' : no ? COLORS.dim : Train.FACES[k.color].bg, .05);
          if (off || no || this.focus) continue;
          const cw = spin(at), nw = spin(k.n);
          if (nw.reduce((s, x, i) => s + x * (eye[i] - cw[i]), 0) <= 0) continue;
          const { right, up, col, row } = Train.art(k), c = Train.crop(col, row, .71), S = Train.SIZE;
          this.image(Train.sheet(k.color), c.x * S, c.y * S, c.size * S, [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([i, j]) => spin(at.map((v, a) => v + (right[a] * i + up[a] * j) * .71))));
        }
        else for (const k of this.state) if (k.pos[axis] === l)
          face(k.pos.map((v, i) => v + k.n[i] * 0.51), k.n, 0.43, 0.43,
            this.focus && !this.focus.layers.includes(k.pos[this.focus.axis]) ? '#b4bbc2' : colorOf(k, this.step), 0.16);
      }
      this.drawMarks(eye);
      if (this.hint && !this.turn) this.drawHint(this.hint);
    }
    // 2×2 のパーツ（n があればその面）を枠で囲む。同じ側面・同じ段の2マスは1つの横長枠にまとめる
    drawMarks(eye) {
      const marks = this.marks || [], used = new Set();
      for (let i = 0; i < marks.length; i++) {
        if (used.has(i)) continue;
        const m = marks[i], ok = m.ok ?? this.ok;
        let pair = -1;
        if (m.n && !m.n[1]) for (let j = i + 1; j < marks.length; j++) {
          const o = marks[j];
          if (!used.has(j) && o.n && String(o.n) === String(m.n) && o.pos[1] === m.pos[1] && (o.ok ?? this.ok) === ok) { pair = j; break; }
        }
        if (pair >= 0) {
          used.add(pair);
          const f = m.n, at = [f[0] * 1.52, m.pos[1] * .75, f[2] * 1.52];
          if (f.reduce((s, x, a) => s + x * (eye[a] - at[a]), 0) <= 0) continue;
          const [u, v] = [0, 1, 2].filter(a => !f[a]), hu = u === 1 ? .66 : 1.44, hv = v === 1 ? .66 : 1.44;
          this.strokeMarks([[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const p = at.slice(); p[u] += a * hu; p[v] += b * hv; return this.project(p); })], ok, .24, .12);
        } else this.drawMark(m, eye, ok);
      }
    }
    drawMark({ pos, n }, eye, ok = this.ok) {
      const faces = n ? [n] : [0, 1, 2].map(a => [0, 1, 2].map(i => i === a ? pos[i] : 0)), paths = [];
      for (const f of faces) {
        const at = pos.map((v, i) => f[i] ? f[i] * 1.52 : v * .75);
        if (f.reduce((s, x, i) => s + x * (eye[i] - at[i]), 0) <= 0) continue;
        const [u, v] = [0, 1, 2].filter(i => !f[i]);
        paths.push([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const p = at.slice(); p[u] += i * .72; p[v] += j * .72; return this.project(p); }));
      }
      this.strokeMarks(paths, ok, .3, .15);
    }
    strokeMarks(paths, ok, outer, inner) {
      const c = this.ctx;
      c.lineJoin = 'round';
      for (const [color, w] of [['#fff', outer], [ok ? '#0a9d3c' : '#f0267f', inner]]) for (const q of paths) {
        c.beginPath(); q.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.closePath();
        c.strokeStyle = color; c.lineWidth = w * this.scale; c.stroke();
      }
    }
    // 次に動かす層に沿って矢印を描く
    drawHint(m) {
      const c = this.ctx;
      // 裏側の図では、そこから見える奥・左・上の面に沿わせる
      const base = arrowPath(m.axis, this.home === BACK_VIEW);
      for (const layer of m.layers) {
        if (this.size === 2 && !layer) continue;
        const l = this.size === 2 ? layer * .75 : layer;
        // axis0: (y,z) 手前を上がって奥へ / axis1: (x,z) 右奥から手前左へ / axis2: (x,y) 上から右へ
        let pts = base.map(([a, b]) => m.axis === 0 ? [l, a, b] : m.axis === 1 ? [a, l, b] : [a, b, l]);
        if (m.dir > 0) pts = pts.slice().reverse();
        const q = pts.map(p => this.project(p));
        const [a, , b] = [q[0], 0, q[2]], k = q[1];
        const d = Math.hypot(b[0] - k[0], b[1] - k[1]), u = [(b[0] - k[0]) / d, (b[1] - k[1]) / d];
        const z = this.scale / (this.focus ? 34 : 48); // 小さい図では矢印を太めに
        const headAt = (tip, g) => {
          c.beginPath(); c.moveTo(tip[0] + u[0] * 11 * z, tip[1] + u[1] * 11 * z);
          for (const s of [1, -1]) c.lineTo(tip[0] - u[0] * 11 * z + s * u[1] * 13 * z, tip[1] - u[1] * 11 * z - s * u[0] * 13 * z);
          c.closePath(); g();
        };
        const heads = m.times === 2 ? [b, [b[0] - u[0] * 20 * z, b[1] - u[1] * 20 * z]] : [b];
        c.lineJoin = c.lineCap = 'round';
        for (const [color, w] of [['#fff', 13 * z], [PLASTIC, 6 * z]]) {
          c.strokeStyle = c.fillStyle = color;
          c.beginPath(); c.moveTo(...a); c.lineTo(...k); c.lineTo(b[0] - u[0] * 8 * z, b[1] - u[1] * 8 * z);
          c.lineWidth = w; c.stroke();
          c.lineWidth = 7 * z;
          for (const h of heads) headAt(h, () => { c.fill(); if (color === '#fff') c.stroke(); });
        }
      }
    }
  }

  root.Draw = { topView, trainTop, trainFigure, panelFigure, cubeFigure, glyph, moveFigure, gripFigure, mountMoves, CubeView, BACK_VIEW, HOME_VIEW, COLORS, colorOf, arrowPath };
})(window);
