---
name: luna-music
description: クラウドから SSH で持ち主の Windows PC 上の LUNA（UA の DAW）へつなぎ、セッションにトラック・クリップ・ノートを置いてステムを書き出すときに使う。UA 公式プラグインのスキルに載っていない接続手順と実測の挙動だけを扱う。
---

# luna-music

LUNA は持ち主の Windows PC 上で動き、ベータ版の Luna Builder SDK には公式ドキュメントどおりに動かない API がある。SDK の基本操作は UA 公式プラグイン（`claude plugin install ua-luna-builder@luna-builder-sdk`）のスキルに任せ、ここではクラウドからの SSH 接続手順と実機で確かめた挙動差分だけを定める。

作業前に [`luna-facts`](references/luna-facts.md) も読み、数日単位で更新される LUNA と SDK のバージョンを毎回確認して記載の挙動が現行版でも成り立つか確かめる。

## 接続と音源の制約

- **SSH 経由の Node スクリプト実行**：持ち主が用意済みの SSH 経路で PC へつなぎ、不要と指定されている Remote Control は起動しない。SDK にセッション編集 CLI はないため、`Luna.connect()` を呼ぶ Node スクリプトを PC 上で動かす。
- **Windows 版の同梱音源**：同梱インストゥルメントは Polymax のみのため、ドラムはワンショット WAV をクリップとして並べる。

## ユースケース

選んだ手順も読むこと。

- [`connect-to-luna`](usecases/connect-to-luna.md)。クラウドから SSH で LUNA につなぐ
- [`build-session`](usecases/build-session.md)。セッションにトラック・クリップ・ノートを配置する
- [`export-stems`](usecases/export-stems.md)。ステムとメインを書き出す
