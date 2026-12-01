import React, { useState } from 'react';
import { Copy, Check, MapPin, ExternalLink } from 'lucide-react';
import { WeddingConfig } from '../types/wedding';
import { RevealOnScroll } from './RevealOnScroll';

interface VenueSectionProps {
  config: WeddingConfig;
}

export const VenueSection: React.FC<VenueSectionProps> = ({ config }) => {
  const [copied, setCopied] = useState(false);

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(
        `${config.venueName} — ${config.venueAddress}`
      );
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback ignored if clipboard permission unavailable
    }
  };

  return (
    <section
      id="venue"
      className="mx-auto max-w-[1360px] px-5 py-10 md:px-10 md:py-16"
    >
      <RevealOnScroll>
        <div
          className="rounded-2xl border p-7 backdrop-blur-md md:p-12"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p
                className="text-xs md:text-sm font-semibold"
                style={{ color: 'var(--accent-gold-ink)' }}
              >
                الموقع والضيافة · {config.city}
              </p>
              <h2
                className="font-display mt-2 text-3xl md:text-4xl font-bold"
                style={{ textWrap: 'balance', color: 'var(--text-primary)' }}
              >
                {config.venueName}
              </h2>
              <p
                className="mt-2 text-sm md:text-base"
                style={{ color: 'var(--text-secondary)' }}
              >
                {config.venueAddress}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleCopyAddress}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                style={{
                  borderColor: 'var(--border-hairline)',
                  backgroundColor: 'var(--bg-card-solid)',
                  color: 'var(--text-primary)',
                }}
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>تم نسخ العنوان</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>نسخ العنوان</span>
                  </>
                )}
              </button>

              <a
                href={config.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: 'var(--accent-gold)',
                  color: '#142B4D',
                }}
              >
                <MapPin className="h-4 w-4" aria-hidden="true" />
                <span>فتح الموقع في الخرائط</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </RevealOnScroll>
    </section>
  );
};
