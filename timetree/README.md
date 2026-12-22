# TimeTreeとカレンダーの連携

TimeTree（個人）→ 読み取りツール → Claudeが予定を組む → Googleカレンダー（大学）→ TimeTreeに表示

- `timetree-readonly-0.8.2.mcpb`：Claudeデスクトップに入れる読み取り専用ツール。予定の作成、変更、削除はできない
- `readonly.patch`：元のツールからの変更点
- 元のツール：https://github.com/ehs208/TimeTree-MCP のv0.8.2（commit b9e44d9、MIT License）。非公式なので、DISCLAIMER.md のリスクがある
- 読み取る対象：TimeTreeの「カレンダー」と「仕事」
- 書き込む先：Googleカレンダーだけ。題名の頭に【勉強】か【勉強計画】を付け、非公開にする
- 勉強時間を書き込む前に、本人に案を確かめてもらう
- メールアドレスとパスワードは、このリポジトリにもチャットにも書かない

## 作り直し方
元のリポジトリのv0.8.2を取得し、`git apply readonly.patch`、`npm ci`、`npm run build:mcpb` の順に実行する。
