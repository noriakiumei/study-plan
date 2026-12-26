// 領域の中のしくみを作る。systems.json に人が読める言葉で書いた「部品と流れ」に、いまのファイルを割り当てる。
// 書いていない領域は、フォルダを部品と見なし、実際の読み込み（import など）から線を引く。GitHub にもファイルにも触れない。
import { short, describe } from "./roles.mjs";

const BUNCH = 6;
/** どのリポジトリでも同じ役目の、決まった名前のファイル */
const NAMES = { ".gitignore": "Git に入れないものの一覧", ".gitattributes": "Git でのファイルの扱い方", ".gitkeep": "空のフォルダを残すための印", "Cargo.toml": "Rust の部品と版の設定", "Cargo.lock": "Rust の部品の版の控え", "package.json": "使う道具と、動かすコマンド", "package-lock.json": "使う道具の版の控え", "tsconfig.json": "TypeScript の設定", "README.md": "このフォルダの説明" };
const KIND = { asset: "画像・音・3D のデータ" };
const dirOf = (f) => f.slice(0, f.lastIndexOf("/") + 1);

/** "a/{b,c}.rs"・"a/*.ts"・"a/"・"a/b.rs" を、[どれだけ細かい指定か, 当たるか] にする */
export function pattern(p) {
  if (p.endsWith("/") && !/[{*]/.test(p)) return { rank: p.length, test: (f) => f.startsWith(p) };
  const list = p.replace(/[.+^$()|[\]\\]/g, "\\$&").replace(/\{([^}]*)\}/g, (_, x) => `(?:${x.replaceAll(",", "|")})`).replaceAll("*", "[^/]*"), re = new RegExp(`^${list}${p.endsWith("/") ? "" : "$"}`);
  return { rank: p.length + (p.includes("*") ? 1e3 : p.endsWith("/") ? 0 : 1e4), test: (f) => re.test(f) };
}
/** "a/{b,c}.rs" を ["a/b.rs", "a/c.rs"] に開く。1 つだけなくなっても気づけるように */
export const spread = (p) => { const m = /^(.*?)\{([^}]*)\}(.*)$/.exec(p); return m ? m[2].split(",").flatMap((x) => spread(m[1] + x + m[3])) : [p]; };
/** ファイル → 部品のキー。いちばん細かい指定が勝つ。どれにも当たらなければ null */
export function sorter(parts) {
  const all = Object.entries(parts).flatMap(([key, p]) => p.files.map((f) => ({ key, ...pattern(f) }))).sort((a, b) => b.rank - a.rank);
  return (f) => all.find((x) => x.test(f))?.key ?? null;
}

/** 1 つの部品のファイルを、図に出す行にする。同じフォルダのデータや画像は、1 行にまとめる */
export function rows(files, { roles = {}, info }) {
  const folders = Object.keys(roles).filter((r) => r.endsWith("/")).sort((a, b) => b.length - a.length), groups = new Map();
  const own = (f) => roles[f] ?? null, said = (f) => describe(f, info(f).text ?? "");
  for (const f of files) {
    const dir = own(f) ? null : folders.find((d) => f.startsWith(d));
    const key = dir ?? f; groups.set(key, [...(groups.get(key) ?? []), f]);
  }
  // 説明のないデータ（画像・JSON など）が同じフォルダに多いときも、まとめる
  const loose = new Map();
  for (const [k, l] of groups) if (l.length === 1 && l[0] === k && !own(k) && dirOf(k) && info(k).kind !== "code") loose.set(dirOf(k), [...(loose.get(dirOf(k)) ?? []), k]);
  for (const [d, l] of loose) if (l.length >= BUNCH && l.filter(said).length * 2 < l.length) { for (const f of l) groups.delete(f); groups.set(d, l); }
  // 入口になるファイルを先に、設定や画像はあとに並べる
  const rank = ([path, l]) => (/\/(mod|lib|main|index)\.\w+$|^(README|AGENTS|DESIGN)\.md$/.test(path) ? 0 : 1) + ({ config: 4, asset: 5, test: 2 }[info(l[0]).kind] ?? 0) + (NAMES[path.slice(dirOf(path).length)] ? 3 : 0);
  return [...groups].sort((a, b) => rank(a) - rank(b)).map(([path, l]) => {
    const all = l.map(info), one = path === l[0], text = one ? said(path) : "", common = one ? (text ? "" : NAMES[path.slice(dirOf(path).length)]) || KIND[info(path).kind] || "" : all.every((x) => x.kind === "asset") ? KIND.asset : "", role = roles[path] || common || short(text);
    const kinds = {}; for (const x of all) kinds[x.kind] = (kinds[x.kind] ?? 0) + 1;
    return {
      path, files: l.length, role, by: roles[path] || common ? "hand" : role ? "file" : "none", ...(text && text !== role ? { said: text.length > 300 ? `${text.slice(0, 300)}…` : text } : {}), ...(one ? {} : { names: l.map((f) => f.slice(path.length)) }),
      lines: all.reduce((n, x) => n + x.lines, 0), changes: all.reduce((n, x) => n + x.changes, 0), shared: all.filter((x) => x.shared).length, kinds,
      at: all.map((x) => x.at).filter(Boolean).sort((a, b) => Date.parse(b) - Date.parse(a))[0] ?? null,
    };
  });
}

/** 領域 1 つのしくみ。written は systems.json の中身（なければフォルダから作る） */
export function systemOf({ files, leaves, written, info, uses, proof }) {
  const parts = written?.parts ?? Object.fromEntries(leaves.map((l, i) => [`f${i}`, { name: l.path || "直下のファイル", note: "", list: new Set(l.files) }]));
  const pick = written ? sorter(parts) : (f) => Object.entries(parts).find(([, p]) => p.list.has(f))?.[0], mine = new Map(), order = written?.grid.flat() ?? [];
  for (const f of files) { const k = pick(f) ?? "rest"; mine.set(k, [...(mine.get(k) ?? []), f]); }
  const make = (key, p) => ({ key, name: p.name, note: p.note, items: rows(mine.get(key), { roles: written?.roles, info }) });
  const out = Object.entries(parts).filter(([k]) => mine.has(k)).map(([k, p]) => make(k, p));
  if (mine.has("rest")) out.push(make("rest", { name: "まだ分けていないファイル", note: "新しく増えたもの。systems.json に足す" }));
  // 書いた線は、両はしがあるものだけ。書いていない領域は、読み込みの数を線にする
  const has = (k) => mine.has(k) || !!written?.nodes[k];
  let edges = (written?.edges ?? []).filter((e) => has(e.from) && has(e.to)).map((e) => ({ ...e, ok: proof(...e.proof) }));
  if (!written) {
    const at = new Map([...mine].flatMap(([k, l]) => l.map((f) => [f, k]))), n = new Map();
    for (const f of files) for (const g of uses.get(f) ?? []) if (at.has(g) && at.get(g) !== at.get(f)) { const k = `${at.get(f)}|${at.get(g)}`; n.set(k, (n.get(k) ?? 0) + 1); }
    edges = [...n].map(([k, c]) => ({ from: k.split("|")[0], to: k.split("|")[1], kind: "work", label: `使う ${c}`, ok: true }));
  }
  const stale = written ? [...new Set(Object.values(parts).flatMap((p) => p.files).concat(Object.keys(written.roles ?? {})).flatMap(spread))].filter((p) => !files.some(pattern(p).test)) : [];
  return { about: written?.about ?? "", written: !!written, parts: out, nodes: written?.nodes ?? {}, grid: written?.grid ?? [], edges, stale, unplaced: written ? out.filter((p) => p.key !== "rest" && !order.includes(p.key)).map((p) => p.key) : [] };
}
