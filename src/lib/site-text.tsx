'use client'

import { Fragment, createContext, useContext } from 'react'
import type { ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiRequest } from './api'

/**
 * The storefront's own wording. It is shown for every text an administrator has
 * not changed. Keep it in step with backend/src/shared/site-text/site-text.catalog.ts,
 * which lists the same keys for the admin panel.
 */
export const SITE_TEXT_DEFAULTS = {
  'bar.1': 'Delivery across Nepal',
  'bar.2': 'Cash on delivery available',
  'bar.3': 'Visit the store in Boudha, Kathmandu',
  'home.hero.title': 'Break Rules Repeat',
  'home.hero.cta': 'Shop new arrivals',
  'usp.1.title': 'Delivery across Nepal',
  'usp.1.text': 'Door-to-door or branch pick-up',
  'usp.2.title': 'Cash on delivery',
  'usp.2.text': 'Pay the balance when it arrives',
  'usp.3.title': 'Pay by QR',
  'usp.3.text': 'Scan and pay in full online',
  'usp.4.title': 'Visit the store',
  'usp.4.text': 'Sambala Complex, Boudha, Kathmandu',
  'home.categories.eyebrow': 'The collection',
  'home.categories.title': 'Shop by category',
  'home.categories.link': 'Shop all',
  'home.arrivals.eyebrow': 'Just dropped',
  'home.arrivals.title': 'New arrivals',
  'home.arrivals.link': 'View all',
  'home.film.eyebrow': 'The campaign film',
  'home.film.title': 'Shot in the rain.\nMade for the street.',
  'home.film.titlePhone': 'Break\nRules\nRepeat',
  'home.film.text': 'Reflective logos, water-beaded shells and hoods up against the weather.',
  'home.film.link': 'Shop the collection',
  'home.lookbook.eyebrow': 'Lookbook',
  'home.lookbook.title': 'Worn in.\nNot worn out.',
  'home.lookbook.text': 'Heavyweight fabrics, oversized cuts and graphics that age with you. Built to be lived in, from the first wear to the hundredth.',
  'home.lookbook.button': 'Shop the collection',
  'home.story.eyebrow': 'The ROGUEON syndicate',
  'home.story.title': 'Not made\nto blend in.',
  'home.story.text': 'ROGUEON is an independent clothing project from Kathmandu, built around attitude, restraint and useful form. No costumes. No borrowed identity. Just pieces designed to become yours.',
  'home.story.button': 'Shop the collection',
  'home.member.eyebrow': 'ROGUEON Membership',
  'home.member.title': 'Shop more.\nUnlock more.',
  'home.member.text': 'Every order, online or in store, moves you up a tier. Higher tiers get a bigger discount and a better birthday gift.',
  'home.member.link': 'See all member perks',
  'home.social.title': 'Seen on the street',
  'home.social.link': 'Follow on Instagram',
  'footer.about': 'Independent streetwear from Kathmandu. Built for city days, late nights and everything after.',
  'footer.note': 'Pay by QR or cash on delivery · Delivery across Nepal',
} as const

export type SiteTextKey = keyof typeof SITE_TEXT_DEFAULTS
export type SiteTextMap = Partial<Record<string, string>>

const Context = createContext<SiteTextMap>({})

/** Makes the wording changed from the admin panel available to every page. */
export function SiteTextProvider({ initial, children }: { initial: SiteTextMap | null; children: ReactNode }) {
  const texts = useQuery({
    queryKey: ['site-texts'],
    queryFn: async () => (await apiRequest<{ data: SiteTextMap }>('/api/v1/site-texts')).data,
    initialData: initial ?? {},
    initialDataUpdatedAt: 0,
    retry: false,
  })
  return <Context.Provider value={texts.data}>{children}</Context.Provider>
}

/** `t(key)` is the admin's wording for that place, or the storefront's own. */
export function useSiteText() {
  const texts = useContext(Context)
  return (key: SiteTextKey) => texts[key] || SITE_TEXT_DEFAULTS[key]
}

/** Text whose line breaks were chosen on purpose. */
export function Lines({ text }: { text: string }) {
  const lines = text.split('\n')
  return <>{lines.map((line, index) => <Fragment key={index}>{index > 0 && <br />}{line}</Fragment>)}</>
}
