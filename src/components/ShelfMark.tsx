/**
 * The Raff mark: three notebooks on a shelf ("raff" is Arabic for shelf).
 * White on the brand gradient. Plain SVG with no hooks, so the OG image
 * renderer can use it too. Same drawing as brand/raff-mark.svg, cropped.
 */
export default function ShelfMark({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="245 241 600 600" aria-hidden="true">
      <rect x="300" y="390" width="120" height="340" rx="26" fill="#fff" />
      <rect x="328" y="450" width="64" height="16" rx="8" fill="#d9a3ff" />
      <rect x="328" y="480" width="40" height="16" rx="8" fill="#d9a3ff" fillOpacity="0.6" />
      <rect x="445" y="300" width="135" height="430" rx="26" fill="#fff" />
      <rect x="475" y="370" width="75" height="90" rx="14" fill="#b892ff" />
      <g transform="rotate(-16 790 730)">
        <rect x="670" y="400" width="120" height="330" rx="26" fill="#fff" fillOpacity="0.92" />
        <rect x="698" y="460" width="64" height="16" rx="8" fill="#8fb0ff" />
      </g>
      <rect x="250" y="722" width="590" height="60" rx="30" fill="#fff" />
    </svg>
  );
}
