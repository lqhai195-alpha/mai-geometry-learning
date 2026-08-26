// src/middleware.ts
// Server-side guards:
// - Legacy /admin tools keep HTTP Basic Auth only when explicitly enabled.
// - learning pages/APIs require the signed learning session cookie so direct
//   links cannot bypass the client login gate.
//
// Runs on the Edge runtime, so keep this file free of Node-only APIs.

import { NextResponse } from 'next/server'
import { checkAdminAuth, unauthorizedResponse } from '@/lib/adminAuth'
import { isPublicPreview } from '@/core/config/appMode'
import { areLegacyToolsEnabled } from '@/core/config/legacyTools'
import { getSessionSecret, LEARNING_SESSION_COOKIE } from '@/core/security/sessionConfig'

let cachedSessionSecret: string | null = null
let cachedSessionKey: Promise<CryptoKey> | null = null

function base64UrlToBytes(value: string): Uint8Array {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(value.length / 4) * 4, '=')
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index)
  return bytes
}

async function isValidSignature(payload: string, signature: string): Promise<boolean> {
  const secret = getSessionSecret()
  if (!secret) return false
  if (cachedSessionSecret !== secret || !cachedSessionKey) {
    cachedSessionSecret = secret
    cachedSessionKey = crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify'],
    )
  }
  const key = await cachedSessionKey
  try {
    const signatureBytes = Uint8Array.from(base64UrlToBytes(signature))
    return await crypto.subtle.verify(
      'HMAC',
      key,
      signatureBytes,
      new TextEncoder().encode(payload),
    )
  } catch {
    return false
  }
}

async function hasLearningSession(request: Request): Promise<boolean> {
  const header = request.headers.get('cookie') ?? ''
  const token = header
    .split(';')
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${LEARNING_SESSION_COOKIE}=`))
    ?.slice(LEARNING_SESSION_COOKIE.length + 1)

  if (!token) return false
  const [payload, signature] = token.split('.')
  if (!payload || !signature) return false
  if (!(await isValidSignature(payload, signature))) return false

  try {
    const parsed = JSON.parse(new TextDecoder().decode(base64UrlToBytes(payload))) as { exp?: number; role?: string }
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) return false
    return parsed.role === 'admin' || parsed.role === 'teacher' || parsed.role === 'student'
  } catch {
    return false
  }
}

function hasLearningSessionPayload(request: Request): boolean {
  const header = request.headers.get('cookie') ?? ''
  const token = header
    .split(';')
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${LEARNING_SESSION_COOKIE}=`))
    ?.slice(LEARNING_SESSION_COOKIE.length + 1)
  const payload = token?.split('.')[0]
  if (!payload) return false

  try {
    const parsed = JSON.parse(new TextDecoder().decode(base64UrlToBytes(payload))) as { exp?: number; role?: string }
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) return false
    return parsed.role === 'admin' || parsed.role === 'teacher' || parsed.role === 'student'
  } catch {
    return false
  }
}

function isAuthRoute(pathname: string) {
  return pathname.startsWith('/api/auth/')
}

function isAdminRoute(pathname: string) {
  return pathname === '/admin' || pathname.startsWith('/admin/') || pathname.startsWith('/api/admin/')
}

function isPublicPage(pathname: string) {
  return pathname === '/'
    || pathname === '/privacy'
    || pathname === '/terms'
    || pathname === '/manifest.webmanifest'
}

function isProtectedApi(pathname: string) {
  return pathname.startsWith('/api/curriculum/')
    || pathname.startsWith('/api/geo-ai/')
    || pathname.startsWith('/api/geogebra/')
    || pathname.startsWith('/api/teacher/')
    || pathname.startsWith('/api/student/')
    || pathname.startsWith('/api/classrooms')
    || pathname.startsWith('/api/assignments')
    || pathname.startsWith('/api/management/')
    || pathname.startsWith('/api/profile/')
    || pathname === '/api/dashboard'
}

function isPreviewReadRoute(request: Request, pathname: string) {
  if (request.method !== 'GET') return false
  return pathname === '/api/geo-ai/shapes'
    || pathname === '/api/geo-ai/shapes/version'
    || pathname === '/api/geo-ai/shapes/showcase'
    || pathname.startsWith('/api/geo-ai/shapes/')
    || pathname === '/api/geo-ai/examples'
    || pathname === '/api/curriculum/lessons'
    || pathname.startsWith('/api/curriculum/lessons/')
    || pathname.startsWith('/api/practical/lessons/')
    || pathname === '/api/dashboard'
}

export async function middleware(request: Request): Promise<Response> {
  const url = new URL(request.url)
  const { pathname } = url

  if (isAdminRoute(pathname)) {
    if (areLegacyToolsEnabled()) {
      const result = checkAdminAuth(request)
      return result.ok ? NextResponse.next() : unauthorizedResponse(result.status)
    }

    // Retired mutation APIs must not become reachable through learning auth.
    // The /admin page itself continues below as an authenticated alias and its
    // server component redirects authorized users to the new management area.
    if (pathname.startsWith('/api/admin/')) {
      return NextResponse.json({ error: 'Tính năng này không khả dụng.' }, { status: 404 })
    }
  }

  if (isAuthRoute(pathname)) return NextResponse.next()

  // Preview exposes only static/read-only curriculum endpoints. Mutations,
  // account data, paid AI and TTS remain protected.
  if (isPublicPreview()) {
    if (!pathname.startsWith('/api/') || isPreviewReadRoute(request, pathname)) {
      return NextResponse.next()
    }
    return NextResponse.json({ error: 'Tính năng này không khả dụng ở chế độ công khai.' }, { status: 403 })
  }

  if (isProtectedApi(pathname) && !getSessionSecret()) {
    return NextResponse.json({ error: 'Hệ thống xác thực chưa được cấu hình.' }, { status: 503 })
  }

  // Page components verify the HMAC again before rendering private content.
  // Parsing the payload here avoids paying WebCrypto startup cost on every navigation.
  const ok = pathname.startsWith('/api/')
    ? await hasLearningSession(request)
    : hasLearningSessionPayload(request)

  if (isProtectedApi(pathname) && !ok) {
    return NextResponse.json({ error: 'Bạn cần đăng nhập.' }, { status: 401 })
  }

  // Deep links return to the public landing page and open authentication there.
  if (!isPublicPage(pathname) && !pathname.startsWith('/api/') && !ok) {
    const loginUrl = new URL('/', request.url)
    loginUrl.searchParams.set('auth', '1')
    loginUrl.searchParams.set('next', `${pathname}${url.search}`)
    return NextResponse.redirect(loginUrl)
  }

  if (pathname.startsWith('/learning-admin') && ok) {
    try {
      const header = request.headers.get('cookie') ?? ''
      const token = header.split(';').map((item) => item.trim())
        .find((item) => item.startsWith(`${LEARNING_SESSION_COOKIE}=`))
        ?.slice(LEARNING_SESSION_COOKIE.length + 1)
      const payload = token?.split('.')[0]
      const parsed = payload ? JSON.parse(new TextDecoder().decode(base64UrlToBytes(payload))) as { role?: string } : null
      if (parsed?.role !== 'admin') return NextResponse.redirect(new URL('/dashboard', request.url))
    } catch {
      return NextResponse.redirect(new URL('/dashboard', request.url))
    }
  }

  if (ok && !isPublicPage(pathname) && !pathname.startsWith('/api/') && !pathname.startsWith('/learning-admin')) {
    try {
      const header = request.headers.get('cookie') ?? ''
      const token = header.split(';').map((item) => item.trim())
        .find((item) => item.startsWith(`${LEARNING_SESSION_COOKIE}=`))
        ?.slice(LEARNING_SESSION_COOKIE.length + 1)
      const payload = token?.split('.')[0]
      const parsed = payload ? JSON.parse(new TextDecoder().decode(base64UrlToBytes(payload))) as { mustChangePassword?: boolean } : null
      if (parsed?.mustChangePassword && pathname !== '/change-password') {
        return NextResponse.redirect(new URL('/change-password', request.url))
      }
    } catch {
      return NextResponse.redirect(new URL('/', request.url))
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/api/:path*',
    '/geo-v1/:path*',
    '/((?!_next/static|_next/image|favicon.ico|icon.svg|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico|css|js|map|txt|csv|json|webmanifest|mp3|wav|ogg)$).*)',
  ],
}
