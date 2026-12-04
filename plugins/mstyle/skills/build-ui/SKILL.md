---
name: build-ui
description: アプリの画面を作る・直す・レビューするときに読む。
argument-hint: "[作る画面・調整したい要素]"
---

# build-ui

同じ画面の書き方は何通りもあり、データが少なく回線の速いうちはどれも動く。データ量・レイテンシ・処理速度の負荷が重なると、手で組んだ要素や状態の置き場所の違いが入力の詰まりとして表に出る。状態が巻き戻り、アプリごとに見た目がばらつき、リロードやブラウザのコンテキストメニューといった Web の習慣も残る。見た目の細かな調整を言葉と推測の CSS で往復すると手戻りが増え、持ち主は数値を言葉に置き換えさせられる。

どの状態にも一意な置き場所があり、同じ役割の要素は 1 つの共有部品で書かれ、利用者の操作と外枠の表示が重い処理に止められず、持ち主は見た目を言葉で説明せず直接触って決められる。デスクトップアプリは出荷先の各 OS のネイティブな作法どおりに振る舞い、利用者は作業を失ったり待たされたりしない。

## ユースケース

| ユースケース                                             | 使う場面                                                                                                       |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| [`write-react`](usecases/write-react.md)                 | React のコンポーネント、ローダー、およびサーバーコードを記述、修正、またはレビューする                         |
| [`choose-ui-component`](usecases/choose-ui-component.md) | フィルターチップ、ラベル、見出し、テーブル、入力、ページの枠などの要素を作る前に、場面の一覧から共有部品を選ぶ |
| [`tweak-visually`](usecases/tweak-visually.md)           | React アプリの余白・角丸・影・色・文字を、持ち主がブラウザ上で要素を直接動かして決められるようにする           |
| [`desktop-app-quality`](usecases/desktop-app-quality.md) | デスクトップアプリを設計・開発・レビューし、各 OS への適合と日本語入力を確かめる                               |
| [`tweak-an-element`](usecases/tweak-an-element.md)       | 編集画面つきアーティファクトを公開し、確定値をソースへ反映する                                                 |

## 出典

- [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills/tree/063bee94c3f4df8453406c830b0a7df0f2860278/skills/react-best-practices)
- [adhhamdev/modern-react-guidance](https://github.com/adhhamdev/modern-react-guidance/tree/569e90f516aa5248afef0614ece3fb9ab36087be)
- [speakerdeck.com/react-no-sekkeiron](https://web.archive.org/web/20260914143312/https://speakerdeck.com/uhyo/react-no-sekkeiron)
- [zenn.dev/async-react-action-queue](https://web.archive.org/web/20260727064048/https://zenn.dev/uhyo/articles/async-react-action-queue)
- [zenn.dev/async-react-debounce](https://web.archive.org/web/20260727073559/https://zenn.dev/uhyo/articles/async-react-debounce)
- [zenn.dev/async-react-debounce-2](https://web.archive.org/web/20260727075214/https://zenn.dev/uhyo/articles/async-react-debounce-2)
- [imply.io/an-opinionated-guide-to-component-apis](https://web.archive.org/web/20260710203701/https://imply.io/blog/an-opinionated-guide-to-component-apis/)
- [gist rafaelrozon](https://gist.github.com/rafaelrozon/9fd6bc9efbce3e70311b364f87b89241/a2c1ee76bd90722161dd9ffe3b17b1dddf669b72)
