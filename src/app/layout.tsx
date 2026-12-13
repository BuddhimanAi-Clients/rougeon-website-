import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import '../index.css'
import '../App.css'
import { Providers } from './providers'
import { StoreLayout } from '../components/StoreLayout'
import { JsonLd } from '../components/seo/JsonLd'
import { DEFAULT_OG_IMAGE, defaultOpenGraph, SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, SITE_URL, STORE, absoluteUrl } from '../lib/site'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_TITLE, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: defaultOpenGraph,
  twitter: { card: 'summary_large_image', title: SITE_TITLE, description: SITE_DESCRIPTION, images: [DEFAULT_OG_IMAGE] },
  icons: { icon: [{ url: '/favicon.png', type: 'image/png' }, { url: '/favicon.svg', type: 'image/svg+xml' }], apple: '/apple-touch-icon.png' },
  formatDetection: { telephone: false },
}

export const viewport: Viewport = {
  themeColor: '#0b0b0d',
  width: 'device-width',
  initialScale: 1,
}

// Who the store is, for search results and the knowledge panel.
const organization = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': ['Organization', 'ClothingStore'],
      '@id': `${SITE_URL}/#store`,
      name: SITE_NAME,
      url: SITE_URL,
      logo: absoluteUrl('/brand/star.png'),
      image: absoluteUrl(DEFAULT_OG_IMAGE),
      telephone: STORE.phone,
      email: STORE.email,
      address: { '@type': 'PostalAddress', streetAddress: STORE.address, addressLocality: STORE.locality, addressCountry: STORE.country },
      sameAs: [STORE.instagram],
      currenciesAccepted: 'NPR',
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      name: SITE_NAME,
      url: SITE_URL,
      publisher: { '@id': `${SITE_URL}/#store` },
      potentialAction: { '@type': 'SearchAction', target: `${SITE_URL}/shop?search={search_term_string}`, 'query-input': 'required name=search_term_string' },
    },
  ],
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <JsonLd data={organization} />
        <Providers>
          <StoreLayout>{children}</StoreLayout>
        </Providers>
      </body>
    </html>
  )
}
