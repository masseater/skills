---
name: music
description: 曲やパートを作る・分析する・確かめるときに読む。
argument-hint: "[作りたい曲やパートの内容]"
---

# music

AI は音を直接聴けないため、測りやすいテンポやドラム位置だけを拾ってフレーズ・ボイシング・スウィング・音色を放置しがちであり、計画と書き出しの一致だけを見れば計画自体の拍ずれ・半音ずれ・音割れも素通りする。リファレンスに寄せた曲が独立した測定で検証済みの状態で届き、手直ししたいときはどの工程の成果物もすぐ開け、持ち主が耳で決めるのは最終的な音色の好みだけで済む状態を保つ。

## 自律進行・素材管理・中間成果物

### 止めずに候補を残して進める

音色は AI が候補を順位づけし、1 位を採用して最後まで進めたうえで差し替え用の候補を残す（持ち主に委ねる範囲は合意済みラインに従い、DAW 操作はその DAW のスキルに従う）。パート作成・修正の前には該当ジャンルの制作手法を調べ、参照曲を測って当てはめる。

### 編集可能な形で残す

1 本のオーディオに焼き込んで済ませず、ステム・パート別 MIDI と `.fumx`・音色候補・癖のレポート、および楽器別トラックと 1 発ごとのクリップ・ノートを動かせる DAW セッションを残す。

### 音源とライセンスの境界

ドラムは合成音ではなく実楽器のサンプルを使う。サンプル・リファレンス音源・分離ステム・MIDI は PC 上にのみ置き、どのリポジトリにも入れない。MuScriptor の重み（CC-BY-NC 4.0）はリファレンス分析にのみ使い、商用公開曲の制作工程には使わない。

## 拍子の維持と独立検証

測定値やモデル出力は正解が既知の対照音で校正してから使う。検査は書き出し手順に組み込んで 1 つでも落ちたら納品物を作らず、スクリプトの見た目ではなく書き出したステムの実測値を 1 ページの監査表にまとめる（「音そのものは聴いていない」旨を明記する）。

### 1 拍目の明示

指定された拍子を崩さないよう、全小節の 1 拍目にキック・ベース・コードを置いてバックビートを残す。ベースは小節線の手前で止め、コードは次の小節を先取りさせない。

### 計画と独立した照合

DAW が計画どおり鳴らしたかではなく、原曲の読み取り（耳コピ）・ダウンビート検出器（小節線）・パート間の半音衝突数（響き）という独立基準で検証する。

## リファレンス

| 資料                                                         | 扱う内容                                                 |
| ------------------------------------------------------------ | -------------------------------------------------------- |
| [`reference-tools`](references/reference-tools.md)           | リファレンス分析に使うモデル・ライセンス・実行環境       |
| [`verification-metrics`](references/verification-metrics.md) | 音響・リズムの検証指標と合格基準                         |
| [`pitch-metrics`](references/pitch-metrics.md)               | 耳コピ・音程・小節線・半音衝突の検証指標と合格基準       |
| [`listening-models`](references/listening-models.md)         | 音声入力対応モデルで聴く際の扱いと試行結果               |
| [`separate-drums`](references/separate-drums.md)             | ドラム分離とスウィング・ハット配列・ベロシティの測定手順 |
| [`uk-garage-drums`](references/uk-garage-drums.md)           | UK ガレージのドラム実測値                                |

## ユースケース

| ユースケース | 使う場面 |
| --- | --- |
| [`analyze-reference`](usecases/analyze-reference.md) | リファレンス曲を分離・解析する |
| [`apply-genre-technique`](usecases/apply-genre-technique.md) | ジャンルの制作手法を調べて参照曲の実測値を当てはめる |
| [`make-medley`](usecases/make-medley.md) | 持ち主が選んだ曲を打ち込み直して 1 本のメドレー（ニコメド）にする |
| [`make-pattern`](usecases/make-pattern.md) | ドラムパターンを組む |
| [`make-song`](usecases/make-song.md) | パターンに楽器を重ねて曲に仕上げる |
| [`verify-audio`](usecases/verify-audio.md) | 書き出したステムを聴かずに数値で検証する |
| [`use-luna`](usecases/use-luna.md) | クラウドから SSH で持ち主の PC の LUNA へつなぎ、セッションにトラック・クリップ・ノートを置いてステムを書き出す |
| [`import-new-medleys`](usecases/import-new-medleys.md) | ニコニコ動画に新しく投稿されたメドレーを、登録済みの行に触れず med-db に追加する |
| [`connect-to-luna`](usecases/connect-to-luna.md) | クラウドから SSH で LUNA につなぐ |
| [`build-session`](usecases/build-session.md) | セッションにトラック・クリップ・ノートを配置する |
| [`export-stems`](usecases/export-stems.md) | ステムとメインを書き出す |
