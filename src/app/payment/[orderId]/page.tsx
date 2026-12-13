import type { Metadata } from 'next'
import { Suspense } from 'react'
import { PaymentPage } from '../../../views/PaymentPage'

// Personal pages: never shown in search results.
export const metadata: Metadata = { title: 'Payment', robots: { index: false, follow: false } }

export default function Page() {
  return <Suspense><PaymentPage /></Suspense>
}
