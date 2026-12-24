// マージの前の CI の確かめ（INF-006、#38）。合否の根拠は PR の先頭の SHA の結果だけ
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import { CHECK_NAMES, advanced, linkedIssues, linkedNumbers, stateOf, verdict as judgeAll } from "../lib/ci-gate.mjs";
import { judge } from "../lib/guard.mjs";
import { config } from "../lib/config.mjs";
import { load } from "../lib/github.mjs";
import { git } from "../lib/sh.mjs";
import { fakeGitHub } from "./fake-github.mjs";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const HEAD = "a".repeat(40), OLD = "b".repeat(40);
let id = 1;
const run = (name, conclusion = "success", { sha = HEAD, status = "completed", app = "github-actions", suite = 1 } = {}) => ({ id: id++, name, status, conclusion: status === "completed" ? conclusion : null, head_sha: sha, html_url: `https://github.com/x/runs/${id}`, app: app && { slug: app }, suite });
const green = (...names) => names.map((n) => run(n));
/** この PR の、決まったワークフローの実行。suite 1 は check.yml */
const flow = (extra = {}) => ({ suite: 1, path: ".github/workflows/check.yml", event: "pull_request", prs: [1], createdAt: "2026-12-24T00:00:00Z", ...extra });
const still = () => ({ commits: 0, files: [] });
const RULES = { names: { light: "check" }, workflows: {}, steps: {} };
const verdict = (o) => judgeAll({ workflows: [flow()], moved: still, rules: RULES, ...o });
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
  const runs = green("check");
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

test("別のワークフロー・push・手動の実行・別の PR・App の分からない結果は、同じ名前でも採らない（NEMU-Lab#53）", () => {
  const files = ["docs/voice.md"], ok = (o) => verdict({ pr: pr(files), runs: green("check"), ...o });
  assert.equal(ok({}).ok, true);
  for (const bad of [{ path: ".github/workflows/other.yml" }, { event: "push" }, { event: "workflow_dispatch" }, { prs: [2] }, { prs: [] }, { prs: undefined }]) {
    const v = ok({ workflows: [flow(bad)] });
    assert.equal(v.ok, false, JSON.stringify(bad));
    assert.match(v.problems.join(), /決まったワークフローのものではない/);
  }
  assert.equal(ok({ workflows: [] }).ok, false, "出所が見つからない");
  assert.equal(ok({ workflows: null }).ok, false, "出所を読めない");
  for (const app of [null, undefined, "someone-else"]) assert.equal(ok({ runs: [{ ...run("check"), app: app === undefined ? { slug: null } : app && { slug: app } }] }).ok, false);
  // 採れないものがあとから来ても、正しい合格を隠さない。正しい不合格を、採れない合格で隠さない
  const mixed = [flow(), flow({ suite: 2, event: "push" })];
  assert.equal(ok({ runs: [run("check"), run("check", "failure", { suite: 2 })], workflows: mixed }).ok, true);
  assert.equal(ok({ runs: [run("check", "failure"), run("check", "success", { suite: 2 })], workflows: mixed }).ok, false);
});

test("ジョブの中のステップで動く検査は、ステップが飛んでいれば合格にしない（NEMU-Lab#53）", () => {
  const rules = { ...RULES, steps: { light: "中核のテスト" } }, r = run("check");
  const v = (steps) => verdict({ pr: pr(["docs/voice.md"]), runs: [r], rules, steps });
  assert.equal(v({ [r.id]: [{ name: "中核のテスト", conclusion: "success" }] }).ok, true);
  assert.match(v({ [r.id]: [{ name: "中核のテスト", conclusion: "skipped" }] }).problems.join(), /中核のテスト」：飛ばされた/);
  for (const steps of [{}, null, { [r.id]: null }, { [r.id]: [] }]) assert.match(v(steps).problems.join(), /結果を読めない/);
});

test("CI のあとに main が進んだ：同じファイルか共通の境目が変われば止め、重ならなければ知らせるだけ（NEMU-Lab#53）", () => {
  const go = (m) => verdict({ pr: pr(["docs/voice.md"]), runs: green("check"), moved: m });
  const far = go(() => ({ commits: 2, files: ["docs/other.md"] }));
  assert.equal(far.ok, true);
  assert.match(far.notes.join(), /main が 2 件進んだ/);
  assert.match(go(() => ({ commits: 1, files: ["docs/voice.md"] })).problems.join(), /main を取り込み/);
  assert.match(go(() => null).problems.join(), /確かめられなかった/);
  // 違うファイルでも、同じ約束を変えていれば止める
  const same = verdict({ pr: pr(["tools/dev/lib/model.mjs"]), runs: green("check"), moved: () => ({ commits: 1, files: ["tools/dev/lib/github.mjs"] }) });
  assert.match(same.problems.join(), /共通の境目/);
  let asked;
  go((at) => { asked = at; return still(); });
  assert.equal(asked, "2026-12-24T00:00:00Z", "実行が作られた時刻で比べる");
});

test("PR に結びつく Issue の前提が崩れていれば、CI が通っていてもマージできると言わない（NEMU-Lab#53）", () => {
  const repo = config.repo, done = { state: "CLOSED", stateReason: "COMPLETED" }, on1 = { blockedBy: [{ number: 1, repo }] };
  assert.deepEqual(linkedNumbers({ branch: "fix/2-x", repo, closing: [{ number: 2, repo }, { number: 3, repo }, { number: 9, repo: "someone/other" }] }), [2, 3]);
  assert.deepEqual(linkedNumbers({ branch: "docs/typo", repo }), []);
  const go = (issues, numbers = [2]) => {
    const claims = { 2: { schemaVersion: 2, issue: 2, generation: 1, ownerId: "x", ai: "claude", branch: "fix/2", state: "active", at: "2026-12-24T00:00:00Z" } };
    const data = load({ client: fakeGitHub({ issues, claims }), cacheDir: mkdtempSync(join(tmpdir(), "nemu-ci-")), migrated: {} });
    return verdict({ pr: pr(["docs/voice.md"]), runs: green("check"), issues: linkedIssues(numbers, data) });
  };
  assert.equal(go([{ number: 1, ...done }, { number: 2, ...on1 }]).ok, true, "自分の予約では止めない");
  const back = go([{ number: 1, stateReason: "REOPENED" }, { number: 2, ...on1 }]);
  assert.equal(back.ok, false);
  assert.match(back.problems.join(), /結びつく Issue #2：.*#1/);
  assert.equal(go([{ number: 2, state: "CLOSED", stateReason: "NOT_PLANNED" }]).ok, false);
  assert.match(go([{ number: 2, ...done }]).notes.join(), /もう完了/);
  assert.match(go([{ number: 2 }], [2026]).notes.join(), /Issue はない/);
  // Issue のない PR は今までどおり。読めなければ止める
  assert.equal(verdict({ pr: pr(["docs/voice.md"]), runs: green("check"), issues: [] }).ok, true);
  assert.equal(verdict({ pr: pr(["docs/voice.md"]), runs: green("check"), issues: null }).ok, false);
});

test("古い日時のコミットを CI のあとに push しても、main が進んだと分かる（NEMU-Lab#53）", () => {
  const cwd = mkdtempSync(join(tmpdir(), "nemu-adv-")), g = (...a) => git(["-c", "user.name=t", "-c", "user.email=t@example.invalid", "-c", "commit.gpgsign=false", ...a], { cwd });
  const put = (file) => { writeFileSync(join(cwd, file), file); g("add", "-A"); g("commit", "-q", "--date=2020-01-01T00:00:00Z", "-m", file); return g("rev-parse", "HEAD"); };
  g("init", "-q", "-b", "main");
  const one = put("a.md"), two = put("plan.md"), row = (at, before, after) => ({ at, before, after });
  const activity = [row("2026-12-24T10:10:00Z", one, two), row("2026-12-24T09:00:00Z", "0".repeat(40), one)];
  assert.deepEqual(advanced({ at: "2026-12-24T10:05:00Z", activity, to: "main", cwd }), { commits: 1, files: ["plan.md"] });
  assert.deepEqual(advanced({ at: "2026-12-24T10:11:00Z", activity, to: "main", cwd }), { commits: 0, files: [] });
  // 巻き戻しでも、中身が違えば気づく
  assert.deepEqual(advanced({ at: "2026-12-24T10:11:00Z", activity, to: one, cwd }), { commits: 1, files: ["plan.md"] });
  // 記録がない・CI の時刻までさかのぼれない・その SHA が手元にないなら、分からない
  assert.equal(advanced({ at: "2026-12-24T10:05:00Z", activity: [], to: "main", cwd }), null);
  assert.equal(advanced({ at: "2026-12-24T08:00:00Z", activity, to: "main", cwd }), null);
  assert.equal(advanced({ at: "2026-12-24T10:05:00Z", activity: [row("2026-12-24T09:00:00Z", one, "f".repeat(40))], to: "main", cwd }), null);
});
