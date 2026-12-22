/**
 * Understands spoken or typed German set entries:
 * "80 Kilo, 8 Wiederholungen", "zweiundachtzig komma fünf mal acht",
 * "12 mit 40 Kilo, zwei im Tank".
 */
export interface SpokenSet {
  weight_kg: number | null;
  reps: number | null;
  rir: number | null;
}

const UNITS: Record<string, number> = { null: 0, ein: 1, eins: 1, eine: 1, einen: 1, einer: 1, zwei: 2, zwo: 2, drei: 3, vier: 4, fuenf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, zwoelf: 12, dreizehn: 13, vierzehn: 14, fuenfzehn: 15, sechzehn: 16, siebzehn: 17, achtzehn: 18, neunzehn: 19 };
const TENS: Record<string, number> = { zwanzig: 20, dreissig: 30, vierzig: 40, fuenfzig: 50, sechzig: 60, siebzig: 70, achtzig: 80, neunzig: 90 };

/** German number word (0 … 999, also "…einhalb") or null */
export function germanNumber(word: string): number | null {
  let w = word;
  let half = 0;
  if (w === 'einhalb' || w === 'halb') return 0.5;
  if (w === 'eineinhalb' || w === 'anderthalb') return 1.5;
  if (w.endsWith('einhalb')) {
    half = 0.5;
    w = w.slice(0, -'einhalb'.length).replace(/und$/, '');
  }
  const below100 = (s: string): number | null => {
    if (s in UNITS) return UNITS[s];
    if (s in TENS) return TENS[s];
    const m = s.match(/^(ein|zwei|zwo|drei|vier|fuenf|sechs|sieben|acht|neun)und([a-z]+)$/);
    return m && m[2] in TENS ? TENS[m[2]] + UNITS[m[1]] : null;
  };
  const direct = below100(w);
  if (direct !== null) return direct + half;
  const h = w.match(/^(ein|zwei|zwo|drei|vier|fuenf|sechs|sieben|acht|neun)?hundert(?:und)?([a-z]*)$/);
  if (!h) return null;
  const rest = h[2] ? below100(h[2]) : 0;
  return rest === null ? null : (h[1] ? UNITS[h[1]] : 1) * 100 + rest + half;
}

type Tok = { n: number } | { w: string };

function tokenize(text: string): Tok[] {
  const s = text
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/(\d)\s*[.,]\s*(\d)/g, '$1.$2')
    .replace(/(\d)½/g, '$1.5')
    .replace(/[×*]/g, ' x ')
    .replace(/(\d)([a-z])/g, '$1 $2')
    .replace(/([a-z])(\d)/g, '$1 $2')
    .replace(/[^a-z0-9. ]/g, ' ')
    .replace(/\.(?!\d)/g, ' ');
  const raw: Tok[] = s
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => {
      if (/^\d+(\.\d+)?$/.test(w)) return { n: Number(w) };
      const n = germanNumber(w);
      return n === null ? { w } : { n };
    });
  // "82 komma 5" / "82 einhalb"
  const out: Tok[] = [];
  for (let i = 0; i < raw.length; i++) {
    const t = raw[i];
    const next = raw[i + 1];
    const after = raw[i + 2];
    if ('n' in t && next && 'w' in next && (next.w === 'komma' || next.w === 'punkt') && after && 'n' in after) {
      out.push({ n: Number(`${t.n}.${String(after.n).replace('.', '')}`) });
      i += 2;
    } else if ('n' in t && next && 'n' in next && next.n === 0.5) {
      out.push({ n: t.n + 0.5 });
      i += 1;
    } else out.push(t);
  }
  return out;
}

const isKg = (w: string) => /^(kg|kilo|kilos|kilogramm)$/.test(w);
const isRep = (w: string) => /^(wdh|wiederholung|wiederholungen|wiederholt|reps?|stueck)$/.test(w);
const isTimes = (w: string) => w === 'x' || w === 'mal';
const isReserve = (w: string) => /^(rir|reserve|tank|uebrig)$/.test(w);

export function parseSpokenSet(text: string): SpokenSet {
  const toks = tokenize(text);
  const used = new Set<number>();
  let weight: number | null = null;
  let reps: number | null = null;
  let rir: number | null = null;
  const num = (i: number) => {
    const t = toks[i];
    return t && 'n' in t && !used.has(i) ? t.n : null;
  };
  const word = (i: number) => {
    const t = toks[i];
    return t && 'w' in t ? t.w : '';
  };

  // reps in reserve: "rir 2", "zwei in reserve", "noch 2 im tank", "2 übrig"
  for (let i = 0; i < toks.length && rir === null; i++) {
    if (!isReserve(word(i))) continue;
    const at = word(i) === 'rir' && num(i + 1) !== null ? i + 1 : [i - 1, i - 2, i - 3].find((k) => num(k) !== null && !isKg(word(k + 1)) && !isRep(word(k + 1)));
    if (at !== undefined && num(at)! <= 10) {
      rir = Math.round(num(at)!);
      used.add(at);
    }
  }
  for (let i = 0; i < toks.length; i++) {
    const n = num(i);
    if (n === null) continue;
    if (weight === null && isKg(word(i + 1))) {
      weight = n;
      used.add(i);
    } else if (reps === null && isRep(word(i + 1))) {
      reps = n;
      used.add(i);
    }
  }
  // "80 mal 8": weight × reps; "80 Kilo 8 mal": the number before "mal" is the rep count
  for (let i = 0; i < toks.length && reps === null; i++) {
    if (!isTimes(word(i))) continue;
    const after = num(i + 1);
    const before = num(i - 1);
    if (after !== null && !isKg(word(i + 2))) {
      reps = after;
      used.add(i + 1);
      if (weight === null && before !== null) {
        weight = before;
        used.add(i - 1);
      }
    } else if (before !== null) {
      reps = before;
      used.add(i - 1);
    }
  }
  const free = toks.map((_, i) => i).filter((i) => num(i) !== null);
  if (reps === null && weight !== null && free.length) reps = num(free[0]);
  else if (reps === null && free.length >= 2) {
    weight = num(free[0]);
    reps = num(free[1]);
  } else if (reps === null && free.length === 1) reps = num(free[0]);
  else if (weight === null && reps !== null && free.length) weight = num(free[0]);

  const okW = weight !== null && weight >= 0 && weight < 1000;
  const okR = reps !== null && reps >= 1 && reps < 1000 && Number.isInteger(reps);
  return { weight_kg: okW ? Math.round(weight! * 100) / 100 : null, reps: okR ? reps : null, rir };
}
