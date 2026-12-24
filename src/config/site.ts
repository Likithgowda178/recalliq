export const siteConfig = {
  name: "RecallIQ",
  description:
    "A free platform for learning data structures and algorithms, tracking the problems you solve, and revising them before you forget.",
  url: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
} as const;
