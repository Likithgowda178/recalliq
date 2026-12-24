"use client";

import { Fragment } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { getNavigationTrail } from "@/config/navigation";

const home = { title: "Dashboard", href: "/dashboard" };

export function AppBreadcrumbs() {
  const trail = getNavigationTrail(usePathname());
  if (trail.length === 0) return null;

  const items = trail[0].href === home.href ? trail : [home, ...trail];

  return (
    <Breadcrumb className="min-w-0">
      <BreadcrumbList className="flex-nowrap">
        {items.map((item, index) => {
          const isCurrent = index === items.length - 1;
          // Phones show only the current page. The drawer holds the rest.
          return (
            <Fragment key={item.href}>
              <BreadcrumbItem
                className={isCurrent ? "min-w-0" : "hidden shrink-0 sm:flex"}
              >
                {isCurrent ? (
                  <BreadcrumbPage className="truncate">
                    {item.title}
                  </BreadcrumbPage>
                ) : (
                  <BreadcrumbLink render={<Link href={item.href} />}>
                    {item.title}
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
              {isCurrent ? null : (
                <BreadcrumbSeparator className="hidden sm:block" />
              )}
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
