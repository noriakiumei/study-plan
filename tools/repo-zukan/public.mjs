// だれでも見られるページ（GitHub Pages）に置くリポジトリ図鑑を作る。
// 公開のリポジトリだけ中身を残し、非公開のリポジトリは名前だけにする。残すものを 1 つずつ書くので、あとで data.json に項目が増えても、黙って出ていかない。
// 使い方：node tools/repo-zukan/public.mjs <出力先のフォルダ> [写しの置き場所]
import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { collect } from "./collect.mjs";

const pick = (from, keys) => Object.fromEntries(keys.map((k) => [k, from[k]]));
const OPEN = ["key", "repo", "files", "areas", "uses", "days", "firstDay", "parent", "known", "behind", "about", "visibility", "url", "shared", "issues", "pulls", "merged"];

const closedRepo = (r) => ({
  ...pick(r, ["key", "repo", "parent", "firstDay", "url"]), visibility: "private", closed: true, known: true, about: "非公開のリポジトリ。中身は載せていない。",
  files: 0, areas: [], uses: {}, days: r.days.map(() => 0), shared: 0, behind: 0, issues: [], pulls: [], merged: [],
});

export function publicOf(data) {
  const open = new Set(data.repos.filter((r) => r.visibility === "public").map((r) => r.key)), keys = new Set(data.repos.map((r) => r.key)), { all } = data.relations;
  // 非公開どうしの線は出さない。公開のリポジトリとの線も、非公開の側の用事が分からないように、種類の名前だけにする
  const outside = (e) => [e.from, e.to].filter((k) => keys.has(k)).every((k) => open.has(k));
  const edges = all.edges.filter((e) => open.has(e.from) || open.has(e.to)).map((e) => ({ from: e.from, to: e.to, kind: e.kind, label: outside(e) ? e.label : data.kinds[e.kind].name, proof: [], ok: e.ok }));
  const shown = new Set([...keys, ...edges.flatMap((e) => [e.from, e.to])]), only = (o) => Object.fromEntries(Object.entries(o).filter(([k]) => shown.has(k)));
  const brain = data.brain && open.has(data.brain.repo) ? data.brain : null;
  return {
    builtAt: data.builtAt, kinds: data.kinds, gaps: [],
    repos: data.repos.map((r) => (open.has(r.key) ? pick(r, OPEN) : closedRepo(r))),
    brain: brain && Object.fromEntries(Object.entries(brain).filter(([k]) => k !== "design")),
    relations: { all: { nodes: only(all.nodes), wide: only(all.wide), narrow: only(all.narrow), edges }, ...Object.fromEntries(Object.entries(data.relations).filter(([k]) => open.has(k))) },
  };
}

/** 非公開のリポジトリの題名・ファイルの場所が残っていれば並べる（公開のリポジトリにも同じ場所があるものは数えない） */
export function leaks(data, text) {
  const paths = (r) => r.areas.flatMap((a) => [...a.leaves.flatMap((l) => l.names.map((n) => l.path + n)), ...a.system.parts.flatMap((p) => p.items.map((i) => i.path))]);
  const open = data.repos.filter((r) => r.visibility === "public"), known = new Set(open.flatMap(paths)), words = new Set(open.flatMap((r) => [...r.issues, ...r.pulls, ...r.merged].map((x) => x.title)));
  return data.repos.filter((r) => r.visibility !== "public").flatMap((r) => [
    ...[...r.issues, ...r.pulls, ...r.merged, ...r.commits].map((x) => x.title).filter((t) => !words.has(t)), ...paths(r).filter((p) => p.includes("/") && ![...known].some((k) => k === p || (p.endsWith("/") && k.startsWith(p)))), r.about,
  ]).filter((w) => w && text.includes(JSON.stringify(w).slice(1, -1)));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [out, cache = join(tmpdir(), "repo-zukan")] = process.argv.slice(2);
  if (!out) throw new Error("出力先のフォルダを渡す");
  const data = collect({ cache: resolve(cache), say: console.log }), text = JSON.stringify(publicOf(data)), left = leaks(data, text);
  if (left.length) throw new Error(`非公開の中身が ${left.length} か所残っているので、書かずにやめた`);
  mkdirSync(out, { recursive: true });
  for (const f of ["index.html", "brain.js", "brain.css"]) copyFileSync(fileURLToPath(new URL(f, import.meta.url)), join(out, f));
  writeFileSync(join(out, "data.json"), `${text}\n`);
  writeFileSync(join(out, ".nojekyll"), "");
  console.log(`${out} に、公開用の図鑑を書いた`);
}
