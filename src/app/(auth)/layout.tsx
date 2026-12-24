import { SiteHeader } from "@/components/layout/site-header";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 justify-center px-page py-10 sm:py-16">
        <div className="w-full max-w-auth">{children}</div>
      </main>
    </>
  );
}
