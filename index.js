// Builds this profile: README.md and the pictures in assets/. Run by .github/workflows/main.yml once a day.
// Everything is drawn here as SVG and committed, so the page does not depend on anyone else's image service.
const fs = require("fs");

const USER = "paulasijit";
const C = { bg: "#0a0a0a", panel: "#000000", line: "#2a2a2a", fg: "#c9c7c4", text: "#b9b7b3", muted: "#918f8c", dim: "#797775",
  blue: "#77a8cd", yellow: "#c1a45f", green: "#7ead79", red: "#d77f7c", magenta: "#ad89b9", cyan: "#64a9ab" };
const MONO = "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace";
const LANG_COLOR = { JavaScript: C.yellow, TypeScript: C.blue, Go: C.cyan, Python: C.green, Shell: C.muted, Java: C.red, CSS: C.magenta, HTML: C.red, "Jupyter Notebook": C.blue, Batchfile: C.dim, PHP: C.magenta, "C++": C.blue, C: C.dim };
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const num = (n) => (n >= 1000 ? `${(Math.floor(n / 100) / 10).toFixed(1).replace(/\.0$/, "")}k` : String(n));

async function get(url, token) {
  const github = url.startsWith("https://api.github.com");
  const headers = { "User-Agent": "profile-readme", Accept: github ? "application/vnd.github+json" : "application/json" };
  if (token && github) headers.Authorization = `Bearer ${token}`;
  const r = await fetch(url, { headers });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.json();
}

async function facts() {
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
  // What was known the last time this ran: a failed request keeps the old number instead of a hole.
  let last = {};
  try { last = JSON.parse(fs.readFileSync("assets/facts.json", "utf8")); } catch { /* first run */ }
  const f = { ...last };
  try {
    const user = await get(`https://api.github.com/users/${USER}`, token);
    const repos = (await get(`https://api.github.com/users/${USER}/repos?per_page=100`, token)).filter((r) => !r.fork);
    f.followers = user.followers;
    f.repos = user.public_repos;
    f.since = new Date(user.created_at).getFullYear();
    f.stars = repos.reduce((n, r) => n + r.stargazers_count, 0);
    f.repoStars = Object.fromEntries(repos.map((r) => [r.name, r.stargazers_count]));
    // By how many repos are mainly written in it: bytes would let one repo with vendored code speak for all.
    const count = {};
    for (const r of repos) if (r.language && r.language !== "Batchfile") count[r.language] = (count[r.language] || 0) + 1;
    const total = Object.values(count).reduce((a, b) => a + b, 0);
    if (total) f.languages = Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([name, n]) => ({ name, share: n / total }));
  } catch (e) { console.error("github:", e.message); }
  try {
    if (token) Object.assign(f, await activity(USER, token));
  } catch (e) { console.error("activity:", e.message); }
  try {
    const ext = await get("https://open-vsx.org/api/GitANyUpdate/git-any-update");
    f.downloads = ext.downloadCount;
    f.extVersion = ext.version;
  } catch (e) { console.error("open-vsx:", e.message); }
  return f;
}

// A window like a terminal's: title bar, then whatever `body` draws under it.
function frame(w, h, title, body, extraStyle = "") {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}">
<style>text{font-family:${MONO};font-size:14px;fill:${C.text}}.m{fill:${C.muted}}.d{fill:${C.dim}}.b{fill:${C.blue}}.y{fill:${C.yellow}}.g{fill:${C.green}}.r{fill:${C.red}}.p{fill:${C.magenta}}.c{fill:${C.cyan}}.f{fill:${C.fg}}.s{font-size:12px}.h{font-size:16px;font-weight:600}${extraStyle}</style>
<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" fill="${C.panel}" stroke="${C.line}"/>
<rect x="1" y="1" width="${w - 2}" height="30" fill="${C.bg}"/>
<line x1="0" y1="31.5" x2="${w}" y2="31.5" stroke="${C.line}"/>
<rect x="14" y="12" width="8" height="8" fill="${C.dim}"/><rect x="28" y="12" width="8" height="8" fill="${C.dim}" opacity=".6"/><rect x="42" y="12" width="8" height="8" fill="${C.dim}" opacity=".35"/>
<text x="64" y="21" class="m s">${esc(title)}</text>
${body}
</svg>
`;
}

function header() {
  const lines = [
    [["$ ", "d"], ["whoami", "f"]],
    [["Asijit Paul", "f h"], ["  ·  Kolkata, India", "m"]],
    [["Senior SDE", "y"], ["  ·  ", "d"], ["CISO", "r"], ["  ·  ", "d"], ["Security Researcher", "g"]],
    [],
    [["$ ", "d"], ["cat ", "f"], ["focus.txt", "b"]],
    [["Open-source tools for people who work with coding agents.", "f"]],
    [],
    [["$ ", "d"], ["ls ", "f"], ["projects/", "b"]],
    [["herdr-config", "y"], ["    ", ""], ["GitAnyUpdate", "g"], ["    ", ""], ["terminal-site", "c"], ["    ", ""], ["coding_platform", "p"]],
  ];
  let body = "", t = 0;
  lines.forEach((spans, i) => {
    if (!spans.length) return;
    const y = 62 + i * 23;
    const text = spans.map(([s, cls]) => `<tspan${cls ? ` class="${cls}"` : ""} xml:space="preserve">${esc(s)}</tspan>`).join("");
    body += `<text x="24" y="${y}" class="l" style="animation-delay:${(t * 0.45).toFixed(2)}s">${text}</text>\n`;
    t += 1;
  });
  const y = 62 + lines.length * 23;
  body += `<text x="24" y="${y}" class="l" style="animation-delay:${(t * 0.45).toFixed(2)}s"><tspan class="d">$ </tspan></text>`;
  body += `<rect x="41" y="${y - 13}" width="9" height="17" fill="${C.text}" class="k" style="animation-delay:${(t * 0.45).toFixed(2)}s"/>`;
  const style = `.l{animation:in .3s ease-out backwards}.k{animation:blink 1.1s steps(1) infinite}@keyframes in{from{opacity:0}}@keyframes blink{50%{opacity:0}}@media (prefers-reduced-motion:reduce){.l,.k{animation:none}}`;
  return frame(840, y + 26, "asijit@kolkata: ~", body, style);
}

function card(name, tag, tagClass, blurb, foot) {
  const words = blurb.split(" "), rows = [""];
  for (const w of words) {
    if ((rows[rows.length - 1] + " " + w).trim().length > 44) rows.push(w);
    else rows[rows.length - 1] = (rows[rows.length - 1] + " " + w).trim();
  }
  let body = `<text x="20" y="62" class="f h">${esc(name)}</text>`;
  body += `<text x="392" y="62" text-anchor="end" class="${tagClass} s">${esc(tag)}</text>`;
  rows.slice(0, 3).forEach((r, i) => { body += `<text x="20" y="${90 + i * 20}" class="m" style="font-size:13px">${esc(r)}</text>`; });
  body += `<line x1="20" y1="154" x2="392" y2="154" stroke="${C.line}"/>`;
  let x = 20;
  for (const [label, cls, dot] of foot) {
    if (dot) { body += `<rect x="${x}" y="167" width="8" height="8" fill="${dot}"/>`; x += 14; }
    body += `<text x="${x}" y="176" class="${cls} s">${esc(label)}</text>`;
    x += label.length * 7.3 + 18;
  }
  return frame(412, 194, name, body);
}

function stats(f) {
  const year = new Date().getUTCFullYear();
  const start = Date.UTC(year, 0, 1), end = Date.UTC(year + 1, 0, 1);
  const progress = (Date.now() - start) / (end - start);
  const tiles = [
    [num(f.downloads ?? 0), "extension downloads", "g"],
    [num(f.stars ?? 0), "stars", "y"],
    [num(f.repos ?? 0), "public repos", "b"],
    [num(f.followers ?? 0), "followers", "p"],
    [`${year - (f.since ?? year)}y`, "on GitHub", "c"],
  ];
  let body = "";
  tiles.forEach(([value, label, cls], i) => {
    const x = 24 + i * 160;
    body += `<text x="${x}" y="78" class="${cls}" style="font-size:28px;font-weight:600">${esc(value)}</text><text x="${x}" y="100" class="m s">${esc(label)}</text>`;
  });
  body += `<line x1="24" y1="122" x2="816" y2="122" stroke="${C.line}"/>`;
  body += `<text x="24" y="148" class="d s">main language of my public repos</text>`;
  let x = 24;
  const langs = f.languages ?? [];
  const width = 792, sum = langs.reduce((a, l) => a + l.share, 0) || 1;
  langs.forEach((l) => {
    const w = Math.max(3, (l.share / sum) * width);
    body += `<rect x="${x.toFixed(1)}" y="160" width="${(w - 2).toFixed(1)}" height="10" fill="${LANG_COLOR[l.name] || C.dim}"/>`;
    x += w;
  });
  x = 24;
  langs.forEach((l) => {
    const label = `${l.name} ${Math.round((l.share / sum) * 100)}%`;
    body += `<rect x="${x}" y="186" width="8" height="8" fill="${LANG_COLOR[l.name] || C.dim}"/><text x="${x + 14}" y="195" class="m s">${esc(label)}</text>`;
    x += label.length * 7.3 + 34;
  });
  body += `<line x1="24" y1="216" x2="816" y2="216" stroke="${C.line}"/>`;
  body += `<text x="24" y="242" class="d s">${year} is ${(progress * 100).toFixed(1)}% done</text>`;
  body += `<rect x="24" y="254" width="792" height="6" fill="${C.line}"/><rect x="24" y="254" width="${(792 * progress).toFixed(1)}" height="6" fill="${C.blue}"/>`;
  return frame(840, 284, "stats --live", body);
}

// What I do, as four panes of one window.
function areas() {
  const panes = [
    ["backend", "y", "Backend and data", ["APIs and services for", "tolls, routing, maps, GPS", "and fleet data."]],
    ["security", "r", "Security", ["I lead security for the", "company: research, review,", "triage and hardening."]],
    ["cloud", "b", "Cloud and DevOps", ["Infra, containers, CI/CD", "and keeping production", "healthy."]],
    ["agents", "g", "AI agent workflows", ["Teams of coding agents on", "real engineering work, and", "the tooling to run them."]],
  ];
  let body = "";
  panes.forEach(([tag, cls, title, lines], i) => {
    const x = 1 + i * 209.5;
    if (i) body += `<line x1="${x}" y1="32" x2="${x}" y2="188" stroke="${C.line}"/>`;
    body += `<text x="${x + 18}" y="60" class="${cls} s">${esc(tag)}/</text>`;
    body += `<text x="${x + 18}" y="86" class="f" style="font-size:15px;font-weight:600">${esc(title)}</text>`;
    lines.forEach((l, j) => { body += `<text x="${x + 18}" y="${112 + j * 19}" class="m" style="font-size:11.5px">${esc(l)}</text>`; });
  });
  body += `<line x1="0" y1="188.5" x2="840" y2="188.5" stroke="${C.line}"/>`;
  body += `<text x="19" y="210" class="d s">also: frontend and dashboards, when the product needs a face</text>`;
  return frame(840, 226, "work --areas", body);
}

// GitHub's own numbers as any visitor sees them: contributions day by day, pull requests, issues.
async function activity(login, token) {
  const query = `{ user(login:"${login}"){ pullRequests{ totalCount } issues{ totalCount } contributionsCollection{ contributionCalendar{ totalContributions weeks{ contributionDays{ contributionCount } } } } } }`;
  const r = await fetch("https://api.github.com/graphql", { method: "POST", headers: { Authorization: `Bearer ${token}`, "User-Agent": "profile-readme" }, body: JSON.stringify({ query }) });
  const user = (await r.json())?.data?.user;
  if (!user) throw new Error("no activity data");
  const cal = user.contributionsCollection.contributionCalendar;
  return { contributions: cal.totalContributions, prs: user.pullRequests.totalCount, issues: user.issues.totalCount, calendar: cal.weeks.map((w) => w.contributionDays.map((d) => d.contributionCount)) };
}

// A rank per number, like a trophy shelf. `steps` are where C, B, A and S begin.
const RANKS = [["C", "m"], ["B", "g"], ["A", "b"], ["S", "y"]];
function trophies(items) {
  const w = 840 / items.length;
  let body = "";
  items.forEach(([title, value, shown, steps], i) => {
    const x = i * w, cx = x + w / 2;
    const level = steps.filter((s) => value >= s).length;
    const [letter, cls] = level ? RANKS[level - 1] : ["-", "d"];
    const next = steps[level], prev = level ? steps[level - 1] : 0;
    const fill = next ? Math.max(0.04, Math.min(1, (value - prev) / (next - prev))) : 1;
    if (i) body += `<line x1="${x.toFixed(1)}" y1="32" x2="${x.toFixed(1)}" y2="196" stroke="${C.line}"/>`;
    // The cup: bowl, handles, stem and base, in the rank's color.
    body += `<g class="${cls}" transform="translate(${(cx - 22).toFixed(1)},50)" fill="none" stroke="currentColor" stroke-width="2.4" style="color:${{ m: C.muted, g: C.green, b: C.blue, y: C.yellow, d: C.dim }[cls]}">
<path d="M10 2h24v16a12 12 0 0 1-24 0z" fill="currentColor" fill-opacity=".14"/><path d="M10 6H3v5a7 7 0 0 0 7 7M34 6h7v5a7 7 0 0 1-7 7M22 30v9M13 41h18"/></g>`;
    body += `<text x="${cx.toFixed(1)}" y="70" text-anchor="middle" class="${cls}" style="font-size:13px;font-weight:700">${letter}</text>`;
    body += `<text x="${cx.toFixed(1)}" y="122" text-anchor="middle" class="f" style="font-size:13px;font-weight:600">${esc(title)}</text>`;
    body += `<text x="${cx.toFixed(1)}" y="142" text-anchor="middle" class="m s">${esc(shown)}</text>`;
    const bw = w - 40;
    body += `<rect x="${(x + 20).toFixed(1)}" y="158" width="${bw.toFixed(1)}" height="4" fill="${C.line}"/><rect x="${(x + 20).toFixed(1)}" y="158" width="${(bw * fill).toFixed(1)}" height="4" class="${cls}"/>`;
    body += `<text x="${cx.toFixed(1)}" y="181" text-anchor="middle" class="d" style="font-size:10.5px">${next ? `next: ${num(next)}` : "top rank"}</text>`;
  });
  return frame(840, 197, "trophies", body);
}

// A year of contributions, one square a day.
function heatmap(f) {
  const weeks = f.calendar ?? [];
  const max = Math.max(1, ...weeks.flat());
  const shade = ["#161616", "#1f3a22", "#35603a", "#538c57", "#7ead79"];
  const step = 792 / Math.max(weeks.length, 1), cell = Math.min(12, step - 3);
  let body = `<text x="24" y="58" class="f" style="font-size:20px;font-weight:600">${num(f.contributions ?? 0)}</text><text x="${24 + String(num(f.contributions ?? 0)).length * 12.4 + 10}" y="58" class="m s">contributions in the last year</text>`;
  weeks.forEach((days, i) => days.forEach((n, j) => {
    const level = n === 0 ? 0 : Math.min(4, 1 + Math.floor((Math.log(n + 1) / Math.log(max + 1)) * 3.999));
    body += `<rect x="${(24 + i * step).toFixed(1)}" y="${76 + j * (cell + 3)}" width="${cell.toFixed(1)}" height="${cell.toFixed(1)}" fill="${shade[level]}"/>`;
  }));
  const bottom = 76 + 7 * (cell + 3);
  body += `<text x="816" y="${bottom + 16}" text-anchor="end" class="d" style="font-size:10.5px">more</text>`;
  shade.forEach((c, i) => { body += `<rect x="${708 + i * 15}" y="${bottom + 6}" width="11" height="11" fill="${c}"/>`; });
  body += `<text x="700" y="${bottom + 16}" text-anchor="end" class="d" style="font-size:10.5px">less</text>`;
  return frame(840, bottom + 30, "contributions --last-year", body);
}

function readme(f) {
  return `<a href="https://github.com/${USER}"><img src="assets/header.svg" width="100%" alt="Asijit Paul, Senior SDE, CISO and security researcher in Kolkata, India. Open-source tools for people who work with coding agents."></a>

I'm Asijit. By day I'm a **Senior Software Development Engineer**, **CISO** and **security researcher** at [MapUp](https://mapup.ai), working on transportation data. In my own time I build developer tools in the open: things I needed for my own work, cleaned up so other people can use them. Lately that means tooling around AI coding agents, and editor extensions.

## What I've built

<a href="https://github.com/${USER}/herdr-config"><img src="assets/herdr-preview.png" width="100%" alt="herdr-config: a true-black workspace with a sidebar of agent seats, a terminal, and a code editor with a completion bar"></a>

<p>
<a href="https://github.com/${USER}/herdr-config"><img src="assets/card-herdr.svg" width="49%" alt="herdr-config: a true-black Herdr workspace with a built-in code editor and an agent status board"></a>
<a href="https://open-vsx.org/extension/GitANyUpdate/git-any-update"><img src="assets/card-gitanyupdate.svg" width="49%" alt="GitAnyUpdate: manage GitHub Projects V2 from VS Code"></a>
</p>
<p>
<a href="https://github.com/${USER}/terminal-site"><img src="assets/card-terminal.svg" width="49%" alt="terminal-site: a terminal-style program in Go"></a>
<a href="https://github.com/${USER}/coding_platform"><img src="assets/card-coding.svg" width="49%" alt="coding_platform: a coding exam management system"></a>
</p>

- **[herdr-config](https://github.com/${USER}/herdr-config)** is a layout and two mods for [Herdr](https://herdr.dev), the app for running coding agents in terminals. It adds a code editor with word completion and format-on-save, and a board that shows which agent is waiting for you. Listed in the [Herdr gallery](https://herdr.dev/gallery/).
- **[GitAnyUpdate](https://open-vsx.org/extension/GitANyUpdate/git-any-update)** lets you manage GitHub Projects V2 without leaving VS Code. ${num(f.downloads ?? 0)} downloads on Open VSX.

## What I do for a living

<img src="assets/areas.svg" width="100%" alt="Four areas: backend and data, security, cloud and DevOps, AI agent workflows">

More on my work account, [@asijit-paul-mapup](https://github.com/asijit-paul-mapup).

## Trophies

<img src="assets/trophies.svg" width="100%" alt="Trophy shelf: a rank from C to S for each of my GitHub numbers">

${(f.contributions ?? 0) >= 200 && f.calendar?.length ? `<img src="assets/contributions.svg" width="100%" alt="${num(f.contributions ?? 0)} contributions in the last year, one square per day">\n\n` : ""}## Numbers

<img src="assets/stats.svg" width="100%" alt="${num(f.downloads ?? 0)} extension downloads, ${f.stars ?? 0} stars, ${f.repos ?? 0} public repos, ${f.followers ?? 0} followers">

<sub>Drawn by a script in this repo once a day. No third-party badge services.</sub>

## Toolbox

| | |
|---|---|
| **Languages** | Go · Python · JavaScript · TypeScript · Java · C/C++ · SQL · Shell |
| **Frontend** | React · Node.js |
| **Infra** | AWS · Docker · Kubernetes · Linux · CI/CD |
| **Security** | Security research · application and cloud security |
| **Daily drivers** | Claude Code · Herdr · OpenRig · VS Code |

## Find me

[LinkedIn](https://www.linkedin.com/in/asijit-paul-2142881a2/) · [X](https://twitter.com/asijit_paul) · [Instagram](https://instagram.com/heyasijit) · [Buy me a coffee](https://buymeacoffee.com/${USER})

Open to interesting work and collaborations. The fastest way to reach me is a LinkedIn message or an issue on one of my repos.
`;
}

(async () => {
  const f = await facts();
  fs.mkdirSync("assets", { recursive: true });
  fs.writeFileSync("assets/facts.json", JSON.stringify(f, null, 2) + "\n");
  fs.writeFileSync("assets/header.svg", header());
  fs.writeFileSync("assets/stats.svg", stats(f));
  fs.writeFileSync("assets/areas.svg", areas());
  fs.writeFileSync("assets/trophies.svg", trophies([
    ["Stars", f.stars ?? 0, `${f.stars ?? 0} stars`, [1, 10, 50, 200]],
    ["Contributions", f.contributions ?? 0, `${num(f.contributions ?? 0)} this year`, [1, 100, 500, 1000]],
    ["Pull requests", f.prs ?? 0, `${f.prs ?? 0} opened`, [1, 10, 50, 200]],
    ["Repositories", f.repos ?? 0, `${f.repos ?? 0} public`, [1, 10, 20, 50]],
    ["Downloads", f.downloads ?? 0, `${num(f.downloads ?? 0)} total`, [100, 1000, 10000, 50000]],
    ["Followers", f.followers ?? 0, `${f.followers ?? 0} people`, [1, 10, 50, 200]],
    ["Experience", new Date().getUTCFullYear() - (f.since ?? new Date().getUTCFullYear()), `${new Date().getUTCFullYear() - (f.since ?? new Date().getUTCFullYear())} years`, [1, 3, 5, 8]],
  ]));
  if ((f.contributions ?? 0) >= 200 && f.calendar?.length) fs.writeFileSync("assets/contributions.svg", heatmap(f));
  const star = (repo) => `★ ${f.repoStars?.[repo] ?? 0}`;
  fs.writeFileSync("assets/card-herdr.svg", card("herdr-config", "Herdr layout + mods", "y", "A true-black Herdr workspace with a built-in code editor and an agent status board.", [["JavaScript", "m", C.yellow], [star("herdr-config"), "y"], ["MIT", "d"]]));
  fs.writeFileSync("assets/card-gitanyupdate.svg", card("GitAnyUpdate", "VS Code extension", "g", "Manage GitHub Projects V2 from VS Code: boards, items and status without leaving the editor.", [["TypeScript", "m", C.blue], [`${num(f.downloads ?? 0)} downloads`, "g"], [`v${f.extVersion ?? ""}`, "d"]]));
  fs.writeFileSync("assets/card-terminal.svg", card("terminal-site", "Go", "c", "A terminal-style program written in Go.", [["Go", "m", C.cyan], [star("terminal-site"), "y"]]));
  fs.writeFileSync("assets/card-coding.svg", card("coding_platform", "full stack", "p", "A coding exam management system.", [["JavaScript", "m", C.yellow], [star("coding_platform"), "y"]]));
  fs.writeFileSync("README.md", readme(f));
})();
