import React, { useEffect, useState } from 'react';
import { Heart } from 'lucide-react';
import { MEDICAL_BG_SECONDARY } from '../data/defaultWedding';
import { EventTemplatePreset, WeddingConfig } from '../types/wedding';
import { RevealOnScroll } from './RevealOnScroll';

interface InvitationStoryAndTimelineProps {
  config: WeddingConfig;
  template?: EventTemplatePreset;
  customStoryImgUrl?: string | null;
}

export const InvitationStoryAndTimeline: React.FC<
  InvitationStoryAndTimelineProps
> = ({ config, template = 'medical', customStoryImgUrl }) => {
  const [imageError, setImageError] = useState(false);

  const activePhotoSrc =
    customStoryImgUrl || (template === 'medical' ? MEDICAL_BG_SECONDARY : '');

  useEffect(() => {
    setImageError(false);
  }, [activePhotoSrc]);

  return (
    <section
      id="story"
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
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
            <div className="lg:col-span-5">
              <div
                className="aspect-[4/3] w-full overflow-hidden rounded-2xl border"
                style={{
                  borderColor: 'var(--border-hairline)',
                  backgroundColor: 'var(--bg-surface)',
                }}
              >
                {activePhotoSrc && !imageError ? (
                  <img
                    src={activePhotoSrc}
                    alt={`تفاصيل زفاف ${config.groomName} و${config.brideName}`}
                    referrerPolicy="no-referrer"
                    onError={() => setImageError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div
                    className="flex h-full w-full flex-col items-center justify-center p-8 text-center"
                    style={{
                      background:
                        'radial-gradient(circle at 50% 35%, color-mix(in srgb, var(--accent-gold) 18%, transparent), transparent 68%)',
                    }}
                  >
                    <Heart
                      className="h-9 w-9 mb-3"
                      style={{ color: 'var(--accent-gold-ink)' }}
                    />
                    <span
                      className="font-display text-3xl font-bold"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {config.monogram}
                    </span>
                    <span
                      className="mt-2 text-xs font-medium"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {config.groomName} و{config.brideName}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-7 space-y-8">
              <RevealOnScroll delay={0.08}>
                <p
                  className="text-xs md:text-sm font-semibold"
                  style={{ color: 'var(--accent-gold-ink)' }}
                >
                  بسم الله الرحمن الرحيم · العروسان والأسرتان
                </p>
                <h2
                  className="font-display mt-3 text-3xl md:text-4xl font-bold leading-snug"
                  style={{ textWrap: 'balance', color: 'var(--text-primary)' }}
                >
                  تتشرف {config.groomFamily} و{config.brideFamily} بدعوتكم
                  لمشاركتنا فرحة الزفاف
                </h2>
                <p
                  className="mt-4 max-w-2xl text-base leading-[1.8]"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  إن حضوركم وتشريفكم هو أجمل ما يضيء ليلتنا ويكمل بهجتها. يسعدنا
                  اجتماع الأحبة والأهل وزملاء المهنة في أمسية هادئة نحتفي فيها
                  ببداية فصل جديد من الحياة يجمع بين{' '}
                  <strong style={{ color: 'var(--text-primary)' }}>
                    {config.groomName}
                  </strong>{' '}
                  و{' '}
                  <strong style={{ color: 'var(--text-primary)' }}>
                    {config.brideName}
                  </strong>
                  .
                </p>
              </RevealOnScroll>

              {/* Two-column Doctor Couple & Families Callout */}
              <RevealOnScroll delay={0.16}>
                <div
                  className="grid grid-cols-1 gap-6 border-t pt-6 sm:grid-cols-2"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <div>
                    <p
                      className="text-xs"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      العريس
                    </p>
                    <p
                      className="font-display mt-1 text-2xl font-bold"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {config.groomName}
                    </p>
                    <p
                      className="mt-0.5 text-sm"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {config.groomFamily}
                    </p>
                  </div>
                  <div>
                    <p
                      className="text-xs"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      العروسة
                    </p>
                    <p
                      className="font-display mt-1 text-2xl font-bold"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {config.brideName}
                    </p>
                    <p
                      className="mt-0.5 text-sm"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {config.brideFamily}
                    </p>
                  </div>
                </div>
              </RevealOnScroll>
            </div>
          </div>
        </div>
      </RevealOnScroll>
    </section>
  );
};
