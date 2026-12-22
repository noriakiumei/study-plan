// study-plan だけの設定（local.mjs）で、判定が合っているかを見る。アプリの形の試験は NEMU-Lab にある（道具は同じファイル）
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { classify } from "../ci-plan.mjs";
import { verdict } from "../lib/ci-gate.mjs";
import { judge } from "../lib/guard.mjs";
import { directOnly, isDirect } from "../lib/hooks.mjs";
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
  const sha = "a".repeat(40), runs = [{ id: 1, name: "check", status: "completed", conclusion: "success", head_sha: sha, app: { slug: "github-actions" } }];
  const v = (f) => verdict({ pr: { number: 1, headSha: sha, isDraft: false, files: [f] }, runs });
  assert.equal(v("plan.md").ok, true);
  for (const f of ["AGENTS.md", "tools/dev/local.mjs", "tools/discord/channels.json", ".github/workflows/discord.yml", "docs/development/WORKFLOW.md"]) assert.equal(v(f).ok, false, f);
});
test("main に直接入れてよいのは、計画の文書だけ", () => {
  for (const f of ["plan.md", "progress.md", "proposals.md", "reviews/2026-12-22.md", "sources/projects/nemu.md"]) assert.ok(isDirect(f), f);
  for (const f of ["AGENTS.md", "README.md", "tools/plan.md", "reviews/a/b.md", "sources/original/a.md", "../plan.md"]) assert.ok(!isDirect(f), f);
  const push = (command, direct, branch = "main") => judge({ command, branch, direct });
  assert.equal(push("git push origin main", true), null);
  assert.equal(push("git push", true), null);
  assert.match(push("git push origin main", false), /main に直接/);
  assert.match(push("git push --force origin main", true), /main に直接/);
  assert.match(push("git push origin +main", true), /main に直接/);
  assert.match(push("git push origin main", true, "fix/1"), /main に直接/);
});
test("push の前に、入るコミットのファイルをすべて見る", (t) => {
  const d = mkdtempSync(join(tmpdir(), "direct-")), g = (...a) => git(["-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", "-c", "core.hooksPath=/dev/null", ...a], { cwd: d });
  t.after(() => rmSync(d, { recursive: true, force: true }));
  const put = (f) => { mkdirSync(join(d, f, ".."), { recursive: true }); writeFileSync(join(d, f), `${Math.random()}\n`); g("add", "-A"); g("commit", "-q", "-m", "x"); };
  g("init", "-q", "-b", "main"); put("README.md"); g("update-ref", "refs/remotes/origin/main", "HEAD");
  assert.equal(directOnly(d, DIRECT), false); // 入るものがない
  put("plan.md");
  assert.equal(directOnly(d, DIRECT), true);
  put("tools/x.mjs"); g("rm", "-q", "tools/x.mjs"); g("commit", "-q", "-m", "消した");
  assert.equal(directOnly(d, DIRECT), false); // 元に戻しても、履歴には入る
});
test("外に届く道具は、Google カレンダーに予定を書くことだけ", () => {
  for (const n of ["create_event", "update_event"]) assert.equal(judge({ tool: `mcp__Google_Calendar__${n}` }), null);
  for (const n of ["mcp__Google_Calendar__delete_event", "mcp__Google_Calendar__respond_to_event", "mcp__Google_Drive__share_file", "mcp__NEMU__post_digest"]) assert.ok(judge({ tool: n }), n);
});
