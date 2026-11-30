# ポータル経由で MCP を走らせる

Access 配下や独自の OAuth を持つ MCP サーバーは、持ち主がすでにログインしているポータル（`masseater-mcp`）の `portal_codemode_execute` から呼べる。ポータルは上流の入力検証をそのまま通すので、型違い・長い文字列・制御文字といった乱数入力もそのまま上流に届く。持ち主に別のログインや、トークンを出す操作を頼まない。

入力の生成と判定は monkey-test の TypeScript が持ち、ポータルの中では呼び出して結果の種類を返すだけにする。生成と判定をここに書き写さない。

## 手順

1. `portal_list_servers` が返すサーバーのうち、持ち主が運用するものすべてを走らせる対象にする。対象のサーバーは毎回この一覧から決めるので、サーバーを足してもこの文書を直す必要はない。`portal_codemode_search` で `codemode.tools()` を呼び、対象のサーバーのツールのうち `annotations.readOnlyHint` が真のものについて、`name`、`inputSchema`、`annotations` を JSON の配列にして、作業用のフォルダのファイルに書く。書き込むツールは `readOnlyHint` が真でないので、ここで外れる。対象は持ち主が運用するサーバーだけで、第三者の API を呼んで費用や副作用が第三者に出る上流は含まれない。
2. `tools/monkey-test` で計画を出す。同じシードは同じ計画になる。ツールの名前は `<サーバー>_<ツール>` の形なので、ステップ 1 でツールを書き出したサーバーを `--portal-server` に 1 つずつ渡す。

   ```sh
   node bin/monkey-test.ts --portal-tools <ツールのファイル> --portal-server <サーバー> ... --seed <n> > <計画のファイル>
   ```

3. `portal_codemode_execute` に次のコードを渡す。`__PLAN__` を計画のファイルの中身（JSON の配列）に置き換える。コードは結果の種類だけを返し、トークンなどの値は返さない。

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

4. 返ってきた配列を結果のファイルに書き、同じ引数に `--portal-outcomes <結果のファイル>` を足して判定する。

   ```sh
   node bin/monkey-test.ts --portal-tools <ツールのファイル> --portal-server <サーバー> ... --seed <n> --portal-outcomes <結果のファイル>
   ```

   行は `monkey.finding mcp-... portal <ツール> <ラベル>: <詳細>` の形で出る。

## 判定

- 説明の付いた入力検証の失敗は正常な拒否として受け入れる。
- 説明が空の失敗は `mcp-contract`、`HTTP 5xx` や内部エラーの文は `mcp-server-error`、30 秒返さないものは `mcp-hang` になる。
- 直接つなぐ経路と違い、`tools/list` の順序の安定、接続の切断（`mcp-crash`）、`outputSchema` の違反は見えない。これらも見たいサーバーは、直接つなぐ経路（usecases/monkey-test.md の `MONKEY_ACCESS_TOKENS`）でも走らせる。
