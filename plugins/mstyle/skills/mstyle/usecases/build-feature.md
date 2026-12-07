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

そのままタスクの一覧に写す。

1. 持ち主が欲しい状態を 1 文にし、持ち主以外の利用者や後方互換のための分岐を入れないと決める。
2. 既存の公式機能、ライブラリ、手持ちのパッケージで済まないか、[既存の手段の探し方](../references/find-before-build.md) に従って探す。自作するなら、合わなかった候補をコミットメッセージに残す。
3. 置き場所を決める。モジュールの並べ方は [`module-layout`](../references/module-layout.md)、コードの書き方は [`code-style`](../references/code-style.md)、文書の置き方は [`docs`](../references/docs.md)、Cloudflare に置くものは [`cloudflare`](../references/cloudflare.md) と [`cloudflare-caution`](../references/cloudflare-caution.md) を読む。
4. 成功を確かめる検査（テスト・E2E・ピクセル比較）を先に `vp run verify` へ入れ、落ちることを確かめる。手法は [テスト手法の選び方](../references/choose-test-technique.md) で選ぶ。
5. 計装を先に入れる。何をどう測るかは [計測する](measure.md) に従う。
6. 実装する。モデルが判定や生成をする部分は [ステップごとの AI 呼び出し](../references/run-ai-step-by-step.md) の形で組み、呼び出しの経路は [`model-calls`](../references/model-calls.md) に従う。従量課金が増えるなら、作る前と後に費用を見積もって測る。見積もりは <skill:mstyle-principles#principle-estimate-worst-case> に従う。
7. 本番で、持ち主と同じログイン経路から自分で動かして確かめる。経路の組み方は [認証経路](../references/auth-paths.md) に書いてある。
8. [設計項目の点検](../references/check-project.md) で、決め忘れた項目がないか実物で判定する。
9. PR を出して main へ入れる。

## 返事

できたものと公開先 URL、測った値を伝え、静的に確かめられなかった点（実機・聴感・好み）を添える。
