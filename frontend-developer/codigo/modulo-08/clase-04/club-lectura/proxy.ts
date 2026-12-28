import { NextResponse, type NextRequest } from 'next/server'

// Comprobación optimista: solo mira si hay cookie. La de verdad está junto a los datos.
export function proxy(request: NextRequest) {
  if (!request.cookies.has('sesion')) {
    return NextResponse.redirect(new URL('/entrar', request.url))
  }
}

export const config = { matcher: '/ajustes/:path*' }
