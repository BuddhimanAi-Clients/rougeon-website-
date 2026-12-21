import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import '../index.css'
import '../App.css'
import '../storefront.css'
import { Anton, Inter } from 'next/font/google'
import { Providers } from './providers'
import { StoreLayout } from '../components/StoreLayout'
import { JsonLd } from '../components/seo/JsonLd'
import { fetchCategories, fetchCurrentSales, fetchSiteImages, fetchSiteTexts, fetchSiteTheme } from '../lib/server-api'
import { SiteImagesProvider } from '../lib/site-images'
import { SiteTextProvider } from '../lib/site-text'
import { DEFAULT_OG_IMAGE, openGraphWith, SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, SITE_URL, STORE, absoluteUrl } from '../lib/site'

// Anton matches the brand's Impact-style headlines on every device (phones do not
// ship Impact); Inter is the body face. Both are self-hosted by Next.js.
const display = Anton({ weight: '400', subsets: ['latin'], variable: '--font-anton', display: 'swap' })
const body = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' })

export async function generateMetadata(): Promise<Metadata> {
  const share = (await fetchSiteImages())?.['share-preview']
  return {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_TITLE, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: openGraphWith(share),
  twitter: { card: 'summary_large_image', title: SITE_TITLE, description: SITE_DESCRIPTION, images: [share ?? DEFAULT_OG_IMAGE] },
  icons: { icon: [{ url: '/favicon.ico', sizes: '48x48' }, { url: '/favicon.png', type: 'image/png', sizes: '64x64' }], apple: '/apple-touch-icon.png' },
  formatDetection: { telephone: false },
  }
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

export default async function RootLayout({ children }: { children: ReactNode }) {
  // Server-rendered navigation: the category links are in the HTML for search engines.
  const [categories, sales, siteImages, siteTexts, theme] = await Promise.all([fetchCategories(), fetchCurrentSales(), fetchSiteImages(), fetchSiteTexts(), fetchSiteTheme()])
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`} data-season={theme ?? undefined}>
      <body>
        <JsonLd data={organization} />
        <Providers>
          <SiteImagesProvider initial={siteImages}>
            <SiteTextProvider initial={siteTexts}>
              <StoreLayout categories={categories ?? undefined} sales={sales}>{children}</StoreLayout>
            </SiteTextProvider>
          </SiteImagesProvider>
        </Providers>
      </body>
    </html>
  )
}
