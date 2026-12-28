// リポジトリ図鑑のデータ作り。GitHub には触れない
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { runInNewContext } from "node:vm";
import test from "node:test";
import { areaOf, behindOf, build, checkEdges, gapsOf, insideRepo, kindOf, leavesOf, openRepo, parseLog, systemGaps } from "../../repo-zukan/collect.mjs";
import { brainOf, literal, numbers, tiesOf, written } from "../../repo-zukan/brain.mjs";
import { describe, short, usesOf } from "../../repo-zukan/roles.mjs";
import { leaks, publicOf } from "../../repo-zukan/public.mjs";
import { sorter, systemOf } from "../../repo-zukan/systems.mjs";
import { handler } from "../../repo-zukan/serve.mjs";

const relations = JSON.parse(readFileSync(new URL("../../repo-zukan/relations.json", import.meta.url), "utf8"));
const systems = JSON.parse(readFileSync(new URL("../../repo-zukan/systems.json", import.meta.url), "utf8"));
const conf = JSON.parse(readFileSync(new URL("../../kit/children.json", import.meta.url), "utf8"));

test("領域は、いちばん長く当てはまる場所で決まる", () => {
  const areas = [{ key: "app", paths: ["app/"] }, { key: "voice", paths: ["app/voice/"] }];
  assert.equal(areaOf("app/voice/a.py", areas), "voice");
  assert.equal(areaOf("README.md", areas), null);
});

test("フォルダにまとめても、ファイルは減りも増えもしない", () => {
  const files = ["README.md", ...Array.from({ length: 30 }, (_, i) => `src/${i % 3 ? "a" : "b"}/${i}.ts`), "src/main.ts", ...Array.from({ length: 20 }, (_, i) => `docs/${i}.md`)], leaves = leavesOf(files);
  assert.deepEqual(leaves.flatMap((l) => l.files).sort(), [...files].sort());
  assert.deepEqual(leaves.map((l) => l.path).sort(), ["", "docs/", "src/", "src/a/", "src/b/"]);
});

test("中身の種類を、場所と拡張子で分ける", () => {
  assert.deepEqual(["a/x.test.mjs", "README.md", "a.png", ".gitignore", "a.rs"].map(kindOf), ["test", "doc", "asset", "config", "code"]);
});

test("履歴から、最後の変更・30 日の変更・日ごとのコミットを数える", () => {
  const commits = parseLog("\x012026-12-25T01:00:00+09:00\x02新しい\n\nsrc/a.ts\n\x012026-10-01T00:00:00Z\x02古い\n\nsrc/a.ts\ndocs/b.md\n");
  const r = build({ key: "x", repo: "o/x", areas: [{ key: "src", name: "コード", paths: ["src/"] }, { key: "none", name: "空", paths: ["none/"] }], files: ["src/a.ts", "docs/b.md"], commits, shared: new Set(["docs/b.md"]), now: Date.parse("2026-12-25T10:00:00+09:00") });
  assert.deepEqual(r.areas.map((a) => [a.key, a.files]), [["src", 1], ["none", 0], ["other", 1]]);
  assert.equal(r.areas[0].leaves[0].changes, 1);
  assert.equal(r.areas[0].leaves[0].at, "2026-12-25T01:00:00+09:00");
  assert.equal(r.areas[2].leaves[0].shared, 1);
  assert.deepEqual([r.days.at(-1), r.days.reduce((a, b) => a + b)], [1, 1]);
});

test("根拠の文がなくなった線を見つける", () => {
  const edge = (words) => ({ from: "a", to: "b", kind: "kit", label: "x", proof: ["a", "f.md", words] });
  const r = checkEdges({ kinds: {}, all: { nodes: {}, edges: [edge("ある"), edge("ない")] } }, () => "ここにある");
  assert.deepEqual(r.all.edges.map((e) => e.ok), [true, false]);
  assert.equal(checkEdges({ all: { nodes: {}, edges: [edge("")] } }, () => null).all.edges[0].ok, false);
});

test("relations.json：リポジトリの置き場所と、線の種類・両はしがそろっている", () => {
  const repos = [conf.parent, ...conf.children.map((c) => c.repo)].map((r) => r.split("/")[1]);
  for (const r of repos) assert.ok(relations.all.wide[r] && relations.all.narrow[r] && relations[r], `${r} を relations.json に足す`);
  for (const c of conf.children) assert.ok(relations.all.edges.some((e) => e.kind === "kit" && e.to === c.repo.split("/")[1]), `${c.repo} に「配る」の線がない`);
  for (const [scope, r] of Object.entries(relations)) {
    if (scope === "kinds") continue;
    const known = scope === "all" ? [...repos, ...Object.keys(r.nodes)] : r.grid.flat();
    for (const e of r.edges) { assert.ok(relations.kinds[e.kind], `${scope}：${e.kind}`); for (const k of [e.from, e.to]) assert.ok(known.includes(k), `${scope}：${k} の置き場所がない`); assert.equal(e.proof.length, 3); assert.ok(e.proof[2], `${scope}：${e.label} の根拠の文がない`); }
  }
});

test("写しの古さ：違う・まだない・やめたのに残る・作って配るものを数える", () => {
  const parent = new Map([["a", 1], ["b", 1], ["c", 1]]), child = new Map([["a", 1], ["b", 0], ["old", 1]]);
  assert.deepEqual(behindOf({ expect: ["a", "b", "c"], parent, child, lock: { a: "", old: "", "AGENTS.md（共通）": "" }, blocks: [["x", "1", "2"], ["y", "1", "1"]] }), ["b", "c", "old", "x"]);
});

test("領域が変わった・設定のない子を、食い違いとして出す", () => {
  const one = { nodes: { out: {} }, grid: [["gone", "out"]], edges: [{ from: "gone", to: "out" }] }, rel = { all: { wide: { a: [0, 0] }, narrow: { a: [0, 0] } }, a: one };
  assert.deepEqual(gapsOf(rel, [{ key: "a", known: true, areas: [{ key: "new", name: "新しい" }, { key: "other", name: "ほか" }] }]).map((g) => g.what), ["なくなった領域「gone」が残っている", "新しい領域「新しい」に線がない"]);
  assert.equal(gapsOf(rel, [{ key: "b", known: false, areas: [] }]).length, 2);
});

test("写しを作って読む・コミットできる場所を見分ける・壊れた写しで外の Git に触れない", () => {
  const top = mkdtempSync(join(tmpdir(), "zukan-test-")), run = (cwd, ...args) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", ...args], { cwd, encoding: "utf8" }).trim();
  const allow = process.env.GIT_ALLOW_PROTOCOL; process.env.GIT_ALLOW_PROTOCOL = "file";
  try {
    const src = join(top, "src"), outer = join(top, "outer");
    for (const [d, text] of [[src, "元"], [outer, "外"]]) { mkdirSync(d); run(d, "init", "-q", "-b", "main"); writeFileSync(join(d, "a.md"), text); run(d, "add", "."); run(d, "commit", "-qm", text); }
    run(outer, "worktree", "add", "-q", join(top, "tree"), "-b", "x");
    assert.deepEqual([join(outer, "new/data.json"), join(top, "tree/data.json"), join(top, "data.json")].map(insideRepo), [true, true, false]);
    // GitHub と同じく、中身を除いた写しを作れるようにする
    run(src, "config", "uploadpack.allowFilter", "true"); run(src, "config", "uploadpack.allowAnySHA1InWant", "true");
    const dir = join(outer, ".git/cache/src.git"), open = () => openRepo("o/src", dir, pathToFileURL(src).href);
    assert.equal(open().show("a.md"), "元");
    writeFileSync(join(src, "a.md"), "次"); run(src, "commit", "-qam", "次");
    assert.equal(open().show("a.md"), "次");
    writeFileSync(join(src, "b.md"), "まだ取っていない"); run(src, "add", "."); run(src, "commit", "-qm", "b");
    const r = open(), lost = () => run(top, `--git-dir=${dir}`, "rev-list", "--objects", "--missing=print", "--no-walk", "main").includes("?");
    assert.equal(lost(), true); assert.deepEqual([...r.texts()], [["a.md", "次"], ["b.md", "まだ取っていない"]]); assert.equal(lost(), false);
    // HEAD だけの壊れた写し：上の outer の main を書きかえずに止まる
    const before = run(outer, "rev-parse", "main"); rmSync(dir, { recursive: true }); mkdirSync(dir); writeFileSync(join(dir, "HEAD"), "ref: refs/heads/main\n");
    assert.throws(open); assert.equal(run(outer, "rev-parse", "main"), before);
  } finally { if (allow === undefined) delete process.env.GIT_ALLOW_PROTOCOL; else process.env.GIT_ALLOW_PROTOCOL = allow; rmSync(top, { recursive: true, force: true }); }
});

test("この PC に出すページは、図とデータだけを返す", async () => {
  const get = handler(() => "{}"), at = (p) => get(new URL(p, "http://localhost"));
  assert.match((await at("/")).body.toString(), /リポジトリ図鑑/);
  assert.equal((await at("/data.json")).body, "{}");
  assert.match((await at("/brain.js")).body.toString(), /makeBrain/);
  assert.equal((await at("/brain.css")).type, "text/css");
  for (const p of ["/collect.mjs", "/brain.json", "/brain.mjs", "/constructor", "/%2e%2e/README.md"]) assert.equal(await at(p), null, p);
});

test("ファイルの役割は、はじめの説明から取る。なければ空のまま", () => {
  assert.equal(describe("a.rs", "//! 記憶を探す。\n//! 続き\n\nuse x;\n"), "記憶を探す。続き");
  assert.equal(describe("a.ts", 'import { a } from "./a";\n// 声を出す\nconst x = 1;\n'), "声を出す");
  assert.equal(describe("a.ts", "const x = 1;\n// 途中のメモ\n"), "");
  assert.equal(describe("SKILL.md", "---\nname: x\ndescription: 手順\n---\n# 題\n"), "手順");
  assert.equal(describe("a.json", "{こわれている"), "");
  assert.equal(describe("package.json", '{"name":"nemu"}'), "");
  assert.equal(describe("template.md", "## 試し方\n\n# あと\n"), "");
  assert.equal(short("探す（まず近いもの。次に遠いもの）。残りは捨てる"), "探す（まず近いもの。次に遠いもの）");
});

test("使っているファイルを、import・mod・use・invoke から読み取る", () => {
  const uses = usesOf(new Map([
    ["app/Cargo.toml", '[package]\nname = "app"\n'], ["app/src/main.rs", "mod chat;\nuse crate::chat::room;\n"],
    ["app/src/chat/mod.rs", "mod room;\n#[tauri::command]\npub async fn send() {}\n"], ["app/src/chat/room.rs", "// use super::nothing;\n"],
    ["ui/a.ts", 'import { b } from "./b";\nawait invoke("send");\n// import "./c";\n'], ["ui/b.ts", ""], ["ui/c.ts", ""],
    ["ui/package.json", "{}"], ["ui/pages/x.html", '<script src="/a.ts"></script><link href="./x.css"><a href="https://example.com/a.ts">'], ["ui/pages/x.css", ""],
  ]));
  assert.deepEqual(uses.get("ui/a.ts"), ["app/src/chat/mod.rs", "ui/b.ts"]);
  assert.deepEqual(uses.get("app/src/main.rs"), ["app/src/chat/mod.rs", "app/src/chat/room.rs"]);
  assert.equal(uses.has("app/src/chat/room.rs"), false);
  assert.deepEqual(uses.get("ui/pages/x.html"), ["ui/a.ts", "ui/pages/x.css"]);
});

test("しくみ：細かい指定が勝ち、分けていないファイルとなくなったファイルを出す", () => {
  const parts = { all: { name: "全部", note: "", files: ["src/"] }, one: { name: "1 つ", note: "", files: ["src/{a,gone}.ts"] } };
  assert.deepEqual(["src/a.ts", "src/b.ts", "x.md"].map(sorter(parts)), ["one", "all", null]);
  const files = ["src/a.ts", "src/b.ts", "x.md"], info = (f) => ({ text: f === "src/b.ts" ? "// 自分の説明\n" : "", kind: "code", lines: 1, at: null, changes: 0, shared: false });
  const written = { about: "", parts, nodes: {}, grid: [["all"]], edges: [{ from: "all", to: "one", kind: "work", label: "x", proof: ["f", "w"] }], roles: { "src/a.ts": "手で書いた役割" } };
  const s = systemOf({ files, leaves: [], written, info, uses: new Map(), proof: () => false });
  assert.deepEqual(s.parts.map((p) => [p.key, p.items.map((i) => i.role)]), [["all", ["自分の説明"]], ["one", ["手で書いた役割"]], ["rest", [""]]]);
  assert.deepEqual([s.stale, s.unplaced, s.edges[0].ok], [["src/gone.ts"], ["one"], false]);
  const auto = systemOf({ files, leaves: [{ path: "src/", files: files.slice(0, 2) }, { path: "", files: ["x.md"] }], info, uses: new Map([["x.md", ["src/a.ts"]]]), proof: () => true });
  assert.deepEqual(auto.edges.map((e) => [e.from, e.to, e.label]), [["f1", "f0", "使う 1"]]);
});

test("systems.json のずれ：なくなった領域と、どこにもないファイルだけを出す", () => {
  const systems = { "*/kit": {}, "a/dev": { same: "*/kit" }, "a/gone": {} }, use = (key, base, stale) => ({ key, base, stale, unplaced: [] });
  const repos = [{ systemsUsed: [use("*/kit", undefined, ["x", "y"])] }, { systemsUsed: [use("a/dev", "*/kit", ["y"])] }];
  assert.deepEqual(systemGaps(systems, repos).map((g) => [g.where, g.what]), [["systems.json の */kit", "しくみに書いた「y」が、もうない"], ["systems.json の a/gone", "この領域が、もうない"]]);
});

test("systems.json：部品の置き場所と、線の種類・両はし・根拠がそろっている", () => {
  for (const [key, s] of Object.entries(systems)) {
    if (s.same) { assert.ok(systems[s.same], `${key}：${s.same} がない`); continue; }
    const grid = s.grid.flat().filter(Boolean), known = [...Object.keys(s.parts), ...Object.keys(s.nodes)];
    assert.deepEqual([...grid].sort(), [...known].sort(), `${key}：置き場所と部品が合わない`);
    for (const e of s.edges) { assert.ok(relations.kinds[e.kind], `${key}：${e.kind}`); for (const k of [e.from, e.to]) assert.ok(known.includes(k), `${key}：${k} がない`); assert.ok(e.proof.length === 2 && e.proof[1], `${key}：${e.label} の根拠がない`); }
  }
});

test("ネムの脳：Rust の値と数を読む。試験の中の数は使わない", () => {
  assert.deepEqual(literal('&[Did("a, (b)"), Rain, Hours(1, 2.)] // 注'), [["Did", "a, (b)"], ["Rain"], ["Hours", 1, 2]]);
  assert.deepEqual(numbers('pub const A: f64 = 2.5;\nconst B: i64 = 60 * 24;\nconst H: [f64; 2] = [1.0, 0.5];\n#[cfg(test)]\nmod t {\n    const A: f64 = 9.0;\n    const H: [f64; 2] = [8.0, 8.0];\n}\n'), { H: [1, 0.5], A: 2.5, B: 1440 });
  assert.deepEqual(tiesOf('            "pair" => { self.change(0, 0.02); self.change(6, -0.1); }\n'), { pair: [[0, 0.02], [6, -0.1]] });
});

test("ネムの脳：根拠・ファイル・数・式が消えたら知らせる", () => {
  const step = (file, proof) => ({ title: proof, text: "", file, proof });
  const brain = { parts: { a: { name: "部品", files: ["x.rs", "gone.rs"], steps: [step("x.rs", "ある"), step("x.rs", "ない")] } }, edges: [], missing: {}, scenes: {}, uses: { gate: ["SOON", "LATER"] }, formulas: [["x.rs", "ある"], ["x.rs", "消えた式"]] };
  const code = { "app/src-tauri/src/x.rs": "ここにある", "app/src-tauri/src/hear/gate.rs": "const SOON: f64 = 10.0;" }, { data, gaps } = brainOf((p) => code[p] ?? null, brain), said = gaps.map((g) => g.what).join("\n");
  assert.deepEqual(data.parts.a.steps.map((s) => s.ok), [true, false]);
  for (const w of ["gone.rs", "「ない」の根拠", "消えた式", "LATER", "episodes"]) assert.ok(said.includes(w), w);
  for (const w of ["「ある」", "SOON"]) assert.ok(!said.includes(w), w);
  assert.equal(data.nums.gate.SOON, 10); assert.equal(data.broken, true);
});

test("ネムの脳：昔の話の中身（tell）は持ち出さない", () => {
  const code = { "app/src-tauri/src/will/episodes.rs": '    Episode {\n        no: 1,\n        kept: Kept::Clear,\n        about: "呼び名",\n        cues: &[&[Rain]],\n        tilt: &[("a", 0.1)],\n        lines: &["つぶやき"],\n        tell: "ひみつの中身",\n    },\n' };
  const { data } = brainOf((p) => code[p] ?? null);
  assert.equal(data.episodes[0].about, "呼び名"); assert.ok(!JSON.stringify(data).includes("ひみつの中身"));
});

test("brain.json：部品・つながり・場面・まだない部分がそろっている", () => {
  const { parts, edges, scenes, missing } = written(), pairs = new Set(edges.map(([a, b]) => `${a}>${b}`));
  for (const [k, p] of Object.entries(parts)) { assert.ok(p.out || p.at, `${k} の場所`); if (p.missing) assert.ok(missing[k]?.does.length, k); else assert.ok(p.role, k); for (const s of p.steps ?? []) assert.ok(s.file && s.proof, `${k}：${s.title} の根拠`); }
  for (const [a, b] of edges) assert.ok(parts[a] && parts[b], `${a} → ${b}`);
  for (const s of Object.values(scenes)) for (const t of s.steps) { assert.ok(t.flows.length || parts[t.at], t.title); for (const [a, b] of t.flows) assert.ok(pairs.has(`${a}>${b}`), `場面「${t.title}」の ${a} → ${b} が、つながりにない`); }
});

test("ネムの脳：コードの書き方が変わって読めなくても止まらず、知らせる", () => {
  const code = { "app/src-tauri/src/will/kinds.rs": '    Kind {\n        id: "a",\n        title: "欄の名前が変わった",\n    },\n', "app/src-tauri/src/will/episodes.rs": "    Episode {\n        no: one(,\n    },\n", "app/src-tauri/src/will/mood.rs": "const STIR: [(f64, f64); 1] = [(oops, 1)];\n" };
  const { data, gaps } = brainOf((p) => code[p] ?? null);
  assert.deepEqual([data.kinds, data.episodes, data.broken], [[], [], true]);
  for (const k of ["kinds", "episodes", "STIR"]) assert.ok(gaps.some((g) => g.what.includes(k)), k);
});

/** 画面の計算。元の Rust の式から手で出した答えと比べる */
const brainJs = readFileSync(new URL("../../repo-zukan/brain.js", import.meta.url), "utf8");
test("ネムの脳：画面の計算が、Rust の答えと同じ", () => {
  const D = { ...written(), nums: { persona: { HALVES: [30, 12, 60, 40, 2, 10, 90, 25], INITIAL: [] }, mood: { STIR: [[0, 0.2], [3, 0.1], [6, -0.2], [11, -0.2], [16, 0], [21, 0.2], [24, 0.2]] } }, episodes: [] };
  const { feelNext, feelPass, talkNext, home, toneOf } = runInNewContext(`${brainJs}\nmakeBrain`, {})(null, D, () => {}).calc, near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} と ${b}`), zero = { feel: Array(8).fill(0), joy: 0 };
  near(feelNext(zero, "praise").joy, 0.036); // 0.18 × 0.2。0.03 以上なので「なんとなく機嫌がいい」が渡る
  const solved = feelNext(zero, "solved"); near(solved.joy, 0.18 * 0.65 + 0.12 * 0.8); near(feelPass(solved, 30).feel[0], 0.325); near(feelPass(solved, 1440).feel[0], 0); near(feelPass(solved, 1080).joy, 0.1065);
  near(home(13.5), -0.1); assert.deepEqual([toneOf(0.3, 0.1, 12), toneOf(0.3, 0, 12), toneOf(-0.3, 0, 12), toneOf(0, -0.1, 8), toneOf(0, 0, 12)], ["Happy", "Calm", "Low", "Dull", "Usual"]);
  // 答えてもらったことは、あとの「まだ」や無言で戻らない
  assert.deepEqual([["Waiting", "how"], ["Waiting", "other"], ["Waiting", "later"], ["Later", "out"], ["Yes", "later"], ["Yes", "out"], ["Refused", "none"], ["Later", "how"]].map(([s, k]) => talkNext(s, k)), ["Partly", "Waiting", "Later", "Open", "Yes", "Yes", "Refused", "Later"]);
});

test("brain.js が使う数は、消えたら知らせる一覧（uses）に入っている", () => {
  const { uses } = written();
  for (const [, k, n] of brainJs.matchAll(/\bN\.(\w+)\.([A-Z]\w*)/g)) assert.ok(uses[k]?.includes(n), `${k} の ${n} を brain.json の uses に足す`);
});

test("公開用の図鑑は、非公開のリポジトリの名前だけを残す", () => {
  const repo = (key, visibility, word) => ({
    key, repo: `o/${key}`, visibility, parent: key === "home", about: `${word}の説明`, head: "abc", url: `https://github.com/o/${key}`, files: 1, uses: { [`${word}.md`]: [] }, days: [0, 3], firstDay: "2026-12-01", known: true, shared: 0, behind: 0, addedLater: "あとから",
    areas: [{ key: "a", name: `${word}の領域`, files: 1, addedLater: "あとから", leaves: [{ path: "", names: [`${word}.md`] }], system: { about: "", nodes: {}, grid: [], parts: [{ name: `${word}の部品`, addedLater: "あとから", items: [{ path: `${word}.md` }] }], edges: [] } }],
    commits: [{ at: "", title: `${word}のコミット` }], issues: [{ n: 1, title: `${word}の Issue`, url: "" }], pulls: [], merged: [{ n: 2, title: `${word}の PR`, url: "" }],
  });
  const edge = (from, to, label = "ひみつの用事") => ({ from, to, kind: "work", label, proof: ["home", "ひみつ.md", "ひみつ"], ok: true });
  const data = {
    builtAt: "2026-12-29T00:00:00Z", kinds: { work: { name: "中身", note: "受け渡し" } }, gaps: [{ what: "ひみつがない", where: "home" }], brain: { repo: "app", about: "脳", design: "https://example.com/ひみつ", addedLater: "あとから" },
    repos: [repo("home", "private", "ひみつ"), repo("app", "public", "みせる"), repo("other", "private", "ひみつ")],
    relations: { all: { nodes: { cal: { name: "ひみつの予定" } }, wide: { home: [0, 0], app: [1, 1], cal: [0, 1] }, narrow: {}, edges: [edge("home", "app"), edge("home", "other"), edge("cal", "home")] }, home: { nodes: {}, grid: [], edges: [edge("a", "a")] }, app: { nodes: {}, grid: [], edges: [edge("a", "a", "みせる用事")] } },
  };
  const out = publicOf(data), text = JSON.stringify(out);
  assert.ok(!/ひみつ|あとから/.test(text), text);
  assert.deepEqual(leaks(data, out), []);
  assert.deepEqual(out.repos.map((r) => [r.key, r.files, r.issues.length]), [["home", 0, 0], ["app", 1, 1], ["other", 0, 0]]);
  assert.deepEqual(out.relations.all.edges.map((e) => [e.from, e.to, e.label]), [["home", "app", "中身"]]);
  assert.deepEqual(Object.keys(out.relations), ["all", "app"]);
  // 作り方を間違えて残ったときに、書く前に気づける
  for (const left of ["ひみつ.md", "ひみつの Issue", "ひみつの領域", "ひみつの部品", "ひみつの用事"]) assert.deepEqual(leaks(data, { ...out, left }), [left]);
});
