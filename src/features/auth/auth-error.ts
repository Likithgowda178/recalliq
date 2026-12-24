type AuthError = { code?: string; status?: number; message?: string };

/** Turns a Better Auth error into a sentence the user can act on. */
export function getAuthErrorMessage(error: AuthError) {
  if (error.status === 429) {
    return "Too many attempts. Wait a few seconds and try again.";
  }
  switch (error.code) {
    case "INVALID_EMAIL_OR_PASSWORD":
      return "The email or password is not correct.";
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return "An account with this email already exists. Log in instead.";
    case "INVALID_PASSWORD":
      return "The current password is not correct.";
    default:
      return "Something went wrong. Try again.";
  }
}
