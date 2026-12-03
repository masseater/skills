---
name: do-principle
description: 原則を持ち主と壁打ちしながら足す・直す・消す。
argument-hint: "[足したい・直したい原則の考え]"
disable-model-invocation: true
---

# do-principle

持ち主と壁打ちしながら原則を足す・直す・消す（`mstyle:mstyle` の playbook「原則に関わる」）。考えが渡されなければ、持ち主に何を原則にしたいかを聞く。

持ち主の考えは「$ARGUMENTS」である。

!`mkdir -p "${CLAUDE_PLUGIN_DATA}/principle-sessions" && touch "${CLAUDE_PLUGIN_DATA}/principle-sessions/${CLAUDE_SESSION_ID}"`
