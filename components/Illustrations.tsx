export function FirstAidKit({ size = 56 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect x="22" y="10" width="20" height="10" rx="4" fill="none" stroke="#8fb8cc" strokeWidth="4" />
      <rect x="6" y="18" width="52" height="38" rx="10" fill="#ffe3e8" stroke="#ff8fa3" strokeWidth="3" />
      <rect x="27" y="26" width="10" height="22" rx="2" fill="#ff6b81" />
      <rect x="21" y="32" width="22" height="10" rx="2" fill="#ff6b81" />
    </svg>
  );
}

export function Bandage({ size = 48 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <g transform="rotate(-35 32 32)">
        <rect x="4" y="22" width="56" height="20" rx="10" fill="#ffe0b8" stroke="#f2b880" strokeWidth="2.5" />
        <rect x="22" y="22" width="20" height="20" fill="#fff3e2" />
        <circle cx="28" cy="29" r="1.6" fill="#f2b880" />
        <circle cx="36" cy="29" r="1.6" fill="#f2b880" />
        <circle cx="28" cy="35" r="1.6" fill="#f2b880" />
        <circle cx="36" cy="35" r="1.6" fill="#f2b880" />
      </g>
    </svg>
  );
}

export function Stethoscope({ size = 48 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <path d="M16 8 v16 a12 12 0 0 0 24 0 v-16" fill="none" stroke="#7ab3e0" strokeWidth="4" strokeLinecap="round" />
      <path d="M28 36 v8 a10 10 0 0 0 20 0 v-6" fill="none" stroke="#7ab3e0" strokeWidth="4" strokeLinecap="round" />
      <circle cx="48" cy="34" r="7" fill="#d9ecfa" stroke="#7ab3e0" strokeWidth="4" />
      <circle cx="16" cy="8" r="3" fill="#7ab3e0" />
      <circle cx="40" cy="8" r="3" fill="#7ab3e0" />
    </svg>
  );
}

export function Heart({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <path d="M32 56 L10 34 a12 12 0 0 1 22 -16 a12 12 0 0 1 22 16 z" fill="#ffc2cd" stroke="#ff8fa3" strokeWidth="3" />
      <polyline points="14,34 24,34 28,26 34,42 38,34 50,34" fill="none" stroke="#ff6b81" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function WaterDrop({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <path d="M32 6 C 20 24 14 32 14 40 a18 18 0 0 0 36 0 c0 -8 -6 -16 -18 -34z" fill="#d9ecfa" stroke="#7ab3e0" strokeWidth="3" />
      <circle cx="26" cy="40" r="2.5" fill="#1f3b4d" />
      <circle cx="38" cy="40" r="2.5" fill="#1f3b4d" />
      <path d="M27 47 q5 4 10 0" stroke="#1f3b4d" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </svg>
  );
}
