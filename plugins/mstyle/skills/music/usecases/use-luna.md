---
description: クラウドから SSH で LUNA につなぎ、セッションを組んでステムを書き出すときに読む。
---

# クラウドから SSH で LUNA につなぎ、セッションを組んでステムを書き出す

LUNA は持ち主の Windows PC 上で動き、ベータ段階の Luna Builder SDK には公式ドキュメントどおりに動かない API がある。SDK の基本操作は `claude plugin install ua-luna-builder@luna-builder-sdk` の公式スキルに任せる。ここではクラウドからの SSH 接続手順と、実機で確かめた挙動の差分だけを定める。

作業前に [`luna-facts`](../references/luna-facts.md) も読み、数日単位で更新される LUNA と SDK のバージョンを毎回確認して、記載の挙動が現行バージョンでも成り立つか確かめる。

## 接続と音源の制約

### SSH 経由の Node スクリプト実行

持ち主が用意済みの SSH 経路で PC へつなぎ、不要と指定されている Remote Control は起動しない。SDK にセッション編集 CLI はないため、`Luna.connect()` を呼ぶ Node スクリプトを PC 上で動かす。

### Windows 環境の同梱音源

同梱インストゥルメントは Polymax のみのため、ドラムはワンショット WAV をクリップとして並べる。
