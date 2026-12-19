import { defineConfig } from "cf/config";

// Note: `cloudflare.config.ts` has no `assets.directory` field; the build output
// directory (`./public`) is supplied by the build/deploy step (Vite/Build Output v1)
// or configured via Workers Static Assets in the dashboard / `cf init`.
export default defineConfig({
  worker: {
    name: "samuele-lol",
    compatibilityDate: "2026-12-19",
    assets: {
      htmlHandling: "auto-trailing-slash",
      notFoundHandling: "404-page",
    },
    domains: ["samuele.lol"],
  },
});
