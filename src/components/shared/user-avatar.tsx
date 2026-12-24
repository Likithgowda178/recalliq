import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

/** The first letters of the first and last word of a name. */
export function getInitials(name: string) {
  const words = name.trim().split(/\s+/);
  const picked = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return picked
    .map((word) => [...word][0] ?? "")
    .join("")
    .toUpperCase();
}

type UserAvatarProps = {
  name: string;
  image: string | null;
  size?: "default" | "sm" | "lg";
};

/** Decorative: always show the name in text next to it, or label the button. */
export function UserAvatar({ name, image, size }: UserAvatarProps) {
  return (
    <Avatar size={size}>
      {image ? (
        <AvatarImage src={image} alt="" referrerPolicy="no-referrer" />
      ) : null}
      <AvatarFallback aria-hidden="true">{getInitials(name)}</AvatarFallback>
    </Avatar>
  );
}
