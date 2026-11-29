# 場面と部品

共有の部品は [libs/ui](github:masseater/masseater.dev/libs/ui) にある。特定の種類の画面に属する部品は、[libs/web-ui](github:masseater/masseater.dev/libs/web-ui)、[libs/effect-ui](github:masseater/masseater.dev/libs/effect-ui)、[libs/media-notes-ui](github:masseater/masseater.dev/libs/media-notes-ui) にある。

各行は、状態、場面、部品、理由でできている。「決定」は持ち主が選んだもの、「現状」は今のアプリの使われ方から書き起こしたものである。

## 操作

- 現状。クリックできる操作全般。ボタンの見た目にしたいリンクも含む。部品は [Button](github:masseater/masseater.dev/libs/ui/src/shared/ui/button.tsx#Button)。リンクには `asChild` を渡して、ボタンの見た目を持たせる。バリアントとサイズは [buttonVariants](github:masseater/masseater.dev/libs/ui/src/shared/lib/button-variants.ts#buttonVariants) から来るので、フォーカス、無効、不正の状態が 1 か所で決まる。Effect UI の画面では、同じバリアントを適用する effect-ui の [Button](github:masseater/masseater.dev/libs/effect-ui/src/shared/ui/button.ts#Button) を使う。

## 絞り込み

- 決定。ほかの内容を絞り込む選択肢の並びで、増えていくもの（タグ、種類など）。部品は、1 行のまま横にスクロールするチップ列で、[libs/ui](github:masseater/masseater.dev/libs/ui) に置く。理由は、折り返す行ではタグが増えるたびに行が増えて内容を押し下げ、持ち主が、タグが増えるたびに行が増える形を望まないからである。この部品はこのワークスペースで作っている最中である。マージされたら、このリンクをその宣言に向け直す。

## ラベル

- 現状。操作できない、状態や種類のラベル。部品は、アプリ独自のスタイル表を渡して [badgeOf](github:masseater/masseater.dev/libs/ui/src/shared/ui/badge.tsx#badgeOf) で作るバッジ。要素、スロット、バリアントの属性が固定され、見た目だけがアプリに残る。手で作った span にはこの固定がない。

## 見出し

- 現状。節のタイトル（件数の有無を問わない）。部品は [Heading](github:masseater/masseater.dev/libs/ui/src/shared/ui/heading.tsx#Heading)。見た目は、`h2` を手でスタイルせず、バリアントで選ぶ。
- 現状。題を付けた内容のまとまり、または図表のキャプション。部品は [Titled](github:masseater/masseater.dev/libs/ui/src/shared/ui/titled.tsx#Titled)で、合う kind を選ぶ。
- 現状。ページのタイトル。部品は [PageHeader](github:masseater/masseater.dev/libs/ui/src/shared/ui/page-header.tsx#PageHeader)。導入文で始まるページは stacked、タイトルの横に操作が並ぶヘッダーは bar のレイアウトにする。
- 現状。ページの末尾（サイトの説明、ナビゲーションのリンク、クレジットのいずれか）。部品は [PageFooter](github:masseater/masseater.dev/libs/ui/src/shared/ui/page-footer.tsx#PageFooter)で、合うバリアントを選ぶ。

## 表

- 現状。表形式のデータ。部品は [ui/table](github:masseater/masseater.dev/libs/ui/src/shared/ui/table/index.ts) の各部品。ラベルだけの見出し行は [ColumnHeadings](github:masseater/masseater.dev/libs/ui/src/shared/ui/table/column-headings.tsx#ColumnHeadings) で書く。Effect UI の画面では effect-ui の表を使う。

## 入力

- 現状。テキスト入力。部品は web-ui の [Input](github:masseater/masseater.dev/libs/web-ui/src/shared/ui/input.tsx#Input)。Effect UI の画面では effect-ui の [Input](github:masseater/masseater.dev/libs/effect-ui/src/shared/ui/input.ts#Input) を使う。どちらも [INPUT_CLASS](github:masseater/masseater.dev/libs/ui/src/shared/lib/input-class.ts#INPUT_CLASS) から描かれるので、見た目の変更が両方に届く。
- 現状。ネイティブの select。部品は effect-ui の [NativeSelect](github:masseater/masseater.dev/libs/effect-ui/src/shared/ui/native-select.ts#NativeSelect)。React の select には [NATIVE_SELECT_CLASS](github:masseater/masseater.dev/libs/ui/src/shared/lib/native-select-class.ts#NATIVE_SELECT_CLASS) を当てる。
- 現状。API キーの入力欄。部品は [ApiKeyInput](github:masseater/masseater.dev/libs/web-ui/src/shared/ui/api-key-input.tsx#ApiKeyInput)。

## ページの枠

- 現状。masseater.dev 自身のサイトのステージとヘッダー。部品は [SiteStage](github:masseater/masseater.dev/libs/ui/src/shared/ui/site-stage.tsx#SiteStage) と [PortfolioHeader](github:masseater/masseater.dev/libs/ui/src/shared/ui/portfolio-header.tsx#PortfolioHeader)。
- 現状。Effect UI の画面を載せる React のルート。部品は [EffectIsland](github:masseater/masseater.dev/libs/effect-ui/src/shared/ui/effect-island.tsx#EffectIsland)。
- 現状。メディアの範囲に印やコメントを付けるデスクトップアプリ。部品は media-notes-ui の各部品。ページがそれらを並べ、アプリが保存するノートのフォームと一覧を足す。
