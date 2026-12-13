import React from 'react';

interface BrandLogoProps {
  className?: string;
}

/**
 * YallaDawry kinetic "YD" vector emblem.
 * Uses CSS theme tokens so it adapts crisply to both Dark (Volt Lime + Chalk)
 * and Light (Deep Lime + Slate) themes.
 */
export function BrandLogo({ className = 'h-8 w-auto' }: BrandLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 256 168"
      aria-hidden="true"
      className={className}
    >
      {/* Volt Lime Kinetic Y (left chevron + clean slanted right arm) */}
      <path d="M10 10 H46 L94 94 L62 158 H26 L58 94 Z" fill="var(--accent-volt)" />
      <path d="M108 10 H144 L110 82 L89 50 Z" fill="var(--accent-volt)" />

      {/* Chalk White Angular D */}
      <path
        fillRule="evenodd"
        d="M158 10 H212 L250 66 L244 100 L206 146 L168 158 H84 Z M166 36 L124 132 H167 L194 122 L219 88 L221 70 L198 36 Z"
        fill="var(--ink-primary)"
      />
    </svg>
  );
}
