---
description: ポータル経由で持ち主専用の MCP を動かしてモンキーテストするときに読む。
---

# ポータル経由で持ち主専用の MCP を走らせる

Access 配下にある MCP サーバーや独自 OAuth を使う MCP サーバーは、持ち主がログイン済みのポータル（`masseater-mcp`）の `portal_codemode_execute` から呼べる。ポータルは上流の入力検証を素通しするため、型違い・長文・制御文字などの乱数入力もそのまま上流へ届く（持ち主に別ログインやトークン発行は一切頼まない）。入力生成と合否判定は masseater.dev の `tools/monkey-test` に任せ、ポータル内では呼び出し結果の種別だけを返す。

## 手順

### 対象のツールを書き出す

`portal_list_servers` が返す一覧から、持ち主が運用する全サーバーを対象に選ぶ（外部の第三者 API を呼んで費用や副作用が生じる上流は除く）。`portal_codemode_search` で `codemode.tools()` を呼び、`annotations.readOnlyHint` が `true` のツールに絞る。対象ツールの `name`・`inputSchema`・`annotations` を JSON 配列で作業ファイルへ書き出す。

### 呼び出し計画を作る

`tools/monkey-test` でシード固定の呼び出し計画を生成する。対象サーバーは `--portal-server` に 1 つずつ渡す。

```sh
node bin/monkey-test.ts --portal-tools <ツールのファイル> --portal-server <サーバー> ... --seed <n> > <計画のファイル>
```

### ポータルで実行する

計画ファイルの JSON 配列で `__PLAN__` を置き換え、`portal_codemode_execute` で実行する。トークン等の値は一切返さない。

```js
async () => {
  const plan = __PLAN__;
  const expand = (value) =>
    Array.isArray(value)
      ? value.map(expand)
      : value && typeof value === "object"
        ? "$repeat" in value
          ? value.$repeat.repeat(value.times)
          : Object.fromEntries(Object.entries(value).map(([key, item]) => [key, expand(item)]))
        : value;
  const run = async ({ tool, arguments: args }) => {
    let timer;
    const late = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error("monkey-timeout")), 30000);
    });
    try {
      await Promise.race([codemode[tool](expand(args)), late]);
      return { kind: "answered" };
    } catch (error) {
      const message = String(error && error.message !== undefined ? error.message : error);
      return message === "monkey-timeout"
        ? { kind: "timeout" }
        : { kind: "error", message: message.slice(0, 200) };
    } finally {
      clearTimeout(timer);
    }
  };
  const outcomes = [];
  for (let at = 0; at < plan.length; at += 8) {
    outcomes.push(...(await Promise.all(plan.slice(at, at + 8).map(run))));
  }
  return outcomes;
};
```

### 判定行を出す

返った配列を結果ファイルに保存し、`--portal-outcomes` を付けて判定行（`monkey.finding mcp-... portal <ツール> <ラベル>: <詳細>`）を出す。

```sh
node bin/monkey-test.ts --portal-tools <ツールのファイル> --portal-server <サーバー> ... --seed <n> --portal-outcomes <結果のファイル>
```

## 判定の見方と制約

説明文つきの入力検証エラーは正常な拒否として通過し、説明が空の失敗は `mcp-contract`、HTTP 5xx や内部エラー文は `mcp-server-error`、30 秒無応答は `mcp-hang` になる。なおポータル経由では `tools/list` の順序安定性・接続切断（`mcp-crash`）・`outputSchema` 違反までは見えないため、それらも検査したいサーバーは `MONKEY_ACCESS_TOKENS` による直接経路でも走らせる。
