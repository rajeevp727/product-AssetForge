# AssetForge staging: Google and Microsoft through TriSend

The browser calls only the same-origin Vercel auth endpoints. The preview starts sign-in on the configured TriSend HTTPS origin and allows Google and Microsoft, never passwords or GitHub. TriSend must bind exchanged tickets to the AssetForge application, the nonce, and the PKCE-style proof. The frontend flow keeps real sessions separate from the demo.

## Preview setup (not production)

1. Deploy the matching TriSend staging build and run its AssetForge ticket/state schema migration against a working staging database. Configure Google and Microsoft callbacks there. Do not reuse a broken or unverified production DB.
2. Set the Vercel preview server-only settings (never `REACT_APP_*`):
   - `ASSETFORGE_AUTH_ENABLED=true` after the other checks pass.
   - `ASSETFORGE_AUTH_ORIGIN`: the exact HTTPS branch-preview origin, no trailing slash.
   - `TRISEND_AUTH_ORIGIN`: the exact HTTPS staging TriSend origin, no trailing slash.
   - `ASSETFORGE_AUTH_SESSION_KEY`: a unique random 32-byte key encoded in base64url. Save in Vercel; never put it in the repo or chat.
3. Register the exact return address `<ASSETFORGE_AUTH_ORIGIN>/api/auth/callback` in TriSend. No wildcard origins or callbacks.
4. Sign in separately with Google and Microsoft test users, verify buyer roles, callback refusal, sign-out, and that the browser never obtains a TriSend access token from a response. A session expires by the upstream access-token expiry or after ten minutes, whichever is earlier.
5. Confirm the preview only after live tests. A passing mocked exchange or healthy dashboard is not live provider verification.

The connected-account page confirms a genuine sign-in without pretending that the older AssetForge API already accepts TriSend-issued roles or serves real protected brand data. The browser-only demo remains available without infrastructure, and the current production site is unchanged.
