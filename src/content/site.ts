/** Everything personal lives here. Fork the repo, edit this file, and it is your site. */
export const site = {
  url: "https://hwasalty.com",
  /** Times in the admin area are shown in this time zone. */
  timeZone: "Asia/Jakarta",
  handle: "hwasalty",
  kana: "ハワソルティ",
  owner: "Yono Nugroho",
  descriptor: "Personal Digital Hub",
  roles: ["IT Support.", "Developer.", "Problem Solver."],
  intro:
    "I keep networks and servers running, and I build the apps that make the work around them easier.",
  about: [
    "I work in IT support and infrastructure: networks, servers and the people who depend on them. Being close to everyday problems is what got me into building software.",
    "Most of my projects start the same way. Someone is doing a job by hand, on paper or over chat, and it could be simpler. So I make a tool for it.",
    "Away from the keyboard, I look for ideas in manga, anime, games and the small details of everyday life.",
  ],
  skills: [
    { name: "IT Support", note: "Keeping people and their machines working" },
    { name: "Networking", note: "Routers, Wi-Fi and the links between them" },
    { name: "Server Admin", note: "VPS setup, services and upkeep" },
    { name: "Programming", note: "Currently learning Rust. The backend of PDF Studio is written in it." },
    { name: "Web Development", note: "Apps for real, everyday workflows" },
    { name: "Automation", note: "Handing repeated work to a script" },
  ],
};

/** Leave `url` empty to hide a link until you have one. */
const allSocials = [
  { label: "GitHub", url: "https://github.com/Vegh404" },
  { label: "Instagram", url: "https://www.instagram.com/hwasalty_" },
  { label: "LinkedIn", url: "https://www.linkedin.com/in/yono-nugroho-1682a3137" },
  { label: "Steam", url: "https://steamcommunity.com/id/hwasalty" },
];

export const socials = allSocials.filter((s) => s.url);

/** Discord has no public profile links, so visitors copy the username. Leave it empty to hide it. */
export const discord = "hwasalty";
