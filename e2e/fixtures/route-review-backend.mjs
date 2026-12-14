// Isolated E2E adapter: signed local sessions + real PostgreSQL/PostgREST RLS.
// This replaces only GoTrue's /user endpoint; it is NOT a production Auth test.
import http from "node:http";
import { createHmac, timingSafeEqual } from "node:crypto";

export const secret = "canyonnote-route-review-local-only-jwt-secret-2026";
export const ids = {
  admin: "10000000-0000-0000-0000-000000000001",
  owner: "10000000-0000-0000-0000-000000000002",
  other: "10000000-0000-0000-0000-000000000003",
};
export function token(role, sub) {
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const parts = `${encode({ alg: "HS256", typ: "JWT" })}.${encode({
    role, ...(sub ? { sub } : {}), aud: "authenticated",
    exp: Math.floor(Date.now() / 1000) + 86400,
  })}`;
  return `${parts}.${createHmac("sha256", secret).update(parts).digest("base64url")}`;
}
export function session(identity) {
  const id = ids[identity];
  return {
    access_token: token("authenticated", id), refresh_token: "local-fixture-only",
    token_type: "bearer", expires_in: 86400, expires_at: Math.floor(Date.now() / 1000) + 86400,
    user: { id, email: `${identity}@example.invalid`, aud: "authenticated", role: "authenticated",
      app_metadata: {}, user_metadata: { display_name: identity }, created_at: "2026-01-01T00:00:00Z" },
  };
}

if (process.argv.includes("--serve")) {
  const server = http.createServer(async (req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Headers", "authorization, apikey, content-type, x-client-info, prefer, range, accept-profile, content-profile, x-supabase-api-version");
    res.setHeader("Access-Control-Allow-Methods", "GET,HEAD,POST,PATCH,DELETE,OPTIONS");
    res.setHeader("Access-Control-Expose-Headers", "content-range");
    if (req.method === "OPTIONS") { res.writeHead(204).end(); return; }
    try {
      if (req.url.startsWith("/auth/v1/user")) {
        const jwt = (req.headers.authorization ?? "").replace(/^Bearer /i, "");
        const [head, body, signature] = jwt.split(".");
        const expected = createHmac("sha256", secret).update(`${head}.${body}`).digest();
        const actual = Buffer.from(signature ?? "", "base64url");
        const payload = JSON.parse(Buffer.from(body, "base64url").toString());
        const identity = Object.keys(ids).find((key) => ids[key] === payload.sub);
        if (!identity || payload.exp <= Date.now() / 1000 || actual.length !== expected.length || !timingSafeEqual(expected, actual)) {
          res.writeHead(401).end("{}"); return;
        }
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify(session(identity).user)); return;
      }
      if (!req.url.startsWith("/rest/v1/")) { res.writeHead(404).end("{}"); return; }
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const headers = { ...req.headers };
      delete headers.host;
      delete headers.connection;
      delete headers["content-length"];
      const response = await fetch(`http://127.0.0.1:55442${req.url.slice("/rest/v1".length)}`, {
        method: req.method, headers,
        ...(["GET", "HEAD"].includes(req.method) ? {} : { body: Buffer.concat(chunks) }),
      });
      res.statusCode = response.status;
      for (const header of ["content-type", "content-range", "preference-applied"]) {
        if (response.headers.has(header)) res.setHeader(header, response.headers.get(header));
      }
      res.end(Buffer.from(await response.arrayBuffer()));
    } catch (error) { console.error(error); res.writeHead(500).end("{}"); }
  });
  server.listen(55441, "127.0.0.1", () => console.log("Local review fixture listening on 55441"));
}
