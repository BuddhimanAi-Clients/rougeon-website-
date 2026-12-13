import type { Metadata } from 'next'
import { Suspense } from 'react'
import { OrderDetailPage } from '../../../views/OrderDetailPage'

// Personal pages: never shown in search results.
export const metadata: Metadata = { title: 'Order details', robots: { index: false, follow: false } }

export default function Page() {
  return <Suspense><OrderDetailPage /></Suspense>
}
