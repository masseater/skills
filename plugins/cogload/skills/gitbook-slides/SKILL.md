---
name: gitbook-slides
description: スライドを 1 枚 1 ページの GitBook 風単一 HTML に組み立て、Artifact と PDF で渡す。プレゼンのスライドを HTML や PDF にするときに使う。
---

# gitbook-slides

スライドを渡すたびにページ送り、一覧、スピーカーノート、PDF 出力の仕組みを一から組むと、デッキごとに操作が変わって持ち主が毎回覚え直すことになる。1 ページを縦スクロールで見せる形でも、今どの枚を読んでいるかを意識し続ける負担が生じる。

どのデッキも同じ操作画面で開いている枚を見失わずに読め、発表・読み物・PDF・読み上げ原稿のすべてを単一の構成から揃えて渡せる状態を保つ。

## 原稿の構成

スクラッチパッド（または作業ディレクトリ）配下にデッキのディレクトリを作り、`SUMMARY.md`、各枚の `.html`、`deck.css` を置く（動く見本と全枚一覧の `preview.png` は [examples/](examples/) にある）。

```markdown
# デッキの名前

* [表紙](cover.html)

## グループの名前

* [各枚の中身を示す語句](problem.html)
```

```html
<section class="problem">
  <h2>見出し</h2>
  <svg viewBox="0 0 1200 600">...</svg>
  <p class="message">この枚で最も伝えたい 1 文。</p>
  <aside class="notes">
    <p>そのまま読み上げられるスピーカーノート。</p>
  </aside>
</section>
```

| 要素 | 仕様 |
| --- | --- |
| 画面寸法と `deck.css` | `1920×1080` px 固定（表示倍率は自動追従）。既定デザインへの収束を防ぐためスライド本体の既定スタイルはなく、背景・余白・文字サイズは `deck.css` の `.slide` で定義する |
| `<section>` | 1 ファイルにつき `<section>` を 1 つだけ置く（`class` で枚ごとのスタイルを当てる） |
| `<p class="message">` | スライド下端の定位置（`--message-inset`・`--message-bottom` で調整、見た目は `.slide .message`）に固定される。1 文だけを見せる枚は `<section class="statement">` に入れると上下中央に配置される |
| `<aside class="notes">` | 通常画面のスライド下部にだけ表示され、発表画面と PDF には出ない |
| 図と画像 | `<img>` 経由の SVG にはデッキのフォントが効かないため `<svg>` を直接書く。ラスタ画像は相対パスで書けば HTML に埋め込まれる |

## ビルド・目視検査・受け渡し

```sh
node <スキルのディレクトリ>/scripts/build.ts <デッキのディレクトリ> <出力先> --pdf
node <スキルのディレクトリ>/scripts/preview.ts <デッキのディレクトリ> preview.png
```

- **実物画像での崩れ検査**：ビルド成功だけでは描画崩れを防げないため、渡す前に必ず `preview.ts` で書き出した一覧画像を目で見て、はみ出し・重なり・不自然な折り返しを直す。
- **3 点セットでの受け渡し**：ビルド出力 JSON の `file_path` を Artifact に publish し（更新時は同じ出力先・同じ `file_path` を保つ）、Artifact 内では印刷できないため `--pdf` で出力された `slides.pdf` を直接添付し、JSON の `script`（全ノートの通し原稿）と合わせた **Artifact リンク・PDF・読み上げ原稿の 3 点**を渡す。
