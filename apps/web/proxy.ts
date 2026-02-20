import { getToken } from 'next-auth/jwt';
import { NextRequest, NextResponse } from 'next/server';

export { default } from 'next-auth/middleware';

const authRoutes = ['/login'];

export async function proxy(req: NextRequest) {
  const { nextUrl } = req;
  const { pathname, origin, search } = nextUrl;
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });

  const callbackUrl = `${pathname}${search}`;
  const loginUrl = new URL('/login', origin);
  loginUrl.searchParams.set('callbackUrl', callbackUrl);

  if (!token) {
    if (authRoutes.includes(pathname)) {
      return NextResponse.next();
    }
    return NextResponse.redirect(loginUrl);
  }

  if (authRoutes.includes(pathname)) {
    return NextResponse.redirect(new URL('/', origin));
  }

  return NextResponse.next();
}

export const config = { matcher: ['/((?!api|_next/static|_next/image|images|favicon.ico|$).*)'] };
