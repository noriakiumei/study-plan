// data.json をファイルに書く。claude.ai の非公開のページを新しくするとき（README.md）に使う。
// 使い方：node tools/repo-zukan/build.mjs <出力先の data.json> [写しの置き場所]
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { collect, insideRepo } from "./collect.mjs";

const [out, cache = join(tmpdir(), "repo-zukan")] = process.argv.slice(2);
if (!out) throw new Error("出力先の data.json を渡す");
// 非公開のリポジトリのファイル名などが入るので、コミットできる場所には書かない
if (insideRepo(out)) throw new Error("Git のフォルダの外を出力先にする（非公開のファイル名が入る）");
const data = collect({ cache: resolve(cache), say: console.log });
const lost = [...Object.values(data.relations).flatMap((r) => r.edges), ...data.repos.flatMap((r) => r.areas.flatMap((a) => a.system.edges.map((e) => ({ ...e, proof: [`${r.key}/${a.key}`, ...(e.proof ?? [])] }))))].filter((e) => !e.ok);
mkdirSync(dirname(resolve(out)), { recursive: true });
writeFileSync(out, `${JSON.stringify(data)}\n`);
console.log(`${data.repos.length} つのリポジトリを ${out} に書いた`);
for (const g of data.gaps) console.log(`${g.where}：${g.what}`);
for (const e of lost) console.log(`根拠の文が見つからない線：${e.from} → ${e.to}（${e.proof.join("、")}）`);
