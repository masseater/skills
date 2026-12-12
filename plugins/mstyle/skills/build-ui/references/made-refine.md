---
description: made-refine を使ってブラウザ上で React UI の見た目を調整するときに読む。
---

# made-refine

ブラウザ上で要素を選び、余白や角丸、影、色、文字を直接動かせる React 向けの編集画面である。ソースファイルを直接書き換えることはなく、調整した結果をコンポーネント名、セレクタ、周辺の HTML、CSS の差分を含むテキストとしてコピーできる。

## 導入

`npx made-refine@latest init` を実行すると対話式で Vite 設定にプラグイン `madeRefine()` と Babel 設定が足される。ただし Vite 8 と `@vitejs/plugin-react` 6 の組み合わせでは `madeRefine()` の先行スクリプトのせいで画面が白紙になる。エラーは `@vitejs/plugin-react can't detect preamble` である。さらに plugin-react 6 は `babel` オプションを受け付けない。

そのため `init` は使わず、`vite.config.ts` にも made-refine 固有の設定は入れずに、`App` へ次の 1 行だけを足す。

```tsx
import { DirectEdit } from "made-refine";

<DirectEdit />;
```

## アーティファクトでの公開

アーティファクトはスクリプトやスタイル、画像をすべてページ内に埋め込む必要があるため、`vite-plugin-singlefile` で単一の HTML にまとめる。コードを圧縮するとコピー結果のコンポーネント名が `z6` のように潰れるため、`minify: false` にする。

公開した画面の動作は、持ち主の PC や claude.ai のログイン環境を使わずクラウド環境で確かめる。Artifact ツールの `read` で公開済み HTML を取り出し、アーティファクトと同じ制約（サンドボックス iframe、インラインのスクリプトとスタイルのみ、外部通信なし）を再現した Chromium で開く。

## コピーされる差分

右下のコピーボタンを押すと、次の形式のテキストがクリップボードに入る。

```text
@<App>
react: App
source: /[project]/src/App.tsx:81:21
path: #center > button.counter
target:
<button class="counter">…</button>
context:
<section id="center">…</section>
edits:
border-radius: 42px (rounded-[42px])
```

本番ビルドでは `source` が `(file not available)` になり、開発サーバーでも行番号が実ファイルからずれるため、対象要素は `selector` と `context` から特定する。Claude へ差分を直接送る機能はホスト側アプリの通信路を前提としていて動かないので、チャットへの貼り付けで受け取る。

## バージョン

動作確認が取れている正式リリースの `0.3.0` を使う（`0.4.0-beta.1` は未確認）。
