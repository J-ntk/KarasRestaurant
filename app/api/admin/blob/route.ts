import { NextResponse } from 'next/server';
import { del } from '@vercel/blob';
import { isAdmin, sameOrigin } from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

/** Deletes an uploaded file from Vercel Blob when Fatih removes it from the gallery. */
export async function DELETE(req: Request) {
  if (!sameOrigin(req) || !(await isAdmin())) return NextResponse.json({ error: 'Signed out' }, { status: 401 });
  const { url } = await req.json().catch(() => ({ url: '' }));
  let host = '';
  try { host = new URL(String(url)).host; } catch { /* not a URL */ }
  if (!host.endsWith('.blob.vercel-storage.com')) return NextResponse.json({ ok: true, skipped: true });
  try {
    await del(String(url));
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
