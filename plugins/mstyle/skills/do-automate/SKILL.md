---
name: do-automate
description: 持ち主の手作業やくり返す指示を、自動化の原則に沿って仕組みにする。
argument-hint: "[自動化したい手作業、くり返している指示]"
disable-model-invocation: true
---

# do-automate

持ち主の手作業やくり返す指示を仕組みにする（`mstyle:mstyle` の playbook「仕組みにする」と、それが基づく原則に従う）。対象が渡されなければ、持ち主のくり返している指示を直近の会話とコミットから探して示す。

自動化したいことは「$ARGUMENTS」である。
