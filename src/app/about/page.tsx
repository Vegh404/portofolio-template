import type { Metadata } from "next";
import Image from "next/image";
import portrait from "@/assets/portrait.webp";
import valley from "@/assets/valley.webp";
import { Label } from "@/components/ui";
import { site } from "@/content/site";

export const metadata: Metadata = {
  title: "About",
  description: `About ${site.owner}: IT support, infrastructure and software projects.`,
};

export default function About() {
  return (
    <div className="page">
      <div className="wrap about">
        <div className="about-art">
          <Image
            src={portrait}
            alt={`Manga drawing of ${site.owner} making a peace sign`}
            sizes="(max-width: 760px) 100vw, 600px"
            preload
          />
        </div>
        <div className="prose">
          <h1>{site.owner}</h1>
          <p className="lead">Also known as {site.handle}.</p>
          {site.about.map((text) => (
            <p key={text}>{text}</p>
          ))}
        </div>
      </div>
      <div className="strip">
        <Image src={valley} alt="" sizes="100vw" />
      </div>
      <section className="wrap section">
        <Label as="h2">What I do</Label>
        <dl className="skills">
          {site.skills.map((s) => (
            <div key={s.name}>
              <dt>{s.name}</dt>
              <dd>{s.note}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
