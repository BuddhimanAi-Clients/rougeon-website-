'use client'

import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, Banknote, MapPin, QrCode, Truck } from 'lucide-react'
import { Link } from '../lib/router'
import { assignImages } from '../components/CategoryTiles'
import { ProductCard } from '../components/ProductCard'
import { apiRequest } from '../lib/api'
import { STORE } from '../lib/site'
import type { PaginatedProducts } from '../types/catalog'
import type { ApiData, Category } from '../types/commerce'

const film = { mp4: '/media/hero/hoodie-film.mp4', webm: '/media/hero/hoodie-film.webm', poster: '/media/hero/hoodie-film-poster.jpg' }
const look = (id: string) => `/media/look/${id}.jpg`

/**
 * The campaign film plays only when it helps: not for people who asked for
 * reduced motion or for data saving, where the poster frame stays instead.
 */
function HeroFilm() {
  const video = useRef<HTMLVideoElement>(null)
  const [play, setPlay] = useState(false)
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true
    if (!reduced && !saveData) setPlay(true)
  }, [])
  useEffect(() => { if (play) video.current?.play().catch(() => undefined) }, [play])
  return (
    <video ref={video} className="sf-hero__film" muted loop playsInline preload={play ? 'auto' : 'none'} poster={film.poster} aria-hidden="true">
      {play && <><source src={film.webm} type="video/webm" /><source src={film.mp4} type="video/mp4" /></>}
    </video>
  )
}

export function HomePage({ initialProducts, initialCategories }: { initialProducts?: PaginatedProducts; initialCategories?: Category[] }) {
  const products = useQuery({
    queryKey: ['products', 'newest', 8],
    queryFn: () => apiRequest<PaginatedProducts>('/api/v1/products?sort=newest&limit=8'),
    initialData: initialProducts,
    initialDataUpdatedAt: 0,
  })
  const categories = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await apiRequest<ApiData<Category[]>>('/api/v1/categories')).data,
    initialData: initialCategories,
    initialDataUpdatedAt: 0,
  })
  const shopCategories = (categories.data ?? []).flatMap((category) => category.children.length ? category.children : [category])
  const tiles = assignImages(shopCategories)
  const list = products.data?.data ?? []
  // The second hero button features hoodies when the store has them.
  const featured = tiles.find(({ category }) => /hood/i.test(category.name)) ?? tiles[0]

  return (
    <>
      <section className="sf-hero" aria-label="New season">
        <div className="sf-hero__media">
          <img className="sf-hero__side" src={look('5439')} alt="" fetchPriority="high" />
          <HeroFilm />
          <img className="sf-hero__side" src={look('6077')} alt="" />
        </div>
        <div className="sf-hero__content">
          <p className="sf-eyebrow sf-eyebrow--light">New season · Kathmandu</p>
          <h1 className="sf-hero__title"><span>Break <i aria-hidden="true">★</i></span> <span>Rules <i aria-hidden="true">★</i></span> <span>Repeat</span></h1>
          <div className="sf-hero__ctas">
            <Link className="sf-button sf-button--light" to="/shop">Shop new arrivals <ArrowRight /></Link>
            {featured && <Link className="sf-button sf-button--outline-light" to={`/shop?categorySlug=${featured.category.slug}`}>Shop {featured.category.name}</Link>}
          </div>
        </div>
      </section>

      <ul className="sf-usp" aria-label="Why shop with us">
        <li><Truck aria-hidden="true" /><span><strong>Delivery across Nepal</strong>Door-to-door or branch pick-up</span></li>
        <li><Banknote aria-hidden="true" /><span><strong>Cash on delivery</strong>Pay the balance when it arrives</span></li>
        <li><QrCode aria-hidden="true" /><span><strong>Pay by QR</strong>Scan and pay in full online</span></li>
        <li><MapPin aria-hidden="true" /><span><strong>Visit the store</strong>{STORE.address}</span></li>
      </ul>

      {tiles.length > 0 && (
        <section className="sf-section" aria-labelledby="shop-by-category">
          <div className="sf-section__head">
            <div><p className="sf-eyebrow">The collection</p><h2 id="shop-by-category" className="sf-display">Shop by category</h2></div>
            <Link className="sf-link" to="/shop">Shop all <ArrowRight /></Link>
          </div>
          <div className="sf-categories">
            {tiles.map(({ category, image }) => (
              <Link className="sf-category" to={`/shop?categorySlug=${encodeURIComponent(category.slug)}`} key={category.id}>
                <img src={image} alt="" loading="lazy" decoding="async" />
                <span><strong>{category.name}</strong><em>Shop now <ArrowRight aria-hidden="true" /></em></span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="sf-section" id="new-arrivals" aria-labelledby="new-arrivals-title">
        <div className="sf-section__head">
          <div><p className="sf-eyebrow">Just dropped</p><h2 id="new-arrivals-title" className="sf-display">New arrivals</h2></div>
          <Link className="sf-link" to="/shop">View all <ArrowRight /></Link>
        </div>
        {products.isPending ? (
          <div className="sf-grid">{Array.from({ length: 8 }).map((_, index) => <div className="sf-skeleton" key={index} />)}</div>
        ) : list.length === 0 ? (
          <div className="sf-empty"><p>New pieces are on the way.</p><span>{products.isError ? 'We couldn\'t load the collection. Please try again.' : 'Check back soon for the next drop.'}</span>{products.isError && <button className="sf-button" type="button" onClick={() => products.refetch()}>Try again</button>}</div>
        ) : (
          <div className="sf-grid">{list.map((product, index) => <ProductCard product={product} priority={index < 4} key={product.id} />)}</div>
        )}
      </section>

      <section className="sf-editorial" aria-labelledby="lookbook-title">
        <Link className="sf-editorial__main" to="/shop" aria-label="Shop the lookbook">
          <img src={look('6832')} alt="Model lying on a quilted surface in a ROGUEON tee and wide-leg denim" loading="lazy" />
        </Link>
        <div className="sf-editorial__copy">
          <p className="sf-eyebrow">Lookbook</p>
          <h2 id="lookbook-title" className="sf-display">Worn in.<br />Not worn out.</h2>
          <p>Heavyweight fabrics, oversized cuts and graphics that age with you. Built to be lived in, from the first wear to the hundredth.</p>
          <Link className="sf-button" to="/shop">Shop the collection <ArrowRight /></Link>
          <div className="sf-editorial__pair">
            <img src={look('6624')} alt="Model seated in a green ROGUEON knit" loading="lazy" />
            <img src={look('7108')} alt="Back view of a grey ROGUEON hoodie" loading="lazy" />
          </div>
        </div>
      </section>

      <section className="sf-story" id="story" aria-labelledby="story-title">
        <div className="sf-story__photo"><img src={look('7107')} alt="" loading="lazy" /></div>
        <div className="sf-story__copy">
          <p className="sf-eyebrow sf-eyebrow--light">The ROGUEON syndicate</p>
          <h2 id="story-title" className="sf-display">Not made<br />to blend in.</h2>
          <p>ROGUEON is an independent clothing project from Kathmandu, built around attitude, restraint and useful form. No costumes. No borrowed identity. Just pieces designed to become yours.</p>
          <Link className="sf-button sf-button--light" to="/shop">Shop the collection <ArrowRight /></Link>
        </div>
      </section>

      <section className="sf-section sf-social" aria-labelledby="social-title">
        <div className="sf-section__head">
          <div><p className="sf-eyebrow">@rogueonofficial</p><h2 id="social-title" className="sf-display">Seen on the street</h2></div>
          <a className="sf-link" href={STORE.instagram} target="_blank" rel="noreferrer">Follow on Instagram <ArrowRight /></a>
        </div>
        <div className="sf-social__grid">
          {['4371', '5158', '6527', '7105', '6077', '5439'].map((id) => (
            <a href={STORE.instagram} target="_blank" rel="noreferrer" key={id} aria-label="View on Instagram"><img src={look(id)} alt="" loading="lazy" decoding="async" /></a>
          ))}
        </div>
      </section>
    </>
  )
}
