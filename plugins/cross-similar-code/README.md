# cross-similar-code

リポジトリ単位の検査は自分のリポジトリ内しか見られず、丸写しでない「構造が似ている関数」も弾けないため、共通の抽象化が欠けていても既存の検査では見つからない。`cross-similar-code` は全リポジトリの類似関数（同一リポジトリ内とリポジトリ横断の両方）を [fallow](https://github.com/fallow-rs/fallow) の `similar-code` で検出し、共通化の統合依頼として返すプラグインである。

`/plugin install cross-similar-code@masseater` でインストールする。実行には Node.js と npm が要る。

## スキル

<!-- skills:generated -->

| 呼び出し                           | 使う場面                                                                                                                          | 本体のスキル |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| `/cross-similar-code:similar-code` | fallow similar-code を使って masseater の全リポジトリからリポジトリ内とリポジトリ横断の類似関数を見つけ、共通化の依頼として返す。 |              |

<!-- /skills:generated -->
