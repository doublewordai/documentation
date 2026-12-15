import {NextRequest, NextResponse} from 'next/server'
import {prefersMarkdown, STOREFRONT_LINK_HEADER} from '@/lib/zeroclick'

// Per-request nonce CSP.
//
// A nonce must be unique per response, so the Content-Security-Policy header is
// built here (not in next.config.ts headers(), which is static). Next.js reads
// the nonce from the request's CSP header and stamps it onto every script tag
// it renders; `'strict-dynamic'` then lets those trusted scripts load their own
// chunks (Next bundles, Vercel Analytics, PostHog) without host allowlisting.
//
// Trade-off: emitting a per-request nonce opts every route into dynamic
// rendering (no full-route static cache). Accepted here in exchange for
// dropping `'unsafe-inline'` from script-src and getting real XSS containment.
//
// The non-CSP security headers stay in next.config.ts (they're static).
//
// `style-src` keeps `'unsafe-inline'`: Tailwind/Next emit inline styles, and
// inline styles are not a script-execution vector. `frame-src` allows the
// Sanity-authored video embeds. `connect-src` includes:
//   - `'self'` (covers PostHog via the /ingest rewrite)
//   - `https://app.doubleword.ai` for the sign-in flow — the auth callback
//     page on docs.doubleword.ai fetches
//     `/admin/api/v1/users/current/api-keys` from app.doubleword.ai with
//     `credentials: 'include'` to verify the SSO session. CORS is already
//     allowed on the control-layer side (see
//     internal/values/control-layer.yaml `allowed_origins`).
//   - `https://api.doubleword.ai` for the Scalar API-reference "Test Request"
//     feature at /inference-api/api-reference. The OpenAPI spec's server is
//     `https://api.doubleword.ai/v1`, so Scalar fires the try-it `fetch` at that
//     host from the browser; without it CSP blocks the request ("Failed to
//     fetch"). CORS is already allowed on the api side — docs.doubleword.ai is
//     in the same `allowed_origins` list (which covers the api proxy too).
//   - `https://status.doubleword.ai` for the StatusWidget component, which
//     fetches `/api/v1/summary` from the public status page to render
//     live incident status inline in docs pages.
//
// ZeroClick agent storefront: `https://cdn.zeroclick.io` (script-src) serves
// agents.js, which calls `https://api.zeroclick.io` (connect-src) and frames
// `https://agents.doubleword.ai` (frame-src). The footer badge image is served
// from `https://agents.doubleword.ai` (img-src).
function buildCsp(nonce: string): string {
  return [
    "default-src 'self'",
    "base-uri 'self'",
    // Google Analytics (gtag.js) host is listed for CSP2 browsers that ignore
    // 'strict-dynamic'; on CSP3 the nonce'd loader covers it. Its beacons/config
    // fetches need google-analytics + analytics.google.com in connect/img-src.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://www.googletagmanager.com https://cdn.zeroclick.io`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://cdn.sanity.io https://www.googletagmanager.com https://www.google-analytics.com https://*.google-analytics.com https://agents.doubleword.ai",
    "font-src 'self' data:",
    "connect-src 'self' https://app.doubleword.ai https://api.doubleword.ai https://status.doubleword.ai https://www.googletagmanager.com https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://api.zeroclick.io",
    'frame-src https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com https://agents.doubleword.ai',
    "worker-src 'self' blob:",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "object-src 'none'",
    'upgrade-insecure-requests',
  ].join('; ')
}

export function middleware(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64')
  const csp = buildCsp(nonce)

  // Forward the nonce + CSP on the request so Next.js stamps the nonce onto the
  // scripts it renders for this response.
  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('x-nonce', nonce)
  requestHeaders.set('Content-Security-Policy', csp)

  // Markdown negotiation for agents: a page request that prefers text/markdown
  // gets the llms.txt index (which links the ZeroClick agent storefront). The
  // llms.txt route sets `content-type: text/markdown` and `vary: accept` from
  // the same Accept check. `.md` URLs, /llms.txt itself, API routes and the
  // PostHog proxy keep their own responses.
  const {pathname} = request.nextUrl
  const markdown =
    request.method === 'GET' &&
    prefersMarkdown(request.headers.get('accept')) &&
    pathname !== '/llms.txt' &&
    !pathname.endsWith('.md') &&
    !pathname.startsWith('/api/') &&
    !pathname.startsWith('/ingest/')

  const response = markdown
    ? NextResponse.rewrite(new URL('/llms.txt', request.url), {request: {headers: requestHeaders}})
    : NextResponse.next({request: {headers: requestHeaders}})
  response.headers.set('Content-Security-Policy', csp)
  response.headers.set('link', STOREFRONT_LINK_HEADER)
  return response
}

export const config = {
  matcher: [
    // Run on documents, skip static assets / image optimizer / favicon, share
    // cards (/og/*) and image files, and skip prefetches. Images carry no
    // scripts, so they need no nonce, and running middleware on them stops the
    // CDN caching them: every request was a fresh MISS with a new Last-Modified.
    {
      source: '/((?!_next/static|_next/image|favicon.ico|og/|.*\\.(?:png|jpe?g|gif|svg|webp|avif|ico)$).*)',
      missing: [
        {type: 'header', key: 'next-router-prefetch'},
        {type: 'header', key: 'purpose', value: 'prefetch'},
      ],
    },
  ],
}
