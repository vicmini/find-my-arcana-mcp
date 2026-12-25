// Deterministic Major Arcana calculation engine for Find My Arcana.
// Matches https://findmyarcana.com math 1:1 (birth card, yearly card, compatibility, karmic tail, 32-number chart).

export const SITE_ORIGIN = 'https://findmyarcana.com';

export const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const MONTH_MAP = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12,
};

const TRAITS = {
  1:  [7, 8, 4, 4, 5],
  2:  [7, 2, 2, 7, 5],
  3:  [7, 5, 4, 8, 10],
  4:  [5, 6, 3, 10, 6],
  5:  [3, 4, 5, 9, 6],
  6:  [9, 6, 7, 6, 8],
  7:  [7, 9, 5, 5, 4],
  8:  [6, 5, 4, 9, 9],
  9:  [4, 1, 2, 9, 6],
  10: [7, 8, 6, 3, 6],
  11: [4, 5, 9, 8, 5],
  12: [4, 2, 3, 7, 7],
  13: [7, 4, 5, 3, 4],
  14: [4, 4, 5, 9, 9],
  15: [10, 7, 6, 4, 5],
  16: [8, 8, 9, 3, 4],
  17: [6, 5, 6, 7, 9],
  18: [7, 3, 4, 6, 7],
  19: [8, 9, 6, 7, 10],
  20: [6, 6, 7, 6, 5],
  21: [6, 7, 6, 6, 6],
  22: [8, 10, 7, 2, 6],
};

export function pad2(v) {
  const s = String(v);
  return s.length < 2 ? '0' + s : s;
}

export function daysInMonth(m, y) {
  return new Date(y, m, 0).getDate();
}

export function isValidDate(d, m, y) {
  if (!Number.isInteger(d) || !Number.isInteger(m) || !Number.isInteger(y)) return false;
  if (y < 1900 || y > 2099 || m < 1 || m > 12 || d < 1) return false;
  return d <= daysInMonth(m, y);
}

export function digits(n) {
  return String(Math.abs(n)).split('').reduce((a, b) => a + Number(b), 0);
}

export function reduceNum(n) {
  let v = n;
  while (v > 22) v = digits(v);
  return v;
}

export function reduceDigitsString(str) {
  const ds = str.split('').map(Number);
  const total = ds.reduce((a, b) => a + b, 0);
  let line1 = ds.join(' + ') + ' = ' + total;
  let line2 = '';
  let n = total;
  if (total > 22) {
    const two = String(total).split('').map(Number);
    n = two.reduce((a, b) => a + b, 0);
    line1 += ',';
    line2 = 'then ' + two.join(' + ') + ' = ' + n + '.';
  } else {
    line1 += '.';
  }
  return { n, line1, line2 };
}

export function calcBirthArcana(d, m, y) {
  if (!isValidDate(d, m, y)) return null;
  return reduceDigitsString(pad2(d) + pad2(m) + String(y));
}

export function calcYearlyArcana(d, m, year = 2027) {
  if (!Number.isInteger(d) || !Number.isInteger(m) || !Number.isInteger(year)) return null;
  if (m < 1 || m > 12 || d < 1 || year < 1900 || year > 2099) return null;
  if (d > daysInMonth(m, 2028)) return null;
  const res = reduceDigitsString(pad2(d) + pad2(m) + String(year));
  return { ...res, year };
}

export function calcKarmicTail(d, m, y) {
  if (!isValidDate(d, m, y)) return null;
  const last = reduceNum(reduceNum(d) + m + reduceNum(digits(y)));
  const center = reduceNum(reduceNum(d) + m + reduceNum(digits(y)) + last);
  const first = reduceNum(last + center);
  const second = reduceNum(first + last);
  const cards = [first, second, last];
  return { cards, id: cards.join('-') };
}

export function calcArcanaChart(d, m, y) {
  if (!isValidDate(d, m, y)) return null;
  const c = { A: reduceNum(d), B: m, C: reduceNum(digits(y)) };
  const set = (k, ...keys) => {
    let n = 0;
    for (const key of keys) n += c[key];
    c[k] = reduceNum(n);
  };
  set('D', 'A', 'B', 'C');
  set('E', 'A', 'B', 'C', 'D');
  set('F', 'A', 'B');
  set('G', 'B', 'C');
  set('H', 'C', 'D');
  set('I', 'D', 'A');
  set('X', 'F', 'G', 'H', 'I');
  'ABCDFGHI'.split('').forEach((k, i) => {
    set(k + '3', k, i < 4 ? 'E' : 'X');
    set(k + '2', k, k + '3');
  });
  set('Y', 'X', 'E');
  set('V', 'A3', 'E');
  set('W', 'B3', 'E');
  set('N', 'D3', 'C3');
  set('O', 'D3', 'N');
  set('P', 'C3', 'N');

  return {
    numbers: c,
    center: c.E,
    day: c.A,
    month: c.B,
    year: c.C,
    sum: c.D,
    loveLine: [c.D3, c.O, c.N],
    moneyLine: [c.C3, c.P, c.N],
    karmicTail: [c.D3, c.D2, c.D],
  };
}

function togetherCard(a, b) {
  return reduceNum(a + b);
}

function rawCompat(a, b) {
  const A = TRAITS[a];
  const B = TRAITS[b];
  const R = TRAITS[togetherCard(a, b)];
  const avg = (i) => (A[i] + B[i]) / 2;
  const min = (i) => Math.min(A[i], B[i]);
  const gap = Math.abs(A[1] - B[1]);
  return [
    0.8 * avg(0) + 0.2 * R[0] + Math.min(gap, 5) * 0.3,
    0.45 * avg(2) + 0.35 * min(2) + 0.2 * R[2],
    0.35 * avg(3) + 0.25 * min(3) + 0.15 * R[3] + 0.25 * avg(4),
  ];
}

const LOW = 50;
const HIGH = 98;
const LIMITS = [0, 1, 2].map((i) => {
  const all = [];
  for (let a = 1; a <= 22; a++) {
    for (let b = a; b <= 22; b++) all.push(rawCompat(a, b)[i]);
  }
  return [Math.min(...all), Math.max(...all)];
});

export function calcCompatibility(a, b) {
  if (!TRAITS[a] || !TRAITS[b]) return null;
  const parts = rawCompat(a, b).map((v, i) =>
    Math.round(LOW + ((HIGH - LOW) * (v - LIMITS[i][0])) / (LIMITS[i][1] - LIMITS[i][0]))
  );
  const avg = (parts[0] + parts[1] + parts[2]) / 3;
  const total = Math.round(
    Math.max(Math.min(...parts), Math.min(Math.max(...parts), 75 + (avg - 73) * 1.8))
  );
  return {
    card: togetherCard(a, b),
    attraction: parts[0],
    talking: parts[1],
    staying: parts[2],
    total,
  };
}

export function formatIsoDate(d, m, y) {
  return `${y}-${pad2(m)}-${pad2(d)}`;
}

export function formatDisplayDate(d, m, y) {
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}

export function parseDateText(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const text = raw.trim().replace(/\s+/g, ' ').slice(0, 80);

  let m = /\b(19\d{2}|20\d{2})[-/.](\d{1,2})[-/.](\d{1,2})\b/.exec(text);
  if (m) {
    const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
    return isValidDate(d, mo, y) ? { d, m: mo, y } : null;
  }

  m = /\b([a-zA-Z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(19\d{2}|20\d{2})\b/.exec(text);
  if (m) {
    const mo = MONTH_MAP[m[1].toLowerCase()];
    const d = Number(m[2]), y = Number(m[3]);
    return mo && isValidDate(d, mo, y) ? { d, m: mo, y } : null;
  }

  m = /\b(\d{1,2})(?:st|nd|rd|th)?\s+([a-zA-Z]{3,9})\.?,?\s+(19\d{2}|20\d{2})\b/.exec(text);
  if (m) {
    const d = Number(m[1]), mo = MONTH_MAP[m[2].toLowerCase()], y = Number(m[3]);
    return mo && isValidDate(d, mo, y) ? { d, m: mo, y } : null;
  }

  m = /\b(\d{1,2})([/.-])(\d{1,2})\2(19\d{2}|20\d{2})\b/.exec(text);
  if (m) {
    const a = Number(m[1]), sep = m[2], b = Number(m[3]), y = Number(m[4]);
    let d, mo;
    if (a > 12) {
      d = a; mo = b;
    } else if (b > 12) {
      mo = a; d = b;
    } else if (sep === '.') {
      d = a; mo = b;
    } else {
      mo = a; d = b;
    }
    return isValidDate(d, mo, y) ? { d, m: mo, y } : null;
  }

  return null;
}

export function buildSiteUrl(path = '/', hash = '') {
  const cleanPath = path.startsWith('/') ? path : '/' + path;
  const base = `${SITE_ORIGIN}${cleanPath === '/' ? '/' : cleanPath}`;
  return hash ? `${base}#${hash.replace(/^#/, '')}` : base;
}
