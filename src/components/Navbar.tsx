import React from 'react';
import { WeddingConfig } from '../types/wedding';

interface NavbarProps {
  config: WeddingConfig;
}

export const Navbar: React.FC<NavbarProps> = ({ config }) => {
  return (
    <header
      className="sticky top-0 z-40 border-b backdrop-blur-md transition-colors duration-200"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--bg-canvas) 84%, transparent)',
        borderColor: 'var(--border-canvas)',
      }}
    >
      <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-8 px-5 md:px-10">
        {/* Zone 1: Single-element Brand Wordmark */}
        <a
          href="#top"
          className="font-display text-2xl font-bold tracking-tight whitespace-nowrap shrink-0 transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-4"
          style={{ color: 'var(--text-on-canvas)' }}
        >
          {config.groomName} و{config.brideName}
        </a>

        {/* Zone 2: Concise single-line text links */}
        <nav
          aria-label="التنقل الرئيسي"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
          style={{ color: 'var(--text-on-canvas-muted)' }}
        >
          <a
            href="#story"
            className="whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-current transition-colors"
          >
            العروسان والأسرتان
          </a>
          <a
            href="#venue"
            className="whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-current transition-colors"
          >
            الموقع والضيافة
          </a>
          <a
            href="#rsvp"
            className="whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-current transition-colors"
          >
            تأكيد الحضور
          </a>
          <a
            href="#guestbook"
            className="whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-current transition-colors"
          >
            سجل التهاني
          </a>
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          <a
            href="#rsvp"
            className="inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-xs md:text-sm font-semibold whitespace-nowrap shrink-0 transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{
              backgroundColor: 'var(--accent-gold)',
              color: '#142B4D',
            }}
          >
            تأكيد الحضور
          </a>
        </div>
      </div>
    </header>
  );
};
