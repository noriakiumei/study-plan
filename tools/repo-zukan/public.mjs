// だれでも見られるページ（GitHub Pages）に置くリポジトリ図鑑を作る。
// 公開のリポジトリだけ中身を残し、非公開のリポジトリは名前だけにする。残すものを 1 つずつ書くので、あとで data.json に項目が増えても、黙って出ていかない。
// 使い方：node tools/repo-zukan/public.mjs <出力先のフォルダ> [写しの置き場所]
import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { collect } from "./collect.mjs";

const pick = (from, keys) => Object.fromEntries(keys.filter((k) => k in from).map((k) => [k, from[k]]));
const WORK = ["n", "title", "url", "at"], EDGE = ["from", "to", "kind", "label", "ok"];
const ITEM = ["path", "files", "role", "by", "said", "lines", "changes", "shared", "kinds", "at", "names"];
const BRAIN = ["about", "parts", "missing", "edges", "scenes", "uses", "formulas", "needs", "kinds", "ways", "lines", "episodes", "feels", "ties", "says", "nums", "broken", "repo", "url"];

const nodesOf = (nodes) => Object.fromEntries(Object.entries(nodes ?? {}).map(([k, n]) => [k, pick(n, ["name", "note", "to"])]));
const systemOf = (s) => ({
  ...pick(s, ["about", "written", "grid"]), nodes: nodesOf(s.nodes), edges: s.edges.map((e) => pick(e, [...EDGE, "proof"])),
  parts: s.parts.map((p) => ({ ...pick(p, ["key", "name", "note"]), items: p.items.map((i) => pick(i, ITEM)) })),
});
const openRepo = (r) => ({
  ...pick(r, ["key", "repo", "files", "uses", "days", "firstDay", "parent", "known", "behind", "about", "visibility", "url", "shared"]),
  issues: r.issues.map((x) => pick(x, WORK)), pulls: r.pulls.map((x) => pick(x, WORK)), merged: r.merged.map((x) => pick(x, WORK)),
  areas: r.areas.map((a) => ({ ...pick(a, ["key", "name", "files"]), system: systemOf(a.system), leaves: a.leaves.map((l) => pick(l, ["path", "files", "names", "shared", "changes", "at", "kinds"])) })),
});
const closedRepo = (r) => ({
  ...pick(r, ["key", "repo", "parent", "firstDay", "url"]), visibility: "private", closed: true, known: true, about: "非公開のリポジトリ。中身は載せていない。",
  files: 0, areas: [], uses: {}, days: r.days.map(() => 0), shared: 0, behind: 0, issues: [], pulls: [], merged: [],
});

export function publicOf(data) {
  const open = new Set(data.repos.filter((r) => r.visibility === "public").map((r) => r.key)), keys = new Set(data.repos.map((r) => r.key)), { all } = data.relations;
  // 非公開どうしの線は出さない。公開のリポジトリとの線も、非公開の側の用事が分からないように、種類の名前だけにする
  const outside = (e) => [e.from, e.to].filter((k) => keys.has(k)).every((k) => open.has(k));
  const edges = all.edges.filter((e) => open.has(e.from) || open.has(e.to)).map((e) => ({ ...pick(e, EDGE), label: outside(e) ? e.label : data.kinds[e.kind].name, proof: [] }));
  const shown = new Set([...keys, ...edges.flatMap((e) => [e.from, e.to])]), only = (o) => Object.fromEntries(Object.entries(o).filter(([k]) => shown.has(k)));
  // 根拠は、公開のリポジトリのファイルを指すときだけ残す
  const inside = (r) => ({ grid: r.grid, nodes: nodesOf(r.nodes), edges: r.edges.map((e) => ({ ...pick(e, EDGE), proof: open.has(e.proof?.[0]) ? e.proof : [] })) });
  return {
    builtAt: data.builtAt, kinds: data.kinds, gaps: [], repos: data.repos.map((r) => (open.has(r.key) ? openRepo(r) : closedRepo(r))),
    brain: data.brain && open.has(data.brain.repo) ? pick(data.brain, BRAIN) : null,
    relations: { all: { nodes: nodesOf(only(all.nodes)), wide: only(all.wide), narrow: only(all.narrow), edges }, ...Object.fromEntries(Object.entries(data.relations).filter(([k]) => open.has(k)).map(([k, r]) => [k, inside(r)])) },
  };
}

/** 中にあることばを全部（項目の名前も。uses はファイルの場所が項目の名前になっている） */
const words = (x, out = new Set()) => {
  if (typeof x === "string") out.add(x);
  else if (x && typeof x === "object") for (const [k, v] of Object.entries(x)) { if (!Array.isArray(x)) out.add(k); words(v, out); }
  return out;
};

/** 非公開のリポジトリにしかないことばが、出すものに残っていれば並べる */
export function leaks(data, out) {
  const isOpen = (r) => r.visibility === "public", keys = data.repos.map((r) => r.key), closed = data.repos.filter((r) => !isOpen(r)), hidden = new Set(closed.map((r) => r.key));
  const secret = words([closed, closed.map((r) => data.relations[r.key]), data.relations.all.edges.filter((e) => hidden.has(e.from) || hidden.has(e.to))]);
  const fine = words([EDGE, "proof", data.repos.filter(isOpen), keys.filter((k) => !hidden.has(k)).map((k) => ({ ...data.relations[k], edges: [] })), data.kinds, data.relations.all.nodes, data.brain, closed.map(closedRepo), publicOf({ ...data, repos: [], brain: null, relations: { all: { nodes: {}, wide: {}, narrow: {}, edges: [] } } })]);
  return [...words(out)].filter((w) => secret.has(w) && !fine.has(w) && !/^[\d:T+Z.-]*$/.test(w));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [out, cache = join(tmpdir(), "repo-zukan")] = process.argv.slice(2);
  if (!out) throw new Error("出力先のフォルダを渡す");
  const data = collect({ cache: resolve(cache), say: console.log }), page = publicOf(data), left = leaks(data, page);
  if (left.length) throw new Error(`非公開の中身が ${left.length} か所残っているので、書かずにやめた`);
  mkdirSync(out, { recursive: true });
  for (const f of ["index.html", "brain.js", "brain.css"]) copyFileSync(fileURLToPath(new URL(f, import.meta.url)), join(out, f));
  writeFileSync(join(out, "data.json"), `${JSON.stringify(page)}\n`);
  writeFileSync(join(out, ".nojekyll"), "");
  console.log(`${out} に、公開用の図鑑を書いた`);
}
