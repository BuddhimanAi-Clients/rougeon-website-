/** A membership tier as the storefront shows it. Amounts are decimal strings. */
export type MembershipTier = {
  name: string
  /** What a member spends in a calendar year to reach it. */
  threshold: string
  discountPercent: string
  benefits: string
  birthdayGiftDescription: string
  rank: number
}
