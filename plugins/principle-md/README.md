# principle-md

ディレクトリごとの原則を扱うプラグインである。`/plugin install principle-md@masseater` で導入する。どのリポジトリでも効く。

原則は、それが効くディレクトリの `PRINCIPLE.md` に書く。リポジトリのルート、アプリ、パッケージ、その下のディレクトリのどこにでも置ける。中身は、そのディレクトリが何のためにあり、何をやらないかだけにする。原則は持ち主の判断なので、持ち主が `/do-principle` で始めたセッションの中でだけ書く。

## フック

- `PostToolUse` フックは、Read・Edit・Write・MultiEdit・NotebookEdit で触れたファイルから上へ、リポジトリのルート（`.git` のあるディレクトリ）まで `PRINCIPLE.md` をすべて探す。見つかったもののうち、パスがまだ会話に出ていないものを読むよう指示する。
- `PreToolUse` フックは、どこの `PRINCIPLE.md` でも、書き換えるファイル操作とシェルコマンドを止める。会話の記録に持ち主が打った `/do-principle` があるセッションでは止めない。
