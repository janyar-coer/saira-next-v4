'use client';

import React, { useState } from 'react';

export default function SafeImage({
  src,
  alt,
  fallback = '/uploads/pic/hero.webp',
  className = '',
  eager = false,
}: {
  src: string;
  alt: string;
  fallback?: string;
  className?: string;
  eager?: boolean;
}) {
  const [imgSrc, setImgSrc] = useState(src || fallback);

  return (
    <img
      src={imgSrc}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : 'auto'}
      onError={() => {
        if (imgSrc !== fallback) setImgSrc(fallback);
      }}
      className={className}
    />
  );
}