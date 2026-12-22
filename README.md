# 7層の対応表

元の記事：https://x.com/lucky_note_lab/status/2105774013868114249
記事制作用の7層を、計画づくり用に置きかえた。7層は記事の著者の整理で、Anthropic公式の分け方ではない。

| 層 | 記事の例 | このフォルダ |
|---|---|---|
| ① 思考・制御 | 裏取り係だけ effort: high | 同じ（.claude/agents/fact-checker.md） |
| ② 記憶・文脈 | CLAUDE.md | CLAUDE.md、progress.md、proposals.md、sources/projects/ |
| ③ 手順 | write-article | plan-review |
| ④ 道具 | NotionのMCP | 追加なし。必要になったら連携済みのGoogleカレンダーなどを使う |
| ⑤ 分業 | fact-checker | fact-checker（書き換える道具を持たない） |
| ⑥ 安全 | .env と published/ を禁止 | .env と sources/original/ を禁止 |
| ⑦ 完了・検証 | /goal | 下の条件文 |

## どこで効くか
- パソコンのClaude Codeでこのフォルダを開くと、CLAUDE.md、Skill、裏取り係、禁止ルールがそのまま読み込まれる
- claude.ai のプロジェクトのスレッドは、このフォルダを自動では読み込まない。プロジェクトの指示に「最初に /mnt/project-files/study/CLAUDE.md を読む」と書いておく。この場合、禁止ルールはお願いとしてしか効かない
- 入力待ちの通知は、パソコン全体の設定（~/.claude/settings.json）を変えるので入れていない

## 1回の見直しの終わりの条件（パソコンのClaude Codeで打つ）
/goal plan-reviewの手順1〜6のとおり、フィードバックと3つまでの改善案が画面に出ている。改善案ごとに、理由と関わるプロジェクトが書いてある。扱った日付や制度の裏取りの表に「違う」が残っていない。proposals.md の今日の分が画面に出ている。25回やり取りしても満たせなければ止める
