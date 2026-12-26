export function Pantry({ id, label }: { id: string; label: string }) {
  const k = id.replace(/\d$/, "");
  const art: Record<string, any> = {
    tomato: (
      <>
        <circle cx="20" cy="22" r="16" fill="#ed5940" />
        <path
          d="M19 3L22 9L32 7L24 13L25 17L18 12L11 15L14 10L8 7L17 8Z"
          fill="#68ac46"
        />
        <path d="M10 22L13 18" stroke="white" fill="none" />
      </>
    ),
    lettuce: (
      <>
        <path
          d="M5 29Q-1 20 5 13Q4 6 12 8Q18-2 26 7Q39 4 36 18Q44 36 21 37Q10 38 5 29"
          fill="#a1cd5c"
        />
        <path
          d="M20 35L13 12M18 27L28 14M17 26L9 23"
          fill="none"
          stroke="#3b7733"
        />
      </>
    ),
    meat: (
      <>
        <path
          d="M3 27Q3 12 22 5Q38 2 37 17Q35 28 26 34Q6 40 3 27Z"
          fill="#f98d8a"
        />
        <ellipse cx="25" cy="15" rx="6" ry="5" fill="#fff6db" />
        <path d="M8 29L16 32" stroke="#ffebcf" />
      </>
    ),
    bread: (
      <>
        <path d="M6 19Q-5 4 20 3Q42 4 34 19V34H6Z" fill="#ffba54" />
        <path
          d="M11 18Q6 9 20 9Q33 9 29 18V29H11Z"
          fill="#ffebbd"
          stroke="none"
        />
      </>
    ),
    pan: (
      <>
        <circle cx="16" cy="24" r="13" fill="#5b6272" />
        <path d="M25 15L36 4" stroke-width="6" />
        <circle cx="16" cy="24" r="7" fill="#fff3d8" />
        <circle cx="17" cy="24" r="4" fill="#f6b932" stroke="none" />
      </>
    ),
    plate: (
      <>
        <ellipse cx="20" cy="20" rx="18" ry="14" fill="white" />
        <ellipse
          cx="20"
          cy="20"
          rx="12"
          ry="9"
          fill="#b1d9e2"
          stroke="#5e959c"
        />
      </>
    ),
    board: (
      <>
        <rect x="3" y="8" width="34" height="26" rx="7" fill="#dda768" />
        <path d="M8 24L26 8L32 13L14 29Z" fill="#e9f4ff" />
        <path d="M28 9L35 3" stroke-width="5" />
      </>
    ),
    serve: (
      <>
        <path d="M5 27Q7 9 20 9Q34 9 35 27ZM2 31H38V35H2Z" fill="#ffca52" />
        <path d="M16 5H24M20 5V9" />
      </>
    ),
    trash: (
      <>
        <path d="M6 12H34L31 36H9ZM3 5H37V11H3Z" fill="#8eb3a7" />
        <path d="M16 17V31M24 17V31" />
      </>
    ),
  };
  return art[k] ? (
    <svg
      viewBox="0 0 40 40"
      aria-label={label}
      role="img"
      stroke="#4b2e2c"
      stroke-linejoin="round"
      strokeWidth="2.5"
      stroke-linecap="round"
    >
      {art[k]}
    </svg>
  ) : (
    <>{label}</>
  );
}
