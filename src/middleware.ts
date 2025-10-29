import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  // List of protected routes
  const protectedRoutes = ['/dashboard', '/admin']
  const isProtectedRoute = protectedRoutes.some(route => 
    request.nextUrl.pathname.startsWith(route)
  )

  // Skip middleware for API routes and static files
  if (request.nextUrl.pathname.startsWith('/api') || 
      request.nextUrl.pathname.includes('.') || 
      !isProtectedRoute) {
    return NextResponse.next()
  }

  // Check for auth in cookies (for server components)
  const authCookie = request.cookies.get('auth')
  
  // If no auth is found, redirect to login
  if (!authCookie) {
    const loginUrl = new URL('/auth/login', request.url)
    loginUrl.searchParams.set('from', request.nextUrl.pathname)
    return NextResponse.redirect(loginUrl)
  }

  try {
    // Verify the auth data is valid JSON
    const authData = JSON.parse(decodeURIComponent(authCookie.value))
    if (!authData?.user?.id) {
      throw new Error('Invalid auth data')
    }
  } catch (error) {
    // If auth data is invalid, clear it and redirect to login
    const response = NextResponse.redirect(new URL('/auth/login', request.url))
    response.cookies.delete('auth')
    return response
  }

  return NextResponse.next()
}

// Configure which routes the middleware will run on
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
}
