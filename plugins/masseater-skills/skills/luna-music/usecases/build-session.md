# セッションにトラック、クリップ、ノートを置く

1. 現行ビルドでは `setTempo` が失敗するため、テンポ設定には `session.musical.setTempoInEffectAt(bpm, 0)` を使う。
2. 楽器ごとに `session.newTrack({ name, trackType: 'audio', stemFormat: 'mono' })` でモノラルのオーディオトラックを作り、続けて `await track.loadStrip()` を呼ぶ。
3. サンプルやステムは `session.importPath(絶対パス)` で取り込む。エンジンがファイルを直接読み、戻り値はクリップではなくソースになる。
4. 1 回の取り消しでパターン全体を戻せるよう、`session.transaction(name, fn)` の中で 1 発ごとに `session.insertClip({ trackUid, sourceUid, startTick, stopTick, sourceStartNs: 0, sourceStopNs })` を呼んでクリップを並べる。1 ステップは `Luna.TICKS_PER_BEAT / 4` ティックである。
5. クリップ長がセッションのテンポにおけるサンプル長と一致しないと LUNA がタイムストレッチを掛けるため、`stopTick = startTick + round(lengthNs / (60e9 / bpm) * Luna.TICKS_PER_BEAT)` とする。同一トラックの次の発が先に始まる箇所ではそこで切り、`sourceStopNs` も同じ比率で縮める。
6. `clip.gain.set(dB)` は `bounce` の出音に効かないため、1 発ごとの音量差は音量を振ったサンプルソースの差し替えで表す。
7. トラック全体のレベルは `track.gain.real.set(dB)` で設定する。
8. クリップのソースだけを差し替える API は SDK にないため、サンプルを替えるときは対象トラックのクリップを消してから新しいソースで置き直す。
9. MIDI パートは Polymax トラックにノートとして置く（[`luna-facts`](../references/luna-facts.md) の「Polymax のプリセットとノート」も読むこと）。
10. 区切りごとに `session.save({ label })` で保存する。
