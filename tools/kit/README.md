# 親から子に配るしくみ

study-plan が、進め方・道具・共通の用語辞書の正本を持つ（親）。子の NEMU-Lab・for-pixiv・research・grad-exam には、同じファイルの写しと、そのリポジトリだけの設定がある。

| | 共通（親で直す） | そのリポジトリだけ |
| --- | --- | --- |
| 進め方 | `AGENTS.md` の「共通」の印の中、`docs/development/`、Skills の `lab-*` | `AGENTS.md` の印の外 |
| 道具 | `tools/dev/`、`tools/glossary-check/`、`tools/discord/` | `tools/dev/local.mjs`、`tools/dev/areas.json` |
| 言葉 | `docs/glossary.common.md` | `docs/glossary.md` |
| CI・ひな形 | `.github/` | — |

NEMU-Lab はアプリの仕様と結びついた決まりが多いので、道具・Skills・共通の用語辞書だけを配る（`children.json` の `groups` が `tools` だけ）。`AGENTS.md`・`docs/development/`・CI は NEMU-Lab のものを使う。

## 改善の流れ

1. 子で困ったこと・よくしたいことを見つけたら、そのリポジトリの Issue に `親へ` のラベルを付ける。
2. 親で `node tools/kit/kit.mjs status` を動かすと、子の Issue と、古い写しのある子が出る。
3. 親で直す（`lab-work` の手順）。
4. 子のフォルダを最新にし、ブランチを切ってから `node tools/kit/kit.mjs sync <子のフォルダ>`。差分を見て PR にする。`lab-*` の Skill を足したときは、`AGENTS.md` を配らない NEMU-Lab だけ、`AGENTS.md` と `docs/development/WORKFLOW.md` の Skills の並びに手で足す。

子で共通のファイルを直すと、CI の `kit.mjs check` が落ちる。子だけの Skill も、写し忘れ・大きさの上限・道具の許可を同じ検査が見る。

## 子を足す

1. `children.json` に足す（Discord のチャンネルも）。
2. 子のフォルダで `node <親>/tools/kit/kit.mjs init <子のフォルダ>`。ないファイルだけを `start/` のひな形から作る。
3. `areas.json`・`local.mjs`・`AGENTS.md` の印の外を、その子に合わせて直す。
4. ラベルは、子で `node tools/dev/dev.mjs labels`。Discord は [`tools/discord/README.md`](../discord/README.md)。

しくみを選んだ理由は [`docs/decisions/001-parent-and-children.md`](../../docs/decisions/001-parent-and-children.md)。
