import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { BLOCK, LOCK, bundle, checkParent, drift, init, repoOf, sync } from "./kit.mjs";

const top = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const children = JSON.parse(readFileSync(join(top, "tools/kit/children.json"), "utf8")).children;
const child = children.find((c) => c.repo.endsWith("/research"));
const temp = (t) => { const d = mkdtempSync(join(tmpdir(), "kit-")); t.after(() => rmSync(d, { recursive: true, force: true })); return d; };

test("親は、配るものがそろっている", () => assert.deepEqual(checkParent(), []));
test("共通の Skill（lab-*）は、正本も写しもすべて配る", () => {
  const names = readdirSync(join(top, ".agents/skills")).filter((n) => n.startsWith("lab-"));
  assert.ok(names.length);
  for (const c of children) for (const n of names) for (const d of [".agents", ".claude"]) assert.ok(`${d}/skills/${n}/SKILL.md` in bundle(c), `${c.repo}：${n} が manifest.json の ${d} にない`);
});
test("配ったあとは同じ。変えると見つかり、上書きせずに止まる", (t) => {
  const d = temp(t);
  init(d, child);
  sync(d, child);
  assert.deepEqual(drift(d), []);
  assert.deepEqual(JSON.parse(readFileSync(join(d, "tools/discord/channels.json"), "utf8")).write, ["研究"]);
  assert.ok(!existsSync(join(d, "tools/kit/children.json")) && !existsSync(join(d, "tools/kit/manifest.json")));
  // 子だけの設定を変えても、違いとしない
  appendFileSync(join(d, "tools/dev/local.mjs"), "\n// 子の設定\n");
  assert.deepEqual(drift(d), []);
  sync(d, child);
  assert.match(readFileSync(join(d, "tools/dev/local.mjs"), "utf8"), /子の設定/);
  // 改行だけの違いは、違いとしない
  const f = join(d, "tools/dev/links.mjs");
  writeFileSync(f, readFileSync(f, "utf8").replace(/\n/g, "\r\n"));
  assert.deepEqual(drift(d), []);
  appendFileSync(f, "// 直した\n");
  assert.deepEqual(drift(d), ["tools/dev/links.mjs"]);
  assert.throws(() => sync(d, child), /links\.mjs/);
  assert.match(readFileSync(f, "utf8"), /直した/);
  sync(d, child, { force: true });
  assert.deepEqual(drift(d), []);
});
test("子だけの Skill も、写し忘れ・大きさ・道具の許可を check が見つける", (t) => {
  const d = temp(t), check = () => { const r = spawnSync(process.execPath, [join(d, "tools/kit/kit.mjs"), "check"], { encoding: "utf8", env: { ...process.env, GITHUB_ACTIONS: "" } }); return { code: r.status, out: r.stdout + r.stderr }; };
  const put = (dir, n, text) => { mkdirSync(join(d, dir, "skills", n), { recursive: true }); writeFileSync(join(d, dir, "skills", n, "SKILL.md"), text); };
  const skill = (n, { desc = "場面の説明", extra = "", body = "手順\n" } = {}) => `---\nname: ${n}\ndescription: ${desc}\n${extra}---\n${body}`;
  const both = (n, text) => { put(".agents", n, text); put(".claude", n, text); };
  const drop = (n) => { for (const dir of [".agents", ".claude"]) rmSync(join(d, dir, "skills", n), { recursive: true, force: true }); };
  init(d, child);
  sync(d, child);
  assert.deepEqual(check(), { code: 0, out: "共通のファイルと Skills：問題なし\n" });
  // 正しい子だけの Skill は通る。写しの改行だけの違いも通る
  both("own", skill("own", { extra: "effort: low\n" }));
  put(".claude", "own", skill("own", { extra: "effort: low\n" }).replace(/\n/g, "\r\n"));
  assert.equal(check().code, 0);
  drop("own");
  const bad = (name, set, want) => { set(); const r = check(); assert.equal(r.code, 1, name); assert.match(r.out, want, name); drop("own"); drop("own2"); };
  bad("写し忘れ", () => put(".agents", "own", skill("own")), /\.claude\/skills\/own\/ に写しがない/);
  bad("写しが古い", () => { both("own", skill("own")); put(".claude", "own", skill("own", { body: "前の手順\n" })); }, /own\/SKILL\.md が正本と違う/);
  bad("1 つが大きい", () => both("own", skill("own", { body: "あ".repeat(1400) })), /1 つ 4096 まで/);
  bad("合計が大きい", () => { for (const n of ["own", "own2"]) both(n, skill(n, { desc: "あ".repeat(300) })); }, /合わせて \d+ バイト（2048 まで）/);
  bad("説明を折り返して数えさせない", () => both("own", "---\nname: own\ndescription: >-\n  長い説明\n---\n"), /1 行の description/);
  for (const extra of ["allowed-tools: Bash\n", "allowed-tools:\n  - Bash\n", '"allowed-tools": Bash\n', "hooks:\n  Stop: []\n"]) bad(extra, () => both("own", skill("own", { extra })), /name・description・effort のほかの行/);
  bad("Claude Code だけの Skill の許可", () => put(".claude", "own", skill("own", { extra: "allowed-tools: Bash\n" })), /\.claude\/skills\/own\/SKILL\.md の頭に/);
  bad("やめた Skill の写しが残る", () => put(".claude", "own", skill("own")), /\.claude\/skills\/own\/ に正本がない/);
  bad("ほかのファイル", () => { both("own", skill("own")); writeFileSync(join(d, ".agents/skills/own/note.md"), "x"); }, /写されない）：note\.md/);
  bad("CR だけの改行", () => both("own", "---\nname: own\ndescription: 説明\rallowed-tools: Bash\n---\n"), /制御文字/);
  if (process.platform !== "win32") bad("リンク", () => symlinkSync(join(d, "docs"), join(d, ".claude/skills/own")), /own はフォルダではない/);
  assert.equal(check().code, 0);
});
test("AGENTS.md は、印の中だけを配る。中を変えると見つかる", (t) => {
  const d = temp(t), f = join(d, "AGENTS.md");
  init(d, child);
  sync(d, child);
  writeFileSync(f, readFileSync(f, "utf8").replace("# AGENTS.md", "# AGENTS.md（子）"));
  assert.deepEqual(drift(d), []);
  sync(d, child);
  assert.match(readFileSync(f, "utf8"), /（子）/);
  writeFileSync(f, readFileSync(f, "utf8").replace("## してはいけないこと", "## してよいこと"));
  assert.deepEqual(drift(d), [BLOCK]);
  assert.throws(() => sync(d, child), /AGENTS\.md（共通）/);
  assert.match(readFileSync(f, "utf8"), /してよいこと/);
  // 印がなければ、ほかのファイルも書かない
  writeFileSync(f, "# 印なし\n");
  const links = join(d, "tools/dev/links.mjs");
  rmSync(links);
  assert.throws(() => sync(d, child, { force: true }), /印がない/);
  assert.ok(!existsSync(links));
});
test("親が配るのをやめたファイルは、子で変えられていなければ消す", (t) => {
  const d = temp(t);
  init(d, child);
  sync(d, child);
  const less = { ...child, groups: ["tools"] };
  assert.ok(sync(d, less).removed.includes("docs/development/QUALITY.md"));
  assert.ok(!existsSync(join(d, "docs/development/QUALITY.md")) && existsSync(join(d, LOCK)));
});
test("リモートの URL から、リポジトリの名前を読む", () => {
  for (const u of ["https://github.com/a/b-c", "https://github.com/a/b-c.git", "git@github.com:a/b-c.git"]) assert.equal(repoOf(u), "a/b-c");
  assert.equal(repoOf(null), null);
});
