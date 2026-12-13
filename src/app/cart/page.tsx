import type { Metadata } from 'next'
import { Suspense } from 'react'
import { CartPage } from '../../views/CartPage'

// Personal pages: never shown in search results.
export const metadata: Metadata = { title: 'Your bag', robots: { index: false, follow: false } }

export default function Page() {
  return <Suspense><CartPage /></Suspense>
}
