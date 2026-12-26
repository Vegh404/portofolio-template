import { getSetting, setSetting } from "./db.ts";

type Image = { repository: string; tag: string; created: number; size: number; own: number; used: boolean };
type Volume = { name: string; size: number; used: boolean };
/** `own` is the part of an image that no other image shares: what deleting it really gives back. */
export type Storage = {
  at: number;
  images: Image[];
  volumes: Volume[];
  build_cache: number;
  docker: number;
  folders: { path: string; size: number }[];
};
export type Item = { name: string; size: number; reason: string; command?: string };

const isSize = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
const isText = (value: unknown): value is string => typeof value === "string" && value.length > 0 && value.length <= 300;
const isList = (value: unknown): value is Record<string, unknown>[] =>
  Array.isArray(value) && value.length <= 300 && value.every((item) => typeof item === "object" && item !== null);

/** Undefined: something is wrong with it. Null: not measured, or an older agent. */
export function parseStorage(input: unknown): Storage | null | undefined {
  if (input === undefined || input === null) return null;
  const { at, images, volumes, build_cache, docker, folders } = input as Record<string, unknown>;
  if (!isSize(at) || !isSize(build_cache) || !isSize(docker) || !isList(images) || !isList(volumes) || !isList(folders)) return undefined;
  if (!images.every((i) => isText(i.repository) && isText(i.tag) && isSize(i.created) && isSize(i.size) && isSize(i.own) && typeof i.used === "boolean")) return undefined;
  if (!volumes.every((v) => isText(v.name) && isSize(v.size) && typeof v.used === "boolean")) return undefined;
  if (!folders.every((f) => isText(f.path) && isSize(f.size))) return undefined;
  return {
    at,
    build_cache,
    docker,
    images: images.map(({ repository, tag, created, size, own, used }) => ({ repository, tag, created, size, own, used }) as Image),
    volumes: volumes.map(({ name, size, used }) => ({ name, size, used }) as Volume),
    folders: folders.map(({ path, size }) => ({ path, size }) as Storage["folders"][number]),
  };
}

export function saveStorage(storage: Storage | null) {
  if (storage) setSetting("storage", JSON.stringify(storage));
}

/**
 * The commands on the page are pasted into a root shell, so a name is only used in one if it is a plain
 * image name. Anything else could smuggle in a second command.
 */
const isPlainName = (name: string) => /^[a-z0-9][a-z0-9._\/-]*(:\d+\/[a-z0-9._\/-]+)?:[a-z0-9_][a-z0-9_.-]*$/i.test(name);

/** Versions of one part of an app: "app:api-3f9c21d" and "app:api-77ab01e" belong together, "app:web-3f9c21d" does not. */
const family = ({ repository, tag }: Image) => `${repository}:${tag.replace(/[0-9a-f]{7,64}$/, "")}`;

/** Whatever is not clearly recognised ends up under "check". */
export function sortStorage({ images, volumes, build_cache, docker, folders }: Storage, diskUsed: number) {
  const safe: Item[] = [];
  const check: Item[] = [];
  const keep: Item[] = [];

  const running = new Set(images.filter((i) => i.used).map(family));
  const spared = new Set<string>();
  for (const image of images.toSorted((a, b) => b.created - a.created)) {
    const name = image.tag === "<none>" ? "Image without a name" : `${image.repository}:${image.tag}`;
    if (image.used) {
      keep.push({ name, size: image.size, reason: "A container uses this image." });
    } else if (!running.has(family(image)) || !isPlainName(name)) {
      check.push({ name, size: image.own, reason: "No container uses it, but it is not an older version of a running app either." });
    } else if (!spared.has(family(image))) {
      spared.add(family(image));
      check.push({ name, size: image.own, reason: "The newest version that is not running. Keep it if you may need to go back." });
    } else {
      safe.push({ name, size: image.own, reason: "An old version. A newer one is kept for going back.", command: `docker image rm ${name}` });
    }
  }
  if (build_cache > 0) safe.push({ name: "Docker build cache", size: build_cache, reason: "Only makes the next build faster.", command: "docker builder prune" });

  for (const volume of volumes) {
    keep.push({ name: volume.name, size: volume.size, reason: volume.used ? "Volume with the data of an app." : "Volume without a container. It can still hold data." });
  }

  const folder = (path: string) => folders.find((f) => f.path === path)?.size;
  const apt = folder("/var/cache/apt/archives");
  const journal = folder("/var/log/journal") ?? 0;
  const logs = folder("/var/log");
  if (apt) safe.push({ name: "apt cache", size: apt, reason: "Installers of packages that are already installed.", command: "apt-get clean" });
  if (journal) check.push({ name: "System journal", size: journal, reason: "Logs of the system and its services. Useful when something breaks." });
  if (logs !== undefined) check.push({ name: "Other logs in /var/log", size: Math.max(0, logs - journal), reason: "Includes sign-in logs that fail2ban may read." });
  for (const { path, size } of folders) {
    if (!["/var/cache/apt/archives", "/var/log/journal", "/var/log"].includes(path)) keep.push({ name: path, size, reason: "Your backups." });
  }
  const known = docker + folders.reduce((sum, f) => sum + (f.path === "/var/log/journal" ? 0 : f.size), 0);
  if (diskUsed > known) check.push({ name: "Everything else", size: diskUsed - known, reason: "The system itself, programs and files this page does not know." });

  for (const list of [safe, check, keep]) list.sort((a, b) => b.size - a.size);
  return { safe, check, keep };
}

export const storageStats = () => JSON.parse(getSetting("storage") ?? "null") as Storage | null;
