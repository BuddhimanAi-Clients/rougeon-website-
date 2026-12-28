'use client'

import { ArrowRight } from 'lucide-react'
import { Link } from '../lib/router'
import { authClient } from '../lib/auth-client'
import { TierGrid, finishOf, useMembershipTiers } from '../components/MembershipTiers'
import type { MembershipTier } from '../types/membership'

const STEPS = [
  { title: 'Join for free', text: 'Create an account with your birthday and phone number. It takes a minute and costs nothing.' },
  { title: 'Shop as usual', text: 'Every order counts by your phone number, even one placed without an account. In the store, give your number at the till so it counts too.' },
  { title: 'Unlock your tier', text: 'The moment your spending for the year reaches a tier, its discount starts on your next order and its birthday gift is yours.' },
]

export function MembershipPage({ initialTiers }: { initialTiers?: MembershipTier[] }) {
  const tiers = useMembershipTiers(initialTiers)
  const { data: session } = authClient.useSession()
  const join = session
    ? <Link className="sf-button sf-button--light" to="/account">See my progress <ArrowRight /></Link>
    : <Link className="sf-button sf-button--light" to="/auth/sign-up">Join for free <ArrowRight /></Link>

  return (
    <>
      <section className="sf-member-hero" aria-labelledby="member-page-title">
        <div className="sf-member-hero__inner">
          <div className="sf-member-hero__copy">
            <p className="sf-eyebrow sf-eyebrow--light">ROGUEON Membership</p>
            <h1 id="member-page-title" className="sf-display">Shop more.<br />Unlock more.</h1>
            <p>Every order you place, online or in the store, moves you up. The higher your tier, the bigger your discount and the better your birthday gift.</p>
            <div className="sf-member-hero__cta">{join}</div>
          </div>
          {tiers.length > 1 && (
            <ol className="sf-member-hero__ladder" aria-hidden="true">
              {[...tiers].reverse().map((tier, index) => <li className={`sf-lad sf-lad--${finishOf(tier.name) ?? 'plain'}`} style={{ '--step': tiers.length - 1 - index } as React.CSSProperties} key={tier.name}><span>{tier.name}</span></li>)}
            </ol>
          )}
        </div>
      </section>

      <section className="sf-section" aria-labelledby="tiers-title">
        <div className="sf-section__head"><div><p className="sf-eyebrow">What you get</p><h2 id="tiers-title" className="sf-display">The tiers</h2></div></div>
        {tiers.length > 0
          ? <TierGrid tiers={tiers} />
          : <div className="sf-empty"><p>Membership tiers are coming soon.</p><span>Create an account now and we will count your orders from today.</span></div>}
      </section>

      <section className="sf-section sf-section--closed" aria-labelledby="how-title">
        <div className="sf-section__head"><div><p className="sf-eyebrow">Simple</p><h2 id="how-title" className="sf-display">How it works</h2></div></div>
        <ol className="sf-steps">
          {STEPS.map((step, index) => <li key={step.title}><span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span><h3>{step.title}</h3><p>{step.text}</p></li>)}
        </ol>
        <p className="sf-fineprint">Your spending is counted per calendar year, on what you pay for products (delivery is not counted). Everyone starts again in January. Some products may be left out of member discounts.</p>
        <div className="sf-member-end">{!session && <><p>Ready when you are.</p><Link className="sf-button" to="/auth/sign-up">Join for free <ArrowRight /></Link></>}</div>
      </section>
    </>
  )
}
