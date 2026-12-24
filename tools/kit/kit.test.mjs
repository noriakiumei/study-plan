import assert from "node:assert/strict";
import { appendFileSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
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
