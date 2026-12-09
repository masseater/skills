---
description: UI コンポーネントの API を設計・見直すときに読む。
---

# コンポーネント API

| 観点                   | 使う形                                                                                                                                                 | 使わない形                                                                                                            |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| イベント props 名      | `onChange`, `onOpenChange`, `onValueChange`, `onCheckedChange`, `onConfirm`                                                                            | `setFoo`, `handleClick`, `changeOpen`, `onScrollTable`                                                                |
| イベント引数           | 第 1 引数に現在の値、必要なら最後の引数に DOM イベント（親側の Effect Atom 更新手段を内部へ漏らさない）                                                | Atom 自体や setter を直接渡す形                                                                                       |
| 真偽値 props           | 先頭の `is` を省いた形容詞・過去分詞（`open`, `disabled`, `checked`, `required`, `readOnly`）、省略時は `false`                                        | `isOpen`, `isLoading`, `hasMultiple`                                                                                  |
| 見た目と振る舞いの分岐 | 見た目は `cva` の `variant` / `size` の文字列ユニオン、振る舞いが変わるなら別コンポーネントかクラスタへ分割                                            | 見た目切り替え用 boolean の乱立、enum の import                                                                       |
| 合成（クラスタ）       | `children`（ReactNode のみ）と shadcn/ui 流の複合コンポーネント（`DropdownMenu` + `DropdownMenuTrigger` + `DropdownMenuContent` + `DropdownMenuItem`） | 関数やオブジェクトの `children`、`header={...}` などのスロット props、`renderHeader` などの render props              |
| 制御と例外             | `value` + `onValueChange`、`checked` + `onCheckedChange`、`open` + `onOpenChange` の制御 props 組                                                      | 定型文の確認ダイアログ（`title`、`description`、`confirmLabel` などの文字列 props を認める）以外での文言 props の乱立 |
