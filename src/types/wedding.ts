export type ThemePreset = 'royal' | 'ivory' | 'obsidian';

export type EventTemplatePreset =
  | 'medical'
  | 'classic'
  | 'emerald'
  | 'obsidian_rose';

export interface WeddingConfig {
  groomName: string;
  brideName: string;
  groomFamily: string;
  brideFamily: string;
  monogram: string;
  verse: string;
  invitationLead: string;
  eventDateIso: string;
  displayDateAr: string;
  displayTimeAr: string;
  city: string;
  venueName: string;
  venueAddress: string;
  mapsUrl: string;
  whatsappPhone: string;
  theme: ThemePreset;
  requireOfficialInvite: boolean;
  template?: EventTemplatePreset;
  customBgUrl?: string;
  customVideoUrl?: string;
  customStoryImgUrl?: string;
}

export interface ClientEventRecord {
  eventId: string;
  active: boolean;
  template: EventTemplatePreset;
  config: WeddingConfig;
  createdAt: string;
  updatedAt: string;
}

export interface ClientEventAdminInfo {
  adminEmail: string;
  clientPhone: string;
  packageLabel: string;
}

export interface RsvpEntry {
  id: string;
  passId: string;
  passCode: string;
  guestName: string;
  attending: 'yes' | 'no';
  guestsCount: number;
  wish: string;
  source: 'guest' | 'host';
  status: 'active' | 'revoked';
  checkedIn: boolean;
  checkedInAt: string | null;
  createdAt: string;
}

export interface GuestWishItem {
  id: string;
  guestName: string;
  attending: 'yes' | 'no';
  guestsCount: number;
  wish: string;
  approved: boolean;
  createdAt: string;
}
