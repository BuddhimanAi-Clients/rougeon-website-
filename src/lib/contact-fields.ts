// Checks on the contact details a courier and receipt depend on.

/** A Nepali mobile number, with or without +977: 98XXXXXXXX. */
export const NEPAL_MOBILE_PATTERN = '(\\+?977)?9[0-9]{9}'
export const NEPAL_MOBILE_HINT = 'Enter a 10-digit mobile number, for example 98XXXXXXXX'

/** Keeps digits and a leading +, so spaces and dashes typed or pasted do not fail the check. */
export function cleanPhone(value: string) {
  return value.replace(/[^0-9+]/g, '').replace(/(?!^)\+/g, '')
}

const COMMON_DOMAINS = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'icloud.com', 'live.com']

function distance(left: string, right: string) {
  const row = Array.from({ length: right.length + 1 }, (_value, index) => index)
  for (let i = 1; i <= left.length; i += 1) {
    let previous = row[0]!
    row[0] = i
    for (let j = 1; j <= right.length; j += 1) {
      const saved = row[j]!
      row[j] = Math.min(row[j]! + 1, row[j - 1]! + 1, previous + (left[i - 1] === right[j - 1] ? 0 : 1))
      previous = saved
    }
  }
  return row[right.length]!
}

/** "name@gmial.com" gives "name@gmail.com"; a correct or unknown address gives null. */
export function emailSuggestion(email: string) {
  const at = email.lastIndexOf('@')
  if (at < 1) return null
  const domain = email.slice(at + 1).trim().toLowerCase()
  if (!domain || COMMON_DOMAINS.includes(domain)) return null
  const match = COMMON_DOMAINS.find((item) => distance(domain, item) <= 2)
  return match ? `${email.slice(0, at)}@${match}` : null
}
