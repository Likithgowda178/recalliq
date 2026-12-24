export type ActionResult<T = undefined> =
  { ok: true; data: T } | { ok: false; error: string };

/** A problem the user can act on. The message is shown to them as it is. */
export class UserFacingError extends Error {
  override name = "UserFacingError";
}
