# study-plan

大学の勉強計画と、ほかのリポジトリの管理の親。

- 計画：[plan.md](plan.md)、進み具合：[progress.md](progress.md)、改善案：[proposals.md](proposals.md)、毎日の見直し：[reviews/](reviews/README.md)
- AI の決まり：[AGENTS.md](AGENTS.md)、進め方のしくみ：[docs/development/](docs/development/README.md)
- 用語辞書：[共通](docs/glossary.common.md)、[このリポジトリだけ](docs/glossary.md)
- 全部のリポジトリの図：[リポジトリ図鑑](tools/repo-zukan/README.md)（`node tools/dev/dev.mjs zukan`）
- 子に配るしくみ：[tools/kit/](tools/kit/README.md)、Discord：[tools/discord/](tools/discord/README.md)

| 子 | 受け持つこと |
| --- | --- |
| [NEMU-Lab](https://github.com/noriakiumei/NEMU-Lab) | NEMU. の個人開発版 |
| [for-pixiv](https://github.com/noriakiumei/for-pixiv) | インターンの面接準備と、創作支援の試作 |
| [research](https://github.com/noriakiumei/research) | 研究テーマ、論文のメモ、志望研究室 |
| [grad-exam](https://github.com/noriakiumei/grad-exam) | 院試の勉強 |

## パソコンの Claude Code で見直すとき

`plan-review` の Skill を使う。終わりの条件：

/goal plan-reviewの手順1〜6のとおり、フィードバックと3つまでの改善案が画面に出ている。改善案ごとに、理由と関わるプロジェクトが書いてある。扱った日付や制度の裏取りの表に「違う」が残っていない。proposals.md の今日の分が画面に出ている。25回やり取りしても満たせなければ止める
