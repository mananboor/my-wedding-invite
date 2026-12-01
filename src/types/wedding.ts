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
}

export interface RsvpEntry {
  id: string;
  guestName: string;
  attending: 'yes' | 'no';
  guestsCount: number;
  wish: string;
  createdAt: string;
  passCode: string;
}
