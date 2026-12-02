# repo-gates

Vite+ のリポジトリでの作業を検査で囲むプラグインである。どのリポジトリ向けのフックもリポジトリの `.claude/` には置かず、このプラグインに置く。使うリポジトリは `.claude/settings.json` の `extraKnownMarketplaces` に masseater/skills を足し、`enabledPlugins` で `repo-gates@masseater` を有効にする。

## フック

- `PreToolUse` は、Bash での pnpm・pnpx・pn・pnx の直接実行を止め、対応する `vp` のコマンドを示す。
- `PostToolUse` は、ファイルを書き換えるたびに `fallow --changed-since HEAD` を走らせ、失敗を返し、重複の検出を伝える。`git commit` のあとは別の worktree で `/simplify` を走らせ、簡潔にできたらそのブランチを知らせる。
- `REPO_GATES_TEXTLINT_CONFIG` に textlint の設定（JSON）があるリポジトリでは、書き換えた `.md` と `.tsx`、スレッドへの投稿を textlint で検査する。
- `Stop` は `vp run verify` を走らせ、失敗したら止める。続いて別の目のエージェントが、検査の緩和、自作の正当性、コロケーション、Web の書き方を審査する。
- プロジェクトに TanStack Intent の `.intent/hooks/intent-claude-gate.mjs` があれば、SessionStart と編集の前にそれを走らせる。
