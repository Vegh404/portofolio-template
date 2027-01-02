import { projects, type Project } from "./projects";
import { site } from "./site";

export type Monitor = { id: string; name: string; url: string; healthUrl?: string; project?: Project };

/** What the admin area watches: this site, and every project with a public address. */
export const monitors: Monitor[] = [
  { id: "site", name: site.handle, url: site.url },
  ...projects.flatMap((project) => (project.url ? [{ id: project.slug, name: project.name, url: project.url, healthUrl: project.healthUrl, project }] : [])),
];
