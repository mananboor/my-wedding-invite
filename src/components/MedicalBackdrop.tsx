import React, { useEffect, useState } from 'react';
import {
  MEDICAL_BG_MAIN,
  MEDICAL_BG_SECONDARY,
} from '../data/defaultWedding';
import { EventTemplatePreset } from '../types/wedding';

interface MedicalBackdropProps {
  template?: EventTemplatePreset;
  customBgUrl?: string | null;
}

const TEMPLATE_GRADIENTS: Record<Exclude<EventTemplatePreset, 'medical'>, string> = {
  classic:
    'radial-gradient(circle at 20% 20%, rgba(242, 178, 4, 0.24), transparent 48%), radial-gradient(circle at 82% 76%, rgba(113, 159, 232, 0.22), transparent 52%), linear-gradient(155deg, #132C54 0%, #254F8C 48%, #102444 100%)',
  emerald:
    'radial-gradient(circle at 22% 18%, rgba(229, 184, 66, 0.26), transparent 50%), radial-gradient(circle at 80% 80%, rgba(45, 138, 108, 0.28), transparent 52%), linear-gradient(155deg, #09261E 0%, #114738 48%, #071E18 100%)',
  obsidian_rose:
    'radial-gradient(circle at 22% 20%, rgba(227, 167, 152, 0.22), transparent 46%), radial-gradient(circle at 80% 78%, rgba(242, 178, 4, 0.18), transparent 52%), linear-gradient(155deg, #090F1A 0%, #152238 50%, #0A111D 100%)',
};

export const MedicalBackdrop: React.FC<MedicalBackdropProps> = ({
  template = 'medical',
  customBgUrl,
}) => {
  const [scrollRatio, setScrollRatio] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setScrollRatio(0);
        return;
      }
      const progress = Math.min(1, Math.max(0, window.scrollY / docHeight));
      setScrollRatio(progress);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const secondaryOpacity = Math.min(1, Math.max(0, (scrollRatio - 0.18) * 1.45));

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
    >
      {customBgUrl ? (
        <img
          src={customBgUrl}
          alt=""
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center scale-[1.03]"
        />
      ) : template === 'medical' ? (
        <>
          <img
            src={MEDICAL_BG_MAIN}
            alt=""
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover object-center scale-[1.03]"
          />
          <img
            src={MEDICAL_BG_SECONDARY}
            alt=""
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover object-center scale-[1.03] transition-opacity duration-300"
            style={{ opacity: secondaryOpacity }}
          />
        </>
      ) : (
        <>
          <div
            className="absolute inset-0 transition-opacity duration-500"
            style={{ background: TEMPLATE_GRADIENTS[template] }}
          />
          <svg
            className="absolute inset-0 h-full w-full opacity-[0.07]"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <pattern
                id="royal-lattice"
                width="72"
                height="72"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M36 4 L68 36 L36 68 L4 36 Z"
                  fill="none"
                  stroke="#F2B204"
                  strokeWidth="1"
                />
                <circle
                  cx="36"
                  cy="36"
                  r="10"
                  fill="none"
                  stroke="#FAF8F3"
                  strokeWidth="0.8"
                />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#royal-lattice)" />
          </svg>
        </>
      )}

      {/* Measured Scrim preserving background visibility & text contrast */}
      <div
        className="absolute inset-0 transition-colors duration-300"
        style={{
          background:
            'linear-gradient(180deg, var(--scrim-tint) 0%, color-mix(in srgb, var(--bg-canvas) 62%, transparent) 50%, var(--scrim-tint) 100%)',
        }}
      />
    </div>
  );
};
