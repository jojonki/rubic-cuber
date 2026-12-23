#!/bin/sh
# 動作に必要なファイルだけを公開用リポジトリ rubic-cuber-site（GitHub Pages）へ送る
set -e
cd "$(dirname "$0")/.."
node test.js
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
git clone -q git@github.com:jojonki/rubic-cuber-site.git "$tmp/site" 2>/dev/null
find "$tmp/site" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
cp -R index.html style.css cube.js algs.js fingers.js hand-rig.js hand-poses.js draw.js view3d.js app.js vendor assets "$tmp/site/"
cd "$tmp/site"; touch .nojekyll
git config user.name jojonki
git config user.email 166852+jojonki@users.noreply.github.com
git add -A
if git diff --cached --quiet; then echo "変更なし"; exit 0; fi
git commit -qm "${1:-サイトを更新}

Co-Authored-By: Claude Code <noreply@anthropic.com>"
git push -q origin HEAD:main
echo "公開: https://jojonki.github.io/rubic-cuber-site/"
