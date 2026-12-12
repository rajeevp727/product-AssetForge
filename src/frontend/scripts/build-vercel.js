const { execFileSync } = require("node:child_process");
const allowed = process.env.VERCEL_ENV === "preview" &&
  process.env.VERCEL_GIT_COMMIT_REF === "recovery/assetforge-demo";
const authPreview = process.env.VERCEL_ENV === "preview" &&
  process.env.VERCEL_GIT_COMMIT_REF === "recovery/assetforge-social-login";
execFileSync("npm", ["run", "build"], {
  stdio: "inherit",
  env: { ...process.env, REACT_APP_ASSETFORGE_DEMO_BUILD: allowed ? "true" : "false",
    REACT_APP_ASSETFORGE_AUTH_PREVIEW: authPreview ? "true" : "false" }
});
