import { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { MedicalBackdrop } from './components/MedicalBackdrop';
import { MedicalFallingOverlay } from './components/MedicalFallingOverlay';
import { DoorUnlockGate } from './components/DoorUnlockGate';
import { Navbar } from './components/Navbar';
import { EnvelopeHero } from './components/EnvelopeHero';
import { InvitationStoryAndTimeline } from './components/InvitationStoryAndTimeline';
import { VenueSection } from './components/VenueSection';
import { RsvpAndGuestbook } from './components/RsvpAndGuestbook';
import { CustomizerDrawer } from './components/CustomizerDrawer';
import { SuperAdminDashboard } from './components/SuperAdminDashboard';
import { Footer } from './components/Footer';
import {
  DEFAULT_WEDDING_CONFIG,
  INITIAL_GUESTBOOK_ENTRIES,
} from './data/defaultWedding';
import {
  auth,
  HOST_ADMIN_EMAIL,
  signInHostWithGoogle,
  signOutHost,
} from './firebase';
import { GuestWishItem, RsvpEntry, WeddingConfig } from './types/wedding';
import {
  fetchEventMediaAsset,
  fetchPassById,
  FIRESTORE_ASSET_FLAG,
  resolveEventSlugFromLocation,
  subscribeAllPasses,
  subscribeEventOrRootConfig,
  subscribePublicWishes,
  verifyEventAdminAccess,
} from './utils/weddingDb';

function readQueryParam(name: string): string {
  try {
    const params = new URLSearchParams(window.location.search);
    return (params.get(name) ?? '').trim();
  } catch {
    return '';
  }
}

function readAdminFromQuery(): boolean {
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get('admin') === '1' || params.get('host') === '1';
  } catch {
    return false;
  }
}

function readPlatformFromQuery(): boolean {
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get('platform') === '1' || params.get('superadmin') === '1';
  } catch {
    return false;
  }
}

export default function App() {
  const [eventId] = useState<string | null>(resolveEventSlugFromLocation);
  const [guestNameFromUrl] = useState<string>(() => readQueryParam('guest'));
  const [passIdFromUrl] = useState<string>(() => readQueryParam('pass'));
  const [verifyIdFromUrl] = useState<string>(() => readQueryParam('verify'));
  const [isAdmin] = useState<boolean>(readAdminFromQuery);
  const [platformOpen, setPlatformOpen] = useState<boolean>(readPlatformFromQuery);

  const configStorageKey = `wedding_invite_config_v4_${eventId ?? 'root'}`;
  const passStorageKey = `wedding_my_pass_id_v1_${eventId ?? 'root'}`;

  const [config, setConfig] = useState<WeddingConfig>(() => {
    if (eventId) {
      return { ...DEFAULT_WEDDING_CONFIG, template: 'classic' };
    }
    try {
      const raw = window.localStorage.getItem(configStorageKey);
      if (!raw) return DEFAULT_WEDDING_CONFIG;
      return { ...DEFAULT_WEDDING_CONFIG, ...JSON.parse(raw) };
    } catch {
      return DEFAULT_WEDDING_CONFIG;
    }
  });

  const [eventLoading, setEventLoading] = useState<boolean>(Boolean(eventId));
  const [eventMissing, setEventMissing] = useState<boolean>(false);
  const [eventActive, setEventActive] = useState<boolean>(true);
  const [wishes, setWishes] = useState<GuestWishItem[]>(
    eventId ? [] : INITIAL_GUESTBOOK_ENTRIES
  );
  const [activePass, setActivePass] = useState<RsvpEntry | null>(null);
  const [passes, setPasses] = useState<RsvpEntry[]>([]);

  // Auth & Role State
  const [authReady, setAuthReady] = useState(false);
  const [signedInEmail, setSignedInEmail] = useState<string | null>(null);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [isVerifiedEventAdmin, setIsVerifiedEventAdmin] = useState(false);
  const [adminAuthError, setAdminAuthError] = useState('');

  // Custom media resolution (background image, story photo & envelope video)
  const [resolvedBgUrl, setResolvedBgUrl] = useState<string | null>(null);
  const [resolvedStoryImgUrl, setResolvedStoryImgUrl] = useState<string | null>(
    null
  );
  const [resolvedVideoUrl, setResolvedVideoUrl] = useState<string | null>(null);

  // Auto-open drawer & bypass gate when opening ?admin=1&verify=... or client admin link /e/{slug}?admin=1
  const [customizerOpen, setCustomizerOpen] = useState<boolean>(() =>
    Boolean(
      readAdminFromQuery() &&
        (readQueryParam('verify') || resolveEventSlugFromLocation())
    )
  );
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() =>
    Boolean(
      readAdminFromQuery() &&
        (readQueryParam('verify') || resolveEventSlugFromLocation())
    )
  );
  const [isRevealing, setIsRevealing] = useState<boolean>(() =>
    Boolean(
      readAdminFromQuery() &&
        (readQueryParam('verify') || resolveEventSlugFromLocation())
    )
  );

  // Sync theme & document title
  useEffect(() => {
    if (!eventId) {
      try {
        window.localStorage.setItem(configStorageKey, JSON.stringify(config));
      } catch {
        // Ignore storage quota issues
      }
    }
    if (config.theme === 'royal') {
      document.documentElement.removeAttribute('data-theme');
    } else {
      document.documentElement.setAttribute('data-theme', config.theme);
    }
    if (!platformOpen) {
      document.title = `دعوة زفاف ${config.groomName} و${config.brideName}`;
    } else {
      document.title = 'منصة إدارة الدعوات التجارية';
    }
  }, [config, configStorageKey, eventId, platformOpen]);

  // Listen to Firebase Auth state & resolve Super-Admin vs Event Admin
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      const email = user?.email ?? null;
      setSignedInEmail(email);
      const emailVerified = Boolean(user?.emailVerified);
      const superAdminMatch = Boolean(
        emailVerified && email?.toLowerCase() === HOST_ADMIN_EMAIL.toLowerCase()
      );
      setIsSuperAdmin(superAdminMatch);

      if (!eventId) {
        setIsVerifiedEventAdmin(superAdminMatch);
        setAuthReady(true);
        return;
      }

      if (superAdminMatch) {
        setIsVerifiedEventAdmin(true);
        setAuthReady(true);
        return;
      }

      if (emailVerified && email) {
        const hasEventAccess = await verifyEventAdminAccess(eventId);
        setIsVerifiedEventAdmin(hasEventAccess);
      } else {
        setIsVerifiedEventAdmin(false);
      }
      setAuthReady(true);
    });
    return unsub;
  }, [eventId]);

  // Subscribe to event/root config
  useEffect(() => {
    const unsub = subscribeEventOrRootConfig(
      eventId,
      (remoteConfig, active) => {
        setConfig(remoteConfig);
        setEventActive(active);
        setEventMissing(false);
        setEventLoading(false);
      },
      () => {
        setEventMissing(true);
        setEventLoading(false);
      }
    );
    return unsub;
  }, [eventId]);

  // Resolve custom background image, story photo & envelope video (Firestore asset or HTTPS URL)
  useEffect(() => {
    let cancelled = false;
    const rawBg = (config.customBgUrl ?? '').trim();
    if (!rawBg) {
      setResolvedBgUrl(null);
    } else if (rawBg === FIRESTORE_ASSET_FLAG && eventId) {
      fetchEventMediaAsset(eventId, 'bg')
        .then((url) => {
          if (!cancelled) setResolvedBgUrl(url);
        })
        .catch(() => {
          if (!cancelled) setResolvedBgUrl(null);
        });
    } else {
      setResolvedBgUrl(rawBg);
    }

    const rawStory = (config.customStoryImgUrl ?? '').trim();
    if (!rawStory) {
      setResolvedStoryImgUrl(null);
    } else if (rawStory === FIRESTORE_ASSET_FLAG && eventId) {
      fetchEventMediaAsset(eventId, 'story')
        .then((url) => {
          if (!cancelled) setResolvedStoryImgUrl(url);
        })
        .catch(() => {
          if (!cancelled) setResolvedStoryImgUrl(null);
        });
    } else {
      setResolvedStoryImgUrl(rawStory);
    }

    const rawVideo = (config.customVideoUrl ?? '').trim();
    if (!rawVideo) {
      setResolvedVideoUrl(null);
    } else if (rawVideo === FIRESTORE_ASSET_FLAG && eventId) {
      fetchEventMediaAsset(eventId, 'video')
        .then((url) => {
          if (!cancelled) setResolvedVideoUrl(url);
        })
        .catch(() => {
          if (!cancelled) setResolvedVideoUrl(null);
        });
    } else {
      setResolvedVideoUrl(rawVideo);
    }

    return () => {
      cancelled = true;
    };
  }, [
    eventId,
    config.customBgUrl,
    config.customStoryImgUrl,
    config.customVideoUrl,
    platformOpen,
  ]);

  // Subscribe to public approved wishes
  useEffect(() => {
    if (eventId && eventMissing) return;
    const unsub = subscribePublicWishes((remoteWishes) => {
      if (eventId || remoteWishes.length > 0) {
        setWishes(remoteWishes);
      }
    }, eventId);
    return unsub;
  }, [eventId, eventMissing]);

  // Subscribe to all passes ONLY when admin auth is verified
  useEffect(() => {
    if (!authReady || !isAdmin || !isVerifiedEventAdmin) {
      setPasses([]);
      return;
    }
    const unsub = subscribeAllPasses((remotePasses) => {
      setPasses(remotePasses);
    }, eventId);
    return unsub;
  }, [authReady, isAdmin, isVerifiedEventAdmin, eventId]);

  // Load pass from ?pass=... or localStorage
  useEffect(() => {
    let targetPassId = passIdFromUrl;
    if (!targetPassId) {
      try {
        targetPassId = window.localStorage.getItem(passStorageKey) ?? '';
      } catch {
        targetPassId = '';
      }
    }
    if (!targetPassId) return;

    let cancelled = false;
    fetchPassById(targetPassId, eventId)
      .then((found) => {
        if (!cancelled && found) {
          setActivePass(found);
        }
      })
      .catch(() => {
        // Ignore stale or missing stored pass
      });
    return () => {
      cancelled = true;
    };
  }, [passIdFromUrl, passStorageKey, eventId]);

  const handlePassCreated = (entry: RsvpEntry) => {
    setActivePass(entry);
    try {
      window.localStorage.setItem(passStorageKey, entry.passId);
    } catch {
      // Ignore storage quota issues
    }
  };

  const handleClearActivePass = () => {
    setActivePass(null);
    try {
      window.localStorage.removeItem(passStorageKey);
    } catch {
      // Ignore storage failures
    }
  };

  const handleSignInAdmin = async () => {
    setAdminAuthError('');
    try {
      await signInHostWithGoogle();
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/unauthorized-domain') {
        setAdminAuthError(
          `يرجى إضافة النطاق (${window.location.hostname}) إلى Authorized domains في إعدادات Firebase Authentication.`
        );
      } else if (code !== 'auth/popup-closed-by-user') {
        setAdminAuthError('تعذر تسجيل الدخول عبر Google، يرجى المحاولة مرة أخرى.');
      }
    }
  };

  const handleSignOutAdmin = async () => {
    setAdminAuthError('');
    await signOutHost();
  };

  const handleResetConfig = () => {
    setConfig(DEFAULT_WEDDING_CONFIG);
  };

  const handleStartReveal = () => {
    setIsRevealing(true);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleUnlock = () => {
    setIsUnlocked(true);
    setIsRevealing(true);
  };

  const handleReplay = () => {
    setIsUnlocked(false);
    setIsRevealing(false);
  };

  if (platformOpen) {
    return (
      <SuperAdminDashboard
        isSuperAdmin={isSuperAdmin}
        signedInEmail={signedInEmail}
        onSignIn={handleSignInAdmin}
        onSignOut={handleSignOutAdmin}
        authError={adminAuthError}
        onExitPlatform={() => {
          setPlatformOpen(false);
          if (window.location.search.includes('platform')) {
            window.history.replaceState({}, '', '/');
          }
        }}
      />
    );
  }

  if (eventLoading) {
    return (
      <div
        dir="rtl"
        className="flex min-h-screen items-center justify-center p-6 text-center"
        style={{ backgroundColor: '#1D4073', color: '#FAF8F3' }}
      >
        <p className="font-display text-xl">جارٍ تجهيز الدعوة...</p>
      </div>
    );
  }

  if (eventId && (eventMissing || (!eventActive && !isVerifiedEventAdmin))) {
    return (
      <div
        dir="rtl"
        className="flex min-h-screen items-center justify-center p-6 text-center"
        style={{ backgroundColor: '#1D4073', color: '#FAF8F3' }}
      >
        <div
          className="max-w-md rounded-2xl border p-8 space-y-4 shadow-xl"
          style={{
            backgroundColor: 'rgba(247, 245, 239, 0.96)',
            color: '#142B4D',
            borderColor: 'rgba(20, 43, 77, 0.14)',
          }}
        >
          <h1 className="font-display text-2xl font-bold">
            {eventMissing
              ? 'رابط الدعوة غير موجود'
              : 'هذه الدعوة متوقفة مؤقتاً'}
          </h1>
          <p className="text-sm" style={{ color: '#324C70' }}>
            تأكد من صحة الرابط المرسل إليك، أو تواصل مع منظمي الحفل.
          </p>
        </div>
      </div>
    );
  }

  const activeTemplate = eventId ? (config.template ?? 'classic') : 'medical';
  const isClientAdminOnly = Boolean(eventId) && !isSuperAdmin;
  const clientAdminBtnLabel = isClientAdminOnly
    ? 'فحص الكود (QR) للمشرف'
    : undefined;
  const showInvitationContent = isUnlocked || isRevealing;
  const resolvedGuestGreeting =
    guestNameFromUrl || activePass?.guestName || '';

  return (
    <div dir="rtl" className="relative min-h-screen flex flex-col">
      <MedicalBackdrop
        template={activeTemplate}
        customBgUrl={resolvedBgUrl}
      />

      <DoorUnlockGate
        config={config}
        guestNameFromUrl={resolvedGuestGreeting}
        isUnlocked={isUnlocked}
        onStartReveal={handleStartReveal}
        onUnlock={handleUnlock}
        template={activeTemplate}
        customVideoUrl={resolvedVideoUrl}
      />

      {showInvitationContent && (
        <MedicalFallingOverlay template={activeTemplate} />
      )}

      {showInvitationContent && (
        <div className="relative z-10 flex min-h-screen flex-col">
          <Navbar config={config} />

          <main className="flex-1">
            <EnvelopeHero
              config={config}
              guestNameFromUrl={resolvedGuestGreeting}
              isAdmin={isAdmin}
              adminLabel={clientAdminBtnLabel}
              onOpenCustomizer={() => setCustomizerOpen(true)}
              onReplayDoor={handleReplay}
            />

            <InvitationStoryAndTimeline
              config={config}
              template={activeTemplate}
              customStoryImgUrl={resolvedStoryImgUrl}
            />

            <VenueSection config={config} />

            <RsvpAndGuestbook
              eventId={eventId}
              config={config}
              guestNameFromUrl={resolvedGuestGreeting}
              activePass={activePass}
              wishes={wishes}
              onPassCreated={handlePassCreated}
              onClearActivePass={handleClearActivePass}
            />
          </main>

          <Footer
            config={config}
            isAdmin={isAdmin}
            adminLabel={clientAdminBtnLabel}
            onOpenCustomizer={() => setCustomizerOpen(true)}
          />
        </div>
      )}

      {isAdmin && (
        <CustomizerDrawer
          eventId={eventId}
          isOpen={customizerOpen}
          onClose={() => setCustomizerOpen(false)}
          config={config}
          onChangeConfig={setConfig}
          onResetConfig={handleResetConfig}
          passes={passes}
          isVerifiedAdmin={isVerifiedEventAdmin}
          isSuperAdmin={isSuperAdmin}
          signedInEmail={signedInEmail}
          onSignInAdmin={handleSignInAdmin}
          onSignOutAdmin={handleSignOutAdmin}
          adminAuthError={adminAuthError}
          initialVerifyId={verifyIdFromUrl}
          onOpenPlatform={() => {
            setCustomizerOpen(false);
            setPlatformOpen(true);
          }}
        />
      )}
    </div>
  );
}
