---
description: やらかしや手作業を、検査やフックやスクリプトなどの仕組みにするときに読む。
metadata:
  keywords: 仕組み化, 自動化, フック, 検査, lint, やらかし, 再発防止, 手作業
---

# やらかしや手作業を仕組みにする

## 基づく原則

- <skill:mstyle-principles#principle-make-reproducible>
- <skill:mstyle-principles#principle-knowledge-placement>
- <skill:mstyle-principles#principle-do-everything-at-once>

## 手順

そのままタスクの一覧に写す。

1. やらかしや手作業を、実際の履歴（シェル履歴・ツール呼び出し・出力ファイル）から段階ごとに書き出す。記憶で書かない。
2. それが起きた仕組みを 1 文にする（なぜ起きたか、次も起きるのはなぜか）。
3. [手段の一覧](../references/mechanize/means.md) から、そのやらかしを最も確実に防ぐ手段を選ぶ。skill、ルール、lint に限らない。選ばなかった手段と理由をコミットメッセージに残す。
4. 先に、やらかしを再現する失敗例（テストや検査の入力）を作り、仕組みがそれを止めることを確かめる。
5. 手作業を置き換えるときは、[手作業を仕組みにする手順](../references/mechanize/convert-one-off-work.md) を踏む。
6. 同じやらかしが他のリポジトリにもないか探し、すべてに効かせる。
7. 仕組みが置き換えた文章（注意書き・メモリ・スキルの行）を消す。
8. 空のコンテナに新しくチェックアウトした状態で動くことを確かめ、PR を出して main へ入れる。
9. 使ってみて一覧に足すべき手段や向かない場面があれば、一覧を直す。

## 返事

入れた仕組みと止めた失敗例を伝え、消した文章を添える。
