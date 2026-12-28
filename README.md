<img src="assets/icon.svg" width="64" height="64" alt="">

# キューブ手順帳

簡易LBLの次、2-look OLL / 2-look PLL を、キューブを持ったまま見て回せるチートシート。

https://jojonki.github.io/rubic-cuber/

最初の画面で 3×3 と 2×2 を選ぶ（`#/3x3/…` と `#/2x2/…`）。

2×2は「[トレインキューブ](https://mokutrain.popondetta.com/products/train_cube)」（ポポンデッタの商品）の解き方。**個人が作った非公式のもの**で、メーカーや鉄道会社とは関係がない。商品名や絵柄などの権利は、それぞれの権利者のもの。解法は[だーおかキューブ教室](https://www.daaokacubeblog.com/4151/)をもとに、セクシームーブと変形セクシームーブだけで解く。

手元では `index.html` をブラウザで開くだけで動く（ビルド不要）。`main` に push すると、上のURL（GitHub Pages）に反映される。

- `algs.js` 手順・説明文。手順を足すときはここに追加する（図は自動生成）
- `train.js` トレインキューブ（2×2）の手順と、絵柄の並び・簡単な絵
- `fingers.js` 指使い（手首の向き・押す指・支える指）を手順から自動で決める
- `cube.js` キューブのモデル / `draw.js` 図と立体の描画 / `app.js` 画面
- `hand-rig.js` 手の骨格と可動域 / `view3d.js` 手とキューブの3D描画
- `hand-poses.js` 手の姿勢（自動生成）。手順や指使いを変えたら `npm run hands` で作り直す（`npm run hands -- 2` なら2×2の分だけ）
- `vendor/` three.js（`npm install && npm run build` で再生成）と手の3Dモデル（WebXR generic-hand, MIT）
- `npm run stamp` 公開前に実行。古いファイルがブラウザに残らないよう、`index.html` の読み込みに印を付ける
- `npm test` 全手順が正しく解けるか、説明の向きが図と合っているかを検証

Created in [T3 Code](https://t3.codes).
