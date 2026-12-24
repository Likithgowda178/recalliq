"use client";

import { createAuthClient } from "better-auth/react";

/** Uses the current origin, so it needs no configuration. */
export const authClient = createAuthClient();
