// All pictures of the README. Every number in them comes from update.mjs, nothing is rounded up or made to look nicer.
import fs from 'node:fs';

const read = (name) => JSON.parse(fs.readFileSync(new URL(name, import.meta.url), 'utf8'));
const letters = read('./lettering.json');
const art = read('./art.json'); // icons and surfboards of jonyjas.com
const W = 420;
const H = 270;
const n = (v) => +v.toFixed(1);
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const some = (count, one, many = `${one}s`) => `${count.toLocaleString('en')} ${count === 1 ? one : many}`;
export const clock = (h) => (h % 24 === 0 ? 'midnight' : h === 12 ? 'noon' : `${h % 12} ${h < 12 ? 'am' : 'pm'}`);

// The colours of jonyjas.com
const c = {
  sand: '#ead5a8', sandLight: '#f3e2bd', sandDeep: '#cfae78', print: '#9c6d35', ink: '#38281a', soft: '#5b442f', cream: '#fff6e2', foam: '#fffdf6',
  navy: '#14233f', coral: '#ef5450', coralDeep: '#c5333f', sun: '#ffc543', lagoonLight: '#93e0d8', lagoon: '#2bb0bb', lagoonDeep: '#0f7488',
  wood: '#b98753', woodLight: '#ecd0a4', woodDeep: '#7d5430', slate: '#22343a', slateDeep: '#142127',
};

/** Always the same scatter, so a picture only changes when a number does. */
function dice(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** A line of handwriting. x and y are where the baseline starts, or ends with anchor "end". */
function write(text, x, y, size, color, { anchor = 'start', pen = 80, carved = false } = {}) {
  const k = size / 1000;
  let at = 0;
  let d = '';
  for (const letter of String(text)) {
    const [wide, strokes] = letters[letter] || [250, ''];
    const from = at;
    d += strokes.replace(/M(-?\d+) ?(-?\d+)/g, (_, a, b) => `M${+a + from}${b[0] === '-' ? '' : ' '}${b}`);
    at += wide;
  }
  const left = anchor === 'end' ? x - at * k : x;
  const line = (dx, dy, ink) => `<path d="${d}" transform="translate(${n(left + dx)} ${n(y + dy)}) scale(${k})" fill="none" stroke="${ink}" stroke-width="${pen}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return (carved ? line(1.1, 1.4, c.foam) : '') + line(0, 0, color);
}

const print = (text, x, y, { fill = c.ink, anchor = 'start', size = 14, weight = 600 } = {}) => `<text x="${n(x)}" y="${n(y)}" fill="${fill}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}">${esc(text)}</text>`;

const card = (say, body, { defs = '', moves = '', high = H } = {}) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-3 -3 ${W + 6} ${high + 6}" width="${W + 6}" height="${high + 6}" role="img" aria-label="${esc(say)}">
<title>${esc(say)}</title>
<style>text{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','Noto Sans',Helvetica,Arial,sans-serif}${moves ? `@media (prefers-reduced-motion:no-preference){${moves}}` : ''}</style>
<defs><clipPath id="card"><rect width="${W}" height="${high}" rx="14"/></clipPath>${defs}</defs>
<g clip-path="url(#card)">${body}</g>
</svg>
`;

const beach = `<linearGradient id="beach" x2="0" y2="1"><stop offset="0" stop-color="${c.sandLight}"/><stop offset="1" stop-color="${c.sand}"/></linearGradient>`;

const heading = (title, caption) => write(title, 24, 46, 35, c.ink, { carved: true }) + print(caption, 25, 80, { fill: c.soft, weight: 500 });

/** Grains of sand. */
function grains(seed, count, top, bottom) {
  const r = dice(seed);
  let dark = '';
  let light = '';
  for (let i = 0; i < count; i++) {
    const dot = `M${n(r() * W)} ${n(top + r() * (bottom - top))}h.01`;
    if (i % 2) dark += dot;
    else light += dot;
  }
  return `<g fill="none" stroke-width="1.3" stroke-linecap="round"><path d="${dark}" stroke="${c.sandDeep}" stroke-opacity=".75"/><path d="${light}" stroke="${c.foam}" stroke-opacity=".8"/></g>`;
}

/** A smooth line that never rises above or falls below the values it goes through. */
function smooth(p) {
  const slope = p.slice(1).map((b, i) => (b[1] - p[i][1]) / (b[0] - p[i][0]));
  const m = p.map((_, i) => (i === 0 ? slope[0] : i === p.length - 1 ? slope.at(-1) : slope[i - 1] * slope[i] <= 0 ? 0 : (2 * slope[i - 1] * slope[i]) / (slope[i - 1] + slope[i])));
  return `M${p[0].map(n).join(' ')}${p.slice(1).map((b, i) => {
    const third = (b[0] - p[i][0]) / 3;
    return `C${n(p[i][0] + third)} ${n(p[i][1] + m[i] * third)} ${n(b[0] - third)} ${n(b[1] - m[i + 1] * third)} ${n(b[0])} ${n(b[1])}`;
  }).join('')}`;
}

const crab = (x, y, size) => `<g transform="translate(${n(x)} ${n(y)}) scale(${size})"><g fill="none" stroke="${c.coralDeep}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M-28 6L-44 4L-50 20M-26 13L-40 15L-42 30M28 6L44 4L50 20M26 13L40 15L42 30M-26-8L-37-18M26-8L37-18M-10-20L-12-34M10-20L12-34"/></g>${[[-37, 0.72], [37, -0.72]].map(([dx, k]) => `<path transform="translate(${dx} -18) scale(${k} .72)" d="M0 2C-10 2-17-5-18-15C-19-25-13-34-4-37C-6-29-4-24 1-21C5-19 9-20 11-23C15-14 11 1 0 2Z" fill="${c.coral}"/>`).join('')}<path d="M-33-1C-34-17-18-26 0-26C18-26 34-17 33-1C32 15 18 25 0 25C-18 25-32 15-33-1Z" fill="${c.coral}"/><path d="M-22-13C-14-21-4-22 6-22" fill="none" stroke="#ff8b73" stroke-width="5" stroke-linecap="round"/><g fill="${c.foam}"><circle cx="-12" cy="-36" r="9"/><circle cx="12" cy="-36" r="9"/></g><g fill="${c.ink}"><circle cx="-11" cy="-34" r="4.8"/><circle cx="13" cy="-34" r="4.8"/></g><path d="M-6 5C-4 9 4 9 6 5" fill="none" stroke="${c.ink}" stroke-width="2.6" stroke-linecap="round"/></g>`;

// ── my day: the higher the wave, the more commits in that hour ──────────────────────────────
export function day({ hours, commits }) {
  const dawn = 5; // the picture runs from one early morning to the next
  const order = hours.map((_, i) => (i + dawn) % 24);
  const most = Math.max(...hours, 1);
  const [sea, tall] = [208, 88];
  const x = (hour) => (((hour - dawn + 24) % 24) / 24) * W;
  const y = (v) => sea - (v / most) * tall;
  const crest = order.map((h, i) => [((i + 0.5) / 24) * W, y(hours[h])]);
  const side = y((hours[dawn] + hours[dawn - 1]) / 2);
  const line = smooth([[-2, side], ...crest, [W + 2, side]]);
  const top = order.reduce((best, h, i) => (hours[h] > hours[order[best]] ? i : best), 0);
  const [px, py] = crest[top];
  const dark = order[top] >= 19 || order[top] < dawn;
  const left = px > 250;
  const sky = [[0, '#fde3cd'], [16, '#e3f1e6'], [30, '#bfe8ea'], [42, '#c6e8e4'], [52, '#fbdcb4'], [60, '#eba58e'], [68, '#8c6b8f'], [77, '#3a3f6e'], [88, '#1c2a4c'], [100, c.navy]];
  const r = dice(77);
  const stars = Array.from({ length: 16 }, () => `M${n(318 + r() * 96)} ${n(12 + r() * 88)}h.01`).join('');
  const part = (from, to) => hours.slice(from, to).reduce((a, b) => a + b, 0);
  const say = `Commits by hour of the day: most at ${clock(order[top])}, ${hours[order[top]]} of ${commits}. Morning ${part(6, 12)}, afternoon ${part(12, 18)}, evening ${part(18, 24)}, night ${part(0, 6)}.`;
  return card(say, `
<rect width="${W}" height="${H}" fill="url(#sky)"/><rect width="${n(W * 0.62)}" height="${sea}" fill="url(#haze)" mask="url(#daylight)"/>
<path d="${stars}" stroke="${c.cream}" stroke-width="1.9" stroke-linecap="round" stroke-opacity=".85"/>
<path d="M372 30a17 17 0 1 0 17 25a14 14 0 1 1-17-25Z" fill="${c.cream}"/>
<circle cx="190" cy="40" r="24" fill="${c.foam}" fill-opacity=".5"/><circle cx="190" cy="40" r="15" fill="${c.sun}"/>
${heading('My day', 'Commits by hour')}
<g class="boat"><g transform="translate(${n(px)} ${n(py + 1.5)})"><path d="M-2-31V-6" stroke="${c.woodDeep}" stroke-width="2" stroke-linecap="round"/><path d="M0-31C9-24 13-17 14-9H0Z" fill="${c.coral}"/><path d="M-4-26C-9-20-12-15-13-9H-4Z" fill="${c.foam}"/><path d="M-17-6H18C15 1 10 4 5 4H-6C-11 4-15 1-17-6Z" fill="${c.navy}"/></g></g>
<path d="${line}V${H}H-2Z" fill="url(#sea)"/>
<path d="${line}" transform="translate(0 9)" fill="none" stroke="${c.lagoonLight}" stroke-opacity=".45" stroke-width="2"/><path d="${line}" fill="none" stroke="${c.foam}" stroke-width="3" stroke-linejoin="round"/>
${print(`${hours[order[top]]} at ${clock(order[top])}`, px + (left ? -24 : 24), py - 10, { fill: dark ? c.cream : c.ink, anchor: left ? 'end' : 'start', weight: 700 })}
<rect y="${sea}" width="${W}" height="${H - sea}" fill="${c.lagoonDeep}"/>
<path class="drift" d="M-20 ${sea + 8}q15-5 30 0t30 0M70 ${sea + 52}q15-5 30 0t30 0t30 0M250 ${sea + 54}q15-5 30 0t30 0M310 ${sea + 9}q15-5 30 0t30 0t30 0M150 ${sea + 11}q15-5 30 0t30 0" fill="none" stroke="${c.lagoonLight}" stroke-opacity=".55" stroke-width="2" stroke-linecap="round"/>
${[6, 12, 18, 0].map((h) => `<path d="M${n(x(h))} ${sea}v7" stroke="${c.cream}" stroke-width="2" stroke-linecap="round"/>${print(clock(h), Math.max(30, x(h)), sea + 31, { fill: c.cream, anchor: 'middle' })}`).join('')}`, {
    defs: `<linearGradient id="sky">${sky.map(([at, color]) => `<stop offset="${at}%" stop-color="${color}"/>`).join('')}</linearGradient><linearGradient id="haze" x2="0" y2="1"><stop offset=".25" stop-color="${c.cream}" stop-opacity="0"/><stop offset="1" stop-color="${c.cream}" stop-opacity=".5"/></linearGradient><linearGradient id="west"><stop offset=".55" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="daylight"><rect width="${n(W * 0.62)}" height="${H}" fill="url(#west)"/></mask><linearGradient id="sea" gradientUnits="userSpaceOnUse" x1="0" y1="${sea - tall}" x2="0" y2="${sea}"><stop offset="0" stop-color="#14879a"/><stop offset="1" stop-color="${c.lagoonDeep}"/></linearGradient>`,
    moves: `.boat{animation:bob 4s ease-in-out infinite alternate;transform-origin:${n(px)}px ${n(py)}px}.drift{animation:drift 7s ease-in-out infinite alternate}@keyframes bob{from{transform:rotate(-3deg)}to{transform:translateY(2px) rotate(3deg)}}@keyframes drift{to{transform:translateX(16px)}}`,
  });
}

// ── my week: a sandcastle for every weekday ─────────────────────────────────────────────────
export function week({ weekdays, commits }) {
  const names = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const most = Math.max(...weekdays, 1);
  const [ground, tall, wide] = [212, 88, 24];
  const x = (i) => 45 + i * 55;
  const best = weekdays.indexOf(most);
  const [body, edge] = ['#b27a41', '#8f5c2b'];
  const tower = (v, i) => {
    const h = (v / most) * tall;
    if (h < 1) return '';
    const [l, t] = [x(i) - wide / 2, ground - h];
    const teeth = Math.min(5, h / 2);
    const wall = `M${l} ${ground}V${n(t)}h6v${n(teeth)}h3v${n(-teeth)}h6v${n(teeth)}h3v${n(-teeth)}h6V${ground}Z`;
    const door = h > 26 ? `<path d="M${x(i) - 4} ${ground}v-8a4 4 0 0 1 8 0v8Z" fill="${edge}"/>` : '';
    const window = h > 48 ? `<path d="M${x(i)} ${n(t + 17)}v5" stroke="${edge}" stroke-width="4" stroke-linecap="round"/>` : '';
    return `<path d="${wall}" fill="${body}"/><path d="M${l + wide - 4} ${ground}V${n(t)}h4V${ground}Z" fill="${edge}" fill-opacity=".55"/><path d="M${l - 9} ${ground + 3}q${wide / 2 + 9}-11 ${wide + 18} 0Z" fill="${c.sandLight}"/>${window}${door}`;
  };
  const top = ground - tall;
  const say = `Commits by weekday: ${names.map((name, i) => `${name} ${weekdays[i]}`).join(', ')}.`;
  return card(say, `
<rect width="${W}" height="${H}" fill="url(#air)"/>
<path d="M0 158H${W}V200H0Z" fill="${c.lagoon}"/><path d="M0 158H${W}" stroke="${c.lagoonDeep}" stroke-opacity=".35" stroke-width="2"/>
<path class="drift" d="M22 170q12-4 24 0t24 0M150 166q12-4 24 0t24 0M286 173q12-4 24 0t24 0M382 167q12-4 24 0" fill="none" stroke="${c.lagoonLight}" stroke-width="2" stroke-linecap="round"/>
<path d="M0 187q26-7 52 0t52 0t52 0t52 0t52 0t52 0t52 0t60 0V${H}H0Z" fill="${c.foam}"/><path d="M0 191q26-7 52 0t52 0t52 0t52 0t52 0t52 0t52 0t60 0V${H}H0Z" fill="${c.sand}"/>
${grains(31, 170, 197, H)}
${heading('My week', 'Commits by weekday')}
<path d="M${x(best) - 0.5} ${top + 4}V${top - 26}" stroke="${c.woodDeep}" stroke-width="2.2" stroke-linecap="round"/><path class="flag" d="M${x(best) + 0.5} ${top - 26}q9-4 17 0q-3 6 0 12q-9 3-17 0Z" fill="${c.coral}"/>
${weekdays.map(tower).join('\n')}
${print(most, x(best) + 24, top - 13, { weight: 700 })}
${names.map((name, i) => print(name.slice(0, 3), x(i), ground + 32, { anchor: 'middle', weight: i === best ? 700 : 500 })).join('')}`, {
    defs: `<linearGradient id="air" x2="0" y2="1"><stop offset="0" stop-color="#b9e8ea"/><stop offset=".58" stop-color="#eef6e4"/></linearGradient>`,
    moves: `.flag{animation:wave 2.6s ease-in-out infinite alternate;transform-origin:${x(best)}px ${top - 20}px}.drift{animation:drift 7s ease-in-out infinite alternate}@keyframes wave{from{transform:skewY(-5deg)}to{transform:skewY(6deg) scaleX(.93)}}@keyframes drift{to{transform:translateX(14px)}}`,
  });
}

// ── my year: one footprint for each day a language was written ──────────────────────────────
export function year({ languages }) {
  const rows = languages.slice(0, 5);
  const most = Math.max(...rows.map((l) => l.days), 1);
  const worth = [1, 2, 5, 10, 20].find((u) => most / u <= 22); // days one footprint stands for
  const [from, step] = [118, 9.6];
  const y = (i) => 117 + i * 30;
  const foot = '<g id="foot"><ellipse cx="-5.6" cy=".3" rx="2.7" ry="2.3"/><path d="M-3.4-1.5C-.6-1.8 1.5-3.5 4.4-3.3C7-3 7.8-.6 7.300 1.200C6.600 3.300 4 3.600 1.500 2.900C-.4 2.400-2 2.200-3.400 2Z"/><circle cx="9.200" cy="-2.200" r="1.400"/><circle cx="9.700" cy=".6" r="1"/></g>';
  const walk = (l, i) => Array.from({ length: Math.max(1, Math.round(l.days / worth)) }, (_, k) => {
    const side = k % 2 ? 1 : -1;
    return `<use href="#foot" transform="translate(${n(from + 8 + k * step)} ${n(y(i) - 5 + side * 4.8)}) scale(.82 ${side * 0.86}) rotate(4)"/>`;
  });
  const trails = rows.map(walk);
  const say = rows.length
    ? `Days on which I wrote each language in the last 12 months: ${rows.map((l) => `${l.name} ${l.days}`).join(', ')}.`
    : 'No public code in the last 12 months.';
  return card(say, `
<rect width="${W}" height="${H}" fill="url(#beach)"/>
${grains(12, 420, 0, H)}
${heading('My year', worth === 1 ? 'Each footprint is a day I wrote it' : `Each footprint is ${worth} days I wrote it`)}
${rows.map((l, i) => `${print(l.name, 25, y(i))}<g fill="${c.foam}" fill-opacity=".9" transform="translate(.7 1.1)">${trails[i].join('')}</g><g fill="${c.print}">${trails[i].join('')}</g>${print(some(l.days, 'day'), W - 24, y(i), { anchor: 'end', weight: i ? 500 : 700 })}`).join('\n')}
${crab(368, 52, 0.52)}`, {
    defs: beach + foot,
  });
}

// ── so far: the totals, on the board under the awning ───────────────────────────────────────
export function soFar({ totals }) {
  const stripes = 9;
  const [l, r] = [8, W - 8];
  const width = (r - l) / stripes;
  const [hem, lace] = [38, 9];
  const cloth = Array.from({ length: stripes }, (_, i) => {
    const color = i % 2 ? c.cream : c.coral;
    const [a, b] = [22 + ((W - 44) * i) / stripes, 22 + ((W - 44) * (i + 1)) / stripes];
    const [p, q] = [l + width * i, l + width * (i + 1)];
    return `<path d="M${n(a)} 0H${n(b)}L${n(q)} ${hem}H${n(p)}Z" fill="${color}"/><path d="M${n(p)} ${hem}H${n(q)}v${lace - 6}a${n(width / 2)} ${lace + 4} 0 0 1${n(-width)} 0Z" fill="${color}"/><path d="M${n(p)} ${hem}H${n(q)}v2H${n(p)}Z" fill="${c.ink}" fill-opacity=".14"/>`;
  }).join('');
  const y = (i) => 134 + i * 31;
  const say = `So far: ${totals.map(([count, what]) => `${count.toLocaleString('en')} ${what}`).join(', ')}.`;
  return card(say, `
<rect width="${W}" height="${H}" fill="${c.sand}"/>${grains(5, 60, 0, H)}
<rect x="16" y="14" width="${W - 32}" height="${H - 24}" rx="4" fill="${c.woodDeep}"/><rect x="16" y="14" width="${W - 34}" height="${H - 27}" rx="4" fill="${c.wood}"/>
<g stroke="${c.woodDeep}" stroke-opacity=".35" stroke-width="1.2" fill="none"><path d="M21 70V230M25 90V180M${W - 24} 80V240M${W - 28} 100V200M60 ${H - 18}H180M210 ${H - 21}H360"/></g>
<rect x="30" y="26" width="${W - 60}" height="${H - 54}" fill="url(#slate)"/>
<path d="M30 48H${W - 30}V74H30Z" fill="url(#shade)"/>
${cloth}
${write('So far', 50, 98, 33, c.cream, { pen: 86 })}
${totals.map(([count, what], i) => write(count.toLocaleString('en'), 114, y(i), 25, '#ffd15c', { anchor: 'end', pen: 92 }) + write(what, 130, y(i), 19.5, c.cream, { pen: 84 })).join('\n')}
<rect x="52" y="${H - 38}" width="34" height="13" rx="4" fill="${c.sun}"/><path d="M58 ${H - 33}h.01M68 ${H - 30}h.01M76 ${H - 34}h.01" stroke="#c98a1e" stroke-width="3" stroke-linecap="round"/><path d="M100 ${H - 28}h20" stroke="${c.foam}" stroke-width="5" stroke-linecap="round"/><path d="M128 ${H - 28}h12" stroke="#ffd3da" stroke-width="5" stroke-linecap="round"/>`, {
    defs: `<linearGradient id="slate" x2="0" y2="1"><stop offset="0" stop-color="${c.slateDeep}"/><stop offset=".3" stop-color="${c.slate}"/><stop offset="1" stop-color="${c.slate}"/></linearGradient><linearGradient id="shade" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".4"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>`,
  });
}

// ── links: icons drawn into a tile of sand ──────────────────────────────────────────────────
export const icons = Object.keys(art.icons);
export const icon = ({ icon: name, label }) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="48" height="48" role="img" aria-label="${esc(label)}">
<title>${esc(label)}</title>
<defs>${beach}</defs>
<rect x="1" y="1" width="46" height="46" rx="12" fill="url(#beach)" stroke="${c.sandDeep}"/>
<g fill="none" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"><g transform="translate(10.7 11) scale(.28)" stroke="${c.foam}">${art.icons[name]}</g><g transform="translate(10 10) scale(.28)" stroke="${c.woodDeep}">${art.icons[name]}</g></g>
</svg>
`;

// ── projects: a surfboard for each ──────────────────────────────────────────────────────────
export const boards = Object.keys(art.boards);

/** Roughly how wide printed text is. Every system brings its own font, so this rather guesses too much than too little. */
const widths = [[0.26, "ijl.,:;'’!|I "], [0.36, 'ftr()-'], [0.52, 'ckszxvyJ'], [0.74, 'CDHNRUwGOQ'], [0.88, 'mM'], [0.98, 'W@%'], [0.68, 'TFZEPSXYVAKB&']];
const span = (text, size) => [...text].reduce((sum, l) => sum + (widths.find(([, set]) => set.includes(l))?.[0] ?? 0.58), 0) * size;

function wrap(text, room, size) {
  const lines = [''];
  for (const word of String(text).split(/\s+/)) {
    const longer = `${lines.at(-1)} ${word}`.trim();
    if (span(longer, size) <= room || !lines.at(-1)) lines[lines.length - 1] = longer;
    else lines.push(word);
  }
  return lines;
}

const lettered = (text, size) => [...text].reduce((sum, l) => sum + (letters[l]?.[0] ?? 250), 0) * size / 1000;

export function project({ title, text, tags = [], board }, i = 0) {
  const high = 196;
  const wide = lettered(title, 31);
  const words = [];
  let x = 25;
  for (const tag of tags) {
    words.push(print(tag, x, 178, { fill: c.soft, size: 13, weight: 700 }));
    x += span(tag, 13) + 15;
  }
  const lean = i % 2 ? -6 : 7;
  return card(`${title}. ${text}`, `
<rect width="${W}" height="${high}" fill="url(#beach)"/>
${grains(60 + i * 7, 300, 0, high)}
<ellipse cx="380" cy="178" rx="34" ry="6.5" fill="${c.woodDeep}" fill-opacity=".24"/>
<g transform="translate(364 100) rotate(${lean})"><svg x="-27" y="-87" width="54" height="172" viewBox="0 0 240 1120" preserveAspectRatio="none">${art.boards[board] || art.boards[boards[i % boards.length]]}</svg></g>
<path d="M318 ${high}C330 183 344 176 361 174C380 173 396 182 410 ${high}Z" fill="#ebd6aa"/><path d="M336 182C343 178 351 175.500 360 174.600" fill="none" stroke="${c.foam}" stroke-opacity=".7" stroke-width="1.6" stroke-linecap="round"/>
${write(title, 24, 46, 31, c.ink, { carved: true })}
<path d="M26 65q${n(wide / 8)}-4 ${n(wide / 4)}-.5t${n(wide / 4)} 0t${n(wide / 4)}-.5t${n(wide / 4)} .5" fill="none" stroke="${c.coral}" stroke-width="2.6" stroke-linecap="round"/>
${wrap(text, 276, 15).slice(0, 4).map((line, k) => print(line, 25, 91 + k * 20.5, { size: 15, weight: 500 })).join('\n')}
${words.join('')}`, { defs: beach + art.clip, high });
}
