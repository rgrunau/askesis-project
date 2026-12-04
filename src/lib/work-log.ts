// The Work Log: training sessions from the Askesis app, read while the site
// is built.
//
// The build connects as `site_reader`, a database login that can read one
// view (site.work_log) holding only the training: no check-ins, food, notes
// or account details. Its connection string is the WORK_LOG_DATABASE_URL
// setting in Vercel and is never sent to the browser. Without it (e.g. a
// local build) the page says the log isn't available.
import postgres from 'postgres';

type Unit = 'lb' | 'kg' | null;

export interface LoggedSet {
  reps: number | null;
  load: number | null;
  implements: number;
  unit: Unit;
  bodyweight: boolean;
  duration_s: number | null;
  rest_s: number | null;
  distance_m: number | null;
  side: 'both' | 'left' | 'right' | 'each';
  rpe: number | null;
  warmup: boolean;
  status: 'done' | 'missed' | 'skipped';
}

export interface LoggedItem {
  exercise: string | null;
  group: string | null;
  scheme_kind: string;
  scheme: Record<string, unknown>;
  sets: LoggedSet[];
}

export interface LoggedBlock {
  kind: string;
  label: string;
  rounds: number | null;
  work_s: number | null;
  rest_s: number | null;
  items: LoggedItem[];
}

export interface LoggedPb {
  exercise: string;
  reps: number;
  load: number;
  implements: number;
  unit: Unit;
}

export interface Session {
  date: string; // YYYY-MM-DD
  title: string;
  blocks: LoggedBlock[];
  pbs: LoggedPb[];
}

export async function workLog(): Promise<Session[] | null> {
  const url = import.meta.env.WORK_LOG_DATABASE_URL ?? process.env.WORK_LOG_DATABASE_URL;
  if (!url) {
    console.warn('[work-log] WORK_LOG_DATABASE_URL is not set, so the Work Log is empty.');
    return null;
  }
  // Supabase needs TLS; `?sslmode=disable` is only for testing against a local database.
  const sql = postgres(url, {
    ssl: url.includes('sslmode=disable') ? false : 'require',
    max: 1,
    prepare: false,
    connect_timeout: 15,
  });
  try {
    const rows = await sql<{ performed_on: string; title: string; blocks: LoggedBlock[]; pbs: LoggedPb[] }[]>`
      select performed_on::text as performed_on, title, blocks, pbs
      from site.work_log
      order by performed_on desc
    `;
    return rows.map((r) => ({ date: r.performed_on, title: r.title, blocks: r.blocks, pbs: r.pbs }));
  } finally {
    await sql.end({ timeout: 5 });
  }
}

// ---------------------------------------------------------------------------
// Formatting: write a logged exercise back the way the notebook reads.

const num = (n: number) => String(Math.round(n * 100) / 100);

function seconds(s: number): string {
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const r = s % 60;
  return r ? `${m}:${String(r).padStart(2, '0')}` : `${m} min`;
}

function load(set: LoggedSet): string {
  const w = set.load ? `${set.implements > 1 ? `${set.implements}×` : ''}${num(set.load)}` : '';
  if (set.bodyweight) return w ? `BW + ${w}` : 'BW';
  return w;
}

/** One set's work without its load: "8", "30s", "400 m". */
function work(set: LoggedSet): string {
  const parts: string[] = [];
  if (set.reps !== null) parts.push(String(set.reps));
  if (set.duration_s !== null) parts.push(seconds(set.duration_s));
  if (set.distance_m !== null) parts.push(`${num(set.distance_m)} m`);
  return parts.join(' / ');
}

/**
 * The sets of one exercise in a line, e.g. "3 × 5 @ 32 kg",
 * "10, 8, 6, 4 @ 115, 155, 200, 225 lb", "4 × 30s". Skipped sets are left out.
 */
export function describeSets(sets: LoggedSet[]): string {
  const done = sets.filter((s) => s.status !== 'skipped');
  if (done.length === 0) return '';
  const unit = done.find((s) => s.unit)?.unit ?? '';
  const works = done.map(work);
  const loads = done.map(load);
  const sameWork = works.every((w) => w === works[0]);
  const sameLoad = loads.every((l) => l === loads[0]);
  const each = done.some((s) => s.side === 'each') ? ' each side' : '';
  const missed = done.filter((s) => s.status === 'missed').length;

  let text: string;
  if (sameWork && !works[0]) {
    // Loads only, e.g. a ladder written as weights: "70, 2×44, 2×53 lb".
    text = sameLoad ? `${done.length} × ${loads[0]}` : loads.map((l) => l || '—').join(', ');
  } else if (sameWork && sameLoad) {
    const w = works[0] || '';
    text = done.length > 1 ? `${done.length} × ${w || 'sets'}` : w;
    if (loads[0]) text += ` @ ${loads[0]}`;
  } else if (sameLoad) {
    text = works.join(', ') + (loads[0] ? ` @ ${loads[0]}` : '');
  } else if (sameWork) {
    text = `${done.length} × ${works[0]} @ ${loads.map((l) => l || '—').join(', ')}`;
  } else {
    // Mixed: the unit follows the last loaded set, so "…, 6 @ 295 lb, 4" never
    // reads as if the final set were 4 lb.
    const last = loads.findLastIndex((l) => /\d/.test(l));
    text = done
      .map((s, i) => (loads[i] ? `${works[i]} @ ${loads[i]}${i === last && unit ? ` ${unit}` : ''}` : works[i]))
      .join(', ');
  }
  const unitPlaced = !sameWork && !sameLoad;
  if (unit && !unitPlaced && loads.some((l) => /\d/.test(l))) text += ` ${unit}`;
  text += each;
  if (missed) text += ` (${missed} missed)`;
  return text.trim();
}

export function blockTitle(b: LoggedBlock): string {
  const name = b.label || b.kind.charAt(0).toUpperCase() + b.kind.slice(1);
  // A label the notebook already wrote as rounds ("4 Rounds 30\" each") stands as is.
  if (!b.rounds || /round/i.test(b.label)) return name;
  const timing = b.work_s ? ` · ${seconds(b.work_s)}${b.rest_s ? ` on / ${seconds(b.rest_s)} off` : ''}` : '';
  return `${name} · ${b.rounds} rounds${timing}`;
}

/** New bests in a session, one line per exercise: "Box Squat · 10 @ 115, 4 @ 225 lb". */
export function pbLines(pbs: LoggedPb[]): string[] {
  const by = new Map<string, LoggedPb[]>();
  for (const p of pbs) by.set(p.exercise, [...(by.get(p.exercise) ?? []), p]);
  return [...by].map(([exercise, list]) => {
    list.sort((a, b) => b.reps - a.reps);
    const units = new Set(list.map((p) => p.unit));
    const one = units.size === 1 ? [...units][0] : null;
    const parts = list.map(
      (p) => `${p.reps} @ ${p.implements > 1 ? `${p.implements}×` : ''}${num(p.load)}${!one && p.unit ? ` ${p.unit}` : ''}`,
    );
    return `${exercise} · ${parts.join(', ')}${one ? ` ${one}` : ''}`;
  });
}
