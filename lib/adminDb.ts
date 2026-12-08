'use client';
import { upload } from '@vercel/blob/client';

/**
 * The admin page's database client. It speaks the same small chain the pages use
 * (from().select().eq().order(), insert, update, delete, upsert) and sends each query
 * to /api/admin/db, which checks the admin cookie and runs it safely on the server.
 */
type Op = 'eq' | 'neq' | 'gte' | 'lte' | 'gt' | 'lt';
type Value = string | number | boolean | null;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = any;
export type Result<T = Row> = { data: T; error: { message: string; code?: string } | null };

class Query<T = Row[]> implements PromiseLike<Result<T>> {
  private spec: {
    table: string;
    action: 'select' | 'insert' | 'update' | 'delete' | 'upsert';
    columns?: string;
    values?: unknown;
    filters: { col: string; op: Op; value: Value }[];
    order: { col: string; asc: boolean }[];
    limit?: number;
    returning?: boolean;
  };
  private one: 'single' | 'maybe' | null = null;

  constructor(table: string) {
    this.spec = { table, action: 'select', filters: [], order: [] };
  }
  select(columns = '*'): Query<T> {
    if (this.spec.action === 'select') this.spec.columns = columns;
    else this.spec.returning = true;
    return this;
  }
  insert(values: Record<string, unknown> | Record<string, unknown>[]) { this.spec.action = 'insert'; this.spec.values = values; return this; }
  upsert(values: Record<string, unknown> | Record<string, unknown>[]) { this.spec.action = 'upsert'; this.spec.values = values; return this; }
  update(values: Record<string, unknown>) { this.spec.action = 'update'; this.spec.values = values; return this; }
  delete() { this.spec.action = 'delete'; return this; }
  private f(col: string, op: Op, value: Value) { this.spec.filters.push({ col, op, value }); return this; }
  eq(col: string, v: Value) { return this.f(col, 'eq', v); }
  neq(col: string, v: Value) { return this.f(col, 'neq', v); }
  gte(col: string, v: Value) { return this.f(col, 'gte', v); }
  lte(col: string, v: Value) { return this.f(col, 'lte', v); }
  gt(col: string, v: Value) { return this.f(col, 'gt', v); }
  lt(col: string, v: Value) { return this.f(col, 'lt', v); }
  order(col: string, opts?: { ascending?: boolean }) { this.spec.order.push({ col, asc: opts?.ascending !== false }); return this; }
  limit(n: number) { this.spec.limit = n; return this; }
  single(): Query<Row> { this.one = 'single'; return this as unknown as Query<Row>; }
  maybeSingle(): Query<Row> { this.one = 'maybe'; return this as unknown as Query<Row>; }

  private async run(): Promise<Result<T>> {
    try {
      const r = await fetch('/api/admin/db', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(this.spec),
        cache: 'no-store',
      });
      const j = (await r.json().catch(() => ({ data: null, error: { message: `Server error ${r.status}` } }))) as Result<Row[]>;
      if (r.status === 401) window.dispatchEvent(new Event('karas-signed-out'));
      if (j.error) return { data: null as T, error: j.error };
      if (this.one) {
        const row = (j.data || [])[0] ?? null;
        if (this.one === 'single' && !row) return { data: null as T, error: { message: 'Not found' } };
        return { data: row as T, error: null };
      }
      return { data: (j.data || []) as T, error: null };
    } catch {
      return { data: null as T, error: { message: 'No connection. Check the internet and try again.' } };
    }
  }

  then<A = Result<T>, B = never>(ok?: ((v: Result<T>) => A | PromiseLike<A>) | null, bad?: ((e: unknown) => B | PromiseLike<B>) | null): PromiseLike<A | B> {
    return this.run().then(ok, bad);
  }
}

export const adminDb = {
  from: (table: string) => new Query(table),
};
export type AdminDb = typeof adminDb;

/** Uploads a file straight from the phone to Vercel Blob. Returns its public address. */
export async function uploadFile(path: string, file: Blob, contentType: string, onProgress?: (pct: number) => void): Promise<string> {
  const blob = await upload(path, file, {
    access: 'public',
    contentType,
    handleUploadUrl: '/api/admin/upload',
    multipart: file.size > 20 * 1024 * 1024,
    onUploadProgress: onProgress ? ({ percentage }) => onProgress(percentage) : undefined,
  });
  return blob.url;
}

/** Removes an uploaded file. Addresses that are not in Vercel Blob are left alone. */
export async function removeFile(url: string): Promise<void> {
  await fetch('/api/admin/blob', { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url }) }).catch(() => {});
}
