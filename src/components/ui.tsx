import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Sprout, Truck, Wifi } from "lucide-react";
import type { ReactNode } from "react";
import type { Project } from "@/content/projects";

export function Slashes() {
  return (
    <svg className="slashes" viewBox="0 0 46 52" aria-hidden="true">
      <path d="M20 0h11L11 52H0zM36 0h10L33 34H23z" />
    </svg>
  );
}

/** The angled black label that opens every panel on the page. */
export function Label({ children, as: Tag = "p" }: { children: ReactNode; as?: "p" | "h2" }) {
  return (
    <Tag className="label">
      <span>{children}</span>
    </Tag>
  );
}

export function Mark({ project: { mark, icon } }: { project: Project }) {
  if (icon) {
    return (
      <span className="mark mark-drawn">
        <Image src={icon} alt="" sizes="96px" />
      </span>
    );
  }
  return (
    <span className={`mark mark-${mark}`} aria-hidden="true">
      {mark === "wifi" && <Wifi strokeWidth={2.75} />}
      {mark === "truck" && <Truck strokeWidth={2.25} />}
      {mark === "plant" && <Sprout strokeWidth={2.25} />}
      {mark === "play" && (
        <svg viewBox="0 0 24 24">
          <path fill="currentColor" d="M12 1.5 22.5 22.5h-5.4L12 11.7 6.9 22.5H1.5z" />
          <path fill="#e51d35" d="M10 15.2v7.6l6.4-3.8z" />
        </svg>
      )}
      {mark === "pdf" && (
        <svg viewBox="0 0 24 24">
          <path fill="#fff" d="M5 2h10l5 5v15H5z" />
          <path fill="#e51d35" d="M15 2v5h5zM7.5 12h10v6h-10z" />
          <text x="12.5" y="16.6" fontSize="4.6" fontWeight="900" textAnchor="middle" fill="#fff">
            PDF
          </text>
        </svg>
      )}
    </span>
  );
}

export function ProjectPanel({ project, index }: { project: Project; index: number }) {
  return (
    <article className="panel">
      <div className="panel-art">
        <div>
          <Image
            src={project.art}
            alt=""
            sizes="(max-width: 760px) 200vw, 720px"
            style={{ objectPosition: project.artFocus }}
          />
        </div>
      </div>
      <div className="panel-body">
        <Mark project={project} />
        <div>
          <h3>
            <Link href={`/projects/${project.slug}`}>{project.name}</Link>
          </h3>
          <p className="kind">{project.kind}</p>
        </div>
        <p className="summary">{project.summary}</p>
        <p className="panel-foot">
          <span className="status">{project.status}</span>
          <ArrowRight aria-hidden="true" />
        </p>
      </div>
      <span className="panel-no" aria-hidden="true">
        {index + 1}
      </span>
    </article>
  );
}
