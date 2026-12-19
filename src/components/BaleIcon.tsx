'use client';

import React from 'react';

export default function BaleIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M4.5 5.2C4.5 4.2 5.4 3.5 6.4 3.7L18.8 6.3C19.6 6.5 20.2 7.2 20.2 8V15.5C20.2 17.8 18.3 19.7 16 19.7H10.2L6.6 22.1C5.8 22.6 4.7 22 4.7 21V18.6C4.6 18.1 4.5 17.6 4.5 17.1V5.2Z"
        fill="currentColor"
      />
      <circle cx="9.5" cy="11.5" r="1.25" fill="#ffffff" />
      <circle cx="14.5" cy="11.5" r="1.25" fill="#ffffff" />
      <path
        d="M9.3 14.8C10.1 15.8 11 16.3 12 16.3C13 16.3 13.9 15.8 14.7 14.8"
        stroke="#ffffff"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}