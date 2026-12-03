import React from 'react';
import { motion } from 'motion/react';
import { EventTemplatePreset } from '../types/wedding';

type ParticleKind =
  | 'stethoscope'
  | 'pulse'
  | 'capsule'
  | 'cross'
  | 'confetti'
  | 'heart'
  | 'ring';

interface FallingParticle {
  id: number;
  kind: ParticleKind;
  leftPercent: number;
  size: number;
  duration: number;
  delay: number;
  driftX: number;
  rotateStart: number;
  rotateEnd: number;
  color: string;
  opacity: number;
}

const MEDICAL_PARTICLES: FallingParticle[] = [
  { id: 1, kind: 'stethoscope', leftPercent: 6, size: 28, duration: 13, delay: 0, driftX: 28, rotateStart: -15, rotateEnd: 25, color: '#F2B204', opacity: 0.7 },
  { id: 2, kind: 'confetti', leftPercent: 12, size: 12, duration: 9.5, delay: 1.2, driftX: -22, rotateStart: 0, rotateEnd: 260, color: '#FAF8F3', opacity: 0.65 },
  { id: 3, kind: 'cross', leftPercent: 19, size: 16, duration: 11.5, delay: 0.5, driftX: 18, rotateStart: 0, rotateEnd: 180, color: '#F2B204', opacity: 0.6 },
  { id: 4, kind: 'pulse', leftPercent: 26, size: 22, duration: 12, delay: 2.8, driftX: -24, rotateStart: -10, rotateEnd: 15, color: '#FAF8F3', opacity: 0.65 },
  { id: 5, kind: 'stethoscope', leftPercent: 34, size: 26, duration: 14.5, delay: 4.1, driftX: 30, rotateStart: 12, rotateEnd: -28, color: '#FAF8F3', opacity: 0.62 },
  { id: 6, kind: 'capsule', leftPercent: 41, size: 16, duration: 10.5, delay: 1.7, driftX: -16, rotateStart: 20, rotateEnd: 200, color: '#F2B204', opacity: 0.68 },
  { id: 7, kind: 'confetti', leftPercent: 48, size: 10, duration: 8.8, delay: 3.3, driftX: 24, rotateStart: 0, rotateEnd: 320, color: '#F2B204', opacity: 0.72 },
  { id: 8, kind: 'stethoscope', leftPercent: 56, size: 30, duration: 15, delay: 0.8, driftX: -26, rotateStart: -18, rotateEnd: 20, color: '#F2B204', opacity: 0.68 },
  { id: 9, kind: 'cross', leftPercent: 63, size: 15, duration: 11, delay: 5.0, driftX: 16, rotateStart: 0, rotateEnd: 140, color: '#FAF8F3', opacity: 0.6 },
  { id: 10, kind: 'pulse', leftPercent: 71, size: 22, duration: 12.5, delay: 2.0, driftX: -20, rotateStart: 8, rotateEnd: -16, color: '#F2B204', opacity: 0.65 },
  { id: 11, kind: 'capsule', leftPercent: 78, size: 15, duration: 10, delay: 3.9, driftX: 22, rotateStart: -25, rotateEnd: 170, color: '#FAF8F3', opacity: 0.6 },
  { id: 12, kind: 'stethoscope', leftPercent: 85, size: 27, duration: 13.8, delay: 2.4, driftX: -28, rotateStart: 10, rotateEnd: -22, color: '#FAF8F3', opacity: 0.66 },
  { id: 13, kind: 'confetti', leftPercent: 91, size: 11, duration: 9.2, delay: 0.4, driftX: -18, rotateStart: 0, rotateEnd: 280, color: '#F2B204', opacity: 0.72 },
  { id: 14, kind: 'cross', leftPercent: 95, size: 14, duration: 11.8, delay: 4.6, driftX: -14, rotateStart: 0, rotateEnd: 210, color: '#F2B204', opacity: 0.58 },
];

const CLASSIC_PARTICLES: FallingParticle[] = [
  { id: 1, kind: 'heart', leftPercent: 8, size: 20, duration: 13, delay: 0, driftX: 24, rotateStart: -10, rotateEnd: 15, color: '#F2B204', opacity: 0.65 },
  { id: 2, kind: 'confetti', leftPercent: 15, size: 12, duration: 9.5, delay: 1.2, driftX: -20, rotateStart: 0, rotateEnd: 260, color: '#FAF8F3', opacity: 0.65 },
  { id: 3, kind: 'ring', leftPercent: 24, size: 22, duration: 12.5, delay: 0.8, driftX: 18, rotateStart: 0, rotateEnd: 180, color: '#F2B204', opacity: 0.6 },
  { id: 4, kind: 'confetti', leftPercent: 35, size: 11, duration: 10, delay: 2.8, driftX: -24, rotateStart: 0, rotateEnd: 300, color: '#F2B204', opacity: 0.7 },
  { id: 5, kind: 'heart', leftPercent: 48, size: 18, duration: 14, delay: 1.5, driftX: 26, rotateStart: 10, rotateEnd: -18, color: '#FAF8F3', opacity: 0.6 },
  { id: 6, kind: 'ring', leftPercent: 60, size: 20, duration: 13.2, delay: 3.1, driftX: -18, rotateStart: 0, rotateEnd: 160, color: '#F2B204', opacity: 0.62 },
  { id: 7, kind: 'confetti', leftPercent: 72, size: 12, duration: 9.2, delay: 0.4, driftX: 20, rotateStart: 0, rotateEnd: 240, color: '#FAF8F3', opacity: 0.65 },
  { id: 8, kind: 'heart', leftPercent: 84, size: 21, duration: 12.8, delay: 2.2, driftX: -22, rotateStart: -12, rotateEnd: 16, color: '#F2B204', opacity: 0.68 },
  { id: 9, kind: 'confetti', leftPercent: 93, size: 11, duration: 10.5, delay: 4.0, driftX: -14, rotateStart: 0, rotateEnd: 280, color: '#F2B204', opacity: 0.7 },
];

const ParticleSvg: React.FC<{ kind: ParticleKind; size: number; color: string }> = ({
  kind,
  size,
  color,
}) => {
  switch (kind) {
    case 'stethoscope':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3" />
          <path d="M8 15v1a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6v-4" />
          <circle cx="20" cy="10" r="2" />
        </svg>
      );
    case 'pulse':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
          <path d="M7 10h2l1.5-2.5 2 5 1.5-2.5H17" />
        </svg>
      );
    case 'cross':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
          <rect x="9.5" y="3" width="5" height="18" rx="1.5" />
          <rect x="3" y="9.5" width="18" height="5" rx="1.5" />
        </svg>
      );
    case 'capsule':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="1.8"
        >
          <rect x="7" y="3" width="10" height="18" rx="5" />
          <line x1="7" y1="12" x2="17" y2="12" />
        </svg>
      );
    case 'heart':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="1.75"
        >
          <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
        </svg>
      );
    case 'ring':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth="1.75"
        >
          <circle cx="9.5" cy="14" r="5.5" />
          <circle cx="15" cy="11" r="5.5" />
        </svg>
      );
    case 'confetti':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill={color}>
          <path d="M8 0L10 6L16 8L10 10L8 16L6 10L0 8L6 6Z" />
        </svg>
      );
  }
};

export const MedicalFallingOverlay: React.FC<{
  template?: EventTemplatePreset;
}> = ({ template = 'medical' }) => {
  const particles =
    template === 'medical' ? MEDICAL_PARTICLES : CLASSIC_PARTICLES;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-20 pointer-events-none overflow-hidden"
    >
      {particles.map((p) => (
        <motion.div
          key={p.id}
          initial={{
            y: '-8vh',
            x: 0,
            rotate: p.rotateStart,
            opacity: 0,
          }}
          animate={{
            y: '108vh',
            x: [0, p.driftX, -p.driftX * 0.6, p.driftX * 0.4],
            rotate: p.rotateEnd,
            opacity: [0, p.opacity, p.opacity, 0],
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            repeat: Infinity,
            ease: 'linear',
          }}
          style={{
            position: 'absolute',
            left: `${p.leftPercent}%`,
            top: 0,
            willChange: 'transform, opacity',
          }}
        >
          <ParticleSvg kind={p.kind} size={p.size} color={p.color} />
        </motion.div>
      ))}
    </div>
  );
};
