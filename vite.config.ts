import vinext from "vinext";
import { defineConfig } from "vite";

// vinext owns the Next.js API surface on Vite. Keep Convex/Better Auth out:
// this app is client-side — static Songbook data plus local IndexedDB.
export default defineConfig({
  server: { port: 3000 },
  preview: { port: 3000 },
  plugins: [vinext()],
});
