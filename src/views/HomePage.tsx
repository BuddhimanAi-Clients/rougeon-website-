'use client'

import { Img } from '../components/Img'
import { Fragment, useCallback, useRef, useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { ArrowRight, Banknote, MapPin, QrCode, Truck } from 'lucide-react'
import { Link } from '../lib/router'
import { assignImages } from '../components/CategoryTiles'
import { FilmModal, FilmPreview, HeroLoop } from '../components/CampaignFilm'
import { ProductCard } from '../components/ProductCard'
import { SalePanels } from '../components/SaleBanner'
import { SaleProducts } from '../components/SaleProducts'
import { MembershipTeaser } from '../components/MembershipTiers'
import { useActivePill } from '../hooks/useActivePill'
import { useSales } from '../hooks/useSales'
import { apiRequest } from '../lib/api'
import { STORE } from '../lib/site'
import { useSitePhoto } from '../lib/site-images'
import { Lines, useSiteText } from '../lib/site-text'
import type { PaginatedProducts } from '../types/catalog'
import type { MembershipTier } from '../types/membership'
import type { ApiData, Category } from '../types/commerce'
import type { Discount } from '../types/sale'

type HomeProps = { initialProducts?: PaginatedProducts; initialCategories?: Category[]; initialTiers?: MembershipTier[]; initialSaleProducts?: PaginatedProducts; initialDiscounts?: Discount[] }

export function HomePage({ initialProducts, initialCategories, initialTiers, initialSaleProducts, initialDiscounts }: HomeProps) {
  // New arrivals can be narrowed to one category without leaving the page.
  const [categorySlug, setCategorySlug] = useState('')
  const products = useQuery({
    queryKey: ['products', 'home', 'newest', categorySlug],
    queryFn: () => apiRequest<PaginatedProducts>(`/api/v1/products?sort=newest&limit=8${categorySlug ? `&categorySlug=${encodeURIComponent(categorySlug)}` : ''}`),
    initialData: categorySlug ? undefined : initialProducts,
    initialDataUpdatedAt: 0,
    placeholderData: keepPreviousData,
  })
  const categories = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await apiRequest<ApiData<Category[]>>('/api/v1/categories')).data,
    initialData: initialCategories,
    initialDataUpdatedAt: 0,
  })
  const sales = useSales()
  const photo = useSitePhoto()
  const t = useSiteText()
  const shopCategories = (categories.data ?? []).flatMap((category) => category.children.length ? category.children : [category])
  const tiles = assignImages(shopCategories)
  const list = products.data?.data ?? []
  const total = products.data?.pagination.total ?? 0
  const category = shopCategories.find((item) => item.slug === categorySlug)
  const pills = useActivePill(categorySlug)
  const arrivals = useRef<HTMLDivElement>(null)
  function pickCategory(slug: string) {
    setCategorySlug(slug)
    // A shorter list must not leave the shopper in the section below it.
    const top = arrivals.current?.getBoundingClientRect().top ?? 0
    const pinned = (pills.current?.getBoundingClientRect().bottom ?? 0) + 12
    if (top < pinned) window.scrollBy({ top: top - pinned, behavior: 'instant' })
  }
  // The full film opens over the page; focus goes back to whichever button opened it.
  const [filmOpen, setFilmOpen] = useState(false)
  const filmTrigger = useRef<HTMLElement | null>(null)
  const openFilm = useCallback((trigger: HTMLElement) => { filmTrigger.current = trigger; setFilmOpen(true) }, [])
  const closeFilm = useCallback(() => { setFilmOpen(false); filmTrigger.current?.focus() }, [])

  return (
    <>
      {/* While an offer runs it opens the page in place of the film, with its products straight below. */}
      {sales.length > 0 ? (
        <>
          <SalePanels sales={sales} heading="h1" />
          <SaleProducts initialProducts={initialSaleProducts} initialDiscounts={initialDiscounts} />
        </>
      ) : (
      <section className="sf-hero" aria-label={t('home.hero.title')}>
        <HeroLoop suspended={filmOpen} />
        <div className="sf-hero__content">
          <h1 className="sf-hero__title">{t('home.hero.title').split(/\s+/).map((word, index) => <Fragment key={index}>{index > 0 && ' '}<span>{word}</span></Fragment>)}</h1>
          <div className="sf-hero__ctas">
            <Link className="sf-button sf-button--light" to="/shop">{t('home.hero.cta')} <ArrowRight /></Link>
          </div>
        </div>
      </section>
      )}
      <FilmModal open={filmOpen} onClose={closeFilm} />

      {tiles.length > 0 && (
        <section className="sf-section" aria-labelledby="shop-by-category">
          <div className="sf-section__head">
            <div><p className="sf-eyebrow">{t('home.categories.eyebrow')}</p><h2 id="shop-by-category" className="sf-display">{t('home.categories.title')}</h2></div>
            <Link className="sf-link" to="/shop">{t('home.categories.link')} <ArrowRight /></Link>
          </div>
          <div className="sf-categories">
            {tiles.map(({ category, image }) => (
              <Link className="sf-category" to={`/shop?categorySlug=${encodeURIComponent(category.slug)}`} key={category.id}>
                <Img size="card" sizes="(max-width: 760px) 50vw, 25vw" src={image} alt="" loading="lazy" decoding="async" />
                <span><strong>{category.name}</strong><em>Shop now <ArrowRight aria-hidden="true" /></em></span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="sf-section sf-section--closed" id="new-arrivals" aria-labelledby="new-arrivals-title">
        <div className="sf-section__head">
          <div><p className="sf-eyebrow">{t('home.arrivals.eyebrow')}</p><h2 id="new-arrivals-title" className="sf-display">{t('home.arrivals.title')}</h2></div>
          <Link className="sf-link" to="/shop">{t('home.arrivals.link')} <ArrowRight /></Link>
        </div>
        {shopCategories.length > 1 && (
          <div className="sf-pills" ref={pills} role="group" aria-label="Show new arrivals from">
            {[{ slug: '', name: 'All' }, ...shopCategories].map((item) => (
              <button type="button" key={item.slug} className={`sf-pill ${categorySlug === item.slug ? 'active' : ''}`} aria-pressed={categorySlug === item.slug} onClick={() => pickCategory(item.slug)}>{item.name}</button>
            ))}
          </div>
        )}
        <div ref={arrivals} className={products.isPlaceholderData ? 'sf-arrivals is-loading' : 'sf-arrivals'} aria-busy={products.isPlaceholderData}>
        {products.isPending ? (
          <div className="sf-grid">{Array.from({ length: 8 }).map((_, index) => <div className="sf-skeleton" key={index} />)}</div>
        ) : list.length === 0 ? (
          <div className="sf-empty"><p>New pieces are on the way.</p><span>{products.isError ? 'We couldn\'t load the collection. Please try again.' : 'Check back soon for the next drop.'}</span>{products.isError && <button className="sf-button" type="button" onClick={() => products.refetch()}>Try again</button>}</div>
        ) : (
          <>
            <div className="sf-grid">{list.map((product, index) => <ProductCard product={product} priority={index < 4} key={product.id} />)}</div>
            <div className="sf-load-more">
              <Link className="sf-button sf-button--large sf-view-all" to={category ? `/shop?categorySlug=${encodeURIComponent(category.slug)}` : '/shop'}>{category ? `View all ${category.name}` : 'View all products'} ({total}) <ArrowRight /></Link>
            </div>
          </>
        )}
        </div>
      </section>

      <ul className="sf-usp" aria-label="Why shop with us">
        <li><Truck aria-hidden="true" /><span><strong>{t('usp.1.title')}</strong>{t('usp.1.text')}</span></li>
        <li><Banknote aria-hidden="true" /><span><strong>{t('usp.2.title')}</strong>{t('usp.2.text')}</span></li>
        <li><QrCode aria-hidden="true" /><span><strong>{t('usp.3.title')}</strong>{t('usp.3.text')}</span></li>
        <li><MapPin aria-hidden="true" /><span><strong>{t('usp.4.title')}</strong>{t('usp.4.text')}</span></li>
      </ul>

      <section className="sf-filmband" aria-labelledby="film-title">
        <FilmPreview onOpen={openFilm} suspended={filmOpen} />
        <div className="sf-filmband__copy">
          <p className="sf-eyebrow sf-eyebrow--light">{t('home.film.eyebrow')}</p>
          <h2 id="film-title" className="sf-display"><span className="sf-filmband__title-wide"><Lines text={t('home.film.title')} /></span><span className="sf-filmband__title-phone"><Lines text={t('home.film.titlePhone')} /></span></h2>
          <p>{t('home.film.text')}</p>
          <div className="sf-filmband__ctas">
            <Link className="sf-link sf-link--light" to="/shop">{t('home.film.link')} <ArrowRight /></Link>
          </div>
        </div>
      </section>

      <section className="sf-editorial" aria-labelledby="lookbook-title">
        <Link className="sf-editorial__main" to="/shop" aria-label="Shop the lookbook">
          <Img size="full" sizes="(max-width: 760px) 100vw, 50vw" src={photo('home-lookbook-main')} alt="Model lying on a quilted surface in a ROGUEON tee and wide-leg denim" loading="lazy" />
        </Link>
        <div className="sf-editorial__copy">
          <p className="sf-eyebrow">{t('home.lookbook.eyebrow')}</p>
          <h2 id="lookbook-title" className="sf-display"><Lines text={t('home.lookbook.title')} /></h2>
          <p>{t('home.lookbook.text')}</p>
          <Link className="sf-button" to="/shop">{t('home.lookbook.button')} <ArrowRight /></Link>
          <div className="sf-editorial__pair">
            <Img size="card" sizes="(max-width: 760px) 50vw, 25vw" src={photo('home-lookbook-left')} alt="Model seated in a green ROGUEON knit" loading="lazy" />
            <Img size="card" sizes="(max-width: 760px) 50vw, 25vw" src={photo('home-lookbook-right')} alt="Back view of a grey ROGUEON hoodie" loading="lazy" />
          </div>
        </div>
      </section>

      <section className="sf-story" id="story" aria-labelledby="story-title">
        <div className="sf-story__photo"><Img size="full" sizes="(max-width: 760px) 100vw, 50vw" src={photo('home-story')} alt="" loading="lazy" /></div>
        <div className="sf-story__copy">
          <p className="sf-eyebrow sf-eyebrow--light">{t('home.story.eyebrow')}</p>
          <h2 id="story-title" className="sf-display"><Lines text={t('home.story.title')} /></h2>
          <p>{t('home.story.text')}</p>
          <Link className="sf-button sf-button--light" to="/shop">{t('home.story.button')} <ArrowRight /></Link>
        </div>
      </section>

      <MembershipTeaser initialTiers={initialTiers} />

      <section className="sf-section sf-social" aria-labelledby="social-title">
        <div className="sf-section__head">
          <div><p className="sf-eyebrow">@rogueonofficial</p><h2 id="social-title" className="sf-display">{t('home.social.title')}</h2></div>
          <a className="sf-link" href={STORE.instagram} target="_blank" rel="noreferrer">{t('home.social.link')} <ArrowRight /></a>
        </div>
        <div className="sf-social__grid">
          {([1, 2, 3, 4, 5, 6] as const).map((n) => (
            <a href={STORE.instagram} target="_blank" rel="noreferrer" key={n} aria-label="View on Instagram"><Img size="small" src={photo(`home-street-${n}`)} alt="" loading="lazy" decoding="async" /></a>
          ))}
        </div>
      </section>
    </>
  )
}
