# 機械が確かめられる参照記法

リポジトリ名・ファイルパス・関数名を地の文やバッククォートで書き写すと、改名や移動が起きても文章だけ古いまま残る。リンクの宛先として次の記法で書けば、構文の誤りを y8 の `docs/source-reference` 規則が検出し、宛先の実在を `msch-refs` が毎日検査する（非公開リポジトリは `GH_TOKEN` または `GITHUB_TOKEN` がないと不在扱いになる）。

## 記法

| 参照先 | 書き方 | 検査される内容 |
| --- | --- | --- |
| GitHub リポジトリ | `[msch](github:masseater/ecosystems)` | リポジトリが存在し、改名・アーカイブされていないこと |
| リポジトリ内のパス | `[msch](github:masseater/ecosystems/libs/msch)` | 既定ブランチに該当ファイル・ディレクトリがあること |
| ファイル内の宣言 | `[Config](github:owner/repo/src/config.ts#Config)` | 該当ファイルがその宣言を持つこと（`Config.validate` のように `.` で連結可） |
| npm パッケージ | `[effect](npm:effect)` | 公開済みで最新版が deprecated でないこと |
| npm パッケージの版 | `[effect](npm:effect@4.0.0)`、`[effect](npm:effect@beta)` | 指定の版または dist-tag が存在し deprecated でないこと（`^4` などの範囲指定は不可） |

- 行番号アンカー（`#L10`）は編集ですぐずれるため書かず、`#宣言名` で指す。パス末尾の `/`、`.`、`..`、空セグメントも書けない。
- 自分のリポジトリ内のファイルは通常の相対パスリンクで指し、この記法は他リポジトリのパス・ツール・ライブラリにだけ使う。
- 特定コミットに固定したいときは通常の `https://github.com/.../blob/<40桁SHA>/...` を使う（検査対象外）。README のように読者が GitHub 上で開くリンクは `https://github.com/<owner>/<repo>/blob/<ブランチ>/<パス>` のまま書いてよく、ブランチ指定であれば同じ実在検査の対象になる。
