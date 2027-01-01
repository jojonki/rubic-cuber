(function () {
  const { TRIGGERS, STEPS, PATTERNS, MOVE_TEXT, describe, algOf } = Algs;
  const { topView, trainTop, trainFigure, panelFigure, cubeFigure, glyph, moveFigure, gripFigure, mountMoves, CubeView, BACK_VIEW } = Draw;
  const view = document.getElementById('view'), nav = document.getElementById('nav');
  let cleanup = null, lastBrowse = '#/3x3/step/1';

  const startOf = alg => Cube.apply(Cube.solved(), Cube.invert(Cube.parse(alg)));
  const picture = p => topView(startOf(algOf(p)), p.step);
  const chunkName = c => c.label || (c.t && TRIGGERS.find(t => t.id === c.t).short);
  // 「F ＋ セクシー ×3 ＋ F'」のような覚え方の一行
  function recipe(p) {
    const out = [];
    for (const c of p.chunks) {
      const text = chunkName(c), last = out[out.length - 1];
      if (text && last && last.text === text) last.n++;
      else out.push({ text: text || c.m, n: 1, named: !!text });
    }
    return out.map(o => `<span class="${o.named ? 'named' : 'raw'}">${o.text}${o.n > 1 ? ` ×${o.n}` : ''}</span>`).join('<i>＋</i>');
  }
  const groupBy = (list, key) => list.reduce((m, x) => m.set(x[key], [...(m.get(x[key]) || []), x]), new Map());

  const stepTabs = n => `<div class="steps" role="navigation" aria-label="手順">${STEPS.map(s =>
    `<a href="#/3x3/step/${s.n}"${s.n === n ? ' aria-current="step"' : ''}><b>${s.n}</b>${s.name}</a>`).join('')}</div>`;

  function stepPage(n) {
    const s = STEPS[n - 1];
    const next = n < 4 ? `#/3x3/step/${n + 1}` : '#/3x3/done';
    const tiles = [...groupBy(PATTERNS.filter(p => p.step === n), 'group')].map(([g, ps]) => `
      ${g ? `<h2>${g}</h2>` : ''}
      <div class="tiles${g ? ' many' : ''}">${ps.map(p => `<a class="tile" href="#/3x3/play/${p.id}">${picture(p)}<strong>${p.name}</strong><span class="recipe">${recipe(p)}</span></a>`).join('')}</div>`).join('');
    return `${stepTabs(n)}
      <header class="ask"><p>${s.phase}・${s.goal}<a class="help" href="#/3x3/about">${s.phase.slice(0, 3)}って？</a></p><h1>いま、どの形？</h1><p class="look">${s.look}</p></header>
      ${tiles}
      <a class="skip" href="${next}"><span>${s.skip}</span><b>${n < 4 ? `STEP ${n + 1} へ` : '完成！'}</b></a>
      <p class="note">図は真上から見たところで、下側が自分の手前。${n >= 3 ? '色は違ってもOK、並び方を見る。' : '灰色は気にしなくていい場所。'}図と同じ向きになるまで、上の段（U）を回してから始める。</p>`;
  }

  const donePage = () => `<section class="done">${topView(Cube.solved(), 4)}<h1>完成！</h1>
    <p>上の段がずれていたら、U で合わせておしまい。</p>
    <a class="primary" href="#/3x3/step/1">次のキューブへ（STEP 1）</a></section>`;

  const aboutPage = () => `<header class="ask"><h1>全体の流れと用語</h1>
      <p class="look">下2段は今までのやり方でOK。最後の段を、「形を見る → 回す」を4回くり返して完成させる。</p></header>
    <ol class="flow">${STEPS.map(s => `<li><a href="#/3x3/step/${s.n}">${topView(Cube.solved(), s.n)}<span><small>STEP ${s.n}・${s.phase}</small><strong>${s.goal}</strong></span></a></li>`).join('')}</ol>
    <p class="note">図は、そのSTEPが終わったときの形。灰色の場所はまだバラバラでOK。</p>
    <section class="terms"><h2>用語</h2><dl>
      <dt>OLL（オーエルエル）</dt><dd>最後の段の<b>向き</b>をそろえること。上の面が全部黄色になる。側面はまだバラバラでいい。</dd>
      <dt>PLL（ピーエルエル）</dt><dd>最後の段の<b>位置</b>をそろえること。黄色い面はそのままで、側面の色が合って完成する。</dd>
      <dt>2-look（ツールック）</dt><dd>look は、キューブを見て形を判断する回数。1回でそろえるには OLL 57個、PLL 21個の手順がいるけれど、2回に分ければ <b>10個と6個</b>で済む。</dd>
      <dt>セクシームーブ、スレッジハンマー</dt><dd>いろいろな手順に出てくる、4手の部品のあだ名。</dd>
      <dt>スーン</dt><dd>STEP 2 の形の1つと、それを解く手順の名前。</dd>
    </dl></section>
    <section class="terms"><h2>何から覚える？</h2>
      <p><a href="#/3x3/play/line">横棒</a>と <a href="#/3x3/play/l-shape">L字</a>から。どちらもセクシームーブの前後に1手ずつ足すだけ。次に<a href="#/3x3/play/sune">スーン</a>。残りは見ながら回しているうちに、少しずつで大丈夫。</p></section>`;

  const listPage = () => `<header class="ask"><h1>早見表</h1><p class="look">下2段がそろったら、STEP 1 → 4 の順に1つずつ。<a class="help" href="#/3x3/about">OLL・PLLって？</a></p></header>
    <div class="sheet">${STEPS.map(s => `<section><h2><b>${s.n}</b>${s.name}<small>${s.phase}</small></h2>
      ${PATTERNS.filter(p => p.step === s.n).map(p => `<a class="row" href="#/3x3/play/${p.id}">${picture(p)}<span><strong>${p.name}</strong>
        <span class="alg">${p.chunks.map(c => `<span class="${c.t ? 'named' : ''}">${c.m}</span>`).join(' ')}</span></span></a>`).join('')}</section>`).join('')}</div>
    <p class="note">下線は「定番の動き」（セクシー、スレッジなど）と同じ部分。</p>`;

  const triggerPage = () => `<header class="ask"><h1>定番の動き</h1><p class="look">手順はこの部品の組み合わせ。先に指で覚えると、長い手順も短く感じる。</p></header>
    <div class="cards">${TRIGGERS.map(t => {
      const used = PATTERNS.filter(p => p.id !== t.pattern && p.chunks.some(c => c.t === t.id));
      return `<article class="card"><h2>${t.name}</h2>
        <a class="moves" href="#/3x3/play/${t.pattern || t.id}" aria-label="${t.name}を動かして見る">${t.alg.split(' ').map(m => `<span>${moveFigure(m)}<b>${m}</b></span>`).join('')}</a>
        <p>${t.note}</p>
        ${used.length ? `<p class="used">使う形：${used.map(p => `<a href="#/3x3/play/${p.id}">${p.name}</a>`).join('')}</p>` : ''}
        <a class="open" href="#/3x3/play/${t.pattern || t.id}">動かして見る</a></article>`;
    }).join('')}</div>`;

  // 最初の画面: どちらのキューブかを選ぶ
  const homePage = () => `<header class="ask"><h1>どっちのキューブ？</h1></header>
    <div class="pick">
      <a href="#/3x3/step/1">${cubeFigure()}<span><strong>3×3</strong><b>ふつうのルービックキューブ</b><small>下2段までそろえられる人へ。最後の段を、形を見て回す4つのSTEPで完成させる。</small></span></a>
      <a href="#/2x2">${trainFigure('')}<span><strong>2×2</strong><b>トレインキューブ</b><small>電車と踏切の絵がついたキューブ。2つの動きだけで、3つのSTEPで完成させる。</small></span></a>
    </div>
    <p class="note">個人が作った非公式の手順メモ。キューブのメーカーや販売元とは関係ない。商品名などの権利は、それぞれの権利者のもの。<a class="link" href="#/2x2/credit">トレインキューブの商品情報と出典</a></p>`;

  const movesPage = () => `<header class="ask"><h1>持ち方と記号</h1></header>
    <section class="grip"><div><figure>${gripFigure(false)}<figcaption><span>左手</span>自分側から<span>右手</span></figcaption></figure><figure>${gripFigure(true)}<figcaption><span>右手</span>裏側から<span>左手</span></figcaption></figure></div>
      <ul><li><b>黄色を上</b>、白を下にして、両手で左右から軽くはさむ。</li>
      <li><b>親指は手前</b>、<b>中指と薬指は奥</b>の面を支える。左の小指は下に添える。</li>
      <li><b>人差し指は回す担当</b>。奥の上の段に、力を入れず軽く触れておく。</li>
      <li>手順の途中で<b>持ちかえない</b>。「手前」はずっと同じ面。</li>
      <li>指使いは一例。やりにくければ、つかんで回してもOK。<a class="link" href="https://www.youtube.com/watch?v=cEtg0IMPVQs" target="_blank" rel="noopener">だーおか【キューブ教室】の動画</a>を参考にした。</li></ul></section>
    <section><h2>記号の読み方</h2><p class="look">文字は「どこを回すか」、うしろの印は「どう回すか」。</p>
      <div class="marks">${[['R', '印なし', '時計回りに90°'], ["R'", "' つき", '逆回しに90°'], ['R2', '2 つき', '180°（90°を2回）']].map(([m, k, d]) =>
        `<a href="#/3x3/play/${m.replace("'", '-')}">${moveFigure(m)}<b>${m}</b><span><strong>${k}</strong>${d}</span></a>`).join('')}</div>
      <dl class="letters">${[['R', 'Right', '右'], ['L', 'Left', '左'], ['U', 'Up', '上'], ['D', 'Down', '下'], ['F', 'Front', '手前'], ['M', 'Middle', 'まん中の縦の列'], ['r・f', '小文字', 'となりの層も一緒に2層']].map(([l, e, j]) => `<div><dt>${l}</dt><dd>${j}<small>${e}</small></dd></div>`).join('')}</dl>
      <p class="note">時計回りは「その面を正面から見たとき」の向き。だから R は上へ、L は下へ動く。M は L と同じ向き。迷ったら下の図の矢印どおりに回せばOK。</p>
      <h2 class="all">全部の動き</h2><p class="look">色のついた層を、矢印の向きへ。押すと実際に動く。</p>
      <div class="notation">${Object.keys(MOVE_TEXT).map(f => [f, f + "'"].map(m =>
        `<a href="#/3x3/play/${m.replace("'", '-')}">${moveFigure(m)}<b>${m}</b><span>${describe(m).what}</span></a>`).join('')).join('')}</div></section>`;

  // ---- トレインキューブ（2×2）
  const trainCard = p => `<a class="tile" href="#/2x2/play/${p.id}">${p.step === 1 ? trainFigure(p.id) : trainTop(Train.startOf(p), p.step)}<strong>${p.name}</strong><span class="recipe"><span class="named">${p.count || '変形 ×3'}</span></span></a>`;
  // 絵つきの手順（左から右へコマを読む）
  const comic = step => `<ol class="todo comic">${Train.GUIDES[step].list.map((g, i) => `<li><b>${g.title}</b>${g.text}
        <div class="panels${g.panels.length > 5 ? ' many' : ''}" style="--n:${g.panels.length}">${g.panels.map((p, k) => `<figure${p.ok ? ' class="ok"' : ''}>${panelFigure(step, i, k)}<figcaption>${p.cap}</figcaption></figure>`).join('')}</div>${g.small ? `<small>${g.small}</small>` : ''}</li>`).join('')}</ol>`;
  const trainTiles = n => [...groupBy(Train.ITEMS.filter(p => p.step === n && !p.part), 'group')].map(([g, ps]) =>
    `${g ? `<h2>${g}</h2>` : ''}<div class="tiles train${n < 3 ? ' many' : ''}">${ps.map(trainCard).join('')}</div>`).join('');
  const trainMove = (p, note) => `<article class="card"><h2>${p.name}</h2>
    <a class="moves" href="#/2x2/play/${p.id}" aria-label="${p.name}を動かして見る">${Train.algOf(p).split(' ').map(m => `<span>${moveFigure(m, 2)}<b>${m}</b></span>`).join('')}</a>
    <p>${note}</p><a class="open" href="#/2x2/play/${p.id}">動かして見る</a></article>`;
  const TRAIN = [
    () => `<header class="ask"><p>2×2 トレインキューブ</p><h1>はじめに</h1><p class="look">覚えるのは、セクシームーブと変形セクシームーブの2つだけ。絵の向きは考えなくていい。色をそろえると、絵も勝手にそろう。</p></header>
      <div class="cards two">${trainMove(Train.ITEMS[0], '「上、左、下、右」の4手。STEP 1 は、これをくり返すだけ。')}
        ${trainMove(Train.ITEMS[1], '2〜5手目はセクシームーブと同じ。手前の面ではさんで、最後に上の段を右へ。下にそろえた1面は崩れない。')}</div>
      <section class="terms wide"><h2>絵と色の対応</h2><p>2×2にはまん中のパーツがないので、絵の「地の色」で見分ける。白の反対が黒、緑の反対が青、赤の反対が黄。</p>
        <div class="faces">${['white', 'yellow', 'green', 'blue', 'orange', 'red'].map(c => `<figure><img src="${Train.url(c)}" alt=""><figcaption><b>${Train.FACES[c].tone}</b>${Train.FACES[c].name}</figcaption></figure>`).join('')}</div>
        <p class="note">踏切は実物と同じ配置、電車は見分けるための簡単な図。白を下にして持つので、横の電車は上下さかさまに見えるのが正しい。絵柄が違っても、最初の1面を決めれば解き方は同じ。</p></section>
      <section class="terms wide"><h2>流れ</h2></section>
      <ol class="flow three">${[['1', '白の完全1面', '白い面と、そのまわりの側面をそろえる', 't2-side'], ['2', '上の面を黒に', '踏切の黒を全部上に向ける', 't3-left'], ['3', '上の側面', '残りの側面をそろえて完成', '']].map(([n, t, d, id]) =>
        `<li><a href="#/2x2/step/${n}">${trainFigure(id)}<span><small>STEP ${n}</small><strong>${t}</strong><small>${d}</small></span></a></li>`).join('')}</ol>
      <p class="note">図は、そのSTEPが終わったときの形。</p>`,
    () => `<header class="ask"><p>STEP 1・白（N700S）を下にそろえる</p><h1>白のパーツを4つ集める</h1><p class="look">1つずつ右下に運んで、入るまでセクシームーブをくり返す。灰色のパーツは無視。</p></header>
      ${comic(1)}
      <a class="open whole" href="#/2x2/play/t1-all">1〜5を通しで動かして見る</a>
      <h2 class="lead">白の向きで、回数がわかる</h2><p class="look">入れたいパーツだけを見る。数えなくても、入るまでくり返せばOK。</p>
      ${trainTiles(1)}
      <a class="skip" href="#/2x2/step/2"><span>白い面と、まわりの横の色も2つずつそろった</span><b>STEP 2 へ</b></a>
      <p class="note">白い面だけそろって横の色が合わないときは、そのまま進んで <a class="link" href="#/2x2/step/3/base">STEP 3 の「下の段を直す」</a>で直してもいい。</p>
      <p class="note">途中でほかのパーツが動いて見えても、そのまま続ければ元に戻る。灰色は気にしなくていい場所。</p>`,
    () => `<header class="ask"><p>STEP 2・上の面を黒（踏切）にする</p><h1>形しらべ</h1><p class="look">白の面を下にして、キューブを真上から見る。<b>黒がどこにあるか</b>を、角ごとに1つずつ、3か所押す（残り1つは自動で決まる）。</p></header>
      <section class="finder"><div class="pad"></div><div class="answer" aria-live="polite"></div></section>
      <p class="note"><b>黒が見当たらない角があるとき</b>は、黒が下の段に混じっている。白い面がまだそろっていないので、<a class="link" href="#/2x2/step/1">STEP 1</a> にもどる。</p>
      <h2 class="lead">全部の形（7種類・26通り）</h2><p class="look"><b>黒の場所だけ</b>を見て、手元と同じ図を探して押す。踏切の絵が違っていてもいい。まわりの黒い帯は、横を向いている黒。「先に U」は、上の段を左へ1回まわしてから始めるという意味。</p>
      ${shapeCards()}
      <a class="skip" href="#/2x2/step/3"><span>上が全部黒になった（絵はバラバラでOK）</span><b>STEP 3 へ</b></a>
      <p class="note">「変形」は変形セクシームーブ。U は上の段を左へ1回、U' は右へ1回、U2 は半回転。途中で白い面が崩れて見えても、最後まで回せば戻る。</p>`,
    sub => (STEP3[sub] || STEP3.choose)(),
  ];
  // 7つの形を、向き違いも全部（26通り）図にして並べる
  const shapeCards = () => `<div class="shapes">${Train.ITEMS.filter(p => p.key).map(p => {
    const keys = [p.key]; for (let k = Train.spinKey(p.key); !keys.includes(k); k = Train.spinKey(k)) keys.push(k);
    return `<section class="shape"><h3>${p.name}</h3><p class="recipe"><span class="named">${p.count}</span></p><div>${keys.map((k, i) =>
      `<a href="#/2x2/play/${i ? 'o-' + k : p.id}" aria-label="${p.name}・向き${i + 1}">${trainTop(Train.startOf(i ? Train.turnItem(k) : p), 2)}<small>${i ? `先に ${Train.turnItem(k).chunks[0].m}` : 'そのまま'}</small></a>`).join('')}</div></section>`;
  }).join('')}</div>`;
  const choice = (page, q, title, text) => `<a class="choice" href="#/2x2/step/3/${page}">${panelFigure('choice', 0, page)}<span><small>${q}</small><strong>${title}</strong><span>${text}</span></span></a>`;
  const step3Head = (title, text) => `<header class="ask"><p>STEP 3・最後の仕上げ<a class="help" href="#/2x2/step/3">見分けにもどる</a></p><h1>${title}</h1><p class="look">${text}</p></header>`;
  const STEP3 = {
    choose: () => `<header class="ask"><p>STEP 3・最後の仕上げ</p><h1>上の側面をそろえる</h1>
      <p class="look">上の<b>黒</b>と下の<b>白（完全1面）</b>はもう完成。あとは<b>上の側面（黒のすぐ下の4面）</b>をそろえるだけ。</p></header>
      <div class="s3-visuals">
        <section class="s3-goal" aria-label="STEP 3 のゴール">
          <figure><canvas data-s3="before" role="img" aria-label="いまの状態の立体キューブ。ドラッグで回せる"></canvas><figcaption><b>いま</b>下の段はそろっている<br>上の側面だけバラバラ</figcaption></figure>
          <span class="s3-arrow" aria-hidden="true">→</span>
          <figure><canvas data-s3="after" role="img" aria-label="完成形の立体キューブ。ドラッグで回せる"></canvas><figcaption><b>ゴール</b>上の側面もそろって<br>6面完成！</figcaption></figure>
        </section>

        <h2 class="lead">見方：上の側面の色が合っている面を数える</h2>
        <p class="look"><b>黒を上、白を下</b>にしたまま、横の4面をぐるっと1周見よう。見るのは、それぞれの面で<b>上の側面（2マス）の色が合っているか</b>だけ。</p>
        <section class="s3-tour" aria-label="上の側面の見方を立体で体験">
          <div class="s3-stage">
            <canvas data-s3="tour" role="img" aria-label="回して見られる立体キューブ。横の4面を切り替えられる"></canvas>
            <div class="s3-tabs" role="tablist" aria-label="見る面を選ぶ"></div>
            <p class="s3-drag">立体をドラッグしても回せる</p>
          </div>
          <div class="s3-info" aria-live="polite"></div>
        </section>
      </div>

      <h2 class="lead">あなたの手元はどれ？</h2>
      <p class="look">黒を上にして横の4面をぐるっと見て、<b>上の側面の色が合っている面の数</b>を選ぼう。</p>
      <section class="sides"></section>
      <p class="note"><b>上が全部黒でないとき</b>は <a class="link" href="#/2x2/step/2">STEP 2</a> へ。<b>下の段（白のすぐ上）の側面がそろっていないとき</b>は、<a class="link" href="#/2x2/step/3/base">下の段を直す</a>で直せる（<a class="link" href="#/2x2/step/1">STEP 1</a> からやり直さなくていい）。</p>
      <h2 class="lead">手順をコマ図で見る</h2>
      <div class="choices">
        ${choice('pair', '上の側面が 1面だけ合っている', '合っている面を左にして1セット', 'そのまま6面完成！')}
        ${choice('none', '上の側面が 0面（全部バラバラ）', '向きはどこでもOK・2セット', '1セット目で1面そろう。もう1セットで完成。')}
      </div>`,
    pair: () => `${step3Head('上の側面が1面だけ合っている', '上の側面（2マス）が同じ色の面を左にして、前半と後半を1セット回す。踏切の絵も最後にそろう。')}
      ${comic('pair')}
      <a class="open whole" href="#/2x2/play/t3-all">1〜2を通しで動かして見る</a>
      <h2 class="lead">指使いも見る</h2>
      <div class="tiles train">${['t3-left', 't3-left-2'].map(id => trainCard(Train.ITEMS.find(p => p.id === id))).join('')}</div>`,
    none: () => `${step3Head('上の側面が0面（全部バラバラ）', 'どの面も上の側面（2マス）がちがう色。1セット回すと1面だけそろうので、もう1セットで完成。')}
      ${comic('none')}
      <h2 class="lead">指使いも見る</h2>
      <div class="tiles train">${['t3-none', 't3-none-2'].map(id => trainCard(Train.ITEMS.find(p => p.id === id))).join('')}</div>
      <a class="skip" href="#/2x2/step/3/pair"><span>上の側面が1面そろった</span><b>もう1セット</b></a>`,
    base: () => `${step3Head('下の段を直す', '下の段にバラバラな面があったら、ひっくり返して白を上にして直す。')}
      ${comic('base')}
      <a class="open whole" href="#/2x2/play/t3-base">通しで動かして見る</a>
      <a class="skip" href="#/2x2/step/3"><span>下の段が、4面ともそろった</span><b>見分けにもどる</b></a>
      <p class="note">STEP 1 で「横の色も2つずつそろう」まで確かめておくと、この手順はいらない。</p>`,
  };

  const trainTabs = n => `<div class="steps three" role="navigation" aria-label="トレインキューブの手順">${Train.STEPS.slice(1).map(s =>
    `<a href="#/2x2/step/${s.n}"${s.n === n ? ' aria-current="step"' : ''}><b>${s.n}</b>${s.name}</a>`).join('')}</div>`;
  const ext = (href, text) => `<a class="link" href="${href}" target="_blank" rel="noopener">${text}</a>`;
  const SHOP = 'https://mokutrain.popondetta.com/products/train_cube';
  // 2×2 のどのページにも出す、非公式である旨と商品へのリンク
  const unofficial = () => `<footer class="unofficial"><p><b>非公式の解き方メモ</b>「トレインキューブ」は${ext(SHOP, 'ポポンデッタの商品')}。このサイトは個人が作ったもので、同社や鉄道会社とは関係ない。<a class="link" href="#/2x2/credit">商品・出典</a></p></footer>`;
  const creditPage = () => `<header class="ask"><p>2×2 トレインキューブ</p><h1>商品・出典</h1></header>
    <section class="terms credit"><h2>このサイトは非公式</h2>
      <p>個人が作った、解き方のメモ。ポポンデッタ、販売店、鉄道会社の監修や承認は受けていない。内容についての問い合わせを、メーカーや販売店にしないでください。</p>
      <h2>扱っている商品</h2><dl>
        <dt>商品名</dt><dd>トレインキューブ</dd>
        <dt>商品ページ</dt><dd>${ext(SHOP, 'ポポンデッタ「トレインキューブ」')}<br>${ext('https://www.jrcp-shop.jp/view/item/000000000327', 'JR東海リテイリング・プラス「トレインキューブ」')}</dd>
        <dt>商品の許諾表記</dt><dd>「JR東日本商品化許諾済　JR東海承認済　JR西日本商品化許諾済」<small>JR東海リテイリング・プラスの商品ページから引用。商品についての表記で、このサイトが許諾を受けたという意味ではない。</small></dd></dl>
      <h2>絵について</h2>
      <p>キューブの図は、どのマスかを見分けるために、商品の絵柄を参考にして描いたもの。商品の写真は載せていない。踏切は実物の配置に合わせ、電車は簡単な図にしている。元の絵柄、商品名、車両の名前などの権利は、それぞれの権利者のもの。</p>
      <h2>解き方の出典</h2>
      <p>だーおか${ext('https://www.daaokacubeblog.com/4151/', '「【初心者必見】2×2ルービックキューブ攻略法｜超簡単な揃え方」')}（だーおかキューブ教室）をもとに、説明と図を作り直した。</p></section>`;
  const trainMovesPage = () => `<header class="ask"><p>2×2 トレインキューブ</p><h1>持ち方と記号</h1></header>
    <section class="grip"><div><figure>${gripFigure(false, 2)}<figcaption><span>左手</span>自分側から<span>右手</span></figcaption></figure><figure>${gripFigure(true, 2)}<figcaption><span>右手</span>裏側から<span>左手</span></figcaption></figure></div>
      <ul><li><b>そろえた白（N700S）を下</b>、黒（踏切）を上にして、両手で左右から軽くはさむ。</li>
      <li><b>人差し指は回す担当</b>。奥の上の段に、軽く触れておく。</li>
      <li>「持ちかえ」と書いてある所以外は、<b>持つ向きを変えない</b>。</li>
      <li>指使いは一例。やりにくければ、つかんで回してもOK。</li></ul></section>
    <section><h2>使う動き</h2><p class="look">2×2で使うのは、これだけ。文字は「どこを回すか」、' は逆回し、2 は半回転。</p>
      <div class="notation">${['R', "R'", 'U', "U'", 'U2', 'F', "F'", 'y'].map(m =>
        `<a href="#/2x2/play/${m.replace("'", '-')}">${moveFigure(m, 2)}<b>${m}</b><span>${describe(m).what}${m === 'y' ? '（持ちかえ）' : ''}</span></a>`).join('')}</div></section>`;
  const trainDone = () => `<section class="done">${trainTop(Train.solved(), 0)}<h1>完成！</h1><p>6面とも、電車と踏切の絵がそろった。</p><a class="primary" href="#/2x2/step/1">もう一度（STEP 1）</a></section>`;
  const trainStep = (arg, sub) => { const n = Math.min(3, Math.max(1, parseInt(arg, 10) || 1)); return trainTabs(n) + TRAIN[n](sub); };

  // 形しらべ: 角ごとに黒の向き（0=上 x=左右 z=手前か奥）を選ぶ。戻ってきても選んだ形は残る
  let picked = ['', '', '', ''], auto = -1;
  const spell = path => path.reduce((a, m) => { const k = m === Train.VAR ? '変形セクシー' : { U: '上の段を左へ1回', "U'": '上の段を右へ1回', U2: '上の段を半回転' }[m], l = a[a.length - 1]; l && l.k === k ? l.n++ : a.push({ k, n: 1 }); return a; }, []);
  function mountFinder(el) {
    const pad = el.querySelector('.pad'), answer = el.querySelector('.answer');
    // 真上から見た並び。c = 角（左手前・右手前・右奥・左奥）, v = 黒の向き, r/k = 行と列
    const CELLS = [[3, 'z', 1, 2, '奥'], [2, 'z', 1, 3, '奥'], [3, 'x', 2, 1, '左'], [3, '0', 2, 2, '上'], [2, '0', 2, 3, '上'], [2, 'x', 2, 4, '右'],
      [0, 'x', 3, 1, '左'], [0, '0', 3, 2, '上'], [1, '0', 3, 3, '上'], [1, 'x', 3, 4, '右'], [0, 'z', 4, 2, '手前'], [1, 'z', 4, 3, '手前']];
    const NAMES = ['左手前', '右手前', '右奥', '左奥'];
    // 角のねじれの合計は必ず3の倍数なので、3つ決まれば残りは1通り
    const fill = () => {
      const open = picked.map((v, i) => v ? -1 : i).filter(i => i >= 0);
      if (open.length !== 1) return;
      const fit = ['0', 'x', 'z'].find(v => Train.pathOf(picked.map((p, i) => i === open[0] ? v : p).join('')));
      picked[open[0]] = fit; auto = open[0];
    };
    const draw = () => {
      pad.innerHTML = CELLS.map(([c, v, r, k, w]) => `<button class="${v === '0' ? 'top' : 'side'}${picked[c] ? '' : ' unset'}" style="grid-area:${r}/${k}" data-c="${c}" data-v="${v}" aria-pressed="${picked[c] === v}" aria-label="${NAMES[c]}の角、黒が${w}向き"></button>`).join('') + '<span class="near">手前（自分側）</span>';
      const left = picked.filter(v => !v).length, key = picked.join(''), path = !left && Train.pathOf(key);
      answer.innerHTML = left === 4 ? '<p class="wait">黒いマスを押すと、ここに手順が出る。</p>'
        : left ? `<p class="wait">あと${left - 1}か所。</p><button class="clear">最初から</button>`
        : !path ? '<p><b>この組み合わせは起こらない。</b>もう一度、黒の場所を見直す。何度見ても同じなら、角のパーツが1つ、その場でねじれているかもしれない。</p><button class="clear">最初から</button>'
        : !path.length ? '<p><b>上は全部黒。</b>STEP 2 は終わり。</p><a class="primary" href="#/2x2/step/3">STEP 3 へ</a><button class="clear">最初から</button>'
        : `<p><small>${Train.shapeOf(key).name}</small></p><ol>${spell(Train.turnItem(key).chunks.map(c => c.m)).map(({ k, n }) => `<li>${k}${n > 1 ? ` <b>×${n}</b>` : k === '変形セクシー' ? ' <b>×1</b>' : ''}</li>`).join('')}</ol>
          <a class="primary" href="#/2x2/play/o-${key}">この形から動かして見る</a><button class="clear">最初から</button>`;
    };
    el.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('clear')) { picked = ['', '', '', '']; auto = -1; }
      else { const c = +b.dataset.c; if (auto >= 0 && c !== auto) picked[auto] = ''; auto = -1; picked[c] = b.dataset.v; fill(); }
      draw();
      if (b.dataset.c) pad.querySelector(`[data-c="${b.dataset.c}"][data-v="${b.dataset.v}"]`).focus({ preventScroll: true });
    };
    draw();
  }

  // STEP 3 の立体図（ゴール比較 + 4面をぐるっと回して確認できるデモ）
  function mountStep3Visuals(root) {
    const state = Train.startOf(Train.ITEMS.find(p => p.id === 't3-all'));
    const at = (pos, n) => state.find(k => String(k.pos) === String(pos) && String(k.n) === String(n)).color;
    const GOAL_VIEW = { yaw: -0.52, pitch: 0.5 };
    const views = [];
    const bindPeek = cube => {
      const c = cube.canvas;
      let drag = null;
      c.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; c.setPointerCapture(e.pointerId); });
      c.addEventListener('pointermove', e => {
        if (!drag) return;
        cube.view = { yaw: cube.home.yaw + (e.clientX - drag.x) / 90, pitch: Math.max(-1.2, Math.min(1.2, cube.home.pitch + (e.clientY - drag.y) / 90)) };
        cube.draw();
      });
      const reset = () => { if (!drag) return; drag = null; cube.view = { ...cube.home }; cube.draw(); };
      c.addEventListener('pointerup', reset);
      c.addEventListener('pointercancel', reset);
    };

    const beforeC = root.querySelector('[data-s3="before"]'), afterC = root.querySelector('[data-s3="after"]');
    if (beforeC) {
      const v = new CubeView(beforeC, 0, GOAL_VIEW, 2);
      v.state = state;
      v.marks = [
        { pos: [-1, 1, 1], n: [0, 0, 1], ok: false }, { pos: [1, 1, 1], n: [0, 0, 1], ok: false },
        { pos: [1, 1, 1], n: [1, 0, 0], ok: false }, { pos: [1, 1, -1], n: [1, 0, 0], ok: false },
      ];
      v.draw(); bindPeek(v); views.push(v);
    }
    if (afterC) {
      const v = new CubeView(afterC, 0, GOAL_VIEW, 2);
      v.state = Train.solved();
      v.draw(); bindPeek(v); views.push(v);
    }

    const tourC = root.querySelector('[data-s3="tour"]'), tabs = root.querySelector('.s3-tabs'), info = root.querySelector('.s3-info');
    let raf = 0;
    if (tourC && tabs && info) {
      const PITCH = 0.4, BIAS = -0.34;
      const FACES = [
        { name: '手前', n: [0, 0, 1], yaw: BIAS, up: [[-1, 1, 1], [1, 1, 1]] },
        { name: '右', n: [1, 0, 0], yaw: BIAS - Math.PI / 2, up: [[1, 1, 1], [1, 1, -1]] },
        { name: '奥', n: [0, 0, -1], yaw: BIAS - Math.PI, up: [[1, 1, -1], [-1, 1, -1]] },
        { name: '左', n: [-1, 0, 0], yaw: BIAS - Math.PI * 1.5, up: [[-1, 1, -1], [-1, 1, 1]] },
      ].map(f => {
        const uc = f.up.map(p => at(p, f.n));
        return { ...f, uc, upSame: uc[0] === uc[1] };
      });
      const v = new CubeView(tourC, 0, { yaw: FACES[0].yaw, pitch: PITCH }, 2);
      v.state = state; views.push(v);
      let idx = 0;
      const chip = c => {
        const f = Train.FACES[c];
        return `<span class="s3-chip" style="background:${f.bg};color:${'青赤'.includes(f.tone) ? '#fff' : '#16181b'}">${f.tone}</span>`;
      };
      const marksFor = f => f.up.map(pos => ({ pos, n: f.n, ok: f.upSame }));
      const renderUI = () => {
        const f = FACES[idx];
        v.marks = marksFor(f);
        tabs.innerHTML = FACES.map((x, i) => `<button type="button" role="tab" data-i="${i}" aria-selected="${i === idx}">${x.name}${x.upSame ? '<i aria-label="上の側面そろい">●</i>' : ''}</button>`).join('');
        const row = (label, sub, colors, same) => `<div class="s3-row ${same ? 'ok' : 'ng'}"><div><b>${label}</b><small>${sub}</small></div><div class="s3-pair">${colors.map(chip).join('')}<strong>${same ? '色が合っている！' : 'ちがう色'}</strong></div></div>`;
        info.innerHTML = `<div class="s3-head"><span>いま見ている面：<b>${f.name}</b>（${idx + 1} / 4）</span><button type="button" class="s3-next">次の面へ ↻</button></div>
          ${row('上の側面', '黒のすぐ下の2マス', f.uc, f.upSame)}
          <p class="s3-tip">${f.upSame
            ? '上は黄・黄、下は赤・赤。<b>下の段と色がちがっていてもOK！</b> 上の2マス同士が同じ色なら「合っている」と数える。'
            : 'この例を4面ぐるっと見ると、上の側面の色が合っているのは<b>奥の1面だけ</b>（合計 <b>1面</b>）。下の段の色とは合っていなくていい。'}</p>`;
      };
      const spinTo = (targetIdx, forceForward = false) => {
        cancelAnimationFrame(raf);
        idx = (targetIdx + 4) % 4;
        renderUI();
        const fromYaw = v.view.yaw, fromPitch = v.view.pitch;
        let dy = ((FACES[idx].yaw - fromYaw + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
        if (forceForward && dy > 0) dy -= Math.PI * 2;
        const toYaw = fromYaw + dy, t0 = performance.now(), ms = 280;
        const tick = t => {
          const p = Math.min(1, Math.max(0, (t - t0) / ms)), e = 1 - (1 - p) ** 3;
          v.view = { yaw: fromYaw + (toYaw - fromYaw) * e, pitch: fromPitch + (PITCH - fromPitch) * e };
          v.draw();
          if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      };
      tabs.addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (b) spinTo(+b.dataset.i); });
      info.addEventListener('click', e => { if (e.target.closest('.s3-next')) spinTo(idx + 1, true); });

      // ドラッグで自由に回せる。横を向いた面に自動で切り替わる
      let drag = null;
      tourC.addEventListener('pointerdown', e => {
        cancelAnimationFrame(raf);
        drag = { x: e.clientX, y: e.clientY, yaw: v.view.yaw, pitch: v.view.pitch };
        tourC.setPointerCapture(e.pointerId);
      });
      tourC.addEventListener('pointermove', e => {
        if (!drag) return;
        v.view = { yaw: drag.yaw + (e.clientX - drag.x) / 90, pitch: Math.max(-1.0, Math.min(1.1, drag.pitch + (e.clientY - drag.y) / 90)) };
        const ex = -Math.sin(v.view.yaw), ez = Math.cos(v.view.yaw);
        let best = idx, bestDot = -2;
        FACES.forEach((f, i) => { const d = f.n[0] * ex + f.n[2] * ez; if (d > bestDot) { bestDot = d; best = i; } });
        if (best !== idx) { idx = best; renderUI(); }
        v.draw();
      });
      const finishDrag = () => { if (!drag) return; drag = null; spinTo(idx); };
      tourC.addEventListener('pointerup', finishDrag);
      tourC.addEventListener('pointercancel', finishDrag);

      renderUI();
      v.draw();
    }
    return () => { cancelAnimationFrame(raf); views.forEach(v => v.destroy()); };
  }

  // 側面しらべ: 上の側面で色が合っている面がいくつあるか選ぶ（下の段は完全1面ができている前提）
  let upCount = '';
  function mountSides(el) {
    const link = (page, t) => ` <a class="link" href="#/2x2/step/3/${page}">${t}</a>`;
    const plan = () => {
      const steps = [];
      if (upCount === '1') {
        steps.push(`上の側面の色が合っている面を<b>左</b>にして、「仕上げ手順」を<b>1セット</b>回す。${link('pair', 'コマ図で見る')}`);
      } else if (upCount === '0') {
        steps.push(`黒を上にしたまま（横はどの向きでもOK）、「仕上げ手順」を<b>1セット</b>回す。これで上の側面が合う面が1つできる。${link('none', 'コマ図で見る')}`);
        steps.push(`できた面を<b>左</b>にして、仕上げ手順を<b>もう1セット</b>回す。${link('pair', 'コマ図で見る')}`);
      }
      steps.push('上の段を回して、下の段の色に合わせる。<b>完成！</b>');
      return steps;
    };
    const draw = () => {
      const playId = upCount === '0' ? 't3-none' : 't3-left';
      el.innerHTML = `<fieldset><legend>上の側面の色が合っている面はいくつ？</legend><div>${[['4', '4面', '全部同じ色'], ['1', '1面', '1面だけ同じ色'], ['0', '0面', 'どの面もバラバラ']].map(([v, main, sub]) =>
        `<button type="button" data-v="${v}" aria-pressed="${upCount === v}"><b>${main}</b><small>${sub}</small></button>`).join('')}</div></fieldset>`
        + `<div class="answer" aria-live="polite">${!upCount ? '<p class="wait">数を選ぶと、完成までの手順が出る。</p>'
          : `<ol>${plan().map(t => `<li>${t}</li>`).join('')}</ol>${upCount === '4' ? '' : `<p class="lap"><b>仕上げ手順（1セット）</b>：前半 セクシー ×3 → 変形 ×1 → セクシー ×3 ＋ 後半 変形 ×3。途中で持ちかえない。<br><a class="link" href="#/2x2/play/${playId}">3Dアニメ・指使いで見る</a></p>`}`}</div>`
        + '<p class="sides-hint">※「2面だけ」「3面だけ」になることはない。そう見えたら、上の黒か下の完全1面がそろっていないかもしれない。</p>';
    };
    el.onclick = e => {
      const b = e.target.closest('button[data-v]'); if (!b) return;
      upCount = b.dataset.v; draw();
      el.querySelector(`[data-v="${b.dataset.v}"]`).focus({ preventScroll: true });
    };
    draw();
  }

  function findItem(puzzle, id) {
    const single = MOVE_TEXT[id[0]] && /^.[-2]?$/.test(id) || id === 'y', m = id.replace('-', "'");
    if (puzzle === '2x2') {
      if (single) return { title: `${m} の動き`, sub: '2×2・記号', size: 2, train: 0, tip: describe(m).what + '。', chunks: [{ m }], start: Train.solved(), back: '#/2x2/moves' };
      const q = id.startsWith('o-') ? Train.turnItem(id.slice(2)) : Train.ITEMS.find(p => p.id === id);
    if (q) return { title: q.name, sub: `2×2 トレイン${q.step ? `・STEP ${q.step} ${Train.STEPS[q.step].name}` : ''}`, train: q.step, size: 2, hold: q.hold, tip: q.tip, chunks: q.chunks, start: q.step ? Train.startOf(q) : Train.solved(),
      back: q.step ? `#/2x2/step/${q.step}${q.page ? '/' + q.page : ''}` : '#/2x2', next: q.next || (q.step === 1 ? ['#/2x2/step/2', 'STEP 2 へ'] : q.step === 2 ? ['#/2x2/step/3', 'STEP 3 へ'] : null) };
      return null;
    }
    const p = PATTERNS.find(p => p.id === id);
    if (p) return { title: p.name, sub: `3×3・STEP ${p.step} ${STEPS[p.step - 1].name}`, step: p.step, hold: p.hold, tip: p.tip, chunks: p.chunks, start: startOf(algOf(p)) };
    const t = TRIGGERS.find(t => t.id === id);
    if (t) return { title: t.name, sub: '3×3・定番の動き', tip: t.note, chunks: [{ t: t.id, m: t.alg }], start: Cube.solved() };
    if (single && id !== 'y') return { title: `${m} の動き`, sub: '3×3・記号', tip: describe(m).what + '。', chunks: [{ m }], start: Cube.solved() };
    return null;
  }

  const store = { get(k, d) { try { return localStorage.getItem(k) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };

  function playPage(puzzle, id) {
    const it = findItem(puzzle, id);
    if (!it) { location.replace('#/'); return; }
    let i = -1;
    const size = it.size || 3, long = it.chunks.map(c => c.m).join(' ').split(' ').length > 18;
    view.innerHTML = `<div class="player">
      <header class="bar"><a href="${it.back || lastBrowse}" aria-label="もどる">‹</a><div><small>${it.sub}</small><h1>${it.title}</h1></div></header>
      <section class="hold">${it.step ? topView(it.start, it.step) : it.train > 1 ? trainTop(it.start, it.train) : ''}<div>${it.hold ? `<small>持つ向き<a class="help" href="#/${puzzle}/moves">記号の読み方</a></small><p>${it.hold}</p>` : ''}${it.tip ? `<p class="tip">${it.tip}</p>` : ''}</div></section>
      <div class="stage"><figure><canvas role="img" aria-label="自分側から見た立体キューブ。押すと次の手へ、なぞると見る角度が変わる"></canvas><figcaption><span>左手</span>自分側から<span>右手</span></figcaption></figure><figure class="behind"><canvas role="img" aria-label="裏側から見た立体キューブと指"></canvas><figcaption><span>右手</span>裏側から<span>左手</span></figcaption></figure></div>
      <section class="now" aria-live="polite"></section>
      <ol class="seq${long ? ' long' : ''}">${it.chunks.map(c => `<li class="chunk${c.t ? ' named' : ''}">${chunkName(c) ? `<small>${chunkName(c)}</small>` : ''}<div>${c.m.split(' ').map(m => { i++; return `<button data-i="${i}" aria-label="${i + 1}手目 ${m}">${m}</button>`; }).join('')}</div></li>`).join('')}</ol>
      <footer class="controls">
        <div class="opts"><button data-act="hands"></button><button data-act="slow"></button><button data-act="loop"></button></div>
        <div class="main"><button data-act="prev" aria-label="1手もどす">◀︎</button><button data-act="play"></button><button data-act="next" class="primary">次の手</button></div>
        <p class="keys"><kbd>→</kbd> 次の手　<kbd>←</kbd> もどす　<kbd>スペース</kbd> 自動</p>
      </footer></div>`;

    const $ = s => view.querySelector(s);
    const moves = Cube.parse(it.chunks.map(c => c.m).join(' '));
    let turning = false;
    const states = moves.reduce((a, m) => [...a, Cube.apply(a[a.length - 1], [m])], [it.start]);
    const plan = Fingers.plan(moves, size);
    if (plan) moves.forEach((m, k) => { moves[k] = plan[k].move; }); // 180°は、指が動く向きに合わせて回す
    const canHands = !!plan && !!window.View3D;
    let cubes = [];
    const paint = props => cubes.forEach(c => { Object.assign(c, props); c.draw(); });
    let hands = canHands && store.get('hands', '1') === '1';
    // k手目の e(0〜1) まで進んだときの指
    const fingersAt = (k, e) => !hands ? null : k < plan.length ? Fingers.hands(plan[k], e) : Fingers.holdHands(plan[k - 1].w2, plan[k - 1].lw2, size);
    let at = 0, playing = false, timer = 0, raf = 0, dead = false;
    let slow = store.get('slow', '1') === '1', loop = store.get('loop', '0') === '1';

    function show() {
      turning = false;
      // 指は瞬間移動させず、今の位置から次の構えへなめらかに動かす
      const from = cubes[0].hands, to = fingersAt(at, 0), t0 = performance.now(), ms = slow ? 260 : 130;
      paint({ state: states[at], turn: null, hint: moves[at] || null, hands: from && to ? from : to });
      cancelAnimationFrame(raf);
      if (from && to) raf = requestAnimationFrame(function glide(t) {
        if (dead) return;
        const k = Math.min(1, Math.max(0, (t - t0) / ms));
        paint({ hands: k < 1 ? Fingers.mixHands(from, to, k) : to });
        if (k < 1) raf = requestAnimationFrame(glide);
      });
      paintUI();
    }
    function paintUI(active = at) {
      view.querySelectorAll('.seq button').forEach((b, k) => { b.classList.toggle('past', k < active); b.classList.toggle('cur', k === active); });
      const end = active >= moves.length, now = $('.now');
      if (end) {
        const next = it.next ? it.next : it.step === 4 ? ['#/3x3/done', '完成！'] : it.step ? [`#/3x3/step/${it.step + 1}`, `STEP ${it.step + 1}「${STEPS[it.step].name}」へ`] : null;
        now.innerHTML = `<div class="finish"><p>${it.step ? `STEP ${it.step} クリア` : !it.next ? 'ここまで！' : it.next[0].startsWith('#/2x2/play/') ? 'つづきがある' : it.next[0] === '#/2x2/done' ? '6面そろった' : it.train === 3 ? '下の段が直った' : `STEP ${it.train} クリア`}</p>${next ? `<a class="primary" href="${next[0]}">${next[1]}</a>` : ''}</div>`;
      } else {
        const m = moves[active].name, d = describe(m), h = hands && Fingers.summary(plan[active]);
        now.innerHTML = `${glyph(m)}<b>${m}</b><p><strong>${d.what}</strong>${h ? `${h.regrip ? `<em>${h.regrip}</em>` : active === 0 ? `<em>はじめは右の親指を${Fingers.THUMB_AT[plan[0].w]}に${plan[0].lw ? `、左の親指を${Fingers.THUMB_AT[plan[0].lw]}に` : ''}</em>` : ''}<span class="push">${h.text}</span><span>${h.hold ? `支える：${h.hold}` : ''}${h.lift ? `　浮かせる：${h.lift}` : ''}</span>` : ''}</p>`;
      }
      $('[data-act=prev]').disabled = active === 0;
      $('[data-act=next]').textContent = end ? '最初から' : '次の手';
      $('[data-act=play]').textContent = playing ? '❚❚ 止める' : '▶︎ 自動';
      const o = (a, on, text) => { const b = $(`[data-act=${a}]`); b.textContent = text; b.setAttribute('aria-pressed', on); };
      o('hands', hands, '指を表示'); o('slow', slow, 'ゆっくり'); o('loop', loop, 'くり返す');
    }
    // 動いている途中なら、その手を終わらせてから次へ
    function settle() { cancelAnimationFrame(raf); clearTimeout(timer); turning = false; }
    function step(d) {
      settle();
      const from = at, move = d > 0 ? moves[at] : moves[at - 1];
      if (!move) return;
      at += d;
      paintUI(Math.min(from, at));
      const dir = move.dir * d, total = dir * move.times * Math.PI / 2;
      const ms = (slow ? 750 : 380) * (move.times === 2 ? 1.5 : 1), t0 = performance.now();
      turning = true; cubes.forEach(c => { c.state = states[from]; });
      const tick = t => {
        if (dead) return;
        const p = Math.min(1, Math.max(0, (t - t0) / ms)), e = p < .5 ? 2 * p * p : 1 - 2 * (1 - p) ** 2;
        paint({ turn: { move, angle: total * e }, hands: d > 0 ? fingersAt(from, e) : fingersAt(at, 1 - e) });
        if (p < 1) { raf = requestAnimationFrame(tick); return; }
        if (playing && at >= moves.length && !loop) playing = false;
        show();
        if (playing) queue();
      };
      raf = requestAnimationFrame(tick);
    }
    function queue() {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (at >= moves.length) { at = 0; show(); queue(); } else step(1);
      }, at >= moves.length ? 1800 : slow ? 900 : 250);
    }
    const jump = n => { settle(); playing = false; at = n; show(); };
    // 最後の手が動いている間の連打では、最初に戻さず完了画面を出す
    const forward = () => { playing = false; at < moves.length ? step(1) : jump(turning ? at : 0); };
    const acts = {
      next: forward,
      prev: () => { playing = false; step(-1); },
      play: () => {
        if (playing) { jump(at); return; }
        settle(); playing = true; if (at >= moves.length) at = 0; show(); queue();
      },
      slow: () => { slow = !slow; store.set('slow', slow ? '1' : '0'); paintOpts(); },
      loop: () => { loop = !loop; store.set('loop', loop ? '1' : '0'); paintOpts(); },
    };
    // 指を出すときは本物の3D、出さないときは軽い図に切り替える
    function mountViews() {
      cubes.forEach(c => c.destroy());
      view.querySelectorAll('.stage canvas').forEach(c => c.replaceWith(c.cloneNode()));
      $('.player').classList.toggle('with-hands', hands);
      const View = hands ? View3D : CubeView;
      cubes = [...view.querySelectorAll('.stage canvas')].slice(0, hands ? 2 : 1).map((c, k) => new View(c, it.step || it.train, k ? BACK_VIEW : undefined, size));
      cubes.forEach(peek);
    }
    acts.hands = () => { hands = !hands; store.set('hands', hands ? '1' : '0'); playing = false; settle(); mountViews(); show(); };
    if (!canHands) $('[data-act=hands]').hidden = true;
    const paintOpts = () => { $('[data-act=slow]').setAttribute('aria-pressed', slow); $('[data-act=loop]').setAttribute('aria-pressed', loop); };
    $('.player').addEventListener('click', e => {
      const b = e.target.closest('button');
      if (b) b.dataset.act ? acts[b.dataset.act]() : jump(+b.dataset.i);
    });

    // 立体: 押すと次の手、なぞると覗き込む（離すと元の角度へ）
    function peek(cube) {
      const canvas = cube.canvas;
      let drag = null;
      canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, moved: false }; canvas.setPointerCapture(e.pointerId); });
      canvas.addEventListener('pointermove', e => {
        if (!drag) return;
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (Math.hypot(dx, dy) > 8) drag.moved = true;
        if (drag.moved) {
          cube.view = { yaw: cube.home.yaw + dx / 90, pitch: Math.max(-1.3, Math.min(1.3, cube.home.pitch + dy / 90)) };
          cube.hint = null; cube.draw();
        }
      });
      const release = tap => {
        if (!drag) return;
        const moved = drag.moved; drag = null;
        cube.view = { ...cube.home };
        if (moved) { cube.hint = moves[at] || null; cube.draw(); } else if (tap) forward();
      };
      canvas.addEventListener('pointerup', () => release(true));
      canvas.addEventListener('pointercancel', () => release(false));
    }
    mountViews();

    const onKey = e => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'ArrowRight') acts.next();
      else if (e.key === 'ArrowLeft') acts.prev();
      else if (e.key === ' ' && !e.target.closest('button, a')) acts.play();
      else return;
      e.preventDefault();
    };
    document.addEventListener('keydown', onKey);

    // キューブを持っている間に画面が消えないようにする（https か localhost でのみ有効）
    let lock = null;
    const keepAwake = async () => {
      if (document.visibilityState !== 'visible' || !navigator.wakeLock) return;
      try { const l = await navigator.wakeLock.request('screen'); dead ? l.release() : lock = l; } catch {}
    };
    keepAwake(); document.addEventListener('visibilitychange', keepAwake);

    show();
    cleanup = () => {
      dead = true; settle(); cubes.forEach(c => c.destroy()); lock?.release();
      document.removeEventListener('keydown', onKey); document.removeEventListener('visibilitychange', keepAwake);
    };
  }

  // 広い画面の左側に出す手順一覧。スクロール位置が残るよう、作るのは一度だけ
  const shelf = document.getElementById('shelf');
  const shelfOf = (n, name, links) => `<h2><b>${n}</b>${name}</h2>${links}`;
  shelf.innerHTML = `<div data-set="3x3">${STEPS.map(s => `<h2><b>${s.n}</b>${s.name}</h2>${PATTERNS.filter(p => p.step === s.n).map(p =>
    `<a href="#/3x3/play/${p.id}" data-id="${p.id}">${picture(p)}<span>${p.name}</span></a>`).join('')}`).join('')}</div><div data-set="2x2">${Train.STEPS.map(s => shelfOf(s.n || '★', s.n ? s.name : '使う手順', Train.ITEMS.filter(p => p.step === s.n).map(p =>
    `<a href="#/2x2/play/${p.id}" data-id="${p.id}">${p.step > 1 ? trainTop(Train.startOf(p), p.step) : ''}<span>${p.group ? `<small>${p.group}</small>` : ''}${p.name}</span></a>`).join(''))).join('')}</div>`;
  const mark = (links, on, value) => links.forEach(a => on(a) ? a.setAttribute('aria-current', value) : a.removeAttribute('aria-current'));

  // 住所は「#/3x3/…」「#/2x2/…」の2つに分かれる。分ける前の住所（#/step/1 や #/train/1 など）は、新しい住所へ送る
  function moved(page, arg) {
    if (page === 'train') return '#/2x2' + (arg === 'done' ? '/done' : +arg ? '/step/' + arg : '');
    if (page === 'play') return `#/${Train.ITEMS.some(p => p.id === arg) ? '2x2' : '3x3'}/play/${arg}`;
    return ['step', 'list', 'triggers', 'moves', 'about', 'done'].includes(page) ? `#/3x3/${page}${arg ? '/' + arg : ''}` : '#/';
  }
  const PAGES = {
    '3x3': { step: arg => stepPage(Math.min(4, Math.max(1, parseInt(arg, 10) || 1))), list: listPage, triggers: triggerPage, moves: movesPage, about: aboutPage, done: donePage },
    '2x2': { start: TRAIN[0], step: trainStep, moves: trainMovesPage, credit: creditPage, done: trainDone },
  };
  function route() {
    const [, puzzle, name, arg, sub] = location.hash.split('/'), pages = PAGES[puzzle];
    if (puzzle && !pages) { location.replace(moved(puzzle, name)); return; }
    cleanup?.(); cleanup = null;
    const playing = !!pages && name === 'play', page = !pages ? 'home' : playing || pages[name] ? name : Object.keys(pages)[0], train = puzzle === '2x2';
    document.body.className = [puzzle ? 'is-' + puzzle : 'is-home', playing && 'is-player'].filter(Boolean).join(' ');
    document.title = (train ? 'トレインキューブ（2×2）・' : pages ? '3×3・' : '') + 'キューブ手順帳';
    window.scrollTo(0, 0);
    const it = playing && findItem(puzzle, arg || ''), tab = !playing ? page : (train ? it?.back : lastBrowse)?.split('/')[2] || 'start';
    mark(document.querySelectorAll('[data-puzzle]'), a => a.dataset.puzzle === puzzle, 'true');
    mark(nav.querySelectorAll('[data-tab]'), a => a.closest('[data-set]').dataset.set === puzzle && a.dataset.tab === (!train && ['about', 'done'].includes(tab) || tab === 'done' ? 'step' : tab), 'page');
    if (playing) {
      mark(shelf.querySelectorAll('a'), a => a.dataset.id === arg, 'page');
      shelf.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
      playPage(puzzle, arg || ''); return;
    }
    view.innerHTML = pages ? pages[page](arg, sub) + (train && page !== 'credit' ? unofficial() : '') : homePage();
    const cleanups = [mountMoves(view)];
    const finder = view.querySelector('.finder'), sides = view.querySelector('.sides'), s3 = view.querySelector('.s3-visuals');
    if (finder) mountFinder(finder);
    if (sides) mountSides(sides);
    if (s3) cleanups.push(mountStep3Visuals(s3));
    cleanup = () => cleanups.forEach(fn => fn && fn());
    if (pages && !train && page !== 'done') lastBrowse = location.hash;
  }
  window.addEventListener('hashchange', route);
  route();
})();
