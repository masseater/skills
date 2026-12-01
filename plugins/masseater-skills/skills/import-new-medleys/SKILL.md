---
name: import-new-medleys
description: ニコニコ動画に新しく投稿されたメドレーを、登録済みの行に手を触れず動画 1 本につき 1 行ずつ med-db に追加する。日次のメドレー取り込み定期タスクが動いたときや、持ち主から新着メドレーの取り込みを頼まれたときに使う。
---

# import-new-medleys

`med-db`（https://med-db.masseater.dev）は投稿されたメドレーが載っていて初めて役に立つが、動画 ID の一意制約がないため未確認で足せば行が重複し、登録済み動画に対して `register_video` を呼べば手入力済みのパート表が丸ごと上書きされて消える。

直近 7 日間に投稿された対象メドレーがすべて `med-db` にちょうど 1 行ずつ入り、既存の登録データが一切失われず、追加内容（または未完了の理由）がスレッドに明記されている状態を保つ。

## 情報源とスコープ

- **ニコニコ動画 API**：スナップショット検索 API（`https://snapshot.search.nicovideo.jp/api/v2/snapshot/video/contents/search`、`_context=meddb`）で `ニコニコメドレーシリーズ`・`ニコメド`・`ニコニコメドレー`・`ニコニコ動画メドレー` のいずれかにタグ完全一致（`targets=tagsExact`）し、実行時刻の 7 日前（JST）以降に投稿された動画を `totalCount` まで全ページ読む。投稿者名は `https://ext.nicovideo.jp/api/getthumbinfo/<contentId>` の `user_nickname` から取る（取得不能なら推測せず空文字にする）。上記 4 タグを持たない動画と YouTube は読まない。
- **med-db（ポータル経由）**：`masseater-mcp` ポータルの `med-db` 上流にある `find_catalog`（`kind: "video"`）で既存行を読み、`register_video` と `correct_entry` で書き込む（`med-db` が提供する `registering-medleys` スキルの決まりに従い、パート表は読まない）。

## 既存行との照合と書き込み

| 区分 | 判定条件 | 行う操作 |
| --- | --- | --- |
| 登録済み | いずれかの行の `videoId` または `url` に `contentId` が含まれる | **何もしない**（パート表消失を防ぐため `register_video` は一度も呼ばない） |
| 未紐付けの既存行 | `videoId` が空で、タイトルがその動画と完全一致する行がある（パート表の引用由来） | 新規行を作らず、`correct_entry` で `url` と `videoId` を埋める |
| 未登録 | 上記のいずれにも該当しない | 空の `parts` を渡した `register_video` で 1 行作る（`url`: `https://www.nicovideo.jp/watch/<contentId>`、`videoId`: `contentId`、`title`、`publishedAt`: JST 投稿日 `YYYY-MM-DD`、`thumbnailUrl`、`uploader`、`kind`: タグに `合作` があれば `collab`・なければ `medley`） |

## 報告と解決

- **完了時**：追加・紐付けした件数と各動画の `contentId`・タイトルを最終メッセージに並べてスレッドを解決する。対象が 0 件なら `新着なし（API の該当 N 件はすべて登録済み）` の 1 行だけにする。
- **未完了時**：ポータル上の `med-db` 欠落・未認可・API 読取失敗などで完了できなかった場合は、最終メッセージの先頭に「読めなかった情報源・エラー文・持ち主に必要な 1 手（`med-db` 未認可なら claude.ai のコネクタ設定で `masseater-mcp` を再接続しパスキーで `med-db` を認可する手順）」を書き、未書き込みならその旨も明記してスレッドを解決する。
