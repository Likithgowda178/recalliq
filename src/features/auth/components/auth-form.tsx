import Link from "next/link";

import { LoginForm } from "@/features/auth/components/login-form";
import { RegisterForm } from "@/features/auth/components/register-form";

const content = {
  login: {
    title: "Log in",
    description: "Pick up your practice where you left it.",
    switchText: "New to RecallIQ?",
    switchLabel: "Create account",
    switchHref: "/register",
    form: LoginForm,
  },
  register: {
    title: "Create account",
    description: "RecallIQ is free. There are no paid plans.",
    switchText: "Already have an account?",
    switchLabel: "Log in",
    switchHref: "/login",
    form: RegisterForm,
  },
} as const;

export function AuthForm({ mode }: { mode: keyof typeof content }) {
  const { form: Form, ...text } = content[mode];

  return (
    <>
      <h1 className="text-page-title">{text.title}</h1>
      <p className="mt-1 text-muted-foreground">{text.description}</p>
      <Form />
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
