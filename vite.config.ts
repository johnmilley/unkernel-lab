import { defineConfig } from "vite";

// base "./": the built site works from any folder or sub-path (GitHub Pages
// project sites, a school web server, a USB stick served by serve.mjs).
export default defineConfig({
	base: "./",
	// The SDK finds unkernel.wasm next to itself (new URL(..., import.meta.url)),
	// so it must not be pre-bundled into Vite's dep cache.
	optimizeDeps: { exclude: ["unkernel"] },
	build: { target: "es2023", chunkSizeWarningLimit: 2000 },
});
