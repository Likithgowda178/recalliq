import { Suspense } from "react";

import { ButtonLink } from "@/components/shared/button-link";
import { BrandLink } from "@/components/shared/brand";
import { ThemeSelector } from "@/components/shared/theme-selector";
import { hasSessionCookie } from "@/lib/auth/session";

/** Header for public pages. The app itself uses AppShell. */
export function SiteHeader() {
  return (
    <header className="border-b">
      <div className="mx-auto flex h-16 w-full max-w-page items-center justify-between gap-4 px-page">
        <BrandLink />
        <nav aria-label="Account" className="flex items-center gap-1 sm:gap-2">
          <ThemeSelector />
          <Suspense fallback={<SignedOutLinks />}>
            <AccountLinks />
          </Suspense>
        </nav>
      </div>
    </header>
  );
}

async function AccountLinks() {
  if (!(await hasSessionCookie())) return <SignedOutLinks />;
  return (
    <ButtonLink href="/dashboard" variant="outline" size="lg">
      Open dashboard
    </ButtonLink>
  );
}

function SignedOutLinks() {
  return (
    <>
      <ButtonLink href="/login" variant="ghost" size="lg">
        Log in
      </ButtonLink>
      <ButtonLink
        href="/register"
        variant="outline"
        size="lg"
        className="max-sm:hidden"
      >
        Create account
      </ButtonLink>
    </>
  );
}
