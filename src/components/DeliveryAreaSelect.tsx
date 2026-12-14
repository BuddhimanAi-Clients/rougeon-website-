'use client'

import { useId, useMemo, useRef, useState } from 'react'
import { Check, Search, X } from 'lucide-react'
import { useDeliveryBranches } from '../hooks/useDelivery'
import type { DeliveryBranch } from '../types/commerce'
import { indexBranches, searchAreas, type AreaMatch } from '../lib/area-search'

type Props = {
  value: string | null
  onChange: (branch: DeliveryBranch | null) => void
  required?: boolean
  /** Shows a button that empties the picked area. Off where an area can only be changed, not removed. */
  clearable?: boolean
}

const MAX_RESULTS = 40

function pretty(name: string) {
  return name.toLowerCase().replace(/(^|[\s\-(/])([a-z])/g, (_match, lead: string, letter: string) => lead + letter.toUpperCase())
}

export function deliveryAreaLabel(name: string | null | undefined) {
  return name ? pretty(name) : ''
}

/**
 * Searchable list of courier delivery areas. Customers type their town,
 * district or neighbourhood and pick a match, so the area is always one the
 * courier recognises and delivery can be priced exactly.
 */
export function DeliveryAreaSelect({ value, onChange, required, clearable = true }: Props) {
  const listId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const branches = useDeliveryBranches()
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)

  const index = useMemo(() => indexBranches(branches.data ?? []), [branches.data])
  // Matches by branch, by any neighbourhood it covers and by sound, so
  // "Boudha" finds Chabahil, which lists it as "Bauddha".
  const results = useMemo<AreaMatch[]>(() => {
    if (!query.trim()) return (branches.data ?? []).slice(0, MAX_RESULTS).map((branch) => ({ branch, via: null, score: 0 }))
    return searchAreas(index, query, MAX_RESULTS)
  }, [branches.data, index, query])

  function choose(branch: DeliveryBranch) {
    onChange(branch)
    setQuery('')
    setOpen(false)
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') { event.preventDefault(); setOpen(true); setActive((index) => Math.min(index + 1, results.length - 1)) }
    else if (event.key === 'ArrowUp') { event.preventDefault(); setActive((index) => Math.max(index - 1, 0)) }
    else if (event.key === 'Enter' && open) { event.preventDefault(); const match = results[active]; if (match) choose(match.branch) }
    else if (event.key === 'Escape') setOpen(false)
  }

  const placeholder = branches.isPending ? 'Loading delivery areas…' : branches.isError ? 'Delivery areas unavailable' : 'Search your town or area'

  return (
    <div className="area-select">
      <div className={`area-select-input${clearable && value ? ' can-clear' : ''}`}>
        <Search aria-hidden="true" />
        <input
          ref={inputRef}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          autoComplete="off"
          // The field is satisfied by a picked area, not by typed text.
          required={required && !value}
          disabled={branches.isPending}
          placeholder={value ? deliveryAreaLabel(value) : placeholder}
          className={value && !query ? 'has-value' : ''}
          value={query}
          onChange={(event) => { setQuery(event.target.value); setOpen(true); setActive(0) }}
          onFocus={() => setOpen(true)}
          onBlur={() => { setOpen(false); setQuery('') }}
          onKeyDown={onKeyDown}
        />
        {clearable && value && (
          <button
            type="button"
            className="area-select-clear"
            aria-label={`Remove delivery area ${deliveryAreaLabel(value)}`}
            onClick={() => { onChange(null); setQuery(''); inputRef.current?.focus() }}
          >
            <X aria-hidden="true" />
          </button>
        )}
      </div>
      {branches.isError && <small className="area-select-note" role="alert">We could not load delivery areas. <button type="button" onClick={() => branches.refetch()}>Try again</button></small>}
      {open && !branches.isPending && !branches.isError && (
        <ul className="area-select-list" id={listId} role="listbox">
          {results.length === 0 && <li className="empty">No match for "{query.trim()}". Try another spelling, your district or the nearest town. We deliver all over Nepal.</li>}
          {results.map(({ branch, via }, index) => (
            <li
              key={branch.name}
              role="option"
              aria-selected={branch.name === value}
              className={index === active ? 'active' : ''}
              // mousedown fires before the input blur that closes the list.
              onMouseDown={(event) => { event.preventDefault(); choose(branch) }}
              onMouseEnter={() => setActive(index)}
            >
              <span><strong>{pretty(branch.name)}</strong>{branch.district && <em>{branch.district}</em>}{via ? <small className="area-match">Includes {pretty(via)}</small> : branch.areas && <small>{pretty(branch.areas)}</small>}</span>
              {branch.name === value && <Check aria-hidden="true" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
