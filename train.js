// トレインキューブ（ポポンデッタの2×2。6面が電車と踏切の絵）の解き方と絵柄。
//   解き方は だーおか【キューブ教室】の2×2 https://www.daaokacubeblog.com/4151/ がもと（セクシームーブと変形セクシームーブだけで解く）
//   持ち方は、白（N700S）が下・黒（踏切）が上・緑（はやぶさ）が手前。3×3の配色の yellow→黒, orange→赤, red→黄 に当たる
(function (root) {
  const SEXY = "R U R' U'", VAR = "F R U R' U' F' U'";
  const sexy = { t: 'sexy', label: 'セクシー', m: SEXY }, vari = { t: 'var', label: '変形セクシー', m: VAR };
  const times = (c, n) => Array(n).fill(c);

  // up = 絵の上側が向く方向（写真で確かめた並び。横の4枚は、白を下にすると上下さかさまに見える）
  const FACES = {
    white: { name: 'N700S', tone: '白', bg: '#f4f5f3', up: [0, 0, 1] },
    yellow: { name: '踏切', tone: '黒', bg: '#26262b', up: [0, 0, -1] },
    green: { name: 'E5 はやぶさ', tone: '緑', bg: '#12b5a2', up: [0, -1, 0] },
    blue: { name: 'E7 かがやき', tone: '青', bg: '#1c50c8', up: [0, -1, 0] },
    orange: { name: 'E6 こまち', tone: '赤', bg: '#d42a33', up: [0, -1, 0] },
    red: { name: 'ドクターイエロー', tone: '黄', bg: '#f2cb1d', up: [0, -1, 0] },
  };

  const STEPS = [
    { n: 0, name: 'はじめに' }, { n: 1, name: '完全1面' }, { n: 2, name: '上の面' }, { n: 3, name: '側面' },
  ];
  const turn = m => ({ label: '上の段', m });
  const swap = [...times(sexy, 3), vari, ...times(sexy, 3)]; // これで「ななめに2つ」の形になる
  const half = [...times(vari, 3), { m: "U'" }]; // 後半と、最後の位置合わせ
  // after = その手順のあとに残る手順（図の始まりの状態を逆算するため）
  const ITEMS = [
    { id: 't-sexy', step: 0, name: 'セクシームーブ', chunks: [sexy], tip: '上、左、下、右。6回くり返すと元に戻る。' },
    { id: 't-var', step: 0, name: '変形セクシームーブ', chunks: [vari], tip: 'セクシームーブを手前の面（F と F\'）ではさみ、最後に上の段を右へ。' },

    { id: 't1-all', step: 1, part: true, name: '1面を通しで見る', hold: '1つ目の白を、左手前の下に置いた所から', tip: '灰色のパーツは気にしなくていい。', chunks: [
      { label: '2つ目を右下へ', m: "U R'" }, ...times(sexy, 2), { label: '持ちかえ', m: 'y' }, { label: '3つ目', m: 'R' }, ...times(sexy, 4), { label: '持ちかえ', m: 'y' }, { label: '4つ目', m: 'U' }, sexy] },
    { id: 't1-down-right', step: 1, group: '右下にあるとき', name: '白が右を向く', count: 'セクシー ×2', hold: '入れたいパーツは右下。白が右を向いている', chunks: times(sexy, 2) },
    { id: 't1-down-front', step: 1, group: '右下にあるとき', name: '白が手前を向く', count: 'セクシー ×4', hold: '入れたいパーツは右下。白が手前を向いている', chunks: times(sexy, 4) },
    { id: 't1-up-right', step: 1, group: '右上にあるとき', name: '白が右を向く', count: 'セクシー ×1', hold: '入れたいパーツは右上。白が右を向いている', chunks: times(sexy, 1) },
    { id: 't1-up-top', step: 1, group: '右上にあるとき', name: '白が上を向く', count: 'セクシー ×3', hold: '入れたいパーツは右上。白が上を向いている', chunks: times(sexy, 3) },
    { id: 't1-up-front', step: 1, group: '右上にあるとき', name: '白が手前を向く', count: 'セクシー ×5', hold: '入れたいパーツは右上。白が手前を向いている', chunks: times(sexy, 5) },

    // key = 黒（踏切）の向き。左手前・右手前・右奥・左奥の順に、0=上 x=左右 z=手前か奥
    { id: 't2-one', step: 2, key: 'x0xz', name: '黒が1つ・Aの形', count: '変形 ×2', hold: '黒を右手前に。左手前の角は、黒が左を向く', chunks: times(vari, 2) },
    { id: 't2-one-4', step: 2, key: 'zx0x', name: '黒が1つ・Bの形', count: '変形 → U2 → 変形', hold: '黒を右奥に。左手前の角は、黒が手前を向く', chunks: [vari, turn('U2'), vari] },
    { id: 't2-side', step: 2, key: 'x00x', name: '黒がとなり・同じ側', count: '変形 ×1', hold: '黒2つを右に。残りの黒は、2つとも左を向く', chunks: [vari] },
    { id: 't2-side-2', step: 2, key: 'xx00', name: '黒がとなり・反対側', count: '変形 → U → 変形 ×3', hold: '黒2つを奥に。残りの黒は、左と右を向く', chunks: [vari, turn('U'), ...times(vari, 3)] },
    { id: 't2-cross', step: 2, key: 'z0x0', name: '黒がななめ', count: '変形 ×3', hold: '左手前の角の黒が、手前を向くように持つ', chunks: times(vari, 3) },
    { id: 't2-none', step: 2, key: 'xzzx', name: '黒がない・1面だけ2枚', count: '変形 → U → 変形', hold: '黒が2枚並んだ面を左に', chunks: [vari, turn('U'), vari] },
    { id: 't2-none-h', step: 2, key: 'zzzz', name: '黒がない・2面に2枚', count: '変形 → U → 変形 → U → 変形', hold: '黒が2枚並んだ面を、手前と奥に', chunks: [vari, turn('U'), vari, turn('U'), vari] },

    { id: 't3-base', step: 3, page: 'base', part: true, name: '下の段を直す（前半）', hold: '下の段にバラバラな面がある', tip: '白を上にしたら、上の段の2マスが同じ色の面を左にする。', chunks: [
      { label: 'ひっくり返す', m: 'z2' }, ...swap], after: [...times(vari, 3), { m: 'z2' }, { m: 'U2' }, { m: 'y' }, ...swap, ...half], next: ['#/2x2/play/t3-base-2', '後半へ'] },
    { id: 't3-base-2', step: 3, page: 'base', part: true, name: '下の段を直す（後半）', hold: '前半が終わったまま、持ちかえない', chunks: [
      ...times(vari, 3), { label: 'もどす', m: 'z2' }], after: [{ m: 'U2' }, { m: 'y' }, ...swap, ...half], next: ['#/2x2/step/3', 'STEP 3 の見分けへ'] },
    { id: 't3-all', step: 3, page: 'pair', part: true, name: '側面の前半を通しで見る', hold: '上は全部黒、横の電車がバラバラ', tip: 'この例では、奥の面の上の2マスがどちらも黄色。ほかの色でもやり方は同じ。', chunks: [
      { label: '色を合わせる', m: 'U2' }, { label: '持ちかえ', m: 'y' }, ...swap], after: half, next: ['#/2x2/play/t3-left-2', '後半へ'] },
    { id: 't3-left', step: 3, page: 'pair', name: '上の側面が1面だけ同じ色', count: 'セクシー×3 ＋ 変形×1 ＋ セクシー×3', hold: '上の側面（2マス）が同じ色の面を左にする（図では黄）', chunks: swap, after: half,
      tip: '終わると上の黒が「ななめ2つ」になる。持ちかえずに後半へ。', next: ['#/2x2/play/t3-left-2', '後半へ'] },
    { id: 't3-left-2', step: 3, page: 'pair', part: true, name: '上の側面が1面のとき（後半）', hold: '前半が終わったまま、持ちかえない', chunks: half,
      tip: '3回続けると横の色もそろう。最後に上の段を回して下の色に合わせれば完成。', next: ['#/2x2/done', '完成！'] },
    { id: 't3-none', step: 3, page: 'none', name: '上の側面が0面（全部バラバラ）', count: 'セクシー×3 ＋ 変形×1 ＋ セクシー×3', hold: '黒を上にして、横はどの向きでもOK', chunks: swap, after: [...times(vari, 3), { m: 'U' }, ...swap, ...half],
      tip: '手順は「1面だけ同じ色」のときと同じ。終わったら、そのまま後半へ。', next: ['#/2x2/play/t3-none-2', '後半へ'] },
    { id: 't3-none-2', step: 3, page: 'none', part: true, name: '上の側面が0面のとき（後半）', hold: '前半が終わったまま、持ちかえない', chunks: [...times(vari, 3), { m: 'U' }], after: [...swap, ...half],
      tip: '上の段を回して下の色に合わせると、1面だけそろう。その面を左にしてもう1セット。', next: ['#/2x2/play/t3-left', 'もう1セット（1面だけのとき）へ'] },
  ];
  // STEP 1 の説明の絵。t1-all の流れを、n手目まで進めた所で切り出す
  //   lit = 色をつける白のパーツ（何個目か）, mark = 囲む場所（[位置, 面] なら1面だけ）, move = 次に回す矢印を出す, view = 見る向き（下・裏・左）
  const DFL = [-1, -1, 1], DFR = [1, -1, 1], UFR = [1, 1, 1], UBR = [1, 1, -1], DBR = [1, -1, -1];
  const HOMES = [[1, -1, -1], [-1, -1, -1], [-1, -1, 1], [1, -1, 1]]; // 1〜4個目のパーツの完成位置
  const GUIDE = [
    { title: '1つ目を決める', text: '白のパーツならどれでもいい。左手前の下に置いて、ここを動かさないように進める。', panels: [
      { n: 0, lit: 1, mark: DFL, cap: '左手前の下に置く' }, { n: 0, lit: 1, mark: [DFL, [0, -1, 0]], view: 'below', cap: '下から見ると<br>白が下向き' }] },
    { title: '2つ目を右下へ運ぶ', text: '右の列と上の段だけを回す。白の向きは気にしない。', small: '探すパーツが左奥の下にあるときは、先に奥の面を1回まわして動かす。', panels: [
      { n: 0, lit: 1, mark: [DFL, [0, 0, 1]], cap: '手前の色を見る<br>（この図では青）' }, { n: 0, lit: 2, mark: UBR, move: true, cap: '「白と青」を探して<br>上の段を回す' },
      { n: 1, lit: 2, mark: UFR, move: true, cap: '右の列を下へ' }, { n: 2, lit: 2, mark: DFR, cap: '右手前の下に着いた' }] },
    { title: '入るまでセクシームーブ', text: '2回か4回で必ず入る。途中で上に行っても、そのまま続ける。', panels: [
      { n: 2, lit: 2, mark: DFR, cap: 'はじめ<br>白が横を向いている' }, { n: 6, lit: 2, mark: 2, cap: '1回目<br>まだ上にいる' }, { n: 10, lit: 2, mark: DFR, ok: true, cap: '2回目で入った<br>手前の青が2つそろう' }] },
    { title: '3つ目：持ちかえて、同じことをする', text: 'キューブごと回して右の面を手前にすると、右下がまた空く。', panels: [
      { n: 10, lit: 2, move: true, cap: 'キューブごと回して<br>右の面を手前へ' }, { n: 11, lit: 2, mark: DFR, cap: '次に入れるのはここ<br>左下の色は黄' },
      { n: 11, lit: 3, mark: DBR, move: true, cap: '「白と黄」を探して<br>右下へ運ぶ' }, { n: 28, lit: 3, mark: DFR, ok: true, cap: 'セクシームーブ<br>4回で入った' }] },
    { title: '4つ目：右上から入れる', text: 'もう一度持ちかえる。最後の白は、上の段にあれば右手前へ。もう右下にあるなら、そのまま始める。', panels: [
      { n: 28, lit: 3, move: true, cap: 'もう一度<br>右の面を手前へ' }, { n: 29, lit: 4, mark: UBR, move: true, cap: '最後の白を<br>上の段で右手前へ' },
      { n: 30, lit: 4, mark: UFR, cap: 'ここからセクシームーブ<br>1〜5回' }, { n: 34, lit: 4, ok: true, cap: '入った<br>横の色も2つずつそろう' }, { n: 34, lit: 4, view: 'below', ok: true, cap: '下から見ると<br>N700Sが完成' }] },
  ];
  // STEP 3 の説明の絵。t3-all と、そのあとの後半の流れ
  const BL = [-1, 1, -1], FL = [-1, 1, 1], BK = [0, 0, -1], FT = [0, 0, 1], LT = [-1, 0, 0];
  const GUIDE3 = [
    { title: '上の側面が同じ色の面を左にする', text: '横の4面をぐるっと見て、上の側面（2マス）が同じ色の面を探し、左にくるように持つ。', panels: [
      { n: 0, cap: '上は全部黒<br>横がバラバラ' }, { n: 0, view: 'back', mark: [[BL, BK], [UBR, BK]], ok: true, cap: '奥の面を見ると<br>上の側面が黄色' },
      { n: 0, move: true, cap: '下が黄の面まで<br>上の段を回す' }, { n: 1, mark: [[FL, FT], [UFR, FT]], ok: true, cap: '黄の面が<br>丸ごとそろった' },
      { n: 1, move: true, cap: 'キューブごと回して<br>黄を左へ' }, { n: 2, view: 'left', mark: [[FL, LT], [BL, LT]], ok: true, cap: '黄が左<br>この向きで始める' }] },
    { title: '前半', text: '持ちかえずに続ける。途中で白の面が崩れて見えても大丈夫。', panels: [
      { n: 2, cap: 'はじめ' }, { n: 14, cap: 'セクシームーブ<br>3回' }, { n: 21, cap: '変形セクシームーブ<br>1回' }, { n: 33, cap: 'セクシームーブ<br>3回' }] },
    { title: '後半', text: '同じ向きのまま、変形セクシームーブを3回。', panels: [
      { n: 40, cap: '変形セクシームーブ<br>1回目' }, { n: 47, cap: '2回目' }, { n: 54, move: true, cap: '3回目で絵がそろう<br>上の段を回して合わせる' }, { n: 55, ok: true, cap: '完成' }] },
  ];
  const GUIDE_NONE = [
    { title: '前半と後半を1セットやる', text: '黒を上にして、横の4面のどれを手前にしてもいい。', panels: [
      { n: 0, mark: [[FL, FT], [UFR, FT]], cap: 'どの面も上の側面が<br>ちがう色' }, { n: 31, cap: '前半<br>セクシー3回・変形1回・セクシー3回' }, { n: 52, cap: '後半<br>変形セクシームーブ3回' }] },
    { title: '上の側面が1面だけそろう', text: '同じ色の面を探して左にし、もう1セットやると完成。', panels: [
      { n: 52, move: true, cap: '下の色と合うまで<br>上の段を回す' }, { n: 53, view: 'left', mark: [[FL, LT], [BL, LT]], ok: true, cap: 'そろった面を左にして<br>もう1セット' }] },
  ];
  const GUIDE_BASE = [
    { title: 'ひっくり返して白を上にする', text: '白い面はそろっていても、横のパーツの場所が入れかわっている。STEP 1 からやり直さなくていい。', small: '白を上にしたあと、どの面も上の2マスがちがう色なら向きはどこでもいい。1セットやったあと、もう一度この手順をやる。', panels: [
      { n: 0, mark: [[DFL, FT], [DFR, FT]], cap: '下の2マスが<br>ちがう色' }, { n: 0, move: true, cap: '手前の面はそのまま<br>上下をひっくり返す' },
      { n: 1, cap: '白が上になる' }, { n: 1, view: 'left', mark: [[FL, LT], [BL, LT]], ok: true, cap: '上の2マスが同じ色の面を<br>左にして持つ' }] },
    { title: '前半と後半を1セットやる', text: 'セクシー3回・変形1回・セクシー3回、続けて変形3回。途中で崩れて見えても、黒の面は元に戻る。', panels: [
      { n: 32, cap: '前半が終わった' }, { n: 53, mark: [[FL, FT], [UFR, FT]], ok: true, cap: '後半が終わった<br>白のすぐ下がそろう' },
      { n: 53, move: true, cap: '上下を元にもどす' }, { n: 54, mark: [[DFL, FT], [DFR, FT]], ok: true, cap: '下の段が直った' }] },
  ];
  const GUIDES = { 1: { id: 't1-all', list: GUIDE }, pair: { id: 't3-all', list: GUIDE3 }, none: { id: 't3-none', list: GUIDE_NONE }, base: { id: 't3-base', list: GUIDE_BASE } };
  // STEP 3 の見分けの絵
  const CHOICE = { base: { n: 0, mark: [[DFL, FT], [DFR, FT]] }, pair: { n: 1, mark: [[FL, FT], [UFR, FT]], ok: true }, none: { n: 0, mark: [[FL, FT], [UFR, FT]] } };

  // STEP 2 の形しらべ: 黒の向き（key）から、いちばん短い手順を引く。完成形から逆にたどって、27通り全部を作っておく
  const CORNERS = [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]];
  const keyOf = s => CORNERS.map(p => { const n = s.find(k => String(k.pos) === String(p) && k.color === 'yellow')?.n; return !n ? '?' : n[1] ? '0' : n[0] ? 'x' : 'z'; }).join('');
  let paths = null;
  function pathOf(key) {
    if (!paths) {
      paths = new Map(); const queue = [[solved(), [], 0]];
      while (queue.length) {
        queue.sort((a, b) => a[2] - b[2]);
        const [s, p, cost] = queue.shift(), k = keyOf(s);
        if (paths.has(k)) continue;
        paths.set(k, p);
        const back = (m, c) => queue.push([Cube.apply(s, Cube.invert(Cube.parse(m))), [m, ...p], cost + c]);
        back(VAR, 100); if (p[0] === VAR) for (const u of ['U', "U'", 'U2']) back(u, 1);
      }
    }
    return paths.get(key);
  }
  // 上の段を U で回したときの key。どの形の向き違いかを探すのに使う
  const spinKey = k => [k[1], k[2], k[3], k[0]].map(c => ({ x: 'z', z: 'x' })[c] || c).join('');
  // どの形を、上の段を何で回せば一覧の図と同じ向きになるか
  function matchOf(key) { for (let i = 0, k = key; i < 4; i++, k = spinKey(k)) { const shape = ITEMS.find(p => p.key === k); if (shape) return { shape, first: ['', 'U', 'U2', "U'"][i] }; } return null; }
  const shapeOf = key => matchOf(key)?.shape;
  function turnItem(key) {
    const hit = pathOf(key) && matchOf(key);
    return hit && { id: 'o-' + key, step: 2, name: hit.shape.name, hold: '図と同じ向きのまま', chunks: [...(hit.first ? [{ label: '向きを合わせる', m: hit.first }] : []), ...hit.shape.chunks] };
  }
  function panelView(p, step = 1) {
    const it = ITEMS.find(x => x.id === GUIDES[step].id), moves = Cube.parse([it, { chunks: it.after || [] }].map(algOf).join(' ').trim()), state = Cube.apply(startOf(it), moves.slice(0, p.n));
    const lit = HOMES.slice(0, p.lit).map(String);
    // mark が数字なら、そのパーツがいまいる場所を囲む
    const mark = typeof p.mark === 'number' ? state.find(k => String(k.home) === String(HOMES[p.mark - 1])).pos : p.mark;
    // marks = [場所, 面] の並び（面がなければパーツ全体）
    const marks = !mark ? [] : !Array.isArray(mark[0]) ? [[mark]] : Array.isArray(mark[0][0]) ? mark : [mark];
    return { state, lit: p.lit ? k => lit.includes(String(k.home)) : () => true, marks: marks.map(([pos, n]) => ({ pos, n })), ok: !!p.ok, hint: p.move ? moves[p.n] : null, view: p.view };
  }
  const algOf = p => p.chunks.map(c => c.m).join(' ');
  const solved = () => Cube.solved().filter(k => k.pos.every(v => v)); // 2×2 は、3×3 の角だけ
  const startOf = p => Cube.apply(solved(), Cube.invert(Cube.parse([p, { chunks: p.after || [] }].map(algOf).join(' ').trim())));

  // そのSTEPで見なくていいステッカー
  const dim = (k, step) => step === 1 ? k.home[1] === 1 : step === 2 ? k.home[1] === 1 && k.homeN[1] !== 1 : false;

  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
  // 完成時の向き v が、いまどこを向いているか。角のパーツは位置と面の向きだけで回転が決まる
  function turned(k, v) {
    const frame = (n, p) => { const u = p.map((x, i) => x - n[i] * dot(p, n)); return [n, u, cross(n, u)]; };
    const a = frame(k.homeN, k.home), b = frame(k.n, k.pos);
    return [0, 1, 2].map(i => b[0][i] * dot(v, a[0]) + b[1][i] * dot(v, a[1]) / 2 + b[2][i] * dot(v, a[2]) / 2);
  }
  // ステッカーの絵の右と上が、いま向いている方向と、1枚の絵のうちどの4分の1か（col: 0=左, row: 0=上）
  function art(k) {
    const up = FACES[k.color].up, right = cross(up, k.homeN);
    return { right: turned(k, right), up: turned(k, up), col: dot(k.home, right) > 0 ? 1 : 0, row: dot(k.home, up) > 0 ? 0 : 1 };
  }

  // マスの中心から half までに見える絵の範囲（0〜1）。マスのすき間の分も絵は進むので、となりのマスと線がまっすぐつながる
  //   面の端は中心から 1.47（マスの間隔 1.5 の半分 + マスの半分 .72）。実物と同じく、すき間はごく細い
  const crop = (col, row, half) => { const at = i => .5 + ((i ? .75 : -.75) - half) / 2.94; return { x: at(col), y: at(row), size: half / 1.47 }; };

  // 踏切は実物どおりの配置。電車は写真の写しではなく、特徴だけを拾った簡単な図。200×200 の座標で描く
  const SIZE = 384, sheets = {};
  const INK = '#17181c';
  function paint(color, g) {
    const f = FACES[color], shape = (fill, line, build) => { g.beginPath(); build(); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.lineWidth = line; g.strokeStyle = INK; g.stroke(); } };
    g.scale(SIZE / 200, SIZE / 200); g.fillStyle = f.bg; g.fillRect(0, 0, 200, 200); g.lineJoin = g.lineCap = 'round';
    if (color === 'yellow') { // 踏切
      // 実物の写真を真正面に補正して測った位置。×はまん中より上、下の腕の先とランプは下の2マスに入る。全体に白いふちが付く
      const GOLD = '#f0b840', WHITE = '#fbfbf4', bar = (c, x, y, w, h, r = 0) => shape(c, 0, () => g.roundRect(x, y, w, h, r));
      const arms = build => { for (const s of [1, -1]) { g.save(); g.translate(100, 75.5); g.rotate(s * 37.5 * Math.PI / 180); build(); g.restore(); } };
      arms(() => bar(WHITE, -77.5, -17, 155, 34, 9)); bar(WHITE, 80.5, 13, 39, 50, 8);
      for (const x of [56, 144]) shape(WHITE, 0, () => g.arc(x, 153, 31.5, 0, 7));
      shape(WHITE, 0, () => { g.moveTo(100, 76); g.lineTo(146, 122); g.lineTo(144, 184.5); g.quadraticCurveTo(118, 186, 117, 200); g.lineTo(83, 200); g.quadraticCurveTo(82, 186, 56, 184.5); g.lineTo(54, 122); });
      bar(INK, 92.6, 36, 14.8, 14); bar(INK, 88, 20, 24, 19, 2);
      bar(INK, 92.6, 90, 14.8, 18); bar(GOLD, 92.6, 108, 14.8, 14); bar(GOLD, 92.6, 168, 14.8, 21); bar(INK, 92.6, 189, 14.8, 11);
      arms(() => { bar(GOLD, -70, -9.6, 140, 19.2, 2); for (const x of [-50.5, 30]) bar(INK, x, -9.6, 20.5, 19.2); }); // 先から、黄・黒・黄。重なる所は黒
      shape(INK, 0, () => { g.moveTo(100, 63.4); g.lineTo(115.8, 75.5); g.lineTo(100, 87.6); g.lineTo(84.2, 75.5); });
      bar(INK, 56, 130, 88, 7);
      for (const x of [56, 144]) { shape(INK, 0, () => g.arc(x, 153, 23.7, 0, 7)); shape('#e8432e', 0, () => g.arc(x, 153, 16, 0, 7)); }
      bar(INK, 89, 122, 22, 46.5, 3);
      return;
    }
    const look = {
      white: { roof: '#ffffff', nose: '#ffffff', line: '#1d4fc4' }, green: { roof: '#0a8f80', nose: '#ffffff', line: '#f0559b' },
      blue: { roof: '#143a9c', nose: '#f3efe4', line: '#c08a3e' }, orange: { roof: '#b81522', nose: '#ffffff', line: '#c3c7cd' },
      red: { roof: '#ffd93b', nose: '#ffe884', line: '#1d4fc4' },
    }[color];
    const body = () => { g.moveTo(46, 156); g.bezierCurveTo(38, 90, 46, 14, 100, 14); g.bezierCurveTo(154, 14, 162, 90, 154, 156); g.closePath(); };
    shape(look.roof, 0, body);
    g.save(); g.beginPath(); body(); g.clip();
    shape(look.nose, 0, () => { g.moveTo(34, 104); g.bezierCurveTo(70, 100, 72, 66, 100, 66); g.bezierCurveTo(128, 66, 130, 100, 166, 104); g.lineTo(170, 170); g.lineTo(30, 170); });
    g.strokeStyle = look.line; g.lineWidth = 9; g.beginPath(); g.moveTo(38, 116); g.quadraticCurveTo(62, 116, 72, 92); g.moveTo(162, 116); g.quadraticCurveTo(138, 116, 128, 92); g.stroke();
    shape('rgba(23,24,28,.16)', 0, () => g.ellipse(100, 158, 48, 26, 0, 0, 7));
    g.restore();
    shape(null, 7, body);
    shape(INK, 0, () => { g.moveTo(74, 58); g.quadraticCurveTo(100, 24, 126, 58); g.quadraticCurveTo(100, 72, 74, 58); });
    for (const s of [-1, 1]) shape('#fff6c9', 4, () => g.ellipse(100 + s * 36, 128, 11, 6, s * -.5, 0, 7));
    const text = { white: 'SHINKANSEN', green: 'HAYABUSA', blue: 'KAGAYAKI', orange: 'KOMACHI', red: 'Dr.YELLOW' }[color]; // 実物と同じ文字
    g.font = '900 27px "Hiragino Sans", "Noto Sans JP", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 9; g.strokeStyle = INK; g.strokeText(text, 100, 178, 188); g.fillStyle = '#fff'; g.fillText(text, 100, 178, 188);
  }
  const sheet = color => sheets[color] ||= (() => { const c = document.createElement('canvas'); c.width = c.height = SIZE; paint(color, c.getContext('2d')); return c; })();
  const url = color => (sheet(color).url ||= sheet(color).toDataURL());

  root.Train = { SEXY, VAR, GUIDES, CHOICE, HOMES, panelView, keyOf, pathOf, spinKey, shapeOf, turnItem, FACES, STEPS, ITEMS, algOf, solved, startOf, dim, art, crop, sheet, url, SIZE };
})(typeof window === 'undefined' ? globalThis : window);
