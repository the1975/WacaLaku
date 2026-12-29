function CrossSvg({ className }: { className: string }) {
  return (
    <svg
      width="9"
      height="9"
      viewBox="0 0 9 9"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none absolute z-10 text-[#A1A1AA] ${className}`}
    >
      <path d="M4.5 0V9M0 4.5H9" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

export function CardCrosshairs() {
  return (
    <>
      <CrossSvg className="left-0 top-0 -translate-x-1/2 -translate-y-1/2" />
      <CrossSvg className="right-0 top-0 translate-x-1/2 -translate-y-1/2" />
      <CrossSvg className="bottom-0 left-0 -translate-x-1/2 translate-y-1/2" />
      <CrossSvg className="bottom-0 right-0 translate-x-1/2 translate-y-1/2" />
    </>
  );
}
