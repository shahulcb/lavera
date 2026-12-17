import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { initScroll } from './scroll'
import Icon from './Icon'
import { CartProvider, CartButton, CartDrawer, Toast, useCart } from './Cart'
import { PRODUCTS, money } from './products'
import ProductArt from './ProductArt'
import './App.css'

const Scene = lazy(() => import('./Scene'))

const STEPS = [
  { h: 'One loop at a time', p: 'Every Lavera piece starts with a single strand of yarn and a pair of needles. No machines, no shortcuts — just patient hands.', e: 'yarn' },
  { h: 'Yarns we love', p: 'Soft, squishy yarns in sweet pastel colours, chosen to feel good against your skin.', e: 'flower' },
  { h: 'Row by row', p: 'The needles work left and right, stitch after stitch, and the top grows upward from the hem.', e: 'sparkle' },
  { h: 'Shaping the neckline', p: 'Halfway up, the fabric splits into two straps and the neckline opens, all worked by hand.', e: 'bow' },
  { h: 'Nearly there', p: 'Ends are woven in and every stitch is checked, so your piece is soft and even.', e: 'heart' },
]

const HOW = [
  { e: 'bag', h: 'Pick your piece', p: 'Browse the shop and choose the colours you love.' },
  { e: 'basket', h: 'Add to cart', p: 'Add as many cozy things as you like.' },
  { e: 'mail', h: 'Place your order', p: 'Tell us where to send it. We reach out to confirm.' },
  { e: 'needle', h: 'We knit it for you', p: 'Made by hand, packed with love, sent your way.' },
]

function ProductCard({ p }) {
  const { add } = useCart()
  const [ci, setCi] = useState(0)
  const c = p.colors[ci]
  return (
    <article className="product">
      {p.tag && <span className="tag">{p.tag}</span>}
      <div className="art-wrap" style={{ background: c.hex + '55' }}>
        <ProductArt kind={p.kind} color={c.hex} trim={c.trim} />
      </div>
      <div className="p-body">
        <h3>{p.name}</h3>
        <p>{p.blurb}</p>
        <div className="swatches" role="radiogroup" aria-label="Colour">
          {p.colors.map((col, i) => (
            <button
              key={col.name}
              role="radio"
              aria-checked={i === ci}
              aria-label={col.name}
              title={col.name}
              className={i === ci ? 'on' : ''}
              style={{ background: col.hex }}
              onClick={() => setCi(i)}
            />
          ))}
          <small>{c.name}</small>
        </div>
        <div className="buy">
          <b className="price">{money(p.price)}</b>
          <button className="btn small" onClick={() => add(p.id, ci)}>Add to cart</button>
        </div>
      </div>
    </article>
  )
}

function Shop() {
  const [cat, setCat] = useState('All')
  const cats = ['All', 'Tops', 'Accessories']
  const list = PRODUCTS.filter((p) => cat === 'All' || p.category === cat)
  return (
    <section id="shop" className="block">
      <h2 className="title">The little shop <span><Icon name="bear" size="1.1em" /></span></h2>
      <p className="sub">Everything is knitted to order, so every piece is a little bit one of a kind.</p>
      <div className="chips" role="tablist">
        {cats.map((c) => (
          <button key={c} role="tab" aria-selected={c === cat} className={c === cat ? 'on' : ''} onClick={() => setCat(c)}>{c}</button>
        ))}
      </div>
      <div className="grid">
        {list.map((p) => <ProductCard key={p.id} p={p} />)}
      </div>
    </section>
  )
}

function Featured() {
  const { add } = useCart()
  const p = PRODUCTS[0]
  const [ci, setCi] = useState(0)
  const c = p.colors[ci]
  return (
    <section className="featured">
      <div className="feat-art" style={{ background: c.hex + '66' }}>
        <span className="sticker">Our fave ♥</span>
        <ProductArt kind={p.kind} color={c.hex} trim={c.trim} />
      </div>
      <div className="feat-text">
        <span className="eyebrow">Featured</span>
        <h2>{p.name}</h2>
        <p>{p.blurb} Stitched row by row, finished with a little trim, and made in the colour you pick.</p>
        <ul>
          <li><Icon name="yarn" /> Hand-knitted to order</li>
          <li><Icon name="bow" /> Scooped neck &amp; thin straps</li>
          <li><Icon name="heart" /> Soft, stretchy and comfy</li>
        </ul>
        <div className="swatches big">
          {p.colors.map((col, i) => (
            <button key={col.name} aria-label={col.name} title={col.name} className={i === ci ? 'on' : ''} style={{ background: col.hex }} onClick={() => setCi(i)} />
          ))}
          <small>{c.name}</small>
        </div>
        <div className="buy">
          <b className="price">{money(p.price)}</b>
          <button className="btn" onClick={() => add(p.id, ci)}>Add to cart</button>
        </div>
      </div>
    </section>
  )
}

function Page() {
  const story = useRef(null)
  useEffect(() => initScroll(() => story.current), [])
  // handy for testing: ?goto=shop jumps straight to a section
  useEffect(() => {
    const id = new URLSearchParams(location.search).get('goto')
    if (id) setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'instant' }), 300)
  }, [])

  return (
    <>
      <div className="scene-wrap" aria-hidden="true">
        <Suspense fallback={null}>
          <Scene />
        </Suspense>
      </div>

      <header className="nav">
        <a className="brand" href="#top"><Icon name="yarn" size="1.2em" /> lavera</a>
        <nav>
          <a href="#shop">Shop</a>
          <a href="#process">How it works</a>
          <CartButton />
        </nav>
      </header>

      <main id="top">
        <section className="story" ref={story}>
          <div className="panel hero">
            <span className="pill">handmade knitwear ♥</span>
            <h1>Every stitch,<br />made by hand.</h1>
            <p>Cute, cozy knitted tops &amp; accessories, made to order just for you. Scroll and watch one come to life!</p>
            <a className="btn" href="#shop">Shop now</a>
            <span className="cue">scroll ↓</span>
          </div>

          {STEPS.map((s) => (
            <div key={s.h} className="panel side">
              <div className="card">
                <span className="emoji"><Icon name={s.e} size="76%" /></span>
                <h2>{s.h}</h2>
                <p>{s.p}</p>
              </div>
            </div>
          ))}

          <div className="panel finale">
            <div className="card center">
              <span className="emoji"><Icon name="party" size="76%" /></span>
              <h2>Made for you!</h2>
              <p>Your piece, finished and ready to wear.</p>
              <a className="btn" href="#shop">See the collection</a>
            </div>
          </div>
        </section>

        <div className="after">
          <div className="marquee" aria-hidden="true">
            <div>
              {Array.from({ length: 2 }).map((_, i) => (
                <span key={i}>made with love ♥ one stitch at a time ✿ knitted to order ★ cozy &amp; cute ♥ soft yarns ✿ </span>
              ))}
            </div>
          </div>

          <Featured />
          <Shop />

          <section id="process" className="block alt">
            <h2 className="title">How it works <span><Icon name="wand" size="1.1em" /></span></h2>
            <ol className="steps">
              {HOW.map((s, i) => (
                <li key={s.h}>
                  <span className="n">{i + 1}</span>
                  <span className="e"><Icon name={s.e} size="1em" /></span>
                  <h3>{s.h}</h3>
                  <p>{s.p}</p>
                </li>
              ))}
            </ol>
          </section>

          <footer>
            <div className="brand"><Icon name="yarn" size="1.2em" /> lavera</div>
            <p>Handmade with love · © {new Date().getFullYear()} Lavera</p>
          </footer>
        </div>
      </main>

      <CartDrawer />
      <Toast />
      <div className="doodles" aria-hidden="true">
        <span className="cloud" style={{ top: '12%', animationDelay: '-10s' }}><Icon name="cloud" size="100%" /></span>
        <span className="cloud" style={{ top: '58%', animationDelay: '-45s', animationDuration: '95s' }}><Icon name="cloud" size="100%" /></span>
        {[['9%','48%','star'],['30%','4%','sparkle'],['70%','45%','heart'],['86%','90%','star'],['46%','93%','sparkle'],['92%','12%','sparkle']].map(([t,l,e],i)=>(
          <span key={i} style={{ top: t, left: l, animationDelay: i*0.5+'s' }}><Icon name={e} size="100%" /></span>
        ))}
      </div>
    </>
  )
}

export default function App() {
  return (
    <CartProvider>
      <Page />
    </CartProvider>
  )
}
