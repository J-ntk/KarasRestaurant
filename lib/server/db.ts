import 'server-only';
import postgres from 'postgres';

const url = process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
export const hasDb = Boolean(url);

type Sql = ReturnType<typeof postgres>;
const g = globalThis as unknown as { __karasSql?: Sql };

/** One small pool per server instance. prepare:false keeps it working behind Neon's pooler. */
export function db(): Sql {
  if (!hasDb) throw new Error('DATABASE_URL is not set');
  if (!g.__karasSql) {
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
    g.__karasSql = postgres(url, { prepare: false, max: 3, idle_timeout: 20, ssl: local ? false : 'require', onnotice: () => {} });
  }
  return g.__karasSql;
}
