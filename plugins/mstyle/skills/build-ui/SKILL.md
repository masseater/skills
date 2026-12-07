---
name: build-ui
description: アプリの画面を作る、直す、レビューするときに読む。
argument-hint: "[作る画面や調整したい要素]"
---

# build-ui

同じ画面の書き方は何通りもあり、データが少なく回線の速いうちはどれでも動く。データ量が増え、通信や処理に時間がかかるようになると、状態の置き場所や手組みの要素の違いが入力の引っかかりとして表に出る。状態の巻き戻りやアプリごとの見た目のばらつきが起き、リロードや右クリックメニューなどブラウザ特有の挙動も残る。見た目の細かな調整を言葉の指示と当て推量の CSS でやり取りすると手戻りが重なり、持ち主も頭の中の数値をいちいち言葉にしなければならなくなる。

どの状態も置き場所が 1 つに決まり、同じ役割の要素には共通の部品を使う。重い処理が走っても外枠の表示や利用者の操作を止めず、見た目の微調整は持ち主が画面を直接触って決める。デスクトップアプリは出荷先の各 OS の作法に沿って動き、利用者の作業を失わせたり待たせたりしない。

## ユースケース

| ユースケース                                             | 使う場面                                                                                       |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| [`write-react`](usecases/write-react.md)                 | React のコンポーネントやローダー、サーバー側の処理を書く、直す、レビューする                   |
| [`choose-ui-component`](usecases/choose-ui-component.md) | 絞り込みチップやラベル、見出し、表、入力欄、ページの枠を作る前に、場面の一覧から共有部品を選ぶ |
| [`tweak-visually`](usecases/tweak-visually.md)           | React アプリの余白や角丸、影、色、文字を、持ち主がブラウザ上で直接動かして決められるようにする |
| [`desktop-app-quality`](usecases/desktop-app-quality.md) | デスクトップアプリを設計、開発、レビューし、各 OS の作法と日本語入力を確かめる                 |

## 出典

- [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills/tree/063bee94c3f4df8453406c830b0a7df0f2860278/skills/react-best-practices)
- [adhhamdev/modern-react-guidance](https://github.com/adhhamdev/modern-react-guidance/tree/569e90f516aa5248afef0614ece3fb9ab36087be)
- [speakerdeck.com/react-no-sekkeiron](https://web.archive.org/web/20260914143312/https://speakerdeck.com/uhyo/react-no-sekkeiron)
- [zenn.dev/async-react-action-queue](https://web.archive.org/web/20260727064048/https://zenn.dev/uhyo/articles/async-react-action-queue)
- [zenn.dev/async-react-debounce](https://web.archive.org/web/20260727073559/https://zenn.dev/uhyo/articles/async-react-debounce)
- [zenn.dev/async-react-debounce-2](https://web.archive.org/web/20260727075214/https://zenn.dev/uhyo/articles/async-react-debounce-2)
- [imply.io/an-opinionated-guide-to-component-apis](https://web.archive.org/web/20260710203701/https://imply.io/blog/an-opinionated-guide-to-component-apis/)
- [gist rafaelrozon](https://gist.github.com/rafaelrozon/9fd6bc9efbce3e70311b364f87b89241/a2c1ee76bd90722161dd9ffe3b17b1dddf669b72)
