# 進め方のしくみ

study-plan が親で、NEMU-Lab・for-pixiv・research・grad-exam が子。NEMU-Lab で作った管理と改善のしくみを、2026-12-22 に親へ移した。

| したいこと | 読むもの |
| --- | --- |
| 作業を始める・終える・中断する・並行で進める、権限 | [WORKFLOW.md](WORKFLOW.md) |
| 着手の予約が取れない・引き取る | [CLAIMS.md](CLAIMS.md) |
| Issue を作る・依存を付ける・Issue マップ | [ISSUES.md](ISSUES.md) |
| 記録を書く・文書の置き場所 | [RECORDS.md](RECORDS.md) |
| 言葉をそろえる・用語辞書 | [WRITING.md](WRITING.md) |
| テスト・CI・マージ | [QUALITY.md](QUALITY.md) |

毎回読むのは直下の `AGENTS.md` だけ。ほかは、その作業に要る見出しだけを開く。

## 7 つの層

| 層 | 置き場所 |
| --- | --- |
| 1. 推論の深さ | `tools/dev/lib/level.mjs`、Skill と係の `effort` |
| 2. 記憶 | `AGENTS.md`（毎回）、`docs/development/`（要るときだけ） |
| 3. 手順 | `.agents/skills/`（正本）、`.claude/skills/`（写し） |
| 4. 道具 | `gh`・`dev.mjs`・`tools/discord/` だけ |
| 5. 分担 | `lab-reviewer`（重い作業だけ） |
| 6. 安全 | `tools/dev/lib/guard.mjs`・`hook.mjs`、`.claude/settings.json` の禁止 |
| 7. 完了 | `dev.mjs test`・`done`・`ci` |

## 原則

1. 1 つの情報の正本は 1 か所。状態は手で書かず、GitHub と Git から計算する。
2. 機械が分かることは機械が集め、AI は判断だけを書く。
3. 共有のファイルを全員で編集しない。記録は 1 作業 1 ファイル。
4. 軽い変更に手続きを足さない。決まりを増やすときは、減らせるものを先に探す。

## 直す場所

- **共通のもの**（`tools/kit/kit.lock.json` に載っているファイルと、`AGENTS.md` の「共通」の印の中）：study-plan で直して、子に配る。子で直すと CI が落ちる。
- **そのリポジトリだけのもの**：`tools/dev/local.mjs`・`tools/dev/areas.json`・`docs/glossary.md`・`AGENTS.md` の印の外。
