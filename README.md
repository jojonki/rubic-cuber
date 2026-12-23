<img src="assets/icon.svg" width="64" height="64" alt="">

# キューブ手順帳

簡易LBLの次、2-look OLL / 2-look PLL を、キューブを持ったまま見て回せるチートシート。

`index.html` をブラウザで開くだけで動く（ビルド不要）。iPhone で見るときは、同じ Wi-Fi 内で

```sh
python3 -m http.server 8000
```

を実行し、`http://<MacのIPアドレス>:8000` を Safari で開く。画面を消灯させない機能は https か localhost でのみ働く。

- `algs.js` 手順・説明文。手順を足すときはここに追加する（図は自動生成）
- `fingers.js` 指使い（手首の向き・押す指・支える指）を手順から自動で決める
- `cube.js` キューブのモデル / `draw.js` 図と立体の描画 / `app.js` 画面
- `hand-rig.js` 手の骨格と可動域 / `view3d.js` 手とキューブの3D描画
- `hand-poses.js` 手の姿勢（自動生成）。手順や指使いを変えたら `npm run hands` で作り直す
- `vendor/` three.js（`npm install && npm run build` で再生成）と手の3Dモデル（WebXR generic-hand, MIT）
- `node test.js` 全手順が正しく解けるか、説明の向きが図と合っているかを検証

Created in [T3 Code](https://t3.codes).
