import { CARDS, YEAR_LINES, COMPAT_LINES, TAIL_LINES, NOTES } from './data.mjs';
import {
  calcBirthArcana,
  calcYearlyArcana,
  calcCompatibility,
  calcKarmicTail,
  calcArcanaChart,
  parseDateText,
  formatIsoDate,
  formatDisplayDate,
  buildSiteUrl,
  MONTHS,
} from './engine.mjs';

const READ_ONLY_ANNOTATIONS = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};

export const TOOLS = [
  {
    name: 'calculate_birth_arcana',
    title: 'Arcana Calculator (Tarot Birth Card)',
    description:
      'Calculate a person’s Major Arcana birth card (1–22) from their date of birth using the Rider-Waite digit-sum method (8 = Strength, 11 = Justice, 22 = The Fool). Returns the step-by-step math, card keywords, plain-English summary, and a direct link to the full reading on Find My Arcana.',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        birth_date: {
          type: 'string',
          description: 'Date of birth, e.g. "1995-07-24", "July 24, 1995", or "24 July 1995".',
        },
      },
      required: ['birth_date'],
    },
  },
  {
    name: 'calculate_yearly_arcana',
    title: 'Yearly Arcana Calculator',
    description:
      'Calculate a person’s yearly tarot card (1–22) for a target year (defaults to 2027) from their birth month and day.',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        birth_date: {
          type: 'string',
          description: 'Optional full date of birth (e.g. "1995-07-24"). If provided, month and day are extracted automatically.',
        },
        month: {
          type: 'integer',
          minimum: 1,
          maximum: 12,
          description: 'Birth month (1–12), used if birth_date is not provided.',
        },
        day: {
          type: 'integer',
          minimum: 1,
          maximum: 31,
          description: 'Birth day (1–31), used if birth_date is not provided.',
        },
        year: {
          type: 'integer',
          minimum: 1900,
          maximum: 2099,
          default: 2027,
          description: 'Target year for the yearly arcana card (defaults to 2027).',
        },
      },
    },
  },
  {
    name: 'calculate_arcana_compatibility',
    title: 'Arcana Compatibility Calculator',
    description:
      'Compare two dates of birth (or two Major Arcana numbers 1–22) to calculate their arcana compatibility score (total, attraction, talking, staying) and the tarot card they make together.',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        first_birth_date: {
          type: 'string',
          description: 'First person’s date of birth (e.g. "1995-07-24").',
        },
        second_birth_date: {
          type: 'string',
          description: 'Second person’s date of birth (e.g. "1998-06-12").',
        },
        first_card: {
          type: 'integer',
          minimum: 1,
          maximum: 22,
          description: 'Optional first Major Arcana number (1–22) instead of first_birth_date.',
        },
        second_card: {
          type: 'integer',
          minimum: 1,
          maximum: 22,
          description: 'Optional second Major Arcana number (1–22) instead of second_birth_date.',
        },
      },
    },
  },
  {
    name: 'calculate_karmic_tail',
    title: 'Karmic Tail Calculator',
    description:
      'Calculate the three-card Karmic Tail code (e.g. 18-9-9) from a date of birth using the destiny matrix method.',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        birth_date: {
          type: 'string',
          description: 'Date of birth, e.g. "1995-07-24" or "July 24, 1995".',
        },
      },
      required: ['birth_date'],
    },
  },
  {
    name: 'calculate_arcana_chart',
    title: 'Arcana Chart (Destiny Matrix) Calculator',
    description:
      'Calculate all 32 numbers of an Arcana Chart (Destiny Matrix chart) from a date of birth, including center card, day/month/year/sum cards, love line, money line, and karmic tail.',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        birth_date: {
          type: 'string',
          description: 'Date of birth, e.g. "1995-07-24" or "July 24, 1995".',
        },
      },
      required: ['birth_date'],
    },
  },
];

function ok(text) {
  return { content: [{ type: 'text', text }] };
}

function fail(message) {
  return { isError: true, content: [{ type: 'text', text: message }] };
}

function cardLabel(n) {
  const c = CARDS[n];
  return `${c.n} — ${c.name} (${c.roman})`;
}

export function callTool(name, args = {}) {
  switch (name) {
    case 'calculate_birth_arcana': {
      const parsed = parseDateText(args.birth_date);
      if (!parsed) {
        return fail('Invalid birth_date. Please provide a valid date such as "1995-07-24" or "July 24, 1995".');
      }
      const res = calcBirthArcana(parsed.d, parsed.m, parsed.y);
      const card = CARDS[res.n];
      const iso = formatIsoDate(parsed.d, parsed.m, parsed.y);
      const url = buildSiteUrl('/', `dob=${iso}`);
      const steps = res.line2 ? `${res.line1} ${res.line2}` : res.line1;
      const lines = [
        `## Birth Arcana: ${cardLabel(card.n)}`,
        `- **Date of birth**: ${formatDisplayDate(parsed.d, parsed.m, parsed.y)}`,
        `- **How it adds up**: ${steps}`,
        `- **Keywords**: ${card.keywords.join(', ')}`,
        `- **Summary**: ${card.line}`,
        `- **One small thing to try today**: ${card.today}`,
      ];
      if (NOTES[card.n]) lines.push(`- **Note**: ${NOTES[card.n]}`);
      lines.push(`- **Full 5-part reading**: [Arcana Calculator on Find My Arcana](${url})`);
      lines.push('');
      lines.push('_For fun and self-reflection only — not a prediction or medical, legal, or financial advice._');
      return ok(lines.join('\n'));
    }

    case 'calculate_yearly_arcana': {
      let d = args.day;
      let m = args.month;
      let iso = '';
      if (args.birth_date) {
        const parsed = parseDateText(args.birth_date);
        if (!parsed) {
          return fail('Invalid birth_date. Please provide a valid date such as "1995-07-24".');
        }
        d = parsed.d;
        m = parsed.m;
        iso = formatIsoDate(parsed.d, parsed.m, parsed.y);
      }
      const year = args.year === undefined ? 2027 : Number(args.year);
      const res = calcYearlyArcana(Number(d), Number(m), year);
      if (!res) {
        return fail('Please provide either a valid birth_date or integer month (1–12) and day (1–31), plus an optional year (1900–2099).');
      }
      const card = CARDS[res.n];
      const steps = res.line2 ? `${res.line1} ${res.line2}` : res.line1;
      const url = buildSiteUrl('/yearly-arcana', iso ? `dob=${iso}` : '');
      const lines = [
        `## ${year} Yearly Arcana: ${cardLabel(card.n)}`,
        `- **Birthday**: ${MONTHS[Number(m) - 1]} ${Number(d)}`,
        `- **Target year**: ${year}`,
        `- **How it adds up**: ${steps}`,
        `- **Keywords**: ${card.keywords.join(', ')}`,
        `- **Year theme**: ${YEAR_LINES[card.n] || card.line}`,
        `- **Full yearly reading**: [Yearly Arcana Calculator](${url})`,
      ];
      return ok(lines.join('\n'));
    }

    case 'calculate_arcana_compatibility': {
      let a = args.first_card ? Number(args.first_card) : null;
      let b = args.second_card ? Number(args.second_card) : null;
      let labelA = a ? cardLabel(a) : '';
      let labelB = b ? cardLabel(b) : '';

      if (!a && args.first_birth_date) {
        const p1 = parseDateText(args.first_birth_date);
        if (!p1) return fail('Invalid first_birth_date.');
        a = calcBirthArcana(p1.d, p1.m, p1.y).n;
        labelA = `${cardLabel(a)} (${formatDisplayDate(p1.d, p1.m, p1.y)})`;
      }
      if (!b && args.second_birth_date) {
        const p2 = parseDateText(args.second_birth_date);
        if (!p2) return fail('Invalid second_birth_date.');
        b = calcBirthArcana(p2.d, p2.m, p2.y).n;
        labelB = `${cardLabel(b)} (${formatDisplayDate(p2.d, p2.m, p2.y)})`;
      }
      if (!a || !b || !CARDS[a] || !CARDS[b]) {
        return fail('Please provide either two birth dates (first_birth_date, second_birth_date) or two Major Arcana numbers (first_card, second_card from 1 to 22).');
      }

      const compat = calcCompatibility(a, b);
      const together = CARDS[compat.card];
      const url = buildSiteUrl('/compatibility');
      const lines = [
        `## Arcana Compatibility: ${compat.total}%`,
        `- **Person 1**: ${labelA}`,
        `- **Person 2**: ${labelB}`,
        `- **Card you make together**: ${cardLabel(together.n)}`,
        `- **Scores**: Total ${compat.total}% · Attraction ${compat.attraction}% · Talking ${compat.talking}% · Staying ${compat.staying}%`,
        `- **Dynamic**: ${COMPAT_LINES[together.n] || together.line}`,
        `- **Full pair reading**: [Arcana Compatibility Calculator](${url})`,
      ];
      return ok(lines.join('\n'));
    }

    case 'calculate_karmic_tail': {
      const parsed = parseDateText(args.birth_date);
      if (!parsed) {
        return fail('Invalid birth_date. Please provide a valid date such as "1995-07-24".');
      }
      const tail = calcKarmicTail(parsed.d, parsed.m, parsed.y);
      const [c1, c2, c3] = tail.cards.map((n) => CARDS[n]);
      const url = buildSiteUrl('/karmic-tail-calculator', `tail-${tail.id}`);
      const lines = [
        `## Karmic Tail: ${tail.id}`,
        `- **Date of birth**: ${formatDisplayDate(parsed.d, parsed.m, parsed.y)}`,
        `- **Where it starts**: ${cardLabel(c1.n)}`,
        `- **How it shows**: ${cardLabel(c2.n)}`,
        `- **What to learn**: ${cardLabel(c3.n)}`,
        `- **Pattern summary**: ${TAIL_LINES[tail.id] || 'A recurring three-card pattern in your destiny matrix.'}`,
        `- **Full karmic tail guide**: [Karmic Tail Calculator](${url})`,
      ];
      return ok(lines.join('\n'));
    }

    case 'calculate_arcana_chart': {
      const parsed = parseDateText(args.birth_date);
      if (!parsed) {
        return fail('Invalid birth_date. Please provide a valid date such as "1995-07-24".');
      }
      const chart = calcArcanaChart(parsed.d, parsed.m, parsed.y);
      const iso = formatIsoDate(parsed.d, parsed.m, parsed.y);
      const url = buildSiteUrl('/arcana-chart', `dob=${iso}`);
      const fmtTriple = (arr) => `${arr.join('-')} (${arr.map((n) => CARDS[n].name).join(', ')})`;
      const lines = [
        `## Arcana Chart (Destiny Matrix) — ${formatDisplayDate(parsed.d, parsed.m, parsed.y)}`,
        `- **Center card (E)**: ${cardLabel(chart.center)}`,
        `- **Day card (A)**: ${cardLabel(chart.day)}`,
        `- **Month card (B)**: ${cardLabel(chart.month)}`,
        `- **Year card (C)**: ${cardLabel(chart.year)}`,
        `- **Sum card (D)**: ${cardLabel(chart.sum)}`,
        `- **Love line (D3-O-N)**: ${fmtTriple(chart.loveLine)}`,
        `- **Money line (C3-P-N)**: ${fmtTriple(chart.moneyLine)}`,
        `- **Karmic tail (D3-D2-D)**: ${fmtTriple(chart.karmicTail)}`,
        `- **All 32 numbers**: \`${JSON.stringify(chart.numbers)}\``,
        `- **Interactive star diagram & full reading**: [Free Destiny Matrix Chart](${url})`,
      ];
      return ok(lines.join('\n'));
    }

    default:
      return fail(`Unknown tool: ${name}`);
  }
}
