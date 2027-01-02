import type { StaticImageData } from "next/image";
import animora from "@/assets/animora.webp";
import desk from "@/assets/desk.webp";
import foremanIcon from "@/assets/icon-foreman.webp";
import pdfIcon from "@/assets/icon-pdf.webp";
import queueIcon from "@/assets/icon-queue.webp";
import wifiIcon from "@/assets/icon-wifi.webp";
import mill from "@/assets/mill.webp";
import palms from "@/assets/palms.webp";
import tower from "@/assets/tower.webp";

export type Project = {
  slug: string;
  name: string;
  kind: string;
  status: string;
  mark: "wifi" | "pdf" | "truck" | "plant" | "play";
  /** Drawn icon. Replaces the simple mark when set. */
  icon?: StaticImageData;
  summary: string;
  story: string[];
  features: string[];
  tags: string[];
  /** Optional details. Anything left out is not shown. */
  role?: string;
  stack?: string[];
  url?: string;
  /** Checked by the admin area instead of `url`. Useful if it also tests the database. */
  healthUrl?: string;
  /** Link to the source code, if it is public. */
  source?: string;
  art: StaticImageData;
  artAlt: string;
  /** Part of the art to keep in view when it is cropped, as a CSS object-position. */
  artFocus?: string;
};

export const projects: Project[] = [
  {
    slug: "nyambungnet",
    name: "NyambungNet",
    kind: "Wi-Fi hotspot management",
    status: "Live",
    mark: "wifi",
    icon: wifiIcon,
    summary: "Creates, prints and tracks Wi-Fi vouchers for an internet provider, all from one dashboard.",
    story: [
      "Selling hotspot access means making vouchers, handing them out and knowing which ones have been used. NyambungNet does that from the browser and talks to the MikroTik router directly.",
      "Vouchers are generated in batches and printed with a QR code. The dashboard then follows who is online, what has been used and how much was earned.",
      "It is a client project, and the client uses it in production.",
    ],
    features: [
      "Batch voucher generation",
      "Printable vouchers with QR codes",
      "Voucher and online user tracking",
      "Revenue reports",
    ],
    tags: ["Client project", "Web app", "Networking"],
    stack: ["Laravel", "PostgreSQL", "React", "TypeScript", "Tailwind CSS", "MikroTik API", "Docker"],
    url: "https://nyambung-net.store",
    art: tower,
    artAlt: "Manga drawing of a telecom tower and its equipment shelter, with mountains behind",
    artFocus: "82% 0%",
  },
  {
    slug: "pdf-studio",
    name: "PDF Studio",
    kind: "PDF and Office tools",
    status: "Live",
    mark: "pdf",
    icon: pdfIcon,
    summary: "Merge, edit, convert and compress documents in the browser, on a Rust backend.",
    story: [
      "PDF Studio puts everyday document work in one web app. There is no account to create, and every file expires 30 minutes after the first upload.",
      "The backend is written in Rust. A web API takes the uploads, and a separate worker hands each document to the right engine: qpdf, PDFium, LibreOffice or Tesseract.",
      "It installs as an app, works in Indonesian and English, and runs on Docker Compose.",
    ],
    features: [
      "Merge, split and organize pages",
      "Convert between PDF, Office and images",
      "Compress PDFs",
      "Edit PDFs",
      "Read text from scans with OCR",
      "Admin dashboard",
    ],
    tags: ["Personal project", "Web app"],
    stack: ["Rust", "Axum", "SQLx", "PostgreSQL", "React", "TypeScript", "Tailwind CSS"],
    url: "https://pdf-studio.hwasalty.com",
    art: desk,
    artAlt: "Manga drawing of a desk with a laptop, books and a steaming mug",
    artFocus: "42% 45%",
  },
  {
    slug: "smart-queue",
    name: "Smart Queue",
    kind: "Vehicle queue management",
    status: "Live",
    mark: "truck",
    icon: queueIcon,
    summary: "Trucks book a slot, check in by QR code and get called when it is their turn at the mill.",
    story: [
      "Trucks bring fresh palm fruit to the mill and have to wait their turn. Smart Queue puts that whole line on a screen, from booking a slot to driving onto the weighbridge.",
      "Suppliers, drivers, security, weighbridge operators and mill admins all use the same installable web app. Each role sees only what it needs, and notifications keep people up to date.",
    ],
    features: [
      "Slot booking",
      "QR code check-in",
      "Live queue and vehicle calling",
      "Push notifications",
      "Dashboards for each role",
    ],
    tags: ["Operations", "Installable web app"],
    stack: ["Laravel", "PostgreSQL", "React", "TypeScript", "PWA", "Web Push"],
    url: "https://smart-queue.id",
    art: mill,
    artAlt: "Manga drawing of a palm oil mill with smoke rising from its chimney",
    artFocus: "45% 60%",
  },
  {
    slug: "foreman-inspection",
    name: "Foreman Inspection",
    kind: "Digital field inspection",
    status: "In development",
    mark: "plant",
    icon: foremanIcon,
    summary: "Replaces a foreman's paper inspection book with an Android app that works without a signal.",
    story: [
      "Plantation foremen inspect the harvest out in the field. Their findings used to go into a paper book, and there is often no signal between the palms.",
      "The Android app saves everything on the phone first, then sends it by itself once there is a connection. In the office, a web dashboard is used to review, correct and export the results.",
    ],
    features: [
      "Fully offline inspections",
      "Automatic background sync",
      "Review and correction history",
      "Finding trends and rankings",
      "Excel reports",
    ],
    tags: ["Plantation", "Android app", "Web dashboard"],
    stack: ["Flutter", "SQLite", "Laravel", "Filament", "PostgreSQL"],
    art: palms,
    artAlt: "Manga drawing of a dirt road running through an oil palm plantation",
    artFocus: "70% 45%",
  },
  {
    slug: "animora",
    name: "Animora",
    kind: "Anime catalog",
    status: "Live",
    mark: "play",
    summary: "Brings the anime that is officially free on YouTube together in one tidy catalog.",
    story: [
      "Licensed channels put full anime series on YouTube, but the episodes are scattered over playlists and uploads. Animora sorts them by title and season, so viewers in Indonesia can pick a show and start watching.",
      "Videos play through YouTube's own embedded player and are never copied or hosted again. Animora remembers where you stopped and keeps your watchlist in sync between devices.",
      "Animora is an independent project. It is not affiliated with YouTube, AniList or the channels it lists.",
    ],
    features: [
      "Search, filters and season pages",
      "Continue watching",
      "Release schedule",
      "Watchlist synced between devices",
      "Automatic catalog updates",
    ],
    tags: ["Personal project", "Web app", "Anime"],
    stack: ["Go", "PostgreSQL", "Next.js", "React", "TypeScript", "Tailwind CSS", "Docker"],
    url: "https://animora.hwasalty.com",
    healthUrl: "https://animora.hwasalty.com/api/v1/health",
    art: animora,
    artAlt: "Manga collage of anime characters, cherry blossoms and a sleeping cat around the Animora logo",
    artFocus: "49% 42%",
  },
];
