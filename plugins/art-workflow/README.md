# art-workflow

キャラクター、小物、背景、イラスト、世界観などの参考から見た目を切り離して核となる概念だけを抜き出し、デザインの探索・確定・参照図の作成まで進めるプラグインである。3D や Live2D といった用途を先に決めずに組むため、仕上がった参照図はどの制作工程にもそのまま転用できる。画像生成には ChatGPT を使い、Claude はプロンプト作成と生成画像の照合を受け持つ（画像生成では汎用絵柄から抜け出せない場合の絵柄寄せは [match-style](skills/sheet/usecases/match-style.md) で扱う）。

## スキル

<!-- skills:generated -->
| 呼び出し | 使う場面 | 本体のスキル |
| --- | --- | --- |
| `/art-workflow:core` | アート作品の参考（画像、言葉、モチーフ）から見た目を切り離し、核となる概念だけを抜き出す。 |  |
| `/art-workflow:critique` | ChatGPT で生成したアート作品の画像を核の概念や確定済みの定義と照合し、ずれの指摘と修正用プロンプトを返す。 |  |
| `/art-workflow:explore` | アート作品の核となる概念から複数方向のデザイン案を並べる ChatGPT 用プロンプトを書き、持ち主の選択や組み合わせで方向を絞る。 |  |
| `/art-workflow:lock` | 探索で選んだアート作品の姿を、後続のプロンプトに一字一句そのまま貼れる定義にまとめる。 |  |
| `/art-workflow:sheet` | 確定したアート作品の定義から、3面図、表情や口形の差分、配置図など参照元にする図の ChatGPT 用プロンプトを書く。 |  |
<!-- /skills:generated -->

## 使い方

`/plugin install art-workflow@masseater` でインストールし、`/art-workflow:core 作品名` から始める。作品ごとの成果物は作業ディレクトリの `art/<作品名>/` に揃う。

```text
art/<作品名>/
  core.md        核の概念と捨てた見た目
  explore.md     探った案、選んだ案、却下した理由
  definition.md  確定した姿の定義
  sheets.md      参照用の図のプロンプトと生成画像
  images/        参考画像と生成画像
```
