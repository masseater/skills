---
description: クラウドから SSH で LUNA につなぎ、セッションを組んでステムを書き出すときに読む。
---

# クラウドから SSH で LUNA につなぎ、セッションを組んでステムを書き出す

LUNA は持ち主の Windows PC 上で動き、ベータ段階の Luna Builder SDK には公式ドキュメントどおりに動かない API がある。SDK の基本操作は `claude plugin install ua-luna-builder@luna-builder-sdk` の公式スキルに任せる。ここではクラウドからの SSH 接続手順と、実機で確かめた挙動の差分だけを定める。

作業前に [`luna-facts`](../references/luna-facts.md) も読み、数日単位で更新される LUNA と SDK のバージョンを毎回確認して、記載の挙動が現行バージョンでも成り立つか確かめる。

持ち主が用意済みの SSH 経路で PC へつなぎ、不要と指定されている Remote Control は起動しない。`Luna.connect()` を呼ぶ Node スクリプトを PC 上で動かし、ドラムはワンショット WAV をクリップとして並べる。

1. [`connect-to-luna`](connect-to-luna.md) の手順でつなぐ。
2. [`build-session`](build-session.md) の手順でトラック、クリップ、ノートを置く。
3. [`export-stems`](export-stems.md) の手順でステムとメインを書き出す。
