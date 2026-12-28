#!/usr/bin/env node
// 「NEMU. 図鑑」と「NEMU-Lab Issue マップ」の、claude.ai に置く写しを作る。GitHub からは読むだけ。
// 使い方：node build.mjs <NEMU-Lab の clone（main の最新・全履歴・LFS のモデル入り）> <出力先のフォルダ>
//   出力：<出力先>/map/ と <出力先>/zukan/（publish_files の files にそのまま渡せる中身）、<出力先>/summary.json
// リポジトリの画面をそのまま使い、写しで動かない所だけを書き替える。書き替える所が見つからなければ、止まる。
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const top = resolve(process.argv[2]), out = resolve(process.argv[3]);
const REPO = "noriakiumei/NEMU-Lab", now = Date.now();
const run = (cmd, args, cwd = top) => {
  const r = spawnSync(cmd, args, { cwd, encoding: "utf8", maxBuffer: 1 << 28 });
  if (r.status !== 0) throw new Error(`${cmd} ${args.slice(0, 4).join(" ")}：${(r.stderr || r.stdout || r.error?.message || "").slice(0, 500)}`);
  return r.stdout;
};
const get = (path) => JSON.parse(run("gh", ["api", path]));
const all = (path) => { const rows = []; for (let p = 1; ; p++) { const page = get(`${path}${path.includes("?") ? "&" : "?"}per_page=100&page=${p}`); rows.push(...page); if (page.length < 100) return rows; } };
const swap = (text, pairs, name) => pairs.reduce((t, [a, b]) => { if (t.split(a).length !== 2) throw new Error(`${name}：書き替える所が 1 つに決まらない：${a.slice(0, 80)}`); return t.replace(a, () => b); }, text);
const put = (path, body) => { mkdirSync(dirname(join(out, path)), { recursive: true }); writeFileSync(join(out, path), body); };
const jst = new Intl.DateTimeFormat("ja-JP", { timeZone: "Asia/Tokyo", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).format(now);
rmSync(out, { recursive: true, force: true });

/* ---- GitHub（GraphQL が使えない場所なので、REST で読んで github.mjs が受け取る形にする） ---- */
const base = `repos/${REPO}`, items = all(`${base}/issues?state=all&sort=created&direction=asc`), pulls = all(`${base}/pulls?state=all`);
const rawIssues = items.filter((x) => !x.pull_request), up = (s) => (s ? s.toUpperCase() : null), numOf = (url) => Number(/(\d+)$/.exec(url)[1]);
const conn = (nodes) => ({ totalCount: nodes.length, pageInfo: { hasNextPage: false, endCursor: null }, nodes });
const repoOf = (url) => ({ nameWithOwner: /repos\/([^/]+\/[^/]+)/.exec(url)[1] });
// Issue を閉じると書いた PR。REST に「結び付いた PR」がないので、GitHub が見る言葉（Closes #番号 など）で探す
const closers = new Map();
for (const p of pulls) for (const m of (p.body ?? "").matchAll(/\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?):?\s+#(\d+)/gi)) closers.set(+m[1], [...new Set([...(closers.get(+m[1]) ?? []), p])]);
const toIssue = (i) => ({
  __typename: "Issue", id: i.node_id, number: i.number, title: i.title, state: up(i.state), stateReason: up(i.state_reason), body: i.body ?? "",
  createdAt: i.created_at, updatedAt: i.updated_at, closedAt: i.closed_at, milestone: i.milestone && { title: i.milestone.title, dueOn: i.milestone.due_on },
  parent: i.parent_issue_url ? { number: numOf(i.parent_issue_url), repository: repoOf(i.parent_issue_url) } : null,
  labels: conn(i.labels.map((l) => ({ name: l.name }))), assignees: conn(i.assignees.map((a) => ({ login: a.login }))),
  blockedBy: conn(i.issue_dependencies_summary?.total_blocked_by ? all(`${base}/issues/${i.number}/dependencies/blocked_by`).map((b) => ({ number: b.number, state: up(b.state), stateReason: up(b.state_reason), repository: repoOf(b.repository_url) })) : []),
  closedByPullRequestsReferences: conn((closers.get(i.number) ?? []).map((p) => ({ number: p.number, title: p.title, state: p.merged_at ? "MERGED" : up(p.state), isDraft: p.draft, url: p.html_url, repository: { nameWithOwner: REPO } }))),
});
const nodes = rawIssues.map(toIssue);
const rollup = (sha) => {
  const checks = get(`${base}/commits/${sha}/check-runs?per_page=100`).check_runs;
  if (!checks.length) return null;
  if (checks.some((c) => c.status !== "completed")) return "PENDING";
  return checks.every((c) => ["success", "skipped", "neutral"].includes(c.conclusion)) ? "SUCCESS" : "FAILURE";
};
const openPrs = pulls.filter((p) => p.state === "open");
const client = {
  query(q) {
    if (/issues\(first/.test(q)) return { data: { repository: { issues: conn(nodes.filter((i) => i.state === (q.includes("states:OPEN") ? "OPEN" : "CLOSED"))) } } };
    if (q.includes("refs(refPrefix")) return { data: { repository: { list: conn(run("git", ["for-each-ref", "refs/remotes/origin", "--format=%(refname:lstrip=3)%09%(committerdate:iso-strict)"]).trim().split("\n").map((l) => l.split("\t")).filter(([n]) => n !== "HEAD").map(([name, committedDate]) => ({ name, target: { committedDate } }))) } } };
    if (q.includes("pullRequests(")) return { data: { repository: { list: conn(openPrs.map((p) => ({ number: p.number, title: p.title, isDraft: p.draft, url: p.html_url, headRefName: p.head.ref, updatedAt: p.updated_at, commits: { nodes: [{ commit: { statusCheckRollup: { state: rollup(p.head.sha) } } }] } }))) } } };
    if (q.includes("object(oid")) return { data: { repository: Object.fromEntries([...q.matchAll(/(c\d+):object\(oid:"(\w+)"/g)].map(([, k, sha]) => [k, { message: run("git", ["log", "-1", "--format=%B", sha]) }])) } };
    if (q.includes("issueOrPullRequest")) {
      const errors = [], data = {};
      for (const [, k, n] of q.matchAll(/(i\d+): issueOrPullRequest\(number: (\d+)\)/g)) {
        const pr = pulls.find((p) => p.number === +n);
        if (pr) data[k] = { __typename: "PullRequest", state: pr.merged_at ? "MERGED" : up(pr.state) };
        else errors.push({ type: "NOT_FOUND", path: ["repository", k], message: "NOT_FOUND" });
      }
      return { data: { repository: data }, ...(errors.length ? { errors } : {}) };
    }
    throw new Error(`知らない問い合わせ：${q.slice(0, 120)}`);
  },
  rest: () => run("git", ["ls-remote", "origin", "refs/claims/*"]).trim().split("\n").filter(Boolean).map((l) => l.split("\t")).map(([sha, ref]) => ({ ref, object: { sha } })),
};
run("git", ["fetch", "-q", "--prune", "origin", "+refs/heads/*:refs/remotes/origin/*", "+refs/claims/*:refs/claims/*"]);
const mod = (p) => import(pathToFileURL(join(top, p)));
process.chdir(top);
const [{ load }, { shape, recordIndex }, { config }, { byTurn }] = await Promise.all([mod("tools/dev/lib/github.mjs"), mod("tools/dev/map/data.mjs"), mod("tools/dev/lib/config.mjs"), mod("tools/dev/lib/model.mjs")]);
const judged = load({ fresh: true, client, cacheDir: join(out, ".cache"), now, write: () => {} });

/* ---- Issue マップ ---- */
const src = (p) => readFileSync(join(top, p), "utf8");
const map = { ...shape({ ...judged, records: recordIndex(top) }, config), repo: REPO };
put("map/data.json", JSON.stringify(map));
put("map/map.css", src("tools/dev/map/map.css"));
put("map/model.js", src("tools/dev/lib/model.mjs"));
put("map/index.html", swap(src("tools/dev/map/index.html"), [
  ['<link rel="stylesheet" href="/map.css">', '<meta name="claude:search" content="NEMU-Lab の Issue マップ。Issue の状況、ボード、依存の図、親子、予定、完了を見て、領域や状態で絞り込める。書き込みはできない。毎朝作り直す、ある時点の写し。">\n<link rel="stylesheet" href="map.css">'],
  ['<button type="button" class="plain" id="reload">読み直す</button>', ""],
  ["番号・題・本文を探す（/）", "番号・題を探す（/）"],
  ['src="/map.js"', 'src="map.js"'],
], "map/index.html"));
put("map/map.js", swap(src("tools/dev/map/map.js"), [
  ['from "/model.mjs"', 'from "./model.js"'],
  ["に読んだ状態。「読み直す」で新しくする", "に読んだ状態。毎朝、作り直す"],
  ['fetch(`/data.json${fresh ? "?fresh" : ""}`)', 'fetch("data.json")'],
  ['toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" })} に取得', 'toLocaleString("ja-JP", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })} に取得'],
  ["    if (pick.q) await searchBody();\n", ""],
  ["。node tools/dev/dev.mjs status で読める", ""],
  [" await searchBody(); if (bodyHits?.size) render();", ""],
  ['$("reload").addEventListener("click", () => load(true));\n', ""],
], "map/map.js"));

/* ---- NEMU. 図鑑 ---- */
put("zukan/index.html", swap(src("tools/nemu-zukan/index.html"), [
  [", viewport-fit=cover", ""],
  ["<title>NEMU. 図鑑</title>", '<title>NEMU. 図鑑</title>\n<meta name="claude:search" content="NEMU. がいまできること、動き、進み具合を1枚で見る図鑑。動きのカードを押すと、画面の中の3Dキャラクターがその場で演じる。毎朝作り直す、ある時点の写し。">'],
  ["main に入っているものを、開くたびに読み直して出します。", `${jst} に読んだ状態です（毎朝、作り直します）。`],
  ['    <div class="actions">\n      <a class="btn" href="../play/" target="_blank" rel="noopener">NEMU. を大きな画面で動かす ↗</a>\n    </div>\n', ""],
  ['id="stage" src="../play/"', 'id="stage" src="play/index.html"'],
  ['fetch("README.md")', 'fetch("features.txt")'],
  ["Issue と PR は開いたときに読んでいます。", "Issue と PR も、同じころに読んだものです。"],
], "zukan/index.html"));
const points = src("README.md").split(/^## 推しポイント\s*$/m)[1]?.split(/^## /m)[0];
if (!points) throw new Error("README.md に「推しポイント」がない");
put("zukan/features.txt", `## 推しポイント\n${points}`);
run("node", ["tools/nemu-zukan/build.mjs", join(out, "zukan/data.json")]);
// 前からの写しと同じく、Issue と PR の本文は載せない。数えるのに要る、番号・題・状態・日付・ラベルだけ
const slim = (x) => ({ number: x.number, title: x.title, state: x.state, reason: x.state_reason, url: x.html_url, created_at: x.created_at, updated_at: x.updated_at, merged_at: x.merged_at, draft: x.draft, body: "", labels: x.labels.map((l) => l.name) });
const prs = pulls.map(slim), open = prs.filter((p) => p.state === "open"), closed = prs.filter((p) => p.state === "closed");
put("zukan/progress.json", JSON.stringify({
  at: new Date(now).toISOString(), repo: REPO, issues: [...rawIssues].reverse().map(slim), closed, open,
  ready: judged.issues.filter((i) => i.status === "ready").sort(byTurn).map((i) => i.n), doing: judged.issues.filter((i) => i.open && i.claim).map((i) => i.n),
}));

/* ---- 図鑑の中で動く、ブラウザ版の NEMU. ---- */
const app = join(top, "app"), play = join(out, ".play");
writeFileSync(join(out, "vite.mjs"), `import base from ${JSON.stringify(join(app, "vite.config.ts"))};\nexport default { ...base, build: { ...base.build, rolldownOptions: { input: ["index.html"] } } };\n`);
run("npx", ["vite", "build", "--config", join(out, "vite.mjs"), "--configLoader", "runner", "--base", "./", "--emptyOutDir", "--logLevel", "error", "--outDir", play], app);
const model = readFileSync(join(play, "models/nemu.vrm"));
if (model.subarray(0, 4).toString() !== "glTF") throw new Error("モデルが LFS の印のまま。git lfs pull が要る");
const text = model.toString("base64"), CHUNK = 1 << 24, parts = Math.ceil(text.length / CHUNK);
for (let k = 0; k < parts; k++) put(`zukan/play/models/nemu-${k + 1}.txt`, text.slice(k * CHUNK, (k + 1) * CHUNK));
// 3D モデルは文字にして置く。文字の形は Google Fonts から読む。布の計算ずみのデータと、動画から踊りを読む部品は、この画面では使わない
const SKIP = /^(models|dance-cloth)\/|\.(woff2?|ttf|wasm|task)$|vision_|MediaPipe/i;
const files = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(d, e.name)) : [join(d, e.name)]));
for (const f of files(play)) {
  const name = relative(play, f).replaceAll("\\", "/");
  if (SKIP.test(name) || name === "index.html") continue;
  if (name.endsWith(".css")) put(`zukan/play/${name}`, readFileSync(f, "utf8").replace(/@font-face\s*\{[^}]*\}/g, ""));
  else { mkdirSync(dirname(join(out, "zukan/play", name)), { recursive: true }); cpSync(f, join(out, "zukan/play", name)); }
}
const loader = `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=LINE+Seed+JP:wght@400;700;800&display=swap">
    <script>
      // このページに 3D モデルのファイル（.vrm）は置けないので、文字にして分けて置き、読むときに戻す
      {
        const plain = window.fetch.bind(window), PARTS = ${parts};
        const bytes = (s) => { if (Uint8Array.fromBase64) return Uint8Array.fromBase64(s); const t = atob(s), a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a; };
        const part = async (n) => { const r = await plain(\`models/nemu-\${n}.txt\`); if (!r.ok) throw new Error(\`モデルを読めない（\${r.status}）\`); return bytes((await r.text()).trim()); };
        window.fetch = async (q, o) => /models\\/nemu\\.vrm/.test(q?.url ?? String(q)) ? new Response(new Blob(await Promise.all(Array.from({ length: PARTS }, (_, k) => part(k + 1))))) : plain(q, o);
      }
    </script>
    <title>NEMU.</title>`;
put("zukan/play/index.html", swap(readFileSync(join(play, "index.html"), "utf8"), [["<title>NEMU.</title>", loader]], "play/index.html"));

/* ---- まとめ ---- */
rmSync(play, { recursive: true, force: true }); rmSync(join(out, "vite.mjs"), { force: true }); rmSync(join(out, ".cache"), { recursive: true, force: true });
const list = (d) => files(join(out, d)).map((f) => ({ as: relative(join(out, d), f).replaceAll("\\", "/"), path: f, size: statSync(f).size, sha256: createHash("sha256").update(readFileSync(f)).digest("hex") }));
const data = JSON.parse(readFileSync(join(out, "zukan/data.json"), "utf8"));
const summary = { at: jst, commit: data.commit, motions: data.motions.length, features: data.features.length, issues: rawIssues.length, openIssues: rawIssues.filter((i) => i.state === "open").length, openPrs: open.length, quality: map.quality, map: list("map"), zukan: list("zukan") };
writeFileSync(join(out, "summary.json"), JSON.stringify(summary, null, 1));
console.log(JSON.stringify({ ...summary, map: summary.map.length, zukan: summary.zukan.length, bytes: summary.zukan.reduce((a, f) => a + f.size, 0) }));
