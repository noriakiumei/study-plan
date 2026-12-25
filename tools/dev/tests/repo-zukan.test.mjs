// リポジトリ図鑑のデータ作り。GitHub には触れない
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { areaOf, behindOf, build, checkEdges, gapsOf, kindOf, leavesOf, parseLog } from "../../repo-zukan/collect.mjs";
import { handler } from "../../repo-zukan/serve.mjs";

const relations = JSON.parse(readFileSync(new URL("../../repo-zukan/relations.json", import.meta.url), "utf8"));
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
    for (const e of r.edges) { assert.ok(relations.kinds[e.kind], `${scope}：${e.kind}`); for (const k of [e.from, e.to]) assert.ok(known.includes(k), `${scope}：${k} の置き場所がない`); assert.equal(e.proof.length, 3); }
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

test("この PC に出すページは、図とデータだけを返す", async () => {
  const get = handler(() => "{}"), at = (p) => get(new URL(p, "http://localhost"));
  assert.match((await at("/")).body.toString(), /リポジトリ図鑑/);
  assert.equal((await at("/data.json")).body, "{}");
  assert.equal(await at("/collect.mjs"), null);
});
