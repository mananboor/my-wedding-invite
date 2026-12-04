import React from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { WeddingConfig } from '../types/wedding';

interface FooterProps {
  config: WeddingConfig;
  isAdmin: boolean;
  adminLabel?: string;
  onOpenCustomizer: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  config,
  isAdmin,
  adminLabel = 'تخصيص وتصدير لكلاودفلير',
  onOpenCustomizer,
}) => {
  return (
    <footer
      className="border-t py-10 backdrop-blur-md"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--bg-canvas) 82%, transparent)',
        borderColor: 'var(--border-canvas)',
      }}
    >
      <div className="mx-auto flex max-w-[1360px] flex-col items-start justify-between gap-6 px-5 md:flex-row md:items-center md:px-10">
        <div>
          <p
            className="font-display text-2xl font-bold"
            style={{ color: 'var(--text-on-canvas)' }}
          >
            {config.groomName} و{config.brideName}
          </p>
          <p
            className="mt-1 text-xs md:text-sm"
            style={{ color: 'var(--text-on-canvas-muted)' }}
          >
            {config.displayDateAr} · {config.venueName} · {config.city}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs md:text-sm">
          <a
            href="#story"
            className="hover:underline"
            style={{ color: 'var(--text-on-canvas-muted)' }}
          >
            العروسان والأسرتان
          </a>
          <a
            href="#venue"
            className="hover:underline"
            style={{ color: 'var(--text-on-canvas-muted)' }}
          >
            الموقع والضيافة
          </a>
          <a
            href="#rsvp"
            className="hover:underline"
            style={{ color: 'var(--text-on-canvas-muted)' }}
          >
            تأكيد الحضور
          </a>
          {isAdmin && (
            <button
              type="button"
              onClick={onOpenCustomizer}
              className="inline-flex items-center gap-1.5 font-semibold cursor-pointer hover:underline"
              style={{ color: 'var(--accent-gold)' }}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{adminLabel}</span>
            </button>
          )}
        </div>
      </div>
    </footer>
  );
};
