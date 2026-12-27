# 共通の決まりを短くし、見せる案に完了条件を付ける

- 日時：2026-12-27 09:04 JST
- 作業キー：branch-claude-project-thread-8omfpn
- Issue：なし
- 領域：管理の仕組み
- AI：claude

<!-- 自動：ここから（dev.mjs record が書き直す。手で直さない） -->
- ブランチ：`claude/project-thread-8omfpn`
- 基準：`8e7399e`（origin/main との分かれ目）
- 変わった場所：.agents/skills（1）、.claude/skills（1）、AGENTS.md（1）、tools/kit（1）（コミットしていないもの 4 件）
- 変えた共通の境目：子に配るもの
- 領域の仕様：tools/kit/README.md
- 試験（`dev.mjs test` が残したもの。動かしていないものは通ったことにしない）：
  - 軽いチェック：通った（`f3fb817`、2026-12-26 23:30 JST）。そのあとに変わった：.agents/skills/lab-work/SKILL.md、.claude/skills/lab-work/SKILL.md、AGENTS.md ほか 1 件（今の差分の証拠ではない）
- 状態：作業中（最終保存 2026-12-27 09:04 JST）
<!-- nemu-tests: [{"job":"light","name":"軽いチェック","sha":"f3fb817659f9e231fa3df4eb1004769ff4993a35","result":"passed","dirty":false}] -->
<!-- 自動：ここまで -->

## 目的

毎回読む決まりの文を短くする。5 つのリポジトリをまとめて使うスレッドでは、同じ共通の部分が 4 回読み込まれる。もとは、Claude Code の公式の記事（https://claude.dev/blog/rethinking-claude-code-best-practices/ ）の「見れば分かることは書かない」。本人が 2026-12-27 に、方針を見直して適用するよう頼んだ。

## 判断と理由

- 共通の部分から、Skill の説明・`lab-work`・`tools/kit/README.md` に同じことがある文だけを削った。
- 「してはいけないこと」とマージの条件は、1 文字も変えていない。守りを緩めないため。
- `lab-work` に、体験が大きく変わる機能では、案と一緒に完了条件を見せる、と足した。案を見せる決まりは前からあり、見せる中身を増やしただけ。
- `/doctor prompt-audit` は、この環境では動かしていない。人が読む代わりに、重なりを 1 つずつ探した。

## 問題と原因

- なし

## 確かめたこと

- 共通の部分は 4,587 バイトから 4,022 バイト、study-plan の `AGENTS.md` は 7,865 バイトから 7,300 バイトになった。
- 「してはいけないこと」の節が、前と同じ文であること（差分で確かめた）。

- 独立レビュー：lab-reviewer、指摘 2 件（中 1：足した文の言葉が用語辞書の「完了条件」とずれる。低 1：図鑑が根拠にしている「手順は Skills」の文が消える）。どちらも直した。直したあとは、もう一度見せていない。

## 未検証・未解決

- 短くしたあとで、AI の動きが変わらないか。実際の作業では見ていない。
- 子にはまだ配っていない。

## 次の再開地点

本人がマージを決めたら、`kit.mjs sync` で 4 つの子に配る PR を作る。
