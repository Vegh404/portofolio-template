import Image from "next/image";
import Link from "next/link";
import { type CSSProperties, Fragment } from "react";
import hero from "@/assets/hero.webp";
import heroNight from "@/assets/hero-night.webp";
import portrait from "@/assets/portrait.webp";
import seated from "@/assets/seated.webp";
import { Scene } from "@/components/scene";
import { Label, ProjectPanel, Slashes } from "@/components/ui";
import { projects } from "@/content/projects";
import { site } from "@/content/site";

const line = "Someone is doing this by hand. It could be simpler.";
const portraitAlt = `Manga portrait of ${site.owner}, wearing glasses and a hoodie`;

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="hero-portrait">
          <Image
            className="when-paper"
            src={hero}
            alt={portraitAlt}
            sizes="(max-width: 760px) 100vw, (max-width: 1248px) 50vw, 624px"
            preload
          />
          {/* Loaded up front, so switching themes never shows an empty panel */}
          <Image
            className="when-night"
            src={heroNight}
            alt={portraitAlt}
            sizes="(max-width: 760px) 100vw, (max-width: 1248px) 50vw, 624px"
            loading="eager"
            fetchPriority="low"
          />
        </div>
        <div className="hero-copy">
          <h1 className="wordmark">
            <Slashes />
            <span>
              {site.handle}
              <i>.</i>
            </span>
          </h1>
          <p className="kana" lang="ja">
            {site.kana}
          </p>
          <p className="descriptor">{site.descriptor}</p>
          <p className="roles">{site.roles.join(" ")}</p>
          <p className="intro">
            I&apos;m {site.owner}. {site.intro}
          </p>
          <p className="actions">
            <Link className="btn btn-red" href="/projects">
              See my projects
            </Link>
            <Link className="btn" href="/about">
              About me
            </Link>
          </p>
        </div>
        <div className="hero-inset">
          <Image src={seated} alt="" sizes="(max-width: 760px) 250vw, (max-width: 1248px) 50vw, 624px" />
        </div>
      </section>

      <section className="wrap section">
        <Label as="h2">Projects</Label>
        <div className="panels">
          {projects.map((p, i) => (
            <ProjectPanel key={p.slug} project={p} index={i} />
          ))}
        </div>
      </section>

      <Scene className="burst">
        <div className="wrap burst-grid">
          <div className="burst-art">
            <Image src={portrait} alt="" sizes="(max-width: 760px) 100vw, 60vw" />
          </div>
          <div className="bubble">
            <h2>
              {line.split(" ").map((word, i) => (
                <Fragment key={i}>
                  <span style={{ "--i": i } as CSSProperties}>{word}</span>{" "}
                </Fragment>
              ))}
            </h2>
            <p>That is how most of my projects start.</p>
            <Link className="text-link" href="/about">
              Read my story
            </Link>
            <svg className="tail" viewBox="0 0 64 64" aria-hidden="true">
              <path d="M12 0 0 60 52 14" />
            </svg>
          </div>
        </div>
      </Scene>
    </>
  );
}
