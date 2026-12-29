import './Brand.css'

/**
 * The logo. The P is an open book: its stem is the left page and its bowl the right one. The t is cut at the slope of the
 * pages. `docs/logo/pagtuon-logo-sprite.svg` shows every version, and `public/favicon.svg` is the small one.
 */
export function Brand({ layout = 'row' }: { layout?: 'row' | 'stacked' }) {
  return (
    <span className={layout === 'stacked' ? 'brand brand-stacked' : 'brand'}>
      <svg className="brand-mark" viewBox="8 3 51 58" fill="currentColor" aria-hidden="true">
        <path
          fillRule="evenodd"
          d="M8 3L25 9.4V61L8 54.6ZM29 9.4L43.5 4C52 .9 59 6 59 14.5V24.5C59 31.5 55 37 48.5 39.4L29 46.7ZM38.9 14.8L51.5 25.5L38.9 36.2L35.1 31.8L42.5 25.5L35.1 19.2Z"
        />
      </svg>
      <svg className="brand-word" viewBox="0 22 366 103" role="img" aria-label="Pagtuon">
        <path
          fill="currentColor"
          d="M170 36L183 31V41H170ZM163 50H196V61.7H163Z"
        />
        <path
          fill="none"
          stroke="currentColor"
          strokeWidth="13"
          d="M6.5 100L6.5 34.5L27.5 34.5A12 12 0 0 1 39.5 46.5L39.5 57.81A12 12 0 0 1 27.5 69.81L6.5 69.81M94.5 100L94.5 56.5L70.5 56.5A12 12 0 0 0 58.5 68.5L58.5 81.5A12 12 0 0 0 70.5 93.5L94.5 93.5M151.5 93.5L127.5 93.5A12 12 0 0 1 115.5 81.5L115.5 68.5A12 12 0 0 1 127.5 56.5L151.5 56.5L151.5 106.5A12 12 0 0 1 139.5 118.5L117 118.5M176.5 40L176.5 81.5A12 12 0 0 0 188.5 93.5L196 93.5M209.5 50L209.5 81.5A12 12 0 0 0 221.5 93.5L245.5 93.5M245.5 50L245.5 100M266.5 68.5A12 12 0 0 1 278.5 56.5L290.5 56.5A12 12 0 0 1 302.5 68.5L302.5 81.5A12 12 0 0 1 290.5 93.5L278.5 93.5A12 12 0 0 1 266.5 81.5ZM323.5 100L323.5 56.5L347.5 56.5A12 12 0 0 1 359.5 68.5L359.5 100"
        />
      </svg>
    </span>
  )
}
