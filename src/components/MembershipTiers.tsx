'use client'

import { useQuery } from '@tanstack/react-query'
import { ArrowRight, Check, Gift } from 'lucide-react'
import { Link } from '../lib/router'
import { apiRequest } from '../lib/api'
import { formatPrice } from '../lib/format'
import { Lines, useSiteText } from '../lib/site-text'
import type { ApiData } from '../types/commerce'
import type { MembershipTier } from '../types/membership'

/** The tiers an administrator set up, lowest first. Empty while there are none. */
export function useMembershipTiers(initial?: MembershipTier[]) {
  const tiers = useQuery({
    queryKey: ['membership-tiers'],
    queryFn: async () => (await apiRequest<ApiData<MembershipTier[]>>('/api/v1/membership-tiers')).data,
    initialData: initial,
    initialDataUpdatedAt: 0,
    staleTime: 300_000,
  })
  return tiers.data ?? []
}

/** One benefit per line; leading dashes and bullets an administrator may have typed are dropped. */
export function perksOf(benefits: string) {
  return benefits.split(/\r?\n|•/).map((line) => line.replace(/^[\s\-*·]+/, '').trim()).filter(Boolean)
}

const percent = (value: string) => String(Number(value))

/**
 * The material a tier is dressed in, read from its name ("Gold", "Royal Diamond"...).
 * A name that matches nothing keeps the plain look, and the top one stays black.
 */
export type TierFinish = 'silver' | 'gold' | 'diamond' | 'royal'
export function finishOf(name: string): TierFinish | null {
  const n = name.toLowerCase()
  if (/royal|imperial|black\s*diamond|elite/.test(n)) return 'royal'
  if (/diamond|platinum/.test(n)) return 'diamond'
  if (/gold/.test(n)) return 'gold'
  if (/silver/.test(n)) return 'silver'
  return null
}

function TierCard({ tier, level, of, compact }: { tier: MembershipTier; level: number; of: number; compact: boolean }) {
  const perks = compact ? [] : perksOf(tier.benefits)
  const discount = Number(tier.discountPercent)
  const top = of > 1 && level === of
  const finish = finishOf(tier.name)
  return (
    <li className={`sf-tier ${finish ? `sf-tier--${finish}` : top ? 'sf-tier--top' : ''} ${compact ? 'sf-tier--compact' : ''}`}>
      <div className="sf-tier__top">
        <span className="sf-tier__level" role="img" aria-label={`Level ${level} of ${of}`}>{Array.from({ length: of }, (_, index) => <i className={index < level ? 'on' : ''} key={index}>★</i>)}</span>
        {top && <b className="sf-tier__badge">Top tier</b>}
      </div>
      <h3 className="sf-tier__name">{tier.name}</h3>
      <p className="sf-tier__need">Spend <strong>{formatPrice(tier.threshold)}</strong> in a year</p>
      {discount > 0 && <p className="sf-tier__figure" aria-label={`${percent(tier.discountPercent)} percent off`}><span>{percent(tier.discountPercent)}</span><span aria-hidden="true"><em>%</em><b>Off</b></span><small>every order</small></p>}
      {perks.length > 0 && <ul className="sf-tier__perks">{perks.map((perk) => <li key={perk}><Check aria-hidden="true" />{perk}</li>)}</ul>}
      <div className="sf-tier__gift">
        <p><Gift aria-hidden="true" />Birthday gift</p>
        <span>{tier.birthdayGiftDescription}</span>
      </div>
    </li>
  )
}

/** The tiers side by side, each a step up from the one before. */
export function TierGrid({ tiers, compact = false }: { tiers: MembershipTier[]; compact?: boolean }) {
  if (tiers.length === 0) return null
  return <ul className="sf-tiers" aria-label="Membership tiers">{tiers.map((tier, index) => <TierCard tier={tier} level={index + 1} of={tiers.length} compact={compact} key={tier.name} />)}</ul>
}

/** The home page's short version, with a link to the full page. Hidden until there are tiers to show. */
export function MembershipTeaser({ initialTiers }: { initialTiers?: MembershipTier[] }) {
  const tiers = useMembershipTiers(initialTiers)
  const t = useSiteText()
  if (tiers.length === 0) return null
  return (
    <section className="sf-section sf-member" aria-labelledby="member-title">
      <div className="sf-section__head sf-member__head">
        <div>
          <p className="sf-eyebrow">{t('home.member.eyebrow')}</p>
          <h2 id="member-title" className="sf-display"><Lines text={t('home.member.title')} /></h2>
          <p className="sf-member__text">{t('home.member.text')}</p>
        </div>
        <Link className="sf-link" to="/membership">{t('home.member.link')} <ArrowRight /></Link>
      </div>
      <TierGrid tiers={tiers} compact />
    </section>
  )
}
