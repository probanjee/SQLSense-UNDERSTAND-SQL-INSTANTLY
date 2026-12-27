interface BrandMarkProps {
  className?: string;
}

/** Brand emblem matching the SQLSense <[DB]> mark with orange output bracket. */
export function BrandMark({ className = "w-7 h-5" }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 36 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Left dark bracket < */}
      <path
        d="M9.5 4.5L3 12L9.5 19.5"
        stroke="#1F1B16"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Stacked database cylinder */}
      <ellipse
        cx="18"
        cy="6.5"
        rx="5.5"
        ry="2.2"
        fill="#F4F1EA"
        stroke="#1F1B16"
        strokeWidth="1.5"
      />
      <path
        d="M12.5 6.5V17.5C12.5 18.7 15 19.7 18 19.7C21 19.7 23.5 18.7 23.5 17.5V6.5"
        stroke="#1F1B16"
        strokeWidth="1.5"
      />
      <path
        d="M12.5 10.2C12.5 11.4 15 12.4 18 12.4C21 12.4 23.5 11.4 23.5 10.2"
        stroke="#1F1B16"
        strokeWidth="1.5"
      />
      <path
        d="M12.5 13.8C12.5 15 15 16 18 16C21 16 23.5 15 23.5 13.8"
        stroke="#1F1B16"
        strokeWidth="1.5"
      />
      {/* Right orange bracket > */}
      <path
        d="M26.5 4.5L33 12L26.5 19.5"
        stroke="#FF7A00"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
