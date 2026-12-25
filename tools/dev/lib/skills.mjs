// Skills の正本は .agents/skills/（Codex が読む場所）。Claude Code は .claude/skills/ を読むので、同じ中身の写しを置く。
// 写しは dev.mjs skills が作る。ずれ・大きさ・道具の許可は problems() が見て、kit.mjs check が CI で止める（Windows では Git のリンクが使えないことがあるので、リンクにしない）。
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

export const SOURCE = ".agents/skills", COPY = ".claude/skills";
const read = (f) => readFileSync(f, "utf8").replace(/\r\n/g, "\n");
export const list = (top, dir = SOURCE) => existsSync(join(top, dir)) ? readdirSync(join(top, dir), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort() : [];

/** 正本と写しのずれ：[{ name, why }] */
export function drift(top) {
  const a = list(top), b = list(top, COPY);
  return [
    ...a.filter((n) => !b.includes(n) || read(join(top, SOURCE, n, "SKILL.md")) !== read(join(top, COPY, n, "SKILL.md"))).map((name) => ({ name, why: b.includes(name) ? "中身が違う" : "写しがない" })),
    ...b.filter((n) => !a.includes(n)).map((name) => ({ name, why: "正本がない" })),
  ];
}
/** SKILL.md 1 つの上限と、毎回読まれる分（全部の Skill の名前と説明）の上限（バイト） */
export const MAX_FILE = 4096, MAX_ALWAYS = 2048;
/**
 * Skills の問題の一覧（空なら問題なし）：写しのずれ・大きさ・道具の許可。どのリポジトリでも同じに見る。
 * 頭には name・description・effort（推論の深さ）の 1 行ずつだけを許す。許可の欄（allowed-tools・hooks など）を名前で並べると、新しい欄や書き方の違いを見落とすため。
 * .claude/skills/ だけにある Skill（Claude Code だけで使うもの）は、ずれとはしないが、大きさと許可は同じに見る。
 */
export function problems(top) {
  const out = [], good = new Set();
  let always = 0;
  for (const dir of [SOURCE, COPY]) for (const n of list(top, dir)) {
    const f = `${dir}/${n}/SKILL.md`;
    if (!existsSync(join(top, f))) { out.push(`${f} がない`); continue; }
    const text = read(join(top, f)), head = /^---\n([\s\S]*?)\n---\n/.exec(text)?.[1].split("\n") ?? [], size = Buffer.byteLength(text);
    if (dir === SOURCE) good.add(n);
    if (size > MAX_FILE) out.push(`${f} が ${size} バイト（1 つ ${MAX_FILE} まで）`);
    for (const k of ["name", "description"]) if (head.filter((l) => new RegExp(`^${k}: *[^\\s>|]`).test(l)).length !== 1) out.push(`${f} の頭に、1 行の ${k} が 1 つだけ要る`);
    const extra = head.filter((l) => !/^(name|description):|^effort: *(low|medium|high) *$/.test(l));
    if (extra.length) out.push(`${f} の頭に、name・description・effort のほかの行がある（道具の許可などは入れない）：${extra.map((l) => l.trim().slice(0, 40)).join("、")}`);
    // 写しは同じ中身なので、数えるのは 1 回だけ
    if (dir === SOURCE || !list(top).includes(n)) { const h = front(text); always += Buffer.byteLength(`${h?.name ?? ""}${h?.description ?? ""}`); }
  }
  if (always > MAX_ALWAYS) out.push(`Skills の名前と説明が、合わせて ${always} バイト（${MAX_ALWAYS} まで）`);
  for (const n of good) {
    const copy = join(top, COPY, n, "SKILL.md");
    if (!existsSync(copy)) out.push(`${COPY}/${n}/ に写しがない（node tools/dev/dev.mjs skills で写す）`);
    else if (read(copy) !== read(join(top, SOURCE, n, "SKILL.md"))) out.push(`${COPY}/${n}/SKILL.md が正本と違う（node tools/dev/dev.mjs skills で写す）`);
  }
  return [...new Set(out)];
}
/** 正本を写す。正本のない写しは消さない（人が手元に置いたものかもしれない。知らせるだけ） */
export function sync(top) {
  const changed = drift(top);
  for (const { name, why } of changed) {
    if (why === "正本がない") continue;
    const to = join(top, COPY, name, "SKILL.md");
    mkdirSync(dirname(to), { recursive: true });
    writeFileSync(to, read(join(top, SOURCE, name, "SKILL.md")));
  }
  return changed;
}
/** SKILL.md の頭（--- で囲んだところ）の「名前: 値」 */
export function front(text) {
  const m = /^---\n([\s\S]*?)\n---\n/.exec(text.replace(/\r\n/g, "\n"));
  return m ? Object.fromEntries(m[1].split("\n").map((l) => /^([\w-]+):\s*(.*)$/.exec(l)).filter(Boolean).map(([, k, v]) => [k, v])) : null;
}
