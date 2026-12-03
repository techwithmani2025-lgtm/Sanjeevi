type Mood = "happy" | "wave" | "think" | "sorry";

export default function Robot({ mood = "happy", size = 120 }: { mood?: Mood; size?: number }) {
  const eyes =
    mood === "happy" || mood === "wave" ? (
      <>
        <path d="M44 62 q6 -7 12 0" stroke="#1f3b4d" strokeWidth="4" fill="none" strokeLinecap="round" />
        <path d="M64 62 q6 -7 12 0" stroke="#1f3b4d" strokeWidth="4" fill="none" strokeLinecap="round" />
      </>
    ) : mood === "sorry" ? (
      <>
        <path d="M44 60 q6 6 12 0" stroke="#1f3b4d" strokeWidth="4" fill="none" strokeLinecap="round" />
        <path d="M64 60 q6 6 12 0" stroke="#1f3b4d" strokeWidth="4" fill="none" strokeLinecap="round" />
      </>
    ) : (
      <>
        <circle cx="50" cy="60" r="5" fill="#1f3b4d" />
        <circle cx="70" cy="58" r="5" fill="#1f3b4d" />
        <circle cx="52" cy="58" r="1.6" fill="#fff" />
        <circle cx="72" cy="56" r="1.6" fill="#fff" />
      </>
    );

  const mouth =
    mood === "sorry" ? (
      <path d="M52 80 q8 -5 16 0" stroke="#1f3b4d" strokeWidth="3.5" fill="none" strokeLinecap="round" />
    ) : mood === "think" ? (
      <path d="M53 79 h14" stroke="#1f3b4d" strokeWidth="3.5" strokeLinecap="round" />
    ) : (
      <path d="M50 76 q10 10 20 0" stroke="#1f3b4d" strokeWidth="3.5" fill="#ff8fa3" strokeLinecap="round" />
    );

  return (
    <svg
      className={`robot robot-${mood}`}
      width={size}
      height={size}
      viewBox="0 0 120 140"
      role="img"
      aria-label="Sanju the health robot"
    >
      {/* antenna */}
      <line x1="60" y1="22" x2="60" y2="34" stroke="#8fb8cc" strokeWidth="4" strokeLinecap="round" />
      <circle className="robot-bulb" cx="60" cy="18" r="6" fill="#ff6b81" />
      {/* ears */}
      <rect x="18" y="52" width="10" height="22" rx="5" fill="#9ad8c9" />
      <rect x="92" y="52" width="10" height="22" rx="5" fill="#9ad8c9" />
      {/* head */}
      <rect x="26" y="34" width="68" height="60" rx="22" fill="#e8f7f3" stroke="#9ad8c9" strokeWidth="4" />
      <rect x="34" y="44" width="52" height="42" rx="16" fill="#ffffff" />
      {eyes}
      {mouth}
      <circle cx="40" cy="74" r="4" fill="#ffc2cd" opacity="0.8" />
      <circle cx="80" cy="74" r="4" fill="#ffc2cd" opacity="0.8" />
      {/* body */}
      <rect x="36" y="98" width="48" height="36" rx="14" fill="#e8f7f3" stroke="#9ad8c9" strokeWidth="4" />
      {/* heart on chest */}
      <path
        className="robot-heart"
        d="M60 124 l-9 -9 a5.5 5.5 0 0 1 9 -6 a5.5 5.5 0 0 1 9 6 z"
        fill="#ff6b81"
      />
      {/* arms */}
      <rect x="22" y="102" width="12" height="24" rx="6" fill="#9ad8c9" />
      <g className={mood === "wave" ? "robot-wave-arm" : ""} style={{ transformOrigin: "92px 104px" }}>
        <rect x="86" y="102" width="12" height="24" rx="6" fill="#9ad8c9" />
      </g>
    </svg>
  );
}
