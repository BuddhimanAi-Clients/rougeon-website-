import type { Metadata } from 'next'
import { Suspense } from 'react'
import { AccountPage } from '../../views/AccountPage'

// Personal pages: never shown in search results.
export const metadata: Metadata = { title: 'Account', robots: { index: false, follow: false } }

export default function Page() {
  return <Suspense><AccountPage /></Suspense>
}
