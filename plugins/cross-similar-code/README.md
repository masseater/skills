# cross-similar-code

リポジトリごとのゲートは自分のリポジトリ内しか見ず、コピーではない「似ているだけの関数」も弾けないため、欠けている共通抽象化はどのゲートにも映らない。`cross-similar-code` は全リポジトリの類似関数（同一リポジトリ内・リポジトリ横断の両方）を [fallow](https://github.com/fallow-rs/fallow) の `similar-code` で検出し、統合依頼として返すプラグインである。

インストールは `/plugin install cross-similar-code@masseater` で行う。セッション開始フックが固定バージョンの `fallow`・`fallow-similar-code` とローカルモデル（`fallow similar-code setup --local --yes`、持ち主許可済み）を非同期で `~/.cache/cross-similar-code` に用意する。実行には Node.js と npm が必要である。

## スキル

<!-- skills:generated -->
| 呼び出し | 使う場面 | 本体のスキル |
| --- | --- | --- |
| `/cross-similar-code:similar-code` | fallow similar-code を使って masseater の全リポジトリからリポジトリ内・リポジトリ横断の類似関数を見つけ、共通化の依頼として返す。 |  |
<!-- /skills:generated -->

## fallow の制約と走査方式

| fallow の制約 | そのまま流したときの問題 | `sweep.ts` の対処 |
| --- | --- | --- |
| 1 回の実行で 1 ルートしか解析せず、シンボリックリンクを無視する | リンクで並べたリポジトリが 0 ファイルとして黙って飛ばされる | 1 つの親ディレクトリ直下に実体のディレクトリを並べて解析する |
| 比較上限が 100 万組（最大 1,414 関数）で、超えると `partial` になる | 全体を一度に流すと一部の組しか比較されない | `--file` で起点を絞りつつディレクトリ単位で分割し、全区画を `complete` に揃える |
| キャッシュ空時は 1 関数あたり約 0.24 秒かかり、強制終了時に途中結果を残さない | タイムアウトすると計算分が失われる | 先に小単位で埋め込みを確定させてキャッシュし、2 回目以降を高速化する |
