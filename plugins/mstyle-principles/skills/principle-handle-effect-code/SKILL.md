---
name: principle-handle-effect-code
description: 素の TypeScript の書き方だけを想定して仕組みを作りたくなったときに読む。
---

# principle-handle-effect-code

masseater はすべてのコードを Effect で書いている。素の TypeScript の書き方しか想定していない仕組みでは、そのコードを 1 つも正しく扱えないのに、問題がないように見えてしまう。

どの仕組みでも、Effect で書いたコードを素の TypeScript のコードと同じように扱える状態を保つ。

## ルール

仕組みを作るときは、Effect で書いたコードも素の TypeScript のコードと同じように扱えるようにする。
