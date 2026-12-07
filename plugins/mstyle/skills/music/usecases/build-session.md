---
description: LUNA のセッションにトラック、クリップ、ノートを置くときに読む。
---

# セッションにトラック、クリップ、ノートを置く

1. 現行ビルドでは `setTempo` が失敗するため、テンポ設定には `session.musical.setTempoInEffectAt(bpm, 0)` を使う。
2. 楽器ごとにモノラルのオーディオトラックを作り、続けて `await track.loadStrip()` を呼ぶ。トラックは `session.newTrack({ name, trackType: 'audio', stemFormat: 'mono' })` で作る。
3. サンプルやステムは `session.importPath(絶対パス)` で取り込む。エンジンがファイルを直接読み、戻り値はクリップではなくソースになる。
4. 1 回の取り消しでパターン全体を戻せるよう、`session.transaction(name, fn)` の中でクリップを並べる。1 発ごとに次の呼び出しをする。

   ```js
   session.insertClip({ trackUid, sourceUid, startTick, stopTick, sourceStartNs: 0, sourceStopNs });
   ```

   1 ステップは `Luna.TICKS_PER_BEAT / 4` ティックである。

5. クリップ長がセッションのテンポでのサンプル長と一致しないと、LUNA がタイムストレッチを掛ける。そこで `stopTick` は `startTick + round(lengthNs / (60e9 / bpm) * Luna.TICKS_PER_BEAT)` とする。同一トラックの次の発が先に始まる箇所ではそこで切り、`sourceStopNs` も同じ比率で縮める。
6. `clip.gain.set(dB)` は `bounce` の出音に反映されないため、1 発ごとの音量差は音量を振ったサンプルソースの差し替えで表す。
7. トラック全体のレベルは `track.gain.real.set(dB)` で設定する。
8. クリップのソースだけを差し替える API は SDK にないため、サンプルを替えるときは対象トラックのクリップを消してから新しいソースで置き直す。
9. MIDI パートは Polymax トラックにノートとして置く（[`luna-facts`](../references/luna-facts.md) の「Polymax のプリセットとノート」も読むこと）。
10. 区切りごとに `session.save({ label })` で保存する。
