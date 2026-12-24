import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import desk from "@/assets/desk.webp";
import { LoginForm } from "@/components/admin/forms";
import { ThemeToggle } from "@/components/theme-toggle";
import { Slashes } from "@/components/ui";
import { site } from "@/content/site";
import { currentUser } from "@/server/session";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await currentUser()) redirect("/admin");
  return (
    <main className="login">
      <div className="login-art">
        <Image src={desk} alt="" sizes="(max-width: 860px) 100vw, 60vw" preload />
      </div>
      <div className="login-side">
        <header>
          <Link className="logo" href="/" aria-label={`${site.handle}, home`}>
            <Slashes />
            {site.handle}
            <i>.</i>
          </Link>
          <ThemeToggle />
        </header>
        <div>
          <h1>Behind the panels</h1>
          <p>Sign in to see how the apps and the server are doing.</p>
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
