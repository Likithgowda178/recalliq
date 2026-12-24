import { Suspense } from "react";
import type { Metadata } from "next";

import { AuthForm } from "@/features/auth/components/auth-form";
import { RedirectSignedIn } from "@/features/auth/components/redirect-signed-in";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <>
      <Suspense>
        <RedirectSignedIn />
      </Suspense>
      <AuthForm mode="login" />
    </>
  );
}
