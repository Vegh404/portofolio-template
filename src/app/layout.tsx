import type { Metadata, Viewport } from "next";
import Image from "next/image";
import { Inter, Noto_Sans_JP, Space_Grotesk } from "next/font/google";
import Link from "next/link";
import type { ReactNode } from "react";
import village from "@/assets/village.webp";
import { NavLinks } from "@/components/nav-links";
import { PageEnter } from "@/components/page-enter";
import { ThemeToggle } from "@/components/theme-toggle";
import { Label, Slashes } from "@/components/ui";
import { site, socials } from "@/content/site";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-inter" });
const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-grotesk" });
const jp = Noto_Sans_JP({ weight: "700", preload: false, variable: "--font-jp" });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.owner} (${site.handle})`, template: `%s | ${site.handle}` },
  description: `${site.roles.join(" ")} ${site.intro}`,
  openGraph: { type: "website", siteName: site.handle },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

// Runs before first paint so a saved dark theme never flashes white.
const themeScript = `try{if(localStorage.getItem("theme")==="night")document.documentElement.dataset.theme="night"}catch{}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      data-theme="paper"
      className={`${inter.variable} ${grotesk.variable} ${jp.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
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
      </body>
    </html>
  );
}
