"use client";

import { useState } from "react";
import Link from "next/link";
import { LogOut, Settings } from "lucide-react";
import { toast } from "sonner";

import { getInitials, UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { authClient } from "@/lib/auth/client";
import { loadPage } from "@/lib/utils/leave-page";

type UserMenuProps = { name: string; email: string; image: string | null };

export function UserMenu({ name, email, image }: UserMenuProps) {
  const [leaving, setLeaving] = useState(false);

  async function logOut() {
    setLeaving(true);
    const { error } = await authClient.signOut().catch(() => ({ error: {} }));
    if (error) {
      setLeaving(false);
      toast.error("You could not be logged out. Try again.");
      return;
    }
    loadPage("/login");
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-lg"
            className="rounded-full"
            // Starts with the visible initials, so voice control finds it.
            aria-label={`${getInitials(name)}: Account menu`}
          />
        }
      >
        <UserAvatar name={name} image={image} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            <span className="block truncate text-sm text-foreground">
              {name}
            </span>
            <span className="block truncate font-normal">{email}</span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href="/settings" />}>
          <Settings aria-hidden="true" />
          Settings
        </DropdownMenuItem>
        <DropdownMenuItem disabled={leaving} onClick={logOut}>
          <LogOut aria-hidden="true" />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
