import type { Metadata } from 'next'
import { Suspense } from 'react'
import { CheckoutPage } from '../../views/CheckoutPage'

// Personal pages: never shown in search results.
export const metadata: Metadata = { title: 'Checkout', robots: { index: false, follow: false } }

export default function Page() {
  return <Suspense><CheckoutPage /></Suspense>
}
