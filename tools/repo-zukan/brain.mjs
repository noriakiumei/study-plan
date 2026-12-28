// ネムの脳のデータ作り。NEMU-Lab の Rust のコードから、数・一覧・昔の話を読み取る（画面に同じ数を書き写さないため）。
// 手で書いた説明（brain.json）には、根拠になるコードの文を付け、文がなくなったら知らせる。
import { readFileSync } from "node:fs";

export const REPO = "NEMU-Lab", ROOT = "app/src-tauri/src/";
export const written = () => JSON.parse(readFileSync(new URL("brain.json", import.meta.url), "utf8"));
const NEEDS = ["Sleep", "Hunger", "Thrill", "Gacha", "Approval", "Make", "Body", "Company", "Curiosity", "Quiet"];
/** 数を読むファイル。画面では N.past.GAP のように使う */
const PERSON = "app/src-tauri/experience/src/personality.rs";
const NUMS = { persona: PERSON, core: "will/core.rs", past: "will/past.rs", mood: "will/mood.rs", hidden: "will/hidden.rs", grow: "will/grow.rs", gate: "hear/gate.rs", pause: "hear/pause.rs", talk: "talk/mod.rs", recall: "memory/recall.rs", search: "memory/search.rs" };

/** Rust の `&[A(1, "x"), B]` を、[["A", 1, "x"], ["B"]] にする。注は先に消す */
export function literal(text) {
  const words = [], bare = text.replace(/"((?:[^"\\]|\\.)*)"/g, (s) => `\u0001${words.push(s) - 1}\u0001`).replace(/\/\/.*$/gm, "");
  const body = bare.replace(/&(?=\[)/g, "").replace(/\b([A-Z]\w*)\s*\(/g, "[\u0002$1\u0002,").replace(/\)/g, "]").replace(/\(/g, "[").replace(/(?<!\u0002)\b([A-Z]\w*)\b(?!\u0002)/g, "[\u0002$1\u0002]");
  return JSON.parse(body.replace(/\b(\d+)\.(?!\d)/g, "$1.0").replace(/,(\s*\])/g, "$1").replace(/\u0002/g, '"').replace(/\u0001(\d+)\u0001/g, (_, i) => words[i]));
}
/** `name: 値,` の値を、かっこの対応を見て取り出す */
function field(block, name) {
  const from = block.search(new RegExp(`\\b${name}:\\s`)); if (from < 0) return null;
  let i = block.indexOf(":", from) + 1, depth = 0, quoted = false; const start = i;
  for (; i < block.length; i++) { const c = block[i]; if (quoted) { if (c === "\\") i++; else if (c === '"') quoted = false; } else if (c === '"') quoted = true; else if ("([{".includes(c)) depth++; else if (")]}".includes(c)) { if (!depth) break; depth--; } else if (c === "," && !depth) break; }
  return block.slice(start, i).trim();
}
const blocks = (text, name) => text.split(new RegExp(`^    ${name} \\{`, "m")).slice(1).map((b) => b.split(/^#\[cfg\(test\)\]/m)[0]);
const value = (block, name) => { const v = field(block, name); return v === null ? null : literal(v); };

/** 1 つの数と、数の並び（`[f64; 8]`・`[(f64, f64); 7]`） */
export const numbers = (all, text = all.split(/^#\[cfg\(test\)\]/m)[0]) => Object.fromEntries([...text.matchAll(/^\s*(?:pub )?const (\w+): \[[^\]]*f64[^\]]*\] = (\[.*?\]);/gm)].map(([, k, v]) => [k, literal(v)]).concat([...text.matchAll(/^\s*(?:pub )?const (\w+): (?:f64|f32|i64|u32|usize) = (-?[\d_.]+)(?: \* ([\d_.]+))?;/gm)].map(([, k, a, b]) => [k, +(Number(a.replaceAll("_", "")) * Number((b ?? "1").replaceAll("_", ""))).toPrecision(12)])));
export const kindsOf = (text) => blocks(text, "Kind").map((b) => ({
  id: /^"/.test(field(b, "id")) ? value(b, "id") : text.match(new RegExp(`const ${field(b, "id")}: &str = "(.+?)"`))?.[1], name: value(b, "name"), eases: value(b, "eases").map(([[n], x]) => [NEEDS.indexOf(n), x]), effort: value(b, "effort"),
  big: field(b, "big") === "true", lively: field(b, "lively") === "true", pose: field(b, "pose").replace("Pose::", ""), no: field(b, "act") === "Act::NotYet", say: ["maybe", "want", "go"].map((k) => value(b, k)),
}));
export const waysOf = (text) => [...text.matchAll(/^    Way \{ when: When::(\w+(?:\(\w+\))?), name: \("(.+?)", "(.+?)"\), because: "(.*?)", tilt: &\[(.*?)\] \},/gm)].map(([, when, a, b, because, tilt]) => ({ when, a, b, because, tilt: Object.fromEntries(literal(`&[${tilt}]`)) }));
/** 気分ごとの言い方：[意思, 気分, 強さ, ことば] */
export const linesOf = (text) => [...text.matchAll(/^    \("([\w-]+)", (\w+), (\w+), "(.+?)"\),/gm)].map((m) => m.slice(1));
/** 昔の話。中身（tell）は持ち出さず、呼び名・残り方・きっかけ・傾き・つぶやきだけ */
export const episodesOf = (text) => blocks(text, "Episode").map((b) => ({ no: value(b, "no"), kept: field(b, "kept"), about: value(b, "about"), cues: value(b, "cues"), tilt: value(b, "tilt"), lines: value(b, "lines") }));
export const needsOf = (text) => [...text.matchAll(/NeedInfo \{ need: Need::(\w+), id: "\w+", name: "(.+?)", why: "(.+?)", back: ([\d.]+) \}/g)].map(([, key, name, why, back]) => ({ key, name, why, back: +back }));

/** あったことが、気分をどれだけ動かすか：[よさ, 元気] */
export const feelsOf = (text) => Object.fromEntries([...text.matchAll(/\(?"(danced|walked|cut-short|answered)", (-?[\d.]+), (-?[\d.]+), "|id: "(back)", good: ([\d.]+), stir: ([\d.]+)/g)].map((m) => [m[1] ?? m[4], [+(m[2] ?? m[5]), +(m[3] ?? m[6])]]));
/** 言われたことが、関係の軸をどれだけ動かすか：{ 名前: [[軸, 分]] } */
export const tiesOf = (text) => Object.fromEntries([...text.matchAll(/^            "(\w+)" => (?:self\.change\(.*?\)|\{\s*(?:self\.change\([^)]*\);\s*)+\}),?$/gm)].map((m) => [m[1], [...m[0].matchAll(/change\((\d), (-?[\d.]+)\)/g)].map(([, i, x]) => [+i, +x])]));

/** 画面に渡すひとまとまり。`show(path)` はファイルの中身（なければ null） */
export function brainOf(show, brain = written()) {
  const gaps = [], where = "ネムの脳（brain.json）", src = (f) => show(ROOT + f) ?? "";
  const full = (f) => (f.startsWith("app/") ? f : ROOT + f);
  for (const p of Object.values(brain.parts)) {
    for (const f of p.files ?? []) if (show(full(f)) == null) gaps.push({ what: `「${p.name}」のファイル ${f} が、もうない`, where });
    for (const s of p.steps ?? []) { s.ok = !s.file || !!show(full(s.file))?.includes(s.proof); if (!s.ok) gaps.push({ what: `「${p.name}」の「${s.title}」の根拠が見つからない`, where }); }
  }
  // 書き方が大きく変わって読めなくても、図鑑のほかの所は出せるように、空にして知らせる
  const tryRead = (of, text, empty) => { try { return of(text); } catch { return empty; } };
  const read = { needs: tryRead(needsOf, src("will/core.rs"), []), kinds: tryRead(kindsOf, src("will/kinds.rs"), []), ways: tryRead(waysOf, src("will/ways.rs"), []), lines: tryRead(linesOf, src("will/ways.rs"), []), episodes: tryRead(episodesOf, src("will/episodes.rs"), []) };
  const feels = tryRead(feelsOf, src("will/core.rs"), {}), ties = tryRead(tiesOf, show(PERSON) ?? "", {}), says = tryRead((t) => literal(t.match(/const TIES: .*?= (\[[\s\S]*?\]);/)[1].replace(/\(/g, "[").replace(/\)/g, "]")), src("persona/mod.rs"), []);
  for (const [k, v] of Object.entries(read)) if (!v.length) gaps.push({ what: `コードから ${k} を読み取れない（書き方が変わった）`, where: "brain.mjs" });
  const nums = Object.fromEntries(Object.entries(NUMS).map(([k, f]) => [k, tryRead(numbers, show(full(f)) ?? "", {})]));
  for (const [k, re] of [["START", /Kept::Clear \| Kept::Mistaken => (-[\d.]+)/], ["PATCHY", /Kept::Patchy => (-[\d.]+)/]]) { const hit = src("will/past.rs").match(re); if (hit) nums.past[k] = +hit[1]; }
  if (["danced", "walked", "cut-short", "back"].some((k) => !feels[k]) || !ties.pair || says.length !== 8) gaps.push({ what: "コードから、気分と関係の動く分を読み取れない", where: "brain.mjs" });
  for (const [f, words] of brain.formulas) if (!show(full(f))?.includes(words)) gaps.push({ what: `画面の数か計算のもと「${words}」が ${f} にない。brain.json の文か brain.js の式も直す`, where: "brain.mjs" });
  for (const [k, list] of Object.entries(brain.uses)) for (const n of list) if (nums[k]?.[n] === undefined) gaps.push({ what: `コードから ${NUMS[k]} の ${n} を読み取れない`, where: "brain.mjs" });
  return { data: { ...brain, ...read, feels, ties, says, nums, broken: gaps.some((g) => g.where === "brain.mjs") }, gaps };
}
