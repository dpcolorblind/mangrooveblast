// Generates text-free SVG stand-in frames for Ian's portfolio until his real images arrive.
// Every file is a placeholder for a client file; the page names each slot in a comment.
import { writeFileSync, mkdirSync } from 'node:fs';

const P = { bg: '#e8e8e3', surface: '#dcdcd6', ink: '#181715', muted: '#5c5b56', accent: '#bfb21a', inv: '#242321', paper: '#f3f3ef', line: '#c9c9c2' };
const out = new URL('../img/', import.meta.url);
mkdirSync(out, { recursive: true });

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

const rect = (x, y, w, h, fill, r = 0, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;
const bars = (x, y, w, n, fill, h = 14, gap = 26) => Array.from({ length: n }, (_, i) => rect(x, y + i * gap, i === n - 1 ? w * 0.62 : w, h, fill, h / 2)).join('');

// A website window: chrome, nav, hero, content. Variant picks the layout.
function site({ ground, win, ink, accent, img, variant }) {
  const W = 1600, H = 1200, wx = 120, wy = 110, ww = 1360, wh = 1090;
  let s = rect(0, 0, W, H, ground);
  s += rect(wx, wy, ww, wh, win, 28);
  s += rect(wx, wy, ww, 64, ink, 28) + rect(wx, wy + 36, ww, 28, ink);
  s += [0, 1, 2].map(i => `<circle cx="${wx + 40 + i * 30}" cy="${wy + 32}" r="8" fill="${win}" opacity=".5"/>`).join('');
  const cx = wx + 72, cy = wy + 120, cw = ww - 144;
  s += rect(cx, cy, 120, 18, ink, 9) + [0, 1, 2, 3].map(i => rect(cx + cw - 600 + i * 110, cy, 80, 14, ink, 7, 'opacity=".45"')).join('') + rect(cx + cw - 110, cy - 10, 110, 38, accent, 19);
  const top = cy + 90;
  if (variant === 'split') {
    s += bars(cx, top + 40, 520, 3, ink, 44, 66);
    s += bars(cx, top + 270, 460, 3, ink, 14, 28).replace(/fill="[^"]+"/g, `fill="${ink}" opacity=".45"`);
    s += rect(cx, top + 380, 180, 52, accent, 26);
    s += rect(cx + 640, top, cw - 640, 460, img, 20);
    s += `<circle cx="${cx + 640 + (cw - 640) / 2}" cy="${top + 230}" r="120" fill="${accent}" opacity=".9"/>`;
    s += [0, 1, 2].map(i => rect(cx + i * ((cw - 48) / 3 + 24), top + 520, (cw - 48) / 3, 300, img, 16)).join('');
  } else if (variant === 'centre') {
    s += bars(cx + cw / 2 - 380, top + 30, 760, 2, ink, 52, 76);
    s += rect(cx + cw / 2 - 100, top + 210, 200, 52, accent, 26);
    s += rect(cx, top + 310, cw, 520, img, 20);
    s += `<path d="M${cx} ${top + 830} L${cx + cw * .35} ${top + 520} L${cx + cw * .6} ${top + 720} L${cx + cw * .78} ${top + 600} L${cx + cw} ${top + 830} Z" fill="${accent}" opacity=".85"/>`;
  } else {
    s += rect(cx, top, cw, 400, img, 20);
    s += bars(cx + 56, top + 220, 560, 2, win, 40, 60);
    s += [0, 1, 2, 3].map(i => {
      const w = (cw - 72) / 4, x = cx + i * (w + 24);
      return rect(x, top + 440, w, 240, i === 1 ? accent : img, 16) + bars(x, top + 710, w * .8, 2, ink, 14, 28).replace(/fill="[^"]+"/g, `fill="${ink}" opacity=".5"`);
    }).join('');
  }
  return s;
}

// A magazine spread, an identity sheet, a phone wallpaper set, a stationery sheet.
function graphic(kind) {
  const W = 1600, H = 1200; let s = rect(0, 0, W, H, kind === 'mag' ? P.bg : kind === 'id' ? P.ink : kind === 'phone' ? P.accent : P.inv);
  if (kind === 'mag') {
    s += rect(160, 160, 640, 880, P.paper, 6) + rect(800, 160, 640, 880, P.paper, 6) + rect(796, 160, 8, 880, P.line);
    s += rect(160, 160, 640, 560, P.ink, 6) + `<circle cx="480" cy="440" r="170" fill="${P.accent}"/>`;
    s += bars(220, 780, 520, 6, P.ink, 12, 28).replace(/fill="[^"]+"/g, `fill="${P.ink}" opacity=".55"`);
    s += bars(870, 240, 500, 2, P.ink, 46, 70) + bars(870, 420, 230, 16, P.ink, 10, 24).replace(/fill="[^"]+"/g, `fill="${P.ink}" opacity=".5"`) + bars(1140, 420, 230, 16, P.ink, 10, 24).replace(/fill="[^"]+"/g, `fill="${P.ink}" opacity=".5"`);
  } else if (kind === 'id') {
    s += `<circle cx="560" cy="600" r="250" fill="none" stroke="${P.accent}" stroke-width="56"/><circle cx="560" cy="600" r="90" fill="${P.accent}"/>`;
    s += bars(920, 470, 440, 2, P.paper, 52, 84) + bars(920, 680, 360, 3, P.paper, 14, 30).replace(/fill="[^"]+"/g, `fill="${P.paper}" opacity=".5"`);
  } else if (kind === 'phone') {
    s += [0, 1, 2].map(i => {
      const x = 260 + i * 400, y = i === 1 ? 160 : 240;
      const g = [P.ink, P.paper, P.inv][i];
      return rect(x, y, 300, 620 + (i === 1 ? 160 : 0), g, 44) + `<circle cx="${x + 150}" cy="${y + 260}" r="${80 + i * 20}" fill="${i === 1 ? P.accent : P.accent}" opacity="${i === 1 ? 1 : .8}"/>` + rect(x + 110, y + 24, 80, 14, i === 1 ? P.ink : P.paper, 7, 'opacity=".4"');
    }).join('');
  } else {
    s += rect(180, 200, 760, 800, P.paper, 6) + rect(1000, 200, 420, 260, P.paper, 6) + rect(1000, 520, 420, 480, P.ink, 6);
    s += `<path d="M260 380 q90 -120 180 0 t180 0" fill="none" stroke="${P.ink}" stroke-width="22" stroke-linecap="round"/>` + bars(260, 480, 560, 10, P.ink, 12, 34).replace(/fill="[^"]+"/g, `fill="${P.ink}" opacity=".5"`);
    s += `<circle cx="1110" cy="330" r="58" fill="${P.accent}"/>` + bars(1190, 300, 180, 2, P.ink, 14, 34);
    s += `<path d="M1080 860 q70 -120 140 0 t140 0" fill="none" stroke="${P.accent}" stroke-width="22" stroke-linecap="round"/>`;
  }
  return s;
}

// A still from a motion piece: shapes caught mid-move.
function motion(v) {
  const W = 1600, H = 1200; let s = rect(0, 0, W, H, v === 1 ? P.ink : v === 2 ? P.accent : P.inv);
  const a = v === 2 ? P.ink : P.accent, b = v === 2 ? P.paper : P.paper;
  if (v === 3) {
    s += [0,1,2,3].map(i => `<rect x="${260 + i * 290}" y="${700 - i * 110}" width="220" height="${220 + i * 110}" rx="110" fill="${i === 2 ? a : b}" opacity="${i === 2 ? 1 : .35 + i * .15}"/>`).join('');
    s += `<circle cx="1260" cy="300" r="70" fill="${a}"/>`;
  } else if (v === 0) {
    s += `<circle cx="560" cy="600" r="260" fill="${a}"/><rect x="820" y="340" width="380" height="380" rx="90" fill="${b}" transform="rotate(18 1010 530)"/>`;
    s += [0, 1, 2, 3, 4].map(i => `<circle cx="${380 + i * 210}" cy="980" r="${18 + i * 6}" fill="${b}" opacity="${.25 + i * .15}"/>`).join('');
    s += `<path d="M260 300 C 520 120, 900 140, 1300 300" fill="none" stroke="${b}" stroke-width="10" stroke-dasharray="2 26" stroke-linecap="round" opacity=".6"/>`;
  } else if (v === 1) {
    s += [0, 1, 2].map(i => `<rect x="${330 + i * 330}" y="${380 + (i % 2) * 80}" width="260" height="260" rx="${i === 1 ? 130 : 56}" fill="${i === 1 ? a : b}" opacity="${i === 2 ? .85 : 1}"/>`).join('');
    s += rect(330, 820, 920, 14, b, 7, 'opacity=".25"') + rect(330, 820, 520, 14, a, 7);
  } else {
    s += `<circle cx="800" cy="560" r="300" fill="none" stroke="${a}" stroke-width="40" stroke-dasharray="560 1300" stroke-linecap="round" transform="rotate(-30 800 560)"/>`;
    s += `<path d="M680 560 l90 90 l180 -200" fill="none" stroke="${a}" stroke-width="48" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  return s;
}

const svg = (body, w = 1600, h = 1200) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`;
const write = (name, body) => writeFileSync(new URL(name, out), svg(body));

const looks = [
  { ground: P.surface, win: P.paper, ink: P.ink, accent: P.accent, img: P.line },
  { ground: P.ink, win: P.paper, ink: P.ink, accent: P.accent, img: P.surface },
  { ground: P.accent, win: P.paper, ink: P.ink, accent: P.ink, img: P.surface },
  { ground: P.inv, win: P.bg, ink: P.ink, accent: P.accent, img: P.line },
];
const variants = ['split', 'centre', 'grid'];
const sites = ['bruce-superfoods', 'moxie', 'legite', 'shipguy', 'glofox', 'turnbuilt', 'house-of-plants', 'custom-sauces', 'bpp-inspection', 'collab-cafe', '48-tools'];
sites.forEach((n, i) => write(`${n}.svg`, site({ ...looks[i % 4], variant: variants[(i + Math.floor(i / 4)) % 3] })));
[['retreat-magazine', 'mag'], ['spider', 'id'], ['instawallpaper', 'phone'], ['luigis-landscaping', 'sheet']].forEach(([n, k]) => write(`${n}.svg`, graphic(k)));
[0, 1, 2, 3].forEach(v => write(`lottie-${v}.svg`, motion(v)));
console.log('written', sites.length + 8, 'files');
