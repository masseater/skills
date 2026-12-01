# 場面と部品

共有部品は [libs/ui](github:masseater/masseater.dev/libs/ui) に置き、分野別の部品は [libs/web-ui](github:masseater/masseater.dev/libs/web-ui)・[libs/effect-ui](github:masseater/masseater.dev/libs/effect-ui)・[libs/media-notes-ui](github:masseater/masseater.dev/libs/media-notes-ui) に分けて置く。実物の描画は静的ページ [gallery](../assets/gallery.html) で確認する（バッジはアプリ別スタイル定義のためサンプル定義で描画）。

## 操作

| 場面                                                         | 部品                                                                                                                                                                                                                                | 理由・使い方                                                                                                                                                                          |
| ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| クリックできる操作全般（ボタンの見た目にしたいリンクを含む） | [Button](github:masseater/masseater.dev/libs/ui/src/shared/ui/button.tsx#Button) / Effect UI は [Button](github:masseater/masseater.dev/libs/effect-ui/src/shared/ui/button.ts#Button)（[描画結果](../assets/gallery.html#button)） | [buttonVariants](github:masseater/masseater.dev/libs/ui/src/shared/lib/button-variants.ts#buttonVariants) でフォーカス・無効・不正状態を一元管理するため。リンクには `asChild` を渡す |

## 絞り込み

| 場面                                                   | 部品                                                                                                                                                          | 理由・使い方                                                                                                                                                                                                                     |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 項目が増えていく絞り込み選択肢の並び（タグ・種類など） | [ScrollChipRow](github:masseater/masseater.dev/libs/ui/src/shared/ui/scroll-chip-row.tsx#ScrollChipRow)（[描画結果](../assets/gallery.html#scroll-chip-row)） | 折り返し行にするとタグ増加で行数が増えて本文を押し下げるため、1 行横スクロールに統一する。子要素には `li` を渡し、選択中チップに `aria-current` か `aria-pressed` を付けると端のフェード領域に隠れたときだけ自動で可視範囲へ寄る |

## ラベル

| 場面                           | 部品                                                                                                                          | 理由・使い方                                                                                               |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| 操作できない状態・種類のラベル | [badgeOf](github:masseater/masseater.dev/libs/ui/src/shared/ui/badge.tsx#badgeOf)（[描画結果](../assets/gallery.html#badge)） | 手書き `span` と違い要素・スロット・バリアント属性が固定され、アプリ固有のスタイル定義だけを差し替えられる |

## 見出し

| 場面                                                         | 部品                                                                                                                                            | 理由・使い方                                                                    |
| ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| 節のタイトル（件数表示の有無を問わない）                     | [Heading](github:masseater/masseater.dev/libs/ui/src/shared/ui/heading.tsx#Heading)（[描画結果](../assets/gallery.html#heading)）               | `h2` 等への直接スタイル指定によるばらつきを防ぎ、バリアントで見た目を揃える     |
| 見出し付きのまとまり、図表のキャプション                     | [Titled](github:masseater/masseater.dev/libs/ui/src/shared/ui/titled.tsx#Titled)（[描画結果](../assets/gallery.html#titled)）                   | 用途に合う `kind` で見出しと中身の余白・階層を統一する                          |
| ページのタイトル                                             | [PageHeader](github:masseater/masseater.dev/libs/ui/src/shared/ui/page-header.tsx#PageHeader)（[描画結果](../assets/gallery.html#page-header)） | 導入文で始まるページは `stacked`、タイトル横に操作が並ぶヘッダーは `bar` を選ぶ |
| ページの末尾（サイト説明・ナビゲーションリンク・クレジット） | [PageFooter](github:masseater/masseater.dev/libs/ui/src/shared/ui/page-footer.tsx#PageFooter)（[描画結果](../assets/gallery.html#page-footer)） | 用途に合うバリアントで末尾の構成を揃える                                        |

## 表

| 場面           | 部品                                                                                                                                                                                                                                                                             | 理由・使い方                                                           |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| 表形式のデータ | [ui/table](github:masseater/masseater.dev/libs/ui/src/shared/ui/table/index.ts) と [ColumnHeadings](github:masseater/masseater.dev/libs/ui/src/shared/ui/table/column-headings.tsx#ColumnHeadings) / Effect UI は effect-ui の表部品（[描画結果](../assets/gallery.html#table)） | ラベルだけの見出し行は `ColumnHeadings` で書き、表構造と余白を統一する |

## 入力

| 場面                  | 部品                                                                                                                                                                                                                                                                                                                    | 理由・使い方                                                                                                                                      |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| テキスト入力欄        | web-ui の [Input](github:masseater/masseater.dev/libs/web-ui/src/shared/ui/input.tsx#Input) / Effect UI は [Input](github:masseater/masseater.dev/libs/effect-ui/src/shared/ui/input.ts#Input)（[描画結果](../assets/gallery.html#input)）                                                                              | 両方とも共通の [INPUT_CLASS](github:masseater/masseater.dev/libs/ui/src/shared/lib/input-class.ts#INPUT_CLASS) を参照し、見た目の変更が双方へ届く |
| ネイティブの `select` | Effect UI は [NativeSelect](github:masseater/masseater.dev/libs/effect-ui/src/shared/ui/native-select.ts#NativeSelect) / React の `select` 要素には [NATIVE_SELECT_CLASS](github:masseater/masseater.dev/libs/ui/src/shared/lib/native-select-class.ts#NATIVE_SELECT_CLASS)（[描画結果](../assets/gallery.html#input)） | フレームワークが違っても同一のクラス定義でスタイルを揃える                                                                                        |
| API キーの入力欄      | [ApiKeyInput](github:masseater/masseater.dev/libs/web-ui/src/shared/ui/api-key-input.tsx#ApiKeyInput)（[描画結果](../assets/gallery.html#input)）                                                                                                                                                                       | マスク表示や入力補助の挙動を共通化する                                                                                                            |

## ページの枠

| 場面                                                 | 部品                                                                                                                                                                                                                                                       | 理由・使い方                                                             |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `masseater.dev` 本体のサイト枠とヘッダー             | [SiteStage](github:masseater/masseater.dev/libs/ui/src/shared/ui/site-stage.tsx#SiteStage) + [PortfolioHeader](github:masseater/masseater.dev/libs/ui/src/shared/ui/portfolio-header.tsx#PortfolioHeader)（[描画結果](../assets/gallery.html#site-frame)） | サイト全体の余白・最大幅・ヘッダー構造を統一する                         |
| Effect UI の画面を載せる React ルート                | [EffectIsland](github:masseater/masseater.dev/libs/effect-ui/src/shared/ui/effect-island.tsx#EffectIsland)                                                                                                                                                 | React ルート上でのマウントとライフサイクル受け渡しを共通化する           |
| メディア区間に印やコメントを付けるデスクトップアプリ | [libs/media-notes-ui](github:masseater/masseater.dev/libs/media-notes-ui) の各部品                                                                                                                                                                         | 共通部品をページ側で並べ、アプリ固有のノート保存フォームと一覧だけを足す |
