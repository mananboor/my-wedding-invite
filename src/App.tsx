import { useEffect, useState } from 'react';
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
import { RsvpEntry, WeddingConfig } from './types/wedding';

const CONFIG_STORAGE_KEY = 'wedding_invite_config_v3';
const RSVP_STORAGE_KEY = 'wedding_invite_rsvps_v3';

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

function loadStoredRsvps(): RsvpEntry[] {
  try {
    const raw = window.localStorage.getItem(RSVP_STORAGE_KEY);
    if (!raw) return INITIAL_GUESTBOOK_ENTRIES;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : INITIAL_GUESTBOOK_ENTRIES;
  } catch {
    return INITIAL_GUESTBOOK_ENTRIES;
  }
}

function readGuestFromQuery(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    return (params.get('guest') ?? '').trim();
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
  const [config, setConfig] = useState<WeddingConfig>(loadStoredConfig);
  const [entries, setEntries] = useState<RsvpEntry[]>(loadStoredRsvps);
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [isRevealing, setIsRevealing] = useState(false);
  const [guestNameFromUrl] = useState<string>(readGuestFromQuery);
  const [isAdmin] = useState<boolean>(readAdminFromQuery);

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

  useEffect(() => {
    try {
      window.localStorage.setItem(RSVP_STORAGE_KEY, JSON.stringify(entries));
    } catch {
      // Ignore storage quota issues
    }
  }, [entries]);

  const handleSubmitRsvp = (entry: RsvpEntry) => {
    setEntries((prev) => [entry, ...prev]);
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

  return (
    <div dir="rtl" className="relative min-h-screen flex flex-col">
      {/* Fixed Full-Browser Medical Wedding Backdrop */}
      <MedicalBackdrop />

      {/* Envelope Video Gate with early gradual fade-out */}
      <DoorUnlockGate
        config={config}
        guestNameFromUrl={guestNameFromUrl}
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
              guestNameFromUrl={guestNameFromUrl}
              isAdmin={isAdmin}
              onOpenCustomizer={() => setCustomizerOpen(true)}
              onReplayDoor={handleReplay}
            />

            <InvitationStoryAndTimeline config={config} />

            <VenueSection config={config} />

            <RsvpAndGuestbook
              config={config}
              guestNameFromUrl={guestNameFromUrl}
              entries={entries}
              onSubmitRsvp={handleSubmitRsvp}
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
          entries={entries}
        />
      )}
    </div>
  );
}
