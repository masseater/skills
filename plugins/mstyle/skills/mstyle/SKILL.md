---
name: mstyle
description: masseater のリポジトリで作業を始めるときに最初に読む入口。
argument-hint: "[作業の内容]"
---

# mstyle

masseater の開発はすべて自分専用であり、ベンダーロックインを受け入れる前提で設計・判断する。

masseater が「これが欲しい」と言うだけで、手作業なしで作られて動く状態を保つ。作業や比較を始める前に次の 3 つも読む。

- [`tech-stack`](references/tech-stack.md)：技術スタックの完成形と自作・借用の境目
- [`repositories`](references/repositories.md)：公開リポジトリの役割と置き場所の分け方
- [`now`](references/now.md)：選択肢を比べるときに踏まえる現在の関心（最新エントリのみ有効な文脈であり、規則ではない）

## 原則

判断に迷ったら、mstyle-principles プラグインの `principle-` で始まるスキルのうち、description が作業に当てはまるものを読む。原則は持ち主だけが変える。AI は原則を足さず、直さず、消さない。原則と食い違う事実に気づいたら <skill:lessons#record-lesson> に従って記録し、作業を続ける。経緯や失敗、手順、手段の一覧は AI が書いてそのまま main へ入れる。

## 進め方

作業を始めたら内容に合うユースケースを読み、その手順をそのままタスク一覧に写して進める。各ユースケースの `## 前提` に挙げた原則もあわせて読む。当てはまるユースケースがなければ近いものに沿って進め、完了後に新しいユースケースを足す。

持ち主への返事には、このセッションで実際に読み、判断を左右したユースケース名と原則名だけを挙げ、それぞれどの判断がどう変わったかを 1 行ずつ添える。

## ユースケース

- [調べて答える](usecases/investigate.md)
- [バグを直す](usecases/fix-bug.md)
- [計測する、性能や費用を改善する](usecases/measure.md)
- [計測が取れているか、適切かを確かめる](usecases/verify-measurement.md)
- [プロンプトの改善を確かめる](usecases/verify-prompt.md)
- [機能、画面、アプリを作る](usecases/build-feature.md)
- [一致判定、抽出、パースを書く](usecases/match-input.md)
- [新しいライブラリや手段を入れる](usecases/integrate.md)
- [やらかしや手作業を仕組みにする](usecases/mechanize.md)
- [Claude のフックや拡張を作る](usecases/build-claude-extension.md)
- [リポジトリを作る、切り出す](usecases/create-repo.md)
- [減らす、まとめる](usecases/simplify.md)
- [依存を更新する](usecases/update-dependencies.md)
- [赤い main を直す](usecases/red-main.md)
- [変更を main へ入れる](usecases/land-pr.md)
- [npm に公開する、書き込む](usecases/npm.md)
- [点検する、監査する](usecases/audit.md)
- [全リポジトリを毎日点検する（定期タスク）](usecases/daily-check.md)
- [仕組み全体から減らせるものを探す](usecases/simplify-mechanisms.md)
- [メモリを整理する](usecases/promote-memory.md)
- [上流に報告する、上流から逸れる](usecases/upstream.md)
- [issue を立てる](usecases/issue.md)
- [別のセッションへ投げるプロンプトを出す](usecases/handoff.md)
- [スキルを書く、直す、減らす](usecases/skill.md)
- [原則に関わる](usecases/principle.md)
- [学んだことや決定を残す](usecases/record-knowledge.md)
- [持ち主に報告する、確かめる](usecases/report.md)

文章や画面部品、音楽、スレッド・定期タスクの運用、ホロン間の役割分担は、それぞれのドメインのスキルを読んで手順に従う。
