type Environment = Record<string, string | undefined>;

const LOCAL_HOSTS = ["localhost", "127.0.0.1", "[::1]"];

function parseUrl(value: string) {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

/** Finds missing and unsafe settings. Messages name a setting, never a value. */
export function checkEnvironment(env: Environment, isProduction: boolean) {
  const errors: string[] = [];
  const warnings: string[] = [];
  const read = (name: string) => env[name]?.trim() ?? "";

  const database = parseUrl(read("DATABASE_URL"));
  if (!read("DATABASE_URL")) errors.push("DATABASE_URL is not set.");
  else if (!database || !/^postgres(ql)?:$/.test(database.protocol)) {
    errors.push("DATABASE_URL is not a PostgreSQL connection string.");
  } else if (isProduction) {
    if (LOCAL_HOSTS.includes(database.hostname)) {
      errors.push("DATABASE_URL points to this computer.");
    } else if (
      !["require", "verify-full"].includes(
        database.searchParams.get("sslmode") ?? "",
      )
    ) {
      errors.push("DATABASE_URL must contain sslmode=require or verify-full.");
    }
    if (!database.hostname.includes("-pooler.")) {
      warnings.push(
        "DATABASE_URL does not look like Neon's pooled address, which a hosting platform with many short-lived servers needs.",
      );
    }
  }

  const secret = read("BETTER_AUTH_SECRET");
  if (!secret) errors.push("BETTER_AUTH_SECRET is not set.");
  else if (secret.length < 32) {
    errors.push("BETTER_AUTH_SECRET is shorter than 32 characters.");
  }

  const address = read("BETTER_AUTH_URL") || read("NEXT_PUBLIC_APP_URL");
  if (!address && isProduction) {
    warnings.push(
      "BETTER_AUTH_URL and NEXT_PUBLIC_APP_URL are not set. That works only at Vercel, which names the address itself.",
    );
  } else if (!address) {
    errors.push("Set BETTER_AUTH_URL or NEXT_PUBLIC_APP_URL.");
  } else if (isProduction) {
    for (const name of ["BETTER_AUTH_URL", "NEXT_PUBLIC_APP_URL"]) {
      const url = parseUrl(read(name));
      if (!read(name)) errors.push(`${name} is not set.`);
      else if (url?.protocol !== "https:") {
        errors.push(`${name} must start with https://.`);
      } else if (url.pathname !== "/" || url.search) {
        errors.push(`${name} must be an address without a path.`);
      }
    }
  }

  const key = read("OPENAI_API_KEY");
  if (key && !read("OPENAI_MODEL")) {
    errors.push("OPENAI_API_KEY is set, but OPENAI_MODEL is not.");
  } else if (!key && !read("GROQ_API_KEY")) {
    warnings.push(
      "Neither OpenAI nor Groq is set up, so AI Revision Studio cannot generate notes. Everything else works.",
    );
  }
  if (read("OPENAI_BASE_URL")) {
    warnings.push(
      "OPENAI_BASE_URL is set, so notes are not requested from OpenAI's own address.",
    );
  }

  for (const [name, value] of Object.entries(env)) {
    if (
      name.startsWith("NEXT_PUBLIC_") &&
      value &&
      (/SECRET|KEY|PASSWORD|TOKEN|DATABASE/.test(name) ||
        (secret && value.includes(secret)) ||
        [key, read("GROQ_API_KEY")].some(
          (item) => item && value.includes(item),
        ))
    ) {
      errors.push(`${name} would be sent to every browser. Rename it.`);
    }
  }
  return { errors, warnings };
}
