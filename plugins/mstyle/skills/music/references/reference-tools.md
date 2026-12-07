---
description: リファレンス曲の分析に使うモデルと実行環境を選ぶときに読む。
---

# リファレンス分析に使うモデルと実行環境

調査結果である。分離・MIDI 化・音色埋め込みのモデルは月単位で入れ替わるため、使う前に新しいモデルが出ていないか調べ、出ていれば [`analyze-reference`](../usecases/analyze-reference.md) の校正手順で比較してから切り替える。

| 工程                   | 使うもの                                                                                                                                                                                                    | ライセンス                                   | 動かす場所                                                       |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- | ---------------------------------------------------------------- |
| 分離（4 ステム）       | BS-RoFormer の ONNX（[`silverdaw/bs-roformer-rhythm-onnx`](https://web.archive.org/web/20261207002534/https://huggingface.co/silverdaw/bs-roformer-rhythm-onnx)、重みは ZFTurbo の MUSDB18-HQ の 4 ステム） | エクスポートは MIT、重みは学習元の条件を確認 | onnxruntime-node。STFT はグラフ外のため自前で掛ける              |
| 分離（ドラム）         | htdemucs の ONNX（[`separate-drums`](separate-drums.md)）                                                                                                                                                   | MIT                                          | onnxruntime-node                                                 |
| 分離（ギター、ピアノ） | [demucs](https://github.com/facebookresearch/demucs) の `htdemucs_6s` を other に適用                                                                                                                       | MIT                                          | PC の Python                                                     |
| MIDI 化                | [MuScriptor](https://web.archive.org/web/20261202073005/https://arxiv.org/abs/2607.08168)（Kyutai と Mirelo、2026-07）                                                                                      | コードは MIT、重みは CC-BY-NC 4.0            | PC の Python（PyPI にはないため GitHub から導入）                |
| ダウンビート           | `beat_this` の ONNX（[`musetric/beat-this-onnx`](https://web.archive.org/web/20261207002625/https://huggingface.co/musetric/beat-this-onnx)）                                                               | MIT                                          | onnxruntime-node。メルスペクトログラムはグラフ外のため自前で作る |
| 歌の音高               | RMVPE の ONNX（[`Scicom-intl/rmvpe-onnx`](https://web.archive.org/web/20261207002524/https://huggingface.co/Scicom-intl/rmvpe-onnx)）                                                                       | MIT                                          | onnxruntime-node                                                 |
| 歌の音符の区切り       | GAME の ONNX（[`aaatmy/game-large-onnx`](https://web.archive.org/web/20261207002528/https://huggingface.co/aaatmy/game-large-onnx)）                                                                        | CC BY-NC-SA 4.0                              | onnxruntime-node                                                 |
| 音色の埋め込み         | [LAION-CLAP](https://web.archive.org/web/20261016132100/https://huggingface.co/lukewys/laion_clap) の `music_audioset_epoch_15_esc_90.14.pt`                                                                | CC0 1.0                                      | PC の Python（`laion-clap`）                                     |

MuScriptor と GAME の重みは非商用限定のためリファレンス分析にのみ使い、商用公開する曲そのものの制作工程（自分の演奏録音を MIDI 化して曲に入れるなど）には使わないこと。

MuScriptor のモデルサイズは PC の GPU 有無で決める。`nvidia-smi` で GPU が見つかれば large（約 1.3B）、見つからなければ CPU で medium（約 300M）を選ぶ。

MuScriptor はフルミックスから楽器別の MIDI を出せるものの、密なミックスや珍しい音色、強い加工音では誤りやすい。フルミックスとステムのどちらに掛けるかはパートごとに校正して決める。

埋め込みの類似度は細かな楽器差に弱いため、特徴量の差と組み合わせて音色の順位をつける。

リファレンス音源、ステム、MIDI は著作物由来のデータにあたるため、どのリポジトリにも入れない。
