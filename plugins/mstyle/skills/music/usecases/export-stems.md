---
description: LUNA からステムとメインを書き出すときに読む。
---

# ステムとメインを書き出す

1. トラックごとの絶対パスを `outputPaths` に、`0` から `(小節数 * 4 + 1) * Luna.TICKS_PER_BEAT` までを範囲にする。`session.bounce({ channelUids, outputPaths, range, recordPoint: 'post_pan' })` でステムを書き出す。`outputPaths` を指定すればセッションを汚さずファイル（44.1 kHz・float WAV）だけが出力される。`render.done()` 完了後にさらに 1 秒ほど待ってからファイルを読むこと。
2. メインバスは `session.exportMain({ range })` でセッションフォルダ内の `Exported Files` へ書き出す。name 引数は無視され、ファイル名は `<セッション名> - Main Output.wav` になる。拡張子は `.wav` でも、中身は約 50 ms のデコーダー遅延を伴う MP3 ストリームである。全体レベルの確認にだけ使い、タイミング測定には使わないこと。
3. セッションから全トラックのクリップを読んで開始時刻（秒）を JSON に書き出し、ステムとあわせて `scp` でクラウドへ送る。
