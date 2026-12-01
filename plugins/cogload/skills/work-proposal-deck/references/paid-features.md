# 有料機能を入れるのに要る前提

日本国内で個人や法人から代金を受け取るウェブサービスに有料機能を入れるには、実装の前段として次の前提条件が揃っている必要がある。法令とカード会社の案内は資料を作る当日に最新の一次情報で確かめること（特定商取引法は 2027 年通常国会での改正案提出が見込まれ、最終確認画面や解約手続きの規制強化が進んでいる。参考：[BUSINESS LAWYERS](https://www.businesslawyers.jp/articles/1586)）。

| 前提 | 誰が動くか | 揃える中身 |
| --- | --- | --- |
| 料金とキャンセルの決まり | 決める | 利用規約と特定商取引法に基づく表記を用意し、事業者名・所在地・販売価格・支払方法・提供時期・キャンセル条件を示す（[マネーフォワード](https://biz.moneyforward.com/contract/basic/10999/)） |
| 返金と問い合わせの窓口 | 決める | 誰が・いつまでに・どの経路で受けるかを定める |
| 決済代行の契約と審査 | 待つ | 本番利用の申請後、事業情報と公開サイトに対する審査を通す（[Stripe](https://support.stripe.com/questions/business-website-for-account-activation-faq?locale=ja-JP)） |
| カード決済の安全対策 | 作る | 割賦販売法に基づくカード情報の非保持化（[SMBCカード](https://www.smbc-card.com/kamei/magazine/knowledge/installment_sales.jsp)）および EC 加盟店に求められた EMV 3-D セキュア導入（[BUSINESS LAWYERS](https://www.businesslawyers.jp/articles/1447)）に対応する |
| インボイス対応の領収書 | 作る | 登録番号、税率ごとの金額、消費税額を記載する（[マネーフォワード](https://biz.moneyforward.com/invoice/basic/55358)） |
