import React from 'react';

export default function BrandLogo({ variant = 'navbar' }) {
  const isHero = variant === 'hero';

  return (
    <span className={`brand-lockup ${isHero ? 'brand-lockup-hero' : 'brand-lockup-navbar'}`}>
      <svg
        className="brand-logo-svg"
        viewBox="0 0 64 54"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* Minimalist hand pinching the hanger hook */}
        <path
          d="M41.5 6.5C37.8 9.8 33.4 11.2 27.6 11.5C24.5 11.6 21.8 11.3 20.4 12C19.3 12.5 19.6 13.9 21 14.1C23.5 14.4 26.4 14.2 28.4 14"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M26.2 14.2C23.3 15.2 20.3 16 18.7 16.9C17.6 17.5 18.2 18.9 19.7 18.7C22 18.4 24.7 17.5 27 16.6"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M29.4 16.5C26.9 17.9 25.4 19.8 25.5 21.6C25.6 22.9 27 23.1 27.9 21.9C28.8 20.6 30.2 18.8 32 18.8C34.3 18.8 35.6 20.8 34.4 23.1C36.6 22.6 38.7 20.5 40.7 17.6C42.3 15.3 44.1 13.1 46.6 11.4"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Hanger hook */}
        <path
          d="M29.1 21.4C29.1 18.8 34.9 18.8 34.9 21.8C34.9 23.7 32 24.4 32 26.5V28.6"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Hanger outer silhouette */}
        <path
          d="M32 28.6C28.6 28.6 26.1 31.1 22.6 33.8L8.9 43.9C7.4 45 8.2 47.4 10 47.4H54C55.8 47.4 56.6 45 55.1 43.9L41.4 33.8C37.9 31.1 35.4 28.6 32 28.6Z"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Hanger inner cut */}
        <path
          d="M32 33.6L16.2 44.3H47.8L32 33.6Z"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <span className="brand-text-group">
        <span className="brand-title-text">TanganKedua</span>
        <span className="brand-subtext">THRIFT • ONE-OF-ONE</span>
      </span>
    </span>
  );
}
