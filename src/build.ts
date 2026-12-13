import { mkdirSync, writeFileSync } from "node:fs";

const USERNAME = "mahammadanish321";
const TOKEN = process.env.GITHUB_TOKEN;

if (!TOKEN) {
  throw new Error("GITHUB_TOKEN is required (automatically provided in GitHub Actions).");
}

const query = `
query($login: String!) {
  user(login: $login) {
    name
    login
    bio
    followers { totalCount }
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false, orderBy: {field: PUSHED_AT, direction: DESC}) {
      totalCount
      nodes {
        name
        description
        stargazerCount
        pushedAt
        isPrivate
        defaultBranchRef {
          target {
            ... on Commit {
              history { totalCount }
            }
          }
        }
        languages(first: 8, orderBy: {field: SIZE, direction: DESC}) {
          edges {
            size
            node { name color }
          }
        }
      }
    }
    pullRequests(first: 1) { totalCount }
    issues(first: 1) { totalCount }
    contributionsCollection {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      restrictedContributionsCount
    }
  }
}`;

const res = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${TOKEN}`,
    "Content-Type": "application/json",
    "User-Agent": USERNAME,
  },
  body: JSON.stringify({ query, variables: { login: USERNAME } }),
});

const json = await res.json();
if (!res.ok) throw new Error(`GitHub API returned ${res.status}: ${JSON.stringify(json)}`);
if (json.errors) throw new Error(JSON.stringify(json.errors, null, 2));

const user = json.data.user;
const repos = user.repositories.nodes.filter((r: any) => !r.isPrivate);

const totalStars = repos.reduce((acc: number, r: any) => acc + r.stargazerCount, 0);
const yearCommits =
  user.contributionsCollection.totalCommitContributions +
  user.contributionsCollection.restrictedContributionsCount;
const totalPRs = user.pullRequests.totalCount;
const totalIssues = user.issues.totalCount;
const totalRepos = user.repositories.totalCount;

const langMap = new Map<string, { size: number; color: string }>();
for (const repo of repos) {
  for (const edge of repo.languages.edges) {
    const prev = langMap.get(edge.node.name) || { size: 0, color: edge.node.color || "#58a6ff" };
    langMap.set(edge.node.name, {
      size: prev.size + edge.size,
      color: edge.node.color || prev.color,
    });
  }
}

const totalBytes = Array.from(langMap.values()).reduce((a, b) => a + b.size, 0) || 1;
const topLangs = Array.from(langMap.entries())
  .map(([name, info]) => ({
    name,
    color: info.color,
    pct: ((info.size / totalBytes) * 100).toFixed(1),
    ratio: info.size / totalBytes,
  }))
  .sort((a, b) => b.ratio - a.ratio)
  .slice(0, 6);

const activeRepos = repos
  .filter((r: any) => r.name !== USERNAME)
  .sort((a: any, b: any) => {
    const aTime = new Date(a.pushedAt).getTime() || 0;
    const bTime = new Date(b.pushedAt).getTime() || 0;
    return bTime - aTime;
  })
  .map((r: any) => ({
    name: r.name,
    commits: r.defaultBranchRef?.target?.history?.totalCount || 0,
    stars: r.stargazerCount,
    lang: r.languages.edges[0]?.node?.name || "Code",
    langColor: r.languages.edges[0]?.node?.color || "#8b949e",
    pushed: r.pushedAt
      ? new Date(r.pushedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })
      : "Unknown",
  }))
  .slice(0, 4);

const esc = (s: unknown) =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

let barX = 0;
const barWidth = 360;
const langBarSegments = topLangs
  .map((l) => {
    const w = Math.max(4, Math.round(l.ratio * barWidth));
    const seg = `<rect x="${barX}" y="0" width="${w}" height="10" fill="${esc(l.color)}" />`;
    barX += w;
    return seg;
  })
  .join("");

const langRows = topLangs
  .map((l, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 24 + col * 185;
    const y = 104 + row * 28;
    return `
    <g transform="translate(${x}, ${y})">
      <circle cx="5" cy="-4" r="4.5" fill="${esc(l.color)}" />
      <text x="16" y="0" fill="#c9d1d9" font-family="ui-monospace, monospace" font-size="12" font-weight="600">${esc(l.name)}</text>
      <text x="165" y="0" text-anchor="end" fill="#8b949e" font-family="ui-monospace, monospace" font-size="11">${l.pct}%</text>
    </g>`;
  })
  .join("");

const repoRows = activeRepos
  .map((r, i) => {
    const y = 62 + i * 36;
    return `
    <g transform="translate(20, ${y})">
      <rect width="380" height="28" rx="6" fill="#0d1117" stroke="#21262d" stroke-width="1"/>
      <circle cx="14" cy="14" r="4" fill="${esc(r.langColor)}"/>
      <text x="26" y="18" fill="#58a6ff" font-family="ui-monospace, monospace" font-size="12" font-weight="600">${esc(r.name)}</text>
      <text x="275" y="18" text-anchor="end" fill="#7ee787" font-family="ui-monospace, monospace" font-size="11">${r.commits} commits</text>
      <text x="368" y="18" text-anchor="end" fill="#8b949e" font-family="ui-monospace, monospace" font-size="10">${esc(r.pushed)}</text>
    </g>`;
  })
  .join("");

const updatedAt = new Date().toUTCString().replace("GMT", "UTC");

const dashboardSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="880" height="395" viewBox="0 0 880 395">
  <defs>
    <clipPath id="barClip"><rect x="0" y="0" width="${barWidth}" height="10" rx="5" /></clipPath>
  </defs>
  <rect width="880" height="395" rx="14" fill="#0d1117" stroke="#30363d" stroke-width="1.2"/>
  <circle cx="24" cy="22" r="5.5" fill="#ff5f56"/>
  <circle cx="42" cy="22" r="5.5" fill="#ffbd2e"/>
  <circle cx="60" cy="22" r="5.5" fill="#27c93f"/>
  <text x="440" y="26" text-anchor="middle" fill="#8b949e" font-family="ui-monospace, monospace" font-size="12">${USERNAME} // live telemetry</text>
  <text x="856" y="26" text-anchor="end" fill="#7ee787" font-family="ui-monospace, monospace" font-size="11">● LIVE</text>
  <line x1="0" y1="42" x2="880" y2="42" stroke="#21262d" stroke-width="1"/>

  <g transform="translate(20, 56)">
    <g transform="translate(0, 0)"><rect width="160" height="68" rx="8" fill="#161b22" stroke="#30363d" stroke-width="1"/><text x="14" y="24" fill="#8b949e" font-family="ui-monospace, monospace" font-size="11">COMMITS (1Y)</text><text x="14" y="52" fill="#f0f6fc" font-family="system-ui, sans-serif" font-size="24" font-weight="700">${yearCommits.toLocaleString()}</text></g>
    <g transform="translate(170, 0)"><rect width="160" height="68" rx="8" fill="#161b22" stroke="#30363d" stroke-width="1"/><text x="14" y="24" fill="#8b949e" font-family="ui-monospace, monospace" font-size="11">PULL REQUESTS</text><text x="14" y="52" fill="#58a6ff" font-family="system-ui, sans-serif" font-size="24" font-weight="700">${totalPRs}</text></g>
    <g transform="translate(340, 0)"><rect width="160" height="68" rx="8" fill="#161b22" stroke="#30363d" stroke-width="1"/><text x="14" y="24" fill="#8b949e" font-family="ui-monospace, monospace" font-size="11">REPOSITORIES</text><text x="14" y="52" fill="#7ee787" font-family="system-ui, sans-serif" font-size="24" font-weight="700">${totalRepos}</text></g>
    <g transform="translate(510, 0)"><rect width="160" height="68" rx="8" fill="#161b22" stroke="#30363d" stroke-width="1"/><text x="14" y="24" fill="#8b949e" font-family="ui-monospace, monospace" font-size="11">ISSUES</text><text x="14" y="52" fill="#d2a8ff" font-family="system-ui, sans-serif" font-size="24" font-weight="700">${totalIssues}</text></g>
    <g transform="translate(680, 0)"><rect width="160" height="68" rx="8" fill="#161b22" stroke="#30363d" stroke-width="1"/><text x="14" y="24" fill="#8b949e" font-family="ui-monospace, monospace" font-size="11">STARS EARNED</text><text x="14" y="52" fill="#e3b341" font-family="system-ui, sans-serif" font-size="24" font-weight="700">${totalStars}</text></g>
  </g>

  <g transform="translate(20, 140)">
    <rect width="410" height="214" rx="10" fill="#161b22" stroke="#30363d" stroke-width="1"/>
    <text x="20" y="30" fill="#f0f6fc" font-family="ui-monospace, monospace" font-size="13" font-weight="700">// TOP LANGUAGES (BY CODE VOLUME)</text>
    <g transform="translate(24, 52)" clip-path="url(#barClip)">${langBarSegments}</g>
    ${langRows}
  </g>

  <g transform="translate(440, 140)">
    <rect width="420" height="214" rx="10" fill="#161b22" stroke="#30363d" stroke-width="1"/>
    <text x="20" y="30" fill="#f0f6fc" font-family="ui-monospace, monospace" font-size="13" font-weight="700">// MOST ACTIVE REPOSITORIES</text>
    ${repoRows}
  </g>

  <text x="24" y="378" fill="#8b949e" font-family="ui-monospace, monospace" font-size="11">compiled via bun + github graphql api</text>
  <text x="856" y="378" text-anchor="end" fill="#8b949e" font-family="ui-monospace, monospace" font-size="11">last sync: ${esc(updatedAt)}</text>
</svg>`;

mkdirSync("assets", { recursive: true });
writeFileSync("assets/dashboard.svg", dashboardSvg);

const readme = `<div align="center">

<img src="./assets/dashboard.svg" alt="${USERNAME} Live GitHub Telemetry" width="100%" />

<br/>

[![Portfolio](https://img.shields.io/badge/Portfolio-mahammadanish.me-58a6ff?style=flat-square&logo=google-chrome&logoColor=white)](https://mahammadanish.me)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Anish-0A66C2?style=flat-square&logo=linkedin&logoColor=white)](https://linkedin.com/in/mahammad-anish-41aa70314)
[![X](https://img.shields.io/badge/X-%40anish__ne-161b22?style=flat-square&logo=x&logoColor=white)](https://x.com/anish_ne)
[![Email](https://img.shields.io/badge/Email-anish130905%40gmail.com-7ee787?style=flat-square&logo=gmail&logoColor=white)](mailto:anish130905@gmail.com)

</div>
`;

writeFileSync("README.md", readme);
console.log("Dashboard compiled successfully.");
