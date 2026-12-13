import type { NextConfig } from 'next'

// Security headers for every page. The storefront is never embedded in another
// site, so framing is refused outright.
const securityHeaders = [
  // Development allows same-site framing for responsive testing pages.
  { key: 'X-Frame-Options', value: process.env.NODE_ENV === 'production' ? 'DENY' : 'SAMEORIGIN' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
]

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // The Vercel project still holds the API address as VITE_API_URL from the
  // Vite days; accept it so the variable does not have to be renamed.
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL ?? process.env.VITE_API_URL ?? 'http://localhost:3000',
  },
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      // Campaign photos and the hero video never change under the same name.
      { source: '/media/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=86400' }] },
    ]
  },
}

export default nextConfig
