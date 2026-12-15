
import fs from "node:fs";
import path from "node:path";

const config = JSON.parse(
  fs.readFileSync("profile/config.json", "utf8")
);

const dataPath = "profile/data/github.json";
const hasData = fs.existsSync(dataPath) &&
  fs.statSync(dataPath).size > 2;

const data = hasData
  ? JSON.parse(fs.readFileSync(dataPath, "utf8"))
  : {
      commits: 0,
      pullRequests: 0,
      issues: 0,
      stars: 0,
      repos: 0,
      followers: 0,
      languages: [],
      contributions: { totalContributions: 0, weeks: [] }
    };

const sample = !hasData;
const output = "profile/cards";
fs.mkdirSync(output, { recursive: true });

const themes = {
  light: {
    bg: "#FBF3EC", border: "#EAD3CC",
    text: "#1E0B0C", secondary: "#7A5E5A",
    squares: ["#F1E2DD", "#F7C6BF", "#F08A80", "#E1141A", "#9A0B10"]
  },
  dark: {
    bg: "#140A0B", border: "#2E1A1C",
    text: "#FBF3EC", secondary: "#A98F8B",
    squares: ["#24100F", "#5A0D12", "#9A1218", "#E1141A", "#FF5A5E"]
  }
};

function escapeXml(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;",
    '"': "&quot;", "'": "&apos;"
  })[char]);
}

function card(title, content, theme, width = 1280, height = 220) {
  const t = themes[theme];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="100%" height="100%" rx="20" fill="${t.bg}" stroke="${t.border}" stroke-width="3"/>
  <style>
    text { font-family: monospace; }
    .pixel { animation: pop 12s infinite; transform-box: fill-box; transform-origin: center; }
    @keyframes pop { 0%,8% { opacity:0; transform:scale(.2) } 18%,85% { opacity:1; transform:scale(1) } 95%,100% { opacity:0; transform:scale(.2) } }
    @media (prefers-reduced-motion: reduce) { .pixel { animation:none; opacity:1; transform:none; } }
  </style>
  <text x="40" y="55" font-size="27" font-weight="bold" fill="${t.text}">${escapeXml(title)}</text>
  ${content}
  ${sample ? `<text x="${width - 190}" y="${height - 20}" font-size="13" fill="${t.secondary}">Sample data</text>` : ""}
</svg>`;
}

function squares(theme, count = 40) {
  const t = themes[theme];
  return Array.from({ length: count }, (_, i) =>
    `<rect class="pixel" style="animation-delay:${i * 0.025}s" x="${40 + (i % 20) * 20}" y="${90 + Math.floor(i / 20) * 20}" width="14" height="14" rx="3" fill="${t.squares[i % 5]}"/>`
  ).join("");
}

function save(name, title, content, theme, width, height) {
  fs.writeFileSync(
    path.join(output, `${name}-${theme}.svg`),
    card(title, content, theme, width, height)
  );
}

for (const theme of ["light", "dark"]) {
  const t = themes[theme];

  save("header", config.name, `
    <text x="40" y="105" font-size="25" fill="${t.text}">${escapeXml(config.role)}</text>
    <text x="40" y="145" font-size="19" fill="${t.secondary}">${escapeXml(config.location)}</text>
    ${squares(theme)}
  `, theme, 1280, 240);

  const about = (config.about || []).map((line, i) =>
    `<text x="75" y="${105 + i * 32}" font-size="19" fill="${t.text}">● ${escapeXml(line)}</text>`
  ).join("");

  save("about", "git log --graph", about, theme);

  const stack = (config.stack || []).map((item, i) =>
    `<rect x="${40 + (i % 8) * 150}" y="${90 + Math.floor(i / 8) * 55}" width="135" height="40" rx="7" fill="${t.squares[i % 5]}"/>
    <text x="${107 + (i % 8) * 150}" y="${116 + Math.floor(i / 8) * 55}" text-anchor="middle" font-size="14" fill="${t.text}">${escapeXml(item)}</text>`
  ).join("");

  save("stack", "TECH STACK", stack, theme, 1280, 220);

  const stats = [
    ["Commits", data.commits],
    ["Pull Requests", data.pullRequests],
    ["Issues", data.issues],
    ["Stars", data.stars],
    ["Repositories", data.repos]
  ];

  const statContent = stats.map(([label, value], i) =>
    `<text x="${35 + i * 245}" y="115" font-size="17" fill="${t.secondary}">${label}</text>
    <text x="${35 + i * 245}" y="165" font-size="34" font-weight="bold" fill="${t.text}">${value}</text>`
  ).join("");

  save("stats", "GITHUB STATS", statContent, theme, 1280, 210);

  const total = data.languages.reduce((sum, lang) => sum + lang.size, 0);
  const languageContent = data.languages.length
    ? data.languages.slice(0, 8).map((lang, i) =>
      `<text x="45" y="${100 + i * 27}" font-size="17" fill="${t.text}">${escapeXml(lang.name)} — ${total ? (lang.size / total * 100).toFixed(1) : 0}%</text>`
    ).join("")
    : `<text x="45" y="110" font-size="18" fill="${t.secondary}">Language data will appear after fetching.</text>`;

  save("languages", "LANGUAGES", languageContent, theme, 630, 320);

  const days = (data.contributions.weeks || []).flatMap(w => w.contributionDays);
  const contributionSquares = days.slice(-364).map((day, i) =>
    `<rect x="${35 + (i % 52) * 11}" y="${90 + Math.floor(i / 52) * 13}" width="8" height="8" rx="2" fill="${day.contributionCount ? t.squares[Math.min(4, day.contributionCount)] : t.squares[0]}"/>`
  ).join("");

  save("streak", "CONTRIBUTION GRAPH", contributionSquares, theme, 1280, 210);

  const projects = (config.projects || []).slice(0, 4);
  const projectContent = projects.map((p, i) =>
    `<text x="40" y="${100 + i * 28}" font-size="17" fill="${t.text}">${escapeXml(p.name)}</text>`
  ).join("") || `<text x="40" y="110" font-size="18" fill="${t.secondary}">Add your four project repositories in config.json.</text>`;

  save("projects", "FEATURED PROJECTS", projectContent, theme, 630, 220);

  const links = Object.entries(config.links || {});
  const linkContent = links.map(([name], i) =>
    `<text x="${40 + i * 290}" y="120" font-size="18" fill="${t.text}">${escapeXml(name)}</text>`
  ).join("");

  save("links", "FIND ME ONLINE", linkContent, theme, 1280, 180);

  save("footer", "TERMINAL", `
    <text x="40" y="110" font-size="20" fill="${t.text}">$ git push origin main</text>
    <text x="40" y="155" font-size="20" fill="${t.secondary}">Everything up-to-date</text>
  `, theme, 1280, 200);
}

const names = ["header", "about", "stack", "stats", "languages", "streak", "projects", "links", "footer"];

const picture = name => `
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg">
  <img src="profile/cards/${name}-light.svg" alt="${name} profile card" width="100%">
</picture>
`;

const readme = names.map(picture).join("\n");
fs.writeFileSync("README.md", readme);

console.log("SVG cards and README generated.");
