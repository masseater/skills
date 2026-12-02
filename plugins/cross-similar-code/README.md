# cross-similar-code

リポジトリごとのゲートは自分のリポジトリ内しか見ず、コピーではない「似ているだけの関数」も弾けないため、欠けている共通抽象化はどのゲートにも映らない。`cross-similar-code` は全リポジトリの類似関数（同一リポジトリ内・リポジトリ横断の両方）を [fallow](https://github.com/fallow-rs/fallow) の `similar-code` で検出し、統合依頼として返すプラグインである。

インストールは `/plugin install cross-similar-code@masseater` で行う。実行には Node.js と npm が必要である。

## スキル

<!-- skills:generated -->

| 呼び出し                           | 使う場面                                                                                                                          | 本体のスキル |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| `/cross-similar-code:similar-code` | fallow similar-code を使って masseater の全リポジトリからリポジトリ内・リポジトリ横断の類似関数を見つけ、共通化の依頼として返す。 |              |

<!-- /skills:generated -->
