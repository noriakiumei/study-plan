// このリポジトリだけの設定。道具の中身（dev.mjs・hook.mjs・lib/・map/・ci-plan.mjs）は、親の study-plan が正本で、どのリポジトリでも同じ。
// 違うものは、ここと areas.json だけに書く。このファイルは親から写さない。

/** main に直接入れてよいファイル（勉強のメモなど）。なければ空。広げるのは、本人が明示したときだけ */
export const DIRECT = [];
/** 外に届く道具のうち、この場所の仕事として使ってよいもの（なければ null） */
export const ALLOWED_TOOLS = null;

/** 軽いチェックだけで足りる場所。ここにもなく、どの検査にも当たらないファイルは「分からない」 */
export const LIGHT_ONLY = [/^(docs|tools)\//, /^\.(agents|claude|codex|github)\//, /^[^/]+\.md$/, /^\.gitignore$/];
/** .md でも、文書だけの変更とみなさないもの */
export const PLAIN_BUT_CODE = [];
export const jobs = {
  light: {
    name: "軽いチェック",
    when: () => true,
    local: [
      [".", "node tools/kit/kit.mjs check"],
      [".", "node tools/dev/dev.mjs record --check --worktree"],
      [".", "node tools/dev/links.mjs"],
      [".", "python3 tools/glossary-check/repo.py docs/glossary.md --base origin/main"],
    ],
  },
};
/** CI だけが確かめるもの */
export const CI_ONLY = ["PR のタイトル・本文の用語と、開発記録の免除の書き方"];
/** 変えたら全部の検査を動かすもの（検査は 1 つなので、なし） */
export const EVERYTHING = /(?!)/;
/** 検査と、AI の権限・手順を決めるファイル。変える PR は、本人がマージを明示したときだけ入れる */
export const GATE_FILES = [/^\.github\/workflows\//, /(^|\/)\.(agents|claude|codex)\//, /^\.mcp\.json$/, /(^|\/)(AGENTS|CLAUDE)\.md$/, /^docs\/development\//, /^tools\//];
/** GitHub Actions のジョブの名前 */
export const CHECK_NAMES = { light: "check" };
/** 記録が要る「コード」の場所 */
export const CODE = /^(tools|\.github\/workflows|\.claude|\.codex)\//;
/** ほかの作業と一緒に変えると壊れやすい約束 */
export const CONTRACTS = [
  { key: "dev-data", name: "開発 CLI のデータの形", paths: [/^tools\/dev\/lib\/(model|github|records)\.mjs$/, /^tools\/dev\/areas\.json$/] },
  { key: "claims", name: "着手の予約の形", paths: [/^tools\/dev\/lib\/claims\.mjs$/] },
  { key: "ci", name: "CI の合否の条件", paths: [/^\.github\/workflows\//, /^tools\/dev\/(ci-plan|local)\.mjs$/, /^docs\/development\/QUALITY\.md$/] },
];
/** .md でも、AI が読んで動きが変わるもの */
export const RUNTIME_FILES = [
  { path: /^(AGENTS|CLAUDE)\.md$/, why: "AI が毎回読む決まり" },
  { path: /^docs\/development\/(WORKFLOW|CLAIMS|QUALITY|RECORDS)\.md$/, why: "AI が従う手順・権限・マージの条件" },
  { path: /^\.(agents|claude|codex)\//, why: "AI の設定・フック・Skills" },
  { path: /^\.github\/workflows\//, why: "CI の設定" },
];
/** 小さな変更でも「重い」にするもの */
export const CRITICAL = [[/^tools\/discord\/(discord\.mjs|channels\.json)$|^\.github\/workflows\/discord\.yml$/, "外への送信"]];
/** start が最後に出す案内（なければ空） */
export const GUIDE = "";
/** 読むだけにする GitHub の持ち主 */
export const TEAM_OWNERS = ["OyasumiDopaTec", "p2hacks2026"];
/** このリポジトリだけの操作：名前 → { help, run } */
export const COMMANDS = {};
