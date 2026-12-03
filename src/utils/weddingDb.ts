import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { DEFAULT_WEDDING_CONFIG } from '../data/defaultWedding';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { GuestWishItem, RsvpEntry, WeddingConfig } from '../types/wedding';

const SETTINGS_COLLECTION = 'settings';
const SETTINGS_DOC_ID = 'wedding';
const PASSES_COLLECTION = 'passes';
const WISHES_COLLECTION = 'wishes';

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ID_ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

function randomFromAlphabet(alphabet: string, length: number): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

export function generatePassIdentifiers(): {
  passId: string;
  passCode: string;
} {
  return {
    passId: `MN_${randomFromAlphabet(ID_ALPHABET, 16)}`,
    passCode: `MN-${randomFromAlphabet(CODE_ALPHABET, 6)}`,
  };
}

export function buildQrVerifyUrl(passId: string): string {
  const base = `${window.location.origin}${window.location.pathname}`;
  const url = new URL(base);
  url.searchParams.set('admin', '1');
  url.searchParams.set('verify', passId);
  return url.toString();
}

export function buildDirectPassInviteUrl(
  passId: string,
  guestName?: string
): string {
  const base = `${window.location.origin}${window.location.pathname}`;
  const url = new URL(base);
  url.searchParams.set('pass', passId);
  if (guestName?.trim()) {
    url.searchParams.set('guest', guestName.trim());
  }
  return url.toString();
}

export function extractPassLookupToken(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    try {
      const url = new URL(trimmed);
      const fromVerify = url.searchParams.get('verify');
      if (fromVerify) return fromVerify.trim();
      const fromPass = url.searchParams.get('pass');
      if (fromPass) return fromPass.trim();
    } catch {
      // Fall through to raw token parsing
    }
  }
  return trimmed.toUpperCase().startsWith('MN-')
    ? trimmed.toUpperCase()
    : trimmed;
}

function timestampToIso(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') {
    return val;
  }
  return new Date().toISOString();
}

function mapPassDoc(id: string, data: Record<string, unknown>): RsvpEntry {
  return {
    id,
    passId: String(data.passId ?? id),
    passCode: String(data.passCode ?? ''),
    guestName: String(data.guestName ?? ''),
    attending: data.attending === 'no' ? 'no' : 'yes',
    guestsCount: Number(data.guestsCount ?? 0),
    wish: '',
    source: data.source === 'host' ? 'host' : 'guest',
    status: data.status === 'revoked' ? 'revoked' : 'active',
    checkedIn: Boolean(data.checkedIn),
    checkedInAt: data.checkedInAt ? timestampToIso(data.checkedInAt) : null,
    createdAt: timestampToIso(data.createdAt),
  };
}

function truncate(str: string, max: number): string {
  return str.trim().slice(0, max);
}

function sanitizeSettingsPayload(config: WeddingConfig) {
  return {
    groomName: truncate(config.groomName || DEFAULT_WEDDING_CONFIG.groomName, 60),
    brideName: truncate(config.brideName || DEFAULT_WEDDING_CONFIG.brideName, 60),
    groomFamily: truncate(
      config.groomFamily || DEFAULT_WEDDING_CONFIG.groomFamily,
      80
    ),
    brideFamily: truncate(
      config.brideFamily || DEFAULT_WEDDING_CONFIG.brideFamily,
      80
    ),
    monogram: truncate(config.monogram || DEFAULT_WEDDING_CONFIG.monogram, 30),
    verse: truncate(config.verse || DEFAULT_WEDDING_CONFIG.verse, 300),
    invitationLead: truncate(
      config.invitationLead || DEFAULT_WEDDING_CONFIG.invitationLead,
      500
    ),
    eventDateIso: truncate(
      config.eventDateIso || DEFAULT_WEDDING_CONFIG.eventDateIso,
      40
    ),
    displayDateAr: truncate(
      config.displayDateAr || DEFAULT_WEDDING_CONFIG.displayDateAr,
      80
    ),
    displayTimeAr: truncate(
      config.displayTimeAr || DEFAULT_WEDDING_CONFIG.displayTimeAr,
      80
    ),
    city: truncate(config.city || DEFAULT_WEDDING_CONFIG.city, 60),
    venueName: truncate(config.venueName || DEFAULT_WEDDING_CONFIG.venueName, 100),
    venueAddress: truncate(
      config.venueAddress || DEFAULT_WEDDING_CONFIG.venueAddress,
      200
    ),
    mapsUrl: truncate(config.mapsUrl || DEFAULT_WEDDING_CONFIG.mapsUrl, 300),
    whatsappPhone: truncate(config.whatsappPhone || '', 30),
    theme:
      config.theme === 'ivory' || config.theme === 'obsidian'
        ? config.theme
        : 'royal',
    requireOfficialInvite: Boolean(config.requireOfficialInvite),
    updatedAt: serverTimestamp(),
  };
}

export function subscribePublicSettings(
  onUpdate: (config: WeddingConfig) => void
): () => void {
  const path = `${SETTINGS_COLLECTION}/${SETTINGS_DOC_ID}`;
  const ref = doc(db, SETTINGS_COLLECTION, SETTINGS_DOC_ID);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) return;
      const data = snap.data();
      onUpdate({
        ...DEFAULT_WEDDING_CONFIG,
        groomName: String(data.groomName ?? DEFAULT_WEDDING_CONFIG.groomName),
        brideName: String(data.brideName ?? DEFAULT_WEDDING_CONFIG.brideName),
        groomFamily: String(
          data.groomFamily ?? DEFAULT_WEDDING_CONFIG.groomFamily
        ),
        brideFamily: String(
          data.brideFamily ?? DEFAULT_WEDDING_CONFIG.brideFamily
        ),
        monogram: String(data.monogram ?? DEFAULT_WEDDING_CONFIG.monogram),
        verse: String(data.verse ?? DEFAULT_WEDDING_CONFIG.verse),
        invitationLead: String(
          data.invitationLead ?? DEFAULT_WEDDING_CONFIG.invitationLead
        ),
        eventDateIso: String(
          data.eventDateIso ?? DEFAULT_WEDDING_CONFIG.eventDateIso
        ),
        displayDateAr: String(
          data.displayDateAr ?? DEFAULT_WEDDING_CONFIG.displayDateAr
        ),
        displayTimeAr: String(
          data.displayTimeAr ?? DEFAULT_WEDDING_CONFIG.displayTimeAr
        ),
        city: String(data.city ?? DEFAULT_WEDDING_CONFIG.city),
        venueName: String(data.venueName ?? DEFAULT_WEDDING_CONFIG.venueName),
        venueAddress: String(
          data.venueAddress ?? DEFAULT_WEDDING_CONFIG.venueAddress
        ),
        mapsUrl: String(data.mapsUrl ?? DEFAULT_WEDDING_CONFIG.mapsUrl),
        whatsappPhone: String(
          data.whatsappPhone ?? DEFAULT_WEDDING_CONFIG.whatsappPhone
        ),
        theme:
          data.theme === 'ivory' || data.theme === 'obsidian'
            ? data.theme
            : 'royal',
        requireOfficialInvite: Boolean(data.requireOfficialInvite),
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function savePublicSettings(config: WeddingConfig): Promise<void> {
  const path = `${SETTINGS_COLLECTION}/${SETTINGS_DOC_ID}`;
  try {
    await setDoc(
      doc(db, SETTINGS_COLLECTION, SETTINGS_DOC_ID),
      sanitizeSettingsPayload(config)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribePublicWishes(
  onUpdate: (wishes: GuestWishItem[]) => void
): () => void {
  const q = query(
    collection(db, WISHES_COLLECTION),
    where('approved', '==', true),
    limit(60)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: GuestWishItem[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          guestName: String(data.guestName ?? ''),
          attending: data.attending === 'no' ? 'no' : 'yes',
          guestsCount: Number(data.guestsCount ?? 0),
          wish: String(data.wish ?? ''),
          approved: Boolean(data.approved),
          createdAt: timestampToIso(data.createdAt),
        };
      });
      items.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      onUpdate(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, WISHES_COLLECTION);
    }
  );
}

export async function createGuestRsvpAndWish(params: {
  guestName: string;
  attending: 'yes' | 'no';
  guestsCount: number;
  wish: string;
}): Promise<RsvpEntry> {
  const cleanName = truncate(params.guestName, 80);
  const cleanWish = truncate(params.wish, 300);
  const count =
    params.attending === 'yes'
      ? Math.min(5, Math.max(1, Math.floor(params.guestsCount)))
      : 0;
  const { passId, passCode } = generatePassIdentifiers();

  const passPath = `${PASSES_COLLECTION}/${passId}`;
  try {
    await setDoc(doc(db, PASSES_COLLECTION, passId), {
      passId,
      passCode,
      guestName: cleanName,
      attending: params.attending,
      guestsCount: count,
      source: 'guest',
      status: 'active',
      checkedIn: false,
      checkedInAt: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, passPath);
  }

  if (cleanWish.length >= 2) {
    const wishId = `W_${randomFromAlphabet(ID_ALPHABET, 14)}`;
    const wishPath = `${WISHES_COLLECTION}/${wishId}`;
    try {
      await setDoc(doc(db, WISHES_COLLECTION, wishId), {
        guestName: cleanName,
        attending: params.attending,
        guestsCount: count,
        wish: cleanWish,
        approved: true,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, wishPath);
    }
  }

  return {
    id: passId,
    passId,
    passCode,
    guestName: cleanName,
    attending: params.attending,
    guestsCount: count,
    wish: cleanWish,
    source: 'guest',
    status: 'active',
    checkedIn: false,
    checkedInAt: null,
    createdAt: new Date().toISOString(),
  };
}

export async function createHostOfficialPass(params: {
  guestName: string;
  guestsCount: number;
}): Promise<RsvpEntry> {
  const cleanName = truncate(params.guestName, 80);
  const count = Math.min(10, Math.max(1, Math.floor(params.guestsCount)));
  const { passId, passCode } = generatePassIdentifiers();
  const passPath = `${PASSES_COLLECTION}/${passId}`;

  try {
    await setDoc(doc(db, PASSES_COLLECTION, passId), {
      passId,
      passCode,
      guestName: cleanName,
      attending: 'yes',
      guestsCount: count,
      source: 'host',
      status: 'active',
      checkedIn: false,
      checkedInAt: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, passPath);
  }

  return {
    id: passId,
    passId,
    passCode,
    guestName: cleanName,
    attending: 'yes',
    guestsCount: count,
    wish: '',
    source: 'host',
    status: 'active',
    checkedIn: false,
    checkedInAt: null,
    createdAt: new Date().toISOString(),
  };
}

export async function fetchPassById(
  passId: string
): Promise<RsvpEntry | null> {
  const cleanId = passId.trim();
  if (!/^[a-zA-Z0-9_\-]{14,64}$/.test(cleanId)) {
    return null;
  }
  const passPath = `${PASSES_COLLECTION}/${cleanId}`;
  try {
    const snap = await getDoc(doc(db, PASSES_COLLECTION, cleanId));
    if (!snap.exists()) return null;
    return mapPassDoc(snap.id, snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, passPath);
  }
}

export function subscribeAllPasses(
  onUpdate: (passes: RsvpEntry[]) => void
): () => void {
  return onSnapshot(
    collection(db, PASSES_COLLECTION),
    (snapshot) => {
      const items = snapshot.docs.map((d) =>
        mapPassDoc(d.id, d.data() as Record<string, unknown>)
      );
      items.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      onUpdate(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, PASSES_COLLECTION);
    }
  );
}

export async function checkInPass(passId: string): Promise<void> {
  const passPath = `${PASSES_COLLECTION}/${passId}`;
  try {
    await updateDoc(doc(db, PASSES_COLLECTION, passId), {
      checkedIn: true,
      checkedInAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, passPath);
  }
}

export async function undoCheckInPass(passId: string): Promise<void> {
  const passPath = `${PASSES_COLLECTION}/${passId}`;
  try {
    await updateDoc(doc(db, PASSES_COLLECTION, passId), {
      checkedIn: false,
      checkedInAt: null,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, passPath);
  }
}

export async function setPassStatus(
  passId: string,
  status: 'active' | 'revoked'
): Promise<void> {
  const passPath = `${PASSES_COLLECTION}/${passId}`;
  try {
    await updateDoc(doc(db, PASSES_COLLECTION, passId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, passPath);
  }
}

export async function deletePass(passId: string): Promise<void> {
  const passPath = `${PASSES_COLLECTION}/${passId}`;
  try {
    await deleteDoc(doc(db, PASSES_COLLECTION, passId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, passPath);
  }
}
