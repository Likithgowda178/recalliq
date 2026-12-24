type Environment = Record<string, string | undefined>;

/**
 * The public address of the app. Vercel names the address of the live app in
 * VERCEL_PROJECT_PRODUCTION_URL, without the protocol, so it does not have to
 * be entered there.
 */
export function getAppAddress(env: Environment) {
  const vercelHost = env.VERCEL_PROJECT_PRODUCTION_URL;
  return (
    env.BETTER_AUTH_URL ||
    env.NEXT_PUBLIC_APP_URL ||
    (vercelHost ? `https://${vercelHost}` : undefined)
  );
}
