export function CardCrosshairs() {
  const base =
    "pointer-events-none absolute z-10 select-none font-mono-tech text-[11px] font-light leading-none text-[#A1A1AA]";

  return (
    <>
      <span aria-hidden="true" className={`${base} -left-[3.5px] -top-[5.5px]`}>
        +
      </span>
      <span aria-hidden="true" className={`${base} -right-[3.5px] -top-[5.5px]`}>
        +
      </span>
      <span aria-hidden="true" className={`${base} -bottom-[5.5px] -left-[3.5px]`}>
        +
      </span>
      <span aria-hidden="true" className={`${base} -bottom-[5.5px] -right-[3.5px]`}>
        +
      </span>
    </>
  );
}
