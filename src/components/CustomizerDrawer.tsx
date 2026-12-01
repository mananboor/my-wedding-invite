import React, { useState } from 'react';
import {
  X,
  Copy,
  Check,
  Download,
  RotateCcw,
  Upload,
  Link2,
  CloudUpload,
} from 'lucide-react';
import { RsvpEntry, ThemePreset, WeddingConfig } from '../types/wedding';
import {
  buildPersonalizedInviteUrl,
  exportConfigJson,
  exportRsvpsCsv,
} from '../utils/calendarAndShare';

interface CustomizerDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  config: WeddingConfig;
  onChangeConfig: (next: WeddingConfig) => void;
  onResetConfig: () => void;
  entries: RsvpEntry[];
}

type DrawerTab = 'details' | 'guests' | 'cloudflare';

export const CustomizerDrawer: React.FC<CustomizerDrawerProps> = ({
  isOpen,
  onClose,
  config,
  onChangeConfig,
  onResetConfig,
  entries,
}) => {
  const [activeTab, setActiveTab] = useState<DrawerTab>('details');
  const [customGuestInput, setCustomGuestInput] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [importError, setImportError] = useState('');

  if (!isOpen) return null;

  const updateField = <K extends keyof WeddingConfig>(
    key: K,
    value: WeddingConfig[K]
  ) => {
    onChangeConfig({ ...config, [key]: value });
  };

  const generatedGuestUrl = buildPersonalizedInviteUrl(customGuestInput);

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
      aria-label="استوديو تخصيص الدعوة والنشر"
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
            <h2 className="font-display text-xl font-bold">
              استوديو تخصيص الدعوة
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              عدّل البيانات وشاهد المعاينة مباشرة قبل النشر على كلاودفلير
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الاستوديو"
            className="flex h-10 w-10 items-center justify-center rounded-lg border transition-colors cursor-pointer"
            style={{
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Segmented Tabs */}
        <div
          className="border-b px-6 py-3"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <div
            className="grid grid-cols-3 gap-1 rounded-xl p-1 border"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <button
              type="button"
              onClick={() => setActiveTab('details')}
              className="min-h-[38px] rounded-lg px-2 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors"
              style={{
                backgroundColor:
                  activeTab === 'details'
                    ? 'var(--accent-primary)'
                    : 'transparent',
                color:
                  activeTab === 'details'
                    ? 'var(--accent-on-primary)'
                    : 'var(--text-secondary)',
              }}
            >
              التفاصيل والمظهر
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('guests')}
              className="min-h-[38px] rounded-lg px-2 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors"
              style={{
                backgroundColor:
                  activeTab === 'guests'
                    ? 'var(--accent-primary)'
                    : 'transparent',
                color:
                  activeTab === 'guests'
                    ? 'var(--accent-on-primary)'
                    : 'var(--text-secondary)',
              }}
            >
              روابط الضيوف
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('cloudflare')}
              className="min-h-[38px] rounded-lg px-2 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors"
              style={{
                backgroundColor:
                  activeTab === 'cloudflare'
                    ? 'var(--accent-primary)'
                    : 'transparent',
                color:
                  activeTab === 'cloudflare'
                    ? 'var(--accent-on-primary)'
                    : 'var(--text-secondary)',
              }}
            >
              النشر على Cloudflare
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {activeTab === 'details' && (
            <>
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
            </>
          )}

          {activeTab === 'guests' && (
            <div className="space-y-6">
              <div>
                <h3 className="font-display text-xl font-bold">
                  مولّد روابط الضيوف الشخصية
                </h3>
                <p
                  className="mt-1.5 text-sm leading-relaxed"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  اكتب اسم الضيف أو العائلة لتوليد رابط دعوة مخصص يرحب بالضيف
                  باسمه مباشرة على واجهة الظرف وفي نموذج تأكيد الحضور.
                </p>
              </div>

              <div>
                <label
                  className="block text-xs font-medium mb-1.5"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  اسم الضيف المدعو
                </label>
                <input
                  type="text"
                  value={customGuestInput}
                  onChange={(e) => setCustomGuestInput(e.target.value)}
                  placeholder="مثال: د. طارق أحمد"
                  className="w-full rounded-lg border px-4 py-3 text-sm"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderColor: 'var(--border-hairline)',
                  }}
                />
              </div>

              <div
                className="rounded-xl border p-4 space-y-3"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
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
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--accent-gold)',
                    color: '#142B4D',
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
                  تصدير قائمة تأكيدات الحضور
                </h4>
                <p
                  className="text-xs mb-4"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  حمّل جدولاً بأسماء جميع المؤكدين والمعتذرين وعدد المرافقين
                  بصيغة CSV متوافقة مع Excel.
                </p>
                <button
                  type="button"
                  onClick={() => exportRsvpsCsv(entries)}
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

          {activeTab === 'cloudflare' && (
            <div className="space-y-6">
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
                    هذه الدعوة مبنية كتطبيق ويب ساكن بالكامل ولا تحتاج إلى خادم
                    قواعد بيانات للنشر.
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

                <div
                  className="border-t pt-4"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <p
                    className="text-xs font-semibold"
                    style={{ color: 'var(--accent-gold-ink)' }}
                  >
                    الخطوة ٠٢
                  </p>
                  <p className="mt-1 text-sm font-medium">
                    الرفع إلى Cloudflare Pages
                  </p>
                  <p
                    className="mt-1 text-xs leading-relaxed"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    من لوحة تحكم Cloudflare اختر Workers &amp; Pages ← Create
                    application ← Pages، ثم اربط مستودع GitHub. إعدادات البناء:
                    Build command ={' '}
                    <code className="font-mono-num">npm run build</code> و Output
                    directory = <code className="font-mono-num">dist</code>.
                  </p>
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
          className="flex items-center justify-between border-t px-6 py-4"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <button
            type="button"
            onClick={onResetConfig}
            className="inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer hover:underline"
            style={{ color: 'var(--text-muted)' }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>استعادة النص الافتراضي</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-lg px-5 py-2 text-xs font-semibold cursor-pointer"
            style={{
              backgroundColor: 'var(--accent-gold)',
              color: '#142B4D',
            }}
          >
            حفظ وإغلاق المعاينة
          </button>
        </div>
      </div>
    </div>
  );
};
