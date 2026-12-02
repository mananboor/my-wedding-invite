import React, { useState, useEffect } from 'react';
import { MessageCircle, CheckCircle2, Ticket, Download } from 'lucide-react';
import { RsvpEntry, WeddingConfig } from '../types/wedding';
import { buildWhatsappRsvpUrl } from '../utils/calendarAndShare';
import { downloadTicketPdf } from '../utils/pdfPass';
import { RevealOnScroll } from './RevealOnScroll';

interface RsvpAndGuestbookProps {
  config: WeddingConfig;
  guestNameFromUrl: string;
  entries: RsvpEntry[];
  onSubmitRsvp: (entry: RsvpEntry) => void;
}

export const RsvpAndGuestbook: React.FC<RsvpAndGuestbookProps> = ({
  config,
  guestNameFromUrl,
  entries,
  onSubmitRsvp,
}) => {
  const [guestName, setGuestName] = useState(guestNameFromUrl);
  const [attending, setAttending] = useState<'yes' | 'no'>('yes');
  const [guestsCount, setGuestsCount] = useState(1);
  const [wish, setWish] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedPass, setSubmittedPass] = useState<RsvpEntry | null>(null);
  const [pdfDownloading, setPdfDownloading] = useState(false);
  const [pdfDone, setPdfDone] = useState(false);

  useEffect(() => {
    if (guestNameFromUrl && !guestName) {
      setGuestName(guestNameFromUrl);
    }
  }, [guestNameFromUrl, guestName]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = guestName.trim();
    if (trimmedName.length < 2) {
      setErrorMsg('يرجى كتابة اسمك الكامل لتأكيد البطاقة.');
      return;
    }
    setErrorMsg('');

    const passCode = `MN-${Math.floor(1000 + Math.random() * 9000)}`;
    const newEntry: RsvpEntry = {
      id: `rsvp-${Date.now()}`,
      guestName: trimmedName,
      attending,
      guestsCount: attending === 'yes' ? guestsCount : 0,
      wish: wish.trim(),
      createdAt: new Date().toISOString(),
      passCode,
    };

    onSubmitRsvp(newEntry);
    setSubmittedPass(newEntry);
    setWish('');
  };

  const wishesWithText = entries.filter((e) => e.wish.trim().length > 0);
  const attendingTotalGuests = entries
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
                تأكيد الحضور · بطاقة الدخول الرقمية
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
                سجّل حضورك لإصدار بطاقة الدخول الرقمية الخاصة بك، ويمكنك إرسالها
                مباشرة عبر واتساب أو طباعتها.
              </p>

              {!submittedPass ? (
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
                    className="w-full min-h-[48px] rounded-lg px-6 py-3 text-sm font-semibold transition-opacity hover:opacity-90 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--accent-gold)',
                      color: '#142B4D',
                    }}
                  >
                    {attending === 'yes'
                      ? 'تأكيد الحضور وإصدار البطاقة الرقمية'
                      : 'إرسال الاعتذار والتهنئة'}
                  </button>
                </form>
              ) : (
                /* Digital Pass Confirmation Card */
                <div
                  className="mt-7 rounded-2xl border p-6"
                  style={{
                    backgroundColor: 'var(--bg-card-solid)',
                    borderColor: 'var(--accent-gold)',
                  }}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2
                        className="h-5 w-5 shrink-0"
                        style={{ color: 'var(--accent-gold-ink)' }}
                      />
                      <div>
                        <p
                          className="text-sm font-semibold"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {submittedPass.attending === 'yes'
                            ? 'تم إصدار بطاقة الدخول الرقمية بنجاح'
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

                  {/* Ticket Body */}
                  <div
                    className="mt-5 rounded-xl border p-5"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  >
                    <div className="flex items-baseline justify-between gap-4">
                      <div>
                        <p
                          className="text-xs"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          اسم الضيف
                        </p>
                        <p
                          className="font-display text-2xl font-bold mt-0.5"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {submittedPass.guestName}
                        </p>
                      </div>
                      <div className="text-left">
                        <p
                          className="text-xs"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          رمز الدعوة
                        </p>
                        <p
                          className="font-mono-num text-lg font-medium mt-0.5"
                          style={{ color: 'var(--accent-gold-ink)' }}
                        >
                          {submittedPass.passCode}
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
                        {submittedPass.attending === 'yes'
                          ? 'مؤكد الحضور'
                          : 'معتذر'}
                      </span>
                      {submittedPass.attending === 'yes' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num">
                            عدد المقاعد: {submittedPass.guestsCount}
                          </span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>{config.displayTimeAr}</span>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <a
                      href={buildWhatsappRsvpUrl(config, submittedPass)}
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
                          await downloadTicketPdf(config, submittedPass);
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

                    <button
                      type="button"
                      onClick={() => setSubmittedPass(null)}
                      className="min-h-[44px] px-3 py-2 text-sm font-medium cursor-pointer hover:underline"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      تسجيل ضيف آخر
                    </button>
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
