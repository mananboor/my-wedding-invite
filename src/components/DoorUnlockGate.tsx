import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Heart } from 'lucide-react';
import { EventTemplatePreset, WeddingConfig } from '../types/wedding';

interface DoorUnlockGateProps {
  config: WeddingConfig;
  guestNameFromUrl: string;
  isUnlocked: boolean;
  onStartReveal: () => void;
  onUnlock: () => void;
  template?: EventTemplatePreset;
  customVideoUrl?: string | null;
}

const DEFAULT_MEDICAL_VIDEO_SRC =
  '/assets/aistudio/lv_0________________d2c91254.mp4';

const GATE_STYLES: Record<
  Exclude<EventTemplatePreset, 'medical'>,
  { bg: string; envelope: string; flap: string; cardBg: string }
> = {
  classic: {
    bg: 'linear-gradient(155deg, #132C54 0%, #254F8C 100%)',
    envelope: '#1E3F73',
    flap: '#2B569A',
    cardBg: '#F7F5EF',
  },
  emerald: {
    bg: 'linear-gradient(155deg, #09261E 0%, #114738 100%)',
    envelope: '#0F3C30',
    flap: '#175443',
    cardBg: '#F7F5EF',
  },
  obsidian_rose: {
    bg: 'linear-gradient(155deg, #090F1A 0%, #16233A 100%)',
    envelope: '#142035',
    flap: '#1E2E4A',
    cardBg: '#F7F2EC',
  },
};

export const DoorUnlockGate: React.FC<DoorUnlockGateProps> = ({
  config,
  guestNameFromUrl,
  isUnlocked,
  onStartReveal,
  onUnlock,
  template = 'medical',
  customVideoUrl,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const ambientVideoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isFadingOut, setIsFadingOut] = useState(false);
  const [videoError, setVideoError] = useState(false);

  const activeVideoSrc =
    customVideoUrl ||
    (template === 'medical' ? DEFAULT_MEDICAL_VIDEO_SRC : '');
  const useVideoGate = Boolean(activeVideoSrc);

  useEffect(() => {
    setVideoError(false);
  }, [activeVideoSrc]);

  const beginEarlyFade = () => {
    if (isFadingOut) return;
    setIsFadingOut(true);
    onStartReveal();
    window.setTimeout(() => {
      onUnlock();
      setIsPlaying(false);
      setIsFadingOut(false);
    }, 850);
  };

  const handleTapEnvelope = () => {
    if (isPlaying || isFadingOut) return;

    if (!useVideoGate) {
      setIsPlaying(true);
      window.setTimeout(() => {
        beginEarlyFade();
      }, 1150);
      return;
    }

    const vid = videoRef.current;
    const ambientVid = ambientVideoRef.current;
    if (!vid || videoError) {
      beginEarlyFade();
      return;
    }

    setIsPlaying(true);
    vid.currentTime = 0;
    const playPromise = vid.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        beginEarlyFade();
      });
    }

    if (ambientVid) {
      ambientVid.currentTime = 0;
      const ambPromise = ambientVid.play();
      if (ambPromise && typeof ambPromise.catch === 'function') {
        ambPromise.catch(() => {});
      }
    }

    window.setTimeout(() => {
      beginEarlyFade();
    }, 4800);
  };

  const handleTimeUpdate = () => {
    const vid = videoRef.current;
    if (!vid || isFadingOut) return;
    const duration = vid.duration;
    if (
      duration &&
      Number.isFinite(duration) &&
      vid.currentTime >= duration * 0.72
    ) {
      beginEarlyFade();
    }
  };

  if (!useVideoGate) {
    const palette =
      GATE_STYLES[template === 'medical' ? 'classic' : template];
    return (
      <AnimatePresence>
        {!isUnlocked && (
          <motion.div
            key="wax-envelope-gate"
            initial={{ opacity: 1 }}
            animate={{ opacity: isFadingOut ? 0 : 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden p-6"
            style={{ background: palette.bg }}
          >
            <div className="w-full max-w-md space-y-6 text-center">
              {guestNameFromUrl && (
                <p className="inline-block rounded-lg bg-black/30 px-4 py-1.5 text-xs md:text-sm font-medium text-[#FAF8F3] backdrop-blur-sm">
                  دعوة خاصة إلى: {guestNameFromUrl}
                </p>
              )}

              {/* Interactive Wax-Seal Envelope */}
              <div
                onClick={handleTapEnvelope}
                className="relative mx-auto h-72 w-full max-w-[360px] cursor-pointer select-none"
                style={{ perspective: '1000px' }}
              >
                <motion.div
                  initial={{ y: 10 }}
                  animate={{ y: isPlaying ? -54 : 8 }}
                  transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute inset-x-4 top-6 bottom-6 rounded-xl border p-6 shadow-xl flex flex-col items-center justify-center"
                  style={{
                    backgroundColor: palette.cardBg,
                    borderColor: 'rgba(212, 155, 26, 0.5)',
                    color: '#142B4D',
                  }}
                >
                  <span className="text-xs font-semibold text-[#9E7200]">
                    دعوة زفاف
                  </span>
                  <p className="font-display mt-2 text-2xl font-bold">
                    {config.groomName} و{config.brideName}
                  </p>
                  <p className="mt-2 text-xs text-[#5A6F8E]">
                    {config.displayDateAr}
                  </p>
                </motion.div>

                <div
                  className="absolute inset-x-0 bottom-0 top-14 rounded-2xl border shadow-2xl overflow-hidden"
                  style={{
                    backgroundColor: palette.envelope,
                    borderColor: 'rgba(242, 178, 4, 0.4)',
                  }}
                >
                  <div className="flex h-full flex-col items-center justify-end pb-6 px-4">
                    <span className="font-display text-lg text-[#FAF8F3]/90">
                      {config.monogram}
                    </span>
                  </div>
                </div>

                <motion.div
                  initial={{ rotateX: 0 }}
                  animate={{ rotateX: isPlaying ? 165 : 0 }}
                  transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
                  style={{
                    transformOrigin: 'top center',
                    backgroundColor: palette.flap,
                    borderColor: 'rgba(242, 178, 4, 0.45)',
                  }}
                  className="absolute inset-x-0 top-14 h-28 rounded-t-2xl border-b-2 shadow-lg flex items-end justify-center"
                >
                  <div
                    className="translate-y-6 flex h-14 w-14 items-center justify-center rounded-full border-2 shadow-xl"
                    style={{
                      backgroundColor: '#F2B204',
                      borderColor: '#FFF5D1',
                      color: '#142B4D',
                    }}
                  >
                    <Heart className="h-5 w-5 fill-current" />
                  </div>
                </motion.div>
              </div>

              {!isPlaying && !isFadingOut && (
                <button
                  type="button"
                  onClick={handleTapEnvelope}
                  className="min-h-[46px] rounded-lg px-7 py-3 text-sm font-semibold shadow-lg transition-transform hover:scale-105 active:scale-95 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--accent-gold)',
                    color: '#142B4D',
                  }}
                >
                  اضغط لفتح الدعوة — {config.groomName} و{config.brideName}
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    );
  }

  return (
    <AnimatePresence>
      {!isUnlocked && (
        <motion.div
          key="envelope-video-gate"
          initial={{ opacity: 1 }}
          animate={{ opacity: isFadingOut ? 0 : 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#CFA5AA]"
        >
          {!videoError && (
            <video
              ref={ambientVideoRef}
              src={activeVideoSrc}
              playsInline
              muted
              preload="auto"
              aria-hidden="true"
              className="hidden md:block absolute inset-0 h-full w-full object-cover scale-125 blur-2xl opacity-85 pointer-events-none"
            />
          )}

          {!videoError ? (
            <div
              onClick={handleTapEnvelope}
              className="relative h-full w-full md:w-auto md:aspect-[9/16] overflow-hidden cursor-pointer md:shadow-2xl"
            >
              <video
                ref={videoRef}
                src={activeVideoSrc}
                playsInline
                muted
                preload="auto"
                onTimeUpdate={handleTimeUpdate}
                onEnded={beginEarlyFade}
                onError={() => setVideoError(true)}
                className="h-full w-full object-cover scale-[1.09]"
              />
            </div>
          ) : (
            <div
              onClick={handleTapEnvelope}
              className="flex h-full w-full flex-col items-center justify-center bg-[#EEECE4] p-8 text-center cursor-pointer"
            >
              <p className="font-display text-3xl font-bold text-[#142B4D]">
                {config.groomName} و{config.brideName}
              </p>
            </div>
          )}

          {!isPlaying && !isFadingOut && (
            <div className="pointer-events-none absolute inset-x-0 bottom-10 flex flex-col items-center px-6 text-center">
              {guestNameFromUrl && (
                <p className="mb-2 rounded-lg bg-black/45 px-4 py-1.5 text-xs md:text-sm font-medium text-white backdrop-blur-sm">
                  دعوة خاصة إلى: {guestNameFromUrl}
                </p>
              )}

              <button
                type="button"
                onClick={handleTapEnvelope}
                className="pointer-events-auto min-h-[46px] rounded-lg px-7 py-3 text-sm font-semibold shadow-lg transition-transform hover:scale-105 active:scale-95 cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent-gold)',
                  color: '#142B4D',
                }}
              >
                اضغط لفتح الدعوة — {config.groomName} و{config.brideName}
              </button>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
