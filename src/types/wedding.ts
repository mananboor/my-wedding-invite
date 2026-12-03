export type ThemePreset = 'royal' | 'ivory' | 'obsidian';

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
