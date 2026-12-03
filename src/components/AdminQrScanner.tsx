import React, { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import {
  Ban,
  Camera,
  CameraOff,
  CheckCircle2,
  Copy,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { RsvpEntry } from '../types/wedding';
import {
  buildDirectPassInviteUrl,
  checkInPass,
  deletePass,
  extractPassLookupToken,
  fetchPassById,
  setPassStatus,
  undoCheckInPass,
} from '../utils/weddingDb';

interface AdminQrScannerProps {
  eventId?: string | null;
  passes: RsvpEntry[];
  initialVerifyId: string;
}

type VerifyLookupState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'not_found'; query: string }
  | { kind: 'found'; pass: RsvpEntry };

export const AdminQrScanner: React.FC<AdminQrScannerProps> = ({
  eventId,
  passes,
  initialVerifyId,
}) => {
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [manualQuery, setManualQuery] = useState(initialVerifyId);
  const [lookup, setLookup] = useState<VerifyLookupState>({ kind: 'idle' });
  const [listFilter, setListFilter] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const [copiedPassId, setCopiedPassId] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const verifyToken = useCallback(
    async (rawInput: string) => {
      const token = extractPassLookupToken(rawInput);
      if (!token) {
        setLookup({ kind: 'idle' });
        return;
      }

      setLookup({ kind: 'loading' });

      // 1. Check live loaded passes first (supports both passCode MN-XXXXXX and passId MN_...)
      const fromLive = passes.find(
        (p) =>
          p.passId === token ||
          p.passCode.toUpperCase() === token.toUpperCase()
      );
      if (fromLive) {
        setLookup({ kind: 'found', pass: fromLive });
        return;
      }

      // 2. Fallback direct document fetch by passId
      try {
        const fetched = await fetchPassById(token, eventId);
        if (fetched) {
          setLookup({ kind: 'found', pass: fetched });
        } else {
          setLookup({ kind: 'not_found', query: token });
        }
      } catch {
        setLookup({ kind: 'not_found', query: token });
      }
    },
    [passes, eventId]
  );

  // Keep currently displayed pass synchronized with live Firestore snapshot updates
  useEffect(() => {
    if (lookup.kind !== 'found') return;
    const updated = passes.find((p) => p.passId === lookup.pass.passId);
    if (updated) {
      setLookup({ kind: 'found', pass: updated });
    }
  }, [passes, lookup]);

  // Auto-verify if opened via ?verify=MN_...
  useEffect(() => {
    if (initialVerifyId) {
      void verifyToken(initialVerifyId);
    }
  }, [initialVerifyId, verifyToken]);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const startCamera = async () => {
    setCameraError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('المتصفح الحالي لا يدعم تشغيل الكاميرا.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);

      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      });

      const scanFrame = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (
          video &&
          canvas &&
          video.readyState === video.HAVE_ENOUGH_DATA &&
          video.videoWidth > 0
        ) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const imageData = ctx.getImageData(
              0,
              0,
              canvas.width,
              canvas.height
            );
            const code = jsQR(imageData.data, imageData.width, imageData.height);
            if (code?.data) {
              if (navigator.vibrate) {
                navigator.vibrate(120);
              }
              stopCamera();
              setManualQuery(code.data);
              void verifyToken(code.data);
              return;
            }
          }
        }
        rafRef.current = requestAnimationFrame(scanFrame);
      };

      rafRef.current = requestAnimationFrame(scanFrame);
    } catch {
      stopCamera();
      setCameraError(
        'تعذر فتح الكاميرا. يرجى السماح بصلاحية الكاميرا في المتصفح أو البحث برمز البطاقة يدوياً.'
      );
    }
  };

  const handleCheckIn = async (passId: string) => {
    setActionBusy(true);
    try {
      await checkInPass(passId, eventId);
    } finally {
      setActionBusy(false);
    }
  };

  const handleUndoCheckIn = async (passId: string) => {
    setActionBusy(true);
    try {
      await undoCheckInPass(passId, eventId);
    } finally {
      setActionBusy(false);
    }
  };

  const handleToggleRevoke = async (pass: RsvpEntry) => {
    setActionBusy(true);
    try {
      await setPassStatus(
        pass.passId,
        pass.status === 'active' ? 'revoked' : 'active',
        eventId
      );
    } finally {
      setActionBusy(false);
    }
  };

  const handleDelete = async (passId: string) => {
    setActionBusy(true);
    try {
      await deletePass(passId, eventId);
      if (lookup.kind === 'found' && lookup.pass.passId === passId) {
        setLookup({ kind: 'idle' });
      }
    } finally {
      setActionBusy(false);
    }
  };

  const handleCopyPassLink = async (pass: RsvpEntry) => {
    const url = buildDirectPassInviteUrl(pass.passId, pass.guestName, eventId);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedPassId(pass.passId);
      window.setTimeout(() => setCopiedPassId(null), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const activeAttending = passes.filter(
    (p) => p.status === 'active' && p.attending === 'yes'
  );
  const checkedInCount = activeAttending.filter((p) => p.checkedIn).length;
  const totalSeatsExpected = activeAttending.reduce(
    (sum, p) => sum + p.guestsCount,
    0
  );

  const filteredPasses = passes.filter((p) => {
    const q = listFilter.trim().toLowerCase();
    if (!q) return true;
    return (
      p.guestName.toLowerCase().includes(q) ||
      p.passCode.toLowerCase().includes(q) ||
      p.passId.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Scanner Controls */}
      <div
        className="rounded-xl border p-4 space-y-4"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold">
              التحقق من بطاقة الدخول (QR)
            </h3>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              امسح رمز QR بكاميرا الجوال أو أدخل رمز البطاقة مثل MN-XXXXXX
            </p>
          </div>
          <button
            type="button"
            onClick={cameraActive ? stopCamera : startCamera}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: cameraActive
                ? '#B91C1C'
                : 'var(--accent-gold)',
              color: cameraActive ? '#FFFFFF' : '#142B4D',
            }}
          >
            {cameraActive ? (
              <>
                <CameraOff className="h-4 w-4" />
                <span>إيقاف الكاميرا</span>
              </>
            ) : (
              <>
                <Camera className="h-4 w-4" />
                <span>مسح QR بالكاميرا</span>
              </>
            )}
          </button>
        </div>

        {cameraError && (
          <p className="text-xs font-medium text-red-700">{cameraError}</p>
        )}

        {cameraActive && (
          <div className="relative overflow-hidden rounded-xl border border-amber-400/50 bg-black">
            <video
              ref={videoRef}
              playsInline
              muted
              className="h-60 w-full object-cover"
            />
            <canvas ref={canvasRef} className="hidden" />
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="h-40 w-40 rounded-2xl border-2 border-amber-400/90 shadow-[0_0_0_9999px_rgba(0,0,0,0.38)]" />
            </div>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void verifyToken(manualQuery);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            dir="ltr"
            value={manualQuery}
            onChange={(e) => setManualQuery(e.target.value)}
            placeholder="MN-XXXXXX أو رابط QR"
            className="flex-1 rounded-lg border px-3 py-2.5 text-sm font-mono-num"
            style={{
              backgroundColor: 'var(--bg-card-solid)',
              borderColor: 'var(--border-hairline)',
            }}
          />
          <button
            type="submit"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-on-primary)',
            }}
          >
            <Search className="h-3.5 w-3.5" />
            <span>فحص</span>
          </button>
        </form>
      </div>

      {/* Verification Result Card */}
      {lookup.kind === 'loading' && (
        <div
          className="rounded-xl border p-4 text-center text-sm"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          جارٍ التحقق من قاعدة البيانات...
        </div>
      )}

      {lookup.kind === 'not_found' && (
        <div className="rounded-xl border-2 border-red-600 bg-red-50 p-5 text-red-900 space-y-2">
          <div className="flex items-center gap-2 font-bold text-base">
            <ShieldAlert className="h-5 w-5 text-red-600 shrink-0" />
            <span>بطاقة مزيفة أو غير مسجلة ❌</span>
          </div>
          <p className="text-xs leading-relaxed">
            الرمز <span className="font-mono-num font-bold">{lookup.query}</span>{' '}
            غير موجود في قاعدة بيانات الدعوة الرسمية.
          </p>
        </div>
      )}

      {lookup.kind === 'found' && (
        <div
          className={`rounded-xl border-2 p-5 space-y-4 ${
            lookup.pass.status === 'revoked'
              ? 'border-red-600 bg-red-50 text-red-900'
              : lookup.pass.checkedIn
              ? 'border-amber-500 bg-amber-50 text-amber-950'
              : 'border-emerald-600 bg-emerald-50 text-emerald-950'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 font-bold text-base">
              {lookup.pass.status === 'revoked' ? (
                <>
                  <Ban className="h-5 w-5 text-red-600 shrink-0" />
                  <span>بطاقة ملغاة ومرفوضة ❌</span>
                </>
              ) : lookup.pass.checkedIn ? (
                <>
                  <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0" />
                  <span>تم استخدام هذه البطاقة مسبقاً ⚠️</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0" />
                  <span>بطاقة أصلية وصالحة للدخول ✅</span>
                </>
              )}
            </div>
            <span className="font-mono-num text-xs font-bold px-2 py-0.5 rounded bg-black/10">
              {lookup.pass.passCode}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="opacity-70 block">اسم الضيف</span>
              <span className="text-sm font-bold">{lookup.pass.guestName}</span>
            </div>
            <div>
              <span className="opacity-70 block">عدد المقاعد</span>
              <span className="text-sm font-bold font-mono-num">
                {lookup.pass.attending === 'yes'
                  ? `${lookup.pass.guestsCount} مقعد`
                  : 'معتذر عن الحضور'}
              </span>
            </div>
            <div>
              <span className="opacity-70 block">مصدر البطاقة</span>
              <span className="font-semibold">
                {lookup.pass.source === 'host'
                  ? 'معتمدة من الداعي (VIP)'
                  : 'تسجيل ذاتي للضيف'}
              </span>
            </div>
            {lookup.pass.checkedInAt && (
              <div>
                <span className="opacity-70 block">وقت الدخول</span>
                <span className="font-semibold font-mono-num">
                  {new Date(lookup.pass.checkedInAt).toLocaleTimeString('ar-EG', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            {lookup.pass.status === 'active' && !lookup.pass.checkedIn && (
              <button
                type="button"
                disabled={actionBusy}
                onClick={() => handleCheckIn(lookup.pass.passId)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer hover:bg-emerald-800 disabled:opacity-60"
              >
                <UserCheck className="h-4 w-4" />
                <span>تأكيد دخول الضيف الآن</span>
              </button>
            )}
            {lookup.pass.checkedIn && (
              <button
                type="button"
                disabled={actionBusy}
                onClick={() => handleUndoCheckIn(lookup.pass.passId)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-amber-700/40 bg-white px-3 py-2 text-xs font-semibold text-amber-900 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>إلغاء تسجيل الدخول</span>
              </button>
            )}
            <button
              type="button"
              disabled={actionBusy}
              onClick={() => handleToggleRevoke(lookup.pass)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-black/15 bg-white px-3 py-2 text-xs font-medium text-slate-800 cursor-pointer"
            >
              <Ban className="h-3.5 w-3.5" />
              <span>
                {lookup.pass.status === 'active'
                  ? 'إلغاء البطاقة'
                  : 'إعادة تفعيل'}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Summary & All Issued Passes List */}
      <div className="space-y-3">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div
            className="rounded-lg border p-3"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <p className="font-mono-num text-xl font-bold">{passes.length}</p>
            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              البطاقات الصادرة
            </p>
          </div>
          <div
            className="rounded-lg border p-3"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <p className="font-mono-num text-xl font-bold">
              {checkedInCount}
            </p>
            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              دخلوا القاعة
            </p>
          </div>
          <div
            className="rounded-lg border p-3"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <p className="font-mono-num text-xl font-bold">
              {totalSeatsExpected}
            </p>
            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              إجمالي المقاعد
            </p>
          </div>
        </div>

        <input
          type="text"
          value={listFilter}
          onChange={(e) => setListFilter(e.target.value)}
          placeholder="ابحث باسم الضيف أو الرمز MN-..."
          className="w-full rounded-lg border px-3 py-2 text-xs"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-hairline)',
          }}
        />

        <div className="space-y-2 max-h-80 overflow-y-auto pl-1">
          {filteredPasses.length === 0 ? (
            <p
              className="py-6 text-center text-xs"
              style={{ color: 'var(--text-muted)' }}
            >
              لا توجد بطاقات مطابقة حتى الآن.
            </p>
          ) : (
            filteredPasses.map((p) => (
              <div
                key={p.passId}
                className="flex items-center justify-between gap-3 rounded-xl border p-3 text-xs"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold truncate">{p.guestName}</span>
                    {p.source === 'host' && (
                      <span
                        className="rounded px-1.5 py-0.5 text-[10px] font-semibold"
                        style={{
                          backgroundColor: 'var(--accent-gold)',
                          color: '#142B4D',
                        }}
                      >
                        معتمدة
                      </span>
                    )}
                    {p.checkedIn && (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    )}
                    {p.status === 'revoked' && (
                      <span className="text-[10px] font-semibold text-red-600">
                        ملغاة
                      </span>
                    )}
                  </div>
                  <div
                    className="mt-1 flex items-center gap-2 text-[11px]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <span className="font-mono-num">{p.passCode}</span>
                    <span>·</span>
                    <span>
                      {p.attending === 'yes'
                        ? `${p.guestsCount} مقعد`
                        : 'معتذر'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => void verifyToken(p.passId)}
                    className="rounded-lg border px-2.5 py-1.5 text-[11px] font-medium cursor-pointer"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  >
                    فحص
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopyPassLink(p)}
                    title="نسخ رابط البطاقة"
                    aria-label="نسخ رابط البطاقة"
                    className="rounded-lg border p-1.5 cursor-pointer"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  >
                    {copiedPassId === p.passId ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => void handleDelete(p.passId)}
                    title="حذف البطاقة"
                    aria-label="حذف البطاقة"
                    className="rounded-lg border p-1.5 text-red-600 cursor-pointer"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
