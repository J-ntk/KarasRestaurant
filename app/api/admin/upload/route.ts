import { NextResponse } from 'next/server';
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { isAdmin } from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

/**
 * Gives the admin page a short-lived token to upload a photo or video straight to
 * Vercel Blob from the phone (so big videos don't pass through the server).
 */
export async function POST(req: Request) {
  const body = (await req.json()) as HandleUploadBody;
  try {
    const json = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname) => {
        if (!(await isAdmin())) throw new Error('Signed out. Please sign in again.');
        if (!/^(photos|videos|posters)\//.test(pathname)) throw new Error('Bad upload path');
        return {
          allowedContentTypes: ['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime', 'video/webm'],
          maximumSizeInBytes: 200 * 1024 * 1024,
          addRandomSuffix: true,
          cacheControlMaxAge: 365 * 24 * 3600,
        };
      },
      // The admin page saves the new address itself right after the upload.
      onUploadCompleted: async () => {},
    });
    return NextResponse.json(json);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
