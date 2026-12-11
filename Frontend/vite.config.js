import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  if (mode === "production" && !process.env.VITE_API_URL) {
    throw new Error("VITE_API_URL must be set to the deployed API base URL before building for production.");
  }

  return {
    plugins: [react()],
    server: { port: 5174 },
  };
});
