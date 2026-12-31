// Draws the pictures of README.md: my links and projects from profile.json, and my public work as GitHub counts it.
// Runs once a day and whenever profile.json changes, see .github/workflows/numbers.yml.
// No tracker, no outside service and no packages: only GitHub's own API, and the token every workflow gets by itself.
//
// Try it at home:  GITHUB_TOKEN=$(gh auth token) node stats/update.mjs
import fs from 'node:fs';
import { clock, day, icon, icons, project, soFar, week, year } from './draw.mjs';

const ME = process.env.GITHUB_REPOSITORY_OWNER || 'Jony-Jas';
const ZONE = 'Asia/Kolkata';
const LAST_YEAR = Date.now() - 365 * 864e5;
const file = (name) => new URL(`../${name}`, import.meta.url);

// What counts as writing a language. Files that a tool writes do not.
const LANGUAGES = {
  Go: 'go', Java: 'java', JavaScript: 'js mjs cjs jsx', TypeScript: 'ts tsx mts', Python: 'py ipynb', Swift: 'swift', Kotlin: 'kt kts', Rust: 'rs',
  C: 'c h', 'C++': 'cpp cc cxx hpp', 'C#': 'cs', PHP: 'php', Ruby: 'rb', Dart: 'dart', Solidity: 'sol', SQL: 'sql', Shell: 'sh bash zsh', HTML: 'html htm', CSS: 'css scss sass less',
};
const byEnding = Object.fromEntries(Object.entries(LANGUAGES).flatMap(([name, endings]) => endings.split(' ').map((e) => [e, name])));
const NOT_MINE = /(^|\/)(node_modules|bower_components|dist|build|out|vendor|target|\.next)\/|\.min\.|(^|\/)(package-lock\.json|yarn\.lock|go\.sum)$/;

async function github(path, body) {
  for (let turn = 1; ; turn++) {
    const answer = await fetch(`https://api.github.com${path}`, {
      method: body ? 'POST' : 'GET',
      headers: { authorization: `Bearer ${process.env.GITHUB_TOKEN}`, accept: 'application/vnd.github+json', 'user-agent': ME },
      body: body && JSON.stringify(body),
    }).catch((error) => ({ ok: false, status: error.message, json: async () => null }));
    const data = await answer.json().catch(() => null);
    if (answer.ok && data && !data.errors) return data;
    if (turn === 4) throw new Error(`GitHub answered ${answer.status} for ${path}: ${JSON.stringify(data?.errors || data?.message || '').slice(0, 300)}`);
    await new Promise((go) => setTimeout(go, turn * 3000));
  }
}
const ask = async (query, variables) => (await github('/graphql', { query, variables })).data;

// ── reading ─────────────────────────────────────────────────────────────────────────────────
async function readProfile() {
  const { user } = await ask(`query($me: String!) { user(login: $me) {
    id
    repositories(ownerAffiliations: OWNER, privacy: PUBLIC) { totalCount }
    contributionsCollection { contributionCalendar { totalContributions } }
  } }`, { me: ME });
  return { id: user.id, repositories: user.repositories.totalCount, contributions: user.contributionsCollection.contributionCalendar.totalContributions };
}

const HISTORY = 'history(first: 100, after: $page, author: { id: $id }) { pageInfo { hasNextPage endCursor } nodes { oid authoredDate } }';

/** Every commit of mine on the main branch of my own public repositories. Forks are left out. */
async function readCommits(id) {
  const commits = new Map();
  const keep = (repo, history) => { for (const c of history.nodes) commits.set(c.oid, { sha: c.oid, repo, at: new Date(c.authoredDate) }); };
  for (let next = null, more = true; more;) {
    const { user } = await ask(`query($me: String!, $id: ID!, $next: String, $page: String) { user(login: $me) {
      repositories(first: 40, after: $next, ownerAffiliations: OWNER, privacy: PUBLIC, isFork: false) {
        pageInfo { hasNextPage endCursor }
        nodes { name defaultBranchRef { target { ... on Commit { ${HISTORY} } } } }
      }
    } }`, { me: ME, id, next, page: null });
    for (const repo of user.repositories.nodes) {
      let history = repo.defaultBranchRef?.target?.history;
      if (!history) continue;
      keep(repo.name, history);
      while (history.pageInfo.hasNextPage) {
        const data = await ask(`query($me: String!, $repo: String!, $id: ID!, $page: String) { repository(owner: $me, name: $repo) { defaultBranchRef { target { ... on Commit { ${HISTORY} } } } } }`, { me: ME, repo: repo.name, id, page: history.pageInfo.endCursor });
        history = data.repository.defaultBranchRef.target.history;
        keep(repo.name, history);
      }
    }
    ({ hasNextPage: more, endCursor: next } = user.repositories.pageInfo);
  }
  return [...commits.values()].sort((a, b) => a.at - b.at);
}

/** The languages of each commit. What was read once is kept in stats/read.json, so a normal day needs only a few requests. */
async function readLanguages(commits) {
  const known = fs.existsSync(file('stats/read.json')) ? JSON.parse(fs.readFileSync(file('stats/read.json'), 'utf8')) : {};
  const missing = commits.filter((c) => !known[c.sha]);
  for (let i = 0; i < missing.length; i += 8) {
    await Promise.all(missing.slice(i, i + 8).map(async (c) => {
      const { files = [] } = await github(`/repos/${ME}/${c.repo}/commits/${c.sha}`);
      const lines = {};
      for (const f of files) {
        const name = byEnding[f.filename.split('.').pop().toLowerCase()];
        if (name && !NOT_MINE.test(f.filename)) lines[name] = (lines[name] || 0) + f.additions + f.deletions;
      }
      known[c.sha] = lines;
    }));
  }
  return Object.fromEntries(commits.map((c) => [c.sha, known[c.sha]]));
}

// ── counting ────────────────────────────────────────────────────────────────────────────────
const local = new Intl.DateTimeFormat('en-CA', { timeZone: ZONE, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', weekday: 'short' });
function here(date) {
  const p = Object.fromEntries(local.formatToParts(date).map(({ type, value }) => [type, value]));
  return { date: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour), weekday: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday.slice(0, 3)) };
}

function count(commits, languages) {
  const hours = Array(24).fill(0);
  const weekdays = Array(7).fill(0);
  const dates = new Set();
  const written = {};
  for (const c of commits) {
    const when = here(c.at);
    hours[when.hour] += 1;
    weekdays[when.weekday] += 1;
    dates.add(when.date);
    for (const [name, lines] of Object.entries(languages[c.sha] || {})) {
      written[name] ??= { name, lines: 0, dates: new Set() };
      written[name].lines += lines;
      written[name].dates.add(when.date);
    }
  }
  const list = Object.values(written).map((l) => ({ name: l.name, days: l.dates.size, lines: l.lines })).sort((a, b) => b.days - a.days || b.lines - a.lines);
  return { hours, weekdays, commits: commits.length, days: dates.size, languages: list };
}

// ── writing ─────────────────────────────────────────────────────────────────────────────────
const { links, projects } = JSON.parse(fs.readFileSync(file('profile.json'), 'utf8'));
const slug = (title) => title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const safe = (text) => String(text).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const saysOf = (svg) => svg.match(/<title>([^<]*)/)[1];

/** Draws a picture and returns the line that shows it in the README. */
const drawn = new Set();
function show(name, svg, { width, url }) {
  const path = `pictures/${name}.svg`;
  drawn.add(path);
  fs.mkdirSync(new URL('.', file(path)), { recursive: true });
  fs.writeFileSync(file(path), svg);
  const image = `<img src="${path}" width="${width}" alt="${saysOf(svg)}">`;
  return url ? `<a href="${safe(url)}">${image}</a>` : image;
}

/** Replaces what stands between two marks in the README. */
function fill(readme, name, lines) {
  const [start, end] = [`<!-- ${name}: written by stats/update.mjs -->`, `<!-- end of ${name} -->`];
  const [a, b] = [readme.indexOf(start), readme.indexOf(end)];
  if (a < 0 || b < a) throw new Error(`README.md has lost its marks. The ${name} go between "${start}" and "${end}".`);
  return `${readme.slice(0, a + start.length)}\n<p align="${name === 'links' ? 'left' : 'center'}">\n${lines.join('\n')}\n</p>\n${readme.slice(b)}`;
}

if (!process.env.GITHUB_TOKEN) throw new Error('GITHUB_TOKEN is missing. At home: GITHUB_TOKEN=$(gh auth token) node stats/update.mjs');
const profile = await readProfile();
const commits = await readCommits(profile.id);
if (!commits.length) throw new Error('GitHub returned no commits at all. The old pictures stay.');
const languages = await readLanguages(commits.filter((c) => c.at > LAST_YEAR));
const numbers = count(commits, languages);
numbers.totals = [[numbers.commits, 'public commits'], [numbers.days, 'days with commits'], [profile.repositories, 'public repositories'], [profile.contributions, 'contributions in 12 months']];

for (const l of links) if (!icons.includes(l.icon)) throw new Error(`profile.json: there is no icon "${l.icon}". These exist: ${icons.join(', ')}.`);
let readme = fs.readFileSync(file('README.md'), 'utf8');
readme = fill(readme, 'links', links.map((l) => show(`icon-${l.icon}`, icon(l), { width: 44, url: l.url })));
readme = fill(readme, 'projects', projects.map((p, i) => show(`project-${slug(p.title)}`, project(p, i), { width: 415, url: p.url })));
readme = fill(readme, 'numbers', Object.entries({ day, week, year, 'so-far': soFar }).map(([name, draw]) => show(name, draw(numbers), { width: 415 })));
fs.writeFileSync(file('README.md'), readme);
// Pictures of links and projects that are gone
for (const name of fs.readdirSync(file('pictures'))) if (name.endsWith('.svg') && !drawn.has(`pictures/${name}`)) fs.unlinkSync(file(`pictures/${name}`));
fs.writeFileSync(file('stats/read.json'), `{\n${Object.entries(languages).map(([sha, lines]) => `${JSON.stringify(sha)}:${JSON.stringify(lines)}`).join(',\n')}\n}\n`);

const top = numbers.hours.indexOf(Math.max(...numbers.hours));
console.log(`${numbers.commits} commits on ${numbers.days} days, most at ${clock(top)}. Languages: ${numbers.languages.map((l) => `${l.name} ${l.days}`).join(', ')}. ${profile.contributions} contributions in 12 months.`);
