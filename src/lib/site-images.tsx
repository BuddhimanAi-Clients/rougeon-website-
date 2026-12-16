'use client'

import { useQuery } from '@tanstack/react-query'
import { createContext, useContext } from 'react'
import type { ReactNode } from 'react'
import { apiRequest } from './api'
import { BUILT_IN_PHOTOS } from './site-photos'
import type { SiteImageMap, SiteImageSlot, SiteVideoSlot } from './site-photos'

const Context = createContext<SiteImageMap>({})

/** Makes the photos replaced from the admin panel available to every page. */
export function SiteImagesProvider({ initial, children }: { initial: SiteImageMap | null; children: ReactNode }) {
  const images = useQuery({
    queryKey: ['site-images'],
    queryFn: async () => (await apiRequest<{ data: SiteImageMap }>('/api/v1/site-images')).data,
    initialData: initial ?? {},
    initialDataUpdatedAt: 0,
    retry: false,
  })
  return <Context.Provider value={images.data}>{children}</Context.Provider>
}

/** The admin's video for a place, or null while the built-in one is used. */
export function useSiteVideo(slot: SiteVideoSlot) {
  return useContext(Context)[slot] ?? null
}

/** `photo(slot)` is the admin's photo for that place, or the built-in one. */
export function useSitePhoto() {
  const images = useContext(Context)
  return (slot: SiteImageSlot) => images[slot] ?? BUILT_IN_PHOTOS[slot]
}
