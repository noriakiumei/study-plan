# 送った指示の一覧と、指示文の Skill

- 日時：2026-12-28 14:24 JST
- 作業キー：branch-claude-project-thread-8omfpn
- Issue：なし
- 領域：計画、管理の仕組み
- AI：Claude Code（クラウド）

<!-- 自動：ここから（dev.mjs record が書き直す。手で直さない） -->
- ブランチ：`claude/project-thread-8omfpn`
- 基準：`d838ede`（origin/main との分かれ目）
- 変わった場所：.claude/skills（2）、AGENTS.md（1）、docs/records（1）、progress.md（1）、tools/dev（2）（コミットしていないもの 4 件）
- 変えた共通の境目：CI の合否の条件
- 領域の仕様：plan.md、tools/kit/README.md
- 試験（`dev.mjs test` が残したもの。動かしていないものは通ったことにしない）：
  - 軽いチェック：通った（`c60e958`＋コミットしていない変更、2026-12-28 14:24 JST）
- 状態：作業中（最終保存 2026-12-28 14:24 JST）
<!-- nemu-tests: [{"job":"light","name":"軽いチェック","sha":"c60e958b6a519d24bac70dcfb8663650c1f8e7ee","result":"passed","dirty":true}] -->
<!-- 自動：ここまで -->

## 目的

本人がカードで選んだ案 1〜3 を入れる。ほかのプロジェクトに送った指示を一覧にして結果まで追い、指示文のひな形を Skill にし、「#nemu」を NEMU. と勉強計画の両方の目で読む決まりを足す。

## 判断と理由

- 一覧は、新しいファイルにせず `progress.md` の「送った指示」に置いた。`progress.md` はもう `DIRECT` にあり、`DIRECT` を広げずに日々書き直せるため。
- Skill は `plan-brief` とし、`plan-review` と同じく `.claude/skills/` だけに置いた。はじめ `lab-brief` で作ったが、`lab-*` はすべての子に配る決まりで、指示を出すのは study-plan の役割なので変えた。Codex は `AGENTS.md` に書いた場所から読む。
- 状態の言葉は、用語辞書の「採用／伝達済み／反映済み」にそろえた。`plan-review` の手順 8 は、送り終えたら「反映済み」としていて、辞書の「変更が入ったと確かめた」と食い違っていたので直した。
- ひな形に「確かめたときの出力そのまま」と「元に戻せない操作は、する前に本人に聞く」を足した。もと：https://claude.dev/blog/rethinking-claude-code-best-practices/ と https://claude.com/ja/resources/articles/building-always-on-agents

## 問題と原因

- 名前が決まった Skill だけを許す検査（`rules.test.mjs` と `local.mjs` の `CLAUDE_ONLY_SKILLS`）があり、`plan-brief` の名前を 1 つずつ足した。ほかの名前は今までどおり止まる。

## 確かめたこと

- `dev.mjs test` の結果は、上の自動の欄。はじめは、`lab-brief` という名前が配る一覧になく、記録もなかったため落ちた。どちらも直した。
- 独立レビュー：`lab-reviewer`、指摘 9 件（中 4、低 5）。送る手段を限る、本人が「できた」と言うまで閉じない、本人が送る場合も一覧に残す、伝えたと書かれていない案E〜J を一覧から外す、研究の 2 通を分ける、置き場所の表と更新日をそろえる、この記録を作り直す、を直した。下の 2 つは、本人に確かめるものとして残した。
- 一覧の行は、`proposals.md`、GitHub の PR・Issue、プロジェクトのチャットの送った記録から書いた。

## 未検証・未解決

- `plan-brief` を使って実際に指示を送ることは、まだしていない。
- `proposals.md` の「反映は未確認」の 12 件が、For Pixiv などに入ったかは確かめていない。案E〜J は、伝えたかも分からない。
- claude.ai のアカウントにある `plan-review` の写しは、手順 8 が古いまま。マージのあと、直す案を本人に出す。
- 「伝達済み／反映済み」は、用語辞書では改善案の状態。改善案ではない指示にも使ってよいかは、本人が決める。

## 次の再開地点

- 2026-12-30 に、「送った指示」の結果を確かめる。
- 一覧が使えると分かったら、21:00 の見直しの下書きを自動で作る案（案 4）を本人に聞く。
