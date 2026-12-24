import type { Metadata } from "next";
import { ProjectPanel } from "@/components/ui";
import { projects } from "@/content/projects";

export const metadata: Metadata = {
  title: "Projects",
  description: "Apps and systems built by Yono Nugroho, for clients and out of curiosity.",
};

export default function Projects() {
  return (
    <div className="wrap page">
      <header className="page-head">
        <h1>Projects</h1>
        <p>Client work, tools for the field, and things I made because I needed them.</p>
      </header>
      <div className="panels">
        {projects.map((p, i) => (
          <ProjectPanel key={p.slug} project={p} index={i} />
        ))}
      </div>
    </div>
  );
}
