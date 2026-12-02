---
name: mstyle
description: masseater のリポジトリで作業するときの入口。技術スタックの完成形、自作するものと借りるものの境目、判断に迷ったときに立ち返る原則を示す。リポジトリで作業を始めるとき、技術やサービスを選ぶとき、新しい処理・ヘルパー・ラッパー・ツール・外部 API クライアントを書き始める前、自作するか既存のものを使うか決めるとき、ライブラリや新しい手段を導入するとき、手作業を仕組みにするとき、ログインや Access の背後を確かめるとき、持ち主に判断や質問を回す前、新しい言語・形式・配布先を足すとき、リポジトリの構成を変えるときに読む。
argument-hint: "[作業の内容]"
metadata:
  role: index
---

# mstyle

AI に技術選定を任せると、書かれていない前提を世間の OSS 定石で埋めて第三者向けに汎用化しすぎるか、逆に境目なく言語仕様のコアまで自作し始めてツール作り自体が目的化する。masseater は自分用の開発に特化し、ベンダーロックインを受け入れ、不満が出ればその場で AI に直させるため、世間一般の正解は当てはまらない。

masseater が「これが欲しい」と言うだけで、手作業なしに作られて動く状態を保つ。作業や比較に入る前に次も読むこと。

- [`tech-stack`](references/tech-stack.md)。技術スタックの完成形と、自作・借用の境目
- [`development-flow`](references/development-flow.md)。masseater.dev と ecosystems の棲み分けと、コードの置き場所
- [`now`](references/now.md)。選択肢を比べるときに踏まえる現在の関心（最新エントリのみ有効な文脈であり、規則ではない）

状況に合うものも読むこと。

- [`find-before-build`](references/find-before-build.md)。新しい処理・ヘルパー・ラッパー・ツール・外部 API クライアントを書き始める前に、ランタイム、ワークスペース、公開パッケージから既存のものを探して使う。
- [`debug-like-a-human`](references/debug-like-a-human.md)。ログインや Access の背後を、持ち主と同じ認証経路を通って自分で確かめる。
- [`reporting`](references/reporting.md)。持ち主へチャットで報告・確認を書くとき、判断カードを出すとき、課金される生成や手作業を頼むときに、書き方と出す順を決める。
- [`naming`](references/naming.md)。プロダクトや概念に新しい名前を付けるとき。
- [`human-judgment-line`](references/human-judgment-line.md)。質問や判断カードを出す前、AI で確かめにくい部分に気づいたとき、持ち主の判断に残す範囲を合意済みの一覧で定める。

## 原則

判断に迷ったときに立ち返る原則は、`principle-` で始まるスキルに 1 つずつある。各スキルの description が効く場面を示すので、作業に合うものを読む。

原則は持ち主の思想であり、持ち主だけが変える。AI は原則を足さず、直さず、消さない。作業中に原則と食い違う事実に気づいたら、masseater/skills の `maintenance/lessons.md` に記録して作業を続ける。経緯、落とし穴、手順は AI が書き、そのまま main に入れる。

## ユースケース

- [`integrate`](usecases/integrate.md)。ライブラリや新しい手段を導入するとき、既存コードの移行と旧手段の機械的な封じ込めまでやり切る。
- [`make-reproducible`](usecases/make-reproducible.md)。手作業や使い捨てスクリプトで行った手順を、再現できるしくみに置き換える形を選ぶ。
- [`convert-one-off-work`](usecases/convert-one-off-work.md)。すでに行った手作業や使い捨てスクリプトを再現可能な仕組みに置き換える
- [`run-ai-step-by-step`](usecases/run-ai-step-by-step.md)。複数段階の判断作業をステップ別プロンプトとコード検証つきのコマンドにする
