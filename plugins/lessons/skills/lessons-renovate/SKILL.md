---
name: lessons-renovate
description: Renovate の preset を書くとき、renovate.json の extends に preset を足すとき、gitIgnoredAuthors などの配列の設定を preset とリポジトリの両方に書くときに読む。AI が過去に踏んだ落とし穴と経緯を集めている。
---

# lessons-renovate

Renovate で AI が踏んだ落とし穴と、その経緯を集める。

## 配列の設定を 2 つの preset に書くと、後から当たった preset の値だけが効く

| 項目       | 内容                                                                                                                                                                                                                                                                                                                                                   |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 起きたこと | msch の preset は `gitIgnoredAuthors` に github-actions[bot] を、vite-plus-adopt の preset は masseater-manager[bot] を書いていた。利用側は msch、vite-plus-adopt の順に extends するので、効いていたのは masseater-manager[bot] だけだった。リポジトリ側に github-actions[bot] だけを書いたリポジトリでは、逆に masseater-manager[bot] が抜けていた。 |
| 原因       | Renovate が連結するのは `mergeable: true` の設定（`packageRules` など）だけで、それ以外の配列は後から当たった値で丸ごと置き換える。`gitIgnoredAuthors` には `mergeable` が無い。                                                                                                                                                                       |
| 避け方     | 連結されない配列は 1 か所にだけ書く。preset に分けて書くなら、後から当たる preset に全部の値を書く。リポジトリ側で上書きするときも preset の値を含めて全部を書く。設定ごとに `mergeable` の有無を `lib/config/options/index.ts` で確かめる。                                                                                                           |
| 根拠       | https://github.com/renovatebot/renovate/blob/main/lib/config/options/index.ts の `gitIgnoredAuthors` と `packageRules`、https://github.com/renovatebot/renovate/blob/main/lib/config/utils.ts の `mergeChildConfig`                                                                                                                                    |
