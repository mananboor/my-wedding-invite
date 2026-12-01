import React, { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { WeddingConfig } from '../types/wedding';

interface DoorUnlockGateProps {
  config: WeddingConfig;
  guestNameFromUrl: string;
  isUnlocked: boolean;
  onStartReveal: () => void;
  onUnlock: () => void;
}

const ENVELOPE_VIDEO_SRC = '/assets/aistudio/lv_0________________d2c91254.mp4';

export const DoorUnlockGate: React.FC<DoorUnlockGateProps> = ({
  config,
  guestNameFromUrl,
  isUnlocked,
  onStartReveal,
  onUnlock,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const ambientVideoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isFadingOut, setIsFadingOut] = useState(false);
  const [videoError, setVideoError] = useState(false);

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

    // Fallback safety timer only if timeupdate/ended doesn't fire
    window.setTimeout(() => {
      beginEarlyFade();
    }, 4800);
  };

  const handleTimeUpdate = () => {
    const vid = videoRef.current;
    if (!vid || isFadingOut) return;
    const duration = vid.duration;
    // Let the envelope visibly lift open (~72% progress), then fade out smoothly before finishing
    if (duration && Number.isFinite(duration) && vid.currentTime >= duration * 0.72) {
      beginEarlyFade();
    }
  };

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
          {/* Seamless Full-Screen Ambient Backdrop for Wide Desktop Screens */}
          {!videoError && (
            <video
              ref={ambientVideoRef}
              src={ENVELOPE_VIDEO_SRC}
              playsInline
              muted
              preload="auto"
              aria-hidden="true"
              className="hidden md:block absolute inset-0 h-full w-full object-cover scale-125 blur-2xl opacity-85 pointer-events-none"
            />
          )}

          {/* Primary Full-Height Envelope Video (crops top/bottom black bars cleanly) */}
          {!videoError ? (
            <div
              onClick={handleTapEnvelope}
              className="relative h-full w-full md:w-auto md:aspect-[9/16] overflow-hidden cursor-pointer md:shadow-2xl"
            >
              <video
                ref={videoRef}
                src={ENVELOPE_VIDEO_SRC}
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

          {/* Soft Overlay Prompt before Playing */}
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
