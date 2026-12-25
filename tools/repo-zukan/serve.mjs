// リポジトリ図鑑を、この PC だけに出す（node tools/dev/dev.mjs zukan）。ページを読み直すたびに、GitHub の今の状態を読む。
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { keep, serveLocal } from "../dev/lib/local-server.mjs";
import { collect } from "./collect.mjs";

const CSP = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";

export function handler(read) {
  const data = keep(read);
  return async (url) => {
    if (url.pathname === "/") return { type: "text/html", body: readFileSync(fileURLToPath(new URL("index.html", import.meta.url))) };
    if (url.pathname === "/data.json") return { type: "application/json", body: await data() };
    return null;
  };
}

export const serveZukan = ({ cache, port, open, say }) => serveLocal({ port, open, csp: CSP, respond: handler(() => JSON.stringify(collect({ cache, say }))) });
