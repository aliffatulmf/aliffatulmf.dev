import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig } from "vite";

export default defineConfig({
  publicDir: false,
  server: {
    fs: {
      deny: [
        ".dev.vars",
        ".dev.vars.*",
        ".env",
        ".env.*",
        "*.{crt,pem,key,p12,pfx,cer,der}",
        ".npmrc",
        ".yarnrc.yml",
        "**/.git/**",
        "**/.private/**",
      ],
    },
  },
  plugins: [cloudflare()],
});
