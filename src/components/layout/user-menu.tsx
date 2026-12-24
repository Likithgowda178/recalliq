"use client";

import Link from "next/link";
import { LogIn, Settings, UserPlus, UserRound } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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

/** Shows the signed-out menu. The authentication stage adds the user. */
export function UserMenu() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-lg"
            className="rounded-full"
            aria-label="Account menu"
          />
        }
      >
        <Avatar>
          <AvatarFallback>
            <UserRound className="size-4" aria-hidden="true" />
          </AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Not logged in</DropdownMenuLabel>
          <DropdownMenuItem render={<Link href="/login" />}>
            <LogIn aria-hidden="true" />
            Log in
          </DropdownMenuItem>
          <DropdownMenuItem render={<Link href="/register" />}>
            <UserPlus aria-hidden="true" />
            Create account
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href="/settings" />}>
          <Settings aria-hidden="true" />
          Settings
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
