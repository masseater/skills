---
name: gitbook-pages
description: Markdown で書いた資料を GitBook 風の複数ページの HTML に変換し、Artifact で公開する。説明資料を HTML で作るときに使う。
---

# gitbook-pages

HTML 資料を作るたびにレイアウトやスタイルを一から書かせると、中身より画面の組み立てに手数を取られる上、サイドバーや目次やページ間の見た目が資料ごとにばらつく。

AI は中身の Markdown と目次構成だけを書き、どの資料も共通の GitBook 風レイアウトでサイドバーの項目ごとに独立したページとして読める状態を保つ。

## 原稿の構成

資料ごとにスクラッチパッド（または作業ディレクトリ）配下へディレクトリを作り、`SUMMARY.md` と各ページの `.md` を置く。

```markdown
# 資料の名前

## グループの名前

* [概要](overview.md)
  * [詳細](overview/detail.md)
* [手順](steps.md)
```

| 対象 | 仕様と間違いやすい点 |
| --- | --- |
| 先頭のページ | `SUMMARY.md` 最上段のページが `index.html`（Artifact 本体）になるため、最初に読むページを一番上に置く |
| 各ページの見出し | `# ページの名前` で始める。`##` と `###` が右側の目次「このページ」に並ぶため、見出しは目次として通る語句にする |
| 使える記法 | GFM（表・箇条書き・番号付きリスト・コードブロック・リンク・画像）、`mermaid` コードブロック、`> [!NOTE\|TIP\|IMPORTANT\|WARNING\|CAUTION]` のみ。生 HTML は文字のまま表示されるため書かない |
| ページ間リンク | `.md` の相対パスで書く（公開後の HTML 名へ自動変換され、`SUMMARY.md` 未掲載ページへのリンクはビルドエラーになる） |

## ビルドと公開

```sh
node <スキルのディレクトリ>/scripts/build.ts <資料のディレクトリ> <出力先>
```

出力された JSON の `file_path` と `files` をそのまま Artifact の publish に渡す。手直し時は Markdown を編集して同じ `<出力先>` へ再ビルドし、同じ `file_path` で publish し直す（`file_path` が変わると別 URL になる）。
