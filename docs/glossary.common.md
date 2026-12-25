# 共通の用語辞書

study-plan と、子の NEMU-Lab・for-pixiv・research・grad-exam のどこでも使う言葉。正本は study-plan のこのファイルで、子には `tools/kit/kit.mjs sync` で配る。子では直さない。

1 つのリポジトリだけで使う言葉は、そのリポジトリの `docs/glossary.md` に入れる。両方に同じ言葉を入れない。書き方の決まりは [`docs/development/WRITING.md`](development/WRITING.md)。

## 定義済み

| 用語 | 意味・使い方 | 出どころ |
| --- | --- | --- |
| 完了条件 | Issue の作業が終わったと判断するための条件。見出しは「完了条件」にそろえる。 | タコ山田（`noriakiumei`）、2026年12月6日、[判断記録]。「『完了条件』と『チェック項目』は同じ意味。『完了条件』にそろえる。」 |
| 機能／設計 | 「機能」は何を作るか、「設計」はどう作るかを話すときに使う。 | チーム、2026年12月6日の[議事録][12/6 議事録]。 |
| #~ | Discord のテキストチャットのこと。「~」にはチャットの名前が入る（例：「#勉強計画」）。 | タコ山田（`noriakiumei`）、2026年12月25日 17:28 JST、[Claude のプロジェクトのチャット](https://claude.ai/code/project/chan_011rxpLKgPJt5N2Ex76UL1ix?thread=cmsg_011rxpLKgPJt5N2Ex76UL1ix1EdPenwmckFq1PEcgD7E8C)。「これから、「#~」はディスコードのテキストチャットことと定義する。」同 17:29 JST、「定義するわけだから、用語辞書だよ？」 |

## 未定義

| 用語 | 資料での使われ方 | 出どころ |
| --- | --- | --- |
| 親システム | 進め方・道具・共通の用語辞書の正本を持つ study-plan の仕組み。 | タコ山田（`noriakiumei`）、2026年12月22日、勉強計画プロジェクトのスレッド。「親システムを「study-plan」に移し、」 |
| 子システム | 親から配られた仕組みと、そのリポジトリだけの設定で動く、NEMU-Lab・for-pixiv・research・grad-exam の仕組み。 | タコ山田（`noriakiumei`）、2026年12月22日、勉強計画プロジェクトのスレッド。「子システムをそれぞれの子リポジトリに環境を構築すること。」 |
| プロジェクト | 2 通り。Claude のプロジェクト（勉強計画、For Pixiv、研究、院試、NEMU.）と、そこで進める活動そのもの。対応するリポジトリを指すように読めるところもある。 | [proposals.md](https://github.com/noriakiumei/study-plan/blob/main/proposals.md) の「関わるプロジェクト」、[AGENTS.md](../AGENTS.md) |
| スレッド | 2 通り。Discord のスレッドと、Claude のプロジェクトのスレッド。 | [tools/discord/README.md](../tools/discord/README.md)、この用語辞書の出どころの列 |
| ボット | リポジトリごとに 1 つずつある、Discord を読み書きするボット。NEMU-Lab の用語辞書にある「NEMU.ボット」とは別のもの。 | [tools/discord/README.md](../tools/discord/README.md) |
| 正本 | 同じ情報がいくつかの場所にあるときに、直してよいただ 1 つのもの。 | [docs/development/README.md](development/README.md) の「原則」 |
| 写し | 正本から写したもの。写したほうでは直さない。 | [決定 001](https://github.com/noriakiumei/study-plan/blob/main/docs/decisions/001-parent-and-children.md) |
| 控え | 2 通り。あとで比べるために残した記録（`kit.lock.json` など）と、research の「控えのテーマ」（本命がだめなときの代わり）。 | [決定 001](https://github.com/noriakiumei/study-plan/blob/main/docs/decisions/001-parent-and-children.md)、research の `themes/README.md` |
| 着手の予約 | 同じ Issue を 2 つの AI が同時に始めないように、始めるときに GitHub に付ける印。 | [CLAIMS.md](development/CLAIMS.md) |
| 開発記録 | 1 つの作業で、判断・確かめたこと・未検証・再開地点を書くファイル。 | [RECORDS.md](development/RECORDS.md) |
| 再開地点 | 中断した作業を、次の人や AI がどこから続けるか。 | [RECORDS.md](development/RECORDS.md) |
| 作業の重さ | 「軽い・ふつう・重い」の 3 段。変えるファイルの種類と量で決まり、要る手順が変わる。 | [WORKFLOW.md](development/WORKFLOW.md) の「作業の重さと分担」 |
| 共通の境目 | ほかの作業も使っているので、変えるときは先に小さい PR で入れるところ。 | [WORKFLOW.md](development/WORKFLOW.md) の「並行で進める」 |
| 独立レビュー | 重い変更を、書いていない AI が読んで指摘だけを返すこと。 | [WORKFLOW.md](development/WORKFLOW.md) の「作業の重さと分担」 |

## 使わない

| 使わない表記 | 使う表記 | 出どころ |
| --- | --- | --- |
| 用語集 | 用語辞書 | タコ山田（`noriakiumei`）、2026年12月8日 15:41 JST、[Issue #113 の記録](https://github.com/p2hacks2026/pre-06/issues/113#issuecomment-7508555825)。「あと追加で「用語集」を「用語辞書」に変更」 |
| チェック項目 | 完了条件 | タコ山田（`noriakiumei`）、2026年12月6日、[判断記録]。 |

[判断記録]: https://docs.google.com/document/d/1bnnhLwjlG_re54MVZk0j093aK-yA4YNUR9-HyB6TRrI/edit
[12/6 議事録]: https://docs.google.com/document/d/1bCu1mB8Qxm-OcEjOGmZdJIIeSEKvPBGL8-63QrSDxqw/edit
