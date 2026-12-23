import { useId } from "react";

/** The Melodyn mark: a record with an M on it. The record turns while a song plays; the M stays still. */
export function Logo({ size = 36, tile = false }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg className="mark" width={size} height={size} viewBox="0 0 512 512" aria-hidden focusable="false">
      <defs>
        <linearGradient id={`m${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff8a54" />
          <stop offset=".55" stopColor="#ff5f7e" />
          <stop offset="1" stopColor="#8f6bf0" />
        </linearGradient>
        <linearGradient id={`b${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2a1f48" />
          <stop offset="1" stopColor="#0b0a12" />
        </linearGradient>
      </defs>
      {tile && <rect width="512" height="512" rx="112" fill={`url(#b${id})`} />}
      <g className="mark-record">
        <circle cx="256" cy="256" r="190" fill="#0f0d19" stroke="#fff" strokeOpacity=".14" strokeWidth="6" />
        <circle cx="256" cy="256" r="160" fill="none" stroke="#fff" strokeOpacity=".08" strokeWidth="4" />
        <circle cx="256" cy="256" r="132" fill="none" stroke="#fff" strokeOpacity=".07" strokeWidth="4" />
        <path d="M96 256a160 160 0 0 1 160-160M416 256a160 160 0 0 1-160 160" fill="none" stroke="#fff" strokeOpacity=".2" strokeWidth="7" strokeLinecap="round" />
      </g>
      <path d="M168 334V182l88 106 88-106v152" fill="none" stroke={`url(#m${id})`} strokeWidth="56" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
