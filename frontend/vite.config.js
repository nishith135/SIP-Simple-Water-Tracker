import { defineConfig } from "vite";
import { stitchTemplates } from "./stitch-templates.js";

const backend = "http://127.0.0.1:8000";

export default defineConfig({
  plugins: [stitchTemplates()],
  oxc: { jsx: { runtime: "automatic" } },
  server: {
    host: "localhost",
    port: 5173,
    strictPort: true,
    headers: { "Referrer-Policy": "no-referrer-when-downgrade" },
    proxy: {
      "^/api/(auth/(google|session)|me(?:/goal)?|water/(day|logs(?:/[0-9]+)?))(?:\\?|$)":
        {
          target: backend,
          rewrite: (url) => url.slice("/api".length),
        },
      "^/api/auth/phone/(start|verify|link/(start|verify))(?:\\?|$)": {
        target: backend,
        rewrite: (url) => url.slice("/api".length),
        configure(proxy) {
          proxy.on("proxyReq", (outgoing, incoming) => {
            // This local dev listener uses HTTP. Drop client-supplied proxy metadata.
            outgoing.removeHeader("x-forwarded-proto");
            outgoing.setHeader(
              "x-forwarded-for",
              incoming.socket.remoteAddress ?? "unknown",
            );
          });
        },
      },
    },
  },
});
