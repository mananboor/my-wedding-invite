import React, { useEffect, useState } from 'react';
import {
  MEDICAL_BG_MAIN,
  MEDICAL_BG_SECONDARY,
} from '../data/defaultWedding';

export const MedicalBackdrop: React.FC = () => {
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
      {/* Primary Medical Wedding Image (Stethoscope, Roses, Rings on Royal Velvet) */}
      <img
        src={MEDICAL_BG_MAIN}
        alt=""
        referrerPolicy="no-referrer"
        className="absolute inset-0 h-full w-full object-cover object-center scale-[1.03]"
      />

      {/* Secondary Medical Wedding Image (Doctor Coat Lapel & Stethoscope) crossfading on scroll */}
      <img
        src={MEDICAL_BG_SECONDARY}
        alt=""
        referrerPolicy="no-referrer"
        className="absolute inset-0 h-full w-full object-cover object-center scale-[1.03] transition-opacity duration-300"
        style={{ opacity: secondaryOpacity }}
      />

      {/* Measured 60% Royal Sapphire Blue / Theme Tint Scrim preserving background visibility & text contrast */}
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
