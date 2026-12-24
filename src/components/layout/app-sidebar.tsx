"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";

import { BrandMark } from "@/components/shared/brand";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  mainNavigation,
  settingsItem,
  type NavItem,
} from "@/config/navigation";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

export function AppSidebar() {
  return (
    <Sidebar collapsible="icon">
      <nav aria-label="Main" className="flex min-h-0 flex-1 flex-col">
        <SidebarHeader className="h-14 justify-center border-b px-2.5">
          <Link
            href="/"
            aria-label={`${siteConfig.name} home`}
            className="flex w-fit items-center gap-2 rounded-md font-semibold tracking-tight"
          >
            <BrandMark />
            <span className="group-data-[collapsible=icon]:hidden">
              {siteConfig.name}
            </span>
          </Link>
        </SidebarHeader>
        {/* The address of a single record is not known while prerendering.
            Until it is, the links are there but none is marked. */}
        <Suspense fallback={<NavigationLinks pathname="" />}>
          <CurrentNavigationLinks />
        </Suspense>
      </nav>
    </Sidebar>
  );
}

function CurrentNavigationLinks() {
  return <NavigationLinks pathname={usePathname()} />;
}

function NavigationLinks({ pathname }: { pathname: string }) {
  return (
    <>
      <SidebarContent>
        {mainNavigation.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-0.5">
                {group.items.map((item) => (
                  <NavMenuItem
                    key={item.href}
                    item={item}
                    pathname={pathname}
                  />
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter className="border-t">
        <SidebarMenu>
          <NavMenuItem item={settingsItem} pathname={pathname} />
        </SidebarMenu>
      </SidebarFooter>
    </>
  );
}

function NavMenuItem({ item, pathname }: { item: NavItem; pathname: string }) {
  const { setOpenMobile, state, isMobile } = useSidebar();
  const [expanded, setExpanded] = useState(true);

  const closeDrawer = () => setOpenMobile(false);
  const isCurrent = pathname === item.href;
  const hasCurrentChild =
    item.children?.some((child) => child.href === pathname) ?? false;
  // A section without child links also covers the pages of its records.
  const isInSection = !item.children && pathname.startsWith(`${item.href}/`);
  // Child links are hidden in these states, so the parent marks the section.
  const childrenHidden = !expanded || (state === "collapsed" && !isMobile);

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        tooltip={item.title}
        isActive={
          isCurrent || isInSection || (hasCurrentChild && childrenHidden)
        }
        className="max-md:h-10"
        render={
          <Link
            href={item.href}
            aria-current={isCurrent ? "page" : undefined}
            onClick={closeDrawer}
          />
        }
      >
        <item.icon aria-hidden="true" />
        <span>{item.title}</span>
      </SidebarMenuButton>
      {item.children ? (
        <>
          <SidebarMenuAction
            aria-label={`${expanded ? "Hide" : "Show"} ${item.title} pages`}
            aria-expanded={expanded}
            onClick={() => setExpanded((value) => !value)}
            className="max-md:top-2.5!"
          >
            <ChevronDown
              className={cn("transition-transform", !expanded && "-rotate-90")}
              aria-hidden="true"
            />
          </SidebarMenuAction>
          {expanded ? (
            <SidebarMenuSub className="mt-0.5 mr-0 pr-0">
              {item.children.map((child) => (
                <SidebarMenuSubItem key={child.href}>
                  <SidebarMenuSubButton
                    isActive={pathname === child.href}
                    className="max-md:h-10"
                    render={
                      <Link
                        href={child.href}
                        aria-current={
                          pathname === child.href ? "page" : undefined
                        }
                        onClick={closeDrawer}
                      />
                    }
                  >
                    <span>{child.title}</span>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
              ))}
            </SidebarMenuSub>
          ) : null}
        </>
      ) : null}
    </SidebarMenuItem>
  );
}
