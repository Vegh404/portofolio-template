import type { MetadataRoute } from "next";
import { projects } from "@/content/projects";
import { site } from "@/content/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["", "/projects", "/about", ...projects.map((p) => `/projects/${p.slug}`)];
  return paths.map((path) => ({ url: `${site.url}${path}` }));
}
