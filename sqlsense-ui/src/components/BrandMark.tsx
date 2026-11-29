interface BrandMarkProps {
  className?: string;
}

/** Flat geometric SQL table/query mark rendered in the brand ink and accent colors. */
export function BrandMark({ className = "w-6 h-6" }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="3"
        y="3.5"
        width="18"
        height="17"
        rx="3"
        stroke="#1F1B16"
        strokeWidth="1.5"
      />
      <line
        x1="3"
        y1="8.5"
        x2="21"
        y2="8.5"
        stroke="#1F1B16"
        strokeWidth="1.5"
      />
      <path
        d="M7.5 13L10.5 15.25L7.5 17.5"
        stroke="#1D4ED8"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line
        x1="12.5"
        y1="17.5"
        x2="16.5"
        y2="17.5"
        stroke="#1F1B16"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
