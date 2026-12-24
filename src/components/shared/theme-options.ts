import { Monitor, Moon, Sun, type LucideIcon } from "lucide-react";

export const themeOptions: {
  value: string;
  label: string;
  description: string;
  icon: LucideIcon;
}[] = [
  {
    value: "light",
    label: "Light",
    description: "Dark text on a light background.",
    icon: Sun,
  },
  {
    value: "dark",
    label: "Dark",
    description: "Light text on a dark background.",
    icon: Moon,
  },
  {
    value: "system",
    label: "System",
    description: "Follows your device setting.",
    icon: Monitor,
  },
];
