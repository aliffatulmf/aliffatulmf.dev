import { bindings, defineConfig, exports } from "cf/config";

export default defineConfig(({ mode }) => ({
  worker: {
    name: "me",
    compatibilityDate: "2026-01-01",
    compatibilityFlags: ["enable_ctx_exports"],
    entrypoint: "worker/main.js",
    exports: { ContactLimits: exports.durableObject({ storage: "sqlite" }) },
    env:
      mode === "development"
        ? {}
        : {
            TURNSTILE_SECRET: bindings.secret(),
            RESEND_API_KEY: bindings.secret(),
            CONTACT_TO: bindings.secret(),
            INBOX: bindings.kv({ id: "c7096fb8bd484e94aa7e189154bfe5a5" }),
          },
  },
}));
