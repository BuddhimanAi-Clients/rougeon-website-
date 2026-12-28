import { useQuery } from '@tanstack/react-query'
import { Link } from '../lib/router'
import { useDebounced } from '../hooks/useDebounced'
import { apiRequest } from '../lib/api'
import { NEPAL_MOBILE_PATTERN } from '../lib/contact-fields'
import type { ApiData } from '../types/commerce'

type Progress = { spentThisYear: string; tier: { name: string; discountPercent: string } | null; nextTiers: { name: string; threshold: string; discountPercent: string }[] }

const money = new Intl.NumberFormat('en-NP', { style: 'currency', currency: 'NPR', maximumFractionDigits: 0 })
const MOBILE = new RegExp(`^${NEPAL_MOBILE_PATTERN}$`)
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** What a guest has bought this year and what this order brings them. Silent until it knows, and when it cannot be loaded. */
export function MembershipProgress({ name, phone, email, bag }: { name: string; phone: string; email: string; bag: number }) {
  const body = JSON.stringify({ name: name.trim(), phone, ...(EMAIL.test(email) ? { email } : {}) })
  const settled = useDebounced(body, 600)
  const ready = name.trim().length > 1 && MOBILE.test(phone)
  const progress = useQuery({
    queryKey: ['membership-progress', settled],
    enabled: ready && settled === body,
    retry: false,
    staleTime: 60_000,
    queryFn: async () => (await apiRequest<ApiData<Progress>>('/api/v1/checkout/membership-progress', { method: 'POST', body: settled })).data,
  })
  if (!ready || !progress.data) return null
  const { tier, nextTiers } = progress.data
  const spent = Number(progress.data.spentThisYear)
  if (!tier && !nextTiers.length) return null
  const after = spent + bag
  const unlocked = nextTiers.filter((next) => Number(next.threshold) <= after).at(-1)
  const next = nextTiers.find((item) => Number(item.threshold) > after)
  return (
    <div className="membership-progress" role="status">
      <strong>{spent > 0 ? `You have bought ${money.format(spent)} this year${tier ? ` · ${tier.name} member` : ''}` : 'This order counts towards membership'}</strong>
      {unlocked && <span>This order unlocks {unlocked.name}: {Number(unlocked.discountPercent)}% off your next orders with a free account.</span>}
      {next && <span>{money.format(Number(next.threshold) - after)} more after this order for {next.name} ({Number(next.discountPercent)}% off).</span>}
      {tier && Number(tier.discountPercent) > 0 && <span><Link to="/auth/sign-in?next=%2Fcheckout">Sign in or join</Link> to use your {Number(tier.discountPercent)}% member discount.</span>}
    </div>
  )
}
