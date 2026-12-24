import { ButtonLink } from "@/components/shared/button-link";
import { BrandLink } from "@/components/shared/brand";
import { ThemeSelector } from "@/components/shared/theme-selector";

/** Header for public pages. The app itself uses AppShell. */
export function SiteHeader() {
  return (
    <header className="border-b">
      <div className="mx-auto flex h-16 w-full max-w-page items-center justify-between gap-4 px-page">
        <BrandLink />
        <nav aria-label="Account" className="flex items-center gap-1 sm:gap-2">
          <ThemeSelector />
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
        </nav>
      </div>
    </header>
  );
}
