import Icon from './Icon'
import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { PRODUCTS, money } from './products'
import ProductArt from './ProductArt'

const CartCtx = createContext(null)
export const useCart = () => useContext(CartCtx)

const load = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback
  } catch {
    return fallback
  }
}

export function CartProvider({ children }) {
  const [lines, setLines] = useState(() => load('lavera_cart', [])) // [{ id, color, qty }]
  const [open, setOpen] = useState(false)
  const [toast, setToast] = useState('')

  useEffect(() => localStorage.setItem('lavera_cart', JSON.stringify(lines)), [lines])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 2200)
    return () => clearTimeout(t)
  }, [toast])

  const items = useMemo(
    () =>
      lines
        .map((l) => ({ ...l, product: PRODUCTS.find((p) => p.id === l.id) }))
        .filter((l) => l.product)
        .map((l) => ({ ...l, key: `${l.id}:${l.color}`, swatch: l.product.colors[l.color] })),
    [lines],
  )
  const count = items.reduce((n, l) => n + l.qty, 0)
  const subtotal = items.reduce((n, l) => n + l.qty * l.product.price, 0)

  const api = {
    items, count, subtotal, open, toast,
    openCart: () => setOpen(true),
    closeCart: () => setOpen(false),
    add(id, color = 0) {
      setLines((ls) => {
        const hit = ls.find((l) => l.id === id && l.color === color)
        return hit ? ls.map((l) => (l === hit ? { ...l, qty: Math.min(l.qty + 1, 9) } : l)) : [...ls, { id, color, qty: 1 }]
      })
      const p = PRODUCTS.find((x) => x.id === id)
      setToast(`${p.name} added to your cart!`)
    },
    setQty(key, qty) {
      setLines((ls) =>
        ls.map((l) => (`${l.id}:${l.color}` === key ? { ...l, qty } : l)).filter((l) => l.qty > 0),
      )
    },
    clear: () => setLines([]),
  }
  return <CartCtx.Provider value={api}>{children}</CartCtx.Provider>
}

export function CartButton() {
  const { count, openCart } = useCart()
  return (
    <button className="cart-btn" onClick={openCart} aria-label={`Open cart, ${count} items`}>
      <Icon name="basket" size="1.3em" />
      <span className="cart-label">Cart</span>
      {count > 0 && <span className="badge">{count}</span>}
    </button>
  )
}

export function Toast() {
  const { toast } = useCart()
  return <div className={`toast ${toast ? 'show' : ''}`} role="status">{toast}</div>
}

const emptyForm = { name: '', phone: '', email: '', address: '', note: '' }

export function CartDrawer() {
  const { items, subtotal, count, open, closeCart, setQty, clear } = useCart()
  const [step, setStep] = useState('cart') // cart | details | done
  const [form, setForm] = useState(emptyForm)
  const [errors, setErrors] = useState({})
  const [order, setOrder] = useState(null)

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && closeCart()
    if (open) window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, closeCart])

  const close = () => {
    closeCart()
    setTimeout(() => step === 'done' && setStep('cart'), 300)
  }
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  function place(e) {
    e.preventDefault()
    const errs = {}
    if (!form.name.trim()) errs.name = 'Please tell us your name'
    if (!/^[+\d][\d\s()-]{6,}$/.test(form.phone.trim())) errs.phone = 'Please enter a phone number we can reach you on'
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) errs.email = 'That email looks a bit off'
    if (form.address.trim().length < 8) errs.address = 'Please add your delivery address'
    setErrors(errs)
    if (Object.keys(errs).length) return

    const placed = {
      id: `LV-${Date.now().toString(36).toUpperCase().slice(-6)}`,
      createdAt: new Date().toISOString(),
      customer: form,
      items: items.map((l) => ({ id: l.id, name: l.product.name, color: l.swatch.name, qty: l.qty, price: l.product.price })),
      subtotal,
      status: 'received',
    }
    // No server yet: orders are kept in this browser only (see the README note in the chat).
    const all = JSON.parse(localStorage.getItem('lavera_orders') || '[]')
    localStorage.setItem('lavera_orders', JSON.stringify([placed, ...all]))
    setOrder(placed)
    clear()
    setForm(emptyForm)
    setStep('done')
  }

  return (
    <>
      <div className={`scrim ${open ? 'show' : ''}`} onClick={close} />
      <aside className={`drawer ${open ? 'show' : ''}`} role="dialog" aria-label="Shopping cart" aria-hidden={!open} data-lenis-prevent>
        <header className="drawer-head">
          <h2>{step === 'cart' ? <>Your cart <Icon name="basket" size="1em" /></> : step === 'details' ? <>Almost there <Icon name="sparkle" size="1em" /></> : <>Thank you! <Icon name="heart" size="1em" /></>}</h2>
          <button className="x" onClick={close} aria-label="Close">×</button>
        </header>

        {step === 'cart' && (
          <>
            <div className="drawer-body">
              {items.length === 0 && (
                <div className="empty">
                  <div className="yarn-doodle" aria-hidden="true"><Icon name="yarn" size="100%" /></div>
                  <p>Your cart is empty.<br />Let's find something cozy!</p>
                  <a className="btn" href="#shop" onClick={close}>Browse the shop</a>
                </div>
              )}
              {items.map((l) => (
                <div className="line" key={l.key}>
                  <div className="thumb" style={{ background: l.swatch.hex + '66' }}>
                    <ProductArt kind={l.product.kind} color={l.swatch.hex} trim={l.swatch.trim} />
                  </div>
                  <div className="line-info">
                    <b>{l.product.name}</b>
                    <small>{l.swatch.name}</small>
                    <div className="qty">
                      <button onClick={() => setQty(l.key, l.qty - 1)} aria-label="Fewer">−</button>
                      <span>{l.qty}</span>
                      <button onClick={() => setQty(l.key, Math.min(9, l.qty + 1))} aria-label="More">+</button>
                    </div>
                  </div>
                  <div className="line-price">{money(l.qty * l.product.price)}</div>
                </div>
              ))}
            </div>
            {items.length > 0 && (
              <footer className="drawer-foot">
                <div className="row"><span>Subtotal ({count} {count === 1 ? 'item' : 'items'})</span><b>{money(subtotal)}</b></div>
                <small>Each piece is knitted to order. Delivery and payment are confirmed with you after you order.</small>
                <button className="btn wide" onClick={() => setStep('details')}>Checkout</button>
              </footer>
            )}
          </>
        )}

        {step === 'details' && (
          <form className="drawer-body form" onSubmit={place} noValidate>
            <label>Your name<input value={form.name} onChange={set('name')} autoComplete="name" />{errors.name && <em>{errors.name}</em>}</label>
            <label>Phone<input value={form.phone} onChange={set('phone')} inputMode="tel" autoComplete="tel" />{errors.phone && <em>{errors.phone}</em>}</label>
            <label>Email <span>(optional)</span><input value={form.email} onChange={set('email')} type="email" autoComplete="email" />{errors.email && <em>{errors.email}</em>}</label>
            <label>Delivery address<textarea rows="3" value={form.address} onChange={set('address')} autoComplete="street-address" />{errors.address && <em>{errors.address}</em>}</label>
            <label>Anything we should know? <span>(size, colours, gift note…)</span><textarea rows="2" value={form.note} onChange={set('note')} /></label>
            <div className="summary">
              {items.map((l) => (
                <div className="row" key={l.key}><span>{l.qty} × {l.product.name} <small>({l.swatch.name})</small></span><span>{money(l.qty * l.product.price)}</span></div>
              ))}
              <div className="row total"><span>Total</span><b>{money(subtotal)}</b></div>
            </div>
            <div className="actions">
              <button type="button" className="btn ghost" onClick={() => setStep('cart')}>Back</button>
              <button type="submit" className="btn">Place order</button>
            </div>
          </form>
        )}

        {step === 'done' && order && (
          <div className="drawer-body done">
            <div className="yarn-doodle big" aria-hidden="true"><Icon name="yarn" size="100%" /></div>
            <h3>Order {order.id} is in!</h3>
            <p>Thanks, {order.customer.name.split(' ')[0]}! We'll message you on <b>{order.customer.phone}</b> to confirm the details and payment, then start knitting.</p>
            <div className="summary">
              {order.items.map((l) => (
                <div className="row" key={l.id + l.color}><span>{l.qty} × {l.name} <small>({l.color})</small></span><span>{money(l.qty * l.price)}</span></div>
              ))}
              <div className="row total"><span>Total</span><b>{money(order.subtotal)}</b></div>
            </div>
            <button className="btn wide" onClick={() => { setStep('cart'); closeCart() }}>Keep browsing</button>
          </div>
        )}
      </aside>
    </>
  )
}
