// 手順データ。chunks は「まとめて覚える単位」、t はトリガー(定番の動き)のID。
// 図はすべて手順の逆再生から自動生成するので、ここには描かない。
(function (root) {
  const TRIGGERS = [
    { id: 'sexy', name: 'セクシームーブ', short: 'セクシー', alg: "R U R' U'",
      note: '右を上げる → 上を左へ → 右を下げる → 上を右へ。いちばんよく出る4手。6回くり返すと元に戻るので、練習にちょうどいい。' },
    { id: 'sledge', name: 'スレッジハンマー', short: 'スレッジ', alg: "R' F R F'",
      note: '右を下げてから、手前の面を回して、戻す。セクシーの直後によく続く。' },
    { id: 'sune', name: 'スーン', short: 'スーン', alg: "R U R' U R U2 R'", pattern: 'sune',
      note: '右を上げ下げしながら、上の段は左の人差し指 → 右の人差し指。最後の U2 は、残しておいた左の人差し指と中指で半回転。' },
    { id: 'anti', name: 'アンチスーン', short: 'アンチスーン', alg: "R U2 R' U' R U' R'", pattern: 'antisune',
      note: 'スーンを逆から回す動き。親指は手前のまま始め、上の段は全部左手で回す。' },
    { id: 'rsexy', name: '逆セクシー', short: '逆セクシー', alg: "U R U' R'",
      note: 'セクシームーブを巻き戻す動き。セクシーのあとにやると元に戻る。' },
    { id: 'lsexy', name: '左セクシー', short: '左セクシー', alg: "L' U' L U",
      note: 'セクシームーブの左右反転。左手でもできるようにしておくと、2段目（F2L）でも役に立つ。' },
  ];

  const STEPS = [
    { n: 1, phase: 'OLL 1/2', name: '黄色の十字', goal: '上の面に黄色い十字を作る',
      look: '黄色いエッジ（辺）の形だけを見る。角の色は無視。',
      skip: 'もう十字になっている' },
    { n: 2, phase: 'OLL 2/2', name: '上を全部黄色', goal: '上の面をぜんぶ黄色にする',
      look: '上を向いている黄色い角の数を数える。', skip: 'もう全部黄色' },
    { n: 3, phase: 'PLL 1/2', name: '角の位置', goal: '4つの角を正しい場所へ',
      look: '側面を見て、両端の角が同じ色の面（ヘッドライト）を探す。', skip: '4面とも両端が同じ色' },
    { n: 4, phase: 'PLL 2/2', name: '辺の位置', goal: '残った辺を入れ替えて完成',
      look: '3つとも同じ色にそろった面があるか見る。', skip: '全部そろっている' },
  ];

  const PATTERNS = [
    { id: 'line', step: 1, name: '横棒', hold: '黄色い棒を横向きにする',
      chunks: [{ m: 'F' }, { t: 'sexy', m: "R U R' U'" }, { m: "F'" }] },
    { id: 'l-shape', step: 1, name: 'L字', hold: '黄色い辺を「右」と「手前」にする',
      chunks: [{ m: 'f' }, { t: 'sexy', m: "R U R' U'" }, { m: "f'" }],
      tip: '横棒と同じ流れ。小文字の f は、手前の2層をまとめて回す。' },
    { id: 'dot', step: 1, name: '点', hold: '向きはどこでもOK',
      chunks: [{ m: 'F' }, { t: 'sexy', m: "R U R' U'" }, { m: "F'" }, { m: 'f' }, { t: 'sexy', m: "R U R' U'" }, { m: "f'" }],
      tip: '横棒の手順 ＋ L字の手順を続けるだけ。' },

    { id: 'sune', step: 2, group: '黄色い角が1つ', name: 'スーン',
      hold: '黄色い角を左手前に。右手前の角は、黄色が自分のほうを向く',
      chunks: [{ t: 'sune', m: "R U R' U R U2 R'" }] },
    { id: 'antisune', step: 2, group: '黄色い角が1つ', name: 'アンチスーン',
      hold: '黄色い角を右奥に。左手前の角は、黄色が自分のほうを向く',
      chunks: [{ t: 'anti', m: "R U2 R' U' R U' R'" }] },
    { id: 'headlights', step: 2, group: '黄色い角が2つ', name: 'ヘッドライト',
      hold: '黄色い角2つを奥に。手前の側面に黄色が2つ見える',
      chunks: [{ m: "R2 D R' U2" }, { m: "R D' R' U2 R'" }],
      tip: "前半と後半はほぼ同じ形。D で下をずらし、D' で戻す。" },
    { id: 't-shape', step: 2, group: '黄色い角が2つ', name: 'T字',
      hold: '黄色い角2つを右に。左手前の角は、黄色が自分のほうを向く',
      chunks: [{ t: 'sexy', label: 'セクシー（r）', m: "r U R' U'" }, { t: 'sledge', label: 'スレッジ（r）', m: "r' F R F'" }],
      tip: 'セクシー＋スレッジ。それぞれ最初の1手だけ、右2層（r）になる。' },
    { id: 'bowtie', step: 2, group: '黄色い角が2つ', name: 'ちょうネクタイ',
      hold: '黄色い角を左奥と右手前に。左手前の角は、黄色が自分のほうを向く',
      chunks: [{ m: "F R' F' r" }, { t: 'rsexy', label: '逆セクシー（r）', m: "U R U' r'" }],
      tip: 'T字の手順を途中から巻き戻すような動き。' },
    { id: 'h-shape', step: 2, group: '黄色い角がない', name: 'H型',
      hold: '黄色2つの側面を、手前と奥にする',
      chunks: [{ m: 'F' }, { t: 'sexy', m: "R U R' U'" }, { t: 'sexy', m: "R U R' U'" }, { t: 'sexy', m: "R U R' U'" }, { m: "F'" }],
      tip: '横棒の手順の、セクシーを3回にしたもの。' },
    { id: 'pi', step: 2, group: '黄色い角がない', name: 'π（パイ）型',
      hold: '黄色が2つ並ぶ側面を左にする',
      chunks: [{ m: 'R U2' }, { m: "R2 U'" }, { m: "R2 U'" }, { m: 'R2 U2 R' }],
      tip: "まん中は「R2 U'」を2回。前後を U2 と R ではさむ。" },

    { id: 't-perm', step: 3, group: 'ヘッドライトが1面だけある', name: 'となり同士（T）',
      hold: '両端が同じ色の面を左にする',
      chunks: [{ t: 'sexy', m: "R U R' U'" }, { m: "R' F R2" }, { m: "U' R' U'" }, { m: "R U R' F'" }],
      tip: '右側の角2つが入れ替わる。' },
    { id: 'y-perm', step: 3, group: 'ヘッドライトがない', name: 'ななめ同士（Y）',
      hold: '向きはどこでもOK',
      chunks: [{ m: "F R U' R' U'" }, { m: "R U R' F'" }, { t: 'sexy', m: "R U R' U'" }, { t: 'sledge', m: "R' F R F'" }],
      tip: '後半はセクシー＋スレッジ。前半だけ集中して覚える。' },

    { id: 'ua', step: 4, group: '1面だけそろっている', name: '3つ回し・左回り',
      hold: 'そろった面を奥に。手前のまん中と、右の面の両端が同じ色',
      chunks: [{ m: 'M2 U' }, { m: "M U2 M'" }, { m: 'U M2' }],
      tip: '上の段は U → U2 → U。' },
    { id: 'ub', step: 4, group: '1面だけそろっている', name: '3つ回し・右回り',
      hold: 'そろった面を奥に。手前のまん中と、左の面の両端が同じ色',
      chunks: [{ m: "M2 U'" }, { m: "M U2 M'" }, { m: "U' M2" }],
      tip: "左回りの U を、U' に変えるだけ。" },
    { id: 'h-perm', step: 4, group: 'そろった面がない', name: '向かい同士（H）',
      hold: '向きはどこでもOK。まん中と両端が、反対側の面の色どうし',
      chunks: [{ m: 'M2 U M2' }, { m: 'U2' }, { m: 'M2 U M2' }],
      tip: 'M2 U M2 を、U2 をはさんで2回。' },
    { id: 'z-perm', step: 4, group: 'そろった面がない', name: 'となり同士（Z）',
      hold: '手前のまん中と、左の面の両端が同じ色になる向き',
      chunks: [{ m: "M' U" }, { m: 'M2 U' }, { m: 'M2 U' }, { m: "M' U2 M2" }, { m: "U'" }],
      tip: "最後の U' は上の段の位置合わせ。" },
  ];

  // [動かす層, 時計回り, 反時計回り]。指使いは fingers.js
  const MOVE_TEXT = {
    R: ['右の列', '上へ', '下へ'], L: ['左の列', '下へ', '上へ'],
    U: ['上の段', '左へ', '右へ'], D: ['下の段', '右へ', '左へ'],
    F: ['手前の面', '時計回り', '反時計回り'], M: ['まん中の列', '下へ', '上へ'],
    r: ['右の2列', '上へ', '下へ'], f: ['手前の2層', '時計回り', '反時計回り'],
  };
  function describe(name) {
    if (name === 'y') return { what: 'キューブごと、右の面を手前に' };
    if (name === 'z2') return { what: '手前の面はそのまま、上下をひっくり返す' };
    const [layer, cw, ccw] = MOVE_TEXT[name[0]];
    return { what: `${layer}を${name.includes('2') ? '半回転' : name.includes("'") ? ccw : cw}` };
  }

  root.Algs = { TRIGGERS, STEPS, PATTERNS, MOVE_TEXT, describe,
    algOf: p => p.chunks.map(c => c.m).join(' ') };
})(typeof window === 'undefined' ? globalThis : window);
