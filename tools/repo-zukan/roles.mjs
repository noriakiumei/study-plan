// ファイルの中身から、図鑑に出す「役割」と「どのファイルを使っているか」を読み取る。GitHub にもファイルにも触れない。
// - 役割：ファイルのはじめの説明（コメント・見出し・description）をそのまま使う。書かれていなければ、作らずに空にする
// - 使っている先：import・use・mod と、画面（TypeScript）からアプリ本体（Rust）への命令（invoke）
import { posix } from "node:path";

const clean = (s) => s.replace(/<!--.*?-->/g, "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/\*\*|`/g, "").replace(/\s+/g, " ").trim();
const CODE = /^\s*$|^\s*(import|use|mod|pub use|pub mod|from|package)\b|^#(!|\[)|^\s*\/\/\s*(@|eslint|prettier|#)|^export (\*|\{).* from |^["']use strict/;

/** はじめの説明の行を集める。前にあってよいのは、空行と読み込み（import など）だけ */
function comment(lines, marks) {
  let i = 0, open = false;
  for (; i < lines.length; i++) {
    const l = lines[i];
    if (open) { if (/[;)]\s*$/.test(l) || /^\s*\}.*from/.test(l)) open = false; continue; }
    if (marks.some((m) => m.test(l))) break;
    if (!CODE.test(l)) return [];
    if (/^\s*(import|use|pub use|export|from)\b/.test(l) && /[{(,]\s*$/.test(l)) open = true;
  }
  const out = [];
  for (const mark = marks.find((m) => m.test(lines[i] ?? "")); mark && mark.test(lines[i] ?? ""); i++) out.push(lines[i].replace(mark, ""));
  return out;
}
/** 説明の行から、はじめの段落だけを取り出す */
function paragraph(lines) {
  const out = [];
  for (const l of lines.map((x) => x.trim())) { if (out.length && (!l || /^([-*・]|\d+\.|使い方[：:]|[-=]{4,})/.test(l))) break; if (l && !/^[-=]{4,}$/.test(l)) out.push(l); }
  // 日本語どうしの行の折り返しには、空白を入れない
  return clean(out.reduce((a, b) => a + (/[ -~]$/.test(a) && /^[ -~]/.test(b) ? " " : "") + b, ""));
}
const between = (text, open, close) => { const a = text.indexOf(open), b = text.indexOf(close, a + open.length); return a < 0 || b < 0 ? [] : text.slice(a + open.length, b).split("\n").map((l) => l.replace(/^\s*\*? ?/, "")); };

/** ファイルに書いてある説明。なければ "" */
export function describe(path, raw) {
  const text = raw.replace(/^\ufeff/, "").replace(/\r/g, ""), lines = text.split("\n"), ext = /\.(\w+)$/.exec(path)?.[1]?.toLowerCase() ?? "";
  if (ext === "md") {
    const head = /^---\n([\s\S]*?)\n---/.exec(text), said = head && /^description:\s*(.+)$/m.exec(head[1])?.[1];
    // 題（# 1 つ）だけを使う。途中の見出しは、ファイルの説明ではない
    const [, deep, title] = /^(#+)\s+(.+)$/m.exec(text) ?? [];
    return clean(said ?? (deep === "#" ? title : "")).replace(/^["']|["']$/g, "");
  }
  if (ext === "json") {
    try { const j = JSON.parse(text), s = j.description ?? j.title ?? j.about ?? j.note; return typeof s === "string" ? clean(s) : ""; } catch { return ""; }
  }
  if (ext === "html") return clean(/<title>([^<]+)<\/title>/i.exec(text)?.[1] ?? "");
  if (ext === "py") return paragraph(/^(#.*\n|\s*\n)*"""/.test(text) ? between(text, '"""', '"""') : comment(lines, [/^#(?!!) ?/]));
  if (ext === "sql") return paragraph(comment(lines, [/^-- ?/]));
  if (["yml", "yaml", "toml", "sh", "ps1", "gitignore"].includes(ext)) return paragraph(comment(lines, [/^#(?!!) ?/])) || clean(/^description:\s*(.+)$/m.exec(text)?.[1] ?? "");
  if (ext === "nsh") return paragraph(comment(lines, [/^; ?/]));
  if (ext === "css") return /^\s*\/\*/.test(text) ? paragraph(between(text, "/*", "*/")) : "";
  if (ext === "rs") return paragraph(comment(lines, [/^\/\/!(?: |$)/]));
  if (/^[cm]?[jt]sx?$/.test(ext)) {
    const said = paragraph(comment(lines, [/^\/\/(?!\/) ?/]).map((l) => l.replace(/^-{3,}\s*|\s*-{3,}$/g, "")));
    // /** */ は、すぐ下の関数の説明のことが多い。ファイルの説明と見なすのは、あとに空行があるときだけ
    return said || (/^\/\*\*[\s\S]*?\*\/\n\s*\n/.test(text) ? paragraph(between(text, "/**", "*/")) : "");
  }
  return "";
}

/** 図の中に出す 1 文。Issue・決定の番号のかっこは落とす */
export function short(text) {
  const s = text.replace(/[（(][^（）()]*(#\d+|改善の切り替え|から使う|決定 ?\d+|監査|INF-\d+|\d+\/\d+)[^（）()]*[）)]/g, "").trim();
  let deep = 0;
  // かっこの中の「。」では切らない
  for (let i = 0; i < s.length; i++) { if (/[（(「]/.test(s[i])) deep++; else if (/[）)」]/.test(s[i])) deep = Math.max(deep - 1, 0); else if (!deep && i && (s[i] === "。" || /^\. [A-Z]/.test(s.slice(i, i + 3)))) return s.slice(0, i); }
  return s;
}

const bare = (text) => text.replace(/^\s*\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
/** Rust の crate の根元（src/）。Cargo.toml の隣の src を探す */
const crateOf = (path, has) => { for (let d = posix.dirname(path); d !== "."; d = posix.dirname(d)) if (has(`${d}/Cargo.toml`)) return `${d}/src`; return null; };

/** そのファイルが使っているファイル。texts は { ファイル: 中身 } の Map */
export function usesOf(texts) {
  const has = (f) => texts.has(f), handlers = new Map(), out = new Map();
  for (const [f, t] of texts) if (f.endsWith(".rs")) for (const m of bare(t).matchAll(/#\[tauri::command[^\]]*\]\s*(?:#\[[^\]]*\]\s*)*(?:pub(?:\([^)]*\))?\s+)?(?:async\s+)?fn\s+(\w+)/g)) handlers.set(m[1], [...(handlers.get(m[1]) ?? []), f]);
  // Cargo.toml の名前 → その部品の入口
  const crates = new Map([...texts].filter(([f]) => f.endsWith("Cargo.toml")).map(([f, t]) => [/^name = "([^"]+)"/m.exec(t)?.[1].replaceAll("-", "_"), `${posix.dirname(f)}/src/lib.rs`]));
  for (const [f, raw] of texts) {
    const t = bare(raw), hit = new Set(), add = (g) => { if (g && g !== f && has(g)) hit.add(g); return has(g); }, dir = posix.dirname(f);
    if (/\.[cm]?[jt]sx?$|\.html$/.test(f)) {
      // HTML の「/src/main.ts」は、package.json のあるフォルダから数える（Vite の書き方）
      if (f.endsWith(".html")) { let root = dir; while (root !== "." && !has(`${root}/package.json`)) root = posix.dirname(root); for (const m of t.matchAll(/\b(?:src|href)=["'](\/?)([^"'?#:]+)["'?#]/g)) add(posix.join(m[1] ? root : dir, m[2])); }
      for (const m of t.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)["'](\.{1,2}\/[^"'?]+)[^"']*["']/g)) { const at = posix.join(dir, m[1]); [at, `${at}.ts`, `${at}.tsx`, `${at}/index.ts`, at.replace(/\.js$/, ".ts")].some(add); }
      for (const m of t.matchAll(/\binvoke\s*(?:<[^()]*>)?\(\s*["'](\w+)["']/g)) for (const g of handlers.get(m[1]) ?? []) add(g);
    } else if (f.endsWith(".rs")) {
      const root = crateOf(f, has), me = /\/(mod|lib|main)\.rs$/.test(f) ? dir : f.slice(0, -3);
      const seek = (base, names) => { let at = base, found = null; for (const n of names) { const g = [`${at}/${n}.rs`, `${at}/${n}/mod.rs`].find(has); if (!g) break; found = g; at = `${at}/${n}`; } add(found); };
      for (const m of t.matchAll(/^\s*(?:pub(?:\([^)]*\))?\s+)?mod\s+(\w+)\s*;/gm)) seek(me, [m[1]]);
      for (const m of t.matchAll(/\b(crate|super|self)::(?:\{([^;]*?)\}|((?:\w+::)*\w+)(?:::\{([^;]*?)\})?)/g)) {
        const base = m[1] === "crate" ? root : m[1] === "self" ? me : posix.dirname(me), path = m[3]?.split("::") ?? [];
        if (!base) continue;
        const inner = (m[2] ?? m[4])?.split(",").map((x) => x.trim().split(/::|\s/)[0]).filter((x) => /^[a-z]\w*$/.test(x));
        if (inner?.length) for (const n of inner) seek(base, [...path, n]); else seek(base, path);
        if (path.length && inner?.length) seek(base, path);
      }
      for (const n of new Set([...t.matchAll(/\b(\w+)::[\w{*]/g)].map((m) => m[1]))) add(crates.get(n));
    } else if (f.endsWith(".py")) for (const m of t.matchAll(/^\s*(?:from\s+\.?(\w+)\s+import|import\s+(\w+))/gm)) add(posix.join(dir, `${m[1] ?? m[2]}.py`));
    if (hit.size) out.set(f, [...hit].sort());
  }
  return out;
}
