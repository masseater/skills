---
name: lessons-github
description: GitHub の PR をマージするとき、gh api で PR を操作するとき、クラウドセッションの自動判定で GitHub の操作が止められたときに読む。AI が過去に踏んだ落とし穴と経緯を集めている。
---

# lessons-github

GitHub の操作で AI が踏んだ落とし穴と、その経緯を集める。

## クラウドセッションで PR を直接マージすると自動判定に止められる

- 起きたこと: クラウドセッションの auto mode で `gh api -X PUT repos/<owner>/<repo>/pulls/<n>/merge -f merge_method=squash` を呼ぶと、持ち主がマージを常に許可しているのに「Destructive or Unwanted Actions」として拒まれた。持ち主に判断カードを出すことになり、持ち主の手間が増えた。
- 原因: 自動判定は、その会話の中で持ち主が名指ししていないマージを、元に戻しにくい操作として止める。持ち主の常設の許可は判定に届かない。
- 避け方: マージの API を自分で呼ばない。masseater のリポジトリでは、draft でない PR を masseater-manager のマージキューが拾い、必須チェックが通ればマージする。PR を ready にして push するだけでよい。GitHub の自動マージ（`ccr/auto_merge`）を有効にしても、masseater-manager が外してキューに任せる。必須チェックの `up-to-date` が落ちたら、main を取り込んで push し直す。
- as-of: 2026-12-02
- 根拠: https://github.com/masseater/ecosystems/pull/322 、https://github.com/masseater/skills/pull/587
