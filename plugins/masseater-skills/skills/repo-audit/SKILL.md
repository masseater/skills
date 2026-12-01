---
name: repo-audit
description: masseater の全リポジトリと、それを支える仕組み（スキル・検査・定期タスク・フック・ワークフロー）を監査するときに使う。日次監査の定期タスクの発火時、持ち主から日次監査や仕組みの簡素化を求められたとき、チェック名を指定してその検査だけ動かすときに使う。
argument-hint: "[チェック名。例: monkey-test]"
---

# repo-audit

リポジトリ横断で最も深刻になるのは単一リポジトリのゲートには映らない問題であり、放置すれば誰の担当にもならないまま積み上がって、持ち主が同じ指摘を繰り返す羽目になる。問題が起きるたびに規則・検査・定期タスクを足す一方で削る仕組みがなければ、同じ規則を守る 2 つの仕組みが食い違い、対象が消えた検査や機械強制後に残ったスキル文が積み上がる。個々のスレッドは全体を持たないため、問題を防ぐはずの仕組み自体が新たな問題の源になる。

すべての検出結果が具体的な修正案として担当スレッドへ届き、判断に迷う点は即座にコーディネーターへ上がり、持ち主が 1 日 1 通の短い報告を読むだけで済む。すべての仕組みは、現存する問題のために最も単純な形で 1 つだけ存在し、同じ問題を二重に覆っていない。

## ユースケース

状況に合う手順を読むこと。

- [`daily-check`](usecases/daily-check.md)。持ち主の全リポジトリを、各リポジトリの検査では見つからない問題について点検し、検出結果を担当スレッドへ振り分ける。個別の検査は `usecases/daily-check/` にあり、チェック名が渡されたらその 1 つだけを行う。
- [`simplify-mechanisms`](usecases/simplify-mechanisms.md)。スキル・検査・定期タスク・フック・ワークフローの全体から、防いでいる問題を損なわずに削除・統合・簡素化できるものを見つける。
- [`ci-duration`](usecases/daily-check/ci-duration.md)。GitHub Actions の実測から恒常的に遅くなった CI を見つけ、支配的なステップを特定する
- [`cloudflare-cost`](usecases/daily-check/cloudflare-cost.md)。本番の実使用量と課金期間から、Cloudflare の請求を押し上げる設計と上限のない従量課金を見つける
- [`monkey-test`](usecases/daily-check/monkey-test.md)。乱数入力で初めて露呈するクラッシュ・ハング・未捕捉エラー・レイアウト崩れを見つける
- [`private-terms`](usecases/daily-check/private-terms.md)。持ち主の非公開の所属や活動が公開リポジトリに書かれていないか走査する
- [`prose-and-structure`](usecases/daily-check/prose-and-structure.md)。全リポジトリのスキルと文書を読み、継ぎ足しで崩れた構造・重複・定型文・誤訳・AI カス言語を見つけて伝えたいこと起点の再構築を依頼する
- [`repeated-corrections`](usecases/daily-check/repeated-corrections.md)。静的検査をすり抜ける違反や暗黙の状態機械を洗い出し、持ち主が同じ指摘を二度しなくて済むようにする
- [規約との比較](usecases/daily-check/repo-conventions.md)。全リポジトリを共通規約と設計チェックリストの全観点に照らし、未検出の違反に検査やリファクタリングを提案する
- [すべてのリポジトリの類似関数](usecases/daily-check/similar-code.md)。同一リポジトリ内・リポジトリ横断の類似関数を欠けた共通抽象化として見つける
- [`skill-rules`](usecases/daily-check/skill-rules.md)。スキルに文章で書かれた規則のうち `msch` で機械判定できるものを洗い出す
- [`upstream`](usecases/daily-check/upstream.md)。撤退条件を満たした上流逸脱と、新リリースが出た再実装元の上流をその場で判定する
