# リポジトリの役割と置き場所

公開している masseater のリポジトリについて、何をどこに置くかはこの表だけで決める。各リポジトリの `AGENTS.md` はこの表を言い換えず、そのリポジトリの中の決まりだけを持つ。

| リポジトリ | 置くもの | 置かないもの（置き先） |
| --- | --- | --- |
| `masseater.dev` | 持ち主が動かすソフトウェアのすべて。サイト、Worker、デスクトップアプリ、音楽プラグイン、Mod、インフラと Cloudflare のスタック、それらだけが使うライブラリ。持ち主のサービスの CLI やクライアントで、サービスと一緒に変わるもの（Claude Code プラグインを含む。例 `watashi`） | ほかのリポジトリが npm で使う道具とライブラリ（ecosystems）。どのリポジトリでも効く Claude のスキルやフック（skills） |
| `ecosystems` | ほかのリポジトリが npm で使う `@r_masseater/*`。リポジトリ検査 `msch`、リンターのエンジンとプリセット、`.fumx` パーサー、`masseater-utils`。全リポジトリが呼ぶ composite action と再利用ワークフロー | Cloudflare のリソースとデプロイ（masseater.dev）。Claude のフック、スキル、原則（skills）。masseater.dev への依存 |
| 切り出したリポジトリ | 1 つのアプリやサービスを、masseater.dev から独立させたもの（例 `mirucord`、`konomi`）。切り出すのは `principle-split-on-facts` の「独立リポジトリへの分割」の事実を満たすときだけで、共有できる部分が残っておらず、モノレポに置く負担が実測で効いていることの両方が要る | そのアプリ以外のもの。共有ライブラリ（ecosystems）。Claude のスキルやフック（skills）。検査（msch） |
| `skills` | Claude Code のプラグインのすべて。スキル、フック、Mod、エージェント、原則（`mstyle-principles`）、落とし穴（`lessons`）。どのリポジトリ向けでもここに置く | プラグインが共有するコード（ecosystems の `masseater-utils/plugin-kit`）。1 つのリポジトリにしか効かない検査（msch）。持ち主のサービスやアカウントに依存する手順（サービスと一緒に masseater.dev） |

## 迷いやすい境目

- 切り出したリポジトリでも、下の境目は変わらない。Claude の拡張は skills、共有ライブラリは ecosystems、検査は msch に置き、切り出したリポジトリはそれらを npm とプラグインで使う。
- Claude のスキル、フック、Mod、エージェント、ルールは、特定のリポジトリのためのものでも skills のプラグインに置き、リポジトリでプラグインを有効にする。リポジトリの `.claude/` に置いてよいのは、プラグインを有効にする `settings.json` と、クラウド環境で依存を入れる SessionStart の準備スクリプトだけである。
- 原則のうち全リポジトリに効くものは `mstyle-principles` に置く。1 つのディレクトリにしか効かない原則は、そのディレクトリの `PRINCIPLE.md` に置く。読ませる仕組みと守る仕組みは skills のプラグインが持つ。
- 公開ライブラリは ecosystems に置く。新しいライブラリは `masseater-utils` のサブパスにし、新しい npm パッケージを作るのは `bin` を持つコマンドと、リンターのエンジンとプリセットだけにする。2 つ目のプラグインが要るコードは `masseater-utils/plugin-kit` に置く。
- msch の検査は msch に置く。リポジトリの中や Claude のフックに検査を書かない。検査の理由が形式やツールの振る舞いなら、その形式のエンジン（fu4、y8、wism など）に置き、msch はそれを有効にする。
- 依存の向きは `masseater.dev → ecosystems` の片方向である。masseater.dev のものを ecosystems から使いたくなったら、ecosystems へ移す。
