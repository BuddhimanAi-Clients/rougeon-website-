import type { Metadata } from 'next'
import { Suspense } from 'react'
import { OrdersPage } from '../../views/OrdersPage'

// Personal pages: never shown in search results.
export const metadata: Metadata = { title: 'Your orders', robots: { index: false, follow: false } }

export default function Page() {
  return <Suspense><OrdersPage /></Suspense>
}
