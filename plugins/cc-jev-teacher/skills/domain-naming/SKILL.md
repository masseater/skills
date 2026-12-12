---
name: domain-naming
description: "クラス、関数、型、モジュールに、仕組み（処理、保存、変換、通信）ではなく業務上の概念を表す名前を付ける。名前を付けるとき、見直すとき、ドメインモデルをレビューするときに使う。Triggers: 命名, ドメイン, DDD, ユビキタス言語, 用語集, rename, naming."
---

# domain-naming

名前には、業務に詳しい人が同じ対象を指すときの言葉を使う。HTTP や DB、CLI との接続層や汎用ユーティリティは仕組みの名前でよい。

まずプロジェクトの用語集を探し、なければ README と既存のコードから業務の言葉を拾う。次に対象が業務で何を表すかを 1 文で書く。書けなければ勝手に名付けず利用者に確かめる。

その 1 文の主語か目的語を名前に採る。用語集に語があればそれを使い、同じ対象に別の語を当てない。新しい概念は用語集に足し、足し方は [mattpocock/skills](https://github.com/mattpocock/skills) リポジトリの domain-modeling スキルに従う。

既存の命名を見直すときは [references/smells.md](references/smells.md) の兆候を手がかりに、仕組みで名付けられた箇所を探す。
