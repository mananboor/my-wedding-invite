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
  fetchPassById,
  subscribeAllPasses,
  subscribePublicSettings,
  subscribePublicWishes,
} from './utils/weddingDb';

const CONFIG_STORAGE_KEY = 'wedding_invite_config_v4';
const MY_PASS_STORAGE_KEY = 'wedding_my_pass_id_v1';

function loadStoredConfig(): WeddingConfig {
  try {
    const raw = window.localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_WEDDING_CONFIG;
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_WEDDING_CONFIG, ...parsed };
  } catch {
    return DEFAULT_WEDDING_CONFIG;
  }
}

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

export default function App() {
  const [guestNameFromUrl] = useState<string>(() => readQueryParam('guest'));
  const [passIdFromUrl] = useState<string>(() => readQueryParam('pass'));
  const [verifyIdFromUrl] = useState<string>(() => readQueryParam('verify'));
  const [isAdmin] = useState<boolean>(readAdminFromQuery);

  const [config, setConfig] = useState<WeddingConfig>(loadStoredConfig);
  const [wishes, setWishes] = useState<GuestWishItem[]>(
    INITIAL_GUESTBOOK_ENTRIES
  );
  const [activePass, setActivePass] = useState<RsvpEntry | null>(null);
  const [passes, setPasses] = useState<RsvpEntry[]>([]);

  // Admin auth state
  const [authReady, setAuthReady] = useState(false);
  const [signedInEmail, setSignedInEmail] = useState<string | null>(null);
  const [isVerifiedAdmin, setIsVerifiedAdmin] = useState(false);
  const [adminAuthError, setAdminAuthError] = useState('');

  // Auto-open admin drawer and bypass envelope animation when scanning a QR verify link
  const [customizerOpen, setCustomizerOpen] = useState<boolean>(
    () => Boolean(readAdminFromQuery() && readQueryParam('verify'))
  );
  const [isUnlocked, setIsUnlocked] = useState<boolean>(
    () => Boolean(readAdminFromQuery() && readQueryParam('verify'))
  );
  const [isRevealing, setIsRevealing] = useState<boolean>(
    () => Boolean(readAdminFromQuery() && readQueryParam('verify'))
  );

  // Sync theme & title
  useEffect(() => {
    try {
      window.localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage quota issues
    }
    if (config.theme === 'royal') {
      document.documentElement.removeAttribute('data-theme');
    } else {
      document.documentElement.setAttribute('data-theme', config.theme);
    }
    document.title = `دعوة زفاف ${config.groomName} و${config.brideName}`;
  }, [config]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setSignedInEmail(user?.email ?? null);
      const verified = Boolean(
        user &&
          user.emailVerified &&
          user.email?.toLowerCase() === HOST_ADMIN_EMAIL.toLowerCase()
      );
      setIsVerifiedAdmin(verified);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Subscribe to public wedding settings in Firestore
  useEffect(() => {
    const unsub = subscribePublicSettings((remoteConfig) => {
      setConfig(remoteConfig);
    });
    return unsub;
  }, []);

  // Subscribe to public approved guestbook wishes in Firestore
  useEffect(() => {
    const unsub = subscribePublicWishes((remoteWishes) => {
      if (remoteWishes.length > 0) {
        setWishes(remoteWishes);
      }
    });
    return unsub;
  }, []);

  // Subscribe to all passes ONLY when admin auth is verified
  useEffect(() => {
    if (!authReady || !isAdmin || !isVerifiedAdmin) {
      setPasses([]);
      return;
    }
    const unsub = subscribeAllPasses((remotePasses) => {
      setPasses(remotePasses);
    });
    return unsub;
  }, [authReady, isAdmin, isVerifiedAdmin]);

  // Load pass from ?pass=... or localStorage so guest QR pass persists & refreshes
  useEffect(() => {
    let targetPassId = passIdFromUrl;
    if (!targetPassId) {
      try {
        targetPassId = window.localStorage.getItem(MY_PASS_STORAGE_KEY) ?? '';
      } catch {
        targetPassId = '';
      }
    }
    if (!targetPassId) return;

    let cancelled = false;
    fetchPassById(targetPassId)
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
  }, [passIdFromUrl]);

  const handlePassCreated = (entry: RsvpEntry) => {
    setActivePass(entry);
    try {
      window.localStorage.setItem(MY_PASS_STORAGE_KEY, entry.passId);
    } catch {
      // Ignore storage quota issues
    }
  };

  const handleClearActivePass = () => {
    setActivePass(null);
    try {
      window.localStorage.removeItem(MY_PASS_STORAGE_KEY);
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

  const showInvitationContent = isUnlocked || isRevealing;
  const resolvedGuestGreeting =
    guestNameFromUrl || activePass?.guestName || '';

  return (
    <div dir="rtl" className="relative min-h-screen flex flex-col">
      {/* Fixed Full-Browser Medical Wedding Backdrop */}
      <MedicalBackdrop />

      {/* Envelope Video Gate with early gradual fade-out */}
      <DoorUnlockGate
        config={config}
        guestNameFromUrl={resolvedGuestGreeting}
        isUnlocked={isUnlocked}
        onStartReveal={handleStartReveal}
        onUnlock={handleUnlock}
      />

      {/* Falling Stethoscopes & Medical Confetti over the Invitation */}
      {showInvitationContent && <MedicalFallingOverlay />}

      {/* Invitation Content Revealed Underneath as Video Fades Out */}
      {showInvitationContent && (
        <div className="relative z-10 flex min-h-screen flex-col">
          <Navbar config={config} />

          <main className="flex-1">
            <EnvelopeHero
              config={config}
              guestNameFromUrl={resolvedGuestGreeting}
              isAdmin={isAdmin}
              onOpenCustomizer={() => setCustomizerOpen(true)}
              onReplayDoor={handleReplay}
            />

            <InvitationStoryAndTimeline config={config} />

            <VenueSection config={config} />

            <RsvpAndGuestbook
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
            onOpenCustomizer={() => setCustomizerOpen(true)}
          />
        </div>
      )}

      {isAdmin && (
        <CustomizerDrawer
          isOpen={customizerOpen}
          onClose={() => setCustomizerOpen(false)}
          config={config}
          onChangeConfig={setConfig}
          onResetConfig={handleResetConfig}
          passes={passes}
          isVerifiedAdmin={isVerifiedAdmin}
          signedInEmail={signedInEmail}
          onSignInAdmin={handleSignInAdmin}
          onSignOutAdmin={handleSignOutAdmin}
          adminAuthError={adminAuthError}
          initialVerifyId={verifyIdFromUrl}
        />
      )}
    </div>
  );
}
