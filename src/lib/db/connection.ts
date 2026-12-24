/**
 * Neon's addresses say `sslmode=require`. The `pg` driver treats that as
 * "check the certificate" today, warns about it, and will stop checking in its
 * next major version. This asks for the check by its own name.
 */
export function withVerifiedTls(connectionString: string) {
  return connectionString.replace(
    /([?&]sslmode=)(prefer|require|verify-ca)(?=&|$)/,
    "$1verify-full",
  );
}
