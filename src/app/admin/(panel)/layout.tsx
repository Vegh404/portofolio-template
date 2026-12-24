import { LogOut } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { AdminNav } from "@/components/admin/admin-nav";
import { Refresh } from "@/components/admin/refresh";
import { ThemeToggle } from "@/components/theme-toggle";
import { Slashes } from "@/components/ui";
import { site } from "@/content/site";
import { requireUser } from "@/server/session";
import { logoutAction } from "../actions";

export default async function PanelLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  return (
    <div className="admin">
      <a className="skip" href="#content">
        Skip to content
      </a>
      <aside>
        <Link className="logo" href="/" aria-label={`${site.handle}, public site`}>
          <Slashes />
          {site.handle}
          <i>.</i>
        </Link>
        <AdminNav />
        <div className="account">
          <span>{user.username}</span>
          <ThemeToggle />
          <form action={logoutAction}>
            <button className="toggle" aria-label="Sign out" title="Sign out">
              <LogOut aria-hidden="true" />
            </button>
          </form>
        </div>
      </aside>
      <main id="content">{children}</main>
      <Refresh />
    </div>
  );
}
