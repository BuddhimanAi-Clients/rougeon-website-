/** The photo each place shows until an administrator replaces it. Slot names match the backend. */
export const BUILT_IN_PHOTOS = {
  'home-hero-poster': '/media/film/hero-film.jpg',
  'home-hero-backdrop': '/media/film/hero-ambient.jpg',
  'home-film-poster': '/media/film/campaign-film.jpg',
  'home-lookbook-main': '/media/look/6832.jpg',
  'home-lookbook-left': '/media/look/6624.jpg',
  'home-lookbook-right': '/media/look/7108.jpg',
  'home-story': '/media/look/7107.jpg',
  'home-street-1': '/media/look/4371.jpg',
  'home-street-2': '/media/look/5158.jpg',
  'home-street-3': '/media/look/6527.jpg',
  'home-street-4': '/media/look/7105.jpg',
  'home-street-5': '/media/look/6077.jpg',
  'home-street-6': '/media/look/5439.jpg',
  'sale-classic': '/media/sale/classic.jpg',
  'sale-dashain': '/media/sale/dashain.jpg',
  'sale-festive': '/media/sale/festive.jpg',
  'sale-midnight': '/media/sale/midnight.jpg',
  'auth-photo': '/media/look/7108.jpg',
  'share-preview': '/og/store.jpg',
}

export type SiteImageSlot = keyof typeof BUILT_IN_PHOTOS
export type SiteVideoSlot = 'home-hero-video' | 'home-film-preview-video' | 'home-film-video'
export type SiteImageMap = Partial<Record<SiteImageSlot | SiteVideoSlot, string>>
