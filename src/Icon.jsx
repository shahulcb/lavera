// Cartoon sticker icons (flat colours + chunky ink outline) used instead of emoji.
const INK = '#35202f'
const S = { stroke: INK, strokeWidth: 4, strokeLinejoin: 'round', strokeLinecap: 'round' }
const star = 'M32 6l7.5 16.5 18 2-13.5 12 4 17.5L32 44.5 16 54l4-17.5-13.5-12 18-2z'

const ICONS = {
  yarn: (
    <>
      <circle cx="32" cy="32" r="22" fill="#ffc2d1" {...S} />
      <path d="M14 26c12 6 24 6 36 0M12 38c14 8 26 8 40 0M22 12c-4 14 0 28 10 40M40 11c4 12 2 26-8 41" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <path d="M50 46c6 4 8 8 4 11" fill="none" {...S} />
    </>
  ),
  flower: (
    <>
      {[0, 72, 144, 216, 288].map((r) => <circle key={r} cx="32" cy="16" r="11" fill="#ffd0dc" {...S} transform={`rotate(${r} 32 32)`} />)}
      <circle cx="32" cy="32" r="9" fill="#ffe27a" {...S} />
    </>
  ),
  sparkle: (
    <>
      <path d="M30 6c2 14 6 20 20 22-14 2-18 8-20 22-2-14-6-20-20-22 14-2 18-8 20-22z" fill="#ffe27a" {...S} />
      <path d="M50 40c1 6 3 8 8 9-5 1-7 3-8 8-1-5-3-7-8-8 5-1 7-3 8-9z" fill="#fff" {...S} strokeWidth="3" />
    </>
  ),
  bow: (
    <>
      <path d="M32 32L8 18v28z" fill="#ffc2d1" {...S} />
      <path d="M32 32l24-14v28z" fill="#ffc2d1" {...S} />
      <path d="M30 34l-8 20M34 34l8 20" fill="none" {...S} />
      <rect x="25" y="24" width="14" height="16" rx="5" fill="#ffd9e2" {...S} />
    </>
  ),
  heart: <path d="M32 54C8 38 8 16 22 14c6-1 9 3 10 6 1-3 4-7 10-6 14 2 14 24-10 40z" fill="#ffb3c8" {...S} />,
  star: <path d={star} fill="#ffe27a" {...S} />,
  bag: (
    <>
      <path d="M22 22v-4a10 10 0 0120 0v4" fill="none" {...S} />
      <path d="M12 22h40l3 32H9z" fill="#ffc2d1" {...S} />
      <circle cx="24" cy="31" r="2.5" fill={INK} />
      <circle cx="40" cy="31" r="2.5" fill={INK} />
    </>
  ),
  basket: (
    <>
      <path d="M18 26c0-14 28-14 28 0" fill="none" {...S} />
      <path d="M6 26h52l-6 26H12z" fill="#ffe0a3" {...S} />
      <path d="M20 28v22M32 28v22M44 28v22M9 38h46" fill="none" stroke={INK} strokeWidth="3" />
    </>
  ),
  mail: (
    <>
      <rect x="6" y="14" width="52" height="38" rx="6" fill="#fff" {...S} />
      <path d="M8 18l24 18 24-18" fill="none" {...S} />
      <path d="M32 28c-6-5-10 0-6 4l6 5 6-5c4-4 0-9-6-4z" fill="#ffb3c8" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" transform="translate(0 6) scale(1 .8) translate(0 8)" />
    </>
  ),
  needle: (
    <>
      <path d="M12 54L50 10" fill="none" {...S} />
      <ellipse cx="48" cy="12" rx="3" ry="7" transform="rotate(40 48 12)" fill="#fff" {...S} strokeWidth="3" />
      <path d="M14 52c8 6 16-2 24 4s14-2 14-2" fill="none" stroke="#ff9fb8" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  bear: (
    <>
      <circle cx="16" cy="16" r="9" fill="#e8b98a" {...S} />
      <circle cx="48" cy="16" r="9" fill="#e8b98a" {...S} />
      <circle cx="32" cy="34" r="22" fill="#f2cba0" {...S} />
      <ellipse cx="32" cy="42" rx="9" ry="7" fill="#fff0dc" {...S} strokeWidth="3" />
      <circle cx="23" cy="30" r="3" fill={INK} />
      <circle cx="41" cy="30" r="3" fill={INK} />
      <ellipse cx="32" cy="39" rx="3" ry="2.2" fill={INK} />
      <circle cx="18" cy="38" r="3" fill="#ffb3c8" />
      <circle cx="46" cy="38" r="3" fill="#ffb3c8" />
    </>
  ),
  wand: (
    <>
      <path d="M10 54L40 24" fill="none" {...S} strokeWidth="7" />
      <path d="M10 54L40 24" fill="none" stroke="#ffc2d1" strokeWidth="3" strokeLinecap="round" />
      <path d="M46 6l3.5 8 8 3.5-8 3.5-3.5 8-3.5-8-8-3.5 8-3.5z" fill="#ffe27a" {...S} strokeWidth="3" />
    </>
  ),
  party: (
    <>
      <path d="M8 56l12-34 22 22z" fill="#ffe27a" {...S} />
      <path d="M14 40l14 14M19 27l18 18" fill="none" stroke="#ffb3c8" strokeWidth="4" strokeLinecap="round" />
      <path d="M34 14c2 6 6 6 8 2M46 28c6-2 6-6 2-8M44 6v6M56 18h-6" fill="none" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
    </>
  ),
  cloud: <path d="M18 48a12 12 0 010-24 14 14 0 0126-4 12 12 0 012 28z" fill="#fff" {...S} />,
}

export default function Icon({ name, size = '1em', className = '', style }) {
  return (
    <svg className={`icon ${className}`} viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" style={style}>
      {ICONS[name]}
    </svg>
  )
}
