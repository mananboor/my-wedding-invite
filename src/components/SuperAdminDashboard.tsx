import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  Film,
  Image as ImageIcon,
  Layers,
  LogIn,
  LogOut,
  PauseCircle,
  PlayCircle,
  Plus,
  QrCode,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { DEFAULT_WEDDING_CONFIG, EVENT_TEMPLATES } from '../data/defaultWedding';
import { HOST_ADMIN_EMAIL } from '../firebase';
import {
  ClientEventAdminInfo,
  ClientEventRecord,
  EventTemplatePreset,
} from '../types/wedding';
import {
  compressImageToDataUrl,
  PreparedMediaAsset,
  readVideoToDataUrl,
} from '../utils/mediaUpload';
import {
  createClientEvent,
  deleteClientEvent,
  fetchEventPrivateAdmin,
  FIRESTORE_ASSET_FLAG,
  setClientEventActive,
  subscribeAllClientEvents,
  updateClientEventMedia,
} from '../utils/weddingDb';

interface SuperAdminDashboardProps {
  isSuperAdmin: boolean;
  signedInEmail: string | null;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  authError: string;
  onExitPlatform: () => void;
}

export const SuperAdminDashboard: React.FC<SuperAdminDashboardProps> = ({
  isSuperAdmin,
  signedInEmail,
  onSignIn,
  onSignOut,
  authError,
  onExitPlatform,
}) => {
  const [events, setEvents] = useState<ClientEventRecord[]>([]);
  const [privateMap, setPrivateMap] = useState<
    Record<string, ClientEventAdminInfo | null>
  >({});
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);

  // Create form fields
  const [slug, setSlug] = useState('');
  const [template, setTemplate] = useState<EventTemplatePreset>('classic');
  const [groomName, setGroomName] = useState('');
  const [brideName, setBrideName] = useState('');
  const [groomFamily, setGroomFamily] = useState('أسرة العريس');
  const [brideFamily, setBrideFamily] = useState('أسرة العروسة');
  const [adminEmail, setAdminEmail] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [packageLabel, setPackageLabel] = useState('الباقة الاحترافية');
  const [eventDateIso, setEventDateIso] = useState('2027-01-15T20:00');
  const [displayDateAr, setDisplayDateAr] = useState('الجمعة ١٥ يناير ٢٠٢٧');
  const [displayTimeAr, setDisplayTimeAr] = useState('الساعة ٨:٠٠ مساءً');
  const [city, setCity] = useState('الخرطوم');
  const [venueName, setVenueName] = useState('');
  const [mapsUrl, setMapsUrl] = useState('https://maps.google.com');
  const [whatsappPhone, setWhatsappPhone] = useState('');
  const [customBgUrl, setCustomBgUrl] = useState('');
  const [customStoryImgUrl, setCustomStoryImgUrl] = useState('');
  const [customVideoUrl, setCustomVideoUrl] = useState('');
  const [bgAsset, setBgAsset] = useState<PreparedMediaAsset | null>(null);
  const [storyAsset, setStoryAsset] = useState<PreparedMediaAsset | null>(null);
  const [videoAsset, setVideoAsset] = useState<PreparedMediaAsset | null>(null);
  const [mediaPrepError, setMediaPrepError] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const [lastCreatedSlug, setLastCreatedSlug] = useState('');

  // Inline media editor for existing client events
  const [editingMediaEventId, setEditingMediaEventId] = useState<string | null>(
    null
  );
  const [editBgUrl, setEditBgUrl] = useState('');
  const [editStoryUrl, setEditStoryUrl] = useState('');
  const [editVideoUrl, setEditVideoUrl] = useState('');
  const [editBgAsset, setEditBgAsset] = useState<PreparedMediaAsset | null>(null);
  const [editStoryAsset, setEditStoryAsset] =
    useState<PreparedMediaAsset | null>(null);
  const [editVideoAsset, setEditVideoAsset] =
    useState<PreparedMediaAsset | null>(null);
  const [editClearBg, setEditClearBg] = useState(false);
  const [editClearStory, setEditClearStory] = useState(false);
  const [editClearVideo, setEditClearVideo] = useState(false);
  const [editMediaError, setEditMediaError] = useState('');
  const [savingMedia, setSavingMedia] = useState(false);
  const [savedMediaEventId, setSavedMediaEventId] = useState<string | null>(
    null
  );

  useEffect(() => {
    if (!isSuperAdmin) {
      setEvents([]);
      return;
    }
    const unsub = subscribeAllClientEvents((list) => {
      setEvents(list);
    });
    return unsub;
  }, [isSuperAdmin]);

  useEffect(() => {
    if (!isSuperAdmin || events.length === 0) return;
    let cancelled = false;
    events.forEach((ev) => {
      if (ev.eventId in privateMap) return;
      fetchEventPrivateAdmin(ev.eventId)
        .then((info) => {
          if (!cancelled) {
            setPrivateMap((prev) => ({ ...prev, [ev.eventId]: info }));
          }
        })
        .catch(() => {
          if (!cancelled) {
            setPrivateMap((prev) => ({ ...prev, [ev.eventId]: null }));
          }
        });
    });
    return () => {
      cancelled = true;
    };
  }, [isSuperAdmin, events, privateMap]);

  const cleanSlugPreview = slug
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

  const copyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleCreateBgFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setMediaPrepError('');
    try {
      const prepared = await compressImageToDataUrl(file);
      setBgAsset(prepared);
      setCustomBgUrl('');
    } catch (err) {
      setMediaPrepError(
        err instanceof Error ? err.message : 'تعذر معالجة صورة الخلفية.'
      );
    }
  };

  const handleCreateStoryFile = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setMediaPrepError('');
    try {
      const prepared = await compressImageToDataUrl(file);
      setStoryAsset(prepared);
      setCustomStoryImgUrl('');
    } catch (err) {
      setMediaPrepError(
        err instanceof Error ? err.message : 'تعذر معالجة صورة الدعوة.'
      );
    }
  };

  const handleCreateVideoFile = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setMediaPrepError('');
    try {
      const prepared = await readVideoToDataUrl(file);
      setVideoAsset(prepared);
      setCustomVideoUrl('');
    } catch (err) {
      setMediaPrepError(
        err instanceof Error ? err.message : 'تعذر تجهيز ملف الفيديو.'
      );
    }
  };

  const openMediaEditor = (ev: ClientEventRecord) => {
    if (editingMediaEventId === ev.eventId) {
      setEditingMediaEventId(null);
      return;
    }
    setEditingMediaEventId(ev.eventId);
    setEditBgUrl(
      ev.config.customBgUrl && ev.config.customBgUrl !== FIRESTORE_ASSET_FLAG
        ? ev.config.customBgUrl
        : ''
    );
    setEditStoryUrl(
      ev.config.customStoryImgUrl &&
        ev.config.customStoryImgUrl !== FIRESTORE_ASSET_FLAG
        ? ev.config.customStoryImgUrl
        : ''
    );
    setEditVideoUrl(
      ev.config.customVideoUrl &&
        ev.config.customVideoUrl !== FIRESTORE_ASSET_FLAG
        ? ev.config.customVideoUrl
        : ''
    );
    setEditBgAsset(null);
    setEditStoryAsset(null);
    setEditVideoAsset(null);
    setEditClearBg(false);
    setEditClearStory(false);
    setEditClearVideo(false);
    setEditMediaError('');
  };

  const handleEditBgFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setEditMediaError('');
    try {
      const prepared = await compressImageToDataUrl(file);
      setEditBgAsset(prepared);
      setEditBgUrl('');
      setEditClearBg(false);
    } catch (err) {
      setEditMediaError(
        err instanceof Error ? err.message : 'تعذر معالجة صورة الخلفية.'
      );
    }
  };

  const handleEditStoryFile = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setEditMediaError('');
    try {
      const prepared = await compressImageToDataUrl(file);
      setEditStoryAsset(prepared);
      setEditStoryUrl('');
      setEditClearStory(false);
    } catch (err) {
      setEditMediaError(
        err instanceof Error ? err.message : 'تعذر معالجة صورة الدعوة.'
      );
    }
  };

  const handleEditVideoFile = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setEditMediaError('');
    try {
      const prepared = await readVideoToDataUrl(file);
      setEditVideoAsset(prepared);
      setEditVideoUrl('');
      setEditClearVideo(false);
    } catch (err) {
      setEditMediaError(
        err instanceof Error ? err.message : 'تعذر تجهيز ملف الفيديو.'
      );
    }
  };

  const handleSaveEventMedia = async (ev: ClientEventRecord) => {
    setEditMediaError('');
    setSavingMedia(true);
    try {
      const keepExistingBg =
        !editBgAsset &&
        !editClearBg &&
        !editBgUrl.trim() &&
        ev.config.customBgUrl === FIRESTORE_ASSET_FLAG;
      const keepExistingStory =
        !editStoryAsset &&
        !editClearStory &&
        !editStoryUrl.trim() &&
        ev.config.customStoryImgUrl === FIRESTORE_ASSET_FLAG;
      const keepExistingVideo =
        !editVideoAsset &&
        !editClearVideo &&
        !editVideoUrl.trim() &&
        ev.config.customVideoUrl === FIRESTORE_ASSET_FLAG;

      await updateClientEventMedia({
        eventId: ev.eventId,
        customBgUrl: keepExistingBg ? FIRESTORE_ASSET_FLAG : editBgUrl.trim(),
        customStoryImgUrl: keepExistingStory
          ? FIRESTORE_ASSET_FLAG
          : editStoryUrl.trim(),
        customVideoUrl: keepExistingVideo
          ? FIRESTORE_ASSET_FLAG
          : editVideoUrl.trim(),
        bgAsset: editBgAsset,
        storyAsset: editStoryAsset,
        videoAsset: editVideoAsset,
        clearBg: editClearBg,
        clearStory: editClearStory,
        clearVideo: editClearVideo,
      });

      setEditingMediaEventId(null);
      setSavedMediaEventId(ev.eventId);
      window.setTimeout(() => setSavedMediaEventId(null), 2500);
    } catch (err) {
      setEditMediaError(
        err instanceof Error ? err.message : 'تعذر حفظ الوسائط في السحابة.'
      );
    } finally {
      setSavingMedia(false);
    }
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError('');
    if (!cleanSlugPreview || cleanSlugPreview.length < 3) {
      setCreateError('يرجى كتابة معرف رابط بالإنجليزية (3 أحرف على الأقل) مثل: ahmed-sara');
      return;
    }
    if (!groomName.trim() || !brideName.trim()) {
      setCreateError('يرجى كتابة اسم العريس واسم العروسة.');
      return;
    }
    if (!venueName.trim()) {
      setCreateError('يرجى كتابة اسم القاعة.');
      return;
    }
    if (!adminEmail.trim().includes('@')) {
      setCreateError('يرجى إدخال بريد Gmail صحيح للعميل ليتمكن من مسح بطاقات QR.');
      return;
    }

    const templateObj = EVENT_TEMPLATES.find((t) => t.id === template);
    const defaultTheme = templateObj?.defaultTheme ?? 'royal';
    const monogram = `${groomName.trim().charAt(0)} · ${brideName.trim().charAt(0)}`;

    setCreating(true);
    try {
      await createClientEvent({
        eventId: cleanSlugPreview,
        template,
        adminEmail: adminEmail.trim(),
        clientPhone: clientPhone.trim(),
        packageLabel: packageLabel.trim(),
        bgAsset,
        videoAsset,
        storyAsset,
        config: {
          ...DEFAULT_WEDDING_CONFIG,
          template,
          theme: defaultTheme,
          groomName: groomName.trim(),
          brideName: brideName.trim(),
          groomFamily: groomFamily.trim() || 'أسرة العريس',
          brideFamily: brideFamily.trim() || 'أسرة العروسة',
          monogram,
          invitationLead: `نتشرف بدعوتكم لحضور حفل زفاف ${groomName.trim()} و${brideName.trim()} وتناول طعام العشاء، مشاركين إيانا فرحة العمر في أمسية تفيض بالمحبة والامتنان.`,
          eventDateIso,
          displayDateAr: displayDateAr.trim(),
          displayTimeAr: displayTimeAr.trim(),
          city: city.trim(),
          venueName: venueName.trim(),
          venueAddress: `${venueName.trim()} — ${city.trim()}`,
          mapsUrl: mapsUrl.trim() || 'https://maps.google.com',
          whatsappPhone: whatsappPhone.trim(),
          customBgUrl: customBgUrl.trim(),
          customVideoUrl: customVideoUrl.trim(),
          customStoryImgUrl: customStoryImgUrl.trim(),
          requireOfficialInvite: false,
        },
      });
      setLastCreatedSlug(cleanSlugPreview);
      setSlug('');
      setGroomName('');
      setBrideName('');
      setAdminEmail('');
      setClientPhone('');
      setVenueName('');
      setCustomBgUrl('');
      setCustomStoryImgUrl('');
      setCustomVideoUrl('');
      setBgAsset(null);
      setStoryAsset(null);
      setVideoAsset(null);
      setMediaPrepError('');
      setShowCreateForm(false);
    } catch (err) {
      setCreateError(
        err instanceof Error
          ? err.message
          : 'تعذر إنشاء المناسبة، تأكد أن معرف الرابط غير مكرر.'
      );
    } finally {
      setCreating(false);
    }
  };

  const filteredEvents = events.filter((ev) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      ev.eventId.toLowerCase().includes(q) ||
      ev.config.groomName.toLowerCase().includes(q) ||
      ev.config.brideName.toLowerCase().includes(q) ||
      ev.config.venueName.toLowerCase().includes(q)
    );
  });

  const activeCount = events.filter((e) => e.active).length;

  return (
    <div
      dir="rtl"
      className="min-h-screen"
      style={{
        backgroundColor: '#0E1726',
        color: '#F5F2EA',
      }}
    >
      {/* Top Bar */}
      <header
        className="border-b px-5 py-4 md:px-10"
        style={{
          backgroundColor: 'rgba(14, 23, 38, 0.94)',
          borderColor: 'rgba(245, 242, 234, 0.14)',
        }}
      >
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-xl"
              style={{ backgroundColor: '#F2B204', color: '#142B4D' }}
            >
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-xl md:text-2xl font-bold">
                منصة إدارة الدعوات التجارية (SaaS)
              </h1>
              <p className="text-xs text-[#93A2B8]">
                أنشئ دعوات العملاء بروابط مستقلة وإدارة QR لكل مناسبة
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onExitPlatform}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-4 py-2 text-xs font-medium cursor-pointer"
              style={{ borderColor: 'rgba(245, 242, 234, 0.2)' }}
            >
              <ArrowRight className="h-3.5 w-3.5" />
              <span>العودة لدعوة د. مهند ود. نور</span>
            </button>
            {signedInEmail && (
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer text-[#D3DFEF]"
                style={{ borderColor: 'rgba(245, 242, 234, 0.2)' }}
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>خروج</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1280px] px-5 py-8 md:px-10 space-y-8">
        {!isSuperAdmin ? (
          <div
            className="mx-auto max-w-md rounded-2xl border p-8 text-center space-y-4"
            style={{
              backgroundColor: '#16233A',
              borderColor: 'rgba(245, 242, 234, 0.14)',
            }}
          >
            <ShieldCheck className="mx-auto h-10 w-10 text-[#F2B204]" />
            <h2 className="font-display text-2xl font-bold">
              دخول مالك المنصة فقط
            </h2>
            <p className="text-sm text-[#CFD7E3] leading-relaxed">
              {signedInEmail
                ? `الحساب الحالي (${signedInEmail}) غير مخوّل لإدارة المنصة. يرجى تسجيل الدخول بحساب (${HOST_ADMIN_EMAIL}).`
                : `سجّل الدخول بحساب مالك المنصة (${HOST_ADMIN_EMAIL}) لإنشاء وإدارة دعوات العملاء.`}
            </p>
            {authError && (
              <p className="text-xs font-medium text-red-400">{authError}</p>
            )}
            <button
              type="button"
              onClick={() => void onSignIn()}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-lg px-6 py-2.5 text-sm font-semibold cursor-pointer"
              style={{ backgroundColor: '#F2B204', color: '#142B4D' }}
            >
              <LogIn className="h-4 w-4" />
              <span>تسجيل الدخول بحساب Google</span>
            </button>
          </div>
        ) : (
          <>
            {/* Overview Stats + Create Button */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="grid grid-cols-3 gap-3 flex-1 max-w-xl">
                <div
                  className="rounded-xl border p-4"
                  style={{
                    backgroundColor: '#16233A',
                    borderColor: 'rgba(245, 242, 234, 0.14)',
                  }}
                >
                  <p className="font-mono-num text-2xl font-bold text-[#F2B204]">
                    {events.length + 1}
                  </p>
                  <p className="text-xs text-[#93A2B8] mt-1">إجمالي الدعوات</p>
                </div>
                <div
                  className="rounded-xl border p-4"
                  style={{
                    backgroundColor: '#16233A',
                    borderColor: 'rgba(245, 242, 234, 0.14)',
                  }}
                >
                  <p className="font-mono-num text-2xl font-bold text-emerald-400">
                    {activeCount + 1}
                  </p>
                  <p className="text-xs text-[#93A2B8] mt-1">نشطة الآن</p>
                </div>
                <div
                  className="rounded-xl border p-4"
                  style={{
                    backgroundColor: '#16233A',
                    borderColor: 'rgba(245, 242, 234, 0.14)',
                  }}
                >
                  <p className="font-mono-num text-2xl font-bold">
                    {EVENT_TEMPLATES.length}
                  </p>
                  <p className="text-xs text-[#93A2B8] mt-1">قوالب جاهزة</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowCreateForm((v) => !v)}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold cursor-pointer shadow-lg"
                style={{ backgroundColor: '#F2B204', color: '#142B4D' }}
              >
                <Plus className="h-5 w-5" />
                <span>
                  {showCreateForm ? 'إخفاء النموذج' : 'إنشاء دعوة عميل جديدة'}
                </span>
              </button>
            </div>

            {lastCreatedSlug && (
              <div
                className="rounded-xl border p-5 space-y-3"
                style={{
                  backgroundColor: '#132B24',
                  borderColor: 'rgba(52, 211, 153, 0.4)',
                }}
              >
                <div className="flex items-center gap-2 text-emerald-300 font-bold text-sm">
                  <Sparkles className="h-4 w-4" />
                  <span>تم إنشاء الدعوة (/e/{lastCreatedSlug}) بنجاح!</span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      void copyText(
                        `${window.location.origin}/e/${lastCreatedSlug}`,
                        'last-guest'
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>
                      {copiedKey === 'last-guest'
                        ? 'تم نسخ رابط الضيوف'
                        : 'نسخ رابط الضيوف'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void copyText(
                        `${window.location.origin}/e/${lastCreatedSlug}?admin=1`,
                        'last-admin'
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/40 px-4 py-2 text-xs font-semibold text-emerald-200 cursor-pointer"
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    <span>
                      {copiedKey === 'last-admin'
                        ? 'تم نسخ رابط لوحة العميل'
                        : 'نسخ رابط لوحة العميل (QR)'}
                    </span>
                  </button>
                </div>
              </div>
            )}

            {/* Create Client Event Form */}
            {showCreateForm && (
              <form
                onSubmit={handleCreateEvent}
                className="rounded-2xl border p-6 md:p-8 space-y-6"
                style={{
                  backgroundColor: '#16233A',
                  borderColor: 'rgba(242, 178, 4, 0.35)',
                }}
              >
                <h2 className="font-display text-2xl font-bold">
                  تجهيز دعوة زفاف جديدة لعميل
                </h2>

                {/* Template Selection */}
                <div>
                  <span className="block text-xs font-medium text-[#CFD7E3] mb-2.5">
                    اختر القالب البصري للدعوة
                  </span>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {EVENT_TEMPLATES.map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => setTemplate(tpl.id)}
                        className="rounded-xl border p-3.5 text-right transition-colors cursor-pointer"
                        style={{
                          backgroundColor:
                            template === tpl.id
                              ? 'rgba(242, 178, 4, 0.14)'
                              : '#0E1726',
                          borderColor:
                            template === tpl.id
                              ? '#F2B204'
                              : 'rgba(245, 242, 234, 0.14)',
                        }}
                      >
                        <p className="text-sm font-bold text-[#FAF8F3]">
                          {tpl.label}
                        </p>
                        <p className="mt-1 text-[11px] leading-relaxed text-[#93A2B8]">
                          {tpl.subtitle}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* URL Slug & Admin Email */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[#CFD7E3] mb-1.5">
                      معرف الرابط بالإنجليزية (Slug)
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      required
                      value={slug}
                      onChange={(e) => setSlug(e.target.value)}
                      placeholder="ahmed-sara"
                      className="w-full rounded-lg border px-3 py-2.5 text-sm font-mono-num"
                      style={{
                        backgroundColor: '#0E1726',
                        borderColor: 'rgba(245, 242, 234, 0.16)',
                      }}
                    />
                    <p dir="ltr" className="mt-1 text-[11px] text-[#93A2B8]">
                      {window.location.origin}/e/{cleanSlugPreview || 'slug'}
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#CFD7E3] mb-1.5">
                      بريد العميل (Gmail) لفحص الـ QR وإدارة دعوته
                    </label>
                    <input
                      type="email"
                      dir="ltr"
                      required
                      value={adminEmail}
                      onChange={(e) => setAdminEmail(e.target.value)}
                      placeholder="client@gmail.com"
                      className="w-full rounded-lg border px-3 py-2.5 text-sm font-mono-num"
                      style={{
                        backgroundColor: '#0E1726',
                        borderColor: 'rgba(245, 242, 234, 0.16)',
                      }}
                    />
                  </div>
                </div>

                {/* Couple & Families */}
                <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                  <div>
                    <label className="block text-xs text-[#CFD7E3] mb-1.5">
                      اسم العريس
                    </label>
                    <input
                      type="text"
                      required
                      value={groomName}
                      onChange={(e) => setGroomName(e.target.value)}
                      placeholder="مثال: أحمد"
                      className="w-full rounded-lg border px-3 py-2.5 text-sm"
                      style={{
                        backgroundColor: '#0E1726',
                        borderColor: 'rgba(245, 242, 234, 0.16)',
                      }}
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#CFD7E3] mb-1.5">
                      اسم العروسة
                    </label>
                    <input
                      type="text"
                      required
                      value={brideName}
                      onChange={(e) => setBrideName(e.target.value)}
                      placeholder="مثال: سارة"
                      className="w-full rounded-lg border px-3 py-2.5 text-sm"
                      style={{
                        backgroundColor: '#0E1726',
                        borderColor: 'rgba(245, 242, 234, 0.16)',
                      }}
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#CFD7E3] mb-1.5">
                      عائلة العريس
                    </label>
                    <input
                      type="text"
                      value={groomFamily}
                      onChange={(e) => setGroomFamily(e.target.value)}
                      className="w-full rounded-lg border px-3 py-2.5 text-sm"
                      style={{
                        backgroundColor: '#0E1726',
                        borderColor: 'rgba(245, 242, 234, 0.16)',
                      }}
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#CFD7E3] mb-1.5">
                      عائلة العروسة
                    </label>
                    <input
                      type="text"
                      value={brideFamily}
                      onChange={(e) => setBrideFamily(e.target.value)}
                      className="w-full rounded-lg border px-3 py-2.5 text-sm"
                      style={{
                        backgroundColor: '#0E1726',
                        borderColor: 'rgba(245, 242, 234, 0.16)',
                      }}
                    />
                  </div>
                </div>

                {/* Date & Venue */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div>
                    <label className="block text-xs text-[#CFD7E3] mb-1.5">
                      التاريخ والوقت (للعد التنازلي)
                    </label>
                    <input
                      type="datetime-local"
                      value={eventDateIso}
                      onChange={(e) => setEventDateIso(e.target.value)}
                      className="w-full rounded-lg border px-3 py-2.5 text-sm font-mono-num"
                      style={{
                        backgroundColor: '#0E1726',
                        borderColor: 'rgba(245, 242, 234, 0.16)',
                      }}
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#CFD7E3] mb-1.5">
                      النص الظاهر للتاريخ
                    </label>
                    <input
                      type="text"
                      value={displayDateAr}
                      onChange={(e) => setDisplayDateAr(e.target.value)}
                      className="w-full rounded-lg border px-3 py-2.5 text-sm"
                      style={{
                        backgroundColor: '#0E1726',
                        borderColor: 'rgba(245, 242, 234, 0.16)',
                      }}
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#CFD7E3] mb-1.5">
                      النص الظاهر للوقت
                    </label>
                    <input
                      type="text"
                      value={displayTimeAr}
                      onChange={(e) => setDisplayTimeAr(e.target.value)}
                      className="w-full rounded-lg border px-3 py-2.5 text-sm"
                      style={{
                        backgroundColor: '#0E1726',
                        borderColor: 'rgba(245, 242, 234, 0.16)',
                      }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div>
                    <label className="block text-xs text-[#CFD7E3] mb-1.5">
                      اسم القاعة
                    </label>
                    <input
                      type="text"
                      required
                      value={venueName}
                      onChange={(e) => setVenueName(e.target.value)}
                      placeholder="مثال: قاعة اللؤلؤة"
                      className="w-full rounded-lg border px-3 py-2.5 text-sm"
                      style={{
                        backgroundColor: '#0E1726',
                        borderColor: 'rgba(245, 242, 234, 0.16)',
                      }}
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#CFD7E3] mb-1.5">
                      المدينة
                    </label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full rounded-lg border px-3 py-2.5 text-sm"
                      style={{
                        backgroundColor: '#0E1726',
                        borderColor: 'rgba(245, 242, 234, 0.16)',
                      }}
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#CFD7E3] mb-1.5">
                      رابط خرائط قوقل
                    </label>
                    <input
                      type="url"
                      dir="ltr"
                      value={mapsUrl}
                      onChange={(e) => setMapsUrl(e.target.value)}
                      className="w-full rounded-lg border px-3 py-2.5 text-sm font-mono-num"
                      style={{
                        backgroundColor: '#0E1726',
                        borderColor: 'rgba(245, 242, 234, 0.16)',
                      }}
                    />
                  </div>
                </div>

                {/* Sales Tracking & WhatsApp */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div>
                    <label className="block text-xs text-[#CFD7E3] mb-1.5">
                      واتساب العروسين (لتلقي التأكيدات)
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={whatsappPhone}
                      onChange={(e) => setWhatsappPhone(e.target.value)}
                      placeholder="249XXXXXXXXX"
                      className="w-full rounded-lg border px-3 py-2.5 text-sm font-mono-num"
                      style={{
                        backgroundColor: '#0E1726',
                        borderColor: 'rgba(245, 242, 234, 0.16)',
                      }}
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#CFD7E3] mb-1.5">
                      هاتف العميل (خاص بك للمتابعة)
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={clientPhone}
                      onChange={(e) => setClientPhone(e.target.value)}
                      placeholder="09XXXXXXXX"
                      className="w-full rounded-lg border px-3 py-2.5 text-sm font-mono-num"
                      style={{
                        backgroundColor: '#0E1726',
                        borderColor: 'rgba(245, 242, 234, 0.16)',
                      }}
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#CFD7E3] mb-1.5">
                      الباقة المباعة
                    </label>
                    <input
                      type="text"
                      value={packageLabel}
                      onChange={(e) => setPackageLabel(e.target.value)}
                      className="w-full rounded-lg border px-3 py-2.5 text-sm"
                      style={{
                        backgroundColor: '#0E1726',
                        borderColor: 'rgba(245, 242, 234, 0.16)',
                      }}
                    />
                  </div>
                </div>

                {/* Custom Background Image & Envelope Video */}
                <div
                  className="rounded-xl border p-4 md:p-5 space-y-4"
                  style={{
                    backgroundColor: '#0E1726',
                    borderColor: 'rgba(245, 242, 234, 0.14)',
                  }}
                >
                  <div>
                    <h3 className="text-sm font-bold text-[#FAF8F3]">
                      الوسائط المخصصة للدعوة (اختياري)
                    </h3>
                    <p className="mt-1 text-xs text-[#93A2B8]">
                      يمكنك رفع صورة خلفية المتصفح، وصورة البطاقة داخل الدعوة، وفيديو فتح الظرف، أو تركها لاستخدام تصميم القالب الافتراضي.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                    {/* Background Image */}
                    <div
                      className="rounded-lg border p-3.5 space-y-2.5"
                      style={{ borderColor: 'rgba(245, 242, 234, 0.12)' }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F2B204]">
                          <ImageIcon className="h-4 w-4" />
                          <span>صورة خلفية المتصفح</span>
                        </span>
                        {(bgAsset || customBgUrl) && (
                          <button
                            type="button"
                            onClick={() => {
                              setBgAsset(null);
                              setCustomBgUrl('');
                            }}
                            className="inline-flex items-center gap-1 text-[11px] text-red-400 cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                            <span>إزالة</span>
                          </button>
                        )}
                      </div>

                      <label
                        className="flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-dashed px-3 py-2 text-xs font-medium cursor-pointer hover:border-[#F2B204]"
                        style={{ borderColor: 'rgba(242, 178, 4, 0.45)' }}
                      >
                        <Upload className="h-3.5 w-3.5 text-[#F2B204]" />
                        <span>
                          {bgAsset
                            ? `تم تجهيز الصورة (${bgAsset.sizeKb} KB)`
                            : 'رفع صورة الخلفية'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => void handleCreateBgFile(e)}
                          className="hidden"
                        />
                      </label>

                      {bgAsset ? (
                        <img
                          src={bgAsset.dataUrl}
                          alt="معاينة الخلفية"
                          className="h-24 w-full rounded-lg object-cover border border-white/10"
                        />
                      ) : (
                        <input
                          type="url"
                          dir="ltr"
                          value={customBgUrl}
                          onChange={(e) => setCustomBgUrl(e.target.value)}
                          placeholder="أو الصق رابط صورة مباشر (https://...)"
                          className="w-full rounded-lg border px-3 py-2 text-xs font-mono-num"
                          style={{
                            backgroundColor: '#16233A',
                            borderColor: 'rgba(245, 242, 234, 0.14)',
                          }}
                        />
                      )}
                    </div>

                    {/* Story Card Photo Inside Invitation */}
                    <div
                      className="rounded-lg border p-3.5 space-y-2.5"
                      style={{ borderColor: 'rgba(245, 242, 234, 0.12)' }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F2B204]">
                          <ImageIcon className="h-4 w-4" />
                          <span>صورة داخل الدعوة</span>
                        </span>
                        {(storyAsset || customStoryImgUrl) && (
                          <button
                            type="button"
                            onClick={() => {
                              setStoryAsset(null);
                              setCustomStoryImgUrl('');
                            }}
                            className="inline-flex items-center gap-1 text-[11px] text-red-400 cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                            <span>إزالة</span>
                          </button>
                        )}
                      </div>

                      <label
                        className="flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-dashed px-3 py-2 text-xs font-medium cursor-pointer hover:border-[#F2B204]"
                        style={{ borderColor: 'rgba(242, 178, 4, 0.45)' }}
                      >
                        <Upload className="h-3.5 w-3.5 text-[#F2B204]" />
                        <span>
                          {storyAsset
                            ? `تم تجهيز الصورة (${storyAsset.sizeKb} KB)`
                            : 'رفع صورة العروسين/الدعوة'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => void handleCreateStoryFile(e)}
                          className="hidden"
                        />
                      </label>

                      {storyAsset ? (
                        <img
                          src={storyAsset.dataUrl}
                          alt="معاينة صورة الدعوة"
                          className="h-24 w-full rounded-lg object-cover border border-white/10"
                        />
                      ) : (
                        <input
                          type="url"
                          dir="ltr"
                          value={customStoryImgUrl}
                          onChange={(e) => setCustomStoryImgUrl(e.target.value)}
                          placeholder="أو الصق رابط صورة مباشر (https://...)"
                          className="w-full rounded-lg border px-3 py-2 text-xs font-mono-num"
                          style={{
                            backgroundColor: '#16233A',
                            borderColor: 'rgba(245, 242, 234, 0.14)',
                          }}
                        />
                      )}
                    </div>

                    {/* Envelope Opening Video */}
                    <div
                      className="rounded-lg border p-3.5 space-y-2.5"
                      style={{ borderColor: 'rgba(245, 242, 234, 0.12)' }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F2B204]">
                          <Film className="h-4 w-4" />
                          <span>فيديو فتح الظرف</span>
                        </span>
                        {(videoAsset || customVideoUrl) && (
                          <button
                            type="button"
                            onClick={() => {
                              setVideoAsset(null);
                              setCustomVideoUrl('');
                            }}
                            className="inline-flex items-center gap-1 text-[11px] text-red-400 cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                            <span>إزالة</span>
                          </button>
                        )}
                      </div>

                      <label
                        className="flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-dashed px-3 py-2 text-xs font-medium cursor-pointer hover:border-[#F2B204]"
                        style={{ borderColor: 'rgba(242, 178, 4, 0.45)' }}
                      >
                        <Upload className="h-3.5 w-3.5 text-[#F2B204]" />
                        <span>
                          {videoAsset
                            ? `تم تجهيز الفيديو (${videoAsset.sizeKb} KB)`
                            : 'رفع فيديو قصير MP4 (أقل من 690 KB)'}
                        </span>
                        <input
                          type="file"
                          accept="video/mp4,video/webm"
                          onChange={(e) => void handleCreateVideoFile(e)}
                          className="hidden"
                        />
                      </label>

                      {!videoAsset && (
                        <input
                          type="url"
                          dir="ltr"
                          value={customVideoUrl}
                          onChange={(e) => setCustomVideoUrl(e.target.value)}
                          placeholder="أو رابط MP4 مباشر للفيديوهات الأكبر (https://...)"
                          className="w-full rounded-lg border px-3 py-2 text-xs font-mono-num"
                          style={{
                            backgroundColor: '#16233A',
                            borderColor: 'rgba(245, 242, 234, 0.14)',
                          }}
                        />
                      )}
                    </div>
                  </div>

                  {mediaPrepError && (
                    <p className="text-xs font-medium text-red-400">
                      {mediaPrepError}
                    </p>
                  )}
                </div>

                {createError && (
                  <p className="text-xs font-medium text-red-400">
                    {createError}
                  </p>
                )}

                <div className="flex flex-wrap gap-3">
                  <button
                    type="submit"
                    disabled={creating}
                    className="min-h-[46px] rounded-xl px-6 py-2.5 text-sm font-bold cursor-pointer disabled:opacity-60"
                    style={{ backgroundColor: '#F2B204', color: '#142B4D' }}
                  >
                    {creating
                      ? 'جارٍ إنشاء الدعوة وتفعيل السحابة...'
                      : 'إنشاء وتفعيل الدعوة فوراً'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCreateForm(false)}
                    className="min-h-[46px] rounded-xl border px-5 py-2.5 text-sm cursor-pointer"
                    style={{ borderColor: 'rgba(245, 242, 234, 0.2)' }}
                  >
                    إلغاء
                  </button>
                </div>
              </form>
            )}

            {/* Events Directory */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-2xl font-bold">
                  دليل دعوات العملاء
                </h2>
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="ابحث باسم العروسين أو القاعة أو الرابط..."
                  className="w-full sm:w-72 rounded-lg border px-3.5 py-2 text-xs"
                  style={{
                    backgroundColor: '#16233A',
                    borderColor: 'rgba(245, 242, 234, 0.16)',
                  }}
                />
              </div>

              {/* Pinned Root Wedding Card */}
              <div
                className="rounded-2xl border p-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between"
                style={{
                  backgroundColor: '#16233A',
                  borderColor: 'rgba(242, 178, 4, 0.35)',
                }}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded px-2 py-0.5 text-[10px] font-bold bg-[#F2B204] text-[#142B4D]">
                      الدعوة الرئيسية
                    </span>
                    <span className="text-xs text-emerald-400 font-semibold">
                      نشطة ●
                    </span>
                  </div>
                  <h3 className="font-display text-xl font-bold mt-2">
                    د. مهند و د. نور
                  </h3>
                  <p className="text-xs text-[#93A2B8] mt-1">
                    الرابط: / · طراز طبي فاخر · قاعة درة بحري
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <a
                    href="/?admin=1"
                    className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold"
                    style={{ backgroundColor: '#F2B204', color: '#142B4D' }}
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    <span>إدارة وفحص QR</span>
                  </a>
                  <a
                    href="/"
                    className="inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium"
                    style={{ borderColor: 'rgba(245, 242, 234, 0.2)' }}
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>معاينة</span>
                  </a>
                </div>
              </div>

              {/* Client Events List */}
              {filteredEvents.length === 0 ? (
                <div
                  className="rounded-2xl border p-10 text-center text-sm text-[#93A2B8]"
                  style={{
                    backgroundColor: '#16233A',
                    borderColor: 'rgba(245, 242, 234, 0.14)',
                  }}
                >
                  لم تقم بإنشاء دعوات عملاء إضافية بعد. اضغط «إنشاء دعوة عميل
                  جديدة» بالأعلى للبدء.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {filteredEvents.map((ev) => {
                    const guestUrl = `${window.location.origin}/e/${ev.eventId}`;
                    const adminUrl = `${guestUrl}?admin=1`;
                    const priv = privateMap[ev.eventId];
                    const tplName =
                      EVENT_TEMPLATES.find((t) => t.id === ev.template)?.label ??
                      ev.template;

                    return (
                      <div
                        key={ev.eventId}
                        className="rounded-2xl border p-5 space-y-4"
                        style={{
                          backgroundColor: '#16233A',
                          borderColor: ev.active
                            ? 'rgba(245, 242, 234, 0.16)'
                            : 'rgba(248, 113, 113, 0.35)',
                        }}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2 text-xs">
                              <span
                                className={`font-semibold ${
                                  ev.active
                                    ? 'text-emerald-400'
                                    : 'text-red-400'
                                }`}
                              >
                                {ev.active ? 'نشطة ●' : 'متوقفة مؤقتاً'}
                              </span>
                              <span className="text-[#93A2B8]">·</span>
                              <span className="text-[#CFD7E3]">{tplName}</span>
                              {priv?.packageLabel && (
                                <>
                                  <span className="text-[#93A2B8]">·</span>
                                  <span className="text-[#F2B204]">
                                    {priv.packageLabel}
                                  </span>
                                </>
                              )}
                            </div>
                            <h3 className="font-display text-xl font-bold mt-1.5">
                              {ev.config.groomName} و {ev.config.brideName}
                            </h3>
                            <p className="text-xs text-[#93A2B8] mt-1">
                              {ev.config.displayDateAr} · {ev.config.venueName}
                            </p>
                          </div>

                          <span
                            dir="ltr"
                            className="rounded-md bg-black/25 px-2.5 py-1 font-mono-num text-[11px] text-[#CFD7E3]"
                          >
                            /e/{ev.eventId}
                          </span>
                        </div>

                        {priv && (
                          <div className="rounded-lg bg-black/20 px-3 py-2 text-[11px] text-[#CFD7E3] space-y-0.5">
                            <p dir="ltr">Admin Gmail: {priv.adminEmail}</p>
                            {priv.clientPhone && (
                              <p dir="ltr">Phone: {priv.clientPhone}</p>
                            )}
                          </div>
                        )}

                        {(ev.config.customBgUrl ||
                          ev.config.customStoryImgUrl ||
                          ev.config.customVideoUrl ||
                          savedMediaEventId === ev.eventId) && (
                          <div className="flex flex-wrap items-center gap-2 text-[11px]">
                            {ev.config.customBgUrl && (
                              <span className="inline-flex items-center gap-1 rounded bg-white/10 px-2 py-0.5 text-[#CFD7E3]">
                                <ImageIcon className="h-3 w-3 text-[#F2B204]" />
                                <span>خلفية مخصصة</span>
                              </span>
                            )}
                            {ev.config.customStoryImgUrl && (
                              <span className="inline-flex items-center gap-1 rounded bg-white/10 px-2 py-0.5 text-[#CFD7E3]">
                                <ImageIcon className="h-3 w-3 text-[#F2B204]" />
                                <span>صورة داخل الدعوة</span>
                              </span>
                            )}
                            {ev.config.customVideoUrl && (
                              <span className="inline-flex items-center gap-1 rounded bg-white/10 px-2 py-0.5 text-[#CFD7E3]">
                                <Film className="h-3 w-3 text-[#F2B204]" />
                                <span>فيديو مخصص للظرف</span>
                              </span>
                            )}
                            {savedMediaEventId === ev.eventId && (
                              <span className="text-emerald-400 font-semibold">
                                تم حفظ الوسائط ✓
                              </span>
                            )}
                          </div>
                        )}

                        <div className="flex flex-wrap gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() =>
                              void copyText(guestUrl, `g-${ev.eventId}`)
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
                            style={{
                              backgroundColor: '#F2B204',
                              color: '#142B4D',
                            }}
                          >
                            {copiedKey === `g-${ev.eventId}` ? (
                              <>
                                <Check className="h-3.5 w-3.5" />
                                <span>تم نسخ رابط الضيوف</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                <span>نسخ رابط الضيوف</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              void copyText(adminUrl, `a-${ev.eventId}`)
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer"
                            style={{ borderColor: 'rgba(245, 242, 234, 0.2)' }}
                          >
                            {copiedKey === `a-${ev.eventId}` ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-400" />
                                <span>تم نسخ رابط العميل</span>
                              </>
                            ) : (
                              <>
                                <QrCode className="h-3.5 w-3.5" />
                                <span>رابط إدارة العميل</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => openMediaEditor(ev)}
                            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer"
                            style={{
                              borderColor:
                                editingMediaEventId === ev.eventId
                                  ? '#F2B204'
                                  : 'rgba(245, 242, 234, 0.2)',
                              color:
                                editingMediaEventId === ev.eventId
                                  ? '#F2B204'
                                  : '#F5F2EA',
                            }}
                          >
                            <ImageIcon className="h-3.5 w-3.5" />
                            <span>تعديل الصور والفيديو</span>
                          </button>

                          <a
                            href={`/e/${ev.eventId}`}
                            className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-medium"
                            style={{ borderColor: 'rgba(245, 242, 234, 0.2)' }}
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            <span>فتح</span>
                          </a>

                          <button
                            type="button"
                            onClick={() =>
                              void setClientEventActive(ev.eventId, !ev.active)
                            }
                            className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer"
                            style={{ borderColor: 'rgba(245, 242, 234, 0.2)' }}
                          >
                            {ev.active ? (
                              <>
                                <PauseCircle className="h-3.5 w-3.5" />
                                <span>إيقاف</span>
                              </>
                            ) : (
                              <>
                                <PlayCircle className="h-3.5 w-3.5 text-emerald-400" />
                                <span>تفعيل</span>
                              </>
                            )}
                          </button>

                          {confirmDeleteId === ev.eventId ? (
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDeleteId(null);
                                void deleteClientEvent(ev.eventId);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                            >
                              <span>تأكيد الحذف؟</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(ev.eventId)}
                              aria-label="حذف المناسبة"
                              className="inline-flex items-center gap-1 rounded-lg border border-red-400/30 px-2.5 py-1.5 text-xs text-red-400 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>

                        {editingMediaEventId === ev.eventId && (
                          <div
                            className="rounded-xl border p-4 space-y-3"
                            style={{
                              backgroundColor: '#0E1726',
                              borderColor: 'rgba(242, 178, 4, 0.35)',
                            }}
                          >
                            <div className="flex items-center justify-between">
                              <p className="text-xs font-bold text-[#F2B204]">
                                تحديث الخلفية وصورة الدعوة وفيديو فتح الظرف
                              </p>
                              <button
                                type="button"
                                onClick={() => setEditingMediaEventId(null)}
                                className="text-[#93A2B8] cursor-pointer"
                                aria-label="إغلاق"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>

                            {/* Edit Background Image */}
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="font-semibold text-[#CFD7E3]">
                                  صورة خلفية المتصفح
                                </span>
                                {(ev.config.customBgUrl ||
                                  editBgAsset ||
                                  editBgUrl) &&
                                  !editClearBg && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditBgAsset(null);
                                        setEditBgUrl('');
                                        setEditClearBg(true);
                                      }}
                                      className="text-red-400 cursor-pointer"
                                    >
                                      حذف الخلفية والعودة للقالب
                                    </button>
                                  )}
                              </div>

                              <label
                                className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-dashed px-3 py-1.5 text-[11px] cursor-pointer"
                                style={{
                                  borderColor: 'rgba(242, 178, 4, 0.45)',
                                }}
                              >
                                <Upload className="h-3.5 w-3.5 text-[#F2B204]" />
                                <span>
                                  {editBgAsset
                                    ? `تم تجهيز الصورة (${editBgAsset.sizeKb} KB)`
                                    : editClearBg
                                      ? 'سيتم إزالة الخلفية المخصصة'
                                      : 'رفع صورة خلفية جديدة'}
                                </span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) => void handleEditBgFile(e)}
                                  className="hidden"
                                />
                              </label>

                              {!editBgAsset && !editClearBg && (
                                <input
                                  type="url"
                                  dir="ltr"
                                  value={editBgUrl}
                                  onChange={(e) => setEditBgUrl(e.target.value)}
                                  placeholder="أو رابط صورة مباشر (https://...)"
                                  className="w-full rounded-lg border px-2.5 py-1.5 text-[11px] font-mono-num"
                                  style={{
                                    backgroundColor: '#16233A',
                                    borderColor: 'rgba(245, 242, 234, 0.14)',
                                  }}
                                />
                              )}
                            </div>

                            {/* Edit Story Photo Inside Invitation */}
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="font-semibold text-[#CFD7E3]">
                                  صورة داخل الدعوة
                                </span>
                                {(ev.config.customStoryImgUrl ||
                                  editStoryAsset ||
                                  editStoryUrl) &&
                                  !editClearStory && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditStoryAsset(null);
                                        setEditStoryUrl('');
                                        setEditClearStory(true);
                                      }}
                                      className="text-red-400 cursor-pointer"
                                    >
                                      حذف الصورة والعودة للقالب
                                    </button>
                                  )}
                              </div>

                              <label
                                className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-dashed px-3 py-1.5 text-[11px] cursor-pointer"
                                style={{
                                  borderColor: 'rgba(242, 178, 4, 0.45)',
                                }}
                              >
                                <Upload className="h-3.5 w-3.5 text-[#F2B204]" />
                                <span>
                                  {editStoryAsset
                                    ? `تم تجهيز الصورة (${editStoryAsset.sizeKb} KB)`
                                    : editClearStory
                                      ? 'سيتم إزالة صورة الدعوة المخصصة'
                                      : 'رفع صورة جديدة داخل الدعوة'}
                                </span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) => void handleEditStoryFile(e)}
                                  className="hidden"
                                />
                              </label>

                              {!editStoryAsset && !editClearStory && (
                                <input
                                  type="url"
                                  dir="ltr"
                                  value={editStoryUrl}
                                  onChange={(e) =>
                                    setEditStoryUrl(e.target.value)
                                  }
                                  placeholder="أو رابط صورة مباشر (https://...)"
                                  className="w-full rounded-lg border px-2.5 py-1.5 text-[11px] font-mono-num"
                                  style={{
                                    backgroundColor: '#16233A',
                                    borderColor: 'rgba(245, 242, 234, 0.14)',
                                  }}
                                />
                              )}
                            </div>

                            {/* Edit Envelope Video */}
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="font-semibold text-[#CFD7E3]">
                                  فيديو فتح الظرف
                                </span>
                                {(ev.config.customVideoUrl ||
                                  editVideoAsset ||
                                  editVideoUrl) &&
                                  !editClearVideo && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditVideoAsset(null);
                                        setEditVideoUrl('');
                                        setEditClearVideo(true);
                                      }}
                                      className="text-red-400 cursor-pointer"
                                    >
                                      حذف الفيديو واستخدام الظرف الافتراضي
                                    </button>
                                  )}
                              </div>

                              <label
                                className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-dashed px-3 py-1.5 text-[11px] cursor-pointer"
                                style={{
                                  borderColor: 'rgba(242, 178, 4, 0.45)',
                                }}
                              >
                                <Upload className="h-3.5 w-3.5 text-[#F2B204]" />
                                <span>
                                  {editVideoAsset
                                    ? `تم تجهيز الفيديو (${editVideoAsset.sizeKb} KB)`
                                    : editClearVideo
                                      ? 'سيتم إزالة الفيديو المخصص'
                                      : 'رفع فيديو قصير MP4 (أقل من 690 KB)'}
                                </span>
                                <input
                                  type="file"
                                  accept="video/mp4,video/webm"
                                  onChange={(e) => void handleEditVideoFile(e)}
                                  className="hidden"
                                />
                              </label>

                              {!editVideoAsset && !editClearVideo && (
                                <input
                                  type="url"
                                  dir="ltr"
                                  value={editVideoUrl}
                                  onChange={(e) =>
                                    setEditVideoUrl(e.target.value)
                                  }
                                  placeholder="أو رابط MP4 مباشر (https://...)"
                                  className="w-full rounded-lg border px-2.5 py-1.5 text-[11px] font-mono-num"
                                  style={{
                                    backgroundColor: '#16233A',
                                    borderColor: 'rgba(245, 242, 234, 0.14)',
                                  }}
                                />
                              )}
                            </div>

                            {editMediaError && (
                              <p className="text-[11px] text-red-400">
                                {editMediaError}
                              </p>
                            )}

                            <div className="flex gap-2 pt-1">
                              <button
                                type="button"
                                disabled={savingMedia}
                                onClick={() => void handleSaveEventMedia(ev)}
                                className="rounded-lg px-4 py-1.5 text-xs font-bold cursor-pointer disabled:opacity-60"
                                style={{
                                  backgroundColor: '#F2B204',
                                  color: '#142B4D',
                                }}
                              >
                                {savingMedia ? 'جارٍ الحفظ...' : 'حفظ الوسائط'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingMediaEventId(null)}
                                className="rounded-lg border px-3 py-1.5 text-xs cursor-pointer"
                                style={{
                                  borderColor: 'rgba(245, 242, 234, 0.2)',
                                }}
                              >
                                إلغاء
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
};
