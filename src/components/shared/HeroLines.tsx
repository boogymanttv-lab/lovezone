/** Две декоративни линии със символите ♂ и ♀ (като на кутията) — само в началото на началната страница. */
export function HeroLines() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 hidden h-[760px] overflow-hidden md:block">
      <svg
        width="1440"
        height="760"
        viewBox="0 0 1440 760"
        className="absolute left-1/2 top-0 -translate-x-1/2 overflow-visible"
        fill="none"
        stroke="#fff"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.95"
      >
        {/* дясна линия: от ♂ до цената, нагоре в десния ъгъл, с примка */}
        <path d="M1141 357 C1210 358 1275 356 1322 348 C1392 336 1412 300 1390 272 C1368 246 1328 270 1342 304 C1354 334 1412 300 1452 230 C1482 180 1502 100 1562 40" />
        <g transform="translate(1130 357)">
          <circle cx="0" cy="0" r="11" fill="#08050f" />
          <path d="M-9 -4 H-26 M-17 -12 L-26 -4 L-17 4" />
        </g>
        {/* лява линия: от левия ръб през примка под галерията до ♀ */}
        <path d="M-400 655 C-200 655 -60 655 40 663 C110 669 170 655 165 635 C160 613 118 625 120 653 C122 685 190 705 290 705 C420 705 520 670 640 680 C670 683 690 687 700 692" />
        <g transform="translate(711 692)">
          <circle cx="0" cy="0" r="11" fill="#08050f" />
          <path d="M11 0 H34 M26 -8 V8" />
        </g>
      </svg>
    </div>
  );
}
