interface BayanLogoProps {
  size?: number;
  className?: string;
  /** Gold color – defaults to Premium Gold #D8B66C */
  color?: string;
}

/**
 * Faithful SVG recreation of the Bayan Education / 百言教育 emblem.
 *
 * The original consists of:
 *   1. An open book with a square outer frame, two pages spreading up and
 *      outward, meeting at a sharp V-point at the bottom.
 *   2. A crescent moon centred above the book.
 *   3. A calligraphic Arabic swirl/flourish inside the book body.
 *
 * All elements are rendered in Premium Gold (#D8B66C) on a transparent
 * background so they can be placed on any dark surface.
 */
export function BayanLogo({ size = 80, className = '', color = '#D8B66C' }: BayanLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="百言教育 Bayan Education emblem"
    >
      {/* ─── Open Book ───────────────────────────────────────────────────── */}
      {/*
        The book looks like a square/shield:
        - Square outer frame, slightly inset from the SVG edges
        - Top-left and top-right corners open outward like book pages
        - Bottom meets in a sharp V-point
      */}

      {/* Book outline – left page */}
      <path
        d="M50 82 L14 65 L14 28 Q14 24 18 24 L50 24 Z"
        fill="none"
        stroke={color}
        strokeWidth="3.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {/* Book outline – right page */}
      <path
        d="M50 82 L86 65 L86 28 Q86 24 82 24 L50 24 Z"
        fill="none"
        stroke={color}
        strokeWidth="3.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {/* Book spine (center vertical line) */}
      <line
        x1="50" y1="24"
        x2="50" y2="82"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.5"
      />

      {/* Top horizontal bar of the book (open pages) */}
      <path
        d="M14 28 Q14 20 24 20 L50 22 L76 20 Q86 20 86 28"
        fill="none"
        stroke={color}
        strokeWidth="3.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {/* ─── Arabic Calligraphic Swirl (inside book) ─────────────────────── */}
      {/*
        The swirl looks like an S-shaped Arabic calligraphic stroke
        with a curl at top and curl at bottom – suggestive of "بيان"
        or decorative kufic style letterform.
      */}
      {/* Upper curl */}
      <path
        d="M50 36 C44 36, 38 40, 40 47 C42 53, 50 52, 56 50 C62 48, 64 54, 60 60 C56 66, 46 66, 44 70"
        fill="none"
        stroke={color}
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Upper dot of the swirl */}
      <circle cx="52" cy="34" r="2.2" fill={color} />
      {/* Lower dot */}
      <circle cx="44" cy="72" r="1.8" fill={color} />

      {/* ─── Crescent Moon (above book) ──────────────────────────────────── */}
      {/*
        Crescent: outer circle minus an offset inner circle,
        opening toward the right (classic Islamic crescent).
      */}
      <path
        d="M50 6
           C45 6, 41 10, 41 15
           C41 20, 45 24, 50 24
           C46 23, 43 20, 44 15
           C45 10, 48 7, 50 6 Z"
        fill={color}
      />
      {/* Right tip of crescent */}
      <path
        d="M50 6 C55 6, 59 10, 59 15 C59 20, 55 24, 50 24
           C53 22, 55 19, 55 15 C55 11, 53 7, 50 6 Z"
        fill={color}
        opacity="0"
      />
      {/* Better crescent using two circles approach */}
      <circle cx="50" cy="15" r="8.5" fill={color} />
      <circle cx="54" cy="13" r="6.8" fill="#111315" />
    </svg>
  );
}
