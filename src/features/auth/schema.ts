import { z } from "zod";

export const loginSchema = z.object({
  email: z.email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

export const newPasswordSchema = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(128, "Use at most 128 characters.");

export const registrationSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Enter your name.")
      .max(80, "Use at most 80 characters."),
    email: z.email("Enter a valid email address."),
    password: newPasswordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "The passwords do not match.",
  });

export type LoginValues = z.infer<typeof loginSchema>;
export type RegistrationValues = z.infer<typeof registrationSchema>;

/** Only paths inside this app are followed after login. */
export function getSafeNextPath(value: string | null | undefined) {
  if (!value || !value.startsWith("/")) return "/dashboard";
  try {
    // Browsers read "/\\host" and "//host" as another site.
    const url = new URL(value, "http://internal.invalid");
    if (url.origin !== "http://internal.invalid") return "/dashboard";
    return `${url.pathname}${url.search}`;
  } catch {
    return "/dashboard";
  }
}
