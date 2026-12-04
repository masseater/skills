---
name: do-principle
description: 原則を持ち主と壁打ちしながら足す・直す・消す。
argument-hint: "enable | disable | [足したい・直したい原則の考え]"
disable-model-invocation: true
---

# do-principle

`enable` か考えを付けて打つとこのセッションで原則を書けるようになり、`disable` を付けて打つと書けなくなる。

書けるあいだは、持ち主と壁打ちしながら原則を足す・直す・消す（`mstyle:mstyle` の playbook「原則に関わる」）。考えが渡されなければ、持ち主に何を原則にしたいかを聞く。`disable` が渡されたら、原則を書けなくなったことだけを伝える。

渡されたのは「$ARGUMENTS」である。
