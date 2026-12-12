# AssetForge MVP recovery

**Non-production foundation. Do not promote this branch.** The public site is a Vite deployment built by Vercel from former main commit c2c9dc964d148e6581f59bd75fe4b43812e947e9. The reachable master checkout is the older CRA implementation. This branch starts from master and does not contain the missing Vite frontend.

## Verified foundation

- Theme selection follows the device on first visit, remains in sync with the document styling, and persists across app routes and reloads.
- Both /login and the older /auth route resolve in the React app. The existing Vercel configuration already provides an SPA fallback for this source tree.
- The login form no longer pre-fills demonstration credentials.
- From src/frontend: `CI=true npm test -- --watchAll=false --runInBand` and `CI=true npm run build`.

## Rebuilt login screen

- The recovery branch reconstructs the current site's 60/40 split-screen, blue brand treatment, centered auth card, and mobile layout from the live build. It is a reconstruction, not the original Vite source.
- Seven frontend tests cover routing, theme persistence, form states, rejected sign-in, registration handling, and logout. Password-based test scenarios use mocks. The legacy backend stores passwords directly; the recovery build does not submit credentials to it. Social buttons are visibly unavailable until there is real TriSend integration.
- Browser-level visual comparison and real provider sign-in remain required.

## Before a demo deployment

- Restore or reproduce the newer split-screen login UI and its intended dashboard/brand flow on a preview; verify desktop and mobile against the live design.
- Confirm the actual API, HTTPS, CORS, production routes, and protected brand access.
- Implement and verify Google, Microsoft, and GitHub sign-in through TriSend with real provider callbacks, validated identity and application roles, and secure session handling.
- Verify the complete preview against the exact candidate commit. Keep the existing production domain unchanged until the replacement is verified.
