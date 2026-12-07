---
name: lessons-renovate
description: Renovate の設定で AI が経験した失敗事例と経緯をまとめ、Renovate のプリセットを書くとき、renovate.json の継承設定（extends）にプリセットを足すとき、gitIgnoredAuthors などの配列設定をプリセットとリポジトリの両方に書くときに読む。
---

# lessons-renovate

Renovate で AI が経験した失敗事例とその経緯をまとめる。

## 配列の設定を 2 つのプリセットに書くと、後から当たったプリセットの値だけが使われる

| 項目       | 内容                                                                                                                                                                                                                                                                                                                                                                            |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 起きたこと | msch のプリセットは `gitIgnoredAuthors` に `github-actions[bot]` を、vite-plus-adopt のプリセットは `masseater-manager[bot]` を書いていた。利用側は msch、vite-plus-adopt の順に `extends` するため、有効になっていたのは `masseater-manager[bot]` だけだった。逆にリポジトリ側で `github-actions[bot]` だけを書いたリポジトリでは、`masseater-manager[bot]` が抜け落ちていた。 |
| 原因       | Renovate が配列を連結するのは `mergeable: true` の設定（`packageRules` など）だけで、それ以外の配列は後から当たった値で丸ごと上書きされる。`gitIgnoredAuthors` には `mergeable` がない。                                                                                                                                                                                        |
| 避け方     | 連結されない配列設定は 1 か所にまとめる。複数のプリセットにまたがるなら後から当たるプリセットに全要素を列挙し、リポジトリ側で上書きするときもプリセット側の値を含めて全要素を書く。各設定に `mergeable` があるかは Renovate 本体の `lib/config/options/index.ts` で確かめる。                                                                                                   |
| 根拠       | https://github.com/renovatebot/renovate/blob/main/lib/config/options/index.ts の `gitIgnoredAuthors` と `packageRules`、https://github.com/renovatebot/renovate/blob/main/lib/config/utils.ts の `mergeChildConfig`                                                                                                                                                             |
