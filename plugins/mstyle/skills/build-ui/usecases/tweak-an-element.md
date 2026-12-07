---
description: Vite の React アプリで 1 つの要素を動かして見た目を決めるときに読む。
---

# 要素を動かして見た目を決める

1. 対象が Vite の React アプリであることを確かめる。異なる構成ならこのスキルは使わない。
2. 作業用ブランチを切り、リポジトリの流儀に従って made-refine と `vite-plugin-singlefile` を `devDependencies` に足す。
3. 作業用ブランチで `App` に `<DirectEdit />` を常時描画させ、`vite.config.ts` に `viteSingleFile()` と `build: { minify: false }` を足す。`init` は使わない（理由は [`made-refine`](../references/made-refine.md) も読むこと）。
4. ビルドした `dist/index.html` に [`wrap-artifact.ts`](../scripts/wrap-artifact.ts) を掛ける。`node scripts/wrap-artifact.ts dist/index.html artifact.html "<名前>"`（名前はアプリ名）で出力した `artifact.html` を Artifact ツールで公開する。
5. ローカルで `vite preview` を開いて白紙になっていないか自分で確かめてから、URL を持ち主に渡す。
6. `Ctrl + .`（Mac は `Cmd + .`）で編集画面を開き、要素をクリックして調整し、右下のコピーボタンで得た差分をチャットへ貼るよう持ち主に伝える。
7. 貼られた差分から `selector` と `context` で対象要素を特定し、`edits` の値をリポジトリ既存のスタイル記法に書き直してソースのブランチへ反映する。
8. 作業用ブランチをソースのブランチに追従させて手順 3・4 をやり直し、同じ URL へ上書き公開する。
9. 持ち主から確定の返事が出るまで手順 6〜8 を繰り返す。
10. 確定したら作業用ブランチを消し、ソースのブランチの `git diff` に反映した見た目の変更だけが残っていることを確かめる。
