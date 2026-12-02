# メモリエントリの形

各エントリは1つのファイルである。索引は1エントリにつき1行とし、読み込むツールのうち最も小さい読み取り制限に収める。3種類ある。

- **ポインター**: ダッシュボードのURLやトピックを所有するリポジトリなど、何がどこにあるかを示す1行の文字列。ポインターが振り分け表を構成する。
- **保留**: 置き場所は判明しているが、アクセス権がないか、持ち主が承認していない、あるいは別のスレッドがファイルを所有しているため、現在は書き込めない状態である。
- **観察**: 一度気づいたこと。二度目に起こるとルールになる。

```yaml
name: long-runs-location
description: Long runs go to the cloud now; ask the owner again after 2026-12-17
kind: pending            # pointer | pending | observation
authority: owner         # owner | derived | observed
next-home: project instructions of this project
exit: the owner answers the question again after 2026-12-17
as-of: 2026-11-17
source: decision card answer, 2026-11-17
```

次の置き場所と外す条件のどちらかがないエントリは、次の昇格で移すか削除する。1つのエントリは1つのストアに置く。1つのプロジェクトならエージェント自身のメモリ、別のプロジェクトやツールも必要とするなら MCP 経由の共有メモリを使う。
