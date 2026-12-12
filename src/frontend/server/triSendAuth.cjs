const { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } = require("node:crypto");

const APP = "assetforge";
const BUYER = "AssetForgeBuyer";
const ROLES = new Set([BUYER, "AssetForgeSeller"]);
const PROVIDERS = new Set(["google", "microsoft"]);
const ATTEMPT = "__Host-af-oauth-attempt";
const SESSION = "__Host-af-connected-session";
const TEN_MINUTES = 600;
const FINAL_PATH = "/connected";
const CALLBACK = "/api/auth/callback";

function httpsOrigin(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.origin === value ? url.origin : undefined;
  } catch { return undefined; }
}

function configuration(env) {
  if (env.ASSETFORGE_AUTH_ENABLED !== "true" || env.VERCEL_ENV !== "preview" ||
      env.VERCEL_GIT_COMMIT_REF !== "recovery/assetforge-social-login") return null;
  const origin = httpsOrigin(env.ASSETFORGE_AUTH_ORIGIN);
  const trisend = httpsOrigin(env.TRISEND_AUTH_ORIGIN);
  const encodedKey = env.ASSETFORGE_AUTH_SESSION_KEY ?? "";
  if (!origin || !trisend || origin === trisend || !/^[A-Za-z0-9_-]{43}$/.test(encodedKey)) return null;
  return { origin, trisend, key: Buffer.from(encodedKey, "base64url") };
}

function pack(name, payload, key) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(name));
  return Buffer.concat([iv, cipher.update(JSON.stringify(payload)), cipher.final(), cipher.getAuthTag()]).toString("base64url");
}

function unpack(req, name, key, now) {
  const cookies = String(req.headers.cookie ?? "").split(";").map(x => x.trim()).filter(x => x.startsWith(name + "="));
  if (cookies.length !== 1) return null;
  const value = cookies[0].slice(name.length + 1);
  if (value.length > 3800 || !/^[A-Za-z0-9_-]+$/.test(value)) return null;
  try {
    const bytes = Buffer.from(value, "base64url");
    const decipher = createDecipheriv("aes-256-gcm", key, bytes.subarray(0, 12));
    decipher.setAAD(Buffer.from(name));
    decipher.setAuthTag(bytes.subarray(-16));
    const object = JSON.parse(Buffer.concat([decipher.update(bytes.subarray(12, -16)), decipher.final()]).toString());
    return Number.isFinite(object.exp) && object.exp > now ? object : null;
  } catch { return null; }
}

function cookie(name, value, maxAge) {
  return `${name}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;
}
function json(res, status, payload) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}
function redirect(res, to, cookies = []) {
  res.statusCode = 303;
  if (cookies.length) res.setHeader("Set-Cookie", cookies);
  res.setHeader("Location", to);
  res.end();
}
function failCallback(res, reason) {
  redirect(res, FINAL_PATH + "?signIn=" + reason, [cookie(ATTEMPT, "", 0)]);
}
function single(query, key) {
  const values = query.getAll(key);
  return values.length === 1 ? values[0] : null;
}
function tokenMatches(left, right) {
  const pattern = /^[A-Za-z0-9_-]{43}$/;
  return typeof left === "string" && typeof right === "string" &&
    pattern.test(left) && pattern.test(right) && timingSafeEqual(Buffer.from(left), Buffer.from(right));
}
function validTicket(value) {
  return typeof value === "string" && /^[A-Za-z0-9_-]{43,128}$/.test(value);
}

function verifiedExchange(payload, now) {
  const { user, accessToken, expiresAt } = payload ?? {};
  const exp = Date.parse(expiresAt);
  const safeText = (value, max) => typeof value === "string" ? value.trim().slice(0, max) : "";
  const id = safeText(user?.id, 200);
  if (user?.appId !== APP || !ROLES.has(user?.role) || !id ||
      typeof accessToken !== "string" || !/^[A-Za-z0-9._~-]{32,2300}$/.test(accessToken) ||
      !Number.isFinite(exp) || exp < now + 1000) return null;
  return { user: { id, name: safeText(user.name, 100), email: safeText(user.email, 200), role: user.role },
    accessToken, exp: Math.min(exp, now + 60_000 * 10) };
}

const post = (fetcher, url, body, token) => fetcher(url, {
  method: "POST", redirect: "error", cache: "no-store", signal: AbortSignal.timeout(5500),
  headers: { Accept: "application/json",
    ...(body ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: "Bearer " + token } : {}) },
  ...(body ? { body: JSON.stringify(body) } : {})
});

function handler(action, { env = process.env, fetcher = globalThis.fetch, now = Date.now } = {}) {
  return async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("X-Content-Type-Options", "nosniff");
    const config = configuration(env);
    if (!config || req.headers.host !== new URL(config.origin).host)
      return json(res, 503, { configured: false });
    const method = action === "logout" ? "POST" : "GET";
    if (req.method !== method) {
      res.setHeader("Allow", method);
      return json(res, 405, { error: "method_not_allowed" });
    }
    const requestTime = now();
    if (action === "session") {
      const current = unpack(req, SESSION, config.key, requestTime);
      return json(res, 200, { configured: true, user: current?.user ?? null });
    }
    if (action === "logout") {
      if (req.headers.origin !== config.origin) return json(res, 403, { error: "origin_not_allowed" });
      const current = unpack(req, SESSION, config.key, requestTime);
      res.setHeader("Set-Cookie", [cookie(SESSION, "", 0), cookie(ATTEMPT, "", 0)]);
      if (current) {
        try {
          const result = await post(fetcher, config.trisend + "/auth/logout", null, current.accessToken);
          if (!result.ok) return json(res, 502, { signedOut: true, upstreamRevoked: false });
        } catch { return json(res, 502, { signedOut: true, upstreamRevoked: false }); }
      }
      return json(res, 200, { signedOut: true, upstreamRevoked: true });
    }

    let query;
    try {
      const url = new URL(req.url, config.origin);
      if (url.origin !== config.origin) return json(res, 400, { error: "invalid_request" });
      query = url.searchParams;
    } catch { return json(res, 400, { error: "invalid_request" }); }

    if (action === "start") {
      const provider = single(query, "provider");
      if (!PROVIDERS.has(provider)) return json(res, 400, { error: "unsupported_provider" });
      const state = randomBytes(32).toString("base64url");
      const verifier = randomBytes(32).toString("base64url");
      const challenge = createHash("sha256").update(verifier).digest("base64url");
      const target = new URL("/auth/" + provider + "/login", config.trisend);
      target.search = new URLSearchParams({ appId: APP, role: BUYER, redirectUri: config.origin + CALLBACK,
        appState: state, appChallenge: challenge }).toString();
      const attempt = pack(ATTEMPT, { state, verifier, exp: requestTime + TEN_MINUTES * 1000 }, config.key);
      return redirect(res, target.toString(), [cookie(ATTEMPT, attempt, TEN_MINUTES)]);
    }

    const attempt = unpack(req, ATTEMPT, config.key, requestTime);
    const state = single(query, "app_state");
    const code = single(query, "auth_code");
    if (!attempt || !tokenMatches(state, attempt.state) || !validTicket(code))
      return failCallback(res, "invalid");
    try {
      const result = await post(fetcher, config.trisend + "/auth/exchange", {
        code, appId: APP, appState: state, appVerifier: attempt.verifier, replaceOldest: false
      });
      if (!result.ok) return failCallback(res, "unavailable");
      const session = verifiedExchange(await result.json(), now());
      if (!session) return failCallback(res, "invalid");
      return redirect(res, FINAL_PATH, [cookie(ATTEMPT, "", 0),
        cookie(SESSION, pack(SESSION, session, config.key), Math.floor((session.exp - now()) / 1000))]);
    } catch { return failCallback(res, "unavailable"); }
  };
}
module.exports = { handler };
