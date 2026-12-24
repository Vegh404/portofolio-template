import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import lost from "@/assets/lost.webp";
import { SiteShell } from "@/components/site-shell";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <SiteShell>
      <div className="page">
        <div className="lost">
          <div className="lost-art">
            <Image
              src={lost}
              alt="Manga drawing of someone resting under a wooden shelter, looking up at the clouds"
              sizes="(max-width: 600px) 210vw, (max-width: 999px) 105vw, 1248px"
              preload
            />
          </div>
          <div className="lost-copy">
            <h1>
              <b>404</b> Page not found
            </h1>
            <p>Sorry, the page you&apos;re looking for seems to have wandered off.</p>
            <Link href="/">Back to Home</Link>
          </div>
        </div>
      </div>
    </SiteShell>
  );
}
