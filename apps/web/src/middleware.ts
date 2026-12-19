import { NextResponse, type NextRequest } from 'next/server';

/** /contact est servi par /fr/contact (réécriture interne) ; /fr/contact redirige vers l'adresse canonique /contact. */
export function middleware(req: NextRequest) {
  const url = req.nextUrl.clone();
  const seg = url.pathname.split('/')[1];
  if (seg === 'en') return NextResponse.next();
  if (seg === 'fr') {
    url.pathname = url.pathname.slice(3) || '/';
    return NextResponse.redirect(url, 308);
  }
  url.pathname = `/fr${url.pathname === '/' ? '' : url.pathname}`;
  return NextResponse.rewrite(url);
}

export const config = { matcher: ['/((?!_next/|admin(?:/|$)|session-client$|.*\\.[a-zA-Z0-9]+$).*)'] };
