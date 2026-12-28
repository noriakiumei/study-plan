// 親と子のリポジトリを読んで、リポジトリ図鑑（index.html）が使う data.json の中身を作る。GitHub には読むだけ。
// - ファイル・履歴：中身を除いた写し（blob:none の bare clone）を置き場所に作り、次からは差分だけを取る
// - Issue・PR・公開の範囲：gh api（REST。GraphQL の使えない場所でも動く）
// - しくみとファイルの役割：systems.json と、ファイルのはじめの説明（roles.mjs・systems.mjs）
// - つながり：relations.json に人が読める言葉で書き、1 本ずつ「根拠」の文が今もファイルにあるかを確かめる
import { brainOf, REPO as BRAIN } from "./brain.mjs";
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, realpathSync, renameSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gh, git } from "../dev/lib/sh.mjs";
import { block, channels } from "../kit/kit.mjs";
import { usesOf } from "./roles.mjs";
import { systemOf } from "./systems.mjs";

const DAY = 864e5, DAYS = 30, LEAF_MAX = 12, CHANNELS = "tools/discord/channels.json";
const here = (f) => fileURLToPath(new URL(f, import.meta.url));
const json = (f) => JSON.parse(readFileSync(here(f), "utf8"));

const KINDS = [
  ["test", /(^|\/)(tests?|evals)\/|\.test\.\w+$|(^|\/)test_[^/]+$/],
  ["doc", /\.(md|txt)$/i],
  ["asset", /\.(png|jpe?g|webp|gif|svg|ico|icns|vrma?|glb|fbx|bvh|mp3|wav|ogg|woff2?|onnx|npz|bin|mcpb)$/i],
  ["config", /\.(json|ya?ml|toml|lock)$|(^|\/)\.[^/]+$/i],
];
const TEXT = /\.(rs|[cm]?[jt]sx?|py|css|html|mdx?|jsonl?|ya?ml|toml|sql|sh|ps1|nsh|txt)$|(^|\/)\.git(ignore|attributes)$/i;
export const kindOf = (f) => KINDS.find(([, re]) => re.test(f))?.[0] ?? "code";

/** いちばん長く当てはまる領域。なければ null（図では「ほか」） */
export function areaOf(file, areas) {
  let best = null, len = 0;
  for (const a of areas) for (const p of a.paths ?? []) if (file.startsWith(p) && p.length > len) { best = a.key; len = p.length; }
  return best;
}

/** ファイルをフォルダごとの粒にまとめる。大きいフォルダは 1 段ずつ分ける */
export function leavesOf(files, depth = 1) {
  const groups = new Map();
  for (const f of files) {
    const parts = f.split("/"), key = parts.length > depth ? `${parts.slice(0, depth).join("/")}/` : `${parts.slice(0, -1).join("/")}/`.replace(/^\/$/, "");
    groups.set(key, [...(groups.get(key) ?? []), f]);
  }
  return [...groups].flatMap(([path, list]) => list.length > LEAF_MAX && path.split("/").length - 1 >= depth ? leavesOf(list, depth + 1) : [{ path, files: list }]);
}

/** git log（%x01 日時 %x02 題名、続けてファイル名）を、新しい順の [{ at, title, files }] にする */
export const parseLog = (text) => text.split("\x01").slice(1).map((block) => {
  const [head, ...files] = block.split("\n"), [at, title] = head.split("\x02");
  return { at, title, files: files.filter(Boolean) };
});

export function build({ key, repo, areas, files, commits, shared, now, texts = new Map(), systems = {}, proof = () => false }) {
  const last = new Map(), recent = new Map(), since = now - DAYS * DAY;
  for (const c of commits) for (const f of c.files) {
    if (!last.has(f)) last.set(f, c.at);
    if (Date.parse(c.at) >= since) recent.set(f, (recent.get(f) ?? 0) + 1);
  }
  const uses = usesOf(texts), info = (f) => { const text = texts.get(f); return { text, kind: kindOf(f), lines: text ? text.replace(/\n$/, "").split("\n").length : 0, at: last.get(f) ?? null, changes: recent.get(f) ?? 0, shared: shared.has(f) }; };
  const known = areas.map((a) => ({ key: a.key, name: a.name })), rest = { key: "other", name: "ほか" };
  const used = [], out = [...known, rest].map((a) => {
    const mine = files.filter((f) => (areaOf(f, areas) ?? "other") === a.key);
    const leaves = leavesOf(mine), own = systems[`${key}/${a.key}`] ?? systems[`*/${a.key}`], written = own?.same ? systems[own.same] : own;
    const { stale, unplaced, ...system } = systemOf({ files: mine, leaves, written, info, uses, proof: (path, words) => proof(path, words) });
    if (own) used.push({ key: systems[`${key}/${a.key}`] ? `${key}/${a.key}` : `*/${a.key}`, base: own.same, stale, unplaced });
    return {
      ...a, files: mine.length, system,
      leaves: leaves.map((l) => {
        const kinds = {};
        for (const f of l.files) kinds[kindOf(f)] = (kinds[kindOf(f)] ?? 0) + 1;
        const at = l.files.map((f) => last.get(f)).filter(Boolean).sort((x, y) => Date.parse(y) - Date.parse(x))[0] ?? null;
        return { path: l.path, files: l.files.length, names: l.files.slice(0, 8).map((f) => f.slice(l.path.length)), shared: l.files.filter((f) => shared.has(f)).length, changes: l.files.reduce((n, f) => n + (recent.get(f) ?? 0), 0), at, kinds };
      }),
    };
  }).filter((a) => a.key !== "other" || a.files);
  const jst = (t) => new Date(t + 9 * 36e5).toISOString().slice(0, 10), days = Array(DAYS).fill(0), first = Date.parse(jst(now)) - (DAYS - 1) * DAY;
  for (const c of commits) { const i = Math.round((Date.parse(jst(Date.parse(c.at))) - first) / DAY); if (i >= 0 && i < DAYS) days[i]++; }
  return { key, repo, files: files.length, areas: out, uses: Object.fromEntries(uses), systemsUsed: used, days, firstDay: new Date(first).toISOString().slice(0, 10), commits: commits.slice(0, 6).map(({ at, title }) => ({ at, title })) };
}

/** systems.json と実際のファイルのずれ。何か所かで使うしくみは、どこにもないファイルだけを出す */
export function systemGaps(systems, repos) {
  const used = repos.flatMap((r) => r.systemsUsed), out = [];
  for (const key of Object.keys(systems)) {
    const direct = used.filter((u) => u.key === key), all = used.filter((u) => u.key === key || u.base === key), where = `systems.json の ${key}`;
    if (!(key.startsWith("*/") ? all : direct).length) { out.push({ what: "この領域が、もうない", where }); continue; }
    if (systems[key].same) continue;
    for (const p of all[0].stale) if (all.every((u) => u.stale.includes(p))) out.push({ what: `しくみに書いた「${p}」が、もうない`, where });
    for (const p of all[0].unplaced) out.push({ what: `しくみの部品「${p}」の置き場所がない`, where });
  }
  return out;
}

/** そこに書くと、どれかのリポジトリでコミットできてしまうか（worktree・隣のリポジトリも） */
export function insideRepo(path) {
  let dir = dirname(resolve(path));
  while (!existsSync(dir) && dirname(dir) !== dir) dir = dirname(dir);
  return git(["rev-parse", "--is-inside-work-tree"], { cwd: realpathSync(dir), quiet: true }) === "true";
}

export function openRepo(repo, dir, url = `https://github.com/${repo}`) {
  // --git-dir で名指しする。-C だと、写しが壊れているときに上のフォルダの .git を見つけてしまう
  if (existsSync(join(dir, "HEAD"))) git([`--git-dir=${dir}`, "fetch", "--quiet", "--prune", "origin", "+refs/heads/main:refs/heads/main"]);
  else {
    // 途中で止まった写しを使わないように、別の名前で作り、終わってから置く
    rmSync(`${dir}.part`, { recursive: true, force: true });
    git(["clone", "--quiet", "--bare", "--filter=blob:none", "--single-branch", "--branch", "main", url, `${dir}.part`]);
    renameSync(`${dir}.part`, dir);
  }
  const at = (args, opt) => git([`--git-dir=${dir}`, ...args], opt);
  const tree = new Map(at(["ls-tree", "-r", "main"]).split("\n").filter(Boolean).map((l) => { const [meta, path] = l.split("\t"); return [path, meta.split(" ")[2]]; }));
  /** 文字のファイルの中身をまとめて読む。1 つずつ取りに行かないよう、足りないものを先に 1 回で取る */
  const texts = () => {
    const want = [...tree].filter(([f]) => TEXT.test(f)), lost = new Set((at(["rev-list", "--objects", "--missing=print", "--no-walk", "main"]) ?? "").split("\n").filter((l) => l.startsWith("?")).map((l) => l.slice(1))), ids = [...new Set(want.map(([, id]) => id))], need = ids.filter((id) => lost.has(id));
    if (need.length) at(["fetch", "--quiet", "--no-tags", "--no-write-fetch-head", "--filter=blob:none", "--stdin", "origin"], { input: `${need.join("\n")}\n` });
    const mark = `@@${randomUUID()} `, body = new Map(ids.length ? at(["cat-file", `--batch=${mark}%(objectname)`], { input: `${ids.join("\n")}\n` }).split(mark).slice(1).map((x) => [x.slice(0, x.indexOf("\n")), x.slice(x.indexOf("\n") + 1)]) : []);
    return new Map(want.map(([f, id]) => [f, (body.get(id) ?? "").replace(/\n$/, "")]));
  };
  return { tree, texts, head: at(["rev-parse", "--short", "main"]), show: (f) => (tree.has(f) ? at(["show", `main:${f}`]) : null), log: () => parseLog(at(["log", "main", "--no-merges", "--format=%x01%cI%x02%s", "--name-only", "--no-renames"])) };
}

const pages = (path) => { const out = []; for (let page = 1; ; page++) { const got = JSON.parse(gh(["api", `${path}${path.includes("?") ? "&" : "?"}per_page=100&page=${page}`])); out.push(...got); if (got.length < 100) return out; } };
const slim = (x) => ({ n: x.number, title: x.title, url: x.html_url, at: x.merged_at ?? x.updated_at });

/** relations.json の線に、根拠が今もあるかを付ける */
export const checkEdges = (relations, show) => Object.fromEntries(Object.entries(relations).filter(([k]) => k !== "kinds").map(([scope, r]) => [scope, {
  ...r, edges: r.edges.map((e) => { const [repo, path, words] = e.proof, text = show(repo, path); return { ...e, ok: text !== null && text !== undefined && text.includes(words) }; }),
}]));

/** 子にある写しのうち、親の今の中身と違うもの（まだない・親が配るのをやめたのに残っているものも）。files は { ファイル: 中身の目印 } */
export function behindOf({ expect, parent, child, lock, blocks }) {
  const out = expect.filter((f) => child.get(f) !== parent.get(f));
  out.push(...Object.keys(lock).filter((f) => !f.includes("（") && !expect.includes(f) && f !== CHANNELS && child.has(f)));
  return [...out, ...blocks.filter(([, a, b]) => a !== b).map(([name]) => name)];
}

/** relations.json と、いまの領域の食い違い。黙って消えたり、線のない箱が出たりするのを知らせる */
export function gapsOf(relations, repos) {
  const out = [];
  for (const r of repos) {
    const rel = relations[r.key], where = `${r.key} の図`;
    if (!r.known) out.push({ what: "領域の設定（areas.json）がまだない", where: r.key });
    if (!rel || !relations.all.wide[r.key] || !relations.all.narrow[r.key]) out.push({ what: "relations.json にまだ書いていない", where: r.key });
    if (!rel) continue;
    const areas = r.areas.filter((a) => a.key !== "other").map((a) => a.key), grid = rel.grid.flat().filter(Boolean), known = [...areas, ...Object.keys(rel.nodes)];
    for (const k of new Set([...grid, ...rel.edges.flatMap((e) => [e.from, e.to])])) if (!known.includes(k)) out.push({ what: `なくなった領域「${k}」が残っている`, where });
    for (const a of r.areas) if (areas.includes(a.key) && !grid.includes(a.key)) out.push({ what: `新しい領域「${a.name}」に線がない`, where });
  }
  return out;
}

export function collect({ cache, now = Date.now(), say = () => {} }) {
  mkdirSync(cache, { recursive: true });
  const relations = json("relations.json"), systems = json("systems.json"), home = json("../kit/children.json").parent, parent = openRepo(home, join(cache, `${home.split("/")[1]}.git`));
  // 子の一覧と配るものは、手元ではなく親の main から読む
  const conf = JSON.parse(parent.show("tools/kit/children.json")), manifest = JSON.parse(parent.show("tools/kit/manifest.json"));
  const list = [{ repo: conf.parent, groups: ["tools", "base"] }, ...conf.children], open = new Map();
  for (const c of list) { say(`${c.repo} を読んでいる`); open.set(c.repo.split("/")[1], c.repo === home ? parent : openRepo(c.repo, join(cache, `${c.repo.split("/")[1]}.git`))); }
  const given = (groups) => [...parent.tree.keys()].filter((f) => !f.endsWith(".test.mjs") && groups.some((g) => manifest[g].some((p) => (p.endsWith("/") ? f.startsWith(p) : f === p))));
  // 子の受け持ちは、親の README の表（| [名前](URL) | 受け持つこと |）から
  const readme = parent.show("README.md") ?? "", roles = new Map([...readme.matchAll(/^\| \[([\w.-]+)\]\([^)]+\) \| (.+?) \|$/gm)].map((m) => [m[1], m[2]]));
  const repos = list.map((c) => {
    const key = c.repo.split("/")[1], r = open.get(key), isParent = c.repo === conf.parent;
    const expect = given(c.groups), shared = new Set(expect.filter((f) => r.tree.has(f)));
    // channels.json と AGENTS.md の「共通」の中は、子ごとに作るので、中身で比べる
    const behind = isParent ? [] : behindOf({
      expect: expect.filter((f) => f !== CHANNELS), parent: parent.tree, child: r.tree, lock: JSON.parse(r.show("tools/kit/kit.lock.json") ?? "{}").files ?? {},
      blocks: [[CHANNELS, r.show(CHANNELS), channels(conf.guild, c.discord).trimEnd()], ...(c.groups.includes("base") ? [["AGENTS.md（共通）", block(`${r.show("AGENTS.md")}\n`)?.text.trimEnd(), parent.show("tools/kit/AGENTS.common.md")]] : [])],
    }), areas = r.show("tools/dev/areas.json");
    const about = isParent ? readme.split("\n").slice(1).find((l) => /^[^#\s<|!-]/.test(l)) ?? "" : roles.get(key) ?? "";
    const texts = r.texts(), proof = (path, words) => !!texts.get(path)?.includes(words);
    const meta = JSON.parse(gh(["api", `repos/${c.repo}`])), issues = pages(`repos/${c.repo}/issues?state=open`), closed = JSON.parse(gh(["api", `repos/${c.repo}/pulls?state=closed&sort=updated&direction=desc&per_page=30`]));
    return {
      ...build({ key, repo: c.repo, areas: areas ? JSON.parse(areas).areas : [], files: [...r.tree.keys()], commits: r.log(), shared, now, texts, systems, proof }),
      parent: isParent, known: !!areas, about, head: r.head, visibility: meta.visibility, url: meta.html_url, shared: shared.size, behind: behind.length,
      issues: issues.filter((x) => !x.pull_request).map((x) => ({ ...slim(x), labels: x.labels.map((l) => l.name) })), pulls: issues.filter((x) => x.pull_request).map(slim),
      merged: closed.filter((x) => x.merged_at).map(slim).sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 5),
    };
  });
  const lab = open.get(BRAIN), brain = lab && brainOf((path) => lab.show(path)); // ネムの脳の図は NEMU-Lab のコードから
  return { builtAt: new Date(now).toISOString(), kinds: relations.kinds, repos, brain: brain ? { ...brain.data, repo: BRAIN, url: repos.find((r) => r.key === BRAIN).url } : null, gaps: [...gapsOf(relations, repos), ...systemGaps(systems, repos), ...(brain?.gaps ?? [])], relations: checkEdges(relations, (repo, path) => open.get(repo)?.show(path)) };
}
