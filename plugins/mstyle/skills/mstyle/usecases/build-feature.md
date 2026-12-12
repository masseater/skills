---
description: 機能、画面、アプリ、Worker を新しく作るときに読む。
metadata:
  keywords: 作って, 新機能, 画面, アプリ, Worker, ページ, 実装
---

# 機能、画面、アプリを作る

## 前提

- <skill:mstyle-principles#principle-build-only-for-owner>
- <skill:mstyle-principles#principle-find-before-build>
- <skill:mstyle-principles#principle-measure>
- <skill:mstyle-principles#principle-split-on-facts>

## 手順

1. 持ち主が求める完成状態を 1 文にまとめ、他人の利用や後方互換のための分岐は入れない。
2. 既存の公式機能、ライブラリ、手持ちのパッケージで済まないか、[既存の手段の探し方](../references/find-before-build.md) に従って探す。自作するなら、合わなかった候補をコミットメッセージに残す。
3. 置き場所を決める。モジュールの並べ方は [`module-layout`](../references/module-layout.md)、文書の置き方は [`docs`](../references/docs.md)、Cloudflare に配備するものは [`cloudflare`](../references/cloudflare.md) と [`cloudflare-caution`](../references/cloudflare-caution.md) を読む。
4. [テスト手法の選び方](../references/choose-test-technique.md) から検証手法を選び、成功条件を確かめる検査（単体テスト・E2E・ピクセル比較）を先に `vp run verify` へ組み込んで失敗することを確かめる。
5. [計測する](measure.md) に従って計装を先に組み込む。
6. 実装する。ライブラリが型を付けた値は `unknown` へ落とさず、そのまま `Schema.decode*` に渡す。環境変数へ入れるのは環境ごとに変わる値だけで、固定値はコード、Alchemy の設定、CLI のフラグへ置く。文字列や入力の一致判定、抽出、パースを書くときは [一致・抽出を書く](match-input.md) に従う。判定や生成をモデルへ任せる処理は [ステップごとの AI 呼び出し](../references/run-ai-step-by-step.md) に沿って組み、呼び出し経路は [`model-calls`](../references/model-calls.md) と揃える。従量課金が増える場合は、<skill:mstyle-principles#principle-estimate-worst-case> に従って実装前に費用を見積もり、実装後に実測する。
7. 本番環境で持ち主と同じログイン経路を通り、自分で動かして確かめる。経路の組み方は [認証経路](../references/auth-paths.md) を読む。
8. [設計項目の点検](../references/check-project.md) に従い、抜けている設計項目がないか実物で判定する。
9. PR を出して main へ入れる。

## 返事

実装した内容、公開先 URL、実測値を伝え、静的に確かめられなかった点（実機・聴感・好み）を添える。
