/** The room protocol uses ordinary emoji. Keep their shapes legible and
 * consistent on phones with different system emoji sets. */
export const reactions = ["❤️", "😂", "😘", "👏", "🥺"] as const;
export function Reaction({ value }: { value: string }) {
  const heart =
    "M12 20.2C7.5 17 2 13.4 2 7.9A5.2 5.2 0 0 1 12 5.6A5.2 5.2 0 0 1 22 7.9c0 5.5-5.5 9.1-10 12.3Z";
  return (
    <svg
      class="reaction-art"
      viewBox="0 0 26 26"
      width="25"
      height="25"
      fill="none"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {value === "❤️" ? (
        <g transform="translate(1 1.7)">
          <path d={heart} fill="#e4867f" stroke="#b95c59" />
          <path d="M5.4 8q.4-2 2.5-2" stroke="#ffe6d6" strokeWidth="1.9" />
        </g>
      ) : value === "👏" ? (
        <g stroke="#98683c">
          <path
            d="m11 10 .1-5a1.4 1.4 0 0 1 2.8 0v10l-2 5-6-2-2-5Z"
            fill="#f7d99c"
            transform="rotate(-35 10 14)"
          />
          <path
            d="M8.4 16 6 13.4c-1.2-1.2-3.1-.2-2.3 1.5l3.6 5.4c2.1 3 5.5 4.3 9 2.9 2-.9 3.2-2.9 3.4-5.5l.3-6c.1-1.8-2.6-2-2.7-.2l-.4 3.2.2-6.9c.1-1.8-2.7-1.9-2.8-.1l-.3 6-.3-7.6c-.1-1.8-2.9-1.8-2.8.2l.3 7.6-.9-5.8c-.3-1.8-3-1.3-2.8.4Z"
            fill="#f6c785"
          />
          <path d="m17 3 1-1m2 3 2.5-1m-1 4h2" stroke="#b38143" />
        </g>
      ) : (
        <g stroke="#875b39">
          <circle cx="13" cy="13" r="10.35" fill="#f6d491" stroke="#bb8649" />
          <path d="M6.3 13.9h1.2m11 0h1.2" stroke="#e49a75" strokeWidth="2.6" />
          {value === "😂" ? (
            <>
              <path d="M6.5 11q2.1-3.4 4.1-.2m4.6 0q2.1-3.4 4.3.2" />
              <path
                d="M8.3 14.8q4.6 1 9.4 0c-.4 6.2-8.6 6.2-9.4 0Z"
                fill="#a95548"
              />
              <path
                d="M5.5 12q-6 1.6-3.5 4.2t3.5-4.2ZM20.5 12q6 1.6 3.5 4.2t-3.5-4.2Z"
                fill="#a0c9d4"
                stroke="#5c8799"
              />
            </>
          ) : value === "😘" ? (
            <>
              <ellipse cx="9.1" cy="10.5" rx="1.1" ry="1.6" fill="#624a3c" />
              <path d="m18.4 9.1-2.9 1.6 2.8.8m-6.7 2.7q4.7-1.2 1.2 1.5 3.4 1.1.1 2.4" />
              <path
                d={heart}
                transform="translate(14.5 15) scale(.47)"
                fill="#e4867f"
                stroke="#ac514a"
                strokeWidth="2.35"
              />
            </>
          ) : (
            <>
              <path d="M6.3 8.1q2.6.1 3.4-1.9m6.6 0q.8 2.1 3.4 1.9m-8.5 9.6q1.8-2.5 3.6 0" />
              {[9, 17].map((x) => (
                <g>
                  <circle
                    cx={x}
                    cy="12.1"
                    r="2.45"
                    fill="#495560"
                    stroke="#495560"
                  />
                  <circle
                    cx={x - 0.75}
                    cy="11.4"
                    r="1.05"
                    fill="#fff"
                    stroke="none"
                  />
                </g>
              ))}
            </>
          )}
        </g>
      )}
    </svg>
  );
}
