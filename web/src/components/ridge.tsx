/** Trans-Ili Alatau silhouette: the brand's horizon, used on headers, states and fallbacks. */
export function Ridge({
  className,
  far = "#ffffff1f",
  near = "var(--background)",
}: {
  className?: string;
  far?: string;
  near?: string;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 1440 160"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        fill={far}
        d="M0 112 96 74l54 22 118-72 66 48 52-22 110 66 92-60 40 18 104-66 78 70 70-30 96 50 128-82 60 40 56-20 108 62 112-46v108H0Z"
      />
      <path
        fill={near}
        d="m0 142 128-30 74 18 132-48 90 40 76-14 118 36 142-52 96 34 84-18 120 30 138-46 104 38 138-20v50H0Z"
      />
    </svg>
  );
}
