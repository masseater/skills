---
name: import-new-medleys
description: Add the medleys newly posted to Niconico to med-db, one row per video, without touching rows already registered. Use when the daily medley import scheduled task fires or the owner asks to pick up new medleys.
---

# import-new-medleys

## Why this skill exists and the state it aims for

This skill exists because med-db (https://med-db.masseater.dev) is only useful when it lists the medleys people post, and new ones arrive on Niconico every day with no one to enter them. A run that adds them by hand from memory goes wrong in two ways. med-db has no unique constraint on the video id, so a run that does not look first adds a second row for a video that is already there. `register_video` replaces the part table of a video that is already registered, so a run that calls it on a registered video wipes the parts entered by hand.

The state this skill aims for is that every medley posted in the last seven days is in med-db exactly once, no row that existed before the run has lost anything, and the run's thread says what was added or why nothing could be.

## Rules

### Information sources

- New videos are those that the Niconico snapshot search API (`https://snapshot.search.nicovideo.jp/api/v2/snapshot/video/contents/search`, `_context=meddb`) returns with an exact tag match (`targets=tagsExact`) on one of `ニコニコメドレーシリーズ`, `ニコメド`, `ニコニコメドレー` or `ニコニコ動画メドレー`, posted at or after seven days before the run (JST). Read every page up to `totalCount`.
- The uploader name is `user_nickname` of `https://ext.nicovideo.jp/api/getthumbinfo/<contentId>`.
- The current state of med-db is `find_catalog` with `kind: "video"` of the `med-db` upstream in the masseater-mcp portal. Write with `register_video` and `correct_entry` of the same upstream, following the `registering-medleys` skill that med-db serves.
- Do not read videos without those four tags, YouTube, or med-db part tables.

### Judgments

- A video is registered when a row has its `contentId` as `videoId` or in `url`.
- A row is an unlinked row for a video when it has no `videoId` and its title is exactly the video's title. Such rows come from quotes in part tables.
- `kind` is `collab` when the tags include `合作`, and `medley` otherwise.
- When the uploader name cannot be read, leave `uploader` empty. Do not guess it.

## Finished state

- Every video the API returned for the period has exactly one row in med-db.
- Nothing was written to a video that was already registered, and `register_video` was not called for one.
- An unlinked row has `url` and `videoId` filled in with `correct_entry` instead of a new row.
- Each new row was made with `register_video` and an empty `parts`, with `url` `https://www.nicovideo.jp/watch/<contentId>`, `videoId` the `contentId`, `title`, `publishedAt` the posting date in JST (`YYYY-MM-DD`), `thumbnailUrl` from the API, `uploader` and `kind`.
- The last message of the run's thread lists the number of videos added and the `contentId` and title of each video added or linked. When there was nothing to add, it is one line: `新着なし（API の該当 N 件はすべて登録済み）`.
- When the run could not finish, for example because `med-db` is missing from the portal, refuses as unauthorized, or the API cannot be read, the last message starts with the source that could not be read, its error text and the one step the owner needs to take (for an unauthorized `med-db`, reconnect masseater-mcp in the claude.ai connector settings and authorize med-db with a passkey). When nothing was written, it says so.
- The thread is resolved in every case.
