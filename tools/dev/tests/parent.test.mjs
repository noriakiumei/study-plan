// study-plan だけの設定（local.mjs）で、判定が合っているかを見る。アプリの形の試験は NEMU-Lab にある（道具は同じファイル）
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { classify } from "../ci-plan.mjs";
import { verdict } from "../lib/ci-gate.mjs";
import { judge } from "../lib/guard.mjs";
import { directOnly, directPush, isDirect } from "../lib/hooks.mjs";
import { levelOf } from "../lib/level.mjs";
import { DIRECT } from "../local.mjs";
import { git } from "../lib/sh.mjs";

test("重さと検査：計画の文書は軽く、Discord・配るしくみは重い。分からないファイルを見つける", () => {
  assert.equal(levelOf(["plan.md"], { lines: 5 }).key, "light");
  assert.equal(levelOf(["tools/discord/discord.mjs"], { lines: 1 }).key, "deep");
  assert.equal(levelOf(["tools/kit/children.json"], { lines: 1 }).key, "deep");
  assert.deepEqual(classify(["plan.md", "tools/kit/kit.mjs"]).unknown, []);
  assert.deepEqual(classify(["new/x.py"]).unknown, ["new/x.py"]);
  assert.deepEqual(classify(git(["ls-files"]).split("\n").filter(Boolean)).unknown, []);
});
test("検査を変える PR は、CI が通っていても止める", () => {
  const sha = "a".repeat(40), runs = [{ id: 1, name: "check", status: "completed", conclusion: "success", head_sha: sha, app: { slug: "github-actions" }, suite: 1 }];
  const rest = { runs, workflows: [{ suite: 1, path: ".github/workflows/check.yml", event: "pull_request", prs: [1], createdAt: "2026-12-24T00:00:00Z" }], moved: () => ({ commits: 0, files: [] }) };
  const ran = (conclusion) => ({ 1: [{ name: "道具のテスト（親だけ）", conclusion }] });
  const v = (f, steps = ran("success")) => verdict({ pr: { number: 1, headSha: sha, isDraft: false, files: [f] }, steps, ...rest });
  assert.deepEqual(v("plan.md").problems, []);
  assert.match(v("plan.md", ran("skipped")).problems.join(), /道具のテスト（親だけ）」：飛ばされた/);
  assert.match(readFileSync(new URL("../../../.github/workflows/check.yml", import.meta.url), "utf8"), /- name: 道具のテスト（親だけ）/);
  for (const f of ["AGENTS.md", "tools/dev/local.mjs", "tools/discord/channels.json", ".github/workflows/discord.yml", "docs/development/WORKFLOW.md"]) { assert.equal(v(f).problems.length, 1, f); assert.match(v(f).problems[0], /検査そのものを変える PR/, f); }
});
test("main に直接入れてよいのは、計画の文書だけ", () => {
  for (const f of ["plan.md", "progress.md", "proposals.md", "reviews/2026-12-22.md", "sources/projects/nemu.md"]) assert.ok(isDirect(f), f);
  for (const f of ["AGENTS.md", "README.md", "tools/plan.md", "reviews/a/b.md", "sources/original/a.md", "../plan.md", "reviews/CLAUDE.md", "sources/projects/AGENTS.md"]) assert.ok(!isDirect(f), f);
  assert.ok(!isDirect("practice/.claude/skills/a/SKILL.md", [/^practice\/.+\.md$/]));
  assert.equal(judge({ command: "git push origin main", branch: "main", direct: true }), null);
  assert.match(judge({ command: "git push origin main", branch: "main" }), /main に直接/);
  assert.match(judge({ command: "git push origin main", branch: "fix/1", direct: true }), /main に直接/);
});
test("push の前に、入るコミットのファイルをすべて見る", (t) => {
  const d = mkdtempSync(join(tmpdir(), "direct-")), g = (...a) => git(["-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", "-c", "core.hooksPath=/dev/null", ...a], { cwd: d });
  t.after(() => rmSync(d, { recursive: true, force: true }));
  const put = (f) => { mkdirSync(join(d, f, ".."), { recursive: true }); writeFileSync(join(d, f), `${Math.random()}\n`); g("add", "-A"); g("commit", "-q", "-m", "x"); };
  g("init", "-q", "-b", "main"); put("README.md"); g("update-ref", "refs/remotes/origin/main", "HEAD");
  assert.equal(directOnly(d, DIRECT), false); // 入るものがない
  put("plan.md");
  assert.equal(directOnly(d, DIRECT), true);
  const push = (command, cwd = d) => directPush({ command, cwd, top: d, list: DIRECT });
  for (const c of ["git push", "git push origin main", "git push -q origin HEAD:main"]) assert.ok(push(c), c);
  for (const c of ["git push origin feature/x:main", "git switch feature/x && git push origin HEAD:main", "git checkout -B main feature/x && git push origin main", "git push origin :main", "git push -uf origin main", "git push --force origin main", "git push origin +main", "git commit -am x && git push origin main", "cd ../b && git push origin main", "git -C ../b push origin main", "git push origin main\ngit push origin x:main"]) assert.ok(!push(c), c);
  const other = mkdtempSync(join(tmpdir(), "other-"));
  t.after(() => rmSync(other, { recursive: true, force: true }));
  git(["init", "-q", "-b", "main"], { cwd: other });
  assert.ok(!push("git push origin main", other)); // 別のリポジトリにいる
  put("tools/x.mjs"); g("rm", "-q", "tools/x.mjs"); g("commit", "-q", "-m", "消した");
  assert.equal(directOnly(d, DIRECT), false); // 元に戻しても、履歴には入る
});
test("外に届く道具は、Google カレンダーに予定を書くことだけ", () => {
  for (const n of ["create_event", "update_event"]) assert.equal(judge({ tool: `mcp__Google_Calendar__${n}` }), null);
  assert.ok(judge({ tool: "mcp__Google_Calendar__create_event", input: { attendees: [{ email: "a@example.com" }] } }));
  for (const n of ["mcp__Google_Calendar__delete_event", "mcp__Google_Calendar__respond_to_event", "mcp__Google_Drive__share_file", "mcp__NEMU__post_digest"]) assert.ok(judge({ tool: n }), n);
});
