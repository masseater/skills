---
description: コードを書くときの import、状態、型、環境変数の決まりを確かめるときに読む。
---

# コードの書き方

- import と再エクスポートは、拡張子と `index.ts` まで書く（`./model/build.ts`・`./ui/index.ts`・`#/features/build-site/index.ts`）。素の Node ESM と `nodenext` でそのまま解決させるためである。
- 状態は真偽値フラグの組み合わせではなく、判別共用体で表す。
- ライブラリが型を持つ値は `unknown` に落とさず、そのまま `Schema.decode*` に渡す。
- 環境変数には環境ごとに変わる値だけを入れる。固定値はコード、Alchemy の設定、CLI のフラグに置く。
