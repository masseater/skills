---
description: 聞き手の問いに答える順でスライドを組み、GitBook 風の HTML と PDF で渡す。
argument-hint: "[スライドの主題と聞き手]"
disable-model-invocation: true
---

# slides

次の順に Skill ツールで呼び、その手順に従ってスライドを作る。

1. `cogload:slide-content` で構成、各スライドの中身、スピーカーノートを書く。
2. `cogload:gitbook-slides` で、1 枚を 1 ページにした HTML に組み、Artifact と PDF で渡す。

主題と聞き手: $ARGUMENTS
