import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  const isAuthenticated = request.cookies.get('mme_diallo_auth')?.value === 'true'
  const isLockPage = request.nextUrl.pathname === '/lock'

  // Si on n'est pas connecté et qu'on n'est pas sur la page de verrouillage -> redirection
  if (!isAuthenticated && !isLockPage) {
    return NextResponse.redirect(new URL('/lock', request.url))
  }

  // Si on est déjà connecté et qu'on essaie d'aller sur la page de verrouillage -> redirection
  if (isAuthenticated && isLockPage) {
    return NextResponse.redirect(new URL('/', request.url))
  }

  return NextResponse.next()
}

// On applique ce middleware à toutes les routes sauf les fichiers statiques et l'API
export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
}