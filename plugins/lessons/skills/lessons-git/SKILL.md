---
name: lessons-git
description: masseater のリポジトリで push するとき、push 済みのブランチを reset・amend・rebase で書き直すとき、リモートのブランチを消すとき、pre-push が「Push again」で止まったときに読む。AI が過去に踏んだ落とし穴と経緯を集めている。
---

# lessons-git

git の操作で AI が踏んだ落とし穴と、その経緯を集める。

## push 済みのブランチを書き直して push すると、pre-push が古いコミットを取り込み直す

| 項目       | 内容                                                                                                                                                                                                                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 起きたこと | push 済みのコミットを `git reset --soft` で作り直し、ファイルの削除を外して push した。生成された pre-push が同名のリモートブランチを merge し、外したはずの削除が戻って「Push again」で止まった。リモートのブランチを `git push --delete` で消そうとしても、同じ merge が走って止まった。 |
| 原因       | pre-push の `msch --pre-push` は、リモートの既定ブランチと、今のブランチと同名のリモートブランチが HEAD の祖先でなければ merge する。push する ref が書き直しか削除かは見ない。閉じた PR の古い同名ブランチを取り込んで衝突したことが前にもあり、これで 2 回目になる。                     |
| 避け方     | push 済みのブランチは書き直さない。直すときは、リモートの先端の上に、戻すコミットを積んで push する。手元で書き直してしまったら `git reset --hard origin/<ブランチ>` でリモートの先端に戻してから積む。                                                                                    |
| 根拠       | https://github.com/masseater/masseater.dev/pull/2164 、https://github.com/masseater/ecosystems/blob/09c41ac3dee293a4647c2bfc922a8a68ef2fcb58/libs/vite-plus-adopt/src/features/merge-remote/model/merge-remote.ts                                                                          |
