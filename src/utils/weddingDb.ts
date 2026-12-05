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
import {
  ClientEventAdminInfo,
  ClientEventRecord,
  EventTemplatePreset,
  GuestWishItem,
  RsvpEntry,
  WeddingConfig,
} from '../types/wedding';

const SETTINGS_COLLECTION = 'settings';
const SETTINGS_DOC_ID = 'wedding';
const EVENTS_COLLECTION = 'events';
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

export function resolveEventSlugFromLocation(): string | null {
  try {
    const pathMatch = window.location.pathname.match(
      /^\/e\/([a-zA-Z0-9\-]{3,48})\/?$/
    );
    if (pathMatch?.[1]) {
      return pathMatch[1].toLowerCase();
    }
    const params = new URLSearchParams(window.location.search);
    const fromQuery = (params.get('event') ?? '').trim().toLowerCase();
    if (/^[a-z0-9\-]{3,48}$/.test(fromQuery)) {
      return fromQuery;
    }
    return null;
  } catch {
    return null;
  }
}

export function buildEventOriginUrl(eventId?: string | null): URL {
  const basePath = eventId ? `/e/${encodeURIComponent(eventId)}` : '/';
  return new URL(basePath, window.location.origin);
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

export function buildQrVerifyUrl(
  passId: string,
  eventId?: string | null
): string {
  const url = buildEventOriginUrl(eventId);
  url.searchParams.set('admin', '1');
  url.searchParams.set('verify', passId);
  return url.toString();
}

export function buildDirectPassInviteUrl(
  passId: string,
  guestName?: string,
  eventId?: string | null
): string {
  const url = buildEventOriginUrl(eventId);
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

function mapConfigFields(data: Record<string, unknown>): WeddingConfig {
  const tpl = String(data.template ?? 'medical') as EventTemplatePreset;
  const safeTemplate: EventTemplatePreset =
    tpl === 'classic' || tpl === 'emerald' || tpl === 'obsidian_rose'
      ? tpl
      : 'medical';
  return {
    ...DEFAULT_WEDDING_CONFIG,
    groomName: String(data.groomName ?? DEFAULT_WEDDING_CONFIG.groomName),
    brideName: String(data.brideName ?? DEFAULT_WEDDING_CONFIG.brideName),
    groomFamily: String(data.groomFamily ?? DEFAULT_WEDDING_CONFIG.groomFamily),
    brideFamily: String(data.brideFamily ?? DEFAULT_WEDDING_CONFIG.brideFamily),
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
    template: safeTemplate,
    customBgUrl: String(data.customBgUrl ?? ''),
    customVideoUrl: String(data.customVideoUrl ?? ''),
    customStoryImgUrl: String(data.customStoryImgUrl ?? ''),
  };
}

function truncate(str: string, max: number): string {
  return str.trim().slice(0, max);
}

function sanitizeBaseFields(config: WeddingConfig) {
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
  };
}

function getPassesCollectionRef(eventId?: string | null) {
  return eventId
    ? collection(db, EVENTS_COLLECTION, eventId, PASSES_COLLECTION)
    : collection(db, PASSES_COLLECTION);
}

function getPassDocRef(passId: string, eventId?: string | null) {
  return eventId
    ? doc(db, EVENTS_COLLECTION, eventId, PASSES_COLLECTION, passId)
    : doc(db, PASSES_COLLECTION, passId);
}

function getPassDocPath(passId: string, eventId?: string | null) {
  return eventId
    ? `${EVENTS_COLLECTION}/${eventId}/${PASSES_COLLECTION}/${passId}`
    : `${PASSES_COLLECTION}/${passId}`;
}

function getWishesCollectionRef(eventId?: string | null) {
  return eventId
    ? collection(db, EVENTS_COLLECTION, eventId, WISHES_COLLECTION)
    : collection(db, WISHES_COLLECTION);
}

function getWishDocRef(wishId: string, eventId?: string | null) {
  return eventId
    ? doc(db, EVENTS_COLLECTION, eventId, WISHES_COLLECTION, wishId)
    : doc(db, WISHES_COLLECTION, wishId);
}

function getWishDocPath(wishId: string, eventId?: string | null) {
  return eventId
    ? `${EVENTS_COLLECTION}/${eventId}/${WISHES_COLLECTION}/${wishId}`
    : `${WISHES_COLLECTION}/${wishId}`;
}

// --- Settings / Event Config Subscriptions ---

export function subscribeEventOrRootConfig(
  eventId: string | null,
  onUpdate: (config: WeddingConfig, active: boolean) => void,
  onNotFound?: () => void
): () => void {
  if (!eventId) {
    const path = `${SETTINGS_COLLECTION}/${SETTINGS_DOC_ID}`;
    const ref = doc(db, SETTINGS_COLLECTION, SETTINGS_DOC_ID);
    return onSnapshot(
      ref,
      (snap) => {
        if (!snap.exists()) return;
        onUpdate(
          {
            ...mapConfigFields(snap.data() as Record<string, unknown>),
            template: 'medical',
          },
          true
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, path);
      }
    );
  }

  const path = `${EVENTS_COLLECTION}/${eventId}`;
  const ref = doc(db, EVENTS_COLLECTION, eventId);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onNotFound?.();
        return;
      }
      const data = snap.data() as Record<string, unknown>;
      onUpdate(mapConfigFields(data), Boolean(data.active));
    },
    (error) => {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.includes('permission-denied') || msg.includes('Missing or insufficient')) {
        onNotFound?.();
        return;
      }
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function savePublicSettings(
  config: WeddingConfig,
  eventId?: string | null
): Promise<void> {
  if (!eventId) {
    const path = `${SETTINGS_COLLECTION}/${SETTINGS_DOC_ID}`;
    try {
      await setDoc(doc(db, SETTINGS_COLLECTION, SETTINGS_DOC_ID), {
        ...sanitizeBaseFields(config),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
    return;
  }

  const path = `${EVENTS_COLLECTION}/${eventId}`;
  try {
    await updateDoc(doc(db, EVENTS_COLLECTION, eventId), {
      ...sanitizeBaseFields(config),
      template: config.template ?? 'classic',
      customBgUrl: truncate(config.customBgUrl || '', 300),
      customVideoUrl: truncate(config.customVideoUrl || '', 300),
      customStoryImgUrl: truncate(config.customStoryImgUrl || '', 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Public Wishes Wall ---

export function subscribePublicWishes(
  onUpdate: (wishes: GuestWishItem[]) => void,
  eventId?: string | null
): () => void {
  const path = eventId
    ? `${EVENTS_COLLECTION}/${eventId}/${WISHES_COLLECTION}`
    : WISHES_COLLECTION;
  const q = query(
    getWishesCollectionRef(eventId),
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
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

// --- QR Passes ---

export async function createGuestRsvpAndWish(params: {
  guestName: string;
  attending: 'yes' | 'no';
  guestsCount: number;
  wish: string;
  eventId?: string | null;
}): Promise<RsvpEntry> {
  const cleanName = truncate(params.guestName, 80);
  const cleanWish = truncate(params.wish, 300);
  const count =
    params.attending === 'yes'
      ? Math.min(5, Math.max(1, Math.floor(params.guestsCount)))
      : 0;
  const { passId, passCode } = generatePassIdentifiers();

  const passPath = getPassDocPath(passId, params.eventId);
  try {
    await setDoc(getPassDocRef(passId, params.eventId), {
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
    const wishPath = getWishDocPath(wishId, params.eventId);
    try {
      await setDoc(getWishDocRef(wishId, params.eventId), {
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
  eventId?: string | null;
}): Promise<RsvpEntry> {
  const cleanName = truncate(params.guestName, 80);
  const count = Math.min(10, Math.max(1, Math.floor(params.guestsCount)));
  const { passId, passCode } = generatePassIdentifiers();
  const passPath = getPassDocPath(passId, params.eventId);

  try {
    await setDoc(getPassDocRef(passId, params.eventId), {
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
  passId: string,
  eventId?: string | null
): Promise<RsvpEntry | null> {
  const cleanId = passId.trim();
  if (!/^[a-zA-Z0-9_\-]{14,64}$/.test(cleanId)) {
    return null;
  }
  const passPath = getPassDocPath(cleanId, eventId);
  try {
    const snap = await getDoc(getPassDocRef(cleanId, eventId));
    if (!snap.exists()) return null;
    return mapPassDoc(snap.id, snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, passPath);
  }
}

export function subscribeAllPasses(
  onUpdate: (passes: RsvpEntry[]) => void,
  eventId?: string | null
): () => void {
  const path = eventId
    ? `${EVENTS_COLLECTION}/${eventId}/${PASSES_COLLECTION}`
    : PASSES_COLLECTION;
  return onSnapshot(
    getPassesCollectionRef(eventId),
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
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function checkInPass(
  passId: string,
  eventId?: string | null
): Promise<void> {
  const passPath = getPassDocPath(passId, eventId);
  try {
    await updateDoc(getPassDocRef(passId, eventId), {
      checkedIn: true,
      checkedInAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, passPath);
  }
}

export async function undoCheckInPass(
  passId: string,
  eventId?: string | null
): Promise<void> {
  const passPath = getPassDocPath(passId, eventId);
  try {
    await updateDoc(getPassDocRef(passId, eventId), {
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
  status: 'active' | 'revoked',
  eventId?: string | null
): Promise<void> {
  const passPath = getPassDocPath(passId, eventId);
  try {
    await updateDoc(getPassDocRef(passId, eventId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, passPath);
  }
}

export async function deletePass(
  passId: string,
  eventId?: string | null
): Promise<void> {
  const passPath = getPassDocPath(passId, eventId);
  try {
    await deleteDoc(getPassDocRef(passId, eventId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, passPath);
  }
}

// --- Multi-Tenant SaaS Platform Functions (Super-Admin & Client Event Admin) ---

export async function verifyEventAdminAccess(eventId: string): Promise<boolean> {
  try {
    const snap = await getDoc(
      doc(db, EVENTS_COLLECTION, eventId, 'private', 'admin')
    );
    return snap.exists();
  } catch {
    return false;
  }
}

export async function fetchEventPrivateAdmin(
  eventId: string
): Promise<ClientEventAdminInfo | null> {
  const path = `${EVENTS_COLLECTION}/${eventId}/private/admin`;
  try {
    const snap = await getDoc(
      doc(db, EVENTS_COLLECTION, eventId, 'private', 'admin')
    );
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      adminEmail: String(data.adminEmail ?? ''),
      clientPhone: String(data.clientPhone ?? ''),
      packageLabel: String(data.packageLabel ?? ''),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribeAllClientEvents(
  onUpdate: (events: ClientEventRecord[]) => void
): () => void {
  return onSnapshot(
    collection(db, EVENTS_COLLECTION),
    (snapshot) => {
      const list: ClientEventRecord[] = snapshot.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        const config = mapConfigFields(data);
        return {
          eventId: d.id,
          active: Boolean(data.active),
          template: config.template ?? 'classic',
          config,
          createdAt: timestampToIso(data.createdAt),
          updatedAt: timestampToIso(data.updatedAt),
        };
      });
      list.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      onUpdate(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, EVENTS_COLLECTION);
    }
  );
}

export const FIRESTORE_ASSET_FLAG = '__firestore__';

export async function saveEventMediaAsset(
  eventId: string,
  assetId: 'bg' | 'video' | 'story',
  dataUrl: string,
  mimeType: string
): Promise<void> {
  const path = `${EVENTS_COLLECTION}/${eventId}/assets/${assetId}`;
  try {
    await setDoc(doc(db, EVENTS_COLLECTION, eventId, 'assets', assetId), {
      dataUrl,
      mimeType: truncate(mimeType, 60),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchEventMediaAsset(
  eventId: string,
  assetId: 'bg' | 'video' | 'story'
): Promise<string | null> {
  const path = `${EVENTS_COLLECTION}/${eventId}/assets/${assetId}`;
  try {
    const snap = await getDoc(
      doc(db, EVENTS_COLLECTION, eventId, 'assets', assetId)
    );
    if (!snap.exists()) return null;
    const data = snap.data();
    return typeof data.dataUrl === 'string' ? data.dataUrl : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function deleteEventMediaAsset(
  eventId: string,
  assetId: 'bg' | 'video' | 'story'
): Promise<void> {
  try {
    await deleteDoc(doc(db, EVENTS_COLLECTION, eventId, 'assets', assetId));
  } catch {
    // Ignore missing asset errors during cleanup
  }
}

export async function createClientEvent(params: {
  eventId: string;
  template: EventTemplatePreset;
  config: WeddingConfig;
  adminEmail: string;
  clientPhone: string;
  packageLabel: string;
  bgAsset?: { dataUrl: string; mimeType: string } | null;
  videoAsset?: { dataUrl: string; mimeType: string } | null;
  storyAsset?: { dataUrl: string; mimeType: string } | null;
}): Promise<void> {
  const cleanEventId = params.eventId
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);

  if (!/^[a-z0-9\-]{3,48}$/.test(cleanEventId)) {
    throw new Error('معرف الرابط يجب أن يحتوي على 3 أحرف إنجليزية على الأقل.');
  }

  const cleanEmail = params.adminEmail.trim().toLowerCase().slice(0, 120);
  if (cleanEmail.length < 5 || !cleanEmail.includes('@')) {
    throw new Error('يرجى إدخال بريد إلكتروني صحيح للعميل.');
  }

  const customBgUrl = params.bgAsset
    ? FIRESTORE_ASSET_FLAG
    : truncate(params.config.customBgUrl || '', 300);
  const customVideoUrl = params.videoAsset
    ? FIRESTORE_ASSET_FLAG
    : truncate(params.config.customVideoUrl || '', 300);
  const customStoryImgUrl = params.storyAsset
    ? FIRESTORE_ASSET_FLAG
    : truncate(params.config.customStoryImgUrl || '', 300);

  const eventPath = `${EVENTS_COLLECTION}/${cleanEventId}`;
  try {
    await setDoc(doc(db, EVENTS_COLLECTION, cleanEventId), {
      eventId: cleanEventId,
      active: true,
      template: params.template,
      customBgUrl,
      customVideoUrl,
      customStoryImgUrl,
      ...sanitizeBaseFields(params.config),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, eventPath);
  }

  if (params.bgAsset) {
    await saveEventMediaAsset(
      cleanEventId,
      'bg',
      params.bgAsset.dataUrl,
      params.bgAsset.mimeType
    );
  }
  if (params.videoAsset) {
    await saveEventMediaAsset(
      cleanEventId,
      'video',
      params.videoAsset.dataUrl,
      params.videoAsset.mimeType
    );
  }
  if (params.storyAsset) {
    await saveEventMediaAsset(
      cleanEventId,
      'story',
      params.storyAsset.dataUrl,
      params.storyAsset.mimeType
    );
  }

  const adminPath = `${EVENTS_COLLECTION}/${cleanEventId}/private/admin`;
  try {
    await setDoc(
      doc(db, EVENTS_COLLECTION, cleanEventId, 'private', 'admin'),
      {
        adminEmail: cleanEmail,
        clientPhone: truncate(params.clientPhone || '', 40),
        packageLabel: truncate(params.packageLabel || 'الباقة الاحترافية', 60),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, adminPath);
  }
}

export async function updateClientEventMedia(params: {
  eventId: string;
  customBgUrl: string;
  customVideoUrl: string;
  customStoryImgUrl: string;
  bgAsset?: { dataUrl: string; mimeType: string } | null;
  videoAsset?: { dataUrl: string; mimeType: string } | null;
  storyAsset?: { dataUrl: string; mimeType: string } | null;
  clearBg?: boolean;
  clearVideo?: boolean;
  clearStory?: boolean;
}): Promise<void> {
  let finalBg = truncate(params.customBgUrl, 300);
  let finalVideo = truncate(params.customVideoUrl, 300);
  let finalStory = truncate(params.customStoryImgUrl, 300);

  if (params.bgAsset) {
    await saveEventMediaAsset(
      params.eventId,
      'bg',
      params.bgAsset.dataUrl,
      params.bgAsset.mimeType
    );
    finalBg = FIRESTORE_ASSET_FLAG;
  } else if (params.clearBg) {
    await deleteEventMediaAsset(params.eventId, 'bg');
    finalBg = '';
  }

  if (params.videoAsset) {
    await saveEventMediaAsset(
      params.eventId,
      'video',
      params.videoAsset.dataUrl,
      params.videoAsset.mimeType
    );
    finalVideo = FIRESTORE_ASSET_FLAG;
  } else if (params.clearVideo) {
    await deleteEventMediaAsset(params.eventId, 'video');
    finalVideo = '';
  }

  if (params.storyAsset) {
    await saveEventMediaAsset(
      params.eventId,
      'story',
      params.storyAsset.dataUrl,
      params.storyAsset.mimeType
    );
    finalStory = FIRESTORE_ASSET_FLAG;
  } else if (params.clearStory) {
    await deleteEventMediaAsset(params.eventId, 'story');
    finalStory = '';
  }

  const path = `${EVENTS_COLLECTION}/${params.eventId}`;
  try {
    await updateDoc(doc(db, EVENTS_COLLECTION, params.eventId), {
      customBgUrl: finalBg,
      customVideoUrl: finalVideo,
      customStoryImgUrl: finalStory,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function setClientEventActive(
  eventId: string,
  active: boolean
): Promise<void> {
  const path = `${EVENTS_COLLECTION}/${eventId}`;
  try {
    await updateDoc(doc(db, EVENTS_COLLECTION, eventId), {
      active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteClientEvent(eventId: string): Promise<void> {
  await deleteEventMediaAsset(eventId, 'bg');
  await deleteEventMediaAsset(eventId, 'video');
  await deleteEventMediaAsset(eventId, 'story');

  const adminPath = `${EVENTS_COLLECTION}/${eventId}/private/admin`;
  try {
    await deleteDoc(doc(db, EVENTS_COLLECTION, eventId, 'private', 'admin'));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, adminPath);
  }

  const eventPath = `${EVENTS_COLLECTION}/${eventId}`;
  try {
    await deleteDoc(doc(db, EVENTS_COLLECTION, eventId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, eventPath);
  }
}
