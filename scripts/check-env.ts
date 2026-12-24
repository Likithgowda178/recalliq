import { existsSync } from "node:fs";

import { checkEnvironment } from "../src/config/environment";

/**
 * Checks the settings before a deployment. It never prints a value.
 *
 *   npm run check:env                    checks .env.local for local use
 *   npm run check:env -- --production    also applies the rules for production
 *   npm run check:env -- --production --file=.env.production.local
 */
const file =
  process.argv.find((argument) => argument.startsWith("--file="))?.slice(7) ??
  ".env.local";
if (existsSync(file)) process.loadEnvFile(file);

const { errors, warnings } = checkEnvironment(
  process.env,
  process.argv.includes("--production"),
);
for (const message of errors) console.error(`Error: ${message}`);
for (const message of warnings) console.warn(`Note: ${message}`);
if (errors.length) process.exitCode = 1;
else console.log("The required settings are in place.");
