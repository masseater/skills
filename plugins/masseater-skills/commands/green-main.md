---
description: masseater.dev、ecosystems、ai-produced の main の verify が赤いとき、原因を 1 件ずつ直して緑に戻す。
argument-hint: "<リポジトリ> [失敗した run の URL]"
disable-model-invocation: true
---

# green-main

Skill ツールで `masseater-skills:fix-red-main` を呼び、その手順に従って main を緑に戻す。

対象: $ARGUMENTS

リポジトリ名だけが渡されたときは、そのリポジトリの main で直近に失敗した verify の run を自分で探す。
