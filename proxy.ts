import { NextResponse, type NextRequest } from 'next/server';

const LANGS = ['en', 'el', 'ro', 'tr'];

function pickLang(req: NextRequest) {
  const saved = req.cookies.get('lang')?.value;
  if (saved && LANGS.includes(saved)) return saved;
  const header = req.headers.get('accept-language') || '';
  for (const part of header.split(',')) {
    const code = part.trim().slice(0, 2).toLowerCase();
    if (LANGS.includes(code)) return code;
  }
  return 'en';
}

export function proxy(req: NextRequest) {
  const url = req.nextUrl.clone();
  url.pathname = '/' + pickLang(req);
  return NextResponse.redirect(url);
}

export const config = { matcher: ['/'] };
