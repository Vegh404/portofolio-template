"use client";

import { Activity, Boxes, HardDrive, LayoutDashboard, Server, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/admin", label: "Overview", Icon: LayoutDashboard },
  { href: "/admin/apps", label: "Apps", Icon: Boxes },
  { href: "/admin/server", label: "Server", Icon: Server },
  { href: "/admin/storage", label: "Storage", Icon: HardDrive },
  { href: "/admin/activity", label: "Activity", Icon: Activity },
  { href: "/admin/settings", label: "Settings", Icon: Settings },
];

export function AdminNav() {
  const path = usePathname();
  return (
    <nav aria-label="Admin">
      {links.map(({ href, label, Icon }) => (
        <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>
          <Icon aria-hidden="true" />
          {label}
        </Link>
      ))}
    </nav>
  );
}
