// Runs the Next.js CLI with the env files loaded first, so PORT from them sets the port
// for `next dev` and `next start` (Next reads PORT before it loads env files itself).
// Precedence, as in Next: shell > .env.local > .env. Default port: 3002.
for (const file of [".env.local", ".env"]) {
  try {
    process.loadEnvFile(file); // never overrides a variable that is already set
  } catch {
    // File missing: skip it.
  }
}
process.env.PORT ||= "3002";

await import("next/dist/bin/next");
