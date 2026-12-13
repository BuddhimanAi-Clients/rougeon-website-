import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = { title: 'Page not found', robots: { index: false, follow: true } }

export default function NotFound() {
  return <div className="collection-state page-state"><p>PAGE NOT FOUND</p><Link href="/shop">Browse the shop</Link><Link href="/">Return home</Link></div>
}
