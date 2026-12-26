import assert from "node:assert/strict";
import { test } from "node:test";
import { audit, client, permissions, pick, problems, run, show, split } from "./discord.mjs";

const G = "1", chan = (id, name, over = [], type = 0) => ({ id, name, type, permission_overwrites: over });
const list = [chan("10", "勉強計画"), chan("11", "nemu"), chan("12", "nemu", [], 2), chan("13", "研究")];
const child = { guild: G, read: ["nemu"], write: ["nemu"] }, parent = { guild: G, read: "*", write: ["勉強計画"] };

test("子は自分のチャンネルだけ、親は全部読めて「勉強計画」だけに書ける", () => {
  assert.equal(pick(child, list, "read", "").id, "11");
  assert.throws(() => pick(child, list, "read", "研究"), /読めるチャンネルではない/);
  assert.throws(() => pick(child, list, "write", "勉強計画"), /書けるチャンネルではない/);
  assert.equal(pick(parent, list, "read", "#研究").id, "13");
  assert.equal(pick(parent, list, "write", "").id, "10");
  assert.throws(() => pick(parent, list, "write", "nemu"), /書けるチャンネルではない/);
  assert.throws(() => pick(parent, [...list, chan("14", "研究")], "read", "研究"), /2 つある/);
  assert.throws(() => pick({ ...child, read: ["ない"] }, list, "read", "ない"), /見つからない/);
});
test("権限の計算と、ずれの検出", () => {
  const roles = [{ id: G, permissions: String((1 << 10) | (1 << 11) | (1 << 16)) }, { id: "r", permissions: "0" }], member = { roles: ["r"], user: { id: "b" } };
  const deny = { id: "r", type: 0, allow: "0", deny: String(1 << 10) }, at = (c) => permissions({ guildId: G, roles, member, channel: c });
  assert.deepEqual(at(chan("1", "x")), { view: true, send: true, history: true, admin: false });
  assert.deepEqual(at(chan("1", "x", [deny])), { view: false, send: false, history: false, admin: false });
  assert.equal(at(chan("1", "x", [deny, { id: "b", type: 1, allow: String(1 << 10), deny: "0" }])).view, true);
  assert.deepEqual(audit(child, [chan("11", "nemu"), chan("13", "研究", [deny]), chan("20", "カテゴリ", [], 4)], at), []);
  for (const type of [2, 5, 15]) assert.match(audit(child, [chan("11", "nemu"), chan("21", "ほか", [], type)], at).join(), /「ほか」が見えている.*「ほか」に書ける/);
  assert.match(audit(child, list, at).join(), /「勉強計画」が見えている/);
  assert.match(audit(parent, list, at).join(), /「nemu」に書ける（書けないはず）/);
  const admin = [{ id: G, permissions: "8" }];
  assert.match(audit(child, list, (c) => permissions({ guildId: G, roles: admin, member, channel: c })).join(), /管理者/);
});
test("送る前に、秘密・メール・パス・用語を見る", () => {
  const none = () => [];
  assert.deepEqual(problems("今日の計画", none), []);
  assert.match(problems("a@example.com", none).join(), /メール/);
  assert.match(problems(`ghp_${"a".repeat(36)}`, none).join(), /認証情報/);
  assert.match(problems(["M".repeat(24), "abcdef", "x".repeat(38)].join("."), none).join(), /認証情報/);
  assert.match(problems(" ", none).join(), /空/);
  assert.match(problems(`用語${"集"}を直した`).join(), /用語辞書/); // 本物の用語辞書で
});
test("長い文は行で分け、文字を失わない", () => {
  const text = Array.from({ length: 300 }, (_, i) => `行 ${i} ${"あ".repeat(20)}`).join("\n"), parts = split(text);
  assert.ok(parts.length > 1 && parts.every((p) => p.length <= 2000));
  assert.equal(parts.join("\n"), text);
  assert.deepEqual(split(`${"a".repeat(1999)}😀b`), ["a".repeat(1999), "😀b"]);
  assert.ok(split(`${"a".repeat(2000)}\n${" ".repeat(10)}\n${"b".repeat(2000)}`).every((p) => p.trim()));
  assert.deepEqual(split("あ".repeat(4500)).map((p) => p.length), [2000, 2000, 500]);
});
test("書くときは、メンションを飛ばさない。だめな文・チャンネルでは、何も送らない", async () => {
  const sent = [], api = async (m, p, b) => (m === "POST" ? (sent.push([p, b]), { id: "99" }) : list), say = () => {}, checkTerms = () => [];
  await run({ action: "post", rules: child, api, text: "@everyone 進んだ", say, checkTerms });
  const { nonce, ...body } = sent[0][1];
  assert.match(nonce, /^[0-9a-f]{24}$/);
  assert.deepEqual([sent[0][0], body], ["/channels/11/messages", { content: "@everyone 進んだ", allowed_mentions: { parse: [] }, enforce_nonce: true }]);
  await assert.rejects(run({ action: "post", rules: child, api, text: "x@example.com", say, checkTerms }), /送らなかった/);
  await assert.rejects(run({ action: "post", rules: child, api, channel: "勉強計画", text: "a", say, checkTerms }), /書けるチャンネルではない/);
  assert.equal(sent.length, 1);
});
test("読む：古い順に出す。件数と after の形を見る", async () => {
  const said = [], paths = [], msg = (id, content) => ({ id, content, timestamp: "2026-12-22T00:00:00Z", author: { username: "u" } });
  const api = async (m, p) => (paths.push(p), p.includes("/messages") ? [msg("2", "あと"), msg("1", "先")] : list);
  await run({ action: "read", rules: child, api, say: (t) => said.push(t) });
  assert.ok(said.join("").indexOf("先") < said.join("").indexOf("あと"));
  assert.equal(paths[1], "/channels/11/messages?limit=50");
  await assert.rejects(run({ action: "read", rules: child, api, limit: 500 }), /1〜100/);
  await assert.rejects(run({ action: "read", rules: child, api, after: "1&x=2" }), /数字/);
});
test("混んでいるときは待ってやり直す。断られたときに、トークンを出さない", async () => {
  let n = 0;
  const api = client("SECRET", async () => (n++ ? { ok: true, status: 200, json: async () => [1] } : { ok: false, status: 429, json: async () => ({ retry_after: 0 }) }), async () => {});
  assert.deepEqual(await api("GET", "/x"), [1]);
  await assert.rejects(client("SECRET", async () => ({ ok: false, status: 401 }))("GET", "/x"), (e) => /401/.test(e.message) && !e.message.includes("SECRET"));
  await assert.rejects(client("SECRET", async () => { throw new Error("bad header SECRET"); })("POST", "/x", {}), (e) => /届いたかは分からない/.test(e.message) && !e.message.includes("SECRET"));
  await assert.rejects(client("SECRET", async () => ({ ok: true, status: 200, json: async () => { throw new Error(); } }))("POST", "/x", {}), /届いたかは分からない/);
});

test("リンクのプレビューを、印を付けて投稿の下に出す。壊れた形でも止まらない", () => {
  const m = (embeds) => show({ id: "1", timestamp: "2026-12-26T14:00:00Z", author: { username: "a" }, content: "本文", embeds });
  const plain = "[2026-12-26 23:00 JST] a id=1\n本文";
  assert.equal(m([{ author: { name: "書いた人" }, title: "見出し", description: "説明\n::add-mask::x", url: "https://example.com" }]), `${plain}\n| 書いた人\n| 見出し\n| 説明\n| ::add-mask::x\n| https://example.com`);
  for (const e of [undefined, [], [null], {}, "x", [{ type: "image", title: 1 }]]) assert.equal(m(e), plain);
});
