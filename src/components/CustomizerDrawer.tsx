import React, { useEffect, useState } from 'react';
import {
  Check,
  CloudUpload,
  Copy,
  Download,
  Layers,
  Link2,
  LogIn,
  LogOut,
  QrCode,
  RotateCcw,
  Save,
  ShieldCheck,
  TicketPlus,
  Upload,
  X,
} from 'lucide-react';
import { EVENT_TEMPLATES } from '../data/defaultWedding';
import {
  EventTemplatePreset,
  RsvpEntry,
  ThemePreset,
  WeddingConfig,
} from '../types/wedding';
import {
  buildPersonalizedInviteUrl,
  exportConfigJson,
  exportRsvpsCsv,
} from '../utils/calendarAndShare';
import {
  buildDirectPassInviteUrl,
  createHostOfficialPass,
  savePublicSettings,
} from '../utils/weddingDb';
import { AdminQrScanner } from './AdminQrScanner';

interface CustomizerDrawerProps {
  eventId?: string | null;
  isOpen: boolean;
  onClose: () => void;
  config: WeddingConfig;
  onChangeConfig: (next: WeddingConfig) => void;
  onResetConfig: () => void;
  passes: RsvpEntry[];
  isVerifiedAdmin: boolean;
  isSuperAdmin: boolean;
  signedInEmail: string | null;
  onSignInAdmin: () => Promise<void>;
  onSignOutAdmin: () => Promise<void>;
  adminAuthError: string;
  initialVerifyId: string;
  onOpenPlatform: () => void;
}

type DrawerTab = 'scanner' | 'details' | 'guests' | 'cloudflare';

export const CustomizerDrawer: React.FC<CustomizerDrawerProps> = ({
  eventId,
  isOpen,
  onClose,
  config,
  onChangeConfig,
  onResetConfig,
  passes,
  isVerifiedAdmin,
  isSuperAdmin,
  signedInEmail,
  onSignInAdmin,
  onSignOutAdmin,
  adminAuthError,
  initialVerifyId,
  onOpenPlatform,
}) => {
  const [activeTab, setActiveTab] = useState<DrawerTab>('scanner');
  const [customGuestInput, setCustomGuestInput] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [importError, setImportError] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState('');

  // Host pre-issued official pass state
  const [vipGuestName, setVipGuestName] = useState('');
  const [vipSeats, setVipSeats] = useState(2);
  const [issuingVip, setIssuingVip] = useState(false);
  const [issuedVipUrl, setIssuedVipUrl] = useState('');
  const [issuedVipCode, setIssuedVipCode] = useState('');
  const [copiedVipUrl, setCopiedVipUrl] = useState(false);
  const [vipError, setVipError] = useState('');

  const isClientAdminOnly = Boolean(eventId) && !isSuperAdmin;
  const visibleTab: DrawerTab = isClientAdminOnly ? 'scanner' : activeTab;

  useEffect(() => {
    if (initialVerifyId || isClientAdminOnly) {
      setActiveTab('scanner');
    }
  }, [initialVerifyId, isClientAdminOnly]);

  if (!isOpen) return null;

  const updateField = <K extends keyof WeddingConfig>(
    key: K,
    value: WeddingConfig[K]
  ) => {
    onChangeConfig({ ...config, [key]: value });
  };

  const generatedGuestUrl = buildPersonalizedInviteUrl(
    customGuestInput,
    eventId
  );

  const handleCopyGuestUrl = async () => {
    try {
      await navigator.clipboard.writeText(generatedGuestUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleCopyBuildCmd = async () => {
    try {
      await navigator.clipboard.writeText('npm run build');
      setCopiedCmd(true);
      window.setTimeout(() => setCopiedCmd(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handlePublishSettings = async (nextConfig = config) => {
    if (!isVerifiedAdmin) return;
    setSavingSettings(true);
    setSettingsSavedMsg('');
    try {
      await savePublicSettings(nextConfig, eventId);
      setSettingsSavedMsg('تم حفظ ونشر الإعدادات لجميع الضيوف بنجاح');
      window.setTimeout(() => setSettingsSavedMsg(''), 3000);
    } catch {
      setSettingsSavedMsg('تعذر الحفظ في قاعدة البيانات، يرجى المحاولة مجدداً.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleIssueVipPass = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = vipGuestName.trim();
    if (trimmed.length < 2) {
      setVipError('يرجى كتابة اسم الضيف الكامل.');
      return;
    }
    setVipError('');
    setIssuingVip(true);
    try {
      const created = await createHostOfficialPass({
        guestName: trimmed,
        guestsCount: vipSeats,
        eventId,
      });
      setIssuedVipCode(created.passCode);
      setIssuedVipUrl(
        buildDirectPassInviteUrl(created.passId, created.guestName, eventId)
      );
      setVipGuestName('');
    } catch {
      setVipError('تعذر إصدار البطاقة، تأكد من تسجيل الدخول بحساب المشرف.');
    } finally {
      setIssuingVip(false);
    }
  };

  const handleCopyVipUrl = async () => {
    if (!issuedVipUrl) return;
    try {
      await navigator.clipboard.writeText(issuedVipUrl);
      setCopiedVipUrl(true);
      window.setTimeout(() => setCopiedVipUrl(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (parsed && parsed.groomName && parsed.brideName) {
          onChangeConfig({ ...config, ...parsed });
          setImportError('');
        } else {
          setImportError('ملف الإعدادات غير مكتمل.');
        }
      } catch {
        setImportError('تعذر قراءة ملف JSON.');
      }
    };
    reader.readAsText(file);
  };

  const themes: { id: ThemePreset; label: string; swatch: string }[] = [
    { id: 'royal', label: 'أزرق ملكي وذهبي', swatch: '#254F8C' },
    { id: 'ivory', label: 'عاجي وأزرق', swatch: '#EEECE4' },
    { id: 'obsidian', label: 'ليلي وذهبي', swatch: '#0E1726' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="لوحة المشرف وفحص البطاقات"
    >
      <div
        className="flex h-full w-full max-w-xl flex-col border-r shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-card-solid)',
          borderColor: 'var(--border-hairline)',
          color: 'var(--text-primary)',
        }}
      >
        {/* Drawer Header */}
        <div
          className="flex items-center justify-between border-b px-6 py-4"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold leading-snug">
              {isClientAdminOnly
                ? `فحص الكود فقط من قبل المشرف لإدارة (${config.groomName} و${config.brideName})`
                : 'لوحة المشرف وبوابة التحقق (QR)'}
            </h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {isClientAdminOnly
                ? 'التحقق من بطاقات دخول الضيوف عند البوابة بهذه المناسبة فقط'
                : eventId
                  ? `إدارة مناسبة: /e/${eventId}`
                  : 'فحص بطاقات الضيوف، إصدار الدعوات الرسمية، وتعديل التفاصيل'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق اللوحة"
            className="flex h-10 w-10 items-center justify-center rounded-lg border transition-colors cursor-pointer"
            style={{
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Admin Google Auth Bar */}
        <div
          className="border-b px-6 py-3 space-y-2.5"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          {isVerifiedAdmin ? (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-emerald-700 font-semibold">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>متصل كمشرف: {signedInEmail}</span>
              </div>
              <div className="flex items-center gap-2">
                {isSuperAdmin && (
                  <button
                    type="button"
                    onClick={onOpenPlatform}
                    className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                    style={{
                      backgroundColor: 'var(--accent-gold)',
                      color: '#142B4D',
                    }}
                  >
                    <Layers className="h-3 w-3" />
                    <span>منصة العملاء</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void onSignOutAdmin()}
                  className="inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium cursor-pointer"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <LogOut className="h-3 w-3" />
                  <span>خروج</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {signedInEmail
                    ? `الحساب (${signedInEmail}) غير مخوّل لإدارة هذه الدعوة.`
                    : 'سجّل الدخول بحساب Google المعتمد للوصول لقائمة البطاقات ومسح الـ QR.'}
                </p>
                <div className="flex items-center gap-2">
                  {signedInEmail && (
                    <button
                      type="button"
                      onClick={() => void onSignOutAdmin()}
                      className="rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer"
                      style={{ borderColor: 'var(--border-hairline)' }}
                    >
                      تبديل الحساب
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void onSignInAdmin()}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold cursor-pointer"
                    style={{
                      backgroundColor: 'var(--accent-gold)',
                      color: '#142B4D',
                    }}
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    <span>دخول المشرف (Google)</span>
                  </button>
                </div>
              </div>
              {adminAuthError && (
                <p className="text-xs font-medium text-red-700">
                  {adminAuthError}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Segmented Tabs (Hidden in client-admin QR-only mode) */}
        {!isClientAdminOnly && (
          <div
            className="border-b px-4 py-3 sm:px-6"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <div
              className="grid grid-cols-4 gap-1 rounded-xl p-1 border"
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <button
                type="button"
                onClick={() => setActiveTab('scanner')}
                className="min-h-[38px] inline-flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] sm:text-xs font-medium whitespace-nowrap cursor-pointer transition-colors"
                style={{
                  backgroundColor:
                    visibleTab === 'scanner'
                      ? 'var(--accent-primary)'
                      : 'transparent',
                  color:
                    visibleTab === 'scanner'
                      ? 'var(--accent-on-primary)'
                      : 'var(--text-secondary)',
                }}
              >
                <QrCode className="h-3.5 w-3.5 hidden sm:inline" />
                <span>فحص QR</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('guests')}
                className="min-h-[38px] rounded-lg px-2 py-1.5 text-[11px] sm:text-xs font-medium whitespace-nowrap cursor-pointer transition-colors"
                style={{
                  backgroundColor:
                    visibleTab === 'guests'
                      ? 'var(--accent-primary)'
                      : 'transparent',
                  color:
                    visibleTab === 'guests'
                      ? 'var(--accent-on-primary)'
                      : 'var(--text-secondary)',
                }}
              >
                الضيوف
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('details')}
                className="min-h-[38px] rounded-lg px-2 py-1.5 text-[11px] sm:text-xs font-medium whitespace-nowrap cursor-pointer transition-colors"
                style={{
                  backgroundColor:
                    visibleTab === 'details'
                      ? 'var(--accent-primary)'
                      : 'transparent',
                  color:
                    visibleTab === 'details'
                      ? 'var(--accent-on-primary)'
                      : 'var(--text-secondary)',
                }}
              >
                التفاصيل
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('cloudflare')}
                className="min-h-[38px] rounded-lg px-2 py-1.5 text-[11px] sm:text-xs font-medium whitespace-nowrap cursor-pointer transition-colors"
                style={{
                  backgroundColor:
                    visibleTab === 'cloudflare'
                      ? 'var(--accent-primary)'
                      : 'transparent',
                  color:
                    visibleTab === 'cloudflare'
                      ? 'var(--accent-on-primary)'
                      : 'var(--text-secondary)',
                }}
              >
                النشر
              </button>
            </div>
          </div>
        )}

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {visibleTab === 'scanner' &&
            (isVerifiedAdmin ? (
              <AdminQrScanner
                eventId={eventId}
                passes={passes}
                initialVerifyId={initialVerifyId}
              />
            ) : (
              <div
                className="rounded-2xl border p-6 text-center space-y-4"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <QrCode
                  className="mx-auto h-10 w-10"
                  style={{ color: 'var(--accent-gold-ink)' }}
                />
                <h3 className="font-display text-xl font-bold">
                  بوابة فحص البطاقات محمية
                </h3>
                <p
                  className="text-sm leading-relaxed"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  لحماية بيانات المدعوين ومنع أي شخص من التحقق أو تعديل حالة
                  الدخول، يرجى تسجيل الدخول بحساب المشرف المعتمد أولاً.
                </p>
                <button
                  type="button"
                  onClick={() => void onSignInAdmin()}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--accent-gold)',
                    color: '#142B4D',
                  }}
                >
                  <LogIn className="h-4 w-4" />
                  <span>تسجيل الدخول بحساب Google</span>
                </button>
              </div>
            ))}

          {!isClientAdminOnly && visibleTab === 'details' && (
            <>
              {eventId && (
                <div>
                  <span
                    className="block text-xs font-medium mb-2.5"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    القالب البصري
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {EVENT_TEMPLATES.map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() =>
                          updateField(
                            'template',
                            tpl.id as EventTemplatePreset
                          )
                        }
                        className="rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer text-right"
                        style={{
                          backgroundColor: 'var(--bg-card)',
                          borderColor:
                            (config.template ?? 'classic') === tpl.id
                              ? 'var(--accent-gold)'
                              : 'var(--border-hairline)',
                        }}
                      >
                        {tpl.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <span
                  className="block text-xs font-medium mb-2.5"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  لوحة الألوان
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {themes.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => updateField('theme', t.id)}
                      className="flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-medium cursor-pointer transition-colors"
                      style={{
                        backgroundColor: 'var(--bg-card)',
                        borderColor:
                          config.theme === t.id
                            ? 'var(--accent-gold)'
                            : 'var(--border-hairline)',
                      }}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-black/15 shrink-0"
                        style={{ backgroundColor: t.swatch }}
                      />
                      <span className="truncate">{t.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label
                    className="block text-xs font-medium mb-1.5"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    اسم العريس
                  </label>
                  <input
                    type="text"
                    value={config.groomName}
                    onChange={(e) => updateField('groomName', e.target.value)}
                    className="w-full rounded-lg border px-3 py-2.5 text-sm"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  />
                </div>
                <div>
                  <label
                    className="block text-xs font-medium mb-1.5"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    اسم العروسة
                  </label>
                  <input
                    type="text"
                    value={config.brideName}
                    onChange={(e) => updateField('brideName', e.target.value)}
                    className="w-full rounded-lg border px-3 py-2.5 text-sm"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  />
                </div>
                <div>
                  <label
                    className="block text-xs font-medium mb-1.5"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    عائلة العريس
                  </label>
                  <input
                    type="text"
                    value={config.groomFamily}
                    onChange={(e) => updateField('groomFamily', e.target.value)}
                    className="w-full rounded-lg border px-3 py-2.5 text-sm"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  />
                </div>
                <div>
                  <label
                    className="block text-xs font-medium mb-1.5"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    عائلة العروسة
                  </label>
                  <input
                    type="text"
                    value={config.brideFamily}
                    onChange={(e) => updateField('brideFamily', e.target.value)}
                    className="w-full rounded-lg border px-3 py-2.5 text-sm"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label
                    className="block text-xs font-medium mb-1.5"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    تاريخ ووقت العد التنازلي
                  </label>
                  <input
                    type="datetime-local"
                    value={config.eventDateIso}
                    onChange={(e) =>
                      updateField('eventDateIso', e.target.value)
                    }
                    className="w-full rounded-lg border px-3 py-2.5 text-sm font-mono-num"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  />
                </div>
                <div>
                  <label
                    className="block text-xs font-medium mb-1.5"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    رقم واتساب لاستلام التأكيدات
                  </label>
                  <input
                    type="text"
                    value={config.whatsappPhone}
                    onChange={(e) =>
                      updateField('whatsappPhone', e.target.value)
                    }
                    placeholder="249XXXXXXXXX"
                    className="w-full rounded-lg border px-3 py-2.5 text-sm font-mono-num"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label
                    className="block text-xs font-medium mb-1.5"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    النص الظاهر للتاريخ
                  </label>
                  <input
                    type="text"
                    value={config.displayDateAr}
                    onChange={(e) =>
                      updateField('displayDateAr', e.target.value)
                    }
                    className="w-full rounded-lg border px-3 py-2.5 text-sm"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  />
                </div>
                <div>
                  <label
                    className="block text-xs font-medium mb-1.5"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    النص الظاهر للوقت
                  </label>
                  <input
                    type="text"
                    value={config.displayTimeAr}
                    onChange={(e) =>
                      updateField('displayTimeAr', e.target.value)
                    }
                    className="w-full rounded-lg border px-3 py-2.5 text-sm"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label
                    className="block text-xs font-medium mb-1.5"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    المدينة
                  </label>
                  <input
                    type="text"
                    value={config.city}
                    onChange={(e) => updateField('city', e.target.value)}
                    className="w-full rounded-lg border px-3 py-2.5 text-sm"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  />
                </div>
                <div>
                  <label
                    className="block text-xs font-medium mb-1.5"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    اسم القاعة والمكان
                  </label>
                  <input
                    type="text"
                    value={config.venueName}
                    onChange={(e) => updateField('venueName', e.target.value)}
                    className="w-full rounded-lg border px-3 py-2.5 text-sm"
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  />
                </div>
              </div>

              <div>
                <label
                  className="block text-xs font-medium mb-1.5"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  رابط خرائط قوقل
                </label>
                <input
                  type="url"
                  value={config.mapsUrl}
                  onChange={(e) => updateField('mapsUrl', e.target.value)}
                  className="w-full rounded-lg border px-3 py-2.5 text-sm font-mono-num"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-hairline)',
                  }}
                />
              </div>

              <div>
                <label
                  className="block text-xs font-medium mb-1.5"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  نص الدعوة الترحيبي
                </label>
                <textarea
                  rows={3}
                  value={config.invitationLead}
                  onChange={(e) =>
                    updateField('invitationLead', e.target.value)
                  }
                  className="w-full rounded-lg border px-3 py-2.5 text-sm"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-hairline)',
                  }}
                />
              </div>

              {isVerifiedAdmin && (
                <div className="pt-2 space-y-2">
                  <button
                    type="button"
                    disabled={savingSettings}
                    onClick={() => void handlePublishSettings()}
                    className="inline-flex w-full min-h-[44px] items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold cursor-pointer disabled:opacity-60"
                    style={{
                      backgroundColor: 'var(--accent-gold)',
                      color: '#142B4D',
                    }}
                  >
                    <Save className="h-4 w-4" />
                    <span>
                      {savingSettings
                        ? 'جارٍ الحفظ في السحابة...'
                        : 'حفظ ونشر التعديلات لجميع الضيوف'}
                    </span>
                  </button>
                  {settingsSavedMsg && (
                    <p
                      className="text-xs text-center font-medium"
                      style={{ color: 'var(--accent-gold-ink)' }}
                    >
                      {settingsSavedMsg}
                    </p>
                  )}
                </div>
              )}
            </>
          )}

          {!isClientAdminOnly && visibleTab === 'guests' && (
            <div className="space-y-6">
              {isVerifiedAdmin && (
                <div
                  className="rounded-xl border p-4 space-y-3"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-hairline)',
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold">
                        قصر الحجز على البطاقات الصادرة منك فقط
                      </h3>
                      <p
                        className="mt-1 text-xs leading-relaxed"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        عند تفعيله، لن يستطيع أي زائر غريب إنشاء بطاقة لنفسه؛
                        ستظهر البطاقات فقط لمن ترسل له رابط بطاقة رسمية مُصدرة من
                        هنا.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const next = {
                          ...config,
                          requireOfficialInvite: !config.requireOfficialInvite,
                        };
                        onChangeConfig(next);
                        void handlePublishSettings(next);
                      }}
                      className="shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
                      style={{
                        backgroundColor: config.requireOfficialInvite
                          ? '#047857'
                          : 'var(--bg-card-solid)',
                        color: config.requireOfficialInvite
                          ? '#FFFFFF'
                          : 'var(--text-primary)',
                        border: '1px solid var(--border-hairline)',
                      }}
                    >
                      {config.requireOfficialInvite ? 'مُفعّل 🔒' : 'مفتوح للضيوف'}
                    </button>
                  </div>
                </div>
              )}

              {isVerifiedAdmin && (
                <form
                  onSubmit={handleIssueVipPass}
                  className="rounded-xl border p-4 space-y-4"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-hairline)',
                  }}
                >
                  <div className="flex items-center gap-2">
                    <TicketPlus
                      className="h-5 w-5"
                      style={{ color: 'var(--accent-gold-ink)' }}
                    />
                    <h3 className="font-display text-lg font-bold">
                      إصدار بطاقة رسمية معتمدة برمز QR
                    </h3>
                  </div>
                  <p
                    className="text-xs leading-relaxed"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    أصدر بطاقة رسمية باسم الضيف وعدد مقاعده وأرسل له رابطها
                    المباشر لكي لا يحتاج لتعبئة نموذج.
                  </p>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <input
                      type="text"
                      value={vipGuestName}
                      onChange={(e) => setVipGuestName(e.target.value)}
                      placeholder="اسم الضيف أو العائلة"
                      className="sm:col-span-2 rounded-lg border px-3 py-2.5 text-sm"
                      style={{
                        backgroundColor: 'var(--bg-card-solid)',
                        borderColor: 'var(--border-hairline)',
                      }}
                    />
                    <select
                      value={vipSeats}
                      onChange={(e) => setVipSeats(Number(e.target.value))}
                      className="rounded-lg border px-3 py-2.5 text-sm font-mono-num"
                      style={{
                        backgroundColor: 'var(--bg-card-solid)',
                        borderColor: 'var(--border-hairline)',
                      }}
                    >
                      {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
                        <option key={n} value={n}>
                          {n} مقعد
                        </option>
                      ))}
                    </select>
                  </div>

                  {vipError && (
                    <p className="text-xs text-red-700 font-medium">{vipError}</p>
                  )}

                  <button
                    type="submit"
                    disabled={issuingVip}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer"
                    style={{
                      backgroundColor: 'var(--accent-gold)',
                      color: '#142B4D',
                    }}
                  >
                    <TicketPlus className="h-4 w-4" />
                    <span>
                      {issuingVip
                        ? 'جارٍ الإصدار...'
                        : 'إصدار بطاقة وحفظها في السجل'}
                    </span>
                  </button>

                  {issuedVipUrl && (
                    <div
                      className="rounded-lg border p-3 space-y-2"
                      style={{
                        backgroundColor: 'var(--bg-card-solid)',
                        borderColor: 'var(--accent-gold)',
                      }}
                    >
                      <p className="text-xs font-semibold">
                        تم إصدار البطاقة ({issuedVipCode}) — انسخ الرابط للضيف:
                      </p>
                      <p
                        dir="ltr"
                        className="break-all text-[11px] font-mono-num opacity-80"
                      >
                        {issuedVipUrl}
                      </p>
                      <button
                        type="button"
                        onClick={() => void handleCopyVipUrl()}
                        className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium cursor-pointer"
                        style={{ borderColor: 'var(--border-hairline)' }}
                      >
                        {copiedVipUrl ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                            <span>تم النسخ</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>نسخ رابط البطاقة الرسمية</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </form>
              )}

              <div>
                <h3 className="font-display text-lg font-bold">
                  مولّد رابط ترحيبي باسم الضيف
                </h3>
                <p
                  className="mt-1 text-xs leading-relaxed"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  يرحب بالضيف باسمه على الظرف ونموذج تأكيد الحضور.
                </p>
              </div>

              <div
                className="rounded-xl border p-4 space-y-3"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <input
                  type="text"
                  value={customGuestInput}
                  onChange={(e) => setCustomGuestInput(e.target.value)}
                  placeholder="مثال: د. طارق أحمد"
                  className="w-full rounded-lg border px-4 py-2.5 text-sm"
                  style={{
                    backgroundColor: 'var(--bg-card-solid)',
                    borderColor: 'var(--border-hairline)',
                  }}
                />
                <div
                  className="flex items-center gap-2 text-xs"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <Link2 className="h-3.5 w-3.5" />
                  <span>الرابط الشخصي الجاهز للمشاركة:</span>
                </div>
                <p
                  dir="ltr"
                  className="break-all rounded-lg p-3 font-mono-num text-xs border"
                  style={{
                    backgroundColor: 'var(--bg-card-solid)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {generatedGuestUrl}
                </p>
                <button
                  type="button"
                  onClick={handleCopyGuestUrl}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-card-solid)',
                    borderColor: 'var(--border-hairline)',
                  }}
                >
                  {copiedLink ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>تم نسخ الرابط الشخصي</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      <span>نسخ رابط الدعوة الشخصي</span>
                    </>
                  )}
                </button>
              </div>

              <div
                className="border-t pt-6"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <h4 className="text-sm font-semibold mb-2">
                  تصدير قائمة البطاقات والحضور
                </h4>
                <p
                  className="text-xs mb-4"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  حمّل جدولاً بأسماء جميع أصحاب البطاقات وعدد المقاعد بصيغة CSV.
                </p>
                <button
                  type="button"
                  onClick={() => exportRsvpsCsv(passes)}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border px-4 py-2 text-xs font-medium cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-hairline)',
                  }}
                >
                  <Download className="h-4 w-4" />
                  <span>تنزيل قائمة الحضور (CSV)</span>
                </button>
              </div>
            </div>
          )}

          {!isClientAdminOnly && visibleTab === 'cloudflare' && (
            <div className="space-y-6">
              {isSuperAdmin && (
                <div
                  className="rounded-xl border p-5 space-y-3"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--accent-gold)',
                  }}
                >
                  <h3 className="font-display text-lg font-bold">
                    منصة إدارة دعوات العملاء (SaaS)
                  </h3>
                  <p
                    className="text-xs leading-relaxed"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    أنشئ روابط دعوات مستقلة لعملائك الجدد من لوحة واحدة دون
                    تعديل الكود أو إعادة النشر.
                  </p>
                  <button
                    type="button"
                    onClick={onOpenPlatform}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer"
                    style={{
                      backgroundColor: 'var(--accent-gold)',
                      color: '#142B4D',
                    }}
                  >
                    <Layers className="h-4 w-4" />
                    <span>فتح لوحة إدارة المنصة الآن</span>
                  </button>
                </div>
              )}

              <div className="flex items-start gap-3">
                <CloudUpload
                  className="h-6 w-6 shrink-0 mt-0.5"
                  style={{ color: 'var(--accent-gold-ink)' }}
                />
                <div>
                  <h3 className="font-display text-xl font-bold">
                    النشر المباشر على Cloudflare Pages
                  </h3>
                  <p
                    className="mt-1 text-sm leading-relaxed"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    التطبيق يعمل بقاعدة بيانات Firebase السحابية للتحقق من
                    البطاقات، ويُنشر كواجهة سريعة عبر Cloudflare Pages.
                  </p>
                </div>
              </div>

              <div
                className="space-y-4 rounded-xl border p-5"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <div>
                  <p
                    className="text-xs font-semibold"
                    style={{ color: 'var(--accent-gold-ink)' }}
                  >
                    الخطوة ٠١
                  </p>
                  <p className="mt-1 text-sm font-medium">
                    توليد ملفات الإنتاج الساكنة
                  </p>
                  <div
                    dir="ltr"
                    className="mt-2 flex items-center justify-between rounded-lg border px-3 py-2 font-mono-num text-xs"
                    style={{
                      backgroundColor: 'var(--bg-card-solid)',
                      borderColor: 'var(--border-hairline)',
                    }}
                  >
                    <span>npm run build</span>
                    <button
                      type="button"
                      onClick={handleCopyBuildCmd}
                      className="cursor-pointer opacity-75 hover:opacity-100"
                      aria-label="نسخ أمر البناء"
                    >
                      {copiedCmd ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div
                className="rounded-xl border p-5 space-y-3"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <h4 className="text-sm font-semibold">
                  نسخ احتياطي لإعدادات الدعوة
                </h4>
                <div className="flex flex-wrap gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => exportConfigJson(config)}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border px-4 py-2 text-xs font-medium cursor-pointer"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>تصدير الإعدادات (JSON)</span>
                  </button>

                  <label
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border px-4 py-2 text-xs font-medium cursor-pointer"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>استيراد ملف JSON</span>
                    <input
                      type="file"
                      accept="application/json"
                      onChange={handleImportJson}
                      className="hidden"
                    />
                  </label>
                </div>
                {importError && (
                  <p className="text-xs text-red-700">{importError}</p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        <div
          className={`flex items-center border-t px-6 py-4 ${
            isClientAdminOnly ? 'justify-end' : 'justify-between'
          }`}
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          {!isClientAdminOnly && (
            <button
              type="button"
              onClick={onResetConfig}
              className="inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer hover:underline"
              style={{ color: 'var(--text-muted)' }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>استعادة النص الافتراضي</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-lg px-5 py-2 text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: 'var(--accent-gold)',
              color: '#142B4D',
            }}
          >
            إغلاق اللوحة
          </button>
        </div>
      </div>
    </div>
  );
};
