# AssetForge demo with placeholders

This is a preview, not a production integration. Browser storage holds only fictional sample data. Demo login uses a browser-only seller or buyer session. It never reads, writes, or generates real app tokens.

| Dependency | Demo replacement | Production handoff |
| --- | --- | --- |
| AssetForge API and Supabase | Isolated browser storage with seeded listings and reset | Connect the API and run database migrations, permissions, and lifecycle tests |
| TriSend and Google, GitHub, Microsoft | Clearly disabled buttons and seller/buyer demo sessions | Configure real callback origins, verify provider results, app-scoped roles and sessions |
| Notifications and payments | Inquiries simulated locally; no message or payment sent | Connect only if required; verify sandbox flows before accepting real data |

## Preview acceptance

- A signed-out visitor lands at /login; /register opens demo registration without collecting real credentials.
- Seller can add, edit, delete, search, sort, and reset listings. Buyer can browse, view a listing, and simulate an inquiry, but cannot edit.
- Demo role and theme persist across reload; sign out clears the demo session only.
- Tests: in src/frontend, `CI=true npm test -- --watchAll=false --runInBand`.
- Build guard: preview build only for Vercel branch `recovery/assetforge-demo`; the frontend additionally requires a project-specific Vercel hostname. Custom domains and ordinary builds cannot start the demo. Do not promote this branch.
