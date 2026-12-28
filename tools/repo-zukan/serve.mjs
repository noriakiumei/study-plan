// リポジトリ図鑑を、この PC だけに出す（node tools/dev/dev.mjs zukan）。ページを読み直すたびに、GitHub の今の状態を読む。
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { keep, serveLocal } from "../dev/lib/local-server.mjs";
import { collect } from "./collect.mjs";

const CSP = "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";

/** 画面のファイル。ほかのファイルは返さない */
export const PAGE = { "/": ["index.html", "text/html"], "/brain.js": ["brain.js", "text/javascript"], "/brain.css": ["brain.css", "text/css"] };

export function handler(read) {
  const data = keep(read);
  return async (url) => {
    const page = Object.hasOwn(PAGE, url.pathname) && PAGE[url.pathname];
    if (page) return { type: page[1], body: readFileSync(fileURLToPath(new URL(page[0], import.meta.url))) };
    if (url.pathname === "/data.json") return { type: "application/json", body: await data() };
    return null;
  };
}

export const serveZukan = ({ cache, port, open, say }) => serveLocal({ port, open, csp: CSP, respond: handler(() => JSON.stringify(collect({ cache, say }))) });
