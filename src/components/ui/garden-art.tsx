/** Detalle decorativo vectorial del tema Jardín de luz; hereda su color del tema. */
export function GardenArt({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 170" fill="none" aria-hidden="true" className={`pointer-events-none ${className}`}>
      <path d="M18 140C90 126 134 150 200 140C266 130 312 132 382 142" stroke="currentColor" opacity=".2" />
      <g stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M200 140V84C200 58 222 37 249 34C252 63 232 85 200 84Z" fill="currentColor" fillOpacity=".06" />
        <path d="M200 110C171 110 150 91 148 67C174 65 199 81 200 110ZM202 82L231 53M199 108L165 83" />
        <path d="M200 140V159M200 146L182 158M200 151L217 165M182 158L173 157M217 165L226 164" opacity=".3" />
        <path d="M304 137V113C304 101 313 90 327 88C328 101 319 113 304 113ZM304 126C290 126 281 117 280 105C292 105 303 113 304 126Z" opacity=".35" />
      </g>
      <circle cx="94" cy="87" r="3" fill="currentColor" opacity=".3" />
      <circle cx="288" cy="47" r="2" fill="currentColor" opacity=".4" />
    </svg>
  );
}
