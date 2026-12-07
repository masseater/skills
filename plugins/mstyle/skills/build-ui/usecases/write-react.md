---
description: React のコンポーネント、ローダー、サーバー処理を書くときに読む。
---

# React のコンポーネント・ローダー・サーバー処理を書く

React では同じ画面を `useState`・`useEffect`・タイマーデバウンス・直列 `await` など何通りにも書け、データが少なく通信の速いうちはどれも一見動く。データ量と通信の遅れと連続した操作が重なると、ウォーターフォール待ちや入力の詰まり、状態の巻き戻りが表に出て、後から全面的な書き換えになる。

masseater の標準スタック（React 19.3・Effect Atom・TanStack Query / Start・vertical-slice-architecture）の上で、どの状態も置き場所が一意に決まる状態を保つ。非同期処理と重い描画は、利用者の操作と外枠の表示を止めない。原典の Next.js・SWR・Redux・`better-all`・`useActionState` キュー・自作デバウンスは採らず、食い違う箇所はこのスキルの規則を優先する。API の仕様は `react.dev` で確かめる。

## 状態の置き場所と派生計算

| 扱いたい対象                                                                | 使う手段                                                                                                                                        | 使わない手段                                                                                                                                       |
| --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| 画面の一時状態・フォーム値・ツリー横断の共有値                              | Effect Atom（`model` セグメントの `Atom.make`、`useAtom`、`useAtomValue`）                                                                      | `useState`、`useReducer`、`createContext` / `useContext`（`msch-lint/ui-state-in-atoms` が拒否）、Redux                                            |
| サーバーデータとルート読み込み                                              | TanStack Query（`api` セグメントの `queryOptions`）と TanStack Start のローダー                                                                 | `use(promise)` 取得、`useEffect` + `fetch`、サーバー応答の Atom 保存、SWR、Next.js 固有 API（`next/dynamic`・`after()`・リクエスト横断 `cache()`） |
| props / state から導出できる値・prop 変化時の初期化                         | レンダー中の直接計算、初期化は子要素への `key` 付与、親への通知はイベントハンドラー内でのコールバック呼び出し                                   | 派生値同期やマウント時 1 回処理のための `useEffect`（初期処理はイベントハンドラーかローダーへ移す）                                                |
| 重い一覧と入力欄の分離（一貫性の緩和）                                      | 現在の入力値は Effect Atom へ即時書き込み、重い一覧へ渡す値だけを `useDeferredValue` で遅らせる（反映待ちは `useTransition` の pending で表示） | `setTimeout` + `useRef`、`useDebounced*`、トランジション対応を含む一切のタイマーデバウンス                                                         |
| 非表示中も入力・スクロールを残す画面（タブ・サイドバー等）                  | `<Activity mode={open ? "visible" : "hidden"}>`（`hidden` の間は Effect がクリーンアップされる）                                                | 条件付きアンマウントで状態を捨てる形                                                                                                               |
| React 管理外の外部同期（DOM・計測・外部ウィジェット・データ取得以外の購読） | クリーンアップ関数を返す `useEffect`（購読の張り直しが不要な最新値の参照は `useEffectEvent` へ切り出し、その戻り値関数は依存配列に入れない）    | ハンドラーを依存配列に足して再購読させる形、`useRef` への退避                                                                                      |

### メモ化

React Compiler が有効なリポジトリでは `useMemo`・`useCallback`・`memo` を書かない。Compiler が無効なリポジトリでは `react-perf` ルールの指摘箇所と計測で遅いと判明した箇所にだけ書く。

## 非同期境界・Action・遷移 UX

ウォーターフォール回避の分岐・認証グラフ・Suspense 境界・トランジション理論の詳細は [`async-and-transitions`](../references/async-and-transitions.md) も読むこと。他の性能施策より先に非同期ウォーターフォールを潰す。

### 並列起動の原則

直前の結果を使わない処理は、`Effect.all` / `Effect.forEach` に `{ concurrency: "unbounded" }` を渡して同時に起動する。一部だけが依存するときは、`Effect.flatMap` でつないだ枝を同じ `Effect.all` に並べる。Effect の外の Promise には `Promise.all` を使う。順序自体が仕様のときだけ `{ concurrency: 1 }` を明記する。

### ミューテーションと連打対応

変更処理・pending・エラーは TanStack Query の `useMutation` で扱い、送信中にボタンを `disabled` で塞いで連続操作を止めない。順序を守る更新は、同じ `scope.id` を付けた `useMutation` で直列に実行する。即時の反映には `useOptimistic` を使い、自作の保留フラグ・ロールバック状態・`useActionState`・`useFormStatus` は使わない。

### 遷移アニメーション

状態更新やルート遷移の視覚変化には `<ViewTransition>` を、`startTransition`・`useDeferredValue`・`<Suspense>` と組み合わせて使う。

## コンポーネント境界・props・命名

props 設計と合成パターンの詳細は [`component-apis`](../references/component-apis.md) も読むこと。

### props と ref

`ref` は通常の関数 prop として受け取り（`forwardRef`・文字列 ref は使わない）、基礎部品は対応する HTML 要素の属性（`ComponentPropsWithoutRef<"button">` 等）をそのまま透過させる。モード切り替えを真偽値フラグの掛け合わせにせず、判別共用体か別コンポーネントに分ける。

### 命名とファイル配置

コンポーネントは PascalCase、フックは `use` 始まりとし、イベント prop は `on*`、内部ハンドラーは `handle*` に揃える。1 コンポーネント 1 ファイルを原則とし、同一ファイル内の補助部品が増えたら分割する（レンダー関数の中で別コンポーネントを定義しない）。
