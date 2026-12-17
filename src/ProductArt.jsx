import { useId } from 'react'

// Cute flat illustrations of each product, with a little knit-stitch texture.
export default function ProductArt({ kind, color, trim }) {
  const uid = useId().replace(/:/g, '')
  const pat = `knit-${uid}`
  const fill = `url(#${pat})`
  const outline = { stroke: 'rgba(74,51,64,.55)', strokeWidth: 3, strokeLinejoin: 'round', strokeLinecap: 'round' }

  const shapes = {
    top: (
      <>
        <path d="M62 24 Q60 66 84 78 Q100 88 116 78 Q140 66 138 24 L152 24 Q154 76 174 98 L166 162 Q100 176 34 162 L26 98 Q46 76 48 24 Z" fill={color} />
        <path d="M62 24 Q60 66 84 78 Q100 88 116 78 Q140 66 138 24 L152 24 Q154 76 174 98 L166 162 Q100 176 34 162 L26 98 Q46 76 48 24 Z" fill={fill} {...outline} />
        <path d="M34 162 Q100 176 166 162 L167 152 Q100 166 33 152 Z" fill={trim} {...outline} />
        <path d="M84 78 Q100 88 116 78" fill="none" stroke={trim} strokeWidth="6" strokeLinecap="round" />
        <circle cx="100" cy="120" r="0" />
      </>
    ),
    bralette: (
      <>
        <path d="M30 60 Q100 20 170 60 L160 74 Q140 52 118 76 Q108 118 100 128 Q92 118 82 76 Q60 52 40 74 Z" fill={color} />
        <path d="M30 60 Q100 20 170 60 L160 74 Q140 52 118 76 Q108 118 100 128 Q92 118 82 76 Q60 52 40 74 Z" fill={fill} {...outline} />
        <path d="M34 66 Q100 26 166 66" fill="none" stroke={trim} strokeWidth="6" strokeLinecap="round" />
        <path d="M40 74 Q22 120 40 150 M160 74 Q178 120 160 150" fill="none" stroke={trim} strokeWidth="4" strokeLinecap="round" />
        <circle cx="40" cy="152" r="6" fill={trim} {...outline} />
        <circle cx="160" cy="152" r="6" fill={trim} {...outline} />
      </>
    ),
    beanie: (
      <>
        <path d="M40 124 Q36 52 100 46 Q164 52 160 124 Z" fill={color} />
        <path d="M40 124 Q36 52 100 46 Q164 52 160 124 Z" fill={fill} {...outline} />
        <rect x="34" y="118" width="132" height="30" rx="15" fill={trim} {...outline} />
        <circle cx="100" cy="36" r="20" fill="#fff" {...outline} />
        <circle cx="94" cy="30" r="5" fill="#fff" opacity=".0" />
        <path d="M86 32 q4 -8 10 -4 M100 26 q6 -6 10 2 M92 42 q8 4 14 -2" fill="none" stroke="rgba(74,51,64,.35)" strokeWidth="3" strokeLinecap="round" />
      </>
    ),
    scarf: (
      <>
        <path d="M26 56 Q70 28 100 56 T176 56 L176 100 Q140 128 100 100 T26 100 Z" fill={color} />
        <path d="M26 56 Q70 28 100 56 T176 56 L176 100 Q140 128 100 100 T26 100 Z" fill={fill} {...outline} />
        <path d="M130 90 L150 90 L156 168 Q140 176 124 168 Z" fill={color} />
        <path d="M130 90 L150 90 L156 168 Q140 176 124 168 Z" fill={fill} {...outline} />
        <path d="M124 150 L156 150" stroke={trim} strokeWidth="8" strokeLinecap="round" />
        <path d="M128 168 v14 M136 172 v14 M144 172 v14 M152 168 v14" stroke={trim} strokeWidth="4" strokeLinecap="round" />
        <path d="M26 66 Q70 38 100 66 T176 66" fill="none" stroke={trim} strokeWidth="5" strokeLinecap="round" />
      </>
    ),
    tote: (
      <>
        <path d="M66 82 Q66 34 100 34 Q134 34 134 82" fill="none" stroke={trim} strokeWidth="9" strokeLinecap="round" />
        <path d="M40 78 L160 78 L170 164 Q100 176 30 164 Z" fill={color} />
        <path d="M40 78 L160 78 L170 164 Q100 176 30 164 Z" fill={fill} {...outline} />
        <path d="M100 128 C84 114 78 100 90 96 Q98 94 100 102 Q102 94 110 96 C122 100 116 114 100 128 Z" fill={trim} {...outline} />
        <path d="M38 76 L162 76" stroke={trim} strokeWidth="8" strokeLinecap="round" />
      </>
    ),
  }

  return (
    <svg viewBox="0 0 200 200" role="img" aria-label={kind} className="art">
      <defs>
        <pattern id={pat} width="12" height="14" patternUnits="userSpaceOnUse">
          <path d="M1 2 L6 12 L11 2" fill="none" stroke="rgba(74,51,64,.16)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M1 0.6 L6 10.6 L11 0.6" fill="none" stroke="rgba(255,255,255,.4)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
        </pattern>
      </defs>
      {shapes[kind]}
    </svg>
  )
}
