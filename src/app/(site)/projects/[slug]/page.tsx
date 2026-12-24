import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ExternalLink } from "lucide-react";
import { Label, Mark } from "@/components/ui";
import { projects } from "@/content/projects";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return projects.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const project = projects.find((p) => p.slug === slug);
  return project ? { title: project.name, description: project.summary } : {};
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const index = projects.findIndex((p) => p.slug === slug);
  if (index < 0) notFound();
  const project = projects[index];
  const next = projects[(index + 1) % projects.length];

  return (
    <article className="page">
      <div className="splash">
        <Image
          src={project.art}
          alt={project.artAlt}
          sizes="(max-width: 760px) 250vw, 1248px"
          style={{ objectPosition: project.artFocus }}
          preload
        />
      </div>
      <div className="wrap">
        <header className="project-head">
          <Mark project={project} />
          <div>
            <h1>{project.name}</h1>
            <p>{project.kind}</p>
          </div>
        </header>
        <div className="project-grid">
          <div className="prose">
            <p className="lead">{project.summary}</p>
            {project.story.map((text) => (
              <p key={text}>{text}</p>
            ))}
            <div className="actions">
              {project.url && (
                <a className="btn btn-red" href={project.url} target="_blank" rel="noreferrer">
                  Open {project.name} <ExternalLink aria-hidden="true" />
                </a>
              )}
              {project.source && (
                <a className="btn" href={project.source} target="_blank" rel="noreferrer">
                  View the code <ExternalLink aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
          <aside className="facts">
            <Label as="h2">What it covers</Label>
            <ul>
              {project.features.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
            <dl>
              <dt>Status</dt>
              <dd>{project.status}</dd>
              <dt>Type</dt>
              <dd>{project.tags.join(", ")}</dd>
              {project.role && (
                <>
                  <dt>Role</dt>
                  <dd>{project.role}</dd>
                </>
              )}
              {project.stack && (
                <>
                  <dt>Stack</dt>
                  <dd>{project.stack.join(", ")}</dd>
                </>
              )}
            </dl>
          </aside>
        </div>
        <Link className="next-up" href={`/projects/${next.slug}`}>
          <span>Next project</span>
          <strong>{next.name}</strong>
          <ArrowRight aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
