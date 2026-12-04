import React, { useEffect, useState } from 'react';
import { CalendarPlus, SlidersHorizontal, KeyRound } from 'lucide-react';
import { WeddingConfig } from '../types/wedding';
import { downloadCalendarIcs } from '../utils/calendarAndShare';
import { RevealOnScroll } from './RevealOnScroll';

interface EnvelopeHeroProps {
  config: WeddingConfig;
  guestNameFromUrl: string;
  isAdmin: boolean;
  adminLabel?: string;
  onOpenCustomizer: () => void;
  onReplayDoor: () => void;
}

interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
}

function computeCountdown(targetIso: string): CountdownParts {
  const target = new Date(targetIso).getTime();
  if (Number.isNaN(target)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: false };
  }
  const diff = target - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true };
  }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds, isPast: false };
}

export const EnvelopeHero: React.FC<EnvelopeHeroProps> = ({
  config,
  guestNameFromUrl,
  isAdmin,
  adminLabel = 'تخصيص الدعوة والنشر',
  onOpenCustomizer,
  onReplayDoor,
}) => {
  const [countdown, setCountdown] = useState<CountdownParts>(() =>
    computeCountdown(config.eventDateIso)
  );

  useEffect(() => {
    setCountdown(computeCountdown(config.eventDateIso));
    const timer = window.setInterval(() => {
      setCountdown(computeCountdown(config.eventDateIso));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [config.eventDateIso]);

  const countdownCells = [
    { label: 'يوماً', value: countdown.days },
    { label: 'ساعة', value: countdown.hours },
    { label: 'دقيقة', value: countdown.minutes },
    { label: 'ثانية', value: countdown.seconds },
  ];

  return (
    <section
      id="top"
      className="mx-auto max-w-[1360px] px-5 pt-10 pb-12 md:px-10 md:pt-16 md:pb-16"
    >
      {/* Floating Warm Ivory Invitation Card over Medical Browser Backdrop */}
      <RevealOnScroll>
        <div
          className="rounded-2xl border p-7 shadow-xl backdrop-blur-md md:p-12"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div className="mx-auto max-w-3xl text-center space-y-6">
            {/* Unboxed metadata / personal greeting */}
            <div
              className="flex flex-wrap items-center justify-center gap-2 text-xs md:text-sm font-semibold"
              style={{ color: 'var(--accent-gold-ink)' }}
            >
              {guestNameFromUrl ? (
                <>
                  <span>دعوة شخصية إلى: {guestNameFromUrl}</span>
                  <span aria-hidden="true">·</span>
                  <span>{config.city}</span>
                </>
              ) : (
                <>
                  <span>دعوة زفاف إلكترونية</span>
                  <span aria-hidden="true">·</span>
                  <span>{config.city}</span>
                  <span aria-hidden="true">·</span>
                  <span>{config.displayDateAr}</span>
                </>
              )}
            </div>

            {/* Verse */}
            <p
              className="font-display text-lg md:text-2xl leading-relaxed"
              style={{ color: 'var(--text-secondary)' }}
            >
              {config.verse}
            </p>

            {/* Couple Display Headline */}
            <h1
              className="font-display font-bold leading-[1.15] tracking-tight"
              style={{
                fontSize: 'clamp(2.75rem, 5vw, 4.5rem)',
                textWrap: 'balance',
                color: 'var(--text-primary)',
              }}
            >
              {config.groomName}{' '}
              <span
                className="font-normal mx-1.5"
                style={{ color: 'var(--accent-gold-ink)' }}
              >
                و
              </span>{' '}
              {config.brideName}
            </h1>

            {/* Lead copy */}
            <p
              className="mx-auto max-w-2xl text-base md:text-[17px] leading-[1.8]"
              style={{ color: 'var(--text-secondary)' }}
            >
              {config.invitationLead}
            </p>

            {/* Clean unboxed event details */}
            <div
              className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 border-y py-4 text-sm"
              style={{
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              <span className="font-semibold">{config.displayDateAr}</span>
              <span aria-hidden="true" style={{ color: 'var(--text-muted)' }}>
                ·
              </span>
              <span>{config.displayTimeAr}</span>
              <span aria-hidden="true" style={{ color: 'var(--text-muted)' }}>
                ·
              </span>
              <span>{config.venueName}</span>
            </div>

            {/* Action Row */}
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <a
                href="#rsvp"
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg px-6 py-3 text-sm font-semibold whitespace-nowrap shrink-0 transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: 'var(--accent-gold)',
                  color: '#142B4D',
                }}
              >
                تأكيد الحضور وإرسال التهنئة
              </a>

              <button
                type="button"
                onClick={() => downloadCalendarIcs(config)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-5 py-3 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                style={{
                  borderColor: 'var(--border-hairline)',
                  backgroundColor: 'var(--bg-card-solid)',
                  color: 'var(--text-primary)',
                }}
              >
                <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                <span>إضافة للتقويم</span>
              </button>

              <button
                type="button"
                onClick={onReplayDoor}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-4 py-3 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                style={{
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-primary)',
                }}
              >
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                <span>إعادة فتح الظرف</span>
              </button>

              {isAdmin && (
                <button
                  type="button"
                  onClick={onOpenCustomizer}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 py-3 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:underline"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                  <span>{adminLabel}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </RevealOnScroll>

      {/* Full-Width 4-Column Live Countdown Strip */}
      <RevealOnScroll delay={0.12}>
        <div
          className="mt-6 grid grid-cols-2 divide-y md:grid-cols-4 md:divide-y-0 md:divide-x md:divide-x-reverse rounded-2xl border backdrop-blur-md"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          {countdownCells.map((cell) => (
            <div
              key={cell.label}
              className="flex flex-col items-center justify-center px-4 py-5 md:py-6"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <span
                className="font-mono-num text-3xl md:text-4xl font-medium tracking-tight"
                style={{ color: 'var(--text-primary)' }}
              >
                {String(cell.value).padStart(2, '0')}
              </span>
              <span
                className="mt-1 text-xs md:text-sm"
                style={{ color: 'var(--text-muted)' }}
              >
                {countdown.isPast ? 'تم الحفل بحمد الله' : cell.label}
              </span>
            </div>
          ))}
        </div>
      </RevealOnScroll>
    </section>
  );
};
