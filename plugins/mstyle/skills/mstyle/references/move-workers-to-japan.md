---
description: Cloudflare Workers の処理を日本リージョンへ寄せるときに読む。
---

# Workers の処理を日本に寄せる

Workers にはリージョンを直接固定する設定がない。ここに示す各ステップは処理を日本へ寄せる手段であり、どれも日本での実行を確約する仕組みではないため、ステップごとに実測して確かめること。

## ステップを選ぶ

当てはまる条件のステップだけを進める。法令や契約でデータの日本国内保存が義務付けられている場合、Durable Object では国内保存を確約できないため、日本リージョンを固定できる外部データベースを使う。

| 目的・起きている症状                                                                          | 採るステップ |
| --------------------------------------------------------------------------------------------- | ------------ |
| 日本にある API やデータベースとの往復遅延を縮めたい                                           | A            |
| Durable Object の状態を日本の利用者の近くに置きたい                                           | B            |
| cron やキューのハンドラから日本のサービスを呼ぶと拒否やタイムアウトが起きる                   | B と C       |
| 接続先が日本の IP しか受け付けない（未切り分けなら先に A〜C を試して `403` が残るか確かめる） | D            |
| D1 や R2 のデータを日本へ移したい                                                             | E            |

## A. Worker を日本で動かす

`alchemy.run.ts` で Worker か `Website.Vite` の props に `placement` を足し、スタック全体をデプロイする。段階的ロールアウト（バージョンだけを出す方式）では `placement` が反映されない。

```ts
const worker =
  yield *
  Website.Vite("Api", {
    name: "my-api",
    placement: { region: "aws:ap-northeast-1" },
  });
```

- `region` は `{クラウド}:{リージョン}` の形式で書く。`aws:ap-northeast-1` のほか、`gcp:asia-northeast1` や `azure:japaneast` も指定できる。
- 接続先がクラウド外にある場合は、`placement: { host: "db.example.jp:5432" }`（TCP）か `placement: { hostname: "api.example.jp" }`（HTTP）を使う。Cloudflare が遅延を測って近い場所を選ぶ実験的機能である。
- `placement` が働くのは `fetch` ハンドラに限られる。`scheduled`、`queue`、RPC メソッド、名前付きエントリポイント、静的アセットはどこで動いてもおかしくない。

反映されたかは `curl -sI <Worker の URL> | grep -i cf-placement` で確かめる。`remote-NRT` など日本の空港コードが出れば成功であり、`local-XXX` はリクエストを受けた拠点でそのまま動いたこと、ヘッダーが出ない場合は設定が未反映であることを示す。なお、このヘッダーは将来 Cloudflare が廃止する可能性があるため、`request.cf?.colo` を返す確認用ルートも用意し、本番に残すなら認証の内側に置く。

## B. Durable Object を日本に置く

`locationHint: "apac-ne"` は `alchemy.run.ts` ではなく、Durable Object を取得する `get()` に渡す。

```ts
const stub = env.MY_OBJECT.get(env.MY_OBJECT.idFromName("my-object#0"), {
  locationHint: "apac-ne",
});
```

```ts
const stub = objects.getByName("my-object#0", { locationHint: "apac-ne" });
```

`apac-ne` は北東アジア、`apac-se` は東南アジア、`apac` はアジア太平洋全体を指す。日本向けには `apac-ne` を使う。

- ヒントが使われるのは、その名前の Durable Object が初めて作られるときだけである。既存の名前にあとから足しても場所は変わらないため、新しい名前で作る。
- 名前の末尾には `#0` のような世代番号を付けておく。Durable Object は一度作られた場所から移動しないため、日本以外に作られた場合は新しい名前で作り直すしかない。
- ヒントはあくまで努力目標であり、配置場所を確約しない。計測では、`apac-ne` を指定しても東京・大阪以外にソウル（`ICN`）へ作られる例があった。
- 日本に限定する jurisdiction は存在しない。選べる [jurisdiction](https://web.archive.org/web/20261108193455/https://developers.cloudflare.com/durable-objects/reference/data-location/) は `eu`、`us`、`fedramp` のみである。

配置先は Durable Object の中から `/cdn-cgi/trace` を取得し、`colo=` を見て確かめる。`NRT`、`KIX`、`ITM`、`FUK`、`OKA` なら日本である。一度作られた Durable Object の場所は変わらないため、初回だけ取得して storage に保存しておけばよい。

```ts
const trace = await (await fetch("https://www.cloudflare.com/cdn-cgi/trace")).text();
const colo = /^colo=(\w+)$/m.exec(trace)?.[1];
```

## C. cron とキューの通信を日本から出す

cron やキューのハンドラの代わりに、日本に作られた Durable Object から外部へリクエストを送らせる。Durable Object は自分の `colo` を確かめ、日本でなければ `421` で断る。呼び出し側は次の世代番号で作り直して送り直す。断った時点では外部へ何も送っていないため、再送しても二重送信にはならない。

1. `src/egress-gate.ts` を作る。

   ```ts
   import { DurableObject } from "cloudflare:workers";

   const JAPAN = new Set(["NRT", "KIX", "ITM", "FUK", "OKA"]);
   export const MISPLACED = "x-egress-misplaced";

   export class EgressGate extends DurableObject {
     async fetch(request: Request): Promise<Response> {
       let colo = await this.ctx.storage.get<string>("colo");
       if (colo === undefined) {
         const trace = await (await fetch("https://www.cloudflare.com/cdn-cgi/trace")).text();
         colo = /^colo=(\w+)$/m.exec(trace)?.[1] ?? "unknown";
         await this.ctx.storage.put("colo", colo);
       }
       if (!JAPAN.has(colo)) {
         console.warn(JSON.stringify({ event: "egress_misplaced", colo }));
         return new Response(colo, { status: 421, headers: { [MISPLACED]: colo } });
       }
       return fetch(request);
     }
   }
   ```

2. Worker のエントリファイルから export する。Durable Object クラスはエントリから export したものしか使えない。

   ```ts
   export { EgressGate } from "./egress-gate.ts";
   ```

3. `alchemy.run.ts` の `env` にバインディングを足す。マイグレーションは Alchemy が自動生成する。`Env` 型を手書きしている場合は `EGRESS_GATE: DurableObjectNamespace<EgressGate>` も足す。

   ```ts
   EGRESS_GATE: Workers.DurableObject("EgressGate", { className: "EgressGate" }),
   ```

4. `src/fetch-from-japan.ts` を作る。Durable Object の名前は接続先ホスト名と世代番号をつないだものにする。

   ```ts
   import { MISPLACED } from "./egress-gate.ts";

   const GENERATIONS = 5;

   export async function fetchFromJapan(env: Env, request: Request): Promise<Response> {
     const host = new URL(request.url).host;
     for (let generation = 0; generation < GENERATIONS; generation++) {
       const id = env.EGRESS_GATE.idFromName(`${host}#${generation}`);
       const stub = env.EGRESS_GATE.get(id, { locationHint: "apac-ne" });
       const response = await stub.fetch(request.clone());
       if (!response.headers.has(MISPLACED)) return response;
     }
     throw new Error(`no Durable Object in Japan for ${host}`);
   }
   ```

5. cron とキューのハンドラにある外部向け `fetch` を、すべて `fetchFromJapan(env, new Request(url))` に置き換える。Effect の `HttpClient` を使っているときは呼び出し箇所を変えない。`FetchHttpClient.Fetch` を `(input, init) => fetchFromJapan(env, new Request(input, init))` に差し替えた Layer を渡す。

6. デプロイして cron の発火を待つか同じ処理を呼ぶルートを叩き、Worker のログから `egress_misplaced` を探す。
   - `egress_misplaced` が出ず応答も正常なら完了である。
   - `egress_misplaced` のあとに正常な応答が出ていれば、0 世代目が日本以外に作られたものの後続の世代で日本に当たっており、想定どおり動いている。
   - `no Durable Object in Japan` が出た場合は、5 世代とも日本以外に作られている。`GENERATIONS` を増やすか名前の接頭辞を変えてやり直す。
   - 送信自体は通っているのに相手先が `403` を返すなら、送信元 IP の国判定で弾かれている可能性が高いため、D へ進む。

運用上の決まりは次のとおりである。

- 日本かどうかの判定には必ず `colo=` を使い、`loc=` は使わない。日本のデータセンターで動いていても `loc=US` になることがある。
- 通信が 1 つの Durable Object に集中しないよう、名前に接続先ホスト名を含めて相手先ごとに分ける。
- 日本に当たった世代番号をモジュールスコープの `Map` に覚えさせ、次回はそこから試す。毎回 0 世代目から順に叩くと無駄な往復が増える。
- 外部通信 1 回につき Durable Object のリクエスト 1 回と、fetch 完了までの 128 MB 換算の実行時間が課金される。[料金](https://web.archive.org/web/20261115140643/https://developers.cloudflare.com/durable-objects/platform/pricing/)では月 100 万リクエスト・40 万 GB-s までが基本枠に含まれ、超過分は 100 万リクエストあたり 0.15 ドル、100 万 GB-s あたり 12.50 ドルかかる。導入前に月間の呼び出し回数を見積もっておく。

## D. 送信元 IP を日本にする

Workers や Durable Object から外部へ出る通信には Cloudflare の共有 IP アドレスが使われる（[仕組みの解説](https://web.archive.org/web/20261112210233/https://blog.cloudflare.com/cloudflare-servers-dont-own-ips-anymore/)）。その IP に紐づく国は、処理が走ったデータセンターの国とは一致しない。計測でも、東京や大阪のデータセンターから出た通信が `loc=US` と判定された。接続先が日本以外の IP を弾いている場合、A〜C だけでは通らない。

C の Durable Object 内から `/cdn-cgi/trace` を叩き、`ip=` と `loc=` を見て確かめる。相手先が使っている IP 位置情報データベースは Cloudflare 側と異なる場合があるため、`ip=` の値を外部の一般的な IP 位置情報サービスでも照会する。

送信元 IP を日本に揃えることは、コードの変更だけではできない。

- [Dedicated CDN Egress IPs](https://web.archive.org/web/20261111220754/https://developers.cloudflare.com/smart-shield/configuration/dedicated-egress-ips/) を使うと、Worker の `fetch()` を専用 IP から出せる。`connect()` は対象外である。日本の IP を割り当てられるかは Cloudflare への問い合わせと Enterprise の追加契約が要る。
- [Regional Services](https://web.archive.org/web/20261111220741/https://developers.cloudflare.com/data-localization/regional-services/) を使うと、自分のドメインへの着信リクエストを Japan や ISMAP などの指定地域内だけで処理できるが、外部へ出ていく通信の IP まで日本にするには上の専用 IP も併せて要る。Enterprise の [Data Localization Suite](https://web.archive.org/web/20261111220705/https://developers.cloudflare.com/data-localization/) が必要になる。
- AWS 東京リージョンなど日本のクラウド上に置いた固定 IP の中継サーバーなら、Cloudflare のプランを問わず使える。Worker から外部への通信はその中継を通し、第三者の踏み台にされないよう必ず認証を掛ける。

Enterprise 契約がなければ中継サーバーを使う。

## E. D1 と R2 のデータを日本へ移す

D1 の `primaryLocationHint` と R2 の `locationHint` は作成時にしか指定できず、あとから変更できない。日本向けの設定（D1・R2 ともに `apac`）で新しいリソースを別名で作り、データを写し終えてから古い方を消す。

1. 新しい D1 か R2 を旧リソースとは別の名前で追加し、旧リソースも残したまま両方宣言する。
2. 旧から新へデータを写す。D1 はテーブルごとに行をコピーし、R2 は Super Slurper（R2 間移行）を使う。
3. 移し元の主キー（R2 ならキー・サイズ・etag）の集合が、移し先に漏れなく含まれていることを確かめる。**件数の一致だけで確認を済ませてはならない。** コピー中も移し先には書き込みが入るため、総件数が同じでも移し元の行が欠けていることがある。移し先側で行が増えている分は問題ない。確認結果は旧リソースを消す PR の本文に記録する。
4. 旧リソースの宣言を外す PR を出し、デプロイで旧リソースを削除する。R2 の場合は、コピー完了を確かめてからバケットを空にして消す処理を、この削除デプロイの間だけ残す。
5. 次の PR で、データ移行用の処理とプロバイダー（ステートに残っている旧リソースの削除に必要）を外す。リソースを消すデプロイとプロバイダーを外すデプロイを 1 回にまとめると、削除対象のステート行を処理できず `MissingProviderError` で落ちるため、必ず 2 回の PR に分ける。

Super Slurper を使うときの注意点は次のとおりである。

- 認証情報の `accessKeyId` にはアカウント API トークンのトークン ID、`secretAccessKey` にはトークン値の SHA-256 ハッシュを渡す。渡すプロパティはこの 2 つだけにし、余計なキーを足すと `BadRequest` になる。
- アプリのデプロイ用トークンにはアカウント API トークンを作る権限がないため、移行用トークンはアカウントのスタック側で 1 つだけ作り、アプリのスタックからは参照で受け取る。
- 発行直後のトークンは有効になるまで数分かかる。すぐ呼ぶと `SuperSlurperPreconnectivityFailed` になるため、このエラーに限って少し待ってから再試行する。

## やってはいけないこと

- `loc=` の値を見て日本で動いているか判定すること。
- 既存の Durable Object 名のまま `locationHint` だけ足して、場所が移ったと思い込むこと。
- `placement` を付けただけで、cron やキューも日本で動くと考えること。
- 日本以外に作られた Durable Object からそのまま外部へリクエストを送り、日本発の通信として扱うこと。
- 中継サーバーを認証なしで公開すること。
- D1 や R2 の移行で、件数が一致したことだけを根拠に旧リソースを消すこと。
