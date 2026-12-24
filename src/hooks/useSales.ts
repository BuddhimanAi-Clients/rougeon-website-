'use client'

import { createContext, useContext, useEffect, useRef, useSyncExternalStore } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { apiRequest } from '../lib/api'
import type { ApiData } from '../types/commerce'
import type { CurrentSale, Discount } from '../types/sale'

const SALES_KEY = ['sales', 'current']
const PRICED_QUERIES = [['products'], ['product'], ['cart'], ['wishlist']]
// setTimeout cannot wait longer than this; a later sale end is caught by the polling.
const MAX_TIMEOUT = 2_147_000_000

/** The sales the server rendered the page with. */
export const ServerSales = createContext<CurrentSale[] | undefined>(undefined)

const neverChanges = () => () => {}

export function useSales(initialSales?: CurrentSale[]) {
  const contextSales = useContext(ServerSales)
  const serverSales = initialSales ?? contextSales
  // A sale can start between the server's cached copy and the browser's own
  // request, so hydration repeats what the server rendered and then updates.
  const hydrated = useSyncExternalStore(neverChanges, () => true, () => false)
  const query = useQuery({
    queryKey: SALES_KEY,
    queryFn: async () => (await apiRequest<ApiData<CurrentSale[]>>('/api/v1/sales/current')).data,
    initialData: serverSales,
    initialDataUpdatedAt: 0,
    staleTime: 30_000,
    refetchInterval: 120_000,
  })
  // Biggest discount first, so the best offer leads; equal ones keep the API's order (widest first).
  return [...((hydrated ? query.data : serverSales) ?? [])].sort((a, b) => b.percent - a.percent)
}

/** The discounts on the website right now, the biggest first. Empty without a sale. */
export function useDiscounts(initial?: Discount[]) {
  // Under "products", so it is refreshed together with the prices.
  const query = useQuery({
    queryKey: ['products', 'discounts'],
    queryFn: async () => (await apiRequest<ApiData<Discount[]>>('/api/v1/sales/discounts')).data,
    initialData: initial,
    initialDataUpdatedAt: 0,
    retry: false,
  })
  return query.data ?? []
}

/** The leading sale: the biggest discount on right now. */
export function useCurrentSale() {
  return useSales()[0] as CurrentSale | undefined
}

/** Keeps every price on screen in step when a sale starts or runs out. */
export function useSaleWatcher(sales: CurrentSale[]) {
  const queryClient = useQueryClient()
  const signature = sales.map((sale) => `${sale.id}:${sale.percent}`).join('|')
  const previous = useRef(signature)

  useEffect(() => {
    if (previous.current === signature) return
    previous.current = signature
    PRICED_QUERIES.forEach((queryKey) => void queryClient.invalidateQueries({ queryKey }))
  }, [signature, queryClient])

  const nextEnd = Math.min(...sales.flatMap((sale) => sale.endsAt ? [new Date(sale.endsAt).getTime()] : []))
  useEffect(() => {
    if (!Number.isFinite(nextEnd)) return
    const delay = Math.min(Math.max(nextEnd - Date.now(), 0) + 1_000, MAX_TIMEOUT)
    const timer = window.setTimeout(() => void queryClient.invalidateQueries({ queryKey: SALES_KEY }), delay)
    return () => window.clearTimeout(timer)
  }, [nextEnd, queryClient])
}

function subscribe(onTick: () => void) {
  const timer = window.setInterval(onTick, 1_000)
  return () => window.clearInterval(timer)
}

/** Whole seconds until `endsAt`; null on the server, where a countdown would be stale. */
export function useSecondsLeft(endsAt: string) {
  const now = useSyncExternalStore(subscribe, () => Math.floor(Date.now() / 1_000), () => null)
  return now === null ? null : Math.max(0, Math.floor(new Date(endsAt).getTime() / 1_000) - now)
}
