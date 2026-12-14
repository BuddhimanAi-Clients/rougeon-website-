'use client'

import { useSyncExternalStore } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ApiError, apiRequest } from '../lib/api'
import type { ApiData, Cart } from '../types/commerce'

export const cartQueryKey = ['cart'] as const

const noSubscription = () => () => {}

export function useCart() {
  const query = useQuery({
    queryKey: cartQueryKey,
    // A definite answer from the server (for example a staff account) will not
    // change on retry; only retry network or server failures.
    retry: (failureCount, error) => failureCount < 1 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
    queryFn: async () => (await apiRequest<ApiData<Cart>>('/api/v1/cart')).data,
  })
  // The server never has the cart. A part of the page that hydrates late
  // (inside Suspense) must first render it as the server did, or React
  // reports a mismatch and rebuilds that part.
  const hydrated = useSyncExternalStore(noSubscription, () => true, () => false)
  return hydrated ? query : { ...query, data: undefined, isPending: true as const, isSuccess: false as const, status: 'pending' as const }
}
