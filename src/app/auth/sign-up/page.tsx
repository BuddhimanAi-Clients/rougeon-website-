import type { Metadata } from 'next'
import { Suspense } from 'react'
import { AuthPage } from '../../../views/AuthPage'

// Personal pages: never shown in search results.
export const metadata: Metadata = { title: 'Create account', robots: { index: false, follow: false } }

export default function Page() {
  return <Suspense><AuthPage /></Suspense>
}
