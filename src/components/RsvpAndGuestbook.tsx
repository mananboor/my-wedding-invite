import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Lock,
  MessageCircle,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  Ticket,
} from 'lucide-react';
import { GuestWishItem, RsvpEntry, WeddingConfig } from '../types/wedding';
import { buildWhatsappRsvpUrl } from '../utils/calendarAndShare';
import { downloadTicketPdf } from '../utils/pdfPass';
import { generateQrDataUrl } from '../utils/qrCode';
import {
  buildQrVerifyUrl,
  createGuestRsvpAndWish,
} from '../utils/weddingDb';
import { RevealOnScroll } from './RevealOnScroll';

interface RsvpAndGuestbookProps {
  eventId?: string | null;
  config: WeddingConfig;
  guestNameFromUrl: string;
  activePass: RsvpEntry | null;
  wishes: GuestWishItem[];
  onPassCreated: (entry: RsvpEntry) => void;
  onClearActivePass: () => void;
}

export const RsvpAndGuestbook: React.FC<RsvpAndGuestbookProps> = ({
  eventId,
  config,
  guestNameFromUrl,
  activePass,
  wishes,
  onPassCreated,
  onClearActivePass,
}) => {
  const [guestName, setGuestName] = useState(guestNameFromUrl);
  const [attending, setAttending] = useState<'yes' | 'no'>('yes');
  const [guestsCount, setGuestsCount] = useState(1);
  const [wish, setWish] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [pdfDownloading, setPdfDownloading] = useState(false);
  const [pdfDone, setPdfDone] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    if (guestNameFromUrl && !guestName) {
      setGuestName(guestNameFromUrl);
    }
  }, [guestNameFromUrl, guestName]);

  useEffect(() => {
    let cancelled = false;
    if (!activePass) {
      setQrDataUrl('');
      return;
    }
    const payload = buildQrVerifyUrl(activePass.passId, eventId);
    generateQrDataUrl(payload, 240)
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [activePass, eventId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = guestName.trim();
    if (trimmedName.length < 2) {
      setErrorMsg('يرجى كتابة اسمك الكامل لتأكيد البطاقة.');
      return;
    }
    setErrorMsg('');
    setSubmitting(true);

    try {
      const created = await createGuestRsvpAndWish({
        guestName: trimmedName,
        attending,
        guestsCount,
        wish: wish.trim(),
        eventId,
      });
      onPassCreated(created);
      setWish('');
    } catch {
      setErrorMsg(
        'تعذر حفظ التأكيد حالياً. تأكد من اتصالك بالإنترنت أو أن التسجيل المفتوح متاح.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const wishesWithText = wishes.filter((e) => e.wish.trim().length > 0);
  const attendingTotalGuests = wishes
    .filter((e) => e.attending === 'yes')
    .reduce((sum, e) => sum + e.guestsCount, 0);

  return (
    <section
      id="rsvp"
      className="mx-auto max-w-[1360px] px-5 pt-8 pb-20 md:px-10 md:pb-28"
    >
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
        {/* RSVP Form & Digital Pass Column */}
        <div className="lg:col-span-6">
          <RevealOnScroll>
            <div
              className="rounded-2xl border p-7 backdrop-blur-md md:p-10"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <p
                className="text-xs md:text-sm font-semibold"
                style={{ color: 'var(--accent-gold-ink)' }}
              >
                تأكيد الحضور · بطاقة الدخول الرقمية الموثّقة
              </p>
              <h2
                className="font-display mt-2 text-3xl md:text-4xl font-bold"
                style={{ textWrap: 'balance', color: 'var(--text-primary)' }}
              >
                يسعدنا تأكيد حضوركم
              </h2>
              <p
                className="mt-3 text-sm md:text-base leading-relaxed"
                style={{ color: 'var(--text-secondary)' }}
              >
                سجّل حضورك لإصدار بطاقة الدخول الرقمية برمز QR موثّق في قاعدة
                البيانات للتحقق عند بوابة القاعة.
              </p>

              {!activePass ? (
                config.requireOfficialInvite ? (
                  <div
                    className="mt-7 rounded-2xl border p-6 text-center space-y-3"
                    style={{
                      backgroundColor: 'var(--bg-card-solid)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  >
                    <Lock
                      className="mx-auto h-8 w-8"
                      style={{ color: 'var(--accent-gold-ink)' }}
                    />
                    <h3 className="font-display text-xl font-bold">
                      الحجز مخصص للمدعوين بروابط شخصية
                    </h3>
                    <p
                      className="text-sm leading-relaxed"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      فعّل أصحاب الدعوة نظام البطاقات المسبقة. يرجى فتح رابط
                      بطاقتك الخاص المرسل إليك عبر واتساب أو تيليجرام لعرض رمز
                      الدخول الخاص بك.
                    </p>
                  </div>
                ) : (
                  <form
                    onSubmit={handleSubmit}
                    className="mt-7 space-y-5"
                    noValidate
                  >
                    <div>
                      <label
                        htmlFor="rsvp-name"
                        className="block text-sm font-medium mb-2"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        الاسم الكريم
                      </label>
                      <input
                        id="rsvp-name"
                        type="text"
                        required
                        maxLength={80}
                        value={guestName}
                        onChange={(e) => setGuestName(e.target.value)}
                        placeholder="مثال: د. عبدالله محمد"
                        className="w-full rounded-lg border px-4 py-3 text-sm outline-none transition-colors"
                        style={{
                          backgroundColor: 'var(--bg-card-solid)',
                          borderColor: 'var(--border-hairline)',
                          color: 'var(--text-primary)',
                        }}
                      />
                    </div>

                    {/* Attendance Segmented Choice */}
                    <div>
                      <span
                        className="block text-sm font-medium mb-2"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        حالة الحضور
                      </span>
                      <div
                        className="grid grid-cols-2 gap-2 rounded-xl p-1 border"
                        style={{
                          backgroundColor: 'var(--bg-card-solid)',
                          borderColor: 'var(--border-hairline)',
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => setAttending('yes')}
                          className="min-h-[42px] rounded-lg px-3 py-2 text-sm font-semibold transition-colors cursor-pointer"
                          style={{
                            backgroundColor:
                              attending === 'yes'
                                ? 'var(--accent-primary)'
                                : 'transparent',
                            color:
                              attending === 'yes'
                                ? 'var(--accent-on-primary)'
                                : 'var(--text-secondary)',
                          }}
                        >
                          سأحضر بكل سرور
                        </button>
                        <button
                          type="button"
                          onClick={() => setAttending('no')}
                          className="min-h-[42px] rounded-lg px-3 py-2 text-sm font-semibold transition-colors cursor-pointer"
                          style={{
                            backgroundColor:
                              attending === 'no'
                                ? 'var(--accent-primary)'
                                : 'transparent',
                            color:
                              attending === 'no'
                                ? 'var(--accent-on-primary)'
                                : 'var(--text-secondary)',
                          }}
                        >
                          أعتذر عن الحضور
                        </button>
                      </div>
                    </div>

                    {/* Guest Count Selector */}
                    {attending === 'yes' && (
                      <div>
                        <span
                          className="block text-sm font-medium mb-2"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          عدد المدعوين (بما فيهم أنت)
                        </span>
                        <div className="flex items-center gap-2">
                          {[1, 2, 3, 4, 5].map((num) => (
                            <button
                              key={num}
                              type="button"
                              onClick={() => setGuestsCount(num)}
                              className="font-mono-num h-11 w-11 rounded-lg border text-sm font-semibold transition-colors cursor-pointer"
                              style={{
                                backgroundColor:
                                  guestsCount === num
                                    ? 'var(--accent-primary)'
                                    : 'var(--bg-card-solid)',
                                borderColor:
                                  guestsCount === num
                                    ? 'var(--accent-primary)'
                                    : 'var(--border-hairline)',
                                color:
                                  guestsCount === num
                                    ? 'var(--accent-on-primary)'
                                    : 'var(--text-primary)',
                              }}
                            >
                              {num}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="rsvp-wish"
                        className="block text-sm font-medium mb-2"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        كلمة تهنئة للعروسين (تظهر في سجل التهاني)
                      </label>
                      <textarea
                        id="rsvp-wish"
                        rows={3}
                        maxLength={300}
                        value={wish}
                        onChange={(e) => setWish(e.target.value)}
                        placeholder={`اكتب دعوة صادقة أو تهنئة لـ ${config.groomName} و${config.brideName}...`}
                        className="w-full rounded-lg border px-4 py-3 text-sm outline-none transition-colors"
                        style={{
                          backgroundColor: 'var(--bg-card-solid)',
                          borderColor: 'var(--border-hairline)',
                          color: 'var(--text-primary)',
                        }}
                      />
                    </div>

                    {errorMsg && (
                      <p role="alert" className="text-sm font-medium text-red-700">
                        {errorMsg}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full min-h-[48px] rounded-lg px-6 py-3 text-sm font-semibold transition-opacity hover:opacity-90 cursor-pointer disabled:opacity-60"
                      style={{
                        backgroundColor: 'var(--accent-gold)',
                        color: '#142B4D',
                      }}
                    >
                      {submitting
                        ? 'جارٍ تسجيل البطاقة وحفظ رمز QR...'
                        : attending === 'yes'
                        ? 'تأكيد الحضور وإصدار البطاقة الرقمية'
                        : 'إرسال الاعتذار والتهنئة'}
                    </button>
                  </form>
                )
              ) : (
                /* Digital Pass Confirmation Card with Embedded QR */
                <div
                  className="mt-7 rounded-2xl border p-6"
                  style={{
                    backgroundColor: 'var(--bg-card-solid)',
                    borderColor:
                      activePass.status === 'revoked'
                        ? '#B91C1C'
                        : 'var(--accent-gold)',
                  }}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-2.5">
                      {activePass.status === 'revoked' ? (
                        <ShieldAlert className="h-5 w-5 shrink-0 text-red-600" />
                      ) : (
                        <CheckCircle2
                          className="h-5 w-5 shrink-0"
                          style={{ color: 'var(--accent-gold-ink)' }}
                        />
                      )}
                      <div>
                        <p
                          className="text-sm font-semibold"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {activePass.status === 'revoked'
                            ? 'هذه البطاقة ملغاة من إدارة الدعوة'
                            : activePass.checkedIn
                            ? 'تم تسجيل دخولك للقاعة بنجاح'
                            : activePass.attending === 'yes'
                            ? 'تم توثيق بطاقة الدخول الرقمية بنجاح'
                            : 'شكراً لتواصلك، وصلت تهنئتك للعروسين'}
                        </p>
                        <p
                          className="text-xs mt-0.5"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {config.displayDateAr} · {config.venueName}
                        </p>
                      </div>
                    </div>
                    <Ticket
                      className="h-5 w-5 shrink-0"
                      style={{ color: 'var(--accent-gold-ink)' }}
                    />
                  </div>

                  {/* Ticket Body with QR */}
                  <div
                    className="mt-5 rounded-xl border p-5"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  >
                    <div className="flex flex-col-reverse items-center justify-between gap-5 sm:flex-row sm:items-start">
                      <div className="w-full flex-1 text-right">
                        <div className="flex items-center gap-1.5 text-xs font-semibold">
                          <ShieldCheck
                            className="h-4 w-4"
                            style={{ color: 'var(--accent-gold-ink)' }}
                          />
                          <span style={{ color: 'var(--accent-gold-ink)' }}>
                            {activePass.source === 'host'
                              ? 'بطاقة معتمدة من الداعي'
                              : 'بطاقة موثّقة في السجل'}
                          </span>
                        </div>

                        <p
                          className="text-xs mt-3"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          اسم الضيف
                        </p>
                        <p
                          className="font-display text-2xl font-bold mt-0.5"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {activePass.guestName}
                        </p>

                        <p
                          className="text-xs mt-3"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          رمز التحقق
                        </p>
                        <p
                          className="font-mono-num text-lg font-semibold mt-0.5"
                          style={{ color: 'var(--accent-gold-ink)' }}
                        >
                          {activePass.passCode}
                        </p>
                      </div>

                      {/* Verifiable QR Code */}
                      <div className="shrink-0 text-center">
                        <div
                          className="inline-flex h-32 w-32 items-center justify-center rounded-xl border bg-white p-2 shadow-xs"
                          style={{ borderColor: 'var(--border-hairline)' }}
                        >
                          {qrDataUrl ? (
                            <img
                              src={qrDataUrl}
                              alt={`رمز QR لبطاقة ${activePass.guestName}`}
                              className="h-full w-full object-contain"
                            />
                          ) : (
                            <QrCode
                              className="h-12 w-12 opacity-40"
                              style={{ color: 'var(--text-primary)' }}
                            />
                          )}
                        </div>
                        <p
                          className="mt-1.5 text-[11px]"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          يُمسح عند بوابة القاعة
                        </p>
                      </div>
                    </div>

                    <div
                      className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t pt-4 text-xs md:text-sm"
                      style={{
                        borderColor: 'var(--border-hairline)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <span>
                        الحالة:{' '}
                        {activePass.attending === 'yes'
                          ? 'مؤكد الحضور'
                          : 'معتذر'}
                      </span>
                      {activePass.attending === 'yes' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num">
                            عدد المقاعد: {activePass.guestsCount}
                          </span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>{config.displayTimeAr}</span>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <a
                      href={buildWhatsappRsvpUrl(config, activePass)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 transition-opacity hover:opacity-90"
                      style={{
                        backgroundColor: 'var(--accent-gold)',
                        color: '#142B4D',
                      }}
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      <span>إرسال التأكيد عبر واتساب</span>
                    </a>

                    <button
                      type="button"
                      disabled={pdfDownloading}
                      onClick={async () => {
                        setPdfDownloading(true);
                        try {
                          await downloadTicketPdf(config, activePass, eventId);
                          setPdfDone(true);
                          window.setTimeout(() => setPdfDone(false), 3000);
                        } finally {
                          setPdfDownloading(false);
                        }
                      }}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-60"
                      style={{
                        borderColor: 'var(--border-hairline)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {pdfDownloading
                          ? 'جارٍ تجهيز الملف...'
                          : pdfDone
                          ? 'تم تحميل بطاقة PDF'
                          : 'تحميل بطاقة الدعوة PDF'}
                      </span>
                    </button>

                    {!config.requireOfficialInvite && (
                      <button
                        type="button"
                        onClick={onClearActivePass}
                        className="min-h-[44px] px-3 py-2 text-sm font-medium cursor-pointer hover:underline"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        تسجيل ضيف آخر
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </RevealOnScroll>
        </div>

        {/* Live Guestbook Wishes Wall */}
        <div id="guestbook" className="lg:col-span-6">
          <RevealOnScroll delay={0.1}>
            <div
              className="rounded-2xl border p-7 backdrop-blur-md md:p-10"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <div
                className="flex flex-wrap items-end justify-between gap-4 border-b pb-5"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <div>
                  <p
                    className="text-xs md:text-sm font-semibold"
                    style={{ color: 'var(--accent-gold-ink)' }}
                  >
                    كلمات المحبة · تضاف فوراً
                  </p>
                  <h2
                    className="font-display mt-2 text-3xl md:text-4xl font-bold"
                    style={{
                      textWrap: 'balance',
                      color: 'var(--text-primary)',
                    }}
                  >
                    سجل التهاني والدعوات
                  </h2>
                </div>

                <div
                  className="flex items-center gap-3 text-xs md:text-sm"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <span className="font-mono-num">
                    {wishesWithText.length} تهنئة
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num">
                    {attendingTotalGuests} ضيف مؤكد
                  </span>
                </div>
              </div>

              <div className="mt-6 space-y-4">
                {wishesWithText.length === 0 ? (
                  <p
                    className="py-10 text-center text-sm"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    كن أول من يكتب تهنئة في سجل الزفاف.
                  </p>
                ) : (
                  wishesWithText.map((item, idx) => (
                    <RevealOnScroll key={item.id} delay={0.05 * Math.min(idx, 5)}>
                      <article
                        className="rounded-xl border p-5"
                        style={{
                          backgroundColor: 'var(--bg-card-solid)',
                          borderColor: 'var(--border-hairline)',
                        }}
                      >
                        <p
                          className="text-base leading-[1.8]"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {item.wish}
                        </p>
                        <div
                          className="mt-3 flex flex-wrap items-center gap-2 text-xs"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          <span
                            className="font-semibold"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {item.guestName}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {item.attending === 'yes'
                              ? `سيحضر (${item.guestsCount})`
                              : 'مباركة عن بُعد'}
                          </span>
                        </div>
                      </article>
                    </RevealOnScroll>
                  ))
                )}
              </div>
            </div>
          </RevealOnScroll>
        </div>
      </div>
    </section>
  );
};
