# リポジトリの役割と置き場所

masseater のリポジトリは 5 つあり、何をどこに置くかはこの表だけで決める。各リポジトリの `AGENTS.md` はこの表を言い換えず、そのリポジトリの中の決まりだけを持つ。

非公開の 2 つは、公開リポジトリに名前を書かないためリポジトリ ID で呼ぶ。

| リポジトリ | 置くもの | 置かないもの（置き先） |
| --- | --- | --- |
| `masseater.dev` | 持ち主が動かすソフトウェアのすべて。サイト、Worker、デスクトップアプリ、音楽プラグイン、Mod、インフラと Cloudflare のスタック、それらだけが使うライブラリ。持ち主のサービスの CLI やクライアントで、サービスと一緒に変わるもの（Claude Code プラグインを含む。例 `watashi`） | ほかのリポジトリが npm で使う道具とライブラリ（ecosystems）。どのリポジトリでも効く Claude のスキルやフック（skills）。持ち主の私的な内容（1403864815） |
| `ecosystems` | ほかのリポジトリが npm で使う `@r_masseater/*`。リポジトリ検査 `msch`、リンターのエンジンとプリセット、`.fumx` パーサー、`masseater-utils`。全リポジトリが呼ぶ composite action と再利用ワークフロー | Cloudflare のリソースとデプロイ（masseater.dev）。Claude のフック、スキル、原則（skills）。masseater.dev への依存 |
| `skills` | Claude Code のプラグインのすべて。スキル、フック、Mod、エージェント、原則（`mstyle-principles`）、落とし穴（`lessons`）。どのリポジトリ向けでもここに置く | プラグインが共有するコード（ecosystems の `masseater-utils/plugin-kit`）。1 つのリポジトリにしか効かない検査（msch）。持ち主のサービスやアカウントに依存する手順（1403864815、またはサービスと一緒に masseater.dev） |
| 1403864815 | 持ち主の私生活と個人情報、自分用のスライド、持ち主のサービスに依存する私的なスキル | 公開してよいもの全般（ほかの 4 つ）。秘密情報 |
| 1478096742 | 美意識の参考になる人物と作品の分析、借りたい OSS の分析（`docs/oss/`）、その収集手順 | コードやサービス（masseater.dev）。スキルとして他リポジトリでも使う手順（skills） |

## 迷いやすい境目

- Claude のスキル、フック、Mod、エージェント、ルールは、特定のリポジトリのためのものでも skills のプラグインに置き、リポジトリでプラグインを有効にする。リポジトリの `.claude/` に置いてよいのは、プラグインを有効にする `settings.json` と、クラウド環境で依存を入れる SessionStart の準備スクリプトだけである。msch の `project-claude-extensions` がそれ以外を止める。
- 原則のうち全リポジトリに効くものは `mstyle-principles` に置く。1 つのディレクトリにしか効かない原則は、そのディレクトリの `PRINCIPLE.md` に置く。読ませる仕組みと守る仕組みは skills のプラグインが持つ。
- 公開ライブラリは ecosystems に置く。新しいライブラリは `masseater-utils` のサブパスにし、新しい npm パッケージを作るのは `bin` を持つコマンドと、リンターのエンジンとプリセットだけにする。2 つ目のプラグインが要るコードは `masseater-utils/plugin-kit` に置く。
- msch の検査は msch に置く。リポジトリの中や Claude のフックに検査を書かない。検査の理由が形式やツールの振る舞いなら、その形式のエンジン（fu4、y8、wism など）に置き、msch はそれを有効にする。
- 依存の向きは `masseater.dev → ecosystems` の片方向である。masseater.dev のものを ecosystems から使いたくなったら、ecosystems へ移す。
