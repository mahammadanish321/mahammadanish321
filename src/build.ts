import { mkdirSync, writeFileSync } from "node:fs";
import { profile } from "./data";

mkdirSync("assets", { recursive: true });

const escapeXml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");

const heroSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="175" viewBox="0 0 840 175">
  <rect width="840" height="175" rx="12" fill="#0d1117" stroke="#30363d" stroke-width="1.2"/>
  <circle cx="24" cy="22" r="5.5" fill="#ff5f56"/>
  <circle cx="42" cy="22" r="5.5" fill="#ffbd2e"/>
  <circle cx="60" cy="22" r="5.5" fill="#27c93f"/>
  <text x="420" y="26" text-anchor="middle" fill="#8b949e" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="12">anish@fedora:~/mahammadanish321</text>
  <line x1="0" y1="42" x2="840" y2="42" stroke="#21262d" stroke-width="1"/>
  <text x="28" y="76" fill="#58a6ff" font-family="ui-monospace, monospace" font-size="14">$</text>
  <text x="46" y="76" fill="#c9d1d9" font-family="ui-monospace, monospace" font-size="14">whoami --verbose</text>
  <text x="28" y="108" fill="#f0f6fc" font-family="system-ui, -apple-system, sans-serif" font-size="24" font-weight="700">${escapeXml(profile.name)}</text>
  <text x="28" y="133" fill="#8b949e" font-family="ui-monospace, monospace" font-size="13">${escapeXml(profile.tagline)}</text>
  <text x="28" y="156" fill="#7ee787" font-family="ui-monospace, monospace" font-size="12">stack // ${escapeXml(profile.setup)}</text>
</svg>`;

const focusCards = profile.focus
  .map((item, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 16 + col * 412;
    const y = 46 + row * 74;
    return `
    <g transform="translate(${x}, ${y})">
      <rect width="396" height="62" rx="8" fill="#161b22" stroke="#30363d" stroke-width="1"/>
      <text x="16" y="25" fill="#58a6ff" font-family="ui-monospace, monospace" font-size="13" font-weight="600">${escapeXml(item.label)}</text>
      <text x="16" y="45" fill="#8b949e" font-family="system-ui, -apple-system, sans-serif" font-size="12">${escapeXml(item.detail)}</text>
    </g>`;
  })
  .join("");

const focusSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="206" viewBox="0 0 840 206">
  <rect width="840" height="206" rx="12" fill="#0d1117" stroke="#30363d" stroke-width="1.2"/>
  <text x="20" y="29" fill="#c9d1d9" font-family="ui-monospace, monospace" font-size="13" font-weight="600">// CORE FOCUS</text>
  ${focusCards}
</svg>`;

const labRows = profile.lab
  .map((repo, i) => {
    const y = 48 + i * 54;
    return `
    <g transform="translate(16, ${y})">
      <rect width="808" height="44" rx="8" fill="#161b22" stroke="#30363d" stroke-width="1"/>
      <text x="16" y="27" fill="#f0f6fc" font-family="ui-monospace, monospace" font-size="13" font-weight="700">${escapeXml(repo.name)}</text>
      <text x="165" y="27" fill="#7ee787" font-family="ui-monospace, monospace" font-size="11">[${escapeXml(repo.stack)}]</text>
      <text x="345" y="27" fill="#8b949e" font-family="system-ui, -apple-system, sans-serif" font-size="12">${escapeXml(repo.desc)}</text>
    </g>`;
  })
  .join("");

const labSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="222" viewBox="0 0 840 222">
  <rect width="840" height="222" rx="12" fill="#0d1117" stroke="#30363d" stroke-width="1.2"/>
  <text x="20" y="29" fill="#c9d1d9" font-family="ui-monospace, monospace" font-size="13" font-weight="600">// ACTIVE LAB</text>
  ${labRows}
</svg>`;

writeFileSync("assets/hero.svg", heroSvg);
writeFileSync("assets/focus.svg", focusSvg);
writeFileSync("assets/lab.svg", labSvg);

const navLinks = profile.links
  .map((l) => `[${escapeXml(l.label)}: ${escapeXml(l.text)}](${l.url})`)
  .join(" · ");

const readme = `<div align="center">

<img src="./assets/hero.svg" alt="${escapeXml(profile.name)}" width="100%" />

<br/>

${navLinks}

<br/><br/>

<img src="./assets/focus.svg" alt="Core Focus" width="100%" />

<br/>

<img src="./assets/lab.svg" alt="Active Lab" width="100%" />

<br/>

<img src="https://github-readme-stats.vercel.app/api?username=${profile.handle}&show_icons=true&theme=github_dark&hide_border=true&bg_color=0d1117&title_color=58a6ff&text_color=c9d1d9&icon_color=7ee787" alt="GitHub Stats" />

</div>
`;

writeFileSync("README.md", readme);
console.log("Compiled assets/*.svg and README.md successfully.");
