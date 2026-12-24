'use client'

import { useState } from 'react'
import type { FormEvent } from 'react'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import { Link, useSearchParams } from '../lib/router'
import { ProductCard } from '../components/ProductCard'
import { SaleTag } from '../components/Price'
import { SalePanels } from '../components/SaleBanner'
import { useActivePill } from '../hooks/useActivePill'
import { useAutoLoad } from '../hooks/useAutoLoad'
import { useDiscounts, useSales } from '../hooks/useSales'
import { useScrollLock } from '../hooks/useScrollLock'
import { apiRequest } from '../lib/api'
import { formatPrice } from '../lib/format'
import { SALE_HREF } from '../lib/sale'
import type { PaginatedProducts } from '../types/catalog'
import type { ApiData, Category } from '../types/commerce'
import { Select } from '../components/Select'

const PRICE_RANGES = [
  { label: 'Under NPR 2,000', min: '', max: '2000' },
  { label: 'NPR 2,000 – 5,000', min: '2000', max: '5000' },
  { label: 'Over NPR 5,000', min: '5000', max: '' },
]
const SORTS = [
  // The shop's own order, arranged in Admin; new products start at the top.
  { value: 'newest', label: 'Featured' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
]

export function CatalogPage({ initialCategories, initialPage, initialQuery }: { initialCategories?: Category[]; initialPage?: PaginatedProducts; initialQuery?: string }) {
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState(params.get('search') ?? '')
  const [filtersOpen, setFiltersOpen] = useState(false)
  useScrollLock(filtersOpen)
  const [minDraft, setMinDraft] = useState(params.get('minPrice') ?? '')
  const [maxDraft, setMaxDraft] = useState(params.get('maxPrice') ?? '')
  const queryString = params.toString()

  // When the URL changes (a pill, the header search, back/forward), the inputs follow it.
  const [syncedQuery, setSyncedQuery] = useState(queryString)
  if (syncedQuery !== queryString) {
    setSyncedQuery(queryString)
    setSearch(params.get('search') ?? ''); setMinDraft(params.get('minPrice') ?? ''); setMaxDraft(params.get('maxPrice') ?? '')
  }

  const products = useInfiniteQuery({
    queryKey: ['products', 'infinite', queryString], initialPageParam: 1,
    queryFn: ({ pageParam }) => apiRequest<PaginatedProducts>(`/api/v1/products?${new URLSearchParams({ limit: '12', page: String(pageParam), ...Object.fromEntries(params) })}`),
    getNextPageParam: (last) => last.pagination.page < last.pagination.totalPages ? last.pagination.page + 1 : undefined,
    // Only reuse the server's first page while the filters are still the ones it rendered.
    initialData: initialPage && initialQuery === queryString ? { pages: [initialPage], pageParams: [1] } : undefined,
    initialDataUpdatedAt: 0,
  })
  const categories = useQuery({ queryKey: ['categories'], queryFn: async () => (await apiRequest<ApiData<Category[]>>('/api/v1/categories')).data, initialData: initialCategories, initialDataUpdatedAt: 0 })
  const allCategories = (categories.data ?? []).flatMap((category) => [category, ...category.children])
  const activeCategory = allCategories.find((category) => category.slug === params.get('categorySlug'))

  function setParam(changes: Record<string, string>) {
    const next = new URLSearchParams(params)
    Object.entries(changes).forEach(([name, value]) => value ? next.set(name, value) : next.delete(name))
    setParams(next)
  }
  function submitSearch(event: FormEvent) { event.preventDefault(); setParam({ search: search.trim() }) }
  function applyPrice(min: string, max: string) { setParam({ minPrice: min, maxPrice: max }); setFiltersOpen(false) }

  const sales = useSales()
  const sale = sales[0]
  const onSale = params.get('onSale') === 'true'
  const discounts = useDiscounts()
  const discount = Number(params.get('discount')) || 0
  // The biggest discounts can only lead while there are any.
  const sorts = discounts.length > 0 ? [SORTS[0], { value: 'discount', label: 'Biggest discount' }, ...SORTS.slice(1)] : SORTS
  // Category pills stay inside the sale while browsing it.
  const categoryHref = (slug: string) => `/shop?${onSale ? 'onSale=true&' : ''}${onSale && discount ? `discount=${discount}&` : ''}categorySlug=${encodeURIComponent(slug)}`

  const list = products.data?.pages.flatMap((page) => page.data) ?? []
  const total = products.data?.pages[0]?.pagination.total ?? 0
  const pills = useActivePill(activeCategory?.slug ?? (onSale ? 'sale' : ''))
  // More products load by themselves while scrolling; a failed page waits for "Try again".
  const nextFailed = products.isFetchNextPageError
  const marker = useAutoLoad(products.hasNextPage && !products.isFetching && !nextFailed, () => void products.fetchNextPage(), list.length)
  const minPrice = params.get('minPrice'); const maxPrice = params.get('maxPrice'); const term = params.get('search')
  type Chip = { label: string; clear: Record<string, string> }
  const chips: Chip[] = []
  // The discount buttons only show inside the sale.
  if (discount && !(onSale && discounts.length > 1)) chips.push({ label: `${discount}% off`, clear: { discount: '' } })
  if (term) chips.push({ label: `“${term}”`, clear: { search: '' } })
  if (minPrice || maxPrice) chips.push({ label: minPrice && maxPrice ? `${formatPrice(minPrice)} – ${formatPrice(maxPrice)}` : minPrice ? `Over ${formatPrice(minPrice)}` : `Under ${formatPrice(maxPrice)}`, clear: { minPrice: '', maxPrice: '' } })

  return (
    <>
    {onSale && sale && !term && <SalePanels sales={sales} heading="h1" compact />}
    <div className="sf-collection">
      <header className="sf-collection__head">
        <nav className="sf-breadcrumbs" aria-label="Breadcrumb"><Link to="/">Home</Link><span aria-hidden="true">/</span>{activeCategory ? <><Link to="/shop">Shop</Link><span aria-hidden="true">/</span><span aria-current="page">{activeCategory.name}</span></> : <span aria-current="page">{onSale ? 'Sale' : 'Shop'}</span>}</nav>
        {onSale && sale && !term ? null : <h1 className="sf-display">{term ? 'Search results' : activeCategory ? activeCategory.name : onSale ? 'Sale' : 'Shop all'}</h1>}
        {!products.isPending && <p className="sf-muted">{total} {total === 1 ? 'product' : 'products'}</p>}
      </header>

      <div className="sf-pills" ref={pills} role="list" aria-label="Categories">
        <Link role="listitem" className={`sf-pill ${!activeCategory && !onSale ? 'active' : ''}`} to={`/shop${term ? `?search=${encodeURIComponent(term)}` : ''}`}>All</Link>
        {sale && <Link role="listitem" className={`sf-pill sf-pill--sale ${onSale ? 'active' : ''}`} to={SALE_HREF}>Sale <SaleTag percent={sale.percent} isUpTo={sale.isUpTo} /></Link>}
        {allCategories.map((category) => (
          <Link role="listitem" key={category.id} className={`sf-pill ${activeCategory?.id === category.id ? 'active' : ''}`} to={categoryHref(category.slug)}>{category.name}</Link>
        ))}
      </div>

      {onSale && discounts.length > 1 && (
        <div className="sf-pills sf-pills--discounts" role="group" aria-label="Show products by discount">
          <button type="button" className={`sf-pill sf-pill--discount ${discount === 0 ? 'active' : ''}`} aria-pressed={discount === 0} onClick={() => setParam({ discount: '' })}>All offers</button>
          {discounts.map(({ percent }) => <button type="button" key={percent} className={`sf-pill sf-pill--discount ${discount === percent ? 'active' : ''}`} aria-pressed={discount === percent} onClick={() => setParam({ discount: String(percent) })}><b>{percent}% off</b></button>)}
        </div>
      )}

      <div className="sf-toolbar">
        <button className="sf-toolbar__filter" type="button" onClick={() => setFiltersOpen(true)} aria-expanded={filtersOpen}><SlidersHorizontal /> Filter{minPrice || maxPrice ? ' (1)' : ''}</button>
        <form className="sf-toolbar__search" onSubmit={submitSearch} role="search">
          <Search aria-hidden="true" />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search products" aria-label="Search products" />
        </form>
        <label className="sf-toolbar__sort"><span>Sort by</span>
          <Select value={params.get('sort') ?? 'newest'} onChange={(event) => setParam({ sort: event.target.value === 'newest' ? '' : event.target.value })}>
            {sorts.map((sort) => <option value={sort.value} key={sort.value}>{sort.label}</option>)}
          </Select>
        </label>
      </div>

      {chips.length > 0 && (
        <div className="sf-chips">
          {chips.map((chip) => <button type="button" className="sf-chip" key={chip.label} onClick={() => setParam(chip.clear)}>{chip.label} <X aria-label="Remove filter" /></button>)}
          <button type="button" className="sf-text-button" onClick={() => setParams(activeCategory ? { categorySlug: activeCategory.slug } : {})}>Clear all</button>
        </div>
      )}

      {products.isPending ? (
        <div className="sf-grid">{Array.from({ length: 8 }).map((_, index) => <div className="sf-skeleton" key={index} />)}</div>
      ) : products.isError && !products.data ? (
        <div className="sf-empty"><p>We couldn&apos;t load the shop.</p><span>Please check your connection and try again.</span><button className="sf-button" type="button" onClick={() => products.refetch()}>Try again</button></div>
      ) : list.length === 0 ? (
        <div className="sf-empty">{onSale && !sale ? <><p>This sale has ended.</p><span>New offers show up here as soon as they start.</span></> : <><p>No matches found.</p><span>Try a broader search or remove a filter.</span></>}<button className="sf-button" type="button" onClick={() => { setSearch(''); setParams({}) }}>{onSale && !sale ? 'Shop everything' : 'Clear filters'}</button></div>
      ) : (
        <>
          <div className="sf-grid">{list.map((product, index) => <ProductCard product={product} discount={discount || undefined} priority={index < 4} key={`${product.id}:${discount}`} />)}{products.isFetchingNextPage && Array.from({ length: Math.min(4, Math.max(total - list.length, 0)) }).map((_, index) => <div className="sf-skeleton" key={`next-${index}`} />)}</div>
          <div ref={marker} />
          <div className="sf-load-more">
            {nextFailed ? <><p role="alert">We couldn&apos;t load more products.</p><button className="sf-button sf-button--ghost" type="button" onClick={() => products.fetchNextPage()}>Try again</button></>
              : products.hasNextPage ? <p aria-live="polite">Showing {list.length} of {total}</p>
              : <><p>{total === 1 ? 'That is the only one' : `That is all ${total} products`}{activeCategory ? ` in ${activeCategory.name}` : ''}</p>{activeCategory && <Link className="sf-button sf-button--ghost" to="/shop">See all products</Link>}</>}
          </div>
        </>
      )}

      <div className={`sf-drawer-backdrop ${filtersOpen ? 'open' : ''}`} onClick={() => setFiltersOpen(false)} aria-hidden="true" />
      <aside className={`sf-filter-drawer ${filtersOpen ? 'open' : ''}`} role="dialog" aria-modal="true" aria-label="Filters" aria-hidden={!filtersOpen} inert={!filtersOpen}>
        <header><h2>Filter</h2><button className="sf-icon-button" type="button" aria-label="Close filters" onClick={() => setFiltersOpen(false)}><X /></button></header>
        <fieldset>
          <legend>Category</legend>
          <div className="sf-filter-options">
            <button type="button" className={!activeCategory ? 'active' : ''} onClick={() => { setParam({ categorySlug: '' }); setFiltersOpen(false) }}>All</button>
            {allCategories.map((category) => <button type="button" key={category.id} className={activeCategory?.id === category.id ? 'active' : ''} onClick={() => { setParam({ categorySlug: category.slug }); setFiltersOpen(false) }}>{category.name}</button>)}
          </div>
        </fieldset>
        <fieldset>
          <legend>Price</legend>
          <div className="sf-filter-options">
            {PRICE_RANGES.map((range) => <button type="button" key={range.label} className={(minPrice ?? '') === range.min && (maxPrice ?? '') === range.max ? 'active' : ''} onClick={() => applyPrice(range.min, range.max)}>{range.label}</button>)}
          </div>
          <form className="sf-price-inputs" onSubmit={(event) => { event.preventDefault(); applyPrice(minDraft, maxDraft) }}>
            <label><span>Min (NPR)</span><input inputMode="numeric" pattern="[0-9]*" value={minDraft} onChange={(event) => setMinDraft(event.target.value.replace(/\D/g, ''))} placeholder="0" /></label>
            <label><span>Max (NPR)</span><input inputMode="numeric" pattern="[0-9]*" value={maxDraft} onChange={(event) => setMaxDraft(event.target.value.replace(/\D/g, ''))} placeholder="Any" /></label>
            <button className="sf-button sf-button--block" type="submit" disabled={Boolean(minDraft && maxDraft && Number(minDraft) > Number(maxDraft))}>Apply price</button>
          </form>
        </fieldset>
        <footer><button className="sf-button sf-button--ghost sf-button--block" type="button" onClick={() => { setParams({}); setFiltersOpen(false) }}>Clear all filters</button></footer>
      </aside>
    </div>
    </>
  )
}
