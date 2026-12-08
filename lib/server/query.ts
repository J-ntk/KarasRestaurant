import 'server-only';
import { db } from './db';

/**
 * A small, safe query runner for the admin page and the public data loader.
 * Table and column names are checked against a whitelist pattern and quoted;
 * every value goes in as a parameter. Rows come back through json_agg so they
 * look exactly as the browser expects (numbers as numbers, dates as YYYY-MM-DD).
 */
export const TABLES = ['settings', 'areas', 'dining_tables', 'bookings', 'menu_categories', 'menu_items', 'media', 'reviews'] as const;
export type Table = (typeof TABLES)[number];
const KEY: Record<Table, string> = {
  settings: 'key', areas: 'id', dining_tables: 'id', bookings: 'id', menu_categories: 'id', menu_items: 'id', media: 'id', reviews: 'id',
};

export type FilterOp = 'eq' | 'neq' | 'gte' | 'lte' | 'gt' | 'lt';
export type Filter = { col: string; op: FilterOp; value: string | number | boolean | null };
export type Spec = {
  table: Table;
  action: 'select' | 'insert' | 'update' | 'delete' | 'upsert';
  columns?: string;
  values?: Record<string, unknown> | Record<string, unknown>[];
  filters?: Filter[];
  order?: { col: string; asc: boolean }[];
  limit?: number;
  returning?: boolean;
};

const IDENT = /^[a-z_][a-z0-9_]{0,40}$/;
const OPS: Record<FilterOp, string> = { eq: '=', neq: '<>', gte: '>=', lte: '<=', gt: '>', lt: '<' };

export class QueryError extends Error {}

function id(name: string): string {
  if (typeof name !== 'string' || !IDENT.test(name)) throw new QueryError(`bad column ${String(name)}`);
  return `"${name}"`;
}

export async function runQuery(spec: Spec): Promise<unknown[]> {
  if (!spec || !TABLES.includes(spec.table)) throw new QueryError('unknown table');
  const t = id(spec.table);
  const params: unknown[] = [];
  const p = (v: unknown) => { params.push(v); return `$${params.length}`; };

  // Filters, with each column qualified by the table name (needed in UPDATE ... FROM).
  const where = (spec.filters || []).map((f) => {
    if (!(f.op in OPS)) throw new QueryError('bad filter');
    const col = `${t}.${id(f.col)}`;
    if (f.value === null) return f.op === 'neq' ? `${col} is not null` : `${col} is null`;
    const v = typeof f.value === 'boolean' ? String(f.value) : f.value;
    if (typeof v !== 'string' && typeof v !== 'number') throw new QueryError('bad filter value');
    return `${col} ${OPS[f.op]} ${p(v)}`;
  });
  const whereSql = where.length ? ` where ${where.join(' and ')}` : '';

  let body: string;
  switch (spec.action) {
    case 'select': {
      const cols = !spec.columns || spec.columns.trim() === '*' ? '*' : spec.columns.split(',').map((c) => id(c.trim())).join(', ');
      const order = (spec.order || []).map((o) => `${id(o.col)} ${o.asc ? 'asc' : 'desc'}`).join(', ');
      const limit = spec.limit ? ` limit ${Math.min(Math.max(1, Math.floor(Number(spec.limit) || 1)), 1000)}` : '';
      body = `select ${cols} from ${t}${whereSql}${order ? ` order by ${order}` : ''}${limit}`;
      break;
    }
    case 'insert':
    case 'upsert': {
      const rows = Array.isArray(spec.values) ? spec.values : [spec.values || {}];
      if (!rows.length) return [];
      const cols = Object.keys(rows[0]).map(id);
      if (!cols.length) throw new QueryError('nothing to insert');
      // jsonb_populate_recordset lets Postgres convert each value to its column type (uuid[], jsonb, numeric, date...).
      body = `insert into ${t} (${cols.join(', ')}) select ${cols.join(', ')} from jsonb_populate_recordset(null::${t}, ${p(rows)}::jsonb)`;
      if (spec.action === 'upsert') {
        const key = `"${KEY[spec.table]}"`;
        const upd = cols.filter((c) => c !== key).map((c) => `${c} = excluded.${c}`);
        body += ` on conflict (${key}) do ${upd.length ? `update set ${upd.join(', ')}` : 'nothing'}`;
      }
      if (spec.returning) body += ' returning *';
      break;
    }
    case 'update': {
      if (!where.length) throw new QueryError('update needs a filter');
      const v = (spec.values || {}) as Record<string, unknown>;
      const cols = Object.keys(v).map(id);
      if (!cols.length) throw new QueryError('nothing to update');
      const src = `(select * from jsonb_populate_record(null::${t}, ${p(v)}::jsonb)) as v`;
      body = `update ${t} set ${cols.map((c) => `${c} = v.${c}`).join(', ')} from ${src}${whereSql}`;
      if (spec.returning) body += ` returning ${t}.*`;
      break;
    }
    case 'delete': {
      if (!where.length) throw new QueryError('delete needs a filter');
      body = `delete from ${t}${whereSql}${spec.returning ? ' returning *' : ''}`;
      break;
    }
    default:
      throw new QueryError('bad action');
  }

  if (spec.action !== 'select' && !spec.returning) {
    await db().unsafe(body, params as never[]);
    return [];
  }
  const wrapped = spec.action === 'select'
    ? `select coalesce(json_agg(r), '[]'::json) as rows from (${body}) r`
    : `with r as (${body}) select coalesce(json_agg(r), '[]'::json) as rows from r`;
  const res = await db().unsafe(wrapped, params as never[]);
  const rows = (res[0] as { rows?: unknown } | undefined)?.rows;
  return typeof rows === 'string' ? JSON.parse(rows) : (rows as unknown[]) || [];
}
