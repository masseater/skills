---
description: React のコンポーネント、ローダー、サーバー処理を書くときに読む。
---

# React のコンポーネントやローダー、サーバー処理を書く

React では同じ画面を `useState` や `useEffect`、タイマーデバウンスや直列の `await` など何通りにも書けるため、データが少なく回線の速いうちはどれでも動くように見える。しかしデータ量の増加に通信の遅れや連続操作が重なると、ウォーターフォール待ちや入力の詰まり、状態の巻き戻りが表面化して全面的な書き換えを迫られる。

masseater の標準スタックは React 19.3、Effect Atom、TanStack Query / Start、vertical-slice-architecture から成り、あらゆる状態の置き場所を 1 つに定める。非同期処理や重い描画が走っても、利用者の操作と外枠の表示を止めない。原典が使う Next.js や SWR、Redux、`better-all`、`useActionState` のキューや自作デバウンスは採用せず、食い違う箇所はこのスキルの規則を優先する。API の仕様は `react.dev` で確かめる。

## 状態の置き場所と派生計算

| 扱いたい対象                                                                   | 使う手段                                                                                                                                        | 使わない手段                                                                                                                                           |
| ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 画面の一時状態、フォーム値、ツリーをまたぐ共有値                               | Effect Atom（`model` セグメントの `Atom.make`、`useAtom`、`useAtomValue`）                                                                      | `useState`、`useReducer`、`createContext` / `useContext`（`msch-lint/ui-state-in-atoms` が弾く）、Redux                                                |
| サーバーデータとルート読み込み                                                 | TanStack Query（`api` セグメントの `queryOptions`）と TanStack Start のローダー                                                                 | `use(promise)` 取得、`useEffect` + `fetch`、サーバー応答の Atom 保存、SWR、Next.js 固有 API（`next/dynamic`、`after()`、リクエストをまたぐ `cache()`） |
| props や state から導出できる値と prop 変化時の初期化                          | レンダー中の直接計算、初期化は子要素への `key` 付与、親への通知はイベントハンドラー内でのコールバック呼び出し                                   | 派生値の同期やマウント時 1 回限りの処理に使う `useEffect`（初期処理はイベントハンドラーかローダーへ移す）                                              |
| 重い一覧と入力欄の分離（一貫性の緩和）                                         | 現在の入力値は Effect Atom へ即時書き込み、重い一覧へ渡す値だけを `useDeferredValue` で遅らせる（反映待ちは `useTransition` の pending で表示） | `setTimeout` + `useRef`、`useDebounced*`、トランジション対応を含むすべてのタイマーデバウンス                                                           |
| 非表示の間も入力やスクロール位置を残す画面（タブやサイドバーなど）             | `<Activity mode={open ? "visible" : "hidden"}>`（`hidden` の間は Effect がクリーンアップされる）                                                | 条件付きアンマウントで状態を捨てる書き方                                                                                                               |
| React 管理外の外部との同期（DOM 操作、計測、外部ウィジェット、取得以外の購読） | クリーンアップ関数を返す `useEffect`（購読の張り直しが不要な最新値の参照は `useEffectEvent` へ切り出し、その戻り値関数は依存配列に入れない）    | ハンドラーを依存配列に足して再購読させる書き方、`useRef` への退避                                                                                      |

### メモ化

React Compiler が有効なリポジトリでは `useMemo`、`useCallback`、`memo` を書かない。Compiler が無効なリポジトリでは、`react-perf` ルールが指摘した箇所と計測で遅いと分かった箇所にだけ書く。

## 非同期境界や Action と遷移の UX

分岐や認証グラフでのウォーターフォール回避、Suspense 境界、トランジションの設計は [`async-and-transitions`](../references/async-and-transitions.md) を参照する。他の性能改善より先に、まず非同期のウォーターフォールをなくす。

### 並列起動の原則

直前の結果を使わない処理は `Effect.all` や `Effect.forEach` に `{ concurrency: "unbounded" }` を渡して同時に走らせる。一部だけが前の結果に依存するときは `Effect.flatMap` でつないだ枝を同じ `Effect.all` に並べる。Effect の外にある Promise には `Promise.all` を使う。実行順そのものが仕様に含まれるときだけ `{ concurrency: 1 }` を明記する。

### ミューテーションと連打対応

変更処理や pending、エラーは TanStack Query の `useMutation` で扱い、送信中にボタンを `disabled` で塞いで連続操作を妨げない。順序を守る必要がある更新は同じ `scope.id` を付けた `useMutation` で直列に実行する。画面への即時反映には `useOptimistic` を使い、自作の保留フラグやロールバック用の状態、`useActionState`、`useFormStatus` は使わない。

### 遷移アニメーション

状態更新やルート遷移に伴う見た目の変化には、`startTransition`、`useDeferredValue`、`<Suspense>` と組み合わせて `<ViewTransition>` を使う。

## コンポーネント境界や props の設計と命名

props の設計と合成パターンは [`component-apis`](../references/component-apis.md) を参照する。

### props と ref

`ref` は通常の prop として受け取り、`forwardRef` や文字列 ref は使わない。基礎部品は対応する HTML 要素の属性（`ComponentPropsWithoutRef<"button">` など）をそのまま受け渡す。モードの切り替えには真偽値フラグを掛け合わせず、判別共用体にするか別コンポーネントに分ける。

### 命名とファイル配置

コンポーネントは PascalCase、フックは `use` 始まりとし、イベント prop は `on*`、内部ハンドラーは `handle*` に揃える。1 コンポーネント 1 ファイルを原則とし、同一ファイル内の補助部品が増えたら分割する（レンダー関数の中で別コンポーネントを定義しない）。
