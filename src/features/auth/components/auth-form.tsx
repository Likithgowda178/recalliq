import Link from "next/link";

import { Notice } from "@/components/shared/notice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/features/auth/components/password-input";

const content = {
  login: {
    title: "Log in",
    description: "Pick up your practice where you left it.",
    submit: "Log in",
    switchText: "New to RecallIQ?",
    switchLabel: "Create account",
    switchHref: "/register",
  },
  register: {
    title: "Create account",
    description: "RecallIQ is free. There are no paid plans.",
    submit: "Create account",
    switchText: "Already have an account?",
    switchLabel: "Log in",
    switchHref: "/login",
  },
} as const;

/**
 * Layout only. Accounts do not exist yet, so the submit button is disabled,
 * which also stops the browser from submitting when Enter is pressed.
 */
export function AuthForm({ mode }: { mode: keyof typeof content }) {
  const text = content[mode];
  const isRegister = mode === "register";

  return (
    <>
      <h1 className="text-page-title">{text.title}</h1>
      <p className="mt-1 text-muted-foreground">{text.description}</p>

      <Notice id="accounts-notice" className="mt-6">
        Accounts are not available yet. You can{" "}
        <Link
          href="/dashboard"
          className="font-medium text-primary underline underline-offset-4"
        >
          look around the app
        </Link>{" "}
        without one.
      </Notice>

      <form method="post" className="mt-6 space-y-4">
        {isRegister ? (
          <div className="space-y-1.5">
            <Label htmlFor="name">Name</Label>
            <Input id="name" autoComplete="name" className="h-10" />
          </div>
        ) : null}
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            className="h-10"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <PasswordInput
            id="password"
            autoComplete={isRegister ? "new-password" : "current-password"}
          />
        </div>
        {isRegister ? (
          <div className="space-y-1.5">
            <Label htmlFor="confirm-password">Confirm password</Label>
            <PasswordInput id="confirm-password" autoComplete="new-password" />
          </div>
        ) : null}
        <Button
          type="submit"
          disabled
          aria-describedby="accounts-notice"
          className="h-10 w-full"
        >
          {text.submit}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        {text.switchText}{" "}
        <Link
          href={text.switchHref}
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          {text.switchLabel}
        </Link>
      </p>
    </>
  );
}
