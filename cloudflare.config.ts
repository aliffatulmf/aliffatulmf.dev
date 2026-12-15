import { bindings, defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "me",
    compatibilityDate: "2026-01-01",
    entrypoint: "worker/index.js",
    env: {
      INBOX: bindings.kv({
        id: "c7096fb8bd484e94aa7e189154bfe5a5",
      }),
    },
  },
});
