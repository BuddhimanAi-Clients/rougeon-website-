'use client'

// A thin layer over Next.js navigation with the small API the pages were
// written against (Link `to`, useNavigate, useSearchParams setter, Navigate).
// Keeping it in one place means the pages read the same as before.
import NextLink from 'next/link'
import { useParams as useNextParams, usePathname, useRouter, useSearchParams as useNextSearchParams } from 'next/navigation'
import { forwardRef, useCallback, useEffect, useMemo, useState } from 'react'
import type { AnchorHTMLAttributes, ReactNode } from 'react'

type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & { to: string; replace?: boolean; children?: ReactNode }

export const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link({ to, replace, ...rest }, ref) {
  return <NextLink ref={ref} href={to} replace={replace} {...rest} />
})

type NavLinkProps = Omit<LinkProps, 'className'> & { className?: string }

/** A link that gets the `active` class while its page is open. */
export function NavLink({ to, className, ...rest }: NavLinkProps) {
  const pathname = usePathname()
  const active = pathname === to || pathname.startsWith(`${to}/`)
  return <Link to={to} className={[className, active ? 'active' : ''].filter(Boolean).join(' ') || undefined} aria-current={active ? 'page' : undefined} {...rest} />
}

type NavigateOptions = { replace?: boolean }

export function useNavigate() {
  const router = useRouter()
  return useCallback((to: string, options?: NavigateOptions) => {
    if (options?.replace) router.replace(to)
    else router.push(to)
  }, [router])
}

/** Redirects once rendered in the browser. */
export function Navigate({ to, replace }: { to: string; replace?: boolean }) {
  const navigate = useNavigate()
  useEffect(() => { navigate(to, { replace }) }, [navigate, to, replace])
  return null
}

export function useParams<T extends Record<string, string>>() {
  return (useNextParams() ?? {}) as Partial<T>
}

type SearchInit = URLSearchParams | Record<string, string>

export function useSearchParams(): [URLSearchParams, (next: SearchInit) => void] {
  const current = useNextSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const params = useMemo(() => new URLSearchParams(current?.toString() ?? ''), [current])
  const setParams = useCallback((next: SearchInit) => {
    const query = new URLSearchParams(next).toString()
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false })
  }, [pathname, router])
  return [params, setParams]
}

/** Current path and hash. The hash is read after mount; servers never see it. */
export function useLocation() {
  const pathname = usePathname()
  const [hash, setHash] = useState('')
  useEffect(() => {
    const read = () => setHash(window.location.hash)
    read()
    window.addEventListener('hashchange', read)
    return () => window.removeEventListener('hashchange', read)
  }, [pathname])
  return { pathname, hash }
}

/**
 * Where to go after signing in. Only same-site paths are accepted, so a crafted
 * link such as `?next=https://evil.example` or `?next=//evil.example` cannot
 * send a customer to another site.
 */
export function safeNextPath(value: string | null | undefined, fallback = '/') {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return fallback
  return value
}
