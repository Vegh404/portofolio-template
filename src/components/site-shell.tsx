import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import village from "@/assets/village.webp";
import { CopyButton } from "@/components/copy-button";
import { NavLinks } from "@/components/nav-links";
import { PageEnter } from "@/components/page-enter";
import { ThemeToggle } from "@/components/theme-toggle";
import { Label, Slashes } from "@/components/ui";
import { discord, site, socials } from "@/content/site";

/** Header and footer of the public pages. */
export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <>
      <a className="skip" href="#content">
        Skip to content
      </a>
      <header className="site-head">
        <div className="wrap">
          <Link className="logo" href="/" aria-label={`${site.handle}, home`}>
            <Slashes />
            {site.handle}
            <i>.</i>
          </Link>
          <NavLinks />
          <ThemeToggle />
        </div>
      </header>
      <main id="content">
        <PageEnter>{children}</PageEnter>
      </main>
      <footer className="site-foot">
        <div className="wrap contact" id="contact">
          <Label as="h2">Contact</Label>
          <p className="contact-line">Got a problem worth solving?</p>
          <ul className="socials">
            {socials.map((s) => (
              <li key={s.label}>
                <a className="btn" href={s.url} target="_blank" rel="noreferrer">
                  Find me on {s.label}
                </a>
              </li>
            ))}
            {discord && (
              <li>
                <CopyButton label="Discord" value={discord} />
              </li>
            )}
          </ul>
        </div>
        <div className="foot-art">
          <Image src={village} alt="" sizes="100vw" />
        </div>
        <p className="wrap foot-line">
          <span>
            © {new Date().getFullYear()} {site.owner}
          </span>
          <span lang="ja">{site.kana}</span>
        </p>
      </footer>
    </>
  );
}
