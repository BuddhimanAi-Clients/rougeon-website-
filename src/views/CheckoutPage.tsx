'use client'

import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, CheckCircle2, MapPin } from 'lucide-react'
import { Link, Navigate, useNavigate } from '../lib/router'
import { toast } from 'sonner'
import { cartQueryKey, useCart } from '../hooks/useCart'
import { apiRequest } from '../lib/api'
import { authClient } from '../lib/auth-client'
import type { Address, ApiData, CheckoutResult, DeliveryBranch, DeliveryType } from '../types/commerce'
import { DeliveryAreaSelect, deliveryAreaLabel } from '../components/DeliveryAreaSelect'
import { NEPAL_MOBILE_HINT, NEPAL_MOBILE_PATTERN, cleanPhone, emailSuggestion } from '../lib/contact-fields'
import { Price } from '../components/Price'
import { memberDiscount } from '../lib/sale'
import { trackCheckout, trackOrder } from '../lib/tracking'
import { useDeliveryQuote } from '../hooks/useDelivery'

type MembershipInfo = { eligibleNetSpend: string; tier: { name: string; discountPercent: string; activatedAt: string | null } | null; nextTier: { name: string; remaining: string } | null }
type MembershipProfile = { complete: false; membership?: MembershipInfo } | { id: string; fullName: string; normalizedPhone: string; normalizedEmail: string; birthDate: string; preferredCalendar: 'AD' | 'BS'; membership?: MembershipInfo }

const money = new Intl.NumberFormat('en-NP', { style: 'currency', currency: 'NPR', maximumFractionDigits: 0 })

export function CheckoutPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { data: session, isPending: sessionPending } = authClient.useSession()
  const cart = useCart()
  const [addressId, setAddressId] = useState('')
  const [guest, setGuest] = useState({ name: '', email: '', phone: '', fullAddress: '', city: '', ncmBranch: '' })
  const [guestWarning, setGuestWarning] = useState(false)
  const [guestConfirmed, setGuestConfirmed] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState<'qr' | 'cod'>('qr')
  const [deliveryChoice, setDeliveryChoice] = useState<DeliveryType>('Door2Door')
  const addresses = useQuery({
    queryKey: ['addresses'],
    enabled: Boolean(session),
    queryFn: async () => (await apiRequest<ApiData<Address[]>>('/api/v1/addresses')).data,
  })
  const membershipProfile = useQuery({ queryKey: ['customer-profile'], enabled: Boolean(session), queryFn: () => apiRequest<ApiData<MembershipProfile>>('/api/v1/customers/me') })
  const selectedAddressId = addressId || addresses.data?.find((address) => address.isDefault)?.id || addresses.data?.[0]?.id || ''
  const selectedAddress = addresses.data?.find((address) => address.id === selectedAddressId)
  const deliveryBranch = session ? selectedAddress?.ncmBranch ?? null : guest.ncmBranch || null
  const deliveryQuote = useDeliveryQuote(deliveryBranch)
  const deliveryOptions = deliveryBranch && deliveryQuote.data ? deliveryQuote.data.options ?? [{ deliveryType: 'Door2Door' as DeliveryType, deliveryFee: deliveryQuote.data.deliveryFee }] : []
  // Falls back to home delivery when the chosen area has no branch collection.
  const deliveryOption = deliveryOptions.find((option) => option.deliveryType === deliveryChoice) ?? deliveryOptions[0]
  const deliveryType: DeliveryType = deliveryOption?.deliveryType ?? 'Door2Door'
  const deliveryFee = deliveryOption ? Number(deliveryOption.deliveryFee) : null
  // Addresses saved before live delivery pricing get their area set right here.
  const setAddressArea = useMutation({
    mutationFn: ({ id, branch }: { id: string; branch: DeliveryBranch }) => apiRequest(`/api/v1/addresses/${id}`, { method: 'PATCH', body: JSON.stringify({ ncmBranch: branch.name, city: deliveryAreaLabel(branch.district ?? branch.name) }) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['addresses'] }),
    onError: (error: Error) => toast.error(error.message),
  })
  const membership = membershipProfile.data?.data && 'membership' in membershipProfile.data.data ? membershipProfile.data.data.membership : undefined
  const membershipRate = Number(membership?.tier?.discountPercent ?? 0)
  const membershipDiscountPreview = memberDiscount(cart.data?.items ?? [], membershipRate)
  // Stops checkout when a sale starts or ends while this page is open. An API
  // without sales support does not send `savings` and rejects the extra field.
  const expectedSubtotal = cart.data?.savings === undefined ? {} : { expectedSubtotal: cart.data.subtotal }

  const bagItems = cart.data?.items.map((item) => ({ id: item.product.id, name: item.product.name, price: Number(item.variant.price), qty: item.qty })) ?? []
  const counted = useRef(false)
  useEffect(() => {
    if (counted.current || !bagItems.length) return
    counted.current = true
    trackCheckout(bagItems)
  })

  const checkout = useMutation({
    mutationFn: async () => (await apiRequest<ApiData<CheckoutResult>>('/api/v1/checkout', {
      method: 'POST',
      body: JSON.stringify({ ...(session ? { shippingAddressId: selectedAddressId } : { guest }), paymentMethod, deliveryType, ...expectedSubtotal }),
    })).data,
    onSuccess: (result) => {
      trackOrder(result.order.id, bagItems, Number(result.order.subtotal) - Number(result.order.merchandiseDiscount ?? 0))
      // Hand the result to the payment page so it shows at once, without a second request.
      queryClient.setQueryData(['checkout-result', result.order.id], result)
      // Checkout empties the bag on the server; the header count must follow.
      queryClient.setQueryData(cartQueryKey, { items: [], itemCount: 0, subtotal: '0.00' })
      void queryClient.invalidateQueries({ queryKey: ['orders'] })
      navigate(`/payment/${result.order.id}`)
    },
    onError: (error: Error & { code?: string }) => { if (error.code === 'PRICES_CHANGED') queryClient.invalidateQueries({ queryKey: cartQueryKey }); if (error.code === 'ADDRESS_CHANGED') queryClient.invalidateQueries({ queryKey: ['addresses'] }); if (error.code === 'CUSTOMER_PROFILE_REQUIRED') { navigate('/account?tab=profile&returnTo=%2Fcheckout'); return } toast.error(error.message) },
  })

  // After a successful order the bag is empty on purpose; the payment page is next.
  if (!checkout.isSuccess && !checkout.isPending && !sessionPending && !cart.isPending && (!cart.data || cart.data.items.length === 0)) return <Navigate to="/cart" replace />

  function submit(event: React.FormEvent) {
    event.preventDefault()
    if (session && !selectedAddressId) { toast.error('Add a delivery address first'); return }
    if (session && membershipProfile.data?.data && !('id' in membershipProfile.data.data)) { navigate('/account?tab=profile&returnTo=%2Fcheckout'); return }
    if (!deliveryBranch) { toast.error('Choose your delivery area'); return }
    if (!session && !guestConfirmed) { setGuestWarning(true); return }
    checkout.mutate()
  }

  return (
    <div className="page-shell checkout-page">
      <Link className="back-link" to="/cart"><ArrowLeft /> Return to bag</Link>
      <header className="checkout-heading"><p>SECURE CHECKOUT</p><h1>DELIVERY.<br />THEN PAYMENT.</h1></header>
      <form className="checkout-layout" onSubmit={submit}>
        <section className="checkout-form-panel">
          <div className="checkout-step-title"><span>01</span><div><h2>Delivery details</h2><p>{session ? 'Choose one of your saved addresses.' : 'Guest details are used for this order only.'}</p></div></div>
          {session ? (
            addresses.isPending ? <div className="form-loading">Loading saved addresses…</div> : addresses.data?.length ? (
              <div className="address-options">{addresses.data.map((address) => (
                <label className={selectedAddressId === address.id ? 'selected' : ''} key={address.id}>
                  <input type="radio" name="address" value={address.id} checked={selectedAddressId === address.id} onChange={() => setAddressId(address.id)} />
                  <MapPin /><span><strong>{address.label}{address.isDefault && <em>Default</em>}</strong>{address.fullAddress}<small>{address.ncmBranch ? `${deliveryAreaLabel(address.ncmBranch)}, ${address.city}` : address.city} / {address.phone}</small></span>{selectedAddressId === address.id && <CheckCircle2 />}
                </label>
              ))}{selectedAddress && !selectedAddress.ncmBranch && <div className="address-area-prompt"><strong>Choose the delivery area for this address</strong><p>We need it to work out your delivery charge.</p><DeliveryAreaSelect clearable={false} value={null} onChange={(branch) => { if (branch) setAddressArea.mutate({ id: selectedAddress.id, branch }) }} /></div>}</div>
            ) : (
              <div className="inline-empty"><MapPin /><p>No saved delivery address.</p><Link to="/account?tab=addresses">Add an address</Link></div>
            )
          ) : (
            <div className="guest-grid">
              <label><span>Full name</span><input required maxLength={120} value={guest.name} onChange={(event) => setGuest({ ...guest, name: event.target.value })} /></label>
              <label><span>Email for receipt</span><input required type="email" autoComplete="email" maxLength={320} value={guest.email} onChange={(event) => setGuest({ ...guest, email: event.target.value.trim() })} />{emailSuggestion(guest.email) && <small className="field-hint">Did you mean <button type="button" className="link-button" onClick={() => setGuest({ ...guest, email: emailSuggestion(guest.email) ?? guest.email })}>{emailSuggestion(guest.email)}</button>?</small>}</label>
              <label><span>Phone</span><input required type="tel" inputMode="tel" autoComplete="tel" maxLength={16} pattern={NEPAL_MOBILE_PATTERN} title={NEPAL_MOBILE_HINT} placeholder="98XXXXXXXX" value={guest.phone} onChange={(event) => setGuest({ ...guest, phone: cleanPhone(event.target.value) })} /><small className="field-hint">The courier calls this number on delivery.</small></label>
              <label className="wide"><span>Full address</span><textarea required minLength={5} maxLength={2000} rows={4} value={guest.fullAddress} onChange={(event) => setGuest({ ...guest, fullAddress: event.target.value })} /></label>
              <label className="wide"><span>Delivery area</span><DeliveryAreaSelect required value={guest.ncmBranch || null} onChange={(branch) => setGuest({ ...guest, ncmBranch: branch?.name ?? '', city: branch ? deliveryAreaLabel(branch.district ?? branch.name) : '' })} /></label>
            </div>
          )}
          {!session && <p className="checkout-login-note">Already have saved details? <Link to="/auth/sign-in?next=%2Fcheckout">Sign in before checkout</Link>.</p>}
          {session && membershipProfile.data?.data && !('id' in membershipProfile.data.data) && <div className="inline-empty membership-profile-callout"><p><strong>One quick step before payment.</strong><br/>Add your name, phone and date of birth so this purchase can earn membership progress.</p><Link className="solid-button" to="/account?tab=profile&returnTo=%2Fcheckout">Complete profile <ArrowRight /></Link></div>}
          {deliveryOptions.length > 1 && <div className="delivery-method"><h3>How would you like to receive it?</h3><div className="payment-method-choice" role="radiogroup" aria-label="Delivery method">{deliveryOptions.map((option) => <label key={option.deliveryType} className={deliveryType === option.deliveryType ? 'selected' : ''}><input type="radio" name="deliveryType" checked={deliveryType === option.deliveryType} onChange={() => setDeliveryChoice(option.deliveryType)} /><strong>{option.deliveryType === 'Door2Branch' ? 'Collect from branch' : 'Home delivery'}<em>{money.format(Number(option.deliveryFee))}</em></strong><span>{option.deliveryType === 'Door2Branch' ? `Pick it up yourself from the Nepal Can Move ${deliveryAreaLabel(deliveryBranch ?? '')} branch. They call you when it arrives.` : 'Nepal Can Move brings it to your address.'}</span></label>)}</div></div>}
          <div className="checkout-step-title second"><span>02</span><div><h2>Payment method</h2><p>You will see the payment QR and the exact amount on the next step.</p></div></div>
          <div className="payment-method-choice" role="radiogroup" aria-label="Payment method"><label className={paymentMethod === 'qr' ? 'selected' : ''}><input type="radio" name="paymentMethod" checked={paymentMethod === 'qr'} onChange={() => setPaymentMethod('qr')} /><strong>Pay in full online</strong><span>Pay the complete order total by QR.</span></label><label className={paymentMethod === 'cod' ? 'selected' : ''}><input type="radio" name="paymentMethod" checked={paymentMethod === 'cod'} onChange={() => setPaymentMethod('cod')} /><strong>Cash on delivery</strong><span>Pay the delivery fee and any advance now by QR. {deliveryType === 'Door2Branch' ? 'Pay the rest at the branch when you collect your order.' : 'Pay the rest to the courier when your order arrives.'}</span></label></div>
        </section>
        <aside className="order-summary checkout-summary">
          <p className="eyebrow">YOUR ORDER</p>
          <div className="checkout-lines">{cart.data?.items.map((item) => <div key={item.id}><span>{item.qty} × {item.product.name}<small>{item.variant.size} / {item.variant.color}{membershipRate > 0 && item.product.membershipDiscountEligible === false ? ' · no member discount' : ''}</small></span><strong><Price price={item.lineTotal} original={item.variant.originalPrice && Number(item.variant.originalPrice) * item.qty} /></strong></div>)}</div>
          <dl><div><dt>Subtotal</dt><dd>{money.format(Number(cart.data?.subtotal ?? 0))}</dd></div>{Number(cart.data?.savings) > 0 && <div className="sf-savings"><dt>You save in the sale</dt><dd>{money.format(Number(cart.data?.savings))}</dd></div>}{session && membership && <><div><dt>Membership</dt><dd>{membership.tier?.name ?? 'No membership'} · {membership.tier?.discountPercent ?? '0'}%</dd></div>{membershipDiscountPreview > 0 && <><div><dt>Member discount (estimated)</dt><dd>−{money.format(membershipDiscountPreview)}</dd></div><div><dt>Merchandise after discount</dt><dd>{money.format(Number(cart.data?.subtotal ?? 0) - membershipDiscountPreview)}</dd></div></>}<div><dt>Eligible this year</dt><dd>{money.format(Number(membership.eligibleNetSpend ?? 0))}</dd></div>{membership.nextTier && <div><dt>Next tier</dt><dd>{membership.nextTier.name}: {money.format(Number(membership.nextTier.remaining))} to go</dd></div>}</>}<div><dt>{deliveryType === 'Door2Branch' ? 'Delivery (collect from branch)' : 'Delivery'}</dt><dd>{!deliveryBranch ? 'Choose delivery area' : deliveryFee !== null ? money.format(deliveryFee) : deliveryQuote.isError ? 'Unavailable right now' : 'Calculating…'}</dd></div>{deliveryFee !== null && <div className="delivery-total"><dt>{membershipDiscountPreview > 0 ? 'Total (estimated)' : 'Total'}</dt><dd>{money.format(Number(cart.data?.subtotal ?? 0) - membershipDiscountPreview + deliveryFee)}</dd></div>}</dl>{deliveryBranch && deliveryQuote.isError && <small className="summary-note" role="alert">We could not calculate delivery right now. <button type="button" onClick={() => deliveryQuote.refetch()}>Try again</button></small>}
          <button className="solid-button" type="submit" disabled={checkout.isPending || setAddressArea.isPending || (Boolean(session) && (!selectedAddressId || (membershipProfile.data?.data !== undefined && !('id' in membershipProfile.data.data))))}>{checkout.isPending ? 'Placing order…' : paymentMethod === 'cod' ? 'Place order & pay advance' : 'Place order & pay'} <ArrowRight /></button>
          <small>Your order is confirmed once we verify your payment.</small>
        </aside>
      </form>
      {guestWarning && <div className="guest-membership-warning" role="dialog" aria-modal="true" aria-labelledby="guest-membership-title"><section><p>ROGUEON MEMBERSHIP</p><h2 id="guest-membership-title">Continue as guest?</h2><span>Guest purchases do not earn ROGUEON membership progress or member discounts. Sign in or create an account to unlock future rewards.</span><div><button className="outline-button" type="button" onClick={() => navigate('/auth/sign-in?next=%2Fcheckout')}>Sign in / Create account</button><button className="solid-button" type="button" onClick={() => { setGuestConfirmed(true); setGuestWarning(false); checkout.mutate() }}>Continue as guest</button></div></section></div>}
    </div>
  )
}
