// The Work Log: each training day from the Askesis app, as it was typed,
// read while the site is built.
//
// The build connects as `site_reader`, a database login that can read one
// view (site.work_log): the day and its text, with check-in lines (weight,
// sleep, energy, ...) already removed. Nothing else in the database is
// readable by it. Its connection string is the WORK_LOG_DATABASE_URL setting
// in Vercel and is never sent to the browser. Without it (e.g. a local build)
// the page says the log isn't available.
import postgres from 'postgres';

export interface Session {
  date: string; // YYYY-MM-DD
  text: string;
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
    const rows = await sql<{ performed_on: string; text: string }[]>`
      select performed_on::text as performed_on, text
      from site.work_log
      order by performed_on desc
    `;
    return rows.map((r) => ({ date: r.performed_on, text: r.text }));
  } finally {
    await sql.end({ timeout: 5 });
  }
}
