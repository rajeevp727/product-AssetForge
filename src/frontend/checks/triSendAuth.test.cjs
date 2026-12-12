const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const { test } = require("node:test");
const { handler } = require("../server/triSendAuth.cjs");

const origin = "https://preview.example.test";
const trisend = "https://trisend.example.test";
const NOW = Date.parse("2040-12-12T11:00:00Z");
const token = "test-token-with-opaque-value-for-mock-only";
const ticket = "x".repeat(64);
const env = {
  VERCEL_ENV: "preview", VERCEL_GIT_COMMIT_REF: "recovery/assetforge-social-login",
  ASSETFORGE_AUTH_ENABLED: "true",
  ASSETFORGE_AUTH_ORIGIN: origin, TRISEND_AUTH_ORIGIN: trisend,
  ASSETFORGE_AUTH_SESSION_KEY: Buffer.alloc(32, 1).toString("base64url")
};
const validExchange = {
  expiresAt: new Date(NOW + 120_000).toISOString(), accessToken: token,
  user: { id: "test-user", email: "sample@example.test", name: "Sample", role: "AssetForgeBuyer", appId: "assetforge" }
};
function res() {
  return { statusCode: 0, headers: {}, payload: "", setHeader(key, val) { this.headers[key] = val; }, end(body) { this.payload = body ?? ""; } };
}
async function invoke(action, query = "", options = {}) {
  const result = res();
  const params = { env, now: () => NOW, ...options };
  await handler(action, params)({
    method: options.method ?? "GET", url: "/api/auth/" + action + query,
    headers: { host: new URL(origin).host, ...options.headers }
  }, result);
  return result;
}
async function start(provider) {
  const reply = await invoke("start", "?provider=" + provider);
  assert.equal(reply.statusCode, 303);
  const url = new URL(reply.headers.Location);
  const cookie = reply.headers["Set-Cookie"][0].split(";")[0];
  assert.match(reply.headers["Set-Cookie"][0], /HttpOnly; Secure; SameSite=Lax$/);
  assert.equal(url.origin, trisend);
  assert.equal(url.pathname, "/auth/" + provider + "/login");
  assert.equal(url.searchParams.get("appId"), "assetforge");
  assert.equal(url.searchParams.get("role"), "AssetForgeBuyer");
  assert.equal(url.searchParams.get("redirectUri"), origin + "/api/auth/callback");
  return { cookie, state: url.searchParams.get("appState"), challenge: url.searchParams.get("appChallenge") };
}
function query(state) { return "?app_state=" + state + "&auth_code=" + ticket; }

for (const provider of ["google", "microsoft"]) test(provider + " sign-in and same-origin revocation", async () => {
  const attempt = await start(provider);
  const reply = await invoke("callback", query(attempt.state), {
    headers: { cookie: attempt.cookie },
    fetcher: async (url, request) => {
      const posted = JSON.parse(request.body);
      assert.equal(url, trisend + "/auth/exchange");
      assert.equal(posted.appState, attempt.state);
      assert.equal(posted.code, ticket);
      assert.equal(createHash("sha256").update(posted.appVerifier).digest("base64url"), attempt.challenge);
      assert.equal(posted.replaceOldest, false);
      return new Response(JSON.stringify(validExchange));
    }
  });
  assert.equal(reply.headers.Location, "/connected");
  assert.equal(reply.headers["Set-Cookie"].length, 2);
  const encrypted = reply.headers["Set-Cookie"][1].split(";")[0];
  assert.ok(encrypted.startsWith("__Host-af-connected-session="));
  assert.ok(!encrypted.includes(token));
  const session = await invoke("session", "", { headers: { cookie: encrypted } });
  assert.deepEqual(JSON.parse(session.payload), { configured: true, user: {
    id: "test-user", email: "sample@example.test", name: "Sample", role: "AssetForgeBuyer" } });
  assert.ok(!session.payload.includes(token));
  const logout = await invoke("logout", "", { method: "POST", headers: { cookie: encrypted, origin },
    fetcher: async (url, request) => {
      assert.equal(url, trisend + "/auth/logout");
      assert.equal(request.headers.Authorization, "Bearer " + token);
      return new Response(null, { status: 204 });
    }
  });
  assert.equal(logout.statusCode, 200);
  assert.equal(JSON.parse(logout.payload).upstreamRevoked, true);
});

test("auth configuration fails closed on production, other hosts and missing key", async () => {
  assert.equal((await invoke("session", "", { env: { ...env, VERCEL_ENV: "production" } })).statusCode, 503);
  assert.equal((await invoke("session", "", { env: { ...env, VERCEL_GIT_COMMIT_REF: "recovery/assetforge-demo" } })).statusCode, 503);
  assert.equal((await invoke("session", "", { env: { ...env, ASSETFORGE_AUTH_SESSION_KEY: "" } })).statusCode, 503);
  assert.equal((await invoke("session", "", { headers: { host: "unconfigured.example.test" } })).statusCode, 503);
});
test("unsupported provider and repeated provider are rejected", async () => {
  assert.equal((await invoke("start", "?provider=github")).statusCode, 400);
  assert.equal((await invoke("start", "?provider=google&provider=microsoft")).statusCode, 400);
});
test("callback refuses missing, expired or wrong browser attempt before exchange", async () => {
  const attempt = await start("google");
  const options = { fetcher: async () => { throw Error("must not exchange"); } };
  for (const problem of [
    await invoke("callback", query(attempt.state), options),
    await invoke("callback", query("0".repeat(43)), { ...options, headers: { cookie: attempt.cookie } }),
    await invoke("callback", query(attempt.state), { ...options, headers: { cookie: attempt.cookie }, now: () => NOW + 601_000 })
  ]) {
    assert.equal(problem.headers.Location, "/connected?signIn=invalid");
    assert.equal(problem.headers["Set-Cookie"].length, 1);
  }
});
test("callback refuses wrong app, wrong role, and non-successful upstream responses", async () => {
  const attempt = await start("microsoft");
  for (const alteredUser of [{ appId: "other" }, { role: "Admin" }]) {
    const reply = await invoke("callback", query(attempt.state), {
      headers: { cookie: attempt.cookie },
      fetcher: async () => new Response(JSON.stringify({ ...validExchange, user: { ...validExchange.user, ...alteredUser } }))
    });
    assert.equal(reply.headers.Location, "/connected?signIn=invalid");
  }
  const failed = await invoke("callback", query(attempt.state), {
    headers: { cookie: attempt.cookie }, fetcher: async () => new Response("", { status: 503 })
  });
  assert.equal(failed.headers.Location, "/connected?signIn=unavailable");
});
test("logout requires a same-origin POST", async () => {
  assert.equal((await invoke("logout")).statusCode, 405);
  assert.equal((await invoke("logout", "", { method: "POST", headers: { origin: "https://different.example.test" } })).statusCode, 403);
});
