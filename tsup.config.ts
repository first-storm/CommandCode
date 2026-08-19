import { defineConfig } from "tsup";

export default defineConfig({
  entry: {
    index: "src/cli/index.ts",
    entry: "entry.js",
    "src/index": "src/index.ts",
    "src/cli/index": "src/cli/index.ts",
  },
  format: ["esm"],
  target: "node18",
  clean: false,
  dts: false,
  sourcemap: true,
  shims: true,
  esbuildOptions(options) {
    options.loader = {
      ...options.loader,
      ".js": "jsx",
    };
  },
});
