// Placeholder catalogue. Change names, prices and the currency symbol freely.
export const CURRENCY = '$'

export const PRODUCTS = [
  {
    id: 'strawberry-top', name: 'Strawberry Crop Top', kind: 'top', category: 'Tops', price: 48, tag: 'Best seller',
    blurb: 'Scooped neck, tiny straps and a cheerful pink trim. Soft, stretchy and made just for you.',
    colors: [{ name: 'Strawberry', hex: '#ffb3c1', trim: '#f4829a' }, { name: 'Vanilla', hex: '#fff0dc', trim: '#f4a08a' }, { name: 'Lilac', hex: '#d9ccff', trim: '#a995ef' }],
  },
  {
    id: 'mint-top', name: 'Mint Breeze Top', kind: 'top', category: 'Tops', price: 48, tag: 'New',
    blurb: 'A fresh, airy crop top with a mint stripe. Perfect for sunny days.',
    colors: [{ name: 'Mint', hex: '#bfeadb', trim: '#6fc7a8' }, { name: 'Butter', hex: '#ffe8a3', trim: '#f2c14e' }, { name: 'Sky', hex: '#c6e4ff', trim: '#7db8ef' }],
  },
  {
    id: 'peach-bralette', name: 'Peachy Bralette', kind: 'bralette', category: 'Tops', price: 34,
    blurb: 'A cute little bralette with adjustable ties. Layer it or wear it on its own.',
    colors: [{ name: 'Peach', hex: '#ffd2b8', trim: '#f59f7a' }, { name: 'Rose', hex: '#ffb3c1', trim: '#f4829a' }, { name: 'Cream', hex: '#fff0dc', trim: '#e8c9a0' }],
  },
  {
    id: 'cloud-beanie', name: 'Cloud Beanie', kind: 'beanie', category: 'Accessories', price: 28, tag: 'Cozy',
    blurb: 'A squishy beanie topped with a fluffy pom-pom. Warm hugs for your head.',
    colors: [{ name: 'Cloud', hex: '#fff7ef', trim: '#ffb3c1' }, { name: 'Lilac', hex: '#d9ccff', trim: '#a995ef' }, { name: 'Butter', hex: '#ffe8a3', trim: '#f2c14e' }],
  },
  {
    id: 'cozy-scarf', name: 'Cozy Wrap Scarf', kind: 'scarf', category: 'Accessories', price: 36,
    blurb: 'Long, soft and finished with hand-tied fringe. Wrap it twice!',
    colors: [{ name: 'Blush', hex: '#ffc9d4', trim: '#f4829a' }, { name: 'Mint', hex: '#bfeadb', trim: '#6fc7a8' }, { name: 'Peach', hex: '#ffd2b8', trim: '#f59f7a' }],
  },
  {
    id: 'market-tote', name: 'Mini Market Tote', kind: 'tote', category: 'Accessories', price: 32,
    blurb: 'A sturdy little tote for snacks, books and yarn. Strong handles, sweet stitches.',
    colors: [{ name: 'Butter', hex: '#ffe8a3', trim: '#f2c14e' }, { name: 'Sky', hex: '#c6e4ff', trim: '#7db8ef' }, { name: 'Strawberry', hex: '#ffb3c1', trim: '#f4829a' }],
  },
]

export const money = (n) => `${CURRENCY}${n.toFixed(2).replace(/\.00$/, '')}`
