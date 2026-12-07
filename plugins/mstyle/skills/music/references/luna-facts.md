---
description: LUNA Builder SDK のドキュメントに載っていない挙動を確かめるときに読む。
---

# LUNA Builder SDK のドキュメントに載っていない挙動

SDK 3.1.2（ベータ版）と LUNA の組み合わせで確かめた結果である。

`ua-builder` は Add On 向けコマンド（`new`・`serve`・`test`・`install`・`pack`・`probe`・`doctor`・`tree`）に限られ、セッションを編集するサブコマンドを持たない。

`Luna.connect()` は素の Node 22 で動作し、LUNA 起動中は `127.0.0.1:4718` のエンジンへつながる。`luna.sessions.items` は配列ではないため `luna.session()` を使うこと。

`luna.plugins.items` にはそのマシンへ導入済みのプラグインだけが並ぶ。Windows 版 LUNA のインストゥルメントは Polymax だけで、サンプラーとドラムマシンは入っていなかった。

`session.visibleTracks` ではクリックとカウントインのトラックが除外される。新規セッションのトラック数は 0 本である。

`track.delete()` でクリップごとトラックが消え、`clip.delete()` で単一クリップが消える。

`session.exportMain` は name 引数を無視し、`<セッション名> - Main Output.wav` というファイル名で MP3 ストリームを書き出す。本物の WAV ステムをセッションのソースを汚さず書き出すには、`outputPaths` を指定した `session.bounce` を使う。

ソースをそのまま再生しているクリップでも `renderSourceUid` が返る。タイムストレッチの有無は、`post <セッションのパス>/get_clip_info { session_uid, clip_uid }` の `compiled_clips[0].has_tce` で判定できる。使っていなければ `false` になる。`session_uid` を省くと `invalid_property` で失敗する。

クリップの `gain.set(dB)` は保存と読み戻しこそできるが、`session.bounce` の出音には効かない。-20 dB にしても音量は変わらず、`get_clip_info` の `compiled_clips[0].gain` も 0 のまま残る。1 発ごとの音量はソース側で変えること。

トラックの `gain.real` は正確に効き、バウンスしたステムへ変更分がそのまま反映される。

既定のパンロウにより、モノラルトラックはステム上で 3 dB 下がる。

セッションパッケージの保存先は `%USERPROFILE%\Documents\LUNA Sessions\<名前>` である。

## 書き出しとインサート

以下も実機で確かめた。

8 チャンネル同時書き出しで LUNA が落ちたため、1 回の `session.bounce` で書き出すステムは 4 チャンネルまでに抑える。

LUNA を長時間動かしていると、オーディオトラックは正常に出るのに Polymax のトラックだけすべて無音（-91 dB）で書き出されることがある。ノートやパラメーターは正常に読み戻せ、トラックを作り直しても直らないが、LUNA を再起動すると復旧する。書き出しのたびインストゥルメントのステムを 1 本測って確かめること。

書き出しに反映されるオートメーションはトラック・フォルダー・センドのゲインに限られ、プラグインパラメーターのオートメーションは効かない。フィルターを動かしたいときはノートのベロシティでフィルターエンベロープを揺らす。

ゲインオートメーションには数十 ms のなまりがあるため、ダッキングはキックの約 0.4 ステップ手前から始める。

`channel.insert(pluginId, slot)` にはスロットを渡す。バスの Oxide Tape は `tape` スロットに入れ、メイン出力へスロット指定なしで挿すとリミッターの後段に入ってトゥルーピークが 0 dBFS を超えるため避けること。

チャンネルのミュートには `channel.mute.normalized.set(1)` を使う。

`await clip.midi.ready()` を待つ前は `clip.midi.notes.items` が空になるため、必ず `ready()` のあとにノートを読む。

## Polymax のプリセットとノート

以下も実機で確かめた。

次の呼び出しが返す `presets.items` から、`isInstrumentPreset` の項目を名前で選ぶ。

```js
luna.presets.trackSelection({ category: "Instrument", includeInstrumentPresets: true });
```

`session.newTrackFromPreset(preset, { name })` で MIDI トラックを作り、そのあと `await track.loadStrip()` を呼ぶ。

ノート配置には `session.playlistFor(track).createNotes([{ pitch, startTick, stopTick, velocity }])` を使う。`session.transaction` 内で呼ぶと `busy` で失敗するため、外に出してトラックごとに 600 ms 空けながら順に呼ぶこと。

1 ステップ（16 分音符）は `Luna.TICKS_PER_BEAT / 4` ティックにあたる。

プリセットの実音域は記述したノート高と一致しないことがある。たとえばベースの `Dusty Sub Bass` は 1〜2 オクターブ低く、`Eighties Bass` は 1 オクターブ低く鳴る（F2 で 43 Hz）。使う前に単音を 1 つ置いてバウンスし、スペクトルのピークで実音高を測る。

`FM Piano 2` は FM 倍音が支配的で和音の構成音に全エネルギーの 20% しか乗らない一方、`Curious Poses`・`Ever Explain`・`And Again`・`Cosmos` は 96〜99% が構成音に乗る。`Piano` と `Synth Bass` は無音でバウンスされた。

ノートを置いたトラックのステムには、トラックゲインの値がそのまま反映される。
