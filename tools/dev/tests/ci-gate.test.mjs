// マージの前の CI の確かめ（INF-006、#38）。合否の根拠は PR の先頭の SHA の結果だけ
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import { CHECK_NAMES, stateOf, verdict } from "../lib/ci-gate.mjs";
import { judge } from "../lib/guard.mjs";

const HEAD = "a".repeat(40), OLD = "b".repeat(40);
let id = 1;
const run = (name, conclusion = "success", { sha = HEAD, status = "completed", app = "github-actions" } = {}) => ({ id: id++, name, status, conclusion: status === "completed" ? conclusion : null, head_sha: sha, html_url: `https://github.com/x/runs/${id}`, app: { slug: app } });
const green = (...names) => names.map((n) => run(n));
const pr = (files, extra = {}) => ({ number: 1, headSha: HEAD, isDraft: false, files, ...extra });

test("文書だけの PR：選ぶジョブと軽いチェックが先頭の SHA で通れば、マージできる", () => {
  const v = verdict({ pr: pr(["docs/voice.md"]), runs: green("動かすものを選ぶ", "check") });
  assert.equal(v.ok, true, v.problems.join());
  assert.equal(v.sha, HEAD);
});

test("古い SHA の合格は数えない", () => {
  const v = verdict({ pr: pr(["docs/voice.md"]), runs: [run("動かすものを選ぶ", "success", { sha: OLD }), run("check", "success", { sha: OLD })] });
  assert.equal(v.ok, false);
  assert.match(v.problems.join(), /check：結果がない/);
});

test("GitHub を読めないときは、合格にしない", () => {
  assert.equal(verdict({ pr: null, runs: [] }).ok, false);
  const v = verdict({ pr: pr(["docs/voice.md"]), runs: null });
  assert.equal(v.ok, false);
  assert.match(v.problems.join(), /読めなかった/);
  // 変わったファイルを読めなければ、全部が要る
  const all = verdict({ pr: pr(null), runs: green("動かすものを選ぶ", "check") });
  assert.equal(all.ok, false);
});

test("手元で確かめた SHA が先頭と違う・下書き・検査を変える PR は、マージしない", () => {
  const runs = green("動かすものを選ぶ", "check");
  assert.match(verdict({ pr: pr(["docs/voice.md"]), runs, localHead: OLD }).problems.join(), /先頭.*と違う/);
  assert.match(verdict({ pr: pr(["docs/voice.md"], { isDraft: true }), runs }).problems.join(), /下書き/);
  const gate = verdict({ pr: pr(["tools/dev/ci-plan.mjs"]), runs });
  assert.equal(gate.ok, false);
  assert.match(gate.problems.join(), /検査そのものを変える PR/);
});

test("check run の状態の読み方と、ジョブの名前の対応", () => {
  assert.equal(stateOf(undefined), "missing");
  assert.equal(stateOf({ status: "queued" }), "pending");
  assert.equal(stateOf({ status: "completed", conclusion: "neutral" }), "skipped");
  assert.equal(stateOf({ status: "completed", conclusion: "startup_failure" }), "failed");
  assert.equal(stateOf({ status: "completed", conclusion: "something-new" }), "unknown");
});

test("変わったファイルの一覧が読めない・空・件数が合わないなら、全部のジョブが通っていてもマージしない（#52）", () => {
  const runs = green(...new Set(Object.values(CHECK_NAMES)));
  assert.equal(verdict({ pr: pr(["docs/voice.md"], { count: 1, changedFiles: 1 }), runs }).ok, true);
  assert.match(verdict({ pr: pr(null), runs }).problems.join(), /一覧を読めなかった/);
  assert.match(verdict({ pr: pr([]), runs }).problems.join(), /一覧を読めなかった/);
  const cut = verdict({ pr: pr(["docs/voice.md"], { count: 1, changedFiles: 3001 }), runs });
  assert.equal(cut.ok, false);
  // rename は名前が 2 つでも 1 件
  assert.equal(verdict({ pr: pr(["docs/a.md", "docs/b.md"], { count: 1, changedFiles: 1 }), runs }).ok, true);
});

test("dev.mjs ci が出すマージのコマンドは、フックに止められない（#52）", () => {
  const line = /gh pr merge [^`]+/.exec(readFileSync(new URL("../dev.mjs", import.meta.url), "utf8"))[0];
  const command = line.replace("${n}", "1").replace("${config.repo}", "noriakiumei/study-plan").replace("${v.sha}", HEAD);
  assert.doesNotMatch(command, /\$\{/);
  assert.equal(judge({ command, branch: "fix/1" }), null);
});
