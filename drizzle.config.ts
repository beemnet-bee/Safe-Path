import { defineConfig } from "drizzle-kit";
import { loadEnvFile } from "./shared/env";

loadEnvFile();

export default defineConfig({
  dialect: "postgresql",
  schema: "./shared/db/schema.ts",
  out: "./drizzle/migrations",
  dbCredentials: {
    url:
      process.env.DATABASE_URL ||
      "postgresql://safepath:safepath@127.0.0.1:5433/safepath",
  },
  verbose: true,
  strict: false,
});
